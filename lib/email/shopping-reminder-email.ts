import type { NoticeEmailPass, NoticeEmailPassOptions } from '@/lib/email/notice-email-pass';
import { sendNoticeEmails } from '@/lib/email/notice-email-pass';
import { renderShoppingReminderEmailHtml, SHOPPING_REMINDER_SUBJECT } from '@/lib/email/templates/shopping-reminder';

/**
 * FRESCO-1397 — one pass of the "Hacer la compra" notice email, called by `/api/cron/shopping-list-email`.
 *
 * Who gets it is decided by `get_shopping_reminder_email_recipients` (a menu 23 to 48 hours old, its week not
 * over, nothing ticked on its list, not closed, notice emails on, no email for that week and none in 7 notice
 * days). The pass itself, shared with the other notice emails, lives in `notice-email-pass.ts`. The button opens
 * the list of the menu's week, so it carries the week the database returned for that person.
 */

type ShoppingReminderEmailOptions = Omit<NoticeEmailPassOptions, 'notice' | 'subject' | 'readRecipients' | 'render' | 'buttonPath'>;

const NOTICE = 'shopping_list';

export async function sendShoppingReminderEmails(options: ShoppingReminderEmailOptions): Promise<NoticeEmailPass | null> {
  return sendNoticeEmails({
    ...options,
    notice: NOTICE,
    subject: SHOPPING_REMINDER_SUBJECT,
    readRecipients: async () => {
      const { data, error } = await options.supabase.rpc('get_shopping_reminder_email_recipients');
      return { data, error };
    },
    buttonPath: recipient => `/shopping-list?semana=${encodeURIComponent(recipient.semana_iso)}`,
    render: ({ buttonUrl, unsubscribeUrl }) => renderShoppingReminderEmailHtml({ listUrl: buttonUrl, unsubscribeUrl }),
  });
}
