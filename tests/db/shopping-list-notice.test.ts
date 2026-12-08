/**
 * FRESCO-1397 — the "Hacer la compra" notice and its email, proven against the real database.
 *
 * What must hold (the closing criteria of the story, plus the owner's decisions of 2026-12-08):
 *   1. Laura created her menu yesterday and ticked nothing: the notice names that menu and its week
 *      (`get_shopping_notice`), and she is a recipient of the email when notice emails are on.
 *   2. Once she ticks an item there is no notice and no email, and removing the bought items with "Compra
 *      realizada" does not bring it back.
 *   3. It lasts until the week is over, not longer; a week she closed stays closed, another week does not.
 *   4. The email shares the one-per-7-days cap with the other notice emails: she sees the notice in the centre
 *      and gets no email while the cap is closed; once sent, the same menu week never gets a second one.
 *   5. Nobody sees or receives somebody else's: the notice function takes no identity and answers for the
 *      session; the recipients function is out of reach of every client role.
 *
 * Each test builds its own user and writes the menus with the service role, the way the Edge Function does,
 * with a `created_at` set relative to now. Menus live in 2099 so the week is never over, except the test that
 * needs an over week, which uses 2020.
 *
 * Runs only when `RUN_DB_INTEGRATION=1` AND the local Supabase stack answers: `bun run test:db`. See
 * `tests/db/README.md`.
 */

import type { DbTestUser } from './harness';
import { afterAll, describe, expect, test } from 'bun:test';
import { anonKey, createDbTestContext, farWeek, nativeFetch, resolveUrl, rest, rpc, seedShoppingList, serviceRoleKey, stackReachable } from './harness';

const RUN = process.env.RUN_DB_INTEGRATION === '1';
const reachable = RUN ? await stackReachable() : false;

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

interface Notice { meal_plan_id: string, semana_iso: string }
interface Recipient { user_id: string, email: string, token: string, semana_iso: string }

const OVER_WEEK = { semanaIso: '2020-W10', fechaInicio: '2020-03-02' };

const UNTICKED = [{ nombre: 'Verduras', orden: 1, items: [{ nombre: 'Tomate', cantidad: 1, unidad: 'ud', comprado: false }, { nombre: 'Cebolla', cantidad: 2, unidad: 'ud', comprado: false }] }];
const TICKED = [{ nombre: 'Verduras', orden: 1, items: [{ nombre: 'Tomate', cantidad: 1, unidad: 'ud', comprado: true }, { nombre: 'Cebolla', cantidad: 2, unidad: 'ud', comprado: false }] }];

