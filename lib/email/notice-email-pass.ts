import type { createServiceClient } from '@/lib/supabase/service';
import { isDefiniteSmtpRefusal } from '@/lib/email/gmail-smtp';

/**
 * FRESCO-1393, FRESCO-1394 — one pass of a notice email (the emails of FRESCO-1389), called by a cron route.
 *
 * The database decides who gets the email (a `get_*_recipients` function per notice); this only sends. Per
 * recipient, `claim_notice_email` checks the cap and writes the `email` row in one transaction, so a repeated
 * or overlapping run gets null and sends nothing. A send that certainly delivered nothing gives the claim back;
 * a timeout keeps it, because a second copy is worse than a missed week.
 *
 * Failures are counted by kind and reported once by the route, never one event per person, and never with
 * the raw SMTP error (its text can carry the address). A failure that hits every send (Gmail refusing the
 * login, or refusing everything) stops the pass instead of repeating the same refusal for everyone.
 *
 * Each notice supplies its own recipients, notice name, subject and body; the claim, the send, the release and
 * the stop rules are the same for all of them. The sender and the client are passed in, so the pass is tested
 * without mocking modules.
 */

type ServiceClient = ReturnType<typeof createServiceClient>;

export type NoticeEmailOutcome = 'sent' | 'capped' | 'refused' | 'uncertain' | 'failed';

export interface NoticeEmailPass {
  recipients: number
  counts: Record<NoticeEmailOutcome, number>
  /** Failures by kind: `claim`, `release`, an SMTP reply code (`smtp-550`) or a nodemailer code (`ETIMEDOUT`). */
  failures: Record<string, number>
  /** Recipients never started: the time budget ran out, or the pass stopped. */
  skipped: number
  /** Why the pass stopped early, or null when it did not. */
  stoppedBecause: string | null
}

export interface FailureContext {
  error: unknown
  [detail: string]: unknown
}

export interface Recipient {
  user_id: string
  email: string
  token: string
  semana_iso: string
}

export interface NoticeEmailLinks {
  /** Absolute URL of `/menu`. */
  menuUrl: string
  /** Absolute URL the notice's own button opens: `/menu` unless the notice passes `buttonPath` (FRESCO-1397). */
  buttonUrl: string
  /** Absolute URL of `/baja-avisos` carrying the person's unsubscribe token (FRESCO-1392). */
  unsubscribeUrl: string
}

export interface NoticeEmailPassOptions {
  supabase: ServiceClient
  /** The notice name stored in `notice_deliveries` (`weekly_plan`, `inactive_5d`). */
  notice: string
  subject: string
  /** Reads the people to email: the database function of this notice. */
  readRecipients: () => PromiseLike<{ data: Recipient[] | null, error: unknown }>
  /** The HTML of the email, from the links every notice email carries. */
  render: (links: NoticeEmailLinks) => string
  /**
   * The path (and query) the notice's button opens for one recipient, joined to `appUrl`. Left out, the button
   * opens `/menu`, as the Monday and the five-days emails do. The shopping notice opens the list of the menu's week.
   */
  buttonPath?: (recipient: Recipient) => string
  send: (message: { to: string, subject: string, html: string }) => Promise<void>
  /** Base URL of the app for the links (`resolveAppUrl()`). */
  appUrl: string
  /** No new send starts after this instant (ms since epoch). */
  deadline: number
  /** Pass-level failures (the recipients read); the route owns the reporting. */
  report: (message: string, context: FailureContext) => void
}

interface PassState {
  counts: Record<NoticeEmailOutcome, number>
  failures: Record<string, number>
  stoppedBecause: string | null
}

/** Sends in flight at once: a handful of Gmail connections, well inside its limits. */
const SEND_CONCURRENCY = 5;

/** Refusals with nothing sent yet after which the pass assumes Gmail refuses everything (a quota, a block). */
const REFUSALS_BEFORE_STOP = 5;

/** The kind of an SMTP failure, without its text: the reply code, else the nodemailer code. */
function failureKind(error: unknown): string {
  const { responseCode, code } = (typeof error === 'object' && error !== null ? error : {}) as { responseCode?: unknown, code?: unknown };
  if (typeof responseCode === 'number') {
    return `smtp-${responseCode}`;
  }
  return typeof code === 'string' ? code : 'unknown';
}

function countFailure(state: PassState, kind: string): void {
  state.failures[kind] = (state.failures[kind] ?? 0) + 1;
}

async function emailOne(recipient: Recipient, { supabase, send, appUrl, notice, subject, render, buttonPath, state }: NoticeEmailPassOptions & { state: PassState }): Promise<NoticeEmailOutcome> {
  const { data: claimId, error: claimError } = await supabase.rpc('claim_notice_email', {
    p_user_id: recipient.user_id,
    p_notice: notice,
    p_semana_iso: recipient.semana_iso,
  });
  if (claimError) {
    countFailure(state, 'claim');
    return 'failed';
  }
  // Typed `number` by the generator, but null when the cap or a parallel run already took the week.
  if ((claimId as number | null) === null) {
    return 'capped';
  }

  try {
    await send({
      to: recipient.email,
      subject,
      html: render({
        menuUrl: `${appUrl}/menu`,
        buttonUrl: `${appUrl}${buttonPath?.(recipient) ?? '/menu'}`,
        unsubscribeUrl: `${appUrl}/baja-avisos?token=${encodeURIComponent(recipient.token)}`,
      }),
    });
    return 'sent';
  }
  catch (error) {
    const kind = failureKind(error);
    countFailure(state, kind);
    if (!isDefiniteSmtpRefusal(error)) {
      return 'uncertain';
    }
    if ((error as { code?: unknown }).code === 'EAUTH') {
      state.stoppedBecause ??= 'Gmail refused the login';
    }
    const { error: releaseError } = await supabase.from('notice_deliveries').delete().eq('id', claimId);
    if (releaseError) {
      countFailure(state, 'release');
    }
    return 'refused';
  }
}

/** Returns null when the recipients cannot be read (nothing was sent); otherwise what happened. */
export async function sendNoticeEmails(options: NoticeEmailPassOptions): Promise<NoticeEmailPass | null> {
  const { deadline, report, notice, readRecipients } = options;

  // Old delivery rows are deleted by the schedules themselves (migrations `schedule_monday_plan_email`,
  // `schedule_inactive_user_email` and `schedule_shopping_list_email`), so the retention holds even when this pass cannot run (no Gmail password,
  // a route that is not deployed).
  const { data, error: recipientsError } = await readRecipients();
  if (recipientsError) {
    report(`The recipients of ${notice} could not be read`, { error: recipientsError });
    return null;
  }
  const recipients: Recipient[] = data ?? [];

  const state: PassState = { counts: { sent: 0, capped: 0, refused: 0, uncertain: 0, failed: 0 }, failures: {}, stoppedBecause: null };
  let next = 0;
  const lane = async () => {
    while (next < recipients.length && Date.now() <= deadline && state.stoppedBecause === null) {
      const recipient = recipients[next++];
      state.counts[await emailOne(recipient, { ...options, state })]++;
      if (state.counts.sent === 0 && state.counts.refused >= REFUSALS_BEFORE_STOP) {
        state.stoppedBecause ??= `Gmail refused the first ${REFUSALS_BEFORE_STOP} emails`;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(SEND_CONCURRENCY, recipients.length) }, lane));

  return {
    recipients: recipients.length,
    counts: state.counts,
    failures: state.failures,
    skipped: recipients.length - next,
    stoppedBecause: state.stoppedBecause,
  };
}
