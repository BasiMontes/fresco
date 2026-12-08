import type { SupabaseClient } from '@supabase/supabase-js';
import type { OnboardingProfilePayload } from './user-profile';
import type { Database } from '@/lib/supabase/types';
import { describe, expect, test } from 'bun:test';
import { NOMBRE_TOO_LONG_MESSAGE, PROFILE_TOO_LARGE_MESSAGE } from '@/lib/api/user-profile/errors';
import { createMockClient } from '@/lib/fixtures/mock-supabase-client';
import { dismissShoppingNotice, dismissUnmarkedDishesNotice, getShoppingNotice, getShouldShowRoutesNotice, getShouldShowWelcomeNotice, getUnmarkedDishesNotice, getUserNombre, getUserPlan, getUserTrialAvailable, hasUserProfile, markNewRecipesSeen, markRoutesNoticeDismissed, markWelcomeNoticeSeen, updateNombre, upsertUserProfile, UserProfileError } from './user-profile';

const SAMPLE_PAYLOAD: OnboardingProfilePayload = {
  num_personas: 3,
  adultos: 2,
  ninos: 1,
  dieta_vegetariano: true,
  dieta_vegano: true,
  dieta_sin_gluten: false,
  dieta_sin_lactosa: false,
  dieta_sin_huevo: false,
  dieta_keto: false,
  dieta_halal: false,
  alergenos: ['gluten'],
  ingredientes_odiados: ['cebolla'],
  cocinas_favoritas: ['española'],
};

/**
 * bun-types' `.rejects.toThrow()` is typed as returning `void` (not a
 * `Promise`), so `await expect(promise).rejects.toThrow(...)` trips this
 * repo's `ts/await-thenable` lint rule. A plain try/catch avoids the false
 * positive without weakening the assertion.
 */
async function expectRejection(promise: Promise<unknown>): Promise<void> {
  let thrownError: unknown;
  try {
    await promise;
  }
  catch (error) {
    thrownError = error;
  }
  expect(thrownError).toBeInstanceOf(UserProfileError);
}

async function rejectionMessage(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  }
  catch (error) {
    return (error as Error).message;
  }
  throw new Error('expected a rejection');
}

describe('upsertUserProfile', () => {
  // FRESCO-914: `user_profiles` caps the size of a profile; a refused save says so in words.
  test('says the profile is too large, not Postgres\' constraint text, when a CHECK refuses the save', async () => {
    const { client } = createMockClient({ userId: 'user-123', errorMessage: 'new row for relation "user_profiles" violates check constraint "user_profiles_lists_bounds"', errorCode: '23514' });

    const message = await rejectionMessage(upsertUserProfile(client, SAMPLE_PAYLOAD));

    expect(message).toBe(PROFILE_TOO_LARGE_MESSAGE);
    expect(message).not.toContain('constraint');
  });

  test('keeps the generic message, with the cause, for any other database error', async () => {
    const { client } = createMockClient({ userId: 'user-123', errorMessage: 'connection reset', errorCode: '08006' });

    expect(await rejectionMessage(upsertUserProfile(client, SAMPLE_PAYLOAD))).toContain('No se pudo guardar el perfil: connection reset');
  });

  test('builds the expected payload shape, keyed by the authenticated user id', async () => {
    const { client, callsOf } = createMockClient({ userId: 'user-123' });

    await upsertUserProfile(client, SAMPLE_PAYLOAD);

    expect(callsOf('upsert')).toHaveLength(1);
    expect(callsOf('upsert')[0]?.[0]).toEqual({ id: 'user-123', ...SAMPLE_PAYLOAD });
  });

  test('throws UserProfileError when there is no authenticated session', async () => {
    const { client } = createMockClient({});

    await expectRejection(upsertUserProfile(client, SAMPLE_PAYLOAD));
  });

  test('throws UserProfileError when the upsert itself fails', async () => {
    const { client } = createMockClient({ userId: 'user-123', errorMessage: 'constraint violation' });

    await expectRejection(upsertUserProfile(client, SAMPLE_PAYLOAD));
  });

  test('throws UserProfileError for an allergen outside the curated allow-list, without calling upsert', async () => {
    const { client, callsOf } = createMockClient({ userId: 'user-123' });

    await expectRejection(upsertUserProfile(client, { ...SAMPLE_PAYLOAD, alergenos: ['not-a-real-allergen'] }));
    expect(callsOf('upsert')).toHaveLength(0);
  });

  test('throws UserProfileError for a disliked ingredient outside the curated allow-list, without calling upsert', async () => {
    const { client, callsOf } = createMockClient({ userId: 'user-123' });

    await expectRejection(upsertUserProfile(client, { ...SAMPLE_PAYLOAD, ingredientes_odiados: ['not-a-real-ingredient'] }));
    expect(callsOf('upsert')).toHaveLength(0);
  });
});

