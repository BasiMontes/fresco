import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';
import { describe, expect, test } from 'bun:test';
import { hashVoiceToken } from './token';
import { createVoiceToken, findVoiceTokenOwner, getVoiceTokenStatus, revokeVoiceToken } from './token-store';

// FRESCO-1449 — the table of voice tokens: only the hash is written, a new token replaces the old one, a
// revoked or expired one is not found, and a database failure throws instead of reading as "valid".

interface Recorded { table?: string, selected?: string, upsert?: { row: Record<string, unknown>, options: unknown }, deleted?: Array<[string, unknown]>, selectFilters: Array<[string, unknown]>, update?: Record<string, unknown>, updateFilters: Array<[string, unknown]> }

function fakeClient(opts: { write?: { message: string } | null, read?: { data: unknown, error: { message: string } | null }, stamp?: { message: string } | null } = {}) {
  const rec: Recorded = { selectFilters: [], updateFilters: [] };
  const read = opts.read ?? { data: null, error: null };
  const readChain = {
    eq: (column: string, value: unknown) => { rec.selectFilters.push([column, value]); return readChain; },
    gt: (column: string, value: unknown) => { rec.selectFilters.push([`${column}>`, value]); return readChain; },
    maybeSingle: async () => read,
  };
  const updateChain = {
    eq: async (column: string, value: unknown) => { rec.updateFilters.push([column, value]); return { error: opts.stamp ?? null }; },
  };
  const deleteChain = {
    eq: async (column: string, value: unknown) => { (rec.deleted ??= []).push([column, value]); return { error: opts.write ?? null }; },
  };
  const client = {
    from: (table: string) => {
      rec.table = table;
      return {
        upsert: async (row: Record<string, unknown>, options: unknown) => { rec.upsert = { row, options }; return { error: opts.write ?? null }; },
        delete: () => deleteChain,
        select: (columns: string) => { rec.selected = columns; return readChain; },
        update: (values: Record<string, unknown>) => { rec.update = values; return updateChain; },
      };
    },
  } as unknown as SupabaseClient<Database>;
  return { client, rec };
}

const NOW = new Date('2026-12-21T10:00:00Z');

describe('createVoiceToken', () => {
  test('stores only the hash, with an expiry in 90 days, replacing the person\'s earlier token', async () => {
    const { client, rec } = fakeClient();

    const { token, expiresAt } = await createVoiceToken(client, { userId: 'user-1', now: NOW });

    expect(rec.table).toBe('voice_access_tokens');
    expect(rec.upsert?.row).toMatchObject({ user_id: 'user-1', token_hash: hashVoiceToken(token), expires_at: '2027-03-21T10:00:00.000Z', last_used_at: null });
    expect(JSON.stringify(rec.upsert?.row)).not.toContain(token);
    expect(rec.upsert?.options).toEqual({ onConflict: 'user_id' });
    expect(expiresAt.toISOString()).toBe('2027-03-21T10:00:00.000Z');
  });

  test('a write failure throws and gives out no token', async () => {
    const { client } = fakeClient({ write: { message: 'boom' } });

    await expect(createVoiceToken(client, { userId: 'user-1' })).rejects.toThrow('No se pudo crear el acceso de voz: boom');
  });
});

describe('revokeVoiceToken', () => {
  test('deletes the row of that person', async () => {
    const { client, rec } = fakeClient();

    await revokeVoiceToken(client, 'user-1');

    expect(rec.deleted).toEqual([['user_id', 'user-1']]);
  });

  test('a failure throws', async () => {
    const { client } = fakeClient({ write: { message: 'boom' } });

    await expect(revokeVoiceToken(client, 'user-1')).rejects.toThrow('No se pudo revocar el acceso de voz: boom');
  });
});

describe('findVoiceTokenOwner', () => {
  test('looks the hash up among the unexpired tokens and stamps its use', async () => {
    const { client, rec } = fakeClient({ read: { data: { user_id: 'user-1' }, error: null } });

    expect(await findVoiceTokenOwner(client, { tokenHash: 'abc', now: NOW })).toBe('user-1');
    expect(rec.selectFilters).toEqual([['token_hash', 'abc'], ['expires_at>', NOW.toISOString()]]);
    expect(rec.update).toEqual({ last_used_at: NOW.toISOString() });
    expect(rec.updateFilters).toEqual([['user_id', 'user-1']]);
  });

  test('an unknown, replaced, revoked or expired token has no owner', async () => {
    const { client, rec } = fakeClient({ read: { data: null, error: null } });

    expect(await findVoiceTokenOwner(client, { tokenHash: 'abc' })).toBeNull();
    expect(rec.update).toBeUndefined();
  });

  test('a failed stamp does not turn a valid token into an error', async () => {
    const { client } = fakeClient({ read: { data: { user_id: 'user-1' }, error: null }, stamp: { message: 'boom' } });
    const original = console.error;
    console.error = () => {};
    try {
      expect(await findVoiceTokenOwner(client, { tokenHash: 'abc' })).toBe('user-1');
    }
    finally {
      console.error = original;
    }
  });

  test('a read failure throws instead of reading as valid or as invalid', async () => {
    const { client } = fakeClient({ read: { data: null, error: { message: 'boom' } } });

    await expect(findVoiceTokenOwner(client, { tokenHash: 'abc' })).rejects.toThrow('No se pudo comprobar el acceso de voz: boom');
  });
});

describe('getVoiceTokenStatus', () => {
  test('reads only the end and last use of the person\'s live token, never the hash', async () => {
    const { client, rec } = fakeClient({ read: { data: { expires_at: '2027-03-21T10:00:00Z', last_used_at: null }, error: null } });

    expect(await getVoiceTokenStatus(client, { userId: 'user-1', now: NOW })).toEqual({ expiresAt: '2027-03-21T10:00:00Z', lastUsedAt: null });
    expect(rec.selected).toBe('expires_at, last_used_at');
    expect(rec.selectFilters).toEqual([['user_id', 'user-1'], ['expires_at>', NOW.toISOString()]]);
  });

  test('null when there is no live token', async () => {
    const { client } = fakeClient();

    expect(await getVoiceTokenStatus(client, { userId: 'user-1', now: NOW })).toBeNull();
  });

  test('a database failure throws', async () => {
    const { client } = fakeClient({ read: { data: null, error: { message: 'down' } } });

    await expect(getVoiceTokenStatus(client, { userId: 'user-1', now: NOW })).rejects.toThrow('No se pudo leer el acceso de voz');
  });
});
