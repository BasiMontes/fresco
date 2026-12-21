import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';
import { describe, expect, test } from 'bun:test';
import { getDailyMealPushEnabled, setDailyMealPushEnabled } from './daily-push';

// FRESCO-1210 — the daily push switch: read from, and written to, the signed-in person's own profile row.
// A guessed "on" would send pushes nobody asked for, so a read failure throws and a write answers the state
// the database recorded. Only the Supabase client is replaced.

interface Call { table?: string, select?: string, update?: Record<string, unknown>, filters: Array<[string, unknown]> }

function fakeClient(opts: { user?: { id: string } | null, result?: { data: unknown, error: { message: string } | null } } = {}) {
  const call: Call = { filters: [] };
  const result = opts.result ?? { data: null, error: null };
  // Read: from().select().eq().maybeSingle(). Write: from().update().eq().select().
  const writeChain: Record<string, unknown> = {
    eq: (column: string, value: unknown) => { call.filters.push([column, value]); return writeChain; },
    select: async (columns: string) => { call.select = columns; return result; },
  };
  const readChain: Record<string, unknown> = {
    eq: (column: string, value: unknown) => { call.filters.push([column, value]); return readChain; },
    maybeSingle: async () => result,
  };
  const chain: Record<string, unknown> = {
    select: (columns: string) => { call.select = columns; return readChain; },
    update: (values: Record<string, unknown>) => { call.update = values; return writeChain; },
  };
  const supabase = {
    auth: { getUser: async () => ({ data: { user: opts.user === undefined ? { id: 'user-1' } : opts.user }, error: null }) },
    from: (table: string) => { call.table = table; return chain; },
  } as unknown as SupabaseClient<Database>;
  return { supabase, call };
}

describe('getDailyMealPushEnabled', () => {
  test('reads the person\'s own row by the id it is given, without asking the session', async () => {
    const { supabase, call } = fakeClient({ result: { data: { aviso_diario_push: true }, error: null } });

    expect(await getDailyMealPushEnabled(supabase, 'user-9')).toBe(true);
    expect(call.table).toBe('user_profiles');
    expect(call.select).toBe('aviso_diario_push');
    expect(call.filters).toEqual([['id', 'user-9']]);
  });

  test('without an id it uses the signed-in person', async () => {
    const { supabase, call } = fakeClient({ result: { data: { aviso_diario_push: false }, error: null } });

    expect(await getDailyMealPushEnabled(supabase, undefined)).toBe(false);
    expect(call.filters).toEqual([['id', 'user-1']]);
  });

  test('a person with no profile row has it off', async () => {
    const { supabase } = fakeClient({ result: { data: null, error: null } });

    expect(await getDailyMealPushEnabled(supabase, 'user-1')).toBe(false);
  });

  test('a read failure throws instead of guessing', async () => {
    const { supabase } = fakeClient({ result: { data: null, error: { message: 'boom' } } });

    await expect(getDailyMealPushEnabled(supabase, 'user-1')).rejects.toThrow('No se pudo leer el aviso diario');
  });

  test('no session and no id throws', async () => {
    const { supabase } = fakeClient({ user: null });

    await expect(getDailyMealPushEnabled(supabase, undefined)).rejects.toThrow('No hay una sesión autenticada');
  });
});

describe('setDailyMealPushEnabled', () => {
  test('updates the signed-in person\'s own row only and answers the state the database recorded', async () => {
    const { supabase, call } = fakeClient({ result: { data: [{ aviso_diario_push: true }], error: null } });

    expect(await setDailyMealPushEnabled(supabase, true)).toBe(true);
    expect(call.table).toBe('user_profiles');
    expect(call.update).toEqual({ aviso_diario_push: true });
    expect(call.filters).toEqual([['id', 'user-1']]);
  });

  test('a write that touched no row is an error, not a success', async () => {
    const { supabase } = fakeClient({ result: { data: [], error: null } });

    await expect(setDailyMealPushEnabled(supabase, true)).rejects.toThrow('no hay un perfil que actualizar');
  });

  test('a write failure throws', async () => {
    const { supabase } = fakeClient({ result: { data: null, error: { message: 'denied' } } });

    await expect(setDailyMealPushEnabled(supabase, false)).rejects.toThrow('No se pudo guardar el aviso diario: denied');
  });

  test('without a session it throws before writing', async () => {
    const { supabase, call } = fakeClient({ user: null });

    await expect(setDailyMealPushEnabled(supabase, true)).rejects.toThrow('No hay una sesión autenticada');
    expect(call.table).toBeUndefined();
  });
});