/** Minimal mock client exposing `.select().eq().maybeSingle()` — all `getUserPlan()` calls. */
function createPlanMockClient(options: { userId?: string, planRow?: { plan: string } | null, dbErrorMessage?: string } = {}) {
  const mock = {
    auth: {
      getUser: async () => (
        options.userId
          ? { data: { user: { id: options.userId } }, error: null }
          : { data: { user: null }, error: null }
      ),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: options.dbErrorMessage ? null : (options.planRow ?? null),
            error: options.dbErrorMessage ? { message: options.dbErrorMessage } : null,
          }),
        }),
      }),
    }),
  };

  return { client: mock as unknown as SupabaseClient<Database> };
}

describe('getUserPlan', () => {
  test('returns the profile\'s plan when a row exists', async () => {
    const { client } = createPlanMockClient({ userId: 'user-123', planRow: { plan: 'pro' } });

    const result = await getUserPlan(client);

    expect(result).toBe('pro');
  });

  test('defaults to \'free\' when no profile row exists yet', async () => {
    const { client } = createPlanMockClient({ userId: 'user-123', planRow: null });

    const result = await getUserPlan(client);

    expect(result).toBe('free');
  });

  test('throws UserProfileError on a real database error', async () => {
    const { client } = createPlanMockClient({ userId: 'user-123', dbErrorMessage: 'connection reset' });

    await expectRejection(getUserPlan(client));
  });

  test('throws UserProfileError when there is no authenticated session', async () => {
    const { client } = createPlanMockClient({});

    await expectRejection(getUserPlan(client));
  });
});

/** Minimal mock client exposing `.select().eq().maybeSingle()` — all `hasUserProfile()` calls. */
function createHasProfileMockClient(options: { profileRow?: { id: string } | null, dbErrorMessage?: string } = {}) {
  const eqCalls: unknown[] = [];

  const mock = {
    from: () => ({
      select: () => ({
        eq: (_column: string, value: unknown) => {
          eqCalls.push(value);

          return {
            maybeSingle: async () => ({
              data: options.dbErrorMessage ? null : (options.profileRow ?? null),
              error: options.dbErrorMessage ? { message: options.dbErrorMessage } : null,
            }),
          };
        },
      }),
    }),
  };

  return { client: mock as unknown as SupabaseClient<Database>, eqCalls };
}

describe('hasUserProfile', () => {
  test('returns true when a profile row exists', async () => {
    const { client, eqCalls } = createHasProfileMockClient({ profileRow: { id: 'user-123' } });

    const result = await hasUserProfile(client, 'user-123');

    expect(result).toBe(true);
    expect(eqCalls).toEqual(['user-123']);
  });

  test('returns false when no profile row exists', async () => {
    const { client } = createHasProfileMockClient({ profileRow: null });

    const result = await hasUserProfile(client, 'user-123');

    expect(result).toBe(false);
  });

  test('scopes the lookup to the given userId', async () => {
    const { client, eqCalls } = createHasProfileMockClient({ profileRow: { id: 'user-456' } });

    await hasUserProfile(client, 'user-456');

    expect(eqCalls).toEqual(['user-456']);
  });

  test('throws UserProfileError on a real database error', async () => {
    const { client } = createHasProfileMockClient({ dbErrorMessage: 'connection reset' });

    await expectRejection(hasUserProfile(client, 'user-123'));
  });
});

