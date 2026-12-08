import type { NoticeEmailPass, NoticeEmailPassOptions } from '@/lib/email/notice-email-pass';
import { sendNoticeEmails } from '@/lib/email/notice-email-pass';
import { INACTIVE_USER_SUBJECT, renderInactiveUserEmailHtml } from '@/lib/email/templates/inactive-user';

/**
 * FRESCO-1394 — one pass of the "days without visiting" notice email, called by `/api/cron/inactive-user-email`.
 *
 * Who gets it is decided by `get_inactive_user_email_recipients` (last visit 5 to 11 notice days ago, notice
 * emails on, no notice email in 7 notice days). The pass itself, shared with the other notice emails, lives in
 * `notice-email-pass.ts`.
 */

type InactiveUserEmailOptions = Omit<NoticeEmailPassOptions, 'notice' | 'subject' | 'readRecipients' | 'render'>;

const NOTICE = 'inactive_5d';

export async function sendInactiveUserEmails(options: InactiveUserEmailOptions): Promise<NoticeEmailPass | null> {
  return sendNoticeEmails({
    ...options,
    notice: NOTICE,
    subject: INACTIVE_USER_SUBJECT,
    readRecipients: async () => {
      const { data, error } = await options.supabase.rpc('get_inactive_user_email_recipients');
      return { data, error };
    },
    render: renderInactiveUserEmailHtml,
  });
}
