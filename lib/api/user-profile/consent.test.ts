import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';
import { describe, expect, test } from 'bun:test';
import { getHasHealthDataConsent, getNoticeEmailsEnabled } from './consent';

// FRESCO-1078 — whether the user has recorded the health-data consent. The database
// refuses allergies and diet without it, so a wrong "yes" here hides the consent
// prompt and a wrong "no" asks again. Only the Supabase client is replaced.

interface Call { table?: string, select?: string, filters: Array<[string, unknown]>, limit?: number }

function fakeClient(result: { data: unknown[] | null, error: { message: string } | null }) {
  const call: Call = { filters: [] };
  const chain: Record<string, unknown> = {
    select: (columns: string) => { call.select = columns; return chain; },
    eq: (column: string, value: unknown) => { call.filters.push([column, value]); return chain; },
    limit: async (n: number) => { call.limit = n; return result; },
  };
  const supabase = { from: (table: string) => { call.table = table; return chain; } } as unknown as SupabaseClient<Database>;
  return { supabase, call };
}

describe('getHasHealthDataConsent', () => {
  test('is false without a user id, and does not query', async () => {
    const { supabase, call } = fakeClient({ data: [], error: null });
    expect(await getHasHealthDataConsent(supabase, undefined)).toBe(false);
    expect(call.table).toBeUndefined();
  });

  test('is true when the user has a health_data consent row of any version', async () => {
    const { supabase, call } = fakeClient({ data: [{ id: 'c1' }], error: null });
    expect(await getHasHealthDataConsent(supabase, 'user-1')).toBe(true);
    expect(call.table).toBe('user_consents');
    expect(call.filters).toEqual([['user_id', 'user-1'], ['kind', 'health_data']]);
    expect(call.limit).toBe(1);
  });

  test('is false when there is no row', async () => {
    const { supabase } = fakeClient({ data: [], error: null });
    expect(await getHasHealthDataConsent(supabase, 'user-1')).toBe(false);
  });

  test('is false when the query returns no data at all', async () => {
    const { supabase } = fakeClient({ data: null, error: null });
    expect(await getHasHealthDataConsent(supabase, 'user-1')).toBe(false);
  });

  test('throws, never answers no, when the query fails, so the caller chooses the fallback', async () => {
    const { supabase } = fakeClient({ data: null, error: { message: 'rls denied' } });
    await expect(getHasHealthDataConsent(supabase, 'user-1')).rejects.toThrow('No se pudo leer el consentimiento de datos de salud: rls denied');
  });
});

// FRESCO-1392 — the profile switch starts from this read. The registry is append-only, so the
// state is the latest notice row; a wrong "on" would show consent the person never gave.

interface NoticeCall { table?: string, select?: string, filters: Array<[string, unknown]>, kinds?: unknown, order?: [string, unknown], limit?: number }

function fakeNoticeClient(result: { data: Array<{ kind: string }> | null, error: { message: string } | null }) {
  const call: NoticeCall = { filters: [] };
  const chain: Record<string, unknown> = {
    select: (columns: string) => { call.select = columns; return chain; },
    eq: (column: string, value: unknown) => { call.filters.push([column, value]); return chain; },
    in: (column: string, values: unknown) => { call.kinds = [column, values]; return chain; },
    order: (column: string, options: unknown) => { call.order = [column, options]; return chain; },
    limit: async (n: number) => { call.limit = n; return result; },
  };
  const supabase = { from: (table: string) => { call.table = table; return chain; } } as unknown as SupabaseClient<Database>;
  return { supabase, call };
}

describe('getNoticeEmailsEnabled', () => {
  test('is false without a user id, and does not query', async () => {
    const { supabase, call } = fakeNoticeClient({ data: [], error: null });
    expect(await getNoticeEmailsEnabled(supabase, undefined)).toBe(false);
    expect(call.table).toBeUndefined();
  });

  test('reads only the latest notice row of the user', async () => {
    const { supabase, call } = fakeNoticeClient({ data: [{ kind: 'notice_emails' }], error: null });
    expect(await getNoticeEmailsEnabled(supabase, 'user-1')).toBe(true);
    expect(call.table).toBe('user_consents');
    expect(call.filters).toEqual([['user_id', 'user-1']]);
    expect(call.kinds).toEqual(['kind', ['notice_emails', 'notice_emails_withdrawn']]);
    expect(call.order).toEqual(['accepted_at', { ascending: false }]);
    expect(call.limit).toBe(1);
  });

  test('is false when the latest row is a withdrawal', async () => {
    const { supabase } = fakeNoticeClient({ data: [{ kind: 'notice_emails_withdrawn' }], error: null });
    expect(await getNoticeEmailsEnabled(supabase, 'user-1')).toBe(false);
  });

  test('is false when the person never touched the switch', async () => {
    const { supabase } = fakeNoticeClient({ data: [], error: null });
    expect(await getNoticeEmailsEnabled(supabase, 'user-1')).toBe(false);
  });

  test('throws, never answers off, when the query fails, so the caller chooses the fallback', async () => {
    const { supabase } = fakeNoticeClient({ data: null, error: { message: 'rls denied' } });
    await expect(getNoticeEmailsEnabled(supabase, 'user-1')).rejects.toThrow('No se pudo leer si tienes activados los avisos por correo: rls denied');
  });
});