/** Minimal mock client exposing `.update().eq()` — all `updateNombre()` calls. */
function createUpdateNombreMockClient(options: { userId?: string, updateErrorMessage?: string, updateErrorCode?: string } = {}) {
  const updateCalls: unknown[] = [];

  const mock = {
    auth: {
      getUser: async () => (
        options.userId
          ? { data: { user: { id: options.userId } }, error: null }
          : { data: { user: null }, error: null }
      ),
    },
    from: () => ({
      update: (payload: unknown) => ({
        eq: async () => {
          updateCalls.push(payload);
          return { error: options.updateErrorMessage ? { message: options.updateErrorMessage, code: options.updateErrorCode } : null };
        },
      }),
    }),
  };

  return { client: mock as unknown as SupabaseClient<Database>, updateCalls };
}

describe('updateNombre', () => {
  test('says the name is too long when the CHECK on the name refuses it (FRESCO-914)', async () => {
    const { client } = createUpdateNombreMockClient({ userId: 'user-123', updateErrorMessage: 'violates check constraint "user_profiles_text_bounds"', updateErrorCode: '23514' });

    const message = await rejectionMessage(updateNombre(client, 'a'.repeat(81)));

    expect(message).toBe(NOMBRE_TOO_LONG_MESSAGE);
    expect(message).toContain('80');
  });

  test('updates the trimmed nombre for the authenticated user', async () => {
    const { client, updateCalls } = createUpdateNombreMockClient({ userId: 'user-123' });

    await updateNombre(client, '  Laura  ');

    expect(updateCalls).toHaveLength(1);
    expect(updateCalls[0]).toEqual({ nombre: 'Laura' });
  });

  test('throws UserProfileError for an empty string, without calling update', async () => {
    const { client, updateCalls } = createUpdateNombreMockClient({ userId: 'user-123' });

    await expectRejection(updateNombre(client, ''));
    expect(updateCalls).toHaveLength(0);
  });

  test('throws UserProfileError for a whitespace-only string, without calling update', async () => {
    const { client, updateCalls } = createUpdateNombreMockClient({ userId: 'user-123' });

    await expectRejection(updateNombre(client, '   '));
    expect(updateCalls).toHaveLength(0);
  });

  test('throws UserProfileError when there is no authenticated session', async () => {
    const { client } = createUpdateNombreMockClient({});

    await expectRejection(updateNombre(client, 'Laura'));
  });

  test('throws UserProfileError when the update itself fails', async () => {
    const { client } = createUpdateNombreMockClient({ userId: 'user-123', updateErrorMessage: 'constraint violation' });

    await expectRejection(updateNombre(client, 'Laura'));
  });
});

/** Minimal mock client exposing `.select().eq().maybeSingle()` — all `getUserNombre()` calls. */
function createNombreMockClient(options: { userId?: string, nombreRow?: { nombre: string | null } | null, dbErrorMessage?: string } = {}) {
  const getUserCalls: unknown[] = [];
  const eqCalls: unknown[] = [];

  const mock = {
    auth: {
      getUser: async () => {
        getUserCalls.push(undefined);
        return options.userId
          ? { data: { user: { id: options.userId } }, error: null }
          : { data: { user: null }, error: null };
      },
    },
    from: () => ({
      select: () => ({
        eq: (_column: string, value: string) => {
          eqCalls.push(value);
          return {
            maybeSingle: async () => ({
              data: options.dbErrorMessage ? null : (options.nombreRow ?? null),
              error: options.dbErrorMessage ? { message: options.dbErrorMessage } : null,
            }),
          };
        },
      }),
    }),
  };

  return { client: mock as unknown as SupabaseClient<Database>, getUserCalls, eqCalls };
}

