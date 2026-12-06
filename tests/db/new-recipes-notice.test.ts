/**
 * FRESCO-1395 — the bell dot for new recipes, proven against the real database.
 *
 * `has_unseen_new_recipes()` answers whether a recipe published after the caller last opened the Centro de
 * Avisos (`user_profiles.aviso_recetas_visto_at`) passes `get_filtered_recipes` for them. What must hold:
 *   1. Only a signed-in caller can ask (EXECUTE revoked from anon), and the answer is always about the
 *      caller: the function takes no identity parameter.
 *   2. A new profile starts with no dot: its time is its onboarding, after every recipe in the catalogue.
 *   3. A recipe published after the last visit that fits the profile lights the dot.
 *   4. Recipes published after the last visit that do NOT fit the profile (a keto profile against a batch
 *      with no keto recipe) leave it off, while the same time lights it for a profile with no restrictions.
 *
 * The batch is simulated by moving the user's own time back, as the e2e scenarios do: the catalogue is
 * shared by every test, so no recipe is inserted or changed here.
 *
 * Runs only when `RUN_DB_INTEGRATION=1` AND the local Supabase stack answers —
 * `bun run test:db`. See `tests/db/README.md`.
 */

import type { DbTestUser } from './harness';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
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

/** `created_at` of the newest recipe `get_filtered_recipes` lets through for this user. */
async function newestFittingRecipeAt(user: DbTestUser): Promise<string> {
  const res = await rpc('get_filtered_recipes', { p_user_id: user.id }, { token: user.token });
  expect(res.status).toBe(200);
  const rows = res.body as Array<{ created_at: string }>;
  expect(rows.length).toBeGreaterThan(0);
  return rows.map(row => row.created_at).sort().at(-1)!;
}

describe.skipIf(!(RUN && reachable))('new recipes bell dot (real DB)', () => {
  const ctx = createDbTestContext();
  let open: DbTestUser;
  let keto: DbTestUser;

  beforeAll(async () => {
    open = await ctx.createUser();
    keto = await ctx.createUser({ healthDataConsent: true });
    const diet = await rest('user_profiles', { method: 'PATCH', token: keto.token, query: `id=eq.${keto.id}`, body: { dieta_keto: true } });
    expect(diet.status).toBeLessThan(300);
  });

  afterAll(async () => {
    await ctx.cleanupAll();
  });

  test('a caller with no session cannot ask', async () => {
    const anon = await rpc('has_unseen_new_recipes', {});
    expect([401, 403]).toContain(anon.status);
  });

  test('a new profile starts without the dot', async () => {
    expect(await hasUnseen(open)).toBe(false);
  });

  test('a recipe that fits, published after the last visit, lights the dot', async () => {
    const newest = await newestFittingRecipeAt(open);
    await setLastVisit(open, new Date(Date.parse(newest) - 1000).toISOString());

    expect(await hasUnseen(open)).toBe(true);
  });

  test('recipes published after the last visit that do not fit the profile leave it off', async () => {
    const newestKeto = await newestFittingRecipeAt(keto);
    const after = await rest('recipes', { token: keto.token, query: `select=id&activo=eq.true&created_at=gt.${encodeURIComponent(newestKeto)}&limit=1` });
    // The precondition of the scenario: the catalogue has a batch newer than every keto recipe.
    expect((after.body as unknown[]).length).toBe(1);

    await setLastVisit(keto, newestKeto);
    expect(await hasUnseen(keto)).toBe(false);

    // The same time, for a profile with no restrictions, does light it: only the filter differs.
    await setLastVisit(open, newestKeto);
    expect(await hasUnseen(open)).toBe(true);
  });
});