/** A menu for `user` created `hoursOld` hours ago, written with the service role. */
async function seedMenu(user: DbTestUser, opts: { week?: { semanaIso: string, fechaInicio: string }, hoursOld: number }): Promise<{ id: string, semanaIso: string }> {
  const week = opts.week ?? farWeek(10);
  const res = await rest('meal_plans', {
    method: 'POST',
    serviceRole: true,
    prefer: 'return=representation',
    body: { user_id: user.id, semana_iso: week.semanaIso, fecha_inicio: week.fechaInicio, advertencias: [], created_at: new Date(Date.now() - opts.hoursOld * HOUR).toISOString() },
  });
  if (res.status >= 300 || !Array.isArray(res.body)) {
    throw new Error(`[shopping-list-notice.test] seedMenu failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { id: (res.body[0] as { id: string }).id, semanaIso: week.semanaIso };
}

async function noticeFor(user: DbTestUser): Promise<Notice[]> {
  const res = await rpc('get_shopping_notice', {}, { token: user.token });
  expect(res.status).toBe(200);
  return res.body as Notice[];
}

async function setNoticeEmails(user: { id: string }, enabled: boolean): Promise<void> {
  const res = await rpc('set_notice_emails', { p_user_id: user.id, p_enabled: enabled, p_version: 'db-test' }, { serviceRole: true });
  expect(res.status).toBe(200);
}

async function recipients(): Promise<Recipient[]> {
  const res = await rpc('get_shopping_reminder_email_recipients', {}, { serviceRole: true });
  expect(res.status).toBe(200);
  return res.body as Recipient[];
}

const recipientFor = async (user: { id: string }): Promise<Recipient[]> => (await recipients()).filter(row => row.user_id === user.id);

async function recordEmail(user: { id: string }, row: { notice: 'weekly_plan' | 'inactive_5d' | 'shopping_list', semanaIso: string, sentAt: Date }): Promise<void> {
  const res = await rest('notice_deliveries', {
    method: 'POST',
    serviceRole: true,
    prefer: 'return=minimal',
    body: { user_id: user.id, notice: row.notice, channel: 'email', semana_iso: row.semanaIso, sent_at: row.sentAt.toISOString() },
  });
  expect(res.status).toBeLessThan(300);
}

async function tick(user: DbTestUser, listId: string): Promise<void> {
  const res = await rpc('jsonb_set_comprado', { p_list_id: listId, p_pasillo_idx: 0, p_item_idx: 0, p_comprado: true }, { token: user.token });
  expect(res.status).toBe(204);
}

async function close(user: DbTestUser, semanaIso: string | null): Promise<void> {
  const res = await rest('user_profiles', { method: 'PATCH', token: user.token, query: `id=eq.${user.id}`, prefer: 'return=minimal', body: { aviso_compra_descartado_semana: semanaIso } });
  expect(res.status).toBeLessThan(300);
}

describe.skipIf(!(RUN && reachable))('shopping list notice (real DB)', () => {
  const ctx = createDbTestContext();

  afterAll(async () => {
    await ctx.cleanupAll();
  });

  /** Laura with notice emails on. */
  async function lauraWithEmails(): Promise<DbTestUser> {
    const laura = await ctx.createUser();
    await setNoticeEmails(laura, true);
    return laura;
  }

  describe('the notice in the centre', () => {
    test('Laura created her menu yesterday and ticked nothing: the notice names that menu and its week', async () => {
      const laura = await ctx.createUser();
      const menu = await seedMenu(laura, { hoursOld: 25 });
      await seedShoppingList(laura, menu.id, UNTICKED);

      expect(await noticeFor(laura)).toEqual([{ meal_plan_id: menu.id, semana_iso: menu.semanaIso }]);
    });

    test('a menu whose list was never opened has nothing ticked either', async () => {
      const laura = await ctx.createUser();
      const menu = await seedMenu(laura, { hoursOld: 30 });

      expect(await noticeFor(laura)).toEqual([{ meal_plan_id: menu.id, semana_iso: menu.semanaIso }]);
    });

    test('the same day she created it is too soon, and the day after is not', async () => {
      const early = await ctx.createUser();
      await seedMenu(early, { hoursOld: 22 });
      expect(await noticeFor(early)).toEqual([]);

      const onTime = await ctx.createUser();
      await seedMenu(onTime, { hoursOld: 24 });
      expect(await noticeFor(onTime)).toHaveLength(1);
    });

    test('she ticks an item and the notice goes away', async () => {
      const laura = await ctx.createUser();
      const menu = await seedMenu(laura, { hoursOld: 25 });
      const listId = await seedShoppingList(laura, menu.id, UNTICKED);
      expect(await noticeFor(laura)).toHaveLength(1);

      await tick(laura, listId);

      expect(await noticeFor(laura)).toEqual([]);
    });

    test('"Compra realizada" removes the bought items and the notice does not come back for the rest of the list', async () => {
      const laura = await ctx.createUser();
      const menu = await seedMenu(laura, { hoursOld: 25 });
      const listId = await seedShoppingList(laura, menu.id, UNTICKED);
      await tick(laura, listId);

      const cleared = await rpc('jsonb_clear_comprados', { p_list_id: listId }, { token: laura.token });
      expect(cleared.status).toBe(204);

      const items = (await rest('shopping_lists', { token: laura.token, query: `id=eq.${listId}&select=items` })).body as { items: { items: unknown[] }[] }[];
      expect(items[0].items[0].items).toHaveLength(1); // Cebolla is still there, unticked.
      expect(await noticeFor(laura)).toEqual([]);
    });

    test('a list that was ticked before the first-tick mark existed still counts as ticked', async () => {
      const laura = await ctx.createUser();
      const menu = await seedMenu(laura, { hoursOld: 25 });
      const listId = await seedShoppingList(laura, menu.id, TICKED);
      const unmark = await rest('shopping_lists', { method: 'PATCH', token: laura.token, query: `id=eq.${listId}`, prefer: 'return=minimal', body: { primer_tachado_at: null } });
      expect(unmark.status).toBeLessThan(300);

      expect(await noticeFor(laura)).toEqual([]);
    });

    test('the last day of the week still has the notice and the Monday after does not (Madrid calendar)', async () => {
      const madridToday = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' });
      const daysAgo = (n: number): string => new Date(Date.parse(`${madridToday}T12:00:00Z`) - n * DAY).toISOString().slice(0, 10);

      // fecha_inicio is the Monday: 6 days ago means today is that week's Sunday, 7 days ago means it ended.
      const lastDay = await lauraWithEmails();
      await seedMenu(lastDay, { week: { semanaIso: '2025-W20', fechaInicio: daysAgo(6) }, hoursOld: 25 });
      expect(await noticeFor(lastDay)).toHaveLength(1);
      expect(await recipientFor(lastDay)).toHaveLength(1);

      const ended = await lauraWithEmails();
      await seedMenu(ended, { week: { semanaIso: '2025-W21', fechaInicio: daysAgo(7) }, hoursOld: 25 });
      expect(await noticeFor(ended)).toEqual([]);
      expect(await recipientFor(ended)).toEqual([]);
    });

    test('the first tick is remembered by the list itself, however the items are written', async () => {
      const markOf = async (user: DbTestUser, listId: string): Promise<string | null> =>
        ((await rest('shopping_lists', { token: user.token, query: `id=eq.${listId}&select=primer_tachado_at` })).body as { primer_tachado_at: string | null }[])[0].primer_tachado_at;

      const laura = await ctx.createUser();
      const unticked = await seedMenu(laura, { week: farWeek(10), hoursOld: 25 });
      const listId = await seedShoppingList(laura, unticked.id, UNTICKED);
      expect(await markOf(laura, listId)).toBeNull();

      await tick(laura, listId);
      expect(await markOf(laura, listId)).not.toBeNull();

      const insertedTicked = await seedMenu(laura, { week: farWeek(11), hoursOld: 25 });
      expect(await markOf(laura, await seedShoppingList(laura, insertedTicked.id, TICKED))).not.toBeNull();

      const patched = await seedMenu(laura, { week: farWeek(12), hoursOld: 25 });
      const patchedList = await seedShoppingList(laura, patched.id, UNTICKED);
      const write = await rest('shopping_lists', { method: 'PATCH', token: laura.token, query: `id=eq.${patchedList}`, prefer: 'return=minimal', body: { items: TICKED } });
      expect(write.status).toBeLessThan(300);
      expect(await markOf(laura, patchedList)).not.toBeNull();
    });

    test('"Compra realizada" on a list ticked before the mark existed still leaves the mark', async () => {
      const laura = await ctx.createUser();
      const menu = await seedMenu(laura, { hoursOld: 25 });
      const listId = await seedShoppingList(laura, menu.id, TICKED);
      const unmark = await rest('shopping_lists', { method: 'PATCH', token: laura.token, query: `id=eq.${listId}`, prefer: 'return=minimal', body: { primer_tachado_at: null } });
      expect(unmark.status).toBeLessThan(300);

      const cleared = await rpc('jsonb_clear_comprados', { p_list_id: listId }, { token: laura.token });
      expect(cleared.status).toBe(204);

      expect(await noticeFor(laura)).toEqual([]);
    });

    test('lists with odd items never count as ticked and never raise an error', async () => {
      const shapes: unknown[][] = [
        [],
        [{ nombre: 'Sin items', orden: 1 }],
        [{ nombre: 'Nulo', orden: 1, items: [{ nombre: 'Tomate', comprado: null }] }],
        [{ nombre: 'Texto', orden: 1, items: [{ nombre: 'Tomate', comprado: 'true' }] }],
      ];
      for (const [index, items] of shapes.entries()) {
        const laura = await ctx.createUser();
        const menu = await seedMenu(laura, { hoursOld: 25 });
        await seedShoppingList(laura, menu.id, items);

        expect(await noticeFor(laura), `shape ${index}`).toHaveLength(1);
      }
    });

    test('it lasts until the week is over, and not after', async () => {
      const laura = await ctx.createUser();
      await seedMenu(laura, { week: OVER_WEEK, hoursOld: 25 });

      expect(await noticeFor(laura)).toEqual([]);
    });

    test('a week she closed stays closed, even when she deletes the menu and makes it again', async () => {
      const laura = await ctx.createUser();
      const first = await seedMenu(laura, { week: farWeek(10), hoursOld: 25 });
      expect(await noticeFor(laura)).toHaveLength(1);

      await close(laura, first.semanaIso);
      expect(await noticeFor(laura)).toEqual([]);

      const deleted = await rest('meal_plans', { method: 'DELETE', serviceRole: true, query: `id=eq.${first.id}`, prefer: 'return=minimal' });
      expect(deleted.status).toBeLessThan(300);
      await seedMenu(laura, { week: farWeek(10), hoursOld: 25 });

      expect(await noticeFor(laura)).toEqual([]);
    });

    test('closing one week does not close another: the other menu still has its notice', async () => {
      const laura = await ctx.createUser();
      const first = await seedMenu(laura, { week: farWeek(10), hoursOld: 25 });
      const second = await seedMenu(laura, { week: farWeek(11), hoursOld: 25 });
      expect((await noticeFor(laura))[0].meal_plan_id).toBe(second.id);

      await close(laura, second.semanaIso);

      expect(await noticeFor(laura)).toEqual([{ meal_plan_id: first.id, semana_iso: first.semanaIso }]);
    });

    test('the closed week must look like a week', async () => {
      const laura = await ctx.createUser();
      const res = await rest('user_profiles', { method: 'PATCH', token: laura.token, query: `id=eq.${laura.id}`, prefer: 'return=minimal', body: { aviso_compra_descartado_semana: 'later' } });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('whose notice it is', () => {
    test('Laura sees her own menu and Marta, who asks at the same time, sees hers', async () => {
      const [laura, marta] = await Promise.all([ctx.createUser(), ctx.createUser()]);
      const lauraMenu = await seedMenu(laura, { hoursOld: 25 });
      await seedMenu(marta, { hoursOld: 5 });

      expect(await noticeFor(laura)).toEqual([{ meal_plan_id: lauraMenu.id, semana_iso: lauraMenu.semanaIso }]);
      expect(await noticeFor(marta)).toEqual([]);
    });

    test('the function takes no identity, so naming somebody else is refused instead of answered', async () => {
      const [laura, marta] = await Promise.all([ctx.createUser(), ctx.createUser()]);
      await seedMenu(laura, { hoursOld: 25 });

      const res = await rpc('get_shopping_notice', { p_user_id: laura.id }, { token: marta.token });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('a caller with no session cannot ask', async () => {
      const res = await rpc('get_shopping_notice', {});

      expect([401, 403]).toContain(res.status);
    });
  });

  describe('who gets the email', () => {
    test('Laura with notice emails on and a menu from yesterday gets it, with her address, her token and the menu week', async () => {
      const laura = await lauraWithEmails();
      const menu = await seedMenu(laura, { hoursOld: 25 });
      await seedShoppingList(laura, menu.id, UNTICKED);

      const rows = await recipientFor(laura);

      expect(rows).toHaveLength(1);
      expect(rows[0].email).toBe(laura.email);
      expect(rows[0].token).toMatch(/^[0-9a-f-]{36}$/);
      expect(rows[0].semana_iso).toBe(menu.semanaIso);
    });

    test('too soon (22 hours) and too late (49 hours) are both left out: the email is for the day after', async () => {
      const early = await lauraWithEmails();
      await seedMenu(early, { hoursOld: 22 });
      expect(await recipientFor(early)).toEqual([]);

      const late = await lauraWithEmails();
      await seedMenu(late, { hoursOld: 49 });
      expect(await recipientFor(late)).toEqual([]);
    });

    test('ticked, closed or a week that is over: nothing', async () => {
      const ticked = await lauraWithEmails();
      const tickedMenu = await seedMenu(ticked, { hoursOld: 25 });
      await tick(ticked, await seedShoppingList(ticked, tickedMenu.id, UNTICKED));
      expect(await recipientFor(ticked)).toEqual([]);

      const closed = await lauraWithEmails();
      const closedMenu = await seedMenu(closed, { hoursOld: 25 });
      await close(closed, closedMenu.semanaIso);
      expect(await recipientFor(closed)).toEqual([]);

      const over = await lauraWithEmails();
      await seedMenu(over, { week: OVER_WEEK, hoursOld: 25 });
      expect(await recipientFor(over)).toEqual([]);
    });

    test('Laura never switched notice emails on, or switched them off: nothing', async () => {
      const never = await ctx.createUser();
      await seedMenu(never, { hoursOld: 25 });
      expect(await recipientFor(never)).toEqual([]);

      const off = await lauraWithEmails();
      await seedMenu(off, { hoursOld: 25 });
      await setNoticeEmails(off, false);
      expect(await recipientFor(off)).toEqual([]);
    });

    test('a guest cannot switch notice emails on, so even with a menu she is never a recipient', async () => {
      const res = await nativeFetch(`${resolveUrl()}/auth/v1/signup`, {
        method: 'POST',
        headers: { 'apikey': await anonKey(), 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      expect(res.ok).toBe(true);
      const { user: guest, access_token: guestToken } = await res.json() as { user: { id: string }, access_token: string };
      try {
        // The profile is written with the guest's own session, as the app does: the service role has no INSERT on it.
        const profile = await rest('user_profiles', { method: 'POST', token: guestToken, prefer: 'return=minimal', body: { id: guest.id } });
        expect(profile.status).toBeLessThan(300);
        const switchOn = await rpc('set_notice_emails', { p_user_id: guest.id, p_enabled: true, p_version: 'db-test' }, { serviceRole: true });
        expect(switchOn.status).toBeGreaterThanOrEqual(400);
        await seedMenu({ id: guest.id, email: '', token: '' }, { hoursOld: 25 });

        expect(await recipientFor(guest)).toEqual([]);
      }
      finally {
        const key = await serviceRoleKey();
        await nativeFetch(`${resolveUrl()}/auth/v1/admin/users/${guest.id}`, { method: 'DELETE', headers: { apikey: key, Authorization: `Bearer ${key}` } });
      }
    });

    test('two menus that qualify give one email, for the most recent week', async () => {
      const laura = await lauraWithEmails();
      await seedMenu(laura, { week: farWeek(10), hoursOld: 25 });
      const later = await seedMenu(laura, { week: farWeek(11), hoursOld: 26 });

      const rows = await recipientFor(laura);

      expect(rows).toHaveLength(1);
      expect(rows[0].semana_iso).toBe(later.semanaIso);
    });
  });

  describe('the weekly cap and one email per menu week', () => {
    test('another notice email 2 days ago holds the email back: she sees the notice in the centre and gets no email', async () => {
      const laura = await lauraWithEmails();
      const menu = await seedMenu(laura, { hoursOld: 25 });
      await recordEmail(laura, { notice: 'weekly_plan', semanaIso: farWeek(30).semanaIso, sentAt: new Date(Date.now() - 2 * DAY) });

      expect(await recipientFor(laura)).toEqual([]);
      expect(await noticeFor(laura)).toEqual([{ meal_plan_id: menu.id, semana_iso: menu.semanaIso }]);
    });

    test('an email 8 days ago no longer counts', async () => {
      const laura = await lauraWithEmails();
      await seedMenu(laura, { hoursOld: 25 });
      await recordEmail(laura, { notice: 'inactive_5d', semanaIso: farWeek(31).semanaIso, sentAt: new Date(Date.now() - 8 * DAY) });

      expect(await recipientFor(laura)).toHaveLength(1);
    });

    test('once it went out for a week, the same week never gets a second one, even with the menu made again', async () => {
      const laura = await lauraWithEmails();
      const menu = await seedMenu(laura, { hoursOld: 25 });
      await recordEmail(laura, { notice: 'shopping_list', semanaIso: menu.semanaIso, sentAt: new Date(Date.now() - 9 * DAY) });

      expect(await recipientFor(laura)).toEqual([]);
    });

    test('claim_notice_email accepts the new notice and shares the one-per-week cap with the others', async () => {
      const laura = await ctx.createUser();
      const claim = async (notice: string, week: number): Promise<number | null> => {
        const res = await rpc('claim_notice_email', { p_user_id: laura.id, p_notice: notice, p_semana_iso: farWeek(week).semanaIso }, { serviceRole: true });
        expect(res.status).toBe(200);
        return res.body as number | null;
      };

      expect(typeof await claim('shopping_list', 40)).toBe('number');
      expect(await claim('weekly_plan', 41)).toBeNull();
      expect(await claim('shopping_list', 42)).toBeNull();
    });
  });

  describe('reach of the client roles', () => {
    test('a signed-in person and a caller with no session cannot list the recipients', async () => {
      const user = await ctx.createUser();

      const signedIn = await rpc('get_shopping_reminder_email_recipients', {}, { token: user.token });
      expect([401, 403]).toContain(signedIn.status);

      const anon = await rpc('get_shopping_reminder_email_recipients', {});
      expect([401, 403]).toContain(anon.status);
    });
  });
});