describe('getUserNombre', () => {
  test('returns the profile\'s nombre when a row exists with a value', async () => {
    const { client } = createNombreMockClient({ userId: 'user-123', nombreRow: { nombre: 'Laura' } });

    const result = await getUserNombre(client);

    expect(result).toBe('Laura');
  });

  test('returns null when the row exists but nombre is unset', async () => {
    const { client } = createNombreMockClient({ userId: 'user-123', nombreRow: { nombre: null } });

    const result = await getUserNombre(client);

    expect(result).toBeNull();
  });

  test('returns null when no profile row exists yet', async () => {
    const { client } = createNombreMockClient({ userId: 'user-123', nombreRow: null });

    const result = await getUserNombre(client);

    expect(result).toBeNull();
  });

  test('throws UserProfileError on a real database error', async () => {
    const { client } = createNombreMockClient({ userId: 'user-123', dbErrorMessage: 'connection reset' });

    await expectRejection(getUserNombre(client));
  });

  test('throws UserProfileError when there is no authenticated session', async () => {
    const { client } = createNombreMockClient({});

    await expectRejection(getUserNombre(client));
  });

  test('without a userId argument, resolves the user via an internal auth.getUser() call', async () => {
    const { client, getUserCalls, eqCalls } = createNombreMockClient({ userId: 'user-123', nombreRow: { nombre: 'Laura' } });

    const result = await getUserNombre(client);

    expect(result).toBe('Laura');
    expect(getUserCalls).toHaveLength(1);
    expect(eqCalls).toEqual(['user-123']);
  });

  test('with a userId argument, skips the internal auth.getUser() call and queries by the given id', async () => {
    const { client, getUserCalls, eqCalls } = createNombreMockClient({ nombreRow: { nombre: 'Laura' } });

    const result = await getUserNombre(client, 'user-456');

    expect(result).toBe('Laura');
    expect(getUserCalls).toHaveLength(0);
    expect(eqCalls).toEqual(['user-456']);
  });
});

/** Minimal mock client exposing `.select().eq().maybeSingle()` — all `getShouldShowWelcomeNotice()` calls. */
function createWelcomeNoticeMockClient(options: { userId?: string, row?: { aviso_bienvenida_visto: boolean } | null, dbErrorMessage?: string } = {}) {
  const mock = {
    auth: {
      getUser: async () => (
        options.userId
          ? { data: { user: { id: options.userId } }, error: null }
          : { data: { user: null }, error: null }
      ),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: options.dbErrorMessage ? null : (options.row ?? null),
            error: options.dbErrorMessage ? { message: options.dbErrorMessage } : null,
          }),
        }),
      }),
    }),
  };

  return { client: mock as unknown as SupabaseClient<Database> };
}

describe('getShouldShowWelcomeNotice', () => {
  test('returns true when a profile row exists and the notice is unseen', async () => {
    const { client } = createWelcomeNoticeMockClient({ userId: 'user-123', row: { aviso_bienvenida_visto: false } });

    const result = await getShouldShowWelcomeNotice(client);

    expect(result).toBe(true);
  });

  test('returns false when the notice was already seen', async () => {
    const { client } = createWelcomeNoticeMockClient({ userId: 'user-123', row: { aviso_bienvenida_visto: true } });

    const result = await getShouldShowWelcomeNotice(client);

    expect(result).toBe(false);
  });

  test('returns false when no profile row exists yet (onboarding not completed)', async () => {
    const { client } = createWelcomeNoticeMockClient({ userId: 'user-123', row: null });

    const result = await getShouldShowWelcomeNotice(client);

    expect(result).toBe(false);
  });

  test('throws UserProfileError on a real database error', async () => {
    const { client } = createWelcomeNoticeMockClient({ userId: 'user-123', dbErrorMessage: 'connection reset' });

    await expectRejection(getShouldShowWelcomeNotice(client));
  });

  test('throws UserProfileError when there is no authenticated session', async () => {
    const { client } = createWelcomeNoticeMockClient({});

    await expectRejection(getShouldShowWelcomeNotice(client));
  });
});

