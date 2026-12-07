import type { createServiceClient } from '@/lib/supabase/service';
import { isDefiniteSmtpRefusal } from '@/lib/email/gmail-smtp';
import { MONDAY_PLAN_REMINDER_SUBJECT, renderMondayPlanReminderEmailHtml } from '@/lib/email/templates/monday-plan-reminder';

/**
 * FRESCO-1393 — one pass of the Monday notice email, called by `/api/cron/monday-plan-email`.
 *
 * The database decides who gets it (`get_monday_plan_email_recipients`: got the Sunday push, has not opened
 * Fresco since, no menu for the week, notice emails on, no notice email in 7 notice days); this only sends.
 * Per recipient, `claim_notice_email` checks the cap and writes the `email` row in one transaction, so a
 * repeated or overlapping run gets null and sends nothing. A send that certainly delivered nothing gives the
 * claim back; a timeout keeps it, because a second copy is worse than a missed week.
 *
 * Failures are counted by kind and reported once by the route, never one event per person, and never with
 * the raw SMTP error (its text can carry the address). A failure that hits every send (Gmail refusing the
 * login, or refusing everything) stops the pass instead of repeating the same refusal for everyone.
 *
 * The sender and the client are passed in, so the pass is tested without mocking modules.
 */

type ServiceClient = ReturnType<typeof createServiceClient>;

export type MondayPlanEmailOutcome = 'sent' | 'capped' | 'refused' | 'uncertain' | 'failed';

export interface MondayPlanEmailPass {
  recipients: number
  counts: Record<MondayPlanEmailOutcome, number>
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

interface Recipient {
  user_id: string
  email: string
  token: string
  semana_iso: string
}

interface PassOptions {
  supabase: ServiceClient
  send: (message: { to: string, subject: string, html: string }) => Promise<void>
  /** Base URL of the app for the links (`resolveAppUrl()`). */
  appUrl: string
  /** No new send starts after this instant (ms since epoch). */
  deadline: number
  /** Pass-level failures (the purge, the recipients read); the route owns the reporting. */
  report: (message: string, context: FailureContext) => void
  now?: Date
}

interface PassState {
  counts: Record<MondayPlanEmailOutcome, number>
  failures: Record<string, number>
  stoppedBecause: string | null
}

const NOTICE = 'weekly_plan';

/** Sends in flight at once: a handful of Gmail connections, well inside its limits. */
const SEND_CONCURRENCY = 5;

/** Refusals with nothing sent yet after which the pass assumes Gmail refuses everything (a quota, a block). */
const REFUSALS_BEFORE_STOP = 5;

/** Data minimisation: the cap reads only the last 7 notice days; 8 weeks leaves room to look into a complaint. */
const DELIVERY_RETENTION_DAYS = 56;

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

async function emailOne(recipient: Recipient, { supabase, send, appUrl, state }: PassOptions & { state: PassState }): Promise<MondayPlanEmailOutcome> {
  const { data: claimId, error: claimError } = await supabase.rpc('claim_notice_email', {
    p_user_id: recipient.user_id,
    p_notice: NOTICE,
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
      subject: MONDAY_PLAN_REMINDER_SUBJECT,
      html: renderMondayPlanReminderEmailHtml({
        menuUrl: `${appUrl}/menu`,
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
export async function sendMondayPlanEmails(options: PassOptions): Promise<MondayPlanEmailPass | null> {
  const { supabase, deadline, report, now = new Date() } = options;

  // Housekeeping first and fail-soft: an old row left one more week harms nobody.
  const cutoff = new Date(now.getTime() - DELIVERY_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { error: purgeError } = await supabase.from('notice_deliveries').delete().lt('sent_at', cutoff);
  if (purgeError) {
    report('Could not delete notice deliveries older than 8 weeks', { error: purgeError });
  }

  const { data, error: recipientsError } = await supabase.rpc('get_monday_plan_email_recipients');
  if (recipientsError) {
    report('get_monday_plan_email_recipients failed', { error: recipientsError });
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
