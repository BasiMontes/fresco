import { beforeEach, describe, expect, mock, test } from 'bun:test';
import { NextRequest } from 'next/server';
import { NOTICE_EMAILS_TEXT_VERSION } from '@/lib/legal/notice-emails';

/**
 * FRESCO-1392 — `PUT /api/profile/notice-emails` switches the caller's notice emails on or off. Tests: the
 * auth gate (no session, guest), body validation, that the user id comes from the session and the version
 * from the server, the daily limit as a 429 and a database error as a 500. The function itself is proven
 * against a real database in `tests/db/notice-emails.test.ts`.
 */

interface RpcCall { name: string, args: unknown }

let user: { id: string, is_anonymous?: boolean } | null = { id: 'user_1' };
let rpcResult: { data: unknown, error: unknown } = { data: true, error: null };
let rpcCalls: RpcCall[] = [];

const sessionClient = { auth: { getUser: async () => ({ data: { user } }) } };
const serviceClient = {
  rpc: async (name: string, args: unknown) => {
    rpcCalls.push({ name, args });
    return rpcResult;
  },
};

void mock.module('@/lib/supabase/server', () => ({ createClient: async () => sessionClient }));
void mock.module('@/lib/supabase/service', () => ({ createServiceClient: () => serviceClient }));

const { PUT } = await import('./route');

function req(body: unknown) {
  return new NextRequest('https://test.fresco.local/api/profile/notice-emails', {
    method: 'PUT',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  user = { id: 'user_1' };
  rpcResult = { data: true, error: null };
  rpcCalls = [];
});

describe('PUT /api/profile/notice-emails', () => {
  test('401 without a session, and writes nothing', async () => {
    user = null;
    expect((await PUT(req({ enabled: true }))).status).toBe(401);
    expect(rpcCalls).toHaveLength(0);
  });

  test('403 for a guest, who has no email address', async () => {
    user = { id: 'guest_1', is_anonymous: true };
    expect((await PUT(req({ enabled: true }))).status).toBe(403);
    expect(rpcCalls).toHaveLength(0);
  });

  test('400 when the body is not JSON', async () => {
    expect((await PUT(req('{not json'))).status).toBe(400);
    expect(rpcCalls).toHaveLength(0);
  });

  test.each([
    ['no enabled', {}],
    ['a string', { enabled: 'true' }],
    ['null', { enabled: null }],
  ])('400 for %s', async (_label, body) => {
    expect((await PUT(req(body))).status).toBe(400);
    expect(rpcCalls).toHaveLength(0);
  });

  test('switches on for the session user with the server version, and answers the recorded state', async () => {
    const res = await PUT(req({ enabled: true, user_id: 'someone_else', version: 'forged' }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ enabled: true });
    expect(rpcCalls).toEqual([{ name: 'set_notice_emails', args: { p_user_id: 'user_1', p_enabled: true, p_version: NOTICE_EMAILS_TEXT_VERSION } }]);
  });

  test('switches off', async () => {
    rpcResult = { data: false, error: null };
    const res = await PUT(req({ enabled: false }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ enabled: false });
    expect(rpcCalls).toEqual([{ name: 'set_notice_emails', args: { p_user_id: 'user_1', p_enabled: false, p_version: NOTICE_EMAILS_TEXT_VERSION } }]);
  });

  test('429 "try tomorrow" when the daily limit of changes is reached', async () => {
    rpcResult = { data: null, error: { code: 'P0001', hint: 'notice_emails_daily_limit', message: 'limit' } };
    const res = await PUT(req({ enabled: true }));

    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: 'Has cambiado esta opción muchas veces hoy. Inténtalo mañana.' });
  });

  test('403 without "try tomorrow" when the lifetime limit is reached, because tomorrow would fail too', async () => {
    rpcResult = { data: null, error: { code: 'P0001', hint: 'notice_emails_lifetime_limit', message: 'limit' } };
    const res = await PUT(req({ enabled: true }));

    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: 'Has cambiado esta opción demasiadas veces y ya no se puede volver a activar.' });
  });

  test('500 on any other database error', async () => {
    rpcResult = { data: null, error: { code: 'XX000', message: 'boom' } };
    const res = await PUT(req({ enabled: true }));

    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'No se pudo guardar tu elección. Inténtalo de nuevo.' });
  });

  test('500, not a false "off", when the database answers without a state', async () => {
    rpcResult = { data: null, error: null };
    const res = await PUT(req({ enabled: true }));

    expect(res.status).toBe(500);
  });
});