/** Minimal mock client exposing `.update().eq()` — all `markWelcomeNoticeSeen()` calls. */
function createMarkWelcomeNoticeSeenMockClient(options: { userId?: string, updateErrorMessage?: string } = {}) {
  const updateCalls: unknown[] = [];

  const mock = {
    auth: {
      getUser: async () => (
        options.userId
          ? { data: { user: { id: options.userId } }, error: null }
          : { data: { user: null }, error: null }
      ),
    },
    from: () => ({
      update: (payload: unknown) => ({
        eq: async () => {
          updateCalls.push(payload);
          return { error: options.updateErrorMessage ? { message: options.updateErrorMessage } : null };
        },
      }),
    }),
  };

  return { client: mock as unknown as SupabaseClient<Database>, updateCalls };
}

describe('markWelcomeNoticeSeen', () => {
  test('marks the notice as seen for the authenticated user', async () => {
    const { client, updateCalls } = createMarkWelcomeNoticeSeenMockClient({ userId: 'user-123' });

    await markWelcomeNoticeSeen(client);

    expect(updateCalls).toHaveLength(1);
    expect(updateCalls[0]).toEqual({ aviso_bienvenida_visto: true });
  });

  test('with a userId argument, skips the internal auth.getUser() call', async () => {
    const { client, updateCalls } = createMarkWelcomeNoticeSeenMockClient({});

    await markWelcomeNoticeSeen(client, 'user-456');

    expect(updateCalls).toHaveLength(1);
  });

  test('throws UserProfileError when there is no authenticated session', async () => {
    const { client } = createMarkWelcomeNoticeSeenMockClient({});

    await expectRejection(markWelcomeNoticeSeen(client));
  });

  test('throws UserProfileError when the update itself fails', async () => {
    const { client } = createMarkWelcomeNoticeSeenMockClient({ userId: 'user-123', updateErrorMessage: 'constraint violation' });

    await expectRejection(markWelcomeNoticeSeen(client));
  });
});

// FRESCO-1395: opening the Centro de Avisos records the time, so the recipes published until then stop lighting the bell dot.
describe('markNewRecipesSeen', () => {
  test('records the current time as the last visit of the authenticated user', async () => {
    const { client, updateCalls } = createMarkWelcomeNoticeSeenMockClient({ userId: 'user-123' });
    const before = Date.now();

    await markNewRecipesSeen(client);

    expect(updateCalls).toHaveLength(1);
    const { aviso_recetas_visto_at: seenAt } = updateCalls[0] as { aviso_recetas_visto_at: string };
    expect(Object.keys(updateCalls[0] as object)).toEqual(['aviso_recetas_visto_at']);
    expect(Date.parse(seenAt)).toBeGreaterThanOrEqual(before);
    expect(Date.parse(seenAt)).toBeLessThanOrEqual(Date.now());
  });

  test('with a userId argument, skips the internal auth.getUser() call', async () => {
    const { client, updateCalls } = createMarkWelcomeNoticeSeenMockClient({});

    await markNewRecipesSeen(client, 'user-456');

    expect(updateCalls).toHaveLength(1);
  });

  test('throws UserProfileError when there is no session or the update fails', async () => {
    await expectRejection(markNewRecipesSeen(createMarkWelcomeNoticeSeenMockClient({}).client));
    await expectRejection(markNewRecipesSeen(createMarkWelcomeNoticeSeenMockClient({ userId: 'user-123', updateErrorMessage: 'constraint violation' }).client));
  });
});

