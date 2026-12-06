/**
 * FRESCO-1395 — the bell dot for new recipes, proven against the real database.
 *
 * `has_unseen_new_recipes()` answers whether a recipe published after the caller last opened the Centro de
 * Avisos (`user_profiles.aviso_recetas_visto_at`) passes `get_filtered_recipes` for them. What must hold:
 *   1. Only a signed-in caller can ask (EXECUTE revoked from anon), and the answer is always about the
 *      caller: the function takes no identity parameter.
 *   2. A new profile starts with no dot: its time is its onboarding, after every recipe in the catalogue.
 *   3. A recipe published after the last visit that fits the profile lights the dot.
 *   4. Recipes published after the last visit that do NOT fit the profile leave it off, while the same time
 *      lights it for a profile with no restrictions. The diet is picked at run time: the first one whose
 *      newest recipe is older than the newest batch, so the test does not depend on what a batch holds.
 *
 * The batch is simulated by moving the user's own time back, as the e2e scenarios do: the catalogue is
 * shared by every test, so no recipe is inserted or changed here.
 *
 * Runs only when `RUN_DB_INTEGRATION=1` AND the local Supabase stack answers —
 * `bun run test:db`. See `tests/db/README.md`.
 */

import type { DbTestUser } from './harness';
import { afterAll, describe, expect, test } from 'bun:test';
import { createDbTestContext, rest, rpc, stackReachable } from './harness';

const RUN = process.env.RUN_DB_INTEGRATION === '1';
const reachable = RUN ? await stackReachable() : false;

async function hasUnseen(user: DbTestUser): Promise<unknown> {
  const res = await rpc('has_unseen_new_recipes', {}, { token: user.token });
  expect(res.status).toBe(200);
  return res.body;
}

async function setLastVisit(user: DbTestUser, at: string): Promise<void> {
  const res = await rest('user_profiles', {
    method: 'PATCH',
    token: user.token,
    query: `id=eq.${user.id}`,
    body: { aviso_recetas_visto_at: at },
  });
  expect(res.status).toBeLessThan(300);
}

/** `created_at` of the newest recipe `get_filtered_recipes` lets through for this user, or null when none does. */
async function newestFittingRecipeAt(user: DbTestUser): Promise<string | null> {
  const res = await rpc('get_filtered_recipes', { p_user_id: user.id }, { token: user.token });
  expect(res.status).toBe(200);
  const rows = res.body as Array<{ created_at: string }>;
  return rows.length === 0 ? null : rows.map(row => row.created_at).sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1)!;
}

const DIET_FLAGS = ['dieta_keto', 'dieta_vegano', 'dieta_vegetariano', 'dieta_sin_gluten', 'dieta_sin_lactosa', 'dieta_sin_huevo', 'dieta_halal'] as const;

/**
 * Sets on `user` the first diet whose newest fitting recipe is older than the newest active recipe, and returns
 * that recipe's time: everything published after it is a batch that does not fit this person.
 */
async function restrictToADietTheNewestBatchMisses(user: DbTestUser): Promise<string> {
  const newest = await rest('recipes', { token: user.token, query: 'select=created_at&activo=eq.true&order=created_at.desc&limit=1' });
  const newestActiveAt = Date.parse((newest.body as Array<{ created_at: string }>)[0].created_at);
  for (const flag of DIET_FLAGS) {
    const body = Object.fromEntries(DIET_FLAGS.map(other => [other, other === flag]));
    const diet = await rest('user_profiles', { method: 'PATCH', token: user.token, query: `id=eq.${user.id}`, body });
    expect(diet.status).toBeLessThan(300);
    const newestFitting = await newestFittingRecipeAt(user);
    if (newestFitting !== null && Date.parse(newestFitting) < newestActiveAt) {
      return newestFitting;
    }
  }
  throw new Error('no diet leaves the newest batch out: this catalogue cannot build the scenario');
}

describe.skipIf(!(RUN && reachable))('new recipes bell dot (real DB)', () => {
  const ctx = createDbTestContext();

  afterAll(async () => {
    await ctx.cleanupAll();
  });

  test('a caller with no session cannot ask', async () => {
    const anon = await rpc('has_unseen_new_recipes', {});
    expect([401, 403]).toContain(anon.status);
  });

  test('a new profile starts without the dot', async () => {
    const user = await ctx.createUser();
    expect(await hasUnseen(user)).toBe(false);
  });

  test('a recipe that fits, published after the last visit, lights the dot', async () => {
    const user = await ctx.createUser();
    const newest = await newestFittingRecipeAt(user);
    await setLastVisit(user, new Date(Date.parse(newest!) - 1000).toISOString());

    expect(await hasUnseen(user)).toBe(true);
  });

  test('recipes published after the last visit that do not fit the profile leave it off', async () => {
    const restricted = await ctx.createUser({ healthDataConsent: true });
    const lastFitting = await restrictToADietTheNewestBatchMisses(restricted);

    await setLastVisit(restricted, lastFitting);
    expect(await hasUnseen(restricted)).toBe(false);

    // The same time, for a profile with no restrictions, does light it: only the filter differs.
    const open = await ctx.createUser();
    await setLastVisit(open, lastFitting);
    expect(await hasUnseen(open)).toBe(true);
  });
});
