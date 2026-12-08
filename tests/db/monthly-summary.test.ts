/**
 * FRESCO-1399 — the monthly summary and its day-1 notice, proven against the real database.
 *
 * What must hold (the closing criteria of the story, plus the owner's decisions of 2026-12-08):
 *   1. `get_monthly_summary(p_month)` gives the caller the raw numbers of that month: per week of the month
 *      (a week belongs to the month its Monday is in, by the Madrid calendar) the planned, cooked and
 *      discarded dishes and the stored estimated cost; the favorites added in the month; the weekly budget.
 *   2. A slot she excluded and a gap with no recipe are not planned dishes. A week she never planned is absent.
 *   3. `get_monthly_summary_notice(p_desde)` names the PREVIOUS Madrid month only when she planned a menu in
 *      it, has not opened its summary, and it is not before `p_desde` (no retroactive summary).
 *   4. "Opened" is the highest month she opened: opening an older month later does not bring the notice back.
 *   5. Nobody sees somebody else's: both functions take no identity and answer for the session.
 *
 * Each test builds its own user and writes the menus with the service role, the way the Edge Function does.
 * The summary tests use March and April of 2099 (no real plan collides); the notice tests use the real
 * previous month, because the function looks at "last month" of today. A test run exactly across Madrid
 * midnight on the last day of a month could straddle two months; the window is a few seconds.
 *
 * Runs only when `RUN_DB_INTEGRATION=1` AND the local Supabase stack answers: `bun run test:db`. See
 * `tests/db/README.md`.
 */

import type { DbTestUser } from './harness';
import { afterAll, describe, expect, test } from 'bun:test';
import { getIsoWeek } from '../../lib/date/iso-week';
import { hoyEnMadrid } from '../../lib/date/madrid-date';
import { catalogRecipeIds, createDbTestContext, rest, rpc, seedMealPlan, seedSlots, stackReachable } from './harness';

const RUN = process.env.RUN_DB_INTEGRATION === '1';
const reachable = RUN ? await stackReachable() : false;

interface Semana { fecha_inicio: string, planificados: number, cocinados: number, descartados: number, coste_estimado: number | null }
interface Resumen {
  mes: string
  semanas: Semana[]
  favoritas: { total: number, nombres: string[] }
  presupuesto_semana_euros: number | null
}
interface Notice { mes: string }

type Estado = 'pendiente' | 'cocinada' | 'descartada' | 'sustituida' | 'excluida';
type Tipo = 'desayuno' | 'comida' | 'cena';

const TIPOS: Tipo[] = ['comida', 'cena', 'desayuno', 'comida', 'cena', 'desayuno', 'comida'];

