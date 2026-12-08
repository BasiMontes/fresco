/**
 * FRESCO-1398 — the "Platos sin marcar" notice, proven against the real database.
 *
 * What must hold (the closing criteria of the story, plus the owner's decisions of 2026-12-08):
 *   1. Laura had a menu last week and left dishes unmarked: the notice names that plan and week and counts
 *      the dishes (`get_unmarked_dishes_notice`).
 *   2. A dish counts while it has a recipe and is neither cooked nor discarded (pending or substituted).
 *      A slot she excluded and a gap with no recipe are not dishes. Marking the last one removes the notice.
 *   3. Only the PREVIOUS week counts, by the Madrid calendar: the current week, the next one and older
 *      weeks never do, however many dishes they leave unmarked.
 *   4. A week she closed stays closed; another week does not.
 *   5. Nobody sees somebody else's: the function takes no identity and answers for the session.
 *
 * Each test builds its own user and writes the menus with the service role, the way the Edge Function does.
 * The weeks are real (`plannedWeek`): the function looks at the previous week of today, so it cannot use the
 * far-future weeks the other tests do. A test run exactly across Madrid midnight on a Sunday could straddle two
 * weeks; the window is a few seconds.
 *
 * Runs only when `RUN_DB_INTEGRATION=1` AND the local Supabase stack answers: `bun run test:db`. See
 * `tests/db/README.md`.
 */

import type { DbTestUser } from './harness';
import { afterAll, describe, expect, test } from 'bun:test';
import { catalogRecipeIds, createDbTestContext, plannedWeek, rest, rpc, seedMealPlan, seedSlots, stackReachable } from './harness';

const RUN = process.env.RUN_DB_INTEGRATION === '1';
const reachable = RUN ? await stackReachable() : false;

interface Notice { meal_plan_id: string, semana_iso: string, platos_sin_marcar: number }

type Estado = 'pendiente' | 'cocinada' | 'descartada' | 'sustituida' | 'excluida';
type Tipo = 'desayuno' | 'comida' | 'cena';

const TIPOS: Tipo[] = ['comida', 'cena', 'desayuno', 'comida', 'cena', 'desayuno', 'comida'];

async function noticeFor(user: DbTestUser): Promise<Notice[]> {
  const res = await rpc('get_unmarked_dishes_notice', {}, { token: user.token });
  expect(res.status).toBe(200);
  return res.body as Notice[];
}

async function close(user: DbTestUser, semanaIso: string | null): Promise<void> {
  const res = await rest('user_profiles', { method: 'PATCH', token: user.token, query: `id=eq.${user.id}`, prefer: 'return=minimal', body: { aviso_platos_descartado_semana: semanaIso } });
  expect(res.status).toBeLessThan(300);
}

/** Marks a slot the way the Edge Function does: the client role cannot write `estado`, the service role can. */
async function mark(slotId: string, estado: 'cocinada' | 'descartada'): Promise<void> {
  const res = await rest('meal_plan_recipes', { method: 'PATCH', serviceRole: true, query: `id=eq.${slotId}`, prefer: 'return=minimal', body: { estado } });
  expect(res.status).toBeLessThan(300);
}

