/**
 * FRESCO-1392 — consent for notice emails, proven against the real database.
 *
 * Notice emails go only to people who switched them on (LSSI-CE art. 21), and switching them off must be
 * as easy as switching them on (GDPR art. 7.3). What must hold:
 *   1. No client role can write the consent rows, call `set_notice_emails` or `unsubscribe_notice_emails`,
 *      or read `notice_email_tokens` (the token is the capability of the unsubscribe link).
 *   2. `set_notice_emails` adds one append-only row per change of state, with the version, and none when
 *      the state does not change; switching on again under the same version works.
 *   3. Switching on stops at 20 notice rows in 24 hours; switching off always works, and the legal
 *      consents of `record_consents` still record for that user. Concurrent calls are applied one at a time.
 *   4. A guest cannot switch notice emails on.
 *   5. `unsubscribe_notice_emails` switches off the account that owns the token, and returns false for a
 *      token that matches no account or no token at all, changing nothing.
 *   6. Deleting the auth user removes the token.
 *
 * The spoof tests prove the EXECUTE grant: no client role reaches either function, so the actor bind at
 * step 0 of `set_notice_emails` is the second wall, the same shape as `record_consents`.
 *
 * Runs only when `RUN_DB_INTEGRATION=1` AND the local Supabase stack answers —
 * `bun run test:db`. See `tests/db/README.md`.
 */

import type { DbTestUser } from './harness';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { anonKey, createDbTestContext, nativeFetch, recordConsentRows, resolveUrl, rest, rpc, serviceRoleKey, stackReachable } from './harness';

const RUN = process.env.RUN_DB_INTEGRATION === '1';
const reachable = RUN ? await stackReachable() : false;

const PERMISSION_DENIED = '42501';
const INVALID_PARAMETER = '22023';
const RAISED_EXCEPTION = 'P0001';

const code = (res: { body: unknown }) => (res.body as { code?: string }).code;