/** The Mondays (YYYY-MM-DD) that fall inside `month` (YYYY-MM). */
function mondaysOf(month: string): string[] {
  const out: string[] = [];
  for (let d = 1; d <= 31; d++) {
    const date = new Date(`${month}-${String(d).padStart(2, '0')}T12:00:00Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 7) !== month) {
      break;
    }
    if (date.getUTCDay() === 1) {
      out.push(date.toISOString().slice(0, 10));
    }
  }
  return out;
}

/** `month` (YYYY-MM) shifted by `delta` months. */
function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

const CURRENT_MONTH = hoyEnMadrid().slice(0, 7);
const PREVIOUS_MONTH = shiftMonth(CURRENT_MONTH, -1);

async function summaryFor(user: DbTestUser, month: string): Promise<Resumen> {
  const res = await rpc('get_monthly_summary', { p_month: month }, { token: user.token });
  expect(res.status).toBe(200);
  return res.body as Resumen;
}

async function noticeFor(user: DbTestUser, desde?: string): Promise<Notice[]> {
  const res = await rpc('get_monthly_summary_notice', desde === undefined ? {} : { p_desde: desde }, { token: user.token });
  expect(res.status).toBe(200);
  return res.body as Notice[];
}

async function setOpened(user: DbTestUser, month: string | null): Promise<void> {
  const res = await rest('user_profiles', { method: 'PATCH', token: user.token, query: `id=eq.${user.id}`, prefer: 'return=minimal', body: { resumen_mensual_abierto_mes: month } });
  expect(res.status).toBeLessThan(300);
}

describe.skipIf(!(RUN && reachable))('monthly summary (real DB)', () => {
  const ctx = createDbTestContext();

  afterAll(async () => {
    await ctx.cleanupAll();
  });

  /** A menu whose Monday is `monday`, one slot per entry of `estados` (recipe present unless 'sinReceta'). */
  async function menuOn(user: DbTestUser, monday: string, estados: (Estado | 'sinReceta')[], coste?: number): Promise<{ id: string }> {
    const plan = await seedMealPlan(user, { semanaIso: getIsoWeek(new Date(`${monday}T12:00:00Z`)), fechaInicio: monday });
    if (estados.length > 0) {
      const [recipeId] = await catalogRecipeIds(user, 1);
      await seedSlots(user, plan.id, estados.map((estado, i) => ({
        recipeId: estado === 'sinReceta' ? null : recipeId,
        tipoPlato: TIPOS[i % TIPOS.length],
        estado: estado === 'sinReceta' ? 'pendiente' : estado,
      })));
    }
    if (coste !== undefined) {
      const res = await rest('meal_plans', { method: 'PATCH', token: user.token, query: `id=eq.${plan.id}`, prefer: 'return=minimal', body: { coste_estimado: coste } });
      expect(res.status).toBeLessThan(300);
    }
    return { id: plan.id };
  }

  /** A favorite added at `createdAt` (an ISO instant): `authenticated` may insert its own favorites, `created_at` included. */
  async function favoriteAt(user: DbTestUser, recipeId: string, createdAt: string): Promise<void> {
    const res = await rest('favorites', { method: 'POST', token: user.token, prefer: 'return=minimal', body: { user_id: user.id, recipe_id: recipeId, created_at: createdAt } });
    expect(res.status).toBeLessThan(300);
  }

  describe('the numbers of a month', () => {
    const MARCH = '2099-03';
    const APRIL = '2099-04';

    test('per week: planned, cooked and discarded dishes and the stored cost, oldest week first', async () => {
      const laura = await ctx.createUser();
      const [first, second] = mondaysOf(MARCH);
      await menuOn(laura, second, ['cocinada', 'pendiente'], 71.5);
      await menuOn(laura, first, ['cocinada', 'cocinada', 'descartada', 'pendiente', 'sustituida'], 79);

      const summary = await summaryFor(laura, MARCH);

      expect(summary.mes).toBe(MARCH);
      expect(summary.semanas).toEqual([
        { fecha_inicio: first, planificados: 5, cocinados: 2, descartados: 1, coste_estimado: 79 },
        { fecha_inicio: second, planificados: 2, cocinados: 1, descartados: 0, coste_estimado: 71.5 },
      ]);
    });

    test('a slot she excluded and a gap with no recipe are not planned dishes', async () => {
      const laura = await ctx.createUser();
      const [first] = mondaysOf(MARCH);
      await menuOn(laura, first, ['excluida', 'sinReceta', 'cocinada', 'pendiente']);

      const [semana] = (await summaryFor(laura, MARCH)).semanas;

      expect(semana).toMatchObject({ planificados: 2, cocinados: 1, descartados: 0 });
    });

    test('a week with no stored cost has none, instead of a made-up zero', async () => {
      const laura = await ctx.createUser();
      const [first] = mondaysOf(MARCH);
      await menuOn(laura, first, ['pendiente']);

      expect((await summaryFor(laura, MARCH)).semanas[0].coste_estimado).toBeNull();
    });

    test('a week belongs to the month its Monday is in: the last Monday of March is March, not April', async () => {
      const laura = await ctx.createUser();
      const lastMarch = mondaysOf(MARCH).at(-1)!;
      const firstApril = mondaysOf(APRIL)[0];
      await menuOn(laura, lastMarch, ['pendiente']);
      await menuOn(laura, firstApril, ['pendiente', 'pendiente']);

      expect((await summaryFor(laura, MARCH)).semanas.map(s => s.fecha_inicio)).toEqual([lastMarch]);
      expect((await summaryFor(laura, APRIL)).semanas.map(s => s.fecha_inicio)).toEqual([firstApril]);
    });

    test('a month she never planned has no weeks, no favorites and no budget', async () => {
      const laura = await ctx.createUser();

      expect(await summaryFor(laura, MARCH)).toEqual({ mes: MARCH, semanas: [], favoritas: { total: 0, nombres: [] }, presupuesto_semana_euros: null });
    });

    test('a menu with no dishes yet is a week with nothing planned', async () => {
      const laura = await ctx.createUser();
      const [first] = mondaysOf(MARCH);
      await menuOn(laura, first, []);

      expect((await summaryFor(laura, MARCH)).semanas).toEqual([{ fecha_inicio: first, planificados: 0, cocinados: 0, descartados: 0, coste_estimado: null }]);
    });

    test('her weekly budget comes with the month', async () => {
      const laura = await ctx.createUser();
      const res = await rest('user_profiles', { method: 'PATCH', serviceRole: true, query: `id=eq.${laura.id}`, prefer: 'return=minimal', body: { presupuesto_semana_euros: 80 } });
      expect(res.status).toBeLessThan(300);

      expect((await summaryFor(laura, MARCH)).presupuesto_semana_euros).toBe(80);
    });
  });

  describe('favorites added in the month', () => {
    test('they count by the Madrid calendar: 23:30 UTC on 28 February is already 1 March in Madrid', async () => {
      const laura = await ctx.createUser();
      const [a, b, c, d] = await catalogRecipeIds(laura, 4);
      await favoriteAt(laura, a, '2099-02-28T23:30:00Z');
      await favoriteAt(laura, b, '2099-03-15T10:00:00Z');
      // 22:30 UTC on 31 March is 00:30 on 1 April in Madrid (summer time since the last Sunday of March).
      await favoriteAt(laura, c, '2099-03-31T22:30:00Z');
      await favoriteAt(laura, d, '2099-03-31T21:30:00Z');

      const march = await summaryFor(laura, '2099-03');

      expect(march.favoritas.total).toBe(3);
      expect((await summaryFor(laura, '2099-04')).favoritas.total).toBe(1);
      expect((await summaryFor(laura, '2099-02')).favoritas.total).toBe(0);
    });

    test('up to three names, the newest first, while the total is the real number', async () => {
      const laura = await ctx.createUser();
      // `catalogRecipeIds` returns the whole catalogue, not `count` of it.
      const ids = (await catalogRecipeIds(laura, 5)).slice(0, 5);
      const stamps = ['2099-03-02T10:00:00Z', '2099-03-04T10:00:00Z', '2099-03-06T10:00:00Z', '2099-03-08T10:00:00Z', '2099-03-10T10:00:00Z'];
      for (const [i, id] of ids.entries()) {
        await favoriteAt(laura, id, stamps[i]);
      }
      const names = await rest('recipes', { token: laura.token, query: `select=id,nombre&id=in.(${ids.join(',')})` });
      const nameOf = new Map((names.body as { id: string, nombre: string }[]).map(r => [r.id, r.nombre]));

      const { favoritas } = await summaryFor(laura, '2099-03');

      expect(favoritas.total).toBe(5);
      expect(favoritas.nombres).toEqual([ids[4], ids[3], ids[2]].map(id => nameOf.get(id)));
    });

    test('Marta\'s favorites are not Laura\'s', async () => {
      const [laura, marta] = await Promise.all([ctx.createUser(), ctx.createUser()]);
      const [id] = await catalogRecipeIds(marta, 1);
      await favoriteAt(marta, id, '2099-03-10T10:00:00Z');

      expect((await summaryFor(laura, '2099-03')).favoritas).toEqual({ total: 0, nombres: [] });
      expect((await summaryFor(marta, '2099-03')).favoritas.total).toBe(1);
    });
  });

  describe('the month it is asked for', () => {
    // '0000-01' passes the format check but is not a date (there is no year 0): refused as a 4xx. ('9999-12' is a valid date and answers an empty month.)
    test.each(['2099-13', '2099-00', '2099-3', 'marzo', '2099-03-01', '', '0000-01'])('the month "%s" is refused', async (month) => {
      const laura = await ctx.createUser();

      const res = await rpc('get_monthly_summary', { p_month: month }, { token: laura.token });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('whose summary it is', () => {
    test('Laura sees her own weeks and Marta, who asks at the same time, sees hers', async () => {
      const [laura, marta] = await Promise.all([ctx.createUser(), ctx.createUser()]);
      const [first, second] = mondaysOf('2099-03');
      await menuOn(laura, first, ['cocinada', 'cocinada', 'pendiente']);
      await menuOn(marta, second, ['descartada']);

      const [forLaura, forMarta] = await Promise.all([summaryFor(laura, '2099-03'), summaryFor(marta, '2099-03')]);

      expect(forLaura.semanas).toEqual([{ fecha_inicio: first, planificados: 3, cocinados: 2, descartados: 0, coste_estimado: null }]);
      expect(forMarta.semanas).toEqual([{ fecha_inicio: second, planificados: 1, cocinados: 0, descartados: 1, coste_estimado: null }]);
    });

    test('the function takes no identity, so naming somebody else is refused instead of answered', async () => {
      const [laura, marta] = await Promise.all([ctx.createUser(), ctx.createUser()]);
      await menuOn(laura, mondaysOf('2099-03')[0], ['pendiente']);

      const res = await rpc('get_monthly_summary', { p_month: '2099-03', p_user_id: laura.id }, { token: marta.token });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('the service role is not a person and has no EXECUTE on it', async () => {
      const res = await rpc('get_monthly_summary', { p_month: '2099-03' }, { serviceRole: true });

      expect([401, 403]).toContain(res.status);
    });

    test('a caller with no session cannot ask', async () => {
      const res = await rpc('get_monthly_summary', { p_month: '2099-03' });

      expect([401, 403]).toContain(res.status);
    });
  });
});

describe.skipIf(!(RUN && reachable))('monthly summary notice (real DB)', () => {
  const ctx = createDbTestContext();

  afterAll(async () => {
    await ctx.cleanupAll();
  });

  async function planIn(user: DbTestUser, month: string): Promise<void> {
    const monday = mondaysOf(month)[0];
    await seedMealPlan(user, { semanaIso: getIsoWeek(new Date(`${monday}T12:00:00Z`)), fechaInicio: monday });
  }

  describe('the notice in the centre', () => {
    test('Laura planned a menu last month: the notice names that month', async () => {
      const laura = await ctx.createUser();
      await planIn(laura, PREVIOUS_MONTH);

      expect(await noticeFor(laura, '2000-01')).toEqual([{ mes: PREVIOUS_MONTH }]);
    });

    test('a month without menus has no notice', async () => {
      const laura = await ctx.createUser();

      expect(await noticeFor(laura, '2000-01')).toEqual([]);
    });

    test('only the previous month counts: this month, the next and the two before never are the notice', async () => {
      const laura = await ctx.createUser();
      await planIn(laura, CURRENT_MONTH);
      await planIn(laura, shiftMonth(CURRENT_MONTH, 1));
      await planIn(laura, shiftMonth(CURRENT_MONTH, -2));
      await planIn(laura, shiftMonth(CURRENT_MONTH, -3));

      expect(await noticeFor(laura, '2000-01')).toEqual([]);
    });

    test('a menu that exists but has no dishes still counts as a month she planned', async () => {
      const laura = await ctx.createUser();
      await planIn(laura, PREVIOUS_MONTH);

      expect(await noticeFor(laura, '2000-01')).toHaveLength(1);
    });

    test('with no argument the floor is the shipped default 2026-12, whatever today is', async () => {
      const laura = await ctx.createUser();
      await planIn(laura, PREVIOUS_MONTH);

      // Pinned against the explicit floor, so the test holds before and after 1 January 2027.
      expect(await noticeFor(laura)).toEqual(await noticeFor(laura, '2026-12'));
    });
  });

  describe('no retroactive summary', () => {
    test('a floor at the previous month or before still announces it', async () => {
      const laura = await ctx.createUser();
      await planIn(laura, PREVIOUS_MONTH);

      expect(await noticeFor(laura, PREVIOUS_MONTH)).toEqual([{ mes: PREVIOUS_MONTH }]);
      expect(await noticeFor(laura, shiftMonth(PREVIOUS_MONTH, -1))).toEqual([{ mes: PREVIOUS_MONTH }]);
    });

    test('a floor after the previous month hides it, however much she planned', async () => {
      const laura = await ctx.createUser();
      await planIn(laura, PREVIOUS_MONTH);

      expect(await noticeFor(laura, CURRENT_MONTH)).toEqual([]);
      expect(await noticeFor(laura, '2099-01')).toEqual([]);
    });

    test.each(['later', '2026-13', '2026-00', '2026-1', '26-11', ''])('the floor "%s" is refused', async (desde) => {
      const laura = await ctx.createUser();

      const res = await rpc('get_monthly_summary_notice', { p_desde: desde }, { token: laura.token });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('opening it', () => {
    test('opening the previous month hides the notice, and clearing the mark brings it back', async () => {
      const laura = await ctx.createUser();
      await planIn(laura, PREVIOUS_MONTH);
      expect(await noticeFor(laura, '2000-01')).toHaveLength(1);

      await setOpened(laura, PREVIOUS_MONTH);
      expect(await noticeFor(laura, '2000-01')).toEqual([]);

      await setOpened(laura, null);
      expect(await noticeFor(laura, '2000-01')).toHaveLength(1);
    });

    test('an older month opened does not hide the notice of the previous one', async () => {
      const laura = await ctx.createUser();
      await planIn(laura, PREVIOUS_MONTH);

      await setOpened(laura, shiftMonth(PREVIOUS_MONTH, -1));

      expect(await noticeFor(laura, '2000-01')).toHaveLength(1);
    });

    test('a newer month opened (the highest one wins) keeps it hidden', async () => {
      const laura = await ctx.createUser();
      await planIn(laura, PREVIOUS_MONTH);

      await setOpened(laura, CURRENT_MONTH);

      expect(await noticeFor(laura, '2000-01')).toEqual([]);
    });

    test.each(['2020-01', '2026-11', '2099-12'])('the opened month %s is accepted', async (month) => {
      const laura = await ctx.createUser();

      await setOpened(laura, month);
    });

    test.each(['later', '2026-00', '2026-13', '2026-1', '26-11', '2026-11-01'])('the opened month %s is refused', async (month) => {
      const laura = await ctx.createUser();

      const res = await rest('user_profiles', { method: 'PATCH', token: laura.token, query: `id=eq.${laura.id}`, prefer: 'return=minimal', body: { resumen_mensual_abierto_mes: month } });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('Marta cannot open Laura\'s summary: her write changes no row', async () => {
      const [laura, marta] = await Promise.all([ctx.createUser(), ctx.createUser()]);
      await planIn(laura, PREVIOUS_MONTH);

      await rest('user_profiles', { method: 'PATCH', token: marta.token, query: `id=eq.${laura.id}`, prefer: 'return=minimal', body: { resumen_mensual_abierto_mes: PREVIOUS_MONTH } });

      expect(await noticeFor(laura, '2000-01')).toHaveLength(1);
    });
  });

  describe('whose notice it is', () => {
    test('Laura sees hers and Marta, with no menu last month, sees nothing', async () => {
      const [laura, marta] = await Promise.all([ctx.createUser(), ctx.createUser()]);
      await planIn(laura, PREVIOUS_MONTH);

      expect(await noticeFor(laura, '2000-01')).toEqual([{ mes: PREVIOUS_MONTH }]);
      expect(await noticeFor(marta, '2000-01')).toEqual([]);
    });

    test('opening hers does not open Marta\'s, even for the same month', async () => {
      const [laura, marta] = await Promise.all([ctx.createUser(), ctx.createUser()]);
      await planIn(laura, PREVIOUS_MONTH);
      await planIn(marta, PREVIOUS_MONTH);

      await setOpened(laura, PREVIOUS_MONTH);

      expect(await noticeFor(laura, '2000-01')).toEqual([]);
      expect(await noticeFor(marta, '2000-01')).toHaveLength(1);
    });

    test('the function takes no identity, so naming somebody else is refused instead of answered', async () => {
      const [laura, marta] = await Promise.all([ctx.createUser(), ctx.createUser()]);
      await planIn(laura, PREVIOUS_MONTH);

      const res = await rpc('get_monthly_summary_notice', { p_desde: '2000-01', p_user_id: laura.id }, { token: marta.token });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('the service role is not a person and has no EXECUTE on it', async () => {
      const res = await rpc('get_monthly_summary_notice', {}, { serviceRole: true });

      expect([401, 403]).toContain(res.status);
    });

    test('a caller with no session cannot ask', async () => {
      const res = await rpc('get_monthly_summary_notice', {});

      expect([401, 403]).toContain(res.status);
    });
  });
});