/** Minimal mock client exposing `.select().eq().maybeSingle()` — all `getShouldShowRoutesNotice()` calls. */
function createRoutesNoticeMockClient(options: { userId?: string, row?: { aviso_rutas_descartado: boolean } | null, dbErrorMessage?: string } = {}) {
  const mock = {
    auth: {
      getUser: async () => (
        options.userId
          ? { data: { user: { id: options.userId } }, error: null }
          : { data: { user: null }, error: null }
      ),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: options.dbErrorMessage ? null : (options.row ?? null),
            error: options.dbErrorMessage ? { message: options.dbErrorMessage } : null,
          }),
        }),
      }),
    }),
  };

  return { client: mock as unknown as SupabaseClient<Database> };
}

describe('getShouldShowRoutesNotice', () => {
  test('returns true when a profile row exists and the notice is not dismissed', async () => {
    const { client } = createRoutesNoticeMockClient({ userId: 'user-123', row: { aviso_rutas_descartado: false } });

    const result = await getShouldShowRoutesNotice(client);

    expect(result).toBe(true);
  });

  test('returns false when the notice was already dismissed', async () => {
    const { client } = createRoutesNoticeMockClient({ userId: 'user-123', row: { aviso_rutas_descartado: true } });

    const result = await getShouldShowRoutesNotice(client);

    expect(result).toBe(false);
  });

  test('returns false when no profile row exists yet (onboarding not completed)', async () => {
    const { client } = createRoutesNoticeMockClient({ userId: 'user-123', row: null });

    const result = await getShouldShowRoutesNotice(client);

    expect(result).toBe(false);
  });

  test('throws UserProfileError on a real database error', async () => {
    const { client } = createRoutesNoticeMockClient({ userId: 'user-123', dbErrorMessage: 'connection reset' });

    await expectRejection(getShouldShowRoutesNotice(client));
  });

  test('throws UserProfileError when there is no authenticated session', async () => {
    const { client } = createRoutesNoticeMockClient({});

    await expectRejection(getShouldShowRoutesNotice(client));
  });
});

/** Minimal mock client exposing `.update().eq()` — all `markRoutesNoticeDismissed()` calls. */
function createMarkRoutesNoticeDismissedMockClient(options: { userId?: string, updateErrorMessage?: string } = {}) {
  const updateCalls: unknown[] = [];

  const mock = {
    auth: {
      getUser: async () => (
        options.userId
          ? { data: { user: { id: options.userId } }, error: null }
          : { data: { user: null }, error: null }
      ),
    },
    from: () => ({
      update: (payload: unknown) => ({
        eq: async () => {
          updateCalls.push(payload);
          return { error: options.updateErrorMessage ? { message: options.updateErrorMessage } : null };
        },
      }),
    }),
  };

  return { client: mock as unknown as SupabaseClient<Database>, updateCalls };
}

describe('markRoutesNoticeDismissed', () => {
  test('marks the notice as dismissed for the authenticated user', async () => {
    const { client, updateCalls } = createMarkRoutesNoticeDismissedMockClient({ userId: 'user-123' });

    await markRoutesNoticeDismissed(client);

    expect(updateCalls).toHaveLength(1);
    expect(updateCalls[0]).toEqual({ aviso_rutas_descartado: true });
  });

  test('with a userId argument, skips the internal auth.getUser() call', async () => {
    const { client, updateCalls } = createMarkRoutesNoticeDismissedMockClient({});

    await markRoutesNoticeDismissed(client, 'user-456');

    expect(updateCalls).toHaveLength(1);
  });

  test('throws UserProfileError when there is no authenticated session', async () => {
    const { client } = createMarkRoutesNoticeDismissedMockClient({});

    await expectRejection(markRoutesNoticeDismissed(client));
  });

  test('throws UserProfileError when the update itself fails', async () => {
    const { client } = createMarkRoutesNoticeDismissedMockClient({ userId: 'user-123', updateErrorMessage: 'constraint violation' });

    await expectRejection(markRoutesNoticeDismissed(client));
  });
});

