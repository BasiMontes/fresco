import { beforeEach, describe, expect, it } from 'bun:test';
import { isDefiniteSmtpRefusal } from '@/lib/email/gmail-smtp';
import { sendMondayPlanEmails } from '@/lib/email/monday-plan-email';

/**
 * FRESCO-1393 — one pass of the Monday notice email. The client and the sender are fakes passed in; the cap,
 * the claim and the recipients are proven against the real database in `tests/db/monday-plan-email.test.ts`.
 */

interface Sent { to: string, subject: string, html: string }

const LAURA = { user_id: 'u-laura', email: 'laura@example.com', token: 'tok/1 2', semana_iso: '2026-W51' };
const PEDRO = { user_id: 'u-pedro', email: 'pedro@example.com', token: 'tok-2', semana_iso: '2026-W51' };
const NOW = new Date('2026-12-14T18:00:00Z');

let rpcResults: Record<string, (args: Record<string, unknown>) => { data: unknown, error: unknown }>;
let deletes: Array<{ column: string, op: 'eq' | 'lt', value: unknown }>;
let purgeError: unknown;
let sent: Sent[];
let sendImpl: (message: Sent) => Promise<void>;
let reports: string[];

function fakeClient() {
  return {
    rpc: async (name: string, args: Record<string, unknown> = {}) => rpcResults[name]?.(args) ?? { data: null, error: null },
    from: (_table: string) => ({
      delete: () => ({
        lt: async (column: string, value: unknown) => {
          deletes.push({ column, op: 'lt', value });
          return { error: purgeError };
        },
        eq: async (column: string, value: unknown) => {
          deletes.push({ column, op: 'eq', value });
          return { error: null };
        },
      }),
    }),
  };
}

async function pass(deadline = Number.MAX_SAFE_INTEGER) {
  return sendMondayPlanEmails({
    supabase: fakeClient() as never,
    send: async (message) => {
      sent.push(message);
      await sendImpl(message);
    },
    appUrl: 'https://fresco-pro.vercel.app',
    deadline,
    report: message => reports.push(message),
    now: NOW,
  });
}

function withRecipients(recipients: unknown[], claim: (userId: string) => { data: unknown, error: unknown } = () => ({ data: 41, error: null })) {
  rpcResults = {
    get_monday_plan_email_recipients: () => ({ data: recipients, error: null }),
    claim_notice_email: args => claim(args.p_user_id as string),
  };
}

beforeEach(() => {
  withRecipients([]);
  deletes = [];
  purgeError = null;
  sent = [];
  sendImpl = async () => {};
  reports = [];
});

describe('sendMondayPlanEmails', () => {
  it('Laura gets the email: the fixed subject, the button to /menu and her own unsubscribe link', async () => {
    withRecipients([LAURA]);

    const result = await pass();

    expect(result?.counts.sent).toBe(1);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('laura@example.com');
    expect(sent[0].subject).toBe('Tu menú de la semana está sin hacer');
    expect(sent[0].html).toContain('href="https://fresco-pro.vercel.app/menu"');
    expect(sent[0].html).toContain('href="https://fresco-pro.vercel.app/baja-avisos?token=tok%2F1%202"');
  });

  it('claims the week before sending, for the week of the push', async () => {
    const claims: unknown[] = [];
    rpcResults = {
      get_monday_plan_email_recipients: () => ({ data: [LAURA], error: null }),
      claim_notice_email: (args) => {
        claims.push(args);
        expect(sent).toHaveLength(0);
        return { data: 7, error: null };
      },
    };

    await pass();

    expect(claims).toEqual([{ p_user_id: 'u-laura', p_notice: 'weekly_plan', p_semana_iso: '2026-W51' }]);
  });

  it('a claim the cap refuses (null) sends nothing', async () => {
    withRecipients([LAURA, PEDRO], userId => ({ data: userId === 'u-laura' ? null : 9, error: null }));

    const result = await pass();

    expect(sent.map(m => m.to)).toEqual(['pedro@example.com']);
    expect(result?.counts).toMatchObject({ sent: 1, capped: 1 });
  });

  it('a claim that errors sends nothing and is reported', async () => {
    withRecipients([LAURA], () => ({ data: null, error: { message: 'db down' } }));

    const result = await pass();

    expect(sent).toEqual([]);
    expect(result?.counts.failed).toBe(1);
    expect(reports).toContain('claim_notice_email failed');
  });

  it('a send Gmail certainly refused gives the claim back', async () => {
    withRecipients([LAURA], () => ({ data: 41, error: null }));
    sendImpl = async () => { throw Object.assign(new Error('550 mailbox unavailable'), { responseCode: 550 }); };

    const result = await pass();

    expect(result?.counts.refused).toBe(1);
    expect(deletes).toContainEqual({ column: 'id', op: 'eq', value: 41 });
  });

  it('a send that timed out keeps the claim, so no second copy can go out', async () => {
    withRecipients([LAURA], () => ({ data: 41, error: null }));
    sendImpl = async () => { throw Object.assign(new Error('Timeout'), { code: 'ETIMEDOUT' }); };

    const result = await pass();

    expect(result?.counts.uncertain).toBe(1);
    expect(deletes.filter(d => d.op === 'eq')).toEqual([]);
  });

  it('deletes delivery rows older than 8 weeks, and a failed delete does not stop the pass', async () => {
    withRecipients([LAURA]);
    purgeError = { message: 'denied' };

    const result = await pass();

    expect(deletes).toContainEqual({ column: 'sent_at', op: 'lt', value: '2026-10-19T18:00:00.000Z' });
    expect(reports).toContain('Could not delete notice deliveries older than 8 weeks');
    expect(result?.counts.sent).toBe(1);
  });

  it('recipients that cannot be read send nothing and return null', async () => {
    rpcResults = { get_monday_plan_email_recipients: () => ({ data: null, error: { message: 'db down' } }) };

    expect(await pass()).toBeNull();
    expect(sent).toEqual([]);
  });

  it('starts no send once the time budget is spent', async () => {
    withRecipients([LAURA, PEDRO]);

    const result = await pass(Date.now() - 1);

    expect(sent).toEqual([]);
    expect(result?.skippedForTime).toBe(2);
  });
});

describe('isDefiniteSmtpRefusal', () => {
  it('an SMTP error answer, or a failure before the message reached Gmail, is a refusal', () => {
    expect(isDefiniteSmtpRefusal({ responseCode: 550 })).toBe(true);
    expect(isDefiniteSmtpRefusal({ responseCode: 421 })).toBe(true);
    expect(isDefiniteSmtpRefusal({ code: 'EAUTH' })).toBe(true);
    expect(isDefiniteSmtpRefusal({ code: 'ECONNECTION' })).toBe(true);
    expect(isDefiniteSmtpRefusal({ code: 'EENVELOPE' })).toBe(true);
    expect(isDefiniteSmtpRefusal({ code: 'EDNS' })).toBe(true);
  });

  it('a timeout, a dropped socket or anything unknown is not: the message may be on its way', () => {
    expect(isDefiniteSmtpRefusal({ code: 'ETIMEDOUT' })).toBe(false);
    expect(isDefiniteSmtpRefusal({ code: 'ESOCKET' })).toBe(false);
    expect(isDefiniteSmtpRefusal({ responseCode: 250 })).toBe(false);
    expect(isDefiniteSmtpRefusal(new Error('boom'))).toBe(false);
    expect(isDefiniteSmtpRefusal(null)).toBe(false);
  });
});
