import { describe, expect, it } from 'bun:test';
import { sendNoticeEmails } from '@/lib/email/notice-email-pass';

/**
 * FRESCO-1394 — what the shared pass takes from each notice: its name, its recipients, its subject and its body.
 * The claim, send, release and stop rules are covered through the Monday email in `monday-plan-email.test.ts`.
 */

const LAURA = { user_id: 'u-laura', email: 'laura@example.com', token: 'tok/1 2', semana_iso: '2026-W51' };

interface Sent { to: string, subject: string, html: string }

function fakeClient(claims: Array<Record<string, unknown>>) {
  return {
    rpc: async (name: string, args: Record<string, unknown> = {}) => {
      if (name === 'claim_notice_email') {
        claims.push(args);
        return { data: 7, error: null };
      }
      return { data: null, error: null };
    },
    from: () => ({ delete: () => ({ eq: async () => ({ error: null }) }) }),
  };
}

describe('sendNoticeEmails', () => {
  it('claims and sends under the notice it was given, with its subject, its body and the two links', async () => {
    const claims: Array<Record<string, unknown>> = [];
    const sent: Sent[] = [];

    const result = await sendNoticeEmails({
      supabase: fakeClient(claims) as never,
      notice: 'inactive_5d',
      subject: 'Subject of this notice',
      readRecipients: async () => ({ data: [LAURA], error: null }),
      render: ({ menuUrl, unsubscribeUrl }) => `<p>${menuUrl} ${unsubscribeUrl}</p>`,
      send: async (message: Sent) => {
        sent.push(message);
      },
      appUrl: 'https://fresco-pro.vercel.app',
      deadline: Number.MAX_SAFE_INTEGER,
      report: () => {},
    });

    expect(claims).toEqual([{ p_user_id: 'u-laura', p_notice: 'inactive_5d', p_semana_iso: '2026-W51' }]);
    expect(sent).toEqual([{
      to: 'laura@example.com',
      subject: 'Subject of this notice',
      html: '<p>https://fresco-pro.vercel.app/menu https://fresco-pro.vercel.app/baja-avisos?token=tok%2F1%202</p>',
    }]);
    expect(result?.counts.sent).toBe(1);
  });

  it('the button opens /menu unless the notice says where, and then it opens that path for that recipient', async () => {
    const htmlOf = async (buttonPath?: (recipient: typeof LAURA) => string): Promise<string> => {
      const sent: Sent[] = [];
      await sendNoticeEmails({
        supabase: fakeClient([]) as never,
        notice: 'shopping_list',
        subject: 'Subject',
        readRecipients: async () => ({ data: [LAURA], error: null }),
        render: ({ menuUrl, buttonUrl }) => `${menuUrl} ${buttonUrl}`,
        buttonPath,
        send: async (message: Sent) => {
          sent.push(message);
        },
        appUrl: 'https://fresco-pro.vercel.app',
        deadline: Number.MAX_SAFE_INTEGER,
        report: () => {},
      });
      return sent[0].html;
    };

    expect(await htmlOf()).toBe('https://fresco-pro.vercel.app/menu https://fresco-pro.vercel.app/menu');
    expect(await htmlOf(recipient => `/shopping-list?semana=${recipient.semana_iso}`)).toBe('https://fresco-pro.vercel.app/menu https://fresco-pro.vercel.app/shopping-list?semana=2026-W51');
  });

  it('recipients that cannot be read return null and say which notice could not be read', async () => {
    const reports: string[] = [];

    const result = await sendNoticeEmails({
      supabase: fakeClient([]) as never,
      notice: 'inactive_5d',
      subject: 'Subject',
      readRecipients: async () => ({ data: null, error: { message: 'db down' } }),
      render: () => '',
      send: async () => {},
      appUrl: 'https://fresco-pro.vercel.app',
      deadline: Number.MAX_SAFE_INTEGER,
      report: message => reports.push(message),
    });

    expect(result).toBeNull();
    expect(reports).toEqual(['The recipients of inactive_5d could not be read']);
  });
});
