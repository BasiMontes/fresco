/**
 * FRESCO-1449 — the table behind the voice shortcut token. Against the real database: only `service_role`
 * can read or write it (no client role, not even the owner of a row, which would let anyone with a session
 * read or copy a token hash), a person has one row, and a hash belongs to one person.
 *
 * Runs only when `RUN_DB_INTEGRATION=1` AND the local stack answers: `bun run test:db`. See tests/db/README.md.
 */

import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { createDbTestContext, rest, stackReachable } from './harness';

const RUN = process.env.RUN_DB_INTEGRATION === '1';
const reachable = RUN ? await stackReachable() : false;

const hash = () => crypto.randomUUID().replaceAll('-', '').repeat(2);
const later = () => new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();

describe.skipIf(!(RUN && reachable))('voice_access_tokens (real DB)', () => {
  const ctx = createDbTestContext();
  let one: Awaited<ReturnType<typeof ctx.createUser>>;
  let two: Awaited<ReturnType<typeof ctx.createUser>>;

  beforeAll(async () => {
    [one, two] = await Promise.all([ctx.createUser(), ctx.createUser()]);
  });

  afterAll(async () => ctx.cleanupAll());

  async function insertAsService(userId: string, tokenHash: string) {
    return rest('voice_access_tokens', {
      method: 'POST',
      serviceRole: true,
      prefer: 'return=minimal',
      body: { user_id: userId, token_hash: tokenHash, expires_at: later() },
    });
  }

  test('the service role can store and read a token, which is not found by anyone else\'s id', async () => {
    const tokenHash = hash();
    expect((await insertAsService(one.id, tokenHash)).status).toBeLessThan(300);

    const found = await rest('voice_access_tokens', { serviceRole: true, query: `token_hash=eq.${tokenHash}&select=user_id` });
    expect(found.body).toEqual([{ user_id: one.id }]);
    const other = await rest('voice_access_tokens', { serviceRole: true, query: `user_id=eq.${two.id}&select=user_id` });
    expect(other.body).toEqual([]);
  });

  test('a signed-in person cannot read their own row, nor write one', async () => {
    const read = await rest('voice_access_tokens', { token: one.token, query: `user_id=eq.${one.id}&select=token_hash` });
    expect(read.status).toBeGreaterThanOrEqual(400);

    const write = await rest('voice_access_tokens', {
      method: 'POST',
      token: two.token,
      prefer: 'return=minimal',
      body: { user_id: two.id, token_hash: hash(), expires_at: later() },
    });
    expect(write.status).toBeGreaterThanOrEqual(400);
  });

  test('an anonymous caller cannot read the table', async () => {
    const read = await rest('voice_access_tokens', { query: 'select=token_hash' });
    expect(read.status).toBeGreaterThanOrEqual(400);
  });

  test('a person has one token, and one hash belongs to one person', async () => {
    expect((await insertAsService(one.id, hash())).status).toBe(409);

    const shared = hash();
    expect((await insertAsService(two.id, shared)).status).toBeLessThan(300);
    const stolen = await rest('voice_access_tokens', {
      method: 'POST',
      serviceRole: true,
      prefer: 'return=minimal',
      body: { user_id: one.id, token_hash: shared, expires_at: later() },
    });
    expect(stolen.status).toBe(409);
  });
});