async function createGuest(): Promise<{ id: string, token: string }> {
  const res = await nativeFetch(`${resolveUrl()}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'apikey': await anonKey(), 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  if (!res.ok) {
    throw new Error(`[notice-emails.test] anonymous sign-in failed: ${res.status} ${await res.text()}`);
  }
  const json = await res.json() as { access_token: string, user: { id: string } };
  return { id: json.user.id, token: json.access_token };
}

async function deleteAuthUser(id: string): Promise<void> {
  const key = await serviceRoleKey();
  await nativeFetch(`${resolveUrl()}/auth/v1/admin/users/${id}`, {
    method: 'DELETE',
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
}

async function setNoticeEmails(userId: string, enabled: boolean, version = 'db-test-notice') {
  return rpc('set_notice_emails', { p_user_id: userId, p_enabled: enabled, p_version: version }, { serviceRole: true });
}

/** The notice rows of a user, oldest first, read with the user's own session (RLS). */
async function noticeRowsOf(user: { id: string, token: string }) {
  const res = await rest('user_consents', {
    token: user.token,
    query: 'select=user_id,kind,version,accepted_at&kind=in.(notice_emails,notice_emails_withdrawn)&order=accepted_at.asc',
  });
  return res.body as Array<{ user_id: string, kind: string, version: string, accepted_at: string }>;
}

async function tokenOf(userId: string): Promise<string | null> {
  const res = await rest('notice_email_tokens', { serviceRole: true, query: `select=token&user_id=eq.${userId}` });
  const rows = res.body as Array<{ token: string }>;
  return rows[0]?.token ?? null;
}

describe.skipIf(!(RUN && reachable))('notice emails consent (real DB)', () => {
  const ctx = createDbTestContext();
  const guestIds: string[] = [];
  let a: DbTestUser;
  let b: DbTestUser;

  beforeAll(async () => {
    a = await ctx.createUser();
    b = await ctx.createUser();
  });

  afterAll(async () => {
    await Promise.all(guestIds.map(async id => deleteAuthUser(id)));
    await ctx.cleanupAll();
  });

  describe('no client role can write the choice or read the tokens', () => {
    test('a user cannot insert a notice row for themselves', async () => {
      const forged = await rest('user_consents', { method: 'POST', token: a.token, body: { kind: 'notice_emails', version: 'v-forged' } });
      expect(forged.status).toBe(403);
      expect(code(forged)).toBe(PERMISSION_DENIED);
      expect(await noticeRowsOf(a)).toEqual([]);
    });

    test('set_notice_emails is not executable by a user, for themselves or for someone else, nor without a session', async () => {
      const own = await rpc('set_notice_emails', { p_user_id: a.id, p_enabled: true, p_version: 'v-client' }, { token: a.token });
      expect(own.status).toBe(403);
      expect(code(own)).toBe(PERMISSION_DENIED);

      const spoof = await rpc('set_notice_emails', { p_user_id: a.id, p_enabled: true, p_version: 'v-spoof' }, { token: b.token });
      expect(spoof.status).toBe(403);
      expect(code(spoof)).toBe(PERMISSION_DENIED);

      const anon = await rpc('set_notice_emails', { p_user_id: a.id, p_enabled: true, p_version: 'v-anon' });
      expect([401, 403]).toContain(anon.status);

      expect(await noticeRowsOf(a)).toEqual([]);
    });

    test('unsubscribe_notice_emails is not executable by a user nor without a session', async () => {
      const args = { p_token: crypto.randomUUID(), p_version: 'v-client' };

      const asUser = await rpc('unsubscribe_notice_emails', args, { token: a.token });
      expect(asUser.status).toBe(403);
      expect(code(asUser)).toBe(PERMISSION_DENIED);

      const asAnon = await rpc('unsubscribe_notice_emails', args);
      expect([401, 403]).toContain(asAnon.status);
    });

    test('a user cannot read the token table, not even their own row, nor without a session', async () => {
      expect((await setNoticeEmails(b.id, true)).status).toBe(200);

      const asUser = await rest('notice_email_tokens', { token: b.token, query: 'select=token' });
      expect(asUser.status).toBe(403);
      expect(code(asUser)).toBe(PERMISSION_DENIED);

      const asAnon = await rest('notice_email_tokens', { query: 'select=token' });
      expect([401, 403]).toContain(asAnon.status);
    });

    test('the service role reads the tokens but cannot write them: only set_notice_emails does', async () => {
      const insert = await rest('notice_email_tokens', { method: 'POST', serviceRole: true, body: { user_id: a.id, token: crypto.randomUUID() } });
      expect(insert.status).toBe(403);
      expect(code(insert)).toBe(PERMISSION_DENIED);

      const update = await rest('notice_email_tokens', { method: 'PATCH', serviceRole: true, query: `user_id=eq.${b.id}`, body: { token: crypto.randomUUID() } });
      expect(update.status).toBe(403);
      expect(code(update)).toBe(PERMISSION_DENIED);
    });

    test('record_consents does not write the notice kinds', async () => {
      const res = await recordConsentRows(a.id, ['notice_emails']);
      expect(code(res)).toBe(INVALID_PARAMETER);

      const withdrawn = await recordConsentRows(a.id, ['notice_emails_withdrawn']);
      expect(code(withdrawn)).toBe(INVALID_PARAMETER);
      expect(await noticeRowsOf(a)).toEqual([]);
    });
  });

  describe('set_notice_emails', () => {
    test('off by default: switching off a person who never switched on adds nothing', async () => {
      const res = await setNoticeEmails(a.id, false);
      expect(res.status).toBe(200);
      expect(res.body).toBe(false);
      expect(await noticeRowsOf(a)).toEqual([]);
      expect(await tokenOf(a.id)).toBeNull();
    });

    test('switching on records the version and the moment, and creates the unsubscribe token', async () => {
      const before = Date.now();
      const res = await setNoticeEmails(a.id, true, 'v-text-1');
      expect(res.status).toBe(200);
      expect(res.body).toBe(true);

      const rows = await noticeRowsOf(a);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ user_id: a.id, kind: 'notice_emails', version: 'v-text-1' });
      expect(new Date(rows[0].accepted_at).getTime()).toBeGreaterThanOrEqual(before - 5_000);
      expect(await tokenOf(a.id)).toMatch(/^[0-9a-f-]{36}$/);
    });

    test('asking again for the state it already has adds nothing', async () => {
      expect((await setNoticeEmails(a.id, true, 'v-text-1')).body).toBe(true);
      expect(await noticeRowsOf(a)).toHaveLength(1);
    });

    test('switching off appends the withdrawal and keeps the token; switching on again under the same version works', async () => {
      const token = await tokenOf(a.id);

      expect((await setNoticeEmails(a.id, false, 'v-text-1')).body).toBe(false);
      expect((await setNoticeEmails(a.id, true, 'v-text-1')).body).toBe(true);

      expect((await noticeRowsOf(a)).map(r => r.kind)).toEqual(['notice_emails', 'notice_emails_withdrawn', 'notice_emails']);
      expect(await tokenOf(a.id)).toBe(token);
    });

    test('another user cannot read those rows', async () => {
      const res = await rest('user_consents', { token: b.token, query: `select=id&user_id=eq.${a.id}` });
      expect(res.body).toEqual([]);
    });

    test('refuses a missing state or a bad version', async () => {
      const noState = await rpc('set_notice_emails', { p_user_id: a.id, p_enabled: null, p_version: 'v' }, { serviceRole: true });
      expect(code(noState)).toBe(INVALID_PARAMETER);

      const longVersion = await setNoticeEmails(a.id, false, 'x'.repeat(61));
      expect(code(longVersion)).toBe(INVALID_PARAMETER);
    });

    test('a guest cannot switch notice emails on, and switching off is a no-op', async () => {
      const guest = await createGuest();
      guestIds.push(guest.id);

      const on = await setNoticeEmails(guest.id, true);
      expect(code(on)).toBe(INVALID_PARAMETER);

      const off = await setNoticeEmails(guest.id, false);
      expect(off.body).toBe(false);
      expect(await noticeRowsOf(guest)).toEqual([]);
      expect(await tokenOf(guest.id)).toBeNull();
    });
  });

  describe('concurrent calls', () => {
    test('ten tabs switching on at once record one row, and the state is the last one applied', async () => {
      const user = await ctx.createUser();

      const results = await Promise.all(Array.from({ length: 10 }, async () => setNoticeEmails(user.id, true)));
      expect(results.every(r => r.status === 200 && r.body === true)).toBe(true);
      expect((await noticeRowsOf(user)).map(r => r.kind)).toEqual(['notice_emails']);

      await Promise.all([setNoticeEmails(user.id, false), setNoticeEmails(user.id, true), setNoticeEmails(user.id, false)]);
      const rows = await noticeRowsOf(user);
      // Each row flips the state of the one before it: no two consecutive rows of the same kind.
      expect(rows.every((r, i) => i === 0 || r.kind !== rows[i - 1].kind)).toBe(true);
    });
  });

  describe('the daily cap', () => {
    test('switching on stops at 20 changes in 24 hours, switching off still works, and legal consents still record', async () => {
      const user = await ctx.createUser();

      // 19 alternating calls: on, off, on, ... ends switched on with 19 rows.
      for (let i = 0; i < 19; i++) {
        const res = await setNoticeEmails(user.id, i % 2 === 0);
        expect(res.status).toBe(200);
      }
      expect(await noticeRowsOf(user)).toHaveLength(19);

      const off = await setNoticeEmails(user.id, false);
      expect(off.status).toBe(200);
      expect(await noticeRowsOf(user)).toHaveLength(20);

      const on = await setNoticeEmails(user.id, true);
      expect(code(on)).toBe(RAISED_EXCEPTION);
      // The route tells the daily cap from the lifetime one by this hint.
      expect((on.body as { hint?: string }).hint).toBe('notice_emails_daily_limit');
      expect(await noticeRowsOf(user)).toHaveLength(20);

      const legal = await recordConsentRows(user.id, ['terms', 'privacy', 'age_14']);
      expect(legal.status).toBeLessThan(300);
    });
  });

  describe('record_consents keeps recording the legal kinds once per version', () => {
    test('a repeat of the same kind and version is ignored', async () => {
      expect((await recordConsentRows(b.id, ['privacy'], 'v-legal')).status).toBeLessThan(300);
      expect((await recordConsentRows(b.id, ['privacy'], 'v-legal')).status).toBeLessThan(300);

      const res = await rest('user_consents', { token: b.token, query: 'select=id&kind=eq.privacy&version=eq.v-legal' });
      expect(res.body as unknown[]).toHaveLength(1);
    });
  });

  describe('unsubscribe_notice_emails', () => {
    test('a valid token switches its account off, once', async () => {
      const user = await ctx.createUser();
      expect((await setNoticeEmails(user.id, true)).body).toBe(true);
      const token = await tokenOf(user.id);

      const first = await rpc('unsubscribe_notice_emails', { p_token: token, p_version: 'v-unsub' }, { serviceRole: true });
      expect(first.status).toBe(200);
      expect(first.body).toBe(true);

      const second = await rpc('unsubscribe_notice_emails', { p_token: token, p_version: 'v-unsub' }, { serviceRole: true });
      expect(second.body).toBe(true);

      const rows = await noticeRowsOf(user);
      expect(rows.map(r => r.kind)).toEqual(['notice_emails', 'notice_emails_withdrawn']);
      expect(rows[1].version).toBe('v-unsub');
    });

    test('a token that matches no account returns false and changes nothing', async () => {
      const before = await noticeRowsOf(a);

      const res = await rpc('unsubscribe_notice_emails', { p_token: crypto.randomUUID(), p_version: 'v-unsub' }, { serviceRole: true });
      expect(res.status).toBe(200);
      expect(res.body).toBe(false);

      const noToken = await rpc('unsubscribe_notice_emails', { p_token: null, p_version: 'v-unsub' }, { serviceRole: true });
      expect(noToken.status).toBe(200);
      expect(noToken.body).toBe(false);

      expect(await noticeRowsOf(a)).toEqual(before);
    });

    test('deleting the account removes its token, so its old link stops working', async () => {
      const user = await ctx.createUser();
      expect((await setNoticeEmails(user.id, true)).body).toBe(true);
      const token = await tokenOf(user.id);

      await deleteAuthUser(user.id);

      expect(await tokenOf(user.id)).toBeNull();
      const res = await rpc('unsubscribe_notice_emails', { p_token: token, p_version: 'v-unsub' }, { serviceRole: true });
      expect(res.body).toBe(false);
    });
  });
});
