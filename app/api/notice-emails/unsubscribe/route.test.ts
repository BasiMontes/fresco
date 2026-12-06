import { beforeEach, describe, expect, mock, test } from 'bun:test';
import { NextRequest } from 'next/server';
import { NOTICE_EMAILS_TEXT_VERSION } from '@/lib/legal/notice-emails';

/**
 * FRESCO-1392 — `POST /api/notice-emails/unsubscribe`: only a well-formed token reaches the database,
 * after the per-address limit; a token that matches no account is a 404 with the same message as a
 * malformed one. The function itself is proven against a real database in `tests/db/notice-emails.test.ts`.
 */

const TOKEN = '3f1c2b9a-6d4e-4f8a-9b7c-1a2b3c4d5e6f';

let rpcResults: Record<string, { data: unknown, error: unknown }> = {};
let rpcCalls: Array<{ name: string, args: Record<string, unknown> }> = [];

void mock.module('@/lib/supabase/service', () => ({
  createServiceClient: () => ({
    rpc: async (name: string, args: Record<string, unknown>) => {
      rpcCalls.push({ name, args });
      return rpcResults[name] ?? { data: null, error: null };
    },
  }),
}));

const { POST } = await import('./route');

const req = (body: unknown) => new NextRequest('https://test.fresco.local/api/notice-emails/unsubscribe', {
  method: 'POST',
  body: typeof body === 'string' ? body : JSON.stringify(body),
});

beforeEach(() => {
  rpcResults = { check_ip_rate_limit: { data: true, error: null }, unsubscribe_notice_emails: { data: true, error: null } };
  rpcCalls = [];
});

describe('POST /api/notice-emails/unsubscribe', () => {
  test('400 for a body that is not JSON or a malformed token, with no database call', async () => {
    expect((await POST(req('{not json'))).status).toBe(400);
    expect((await POST(req({ token: 'nope' }))).status).toBe(400);
    expect((await POST(req({ token: `${TOKEN}x` }))).status).toBe(400);
    expect((await POST(req(null))).status).toBe(400);
    expect(rpcCalls).toHaveLength(0);
  });

  test('a valid token switches its account off with the server version', async () => {
    const res = await POST(req({ token: TOKEN }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ unsubscribed: true });
    expect(rpcCalls.map(c => c.name)).toEqual(['check_ip_rate_limit', 'unsubscribe_notice_emails']);
    expect(rpcCalls[1].args).toEqual({ p_token: TOKEN, p_version: NOTICE_EMAILS_TEXT_VERSION });
  });

  test('404 when the token matches no account', async () => {
    rpcResults.unsubscribe_notice_emails = { data: false, error: null };
    const res = await POST(req({ token: TOKEN }));

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Enlace no válido.' });
  });

  test('429 past the per-address limit, without touching the account', async () => {
    rpcResults.check_ip_rate_limit = { data: false, error: null };
    const res = await POST(req({ token: TOKEN }));

    expect(res.status).toBe(429);
    expect(rpcCalls.map(c => c.name)).toEqual(['check_ip_rate_limit']);
  });

  test('500 when the limit check or the unsubscribe fails', async () => {
    rpcResults.check_ip_rate_limit = { data: null, error: { message: 'down' } };
    expect((await POST(req({ token: TOKEN }))).status).toBe(500);

    rpcResults.check_ip_rate_limit = { data: true, error: null };
    rpcResults.unsubscribe_notice_emails = { data: null, error: { message: 'boom' } };
    expect((await POST(req({ token: TOKEN }))).status).toBe(500);
  });
});
