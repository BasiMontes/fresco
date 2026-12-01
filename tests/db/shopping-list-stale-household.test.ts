/**
 * FRESCO-1333 — a household change makes the shopping lists stale. The list is scaled by the household, so a
 * trigger on `user_profiles` sets `shopping_lists.desactualizada_desde` on the lists of the current and later
 * weeks when `num_personas`, `adultos` or `ninos` change, and only then.
 *
 * Runs only with `RUN_DB_INTEGRATION=1` and a reachable local stack: `bun run test:db`.
 */

import type { DbTestUser } from './harness';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createDbTestContext, plannedWeek, rest, seedMealPlan, seedShoppingList, stackReachable } from './harness';

const RUN = process.env.RUN_DB_INTEGRATION === '1';
const reachable = RUN ? await stackReachable() : false;

const BASELINE = { num_personas: 2, adultos: 2, ninos: 0 };

interface Lists { past: string, current: string, next: string }

describe.skipIf(!(RUN && reachable))('shopping list stale after a household change (real DB)', () => {
  const ctx = createDbTestContext();
  let owner: DbTestUser;
  let stranger: DbTestUser;
  let own: Lists;
  let other: Lists;

  async function seedLists(user: DbTestUser): Promise<Lists> {
    const listFor = async (offset: number) => seedShoppingList(user, (await seedMealPlan(user, plannedWeek(offset))).id);
    return { past: await listFor(-1), current: await listFor(0), next: await listFor(1) };
  }

  const patchProfile = async (user: DbTestUser, body: Record<string, unknown>) =>
    rest('user_profiles', { method: 'PATCH', token: user.token, query: `id=eq.${user.id}`, body });

  async function stale(listId: string, as: DbTestUser = owner): Promise<boolean> {
    const res = await rest('shopping_lists', { token: as.token, query: `id=eq.${listId}&select=desactualizada_desde` });
    const [row] = res.body as Array<{ desactualizada_desde: string | null }>;
    return row.desactualizada_desde !== null;
  }

  async function staleLists(lists: Lists, as: DbTestUser = owner) {
    return { past: await stale(lists.past, as), current: await stale(lists.current, as), next: await stale(lists.next, as) };
  }

  beforeAll(async () => {
    owner = await ctx.createUser();
    stranger = await ctx.createUser();
    own = await seedLists(owner);
    other = await seedLists(stranger);
  });

  beforeEach(async () => {
    for (const user of [owner, stranger]) {
      expect((await patchProfile(user, BASELINE)).status).toBeLessThan(300);
      await rest('shopping_lists', { method: 'PATCH', token: user.token, query: `user_id=eq.${user.id}`, body: { desactualizada_desde: null } });
    }
  });

  afterAll(async () => {
    await ctx.cleanupAll();
  });

  test.each([
    ['the adults', { num_personas: 3, adultos: 3, ninos: 0 }],
    ['the children', { num_personas: 3, adultos: 2, ninos: 1 }],
    ['an adult into a child', { num_personas: 2, adultos: 1, ninos: 1 }],
  ])('changing %s marks the current and later lists, not the past one', async (_label, household) => {
    expect((await patchProfile(owner, household)).status).toBeLessThan(300);

    expect(await staleLists(own)).toEqual({ past: false, current: true, next: true });
  });

  test('saving the same household marks nothing', async () => {
    await patchProfile(owner, BASELINE);

    expect(await staleLists(own)).toEqual({ past: false, current: false, next: false });
  });

  test('changing another profile field marks nothing', async () => {
    expect((await patchProfile(owner, { nombre: 'Laura' })).status).toBeLessThan(300);

    expect(await staleLists(own)).toEqual({ past: false, current: false, next: false });
  });

  test('the lists of another person are not touched', async () => {
    await patchProfile(owner, { num_personas: 4, adultos: 4 });

    expect(await staleLists(other, stranger)).toEqual({ past: false, current: false, next: false });
  });

  test('a preferences save without the household keeps it and marks nothing', async () => {
    await patchProfile(owner, { num_personas: 3, adultos: 2, ninos: 1 });
    await rest('shopping_lists', { method: 'PATCH', token: owner.token, query: `user_id=eq.${owner.id}`, body: { desactualizada_desde: null } });

    const upsert = await rest('user_profiles', { method: 'POST', token: owner.token, prefer: 'resolution=merge-duplicates', body: { id: owner.id, ingredientes_odiados: [] } });

    expect(upsert.status).toBeLessThan(300);
    const saved = await rest('user_profiles', { token: owner.token, query: `id=eq.${owner.id}&select=num_personas,adultos,ninos` });
    expect(saved.body).toEqual([{ num_personas: 3, adultos: 2, ninos: 1 }]);
    expect(await staleLists(own)).toEqual({ past: false, current: false, next: false });
  });
});
