import * as realSentry from '@sentry/nextjs';
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

/**
 * FRESCO-1397 — the gates of the shopping-list email route: only the cron gets in, it refuses to run without Gmail,
 * and its heartbeat says the pass worked only when it did. The pass itself is tested in
 * `lib/email/notice-email-pass.test.ts`; no test here reaches a recipient, so nothing calls Gmail.
 */

const captureException = mock((_error: unknown, _context?: unknown) => 'event-id');
const captureMessage = mock((_message: string, _context?: unknown) => 'event-id');
void mock.module('@sentry/nextjs', () => ({ ...realSentry, captureException, captureMessage }));

let rpcResults: Record<string, { data: unknown, error: unknown }> = {};
let heartbeats: string[] = [];
let rpcCalls: string[] = [];

const client = {
  rpc: async (name: string) => {
    rpcCalls.push(name);
    return rpcResults[name] ?? { data: null, error: null };
  },
  from: (table: string) => ({
    delete: () => ({ lt: async () => ({ error: null }), eq: async () => ({ error: null }) }),
    upsert: async (payload: { job: string }) => {
      if (table === 'job_heartbeat') {
        heartbeats.push(payload.job);
      }
      return { error: null };
    },
  }),
};
void mock.module('@/lib/supabase/service', () => ({ createServiceClient: () => client }));

const { GET, maxDuration } = await import('./route');

const SECRET = 'cron-secret-for-tests';

async function cronCall(authorization = `Bearer ${SECRET}`) {
  return GET(new Request('https://fresco-pro.vercel.app/api/cron/shopping-list-email', { headers: { authorization } }));
}

beforeEach(() => {
  process.env.CRON_SECRET = SECRET;
  process.env.GMAIL_SMTP_APP_PASSWORD = 'route-test-app-password';
  process.env.VERCEL_ENV = 'production';
  rpcResults = { get_shopping_reminder_email_recipients: { data: [], error: null } };
  heartbeats = [];
  rpcCalls = [];
  captureException.mockClear();
});

afterEach(() => {
  delete process.env.CRON_SECRET;
  delete process.env.GMAIL_SMTP_APP_PASSWORD;
  delete process.env.VERCEL_ENV;
});

describe('GET /api/cron/shopping-list-email', () => {
  test('has an explicit time limit', () => {
    expect(maxDuration).toBe(60);
  });

  test('500 and nothing read when CRON_SECRET is not configured', async () => {
    delete process.env.CRON_SECRET;

    expect((await cronCall()).status).toBe(500);
    expect(rpcCalls).toEqual([]);
  });

  test('401 for anyone who is not the cron', async () => {
    expect((await cronCall('Bearer guess')).status).toBe(401);
    expect(rpcCalls).toEqual([]);
  });

  test('outside production it sends nothing: every environment shares the database', async () => {
    process.env.VERCEL_ENV = 'preview';

    expect((await cronCall()).status).toBe(403);
    expect(rpcCalls).toEqual([]);
    expect(heartbeats).toEqual([]);
  });

  test('500, reported, and nothing read when Gmail is not configured', async () => {
    delete process.env.GMAIL_SMTP_APP_PASSWORD;

    const res = await cronCall();

    expect(res.status).toBe(500);
    expect(rpcCalls).toEqual([]);
    expect(captureException).toHaveBeenCalled();
    expect(heartbeats).toEqual([]);
  });

  test('a day with nobody to write to is a healthy pass: 200 and heartbeat', async () => {
    const res = await cronCall();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ recipients: 0, sent: 0 });
    expect(heartbeats).toEqual(['shopping-list-email']);
  });

  test('recipients that cannot be read: 500 and no heartbeat', async () => {
    rpcResults = { get_shopping_reminder_email_recipients: { data: null, error: { message: 'db down' } } };

    expect((await cronCall()).status).toBe(500);
    expect(heartbeats).toEqual([]);
  });

  test('a pass where every attempt failed and nothing went out: 500, reported, no heartbeat', async () => {
    rpcResults = {
      get_shopping_reminder_email_recipients: { data: [{ user_id: 'u-1', email: 'a@example.com', token: 't', semana_iso: '2026-W51' }], error: null },
      claim_notice_email: { data: null, error: { message: 'db down' } },
    };

    const res = await cronCall();

    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ recipients: 1, failed: 1, sent: 0 });
    expect(heartbeats).toEqual([]);
  });

  test('a pass where everyone was already capped is healthy', async () => {
    rpcResults = {
      get_shopping_reminder_email_recipients: { data: [{ user_id: 'u-1', email: 'a@example.com', token: 't', semana_iso: '2026-W51' }], error: null },
      claim_notice_email: { data: null, error: null },
    };

    const res = await cronCall();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ capped: 1, sent: 0 });
    expect(heartbeats).toEqual(['shopping-list-email']);
  });
});
