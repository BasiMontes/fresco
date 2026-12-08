import type { FailureContext, NoticeEmailOutcome, NoticeEmailPass, NoticeEmailPassOptions } from '@/lib/email/notice-email-pass';
import { sendNoticeEmails } from '@/lib/email/notice-email-pass';
import { MONDAY_PLAN_REMINDER_SUBJECT, renderMondayPlanReminderEmailHtml } from '@/lib/email/templates/monday-plan-reminder';

/**
 * FRESCO-1393 — one pass of the Monday notice email, called by `/api/cron/monday-plan-email`.
 *
 * Who gets it is decided by `get_monday_plan_email_recipients` (got the Sunday push, has not opened Fresco since,
 * no menu for the week, notice emails on, no notice email in 7 notice days). The pass itself, shared with the
 * other notice emails, lives in `notice-email-pass.ts`.
 */

export type { FailureContext };
export type MondayPlanEmailPass = NoticeEmailPass;
export type MondayPlanEmailOutcome = NoticeEmailOutcome;

type MondayPlanEmailOptions = Omit<NoticeEmailPassOptions, 'notice' | 'subject' | 'readRecipients' | 'render'>;

const NOTICE = 'weekly_plan';

export async function sendMondayPlanEmails(options: MondayPlanEmailOptions): Promise<MondayPlanEmailPass | null> {
  return sendNoticeEmails({
    ...options,
    notice: NOTICE,
    subject: MONDAY_PLAN_REMINDER_SUBJECT,
    readRecipients: async () => {
      const { data, error } = await options.supabase.rpc('get_monday_plan_email_recipients');
      return { data, error };
    },
    render: renderMondayPlanReminderEmailHtml,
  });
}
