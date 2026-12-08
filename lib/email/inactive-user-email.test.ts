import { describe, expect, it } from 'bun:test';
import { sendInactiveUserEmails } from '@/lib/email/inactive-user-email';

/**
 * FRESCO-1394 — what makes this pass the "days without visiting" one: its recipients function, its notice
 * name, its subject and its button. The claim, send, release and stop rules are covered in
 * `notice-email-pass.test.ts` and `monday-plan-email.test.ts`; who gets it is proven against the real database
 * in `tests/db/inactive-user-email.test.ts`.
 */

const LAURA = { user_id: 'u-laura', email: 'laura@example.com', token: 'tok-1', semana_iso: '2026-W51' };

describe('sendInactiveUserEmails', () => {
  it('reads its own recipients, claims under inactive_5d and sends the five-days email', async () => {
    const rpcCalls: Array<{ name: string, args: Record<string, unknown> }> = [];
    const sent: Array<{ to: string, subject: string, html: string }> = [];
    const client = {
      rpc: async (name: string, args: Record<string, unknown> = {}) => {
        rpcCalls.push({ name, args });
        return name === 'get_inactive_user_email_recipients' ? { data: [LAURA], error: null } : { data: 9, error: null };
      },
      from: () => ({ delete: () => ({ eq: async () => ({ error: null }) }) }),
    };

    const result = await sendInactiveUserEmails({
      supabase: client as never,
      send: async (message) => {
        sent.push(message);
      },
      appUrl: 'https://fresco-pro.vercel.app',
      deadline: Number.MAX_SAFE_INTEGER,
      report: () => {},
    });

    expect(rpcCalls).toEqual([
      { name: 'get_inactive_user_email_recipients', args: {} },
      { name: 'claim_notice_email', args: { p_user_id: 'u-laura', p_notice: 'inactive_5d', p_semana_iso: '2026-W51' } },
    ]);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('laura@example.com');
    expect(sent[0].subject).toBe('Hace días que no pasas por Fresco');
    expect(sent[0].html).toContain('Abrir Fresco');
    expect(result?.counts.sent).toBe(1);
  });
});
