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
 * The sender and the client are passed in, so the pass is tested without mocking modules.
 */

type ServiceClient = ReturnType<typeof createServiceClient>;

export type MondayPlanEmailOutcome = 'sent' | 'capped' | 'refused' | 'uncertain' | 'failed';

export interface MondayPlanEmailPass {
  recipients: number
  counts: Record<MondayPlanEmailOutcome, number>
  skippedForTime: number
}

interface Recipient {
  user_id: string
  email: string
  token: string
  semana_iso: string
}

export interface FailureContext {
  error: unknown
  [detail: string]: unknown
}

interface PassOptions {
  supabase: ServiceClient
  send: (message: { to: string, subject: string, html: string }) => Promise<void>
  /** Base URL of the app for the links (`resolveAppUrl()`). */
  appUrl: string
  /** No new send starts after this instant (ms since epoch). */
  deadline: number
  /** Called for every failure worth a Sentry event; the route owns the reporting. */
  report: (message: string, context: FailureContext) => void
  now?: Date
}

const NOTICE = 'weekly_plan';

/** Sends in flight at once: a handful of Gmail connections, well inside its limits. */
const SEND_CONCURRENCY = 5;

/** Data minimisation: the cap reads only the last 7 notice days; 8 weeks leaves room to look into a complaint. */
const DELIVERY_RETENTION_DAYS = 56;

async function runWithinBudget<T>({ items, limit, deadline, worker }: { items: T[], limit: number, deadline: number, worker: (item: T) => Promise<void> }): Promise<number> {
  let next = 0;
  const lane = async () => {
    while (next < items.length && Date.now() <= deadline) {
      const item = items[next++];
      await worker(item);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
  return items.length - next;
}

async function emailOne(recipient: Recipient, { supabase, send, appUrl, report }: PassOptions): Promise<MondayPlanEmailOutcome> {
  const { data: claimId, error: claimError } = await supabase.rpc('claim_notice_email', {
    p_user_id: recipient.user_id,
    p_notice: NOTICE,
    p_semana_iso: recipient.semana_iso,
  });
  if (claimError) {
    report('claim_notice_email failed', { error: claimError, userId: recipient.user_id });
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
    if (!isDefiniteSmtpRefusal(error)) {
      report('A Monday email may not have gone out; its claim is kept so it is not sent twice', { error, userId: recipient.user_id });
      return 'uncertain';
    }
    const { error: releaseError } = await supabase.from('notice_deliveries').delete().eq('id', claimId);
    report(
      releaseError ? 'Gmail refused a Monday email and its claim could not be given back' : 'Gmail refused a Monday email; its claim was given back',
      { error, userId: recipient.user_id, ...(releaseError ? { releaseError: releaseError.message } : {}) },
    );
    return 'refused';
  }
}

/** Returns null when the recipients cannot be read (nothing was sent); otherwise what happened to each. */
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

  const counts: Record<MondayPlanEmailOutcome, number> = { sent: 0, capped: 0, refused: 0, uncertain: 0, failed: 0 };
  const skippedForTime = await runWithinBudget({
    items: recipients,
    limit: SEND_CONCURRENCY,
    deadline,
    worker: async (recipient) => {
      counts[await emailOne(recipient, options)]++;
    },
  });

  return { recipients: recipients.length, counts, skippedForTime };
}