describe('dismissShoppingNotice', () => {
  test('stores the closed week for the authenticated user', async () => {
    const { client, updateCalls } = createMarkRoutesNoticeDismissedMockClient({ userId: 'user-123' });

    await dismissShoppingNotice(client, { semanaIso: '2026-W51' });

    expect(updateCalls).toEqual([{ aviso_compra_descartado_semana: '2026-W51' }]);
  });

  test('with a userId argument, skips the internal auth.getUser() call', async () => {
    const { client, updateCalls } = createMarkRoutesNoticeDismissedMockClient({});

    await dismissShoppingNotice(client, { semanaIso: '2026-W51', userId: 'user-456' });

    expect(updateCalls).toHaveLength(1);
  });

  test('throws UserProfileError when there is no authenticated session', async () => {
    const { client } = createMarkRoutesNoticeDismissedMockClient({});

    await expectRejection(dismissShoppingNotice(client, { semanaIso: '2026-W51' }));
  });

  test('throws UserProfileError when the update itself fails', async () => {
    const { client } = createMarkRoutesNoticeDismissedMockClient({ userId: 'user-123', updateErrorMessage: 'check violation' });

    await expectRejection(dismissShoppingNotice(client, { semanaIso: 'later' }));
  });
});

/** Mock client for `getShoppingNotice()`: only `.rpc('get_shopping_notice')`. */
function createShoppingNoticeMockClient(answer: { rows?: { meal_plan_id: string, semana_iso: string }[] | null, errorMessage?: string }) {
  const rpcCalls: unknown[][] = [];
  const client = {
    rpc: async (...args: unknown[]) => {
      rpcCalls.push(args);
      return answer.errorMessage
        ? { data: null, error: { message: answer.errorMessage } }
        : { data: answer.rows ?? null, error: null };
    },
  } as unknown as SupabaseClient<Database>;
  return { client, rpcCalls };
}

describe('getShoppingNotice', () => {
  test('returns the menu and week the database names, asking with no identity at all', async () => {
    const { client, rpcCalls } = createShoppingNoticeMockClient({ rows: [{ meal_plan_id: 'plan-1', semana_iso: '2026-W51' }] });

    expect(await getShoppingNotice(client)).toEqual({ mealPlanId: 'plan-1', semanaIso: '2026-W51' });
    expect(rpcCalls).toEqual([['get_shopping_notice']]);
  });

  test('is null when the database names no menu', async () => {
    expect(await getShoppingNotice(createShoppingNoticeMockClient({ rows: [] }).client)).toBeNull();
    expect(await getShoppingNotice(createShoppingNoticeMockClient({ rows: null }).client)).toBeNull();
  });

  test('a failed read is an error, never "no notice"', async () => {
    await expectRejection(getShoppingNotice(createShoppingNoticeMockClient({ errorMessage: 'boom' }).client));
  });
});

describe('dismissUnmarkedDishesNotice', () => {
  test('stores the closed week for the authenticated user', async () => {
    const { client, updateCalls } = createMarkRoutesNoticeDismissedMockClient({ userId: 'user-123' });

    await dismissUnmarkedDishesNotice(client, { semanaIso: '2026-W50' });

    expect(updateCalls).toEqual([{ aviso_platos_descartado_semana: '2026-W50' }]);
  });

  test('with a userId argument, skips the internal auth.getUser() call', async () => {
    const { client, updateCalls } = createMarkRoutesNoticeDismissedMockClient({});

    await dismissUnmarkedDishesNotice(client, { semanaIso: '2026-W50', userId: 'user-456' });

    expect(updateCalls).toHaveLength(1);
  });

  test('throws UserProfileError when there is no authenticated session', async () => {
    const { client } = createMarkRoutesNoticeDismissedMockClient({});

    await expectRejection(dismissUnmarkedDishesNotice(client, { semanaIso: '2026-W50' }));
  });

  test('throws UserProfileError when the update itself fails', async () => {
    const { client } = createMarkRoutesNoticeDismissedMockClient({ userId: 'user-123', updateErrorMessage: 'check violation' });

    await expectRejection(dismissUnmarkedDishesNotice(client, { semanaIso: 'later' }));
  });
});

