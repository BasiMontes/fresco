/**
 * FRESCO-1210 — who the daily meal push reaches and what it names. Against the real
 * `get_daily_meal_push_targets` function: only a person who switched the push on, with a plan for the
 * asked week and at least one dish on the asked weekday, is a target; the dishes come back in meal order
 * and without the slots the person discarded or removed; a person who already got today's push is left
 * out; and no client role may call the function. Far-future weeks keep the fixtures away from any real plan.
 *
 * Runs only when `RUN_DB_INTEGRATION=1` AND the local stack answers: `bun run test:db`. See tests/db/README.md.
 */

import type { DbTestUser } from './harness';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { catalogRecipeIds, createDbTestContext, farWeek, rest, rpc, seedMealPlan, stackReachable } from './harness';

const RUN = process.env.RUN_DB_INTEGRATION === '1';
const reachable = RUN ? await stackReachable() : false;

const WEEK = farWeek(40);
const OTHER_WEEK = farWeek(41);
const FECHA = '2099-10-05';

const P256DH = `B${'A'.repeat(86)}`;
const AUTH = 'A'.repeat(22);

interface Target { user_id: string, platos: string[] }

async function subscribe(user: DbTestUser): Promise<void> {
  // A subscription is the user's own row: `service_role` has no INSERT on this table, only the owner does.
  const res = await rest('push_subscriptions', {
    method: 'POST',
    token: user.token,
    prefer: 'return=minimal',
    body: { user_id: user.id, endpoint: `https://fcm.googleapis.com/fcm/send/${crypto.randomUUID()}`, p256dh: P256DH, auth: AUTH },
  });
  if (res.status >= 300) {
    throw new Error(`[daily-push-targets.test] subscribe failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
}

async function switchDailyPush(user: DbTestUser, on: boolean): Promise<void> {
  // The switch is the person's own column, written under their own session (RLS on their own row).
  const res = await rest('user_profiles', {
    method: 'PATCH',
    token: user.token,
    query: `id=eq.${user.id}`,
    prefer: 'return=representation',
    body: { aviso_diario_push: on },
  });
  if (res.status >= 300 || !Array.isArray(res.body) || res.body.length !== 1) {
    throw new Error(`[daily-push-targets.test] switch failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
}

async function plan(user: DbTestUser, slots: Array<{ recipeId: string, tipo: 'desayuno' | 'comida' | 'cena', dia?: string, estado?: string }>, week = WEEK): Promise<void> {
  const { id } = await seedMealPlan(user, week);
  const res = await rest('meal_plan_recipes', {
    method: 'POST',
    serviceRole: true,
    prefer: 'return=minimal',
    body: slots.map(s => ({ meal_plan_id: id, recipe_id: s.recipeId, dia: s.dia ?? 'lunes', tipo_plato: s.tipo, estado: s.estado ?? 'pendiente' })),
  });
  if (res.status >= 300) {
    throw new Error(`[daily-push-targets.test] plan failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
}

async function targets(args: { semana?: string, dia?: string, fecha?: string } = {}): Promise<Map<string, string[]>> {
  const res = await rpc(
    'get_daily_meal_push_targets',
    { p_semana_iso: args.semana ?? WEEK.semanaIso, p_dia: args.dia ?? 'lunes', p_fecha: args.fecha ?? FECHA },
    { serviceRole: true },
  );
  expect(res.status).toBe(200);
  return new Map((res.body as Target[]).map(row => [row.user_id, row.platos]));
}

describe.skipIf(!(RUN && reachable))('daily meal push targets (real DB)', () => {
  const ctx = createDbTestContext();
  let on: DbTestUser;
  let off: DbTestUser;
  let noPlan: DbTestUser;
  let otherDay: DbTestUser;
  let already: DbTestUser;
  let removed: DbTestUser;
  let names: Record<string, string>;
  let ids: string[];

  beforeAll(async () => {
    [on, off, noPlan, otherDay, already, removed] = await Promise.all(Array.from({ length: 6 }, async () => ctx.createUser()));
    ids = (await catalogRecipeIds(on, 4)).slice(0, 4);
    const res = await rest('recipes', { token: on.token, query: `select=id,nombre&id=in.(${ids.join(',')})` });
    if (!Array.isArray(res.body)) {
      throw new TypeError(`[daily-push-targets.test] recipe names failed: ${res.status} ${JSON.stringify(res.body)}`);
    }
    names = Object.fromEntries((res.body as Array<{ id: string, nombre: string }>).map(r => [r.id, r.nombre]));

    await Promise.all([on, off, noPlan, otherDay, already, removed].map(subscribe));
    await Promise.all([on, off, noPlan, otherDay, already, removed].map(async user => switchDailyPush(user, user !== off)));

    // Inserted out of meal order on purpose: the function must return breakfast, lunch, dinner.
    await plan(on, [{ recipeId: ids[2], tipo: 'cena' }, { recipeId: ids[0], tipo: 'desayuno' }, { recipeId: ids[1], tipo: 'comida' }]);
    await plan(off, [{ recipeId: ids[0], tipo: 'comida' }]);
    await plan(otherDay, [{ recipeId: ids[0], tipo: 'comida', dia: 'martes' }]);
    await plan(already, [{ recipeId: ids[0], tipo: 'comida' }]);
    await plan(removed, [
      { recipeId: ids[0], tipo: 'desayuno', estado: 'descartada' },
      { recipeId: ids[1], tipo: 'comida' },
      { recipeId: ids[2], tipo: 'cena', estado: 'excluida' },
    ]);

    const delivered = await rest('daily_push_deliveries', {
      method: 'POST',
      serviceRole: true,
      prefer: 'return=minimal',
      body: { user_id: already.id, dia: FECHA },
    });
    if (delivered.status >= 300) {
      throw new Error(`[daily-push-targets.test] delivery seed failed: ${delivered.status} ${JSON.stringify(delivered.body)}`);
    }
  });

  afterAll(async () => ctx.cleanupAll());

  test('a person with the switch on and dishes today is a target, with the dishes in meal order', async () => {
    expect((await targets()).get(on.id)).toEqual([names[ids[0]], names[ids[1]], names[ids[2]]]);
  });

  test('the switch is off by default and a person who left it off is never a target', async () => {
    const found = await targets();
    expect(found.has(off.id)).toBe(false);
    const profile = await rest('user_profiles', { token: noPlan.token, query: `id=eq.${noPlan.id}&select=aviso_diario_push` });
    expect((profile.body as Array<{ aviso_diario_push: boolean }>)[0].aviso_diario_push).toBe(true);
  });

  test('a person with the switch on but no plan for the week, or no dish on that weekday, is not a target', async () => {
    const found = await targets();
    expect(found.has(noPlan.id)).toBe(false);
    expect(found.has(otherDay.id)).toBe(false);
    expect((await targets({ dia: 'martes' })).has(otherDay.id)).toBe(true);
    expect((await targets({ semana: OTHER_WEEK.semanaIso })).has(on.id)).toBe(false);
  });

  test('slots the person discarded or removed are not named, and the rest still is', async () => {
    expect((await targets()).get(removed.id)).toEqual([names[ids[1]]]);
  });

  test('a person who already got the push on that day is left out, and is back on another day', async () => {
    expect((await targets()).has(already.id)).toBe(false);
    expect((await targets({ fecha: '2099-10-12' })).has(already.id)).toBe(true);
  });

  test('no client role may call it: anon and a signed-in user are refused', async () => {
    const args = { p_semana_iso: WEEK.semanaIso, p_dia: 'lunes', p_fecha: FECHA };
    const asAnon = await rpc('get_daily_meal_push_targets', args);
    const asUser = await rpc('get_daily_meal_push_targets', args, { token: on.token });
    expect([401, 403]).toContain(asAnon.status);
    expect([401, 403]).toContain(asUser.status);
  });

  test('a person cannot read or write the delivery registry', async () => {
    const read = await rest('daily_push_deliveries', { token: on.token, query: 'select=*' });
    expect(read.status === 200 ? read.body : []).toEqual([]);
    const write = await rest('daily_push_deliveries', {
      method: 'POST',
      token: on.token,
      prefer: 'return=minimal',
      body: { user_id: on.id, dia: FECHA },
    });
    expect(write.status).toBeGreaterThanOrEqual(400);
  });
});
