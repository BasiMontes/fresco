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
let deletes: Array<{ table: string, column: string, op: 'eq' | 'lt', value: unknown }>;
let releaseError: unknown;
let purgeError: unknown;
let sent: Sent[];
let sendImpl: (message: Sent) => Promise<void>;
let reports: string[];

function fakeClient() {
  return {
    rpc: async (name: string, args: Record<string, unknown> = {}) => rpcResults[name]?.(args) ?? { data: null, error: null },
    from: (table: string) => ({
      delete: () => ({
        lt: async (column: string, value: unknown) => {
          deletes.push({ table, column, op: 'lt', value });
          return { error: purgeError };
        },
        eq: async (column: string, value: unknown) => {
          deletes.push({ table, column, op: 'eq', value });
          return { error: releaseError };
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
  releaseError = null;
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

  it('a claim that errors sends nothing and is counted', async () => {
    withRecipients([LAURA], () => ({ data: null, error: { message: 'db down' } }));

    const result = await pass();

    expect(sent).toEqual([]);
    expect(result?.counts.failed).toBe(1);
    expect(result?.failures).toEqual({ claim: 1 });
  });

  it('a send Gmail certainly refused gives the claim back', async () => {
    withRecipients([LAURA], () => ({ data: 41, error: null }));
    sendImpl = async () => { throw Object.assign(new Error('550 mailbox unavailable'), { responseCode: 550 }); };

    const result = await pass();

    expect(result?.counts.refused).toBe(1);
    expect(result?.failures).toEqual({ 'smtp-550': 1 });
    expect(deletes).toContainEqual({ table: 'notice_deliveries', column: 'id', op: 'eq', value: 41 });
  });

  it('a claim that cannot be given back is counted, and the email still counts as refused', async () => {
    withRecipients([LAURA], () => ({ data: 41, error: null }));
    sendImpl = async () => { throw Object.assign(new Error('550'), { responseCode: 550 }); };
    releaseError = { message: 'denied' };

    const result = await pass();

    expect(result?.counts.refused).toBe(1);
    expect(result?.failures).toEqual({ 'smtp-550': 1, 'release': 1 });
  });

  it('a connection closed after the message went out keeps the claim (nodemailer says ECONNECTION)', async () => {
    withRecipients([LAURA], () => ({ data: 41, error: null }));
    sendImpl = async () => { throw Object.assign(new Error('Connection closed unexpectedly'), { code: 'ECONNECTION' }); };

    const result = await pass();

    expect(result?.counts.uncertain).toBe(1);
    expect(deletes.filter(d => d.op === 'eq')).toEqual([]);
  });

  it('Gmail refusing the login stops the pass instead of trying everyone', async () => {
    withRecipients(Array.from({ length: 20 }, (_, i) => ({ ...LAURA, user_id: `u-${i}` })));
    sendImpl = async () => { throw Object.assign(new Error('Invalid login'), { code: 'EAUTH', responseCode: 535 }); };

    const result = await pass();

    // Only the sends already in flight (one per lane) finish; nobody else is tried.
    expect(sent).toHaveLength(5);
    expect(result?.skipped).toBe(15);
    expect(result?.stoppedBecause).toBe('Gmail refused the login');
  });

  it('five refusals with nothing sent stop the pass (a quota or a block)', async () => {
    withRecipients(Array.from({ length: 20 }, (_, i) => ({ ...LAURA, user_id: `u-${i}` })));
    sendImpl = async () => { throw Object.assign(new Error('550 5.4.5 Daily sending quota exceeded'), { responseCode: 550 }); };

    const result = await pass();

    // The fifth refusal stops new sends; the ones already in flight in the other lanes still finish.
    expect(sent.length).toBeLessThan(10);
    expect(result?.skipped).toBe(20 - sent.length);
    expect(result?.stoppedBecause).toBe('Gmail refused the first 5 emails');
  });

  it('a send that timed out keeps the claim, so no second copy can go out', async () => {
    withRecipients([LAURA], () => ({ data: 41, error: null }));
    sendImpl = async () => { throw Object.assign(new Error('Timeout'), { code: 'ETIMEDOUT' }); };

    const result = await pass();

    expect(result?.counts.uncertain).toBe(1);
    expect(result?.failures).toEqual({ ETIMEDOUT: 1 });
    expect(deletes.filter(d => d.op === 'eq')).toEqual([]);
  });

  it('deletes delivery rows older than 8 weeks, and a failed delete does not stop the pass', async () => {
    withRecipients([LAURA]);
    purgeError = { message: 'denied' };

    const result = await pass();

    expect(deletes).toContainEqual({ table: 'notice_deliveries', column: 'sent_at', op: 'lt', value: '2026-10-19T18:00:00.000Z' });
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
    expect(result?.skipped).toBe(2);
  });
});

describe('isDefiniteSmtpRefusal', () => {
  it('an SMTP error answer, or a failure before the message reached Gmail, is a refusal', () => {
    expect(isDefiniteSmtpRefusal({ responseCode: 550 })).toBe(true);
    expect(isDefiniteSmtpRefusal({ responseCode: 421 })).toBe(true);
    expect(isDefiniteSmtpRefusal({ code: 'EAUTH' })).toBe(true);
    expect(isDefiniteSmtpRefusal({ code: 'EENVELOPE' })).toBe(true);
    expect(isDefiniteSmtpRefusal({ code: 'EDNS' })).toBe(true);
  });

  it('a timeout, a dropped or closed connection, or anything unknown is not: the message may be on its way', () => {
    expect(isDefiniteSmtpRefusal({ code: 'ETIMEDOUT' })).toBe(false);
    expect(isDefiniteSmtpRefusal({ code: 'ESOCKET' })).toBe(false);
    expect(isDefiniteSmtpRefusal({ code: 'ECONNECTION' })).toBe(false);
    expect(isDefiniteSmtpRefusal({ responseCode: 250 })).toBe(false);
    expect(isDefiniteSmtpRefusal(new Error('boom'))).toBe(false);
    expect(isDefiniteSmtpRefusal(null)).toBe(false);
  });
});