describe.skipIf(!(RUN && reachable))('unmarked dishes notice (real DB)', () => {
  const ctx = createDbTestContext();

  afterAll(async () => {
    await ctx.cleanupAll();
  });

  /** A menu of `offset` weeks from this one for `user`, with one slot per entry of `estados` (recipe present unless 'sinReceta'). */
  async function menuWith(user: DbTestUser, offset: number, estados: (Estado | 'sinReceta')[]): Promise<{ id: string, semanaIso: string, slotIds: string[] }> {
    const week = plannedWeek(offset);
    const plan = await seedMealPlan(user, week);
    const [recipeId] = await catalogRecipeIds(user, 1);
    // One call: `seedSlots` gives each entry its own day, so `(meal_plan_id, dia, tipo_plato)` never repeats.
    const slotIds = await seedSlots(user, plan.id, estados.map((estado, i) => ({
      recipeId: estado === 'sinReceta' ? null : recipeId,
      tipoPlato: TIPOS[i % TIPOS.length],
      estado: estado === 'sinReceta' ? 'pendiente' : estado,
    })));
    return { id: plan.id, semanaIso: plan.semanaIso, slotIds };
  }

  describe('the notice in the centre', () => {
    test('Laura left 5 dishes of last week unmarked: the notice names that week and counts them', async () => {
      const laura = await ctx.createUser();
      const menu = await menuWith(laura, -1, ['pendiente', 'pendiente', 'pendiente', 'pendiente', 'pendiente']);

      expect(await noticeFor(laura)).toEqual([{ meal_plan_id: menu.id, semana_iso: menu.semanaIso, platos_sin_marcar: 5 }]);
    });

    test('only the dishes still unmarked are counted', async () => {
      const laura = await ctx.createUser();
      const menu = await menuWith(laura, -1, ['cocinada', 'descartada', 'pendiente', 'pendiente', 'cocinada']);

      expect(await noticeFor(laura)).toEqual([{ meal_plan_id: menu.id, semana_iso: menu.semanaIso, platos_sin_marcar: 2 }]);
    });

    test('a substituted dish is still unmarked: the new dish has no mark yet', async () => {
      const laura = await ctx.createUser();
      const menu = await menuWith(laura, -1, ['sustituida', 'cocinada']);

      expect(await noticeFor(laura)).toEqual([{ meal_plan_id: menu.id, semana_iso: menu.semanaIso, platos_sin_marcar: 1 }]);
    });

    test('a slot she excluded and a gap with no recipe are not dishes', async () => {
      const laura = await ctx.createUser();
      await menuWith(laura, -1, ['excluida', 'sinReceta', 'cocinada']);

      expect(await noticeFor(laura)).toEqual([]);
    });

    test('they still count next to a slot she excluded', async () => {
      const laura = await ctx.createUser();
      const menu = await menuWith(laura, -1, ['excluida', 'pendiente', 'sinReceta']);

      expect(await noticeFor(laura)).toEqual([{ meal_plan_id: menu.id, semana_iso: menu.semanaIso, platos_sin_marcar: 1 }]);
    });

    test('she marks them one by one and the notice goes away with the last one', async () => {
      const laura = await ctx.createUser();
      const menu = await menuWith(laura, -1, ['pendiente', 'pendiente', 'pendiente']);
      expect((await noticeFor(laura))[0].platos_sin_marcar).toBe(3);

      await mark(menu.slotIds[0], 'cocinada');
      expect((await noticeFor(laura))[0].platos_sin_marcar).toBe(2);
      await mark(menu.slotIds[1], 'descartada');
      expect((await noticeFor(laura))[0].platos_sin_marcar).toBe(1);
      await mark(menu.slotIds[2], 'cocinada');

      expect(await noticeFor(laura)).toEqual([]);
    });

    test('last week fully marked, or without a menu, shows nothing', async () => {
      const marked = await ctx.createUser();
      await menuWith(marked, -1, ['cocinada', 'descartada', 'cocinada']);
      expect(await noticeFor(marked)).toEqual([]);

      const noMenu = await ctx.createUser();
      expect(await noticeFor(noMenu)).toEqual([]);
    });

    test('deleting the menu of last week removes the notice with it', async () => {
      const laura = await ctx.createUser();
      const menu = await menuWith(laura, -1, ['pendiente']);
      expect(await noticeFor(laura)).toHaveLength(1);

      const deleted = await rest('meal_plans', { method: 'DELETE', serviceRole: true, query: `id=eq.${menu.id}`, prefer: 'return=minimal' });
      expect(deleted.status).toBeLessThan(300);

      expect(await noticeFor(laura)).toEqual([]);
    });
  });

  describe('only the previous week counts', () => {
    test('this week, next week and the two weeks before are never the notice, however much they leave unmarked', async () => {
      const laura = await ctx.createUser();
      await menuWith(laura, 0, ['pendiente', 'pendiente']);
      await menuWith(laura, 1, ['pendiente']);
      await menuWith(laura, -2, ['pendiente', 'pendiente', 'pendiente']);
      await menuWith(laura, -3, ['pendiente']);

      expect(await noticeFor(laura)).toEqual([]);
    });

    test('with several weeks unmarked, only last week is named and counted', async () => {
      const laura = await ctx.createUser();
      await menuWith(laura, -2, ['pendiente', 'pendiente', 'pendiente']);
      const last = await menuWith(laura, -1, ['pendiente', 'pendiente']);
      await menuWith(laura, 0, ['pendiente']);

      expect(await noticeFor(laura)).toEqual([{ meal_plan_id: last.id, semana_iso: last.semanaIso, platos_sin_marcar: 2 }]);
    });
  });

  describe('closing it', () => {
    test('closing last week hides it, and clearing the mark brings it back', async () => {
      const laura = await ctx.createUser();
      const menu = await menuWith(laura, -1, ['pendiente', 'pendiente']);
      expect(await noticeFor(laura)).toHaveLength(1);

      await close(laura, menu.semanaIso);
      expect(await noticeFor(laura)).toEqual([]);

      await close(laura, null);
      expect(await noticeFor(laura)).toHaveLength(1);
    });

    test('a different closed week does not hide last week', async () => {
      const laura = await ctx.createUser();
      await menuWith(laura, -1, ['pendiente']);
      await close(laura, plannedWeek(-2).semanaIso);

      expect(await noticeFor(laura)).toHaveLength(1);
    });

    test.each(['2020-W10', '2099-W52', '2026-W53', '2026-W01'])('the closed week %s is accepted', async (week) => {
      const laura = await ctx.createUser();

      await close(laura, week);
    });

    test.each(['later', '2026-W00', '2026-W54', '2026-10', '26-W10'])('the closed week %s is refused', async (week) => {
      const laura = await ctx.createUser();
      const res = await rest('user_profiles', { method: 'PATCH', token: laura.token, query: `id=eq.${laura.id}`, prefer: 'return=minimal', body: { aviso_platos_descartado_semana: week } });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('Marta cannot close Laura\'s notice: her write changes no row', async () => {
      const [laura, marta] = await Promise.all([ctx.createUser(), ctx.createUser()]);
      const menu = await menuWith(laura, -1, ['pendiente']);

      await rest('user_profiles', { method: 'PATCH', token: marta.token, query: `id=eq.${laura.id}`, prefer: 'return=minimal', body: { aviso_platos_descartado_semana: menu.semanaIso } });

      expect(await noticeFor(laura)).toHaveLength(1);
    });
  });

  describe('whose notice it is', () => {
    test('Laura sees her own last week and Marta, who asks at the same time, sees hers', async () => {
      const [laura, marta] = await Promise.all([ctx.createUser(), ctx.createUser()]);
      const lauraMenu = await menuWith(laura, -1, ['pendiente', 'pendiente', 'pendiente']);
      const martaMenu = await menuWith(marta, -1, ['pendiente']);

      expect(await noticeFor(laura)).toEqual([{ meal_plan_id: lauraMenu.id, semana_iso: lauraMenu.semanaIso, platos_sin_marcar: 3 }]);
      expect(await noticeFor(marta)).toEqual([{ meal_plan_id: martaMenu.id, semana_iso: martaMenu.semanaIso, platos_sin_marcar: 1 }]);
    });

    test('closing her notice does not close Marta\'s, even for the same week', async () => {
      const [laura, marta] = await Promise.all([ctx.createUser(), ctx.createUser()]);
      const lauraMenu = await menuWith(laura, -1, ['pendiente']);
      await menuWith(marta, -1, ['pendiente']);

      await close(laura, lauraMenu.semanaIso);

      expect(await noticeFor(laura)).toEqual([]);
      expect(await noticeFor(marta)).toHaveLength(1);
    });

    test('the function takes no identity, so naming somebody else is refused instead of answered', async () => {
      const [laura, marta] = await Promise.all([ctx.createUser(), ctx.createUser()]);
      await menuWith(laura, -1, ['pendiente']);

      const res = await rpc('get_unmarked_dishes_notice', { p_user_id: laura.id }, { token: marta.token });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('the service role is not a person and has no EXECUTE on it, so it cannot ask about anybody', async () => {
      const laura = await ctx.createUser();
      await menuWith(laura, -1, ['pendiente']);

      const res = await rpc('get_unmarked_dishes_notice', {}, { serviceRole: true });

      expect([401, 403]).toContain(res.status);
    });

    test('a caller with no session cannot ask', async () => {
      const res = await rpc('get_unmarked_dishes_notice', {});

      expect([401, 403]).toContain(res.status);
    });
  });
});
