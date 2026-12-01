import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';
import { describe, expect, test } from 'bun:test';
import { UserProfileError } from './errors';
import { updateHousehold } from './household';

interface Stub { user?: { id: string } | null, rows?: unknown[], error?: { message: string } | null }

function stubClient({ user = { id: 'user-1' }, rows = [{ id: 'user-1' }], error = null }: Stub = {}) {
  const writes: { table: string, values: unknown, id: string }[] = [];
  const client = {
    auth: { getUser: async () => ({ data: { user }, error: null }) },
    from: (table: string) => ({
      update: (values: unknown) => ({
        eq: (_column: string, id: string) => ({
          select: async () => {
            writes.push({ table, values, id });
            return { data: error ? null : rows, error };
          },
        }),
      }),
    }),
  } as unknown as SupabaseClient<Database>;
  return { client, writes };
}

describe('updateHousehold (FRESCO-1333)', () => {
  test('writes only the household of the signed-in profile, with the total derived', async () => {
    const { client, writes } = stubClient();

    await updateHousehold(client, { adultos: 2, ninos: 1 });

    expect(writes).toEqual([{ table: 'user_profiles', values: { adultos: 2, ninos: 1, num_personas: 3 }, id: 'user-1' }]);
  });

  test.each([
    [{ adultos: 0, ninos: 1 }],
    [{ adultos: 6, ninos: 5 }],
    [{ adultos: 2, ninos: -1 }],
    [{ adultos: 1.5, ninos: 0 }],
  ])('refuses %o without writing', async (household) => {
    const { client, writes } = stubClient();

    await expect(updateHousehold(client, household)).rejects.toBeInstanceOf(UserProfileError);
    expect(writes).toEqual([]);
  });

  test('refuses without a session', async () => {
    const { client, writes } = stubClient({ user: null });

    await expect(updateHousehold(client, { adultos: 2, ninos: 0 })).rejects.toBeInstanceOf(UserProfileError);
    expect(writes).toEqual([]);
  });

  test('fails when the database refuses the write', async () => {
    const { client } = stubClient({ error: { message: 'boom' } });

    await expect(updateHousehold(client, { adultos: 2, ninos: 0 })).rejects.toThrow('boom');
  });

  test('fails when no profile row was written', async () => {
    const { client } = stubClient({ rows: [] });

    await expect(updateHousehold(client, { adultos: 2, ninos: 0 })).rejects.toBeInstanceOf(UserProfileError);
  });
});
