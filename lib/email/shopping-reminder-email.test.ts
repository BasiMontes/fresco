import { describe, expect, it } from 'bun:test';
import { sendShoppingReminderEmails } from '@/lib/email/shopping-reminder-email';

/**
 * FRESCO-1397 — what makes this pass the "Hacer la compra" one: its recipients function, its notice name, its
 * subject and its button, which opens the list of the menu's week. The claim, send, release and stop rules are
 * covered in `notice-email-pass.test.ts` and `monday-plan-email.test.ts`; who gets it is proven against the real
 * database in `tests/db/shopping-list-notice.test.ts`.
 */

const LAURA = { user_id: 'u-laura', email: 'laura@example.com', token: 'tok-1', semana_iso: '2026-W51' };

describe('sendShoppingReminderEmails', () => {
  it('reads its own recipients, claims under shopping_list and sends the shopping email', async () => {
    const rpcCalls: Array<{ name: string, args: Record<string, unknown> }> = [];
    const sent: Array<{ to: string, subject: string, html: string }> = [];
    const client = {
      rpc: async (name: string, args: Record<string, unknown> = {}) => {
        rpcCalls.push({ name, args });
        return name === 'get_shopping_reminder_email_recipients' ? { data: [LAURA], error: null } : { data: 9, error: null };
      },
      from: () => ({ delete: () => ({ eq: async () => ({ error: null }) }) }),
    };

    const result = await sendShoppingReminderEmails({
      supabase: client as never,
      send: async (message) => {
        sent.push(message);
      },
      appUrl: 'https://fresco-pro.vercel.app',
      deadline: Number.MAX_SAFE_INTEGER,
      report: () => {},
    });

    expect(rpcCalls).toEqual([
      { name: 'get_shopping_reminder_email_recipients', args: {} },
      { name: 'claim_notice_email', args: { p_user_id: 'u-laura', p_notice: 'shopping_list', p_semana_iso: '2026-W51' } },
    ]);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('laura@example.com');
    expect(sent[0].subject).toBe('Hora de hacer la compra');
    expect(sent[0].html).toContain('Ver mi lista');
    expect(sent[0].html).toContain('href="https://fresco-pro.vercel.app/shopping-list?semana=2026-W51"');
    expect(sent[0].html).toContain('href="https://fresco-pro.vercel.app/baja-avisos?token=tok-1"');
    expect(result?.counts.sent).toBe(1);
  });
});