/** Mock client for `getUnmarkedDishesNotice()`: only `.rpc('get_unmarked_dishes_notice')`. */
function createUnmarkedDishesMockClient(answer: { rows?: { meal_plan_id: string, semana_iso: string, platos_sin_marcar: number }[] | null, errorMessage?: string }) {
  const rpcCalls: unknown[][] = [];
  const client = {
    rpc: async (...args: unknown[]) => {
      rpcCalls.push(args);
      return answer.errorMessage
        ? { data: null, error: { message: answer.errorMessage } }
        : { data: answer.rows ?? null, error: null };
    },
  } as unknown as SupabaseClient<Database>;
  return { client, rpcCalls };
}

describe('getUnmarkedDishesNotice', () => {
  test('returns the week and the count the database names, asking with no identity at all', async () => {
    const { client, rpcCalls } = createUnmarkedDishesMockClient({ rows: [{ meal_plan_id: 'plan-1', semana_iso: '2026-W50', platos_sin_marcar: 5 }] });

    expect(await getUnmarkedDishesNotice(client)).toEqual({ mealPlanId: 'plan-1', semanaIso: '2026-W50', platosSinMarcar: 5 });
    expect(rpcCalls).toEqual([['get_unmarked_dishes_notice']]);
  });

  test('is null when the database names no week', async () => {
    expect(await getUnmarkedDishesNotice(createUnmarkedDishesMockClient({ rows: [] }).client)).toBeNull();
    expect(await getUnmarkedDishesNotice(createUnmarkedDishesMockClient({ rows: null }).client)).toBeNull();
  });

  test('a failed read is an error, never "no notice"', async () => {
    await expectRejection(getUnmarkedDishesNotice(createUnmarkedDishesMockClient({ errorMessage: 'boom' }).client));
  });
});

/** Mock client for `getUserTrialAvailable()`: `.select().eq().maybeSingle()` resolving the Stripe-id columns. */
function createTrialMockClient(options: { userId?: string, row?: { stripe_customer_id: string | null, stripe_subscription_id: string | null } | null, dbErrorMessage?: string } = {}) {
  const mock = {
    auth: {
      getUser: async () => (
        options.userId
          ? { data: { user: { id: options.userId } }, error: null }
          : { data: { user: null }, error: null }
      ),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: options.dbErrorMessage ? null : (options.row ?? null),
            error: options.dbErrorMessage ? { message: options.dbErrorMessage } : null,
          }),
        }),
      }),
    }),
  };

  return { client: mock as unknown as SupabaseClient<Database> };
}

describe('getUserTrialAvailable (FRESCO-822)', () => {
  test('available for a user with no Stripe history', async () => {
    const { client } = createTrialMockClient({ userId: 'user-1', row: { stripe_customer_id: null, stripe_subscription_id: null } });

    expect(await getUserTrialAvailable(client)).toBe(true);
  });

  test('available when no profile row exists yet', async () => {
    const { client } = createTrialMockClient({ userId: 'user-1', row: null });

    expect(await getUserTrialAvailable(client)).toBe(true);
  });

  test('used up once a Stripe customer is on file', async () => {
    const { client } = createTrialMockClient({ userId: 'user-1', row: { stripe_customer_id: 'cus_1', stripe_subscription_id: null } });

    expect(await getUserTrialAvailable(client)).toBe(false);
  });

  test('used up once a Stripe subscription is on file', async () => {
    const { client } = createTrialMockClient({ userId: 'user-1', row: { stripe_customer_id: null, stripe_subscription_id: 'sub_1' } });

    expect(await getUserTrialAvailable(client)).toBe(false);
  });

  test('throws UserProfileError on a real database error, so the caller can choose the safe default', async () => {
    const { client } = createTrialMockClient({ userId: 'user-1', dbErrorMessage: 'connection reset' });

    await expectRejection(getUserTrialAvailable(client));
  });

  test('throws UserProfileError when there is no authenticated session', async () => {
    const { client } = createTrialMockClient({});

    await expectRejection(getUserTrialAvailable(client));
  });
});
