/**
 * FRESCO-1393 — the Monday email to whoever got the Sunday push and did not come back, proven against the
 * real database.
 *
 * What must hold:
 *   1. `record_visit()` stores the start of the notice day (18:00 UTC to 18:00 UTC), never the time, only
 *      for the caller, and a caller with no session cannot call it. The column refuses any other value,
 *      even from its owner.
 *   2. `notice_deliveries`, `claim_notice_email` and `get_monday_plan_email_recipients` are out of reach of
 *      every client role.
 *   3. The recipients are exactly the closing criteria: got this week's push (between 23 and 48 hours ago),
 *      no visit since, no menu for that week, notice emails on, no notice email in 7 notice days.
 *   4. `claim_notice_email` lets one email through per person in 7 notice days, also when several claims
 *      arrive at once, and a released claim frees it.
 *
 * Each test builds its own user and its own week (`farWeek`), so the file passes in any order. The push
 * rows and the earlier visits are written with the service role, the way PR 2's senders will write them.
 *
 * Runs only when `RUN_DB_INTEGRATION=1` AND the local Supabase stack answers —
 * `bun run test:db`. See `tests/db/README.md`.
 */

import type { DbTestUser } from './harness';
import { afterAll, describe, expect, test } from 'bun:test';
import { createDbTestContext, farWeek, rest, rpc, seedMealPlan, stackReachable } from './harness';

const RUN = process.env.RUN_DB_INTEGRATION === '1';
const reachable = RUN ? await stackReachable() : false;

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

interface Recipient { user_id: string, email: string, token: string, semana_iso: string }

async function setNoticeEmails(user: DbTestUser, enabled: boolean): Promise<void> {
  const res = await rpc('set_notice_emails', { p_user_id: user.id, p_enabled: enabled, p_version: 'db-test' }, { serviceRole: true });
  expect(res.status).toBe(200);
}

async function recordDelivery(user: DbTestUser, row: { channel: 'push' | 'email', semanaIso: string, sentAt: Date }): Promise<void> {
  const res = await rest('notice_deliveries', {
    method: 'POST',
    serviceRole: true,
    prefer: 'return=minimal',
    body: { user_id: user.id, notice: 'weekly_plan', channel: row.channel, semana_iso: row.semanaIso, sent_at: row.sentAt.toISOString() },
  });
  expect(res.status).toBeLessThan(300);
}

async function setLastVisit(user: DbTestUser, at: string | null): Promise<void> {
  const res = await rest('user_profiles', { method: 'PATCH', serviceRole: true, query: `id=eq.${user.id}`, body: { ultima_visita_at: at } });
  expect(res.status).toBeLessThan(300);
}

async function lastVisit(user: DbTestUser): Promise<string | null> {
  const res = await rest('user_profiles', { token: user.token, query: `id=eq.${user.id}&select=ultima_visita_at` });
  return (res.body as Array<{ ultima_visita_at: string | null }>)[0].ultima_visita_at;
}

async function recipientFor(user: DbTestUser): Promise<Recipient | undefined> {
  const res = await rpc('get_monday_plan_email_recipients', {}, { serviceRole: true });
  expect(res.status).toBe(200);
  return (res.body as Recipient[]).find(row => row.user_id === user.id);
}

/** Start of the notice day that contains `at`: 18:00 UTC of that day, or of the day before when `at` is earlier. */
function noticeDayStart(at: Date): number {
  const sixPm = Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate(), 18);
  return at.getTime() >= sixPm ? sixPm : sixPm - DAY;
}

describe.skipIf(!(RUN && reachable))('Monday plan email (real DB)', () => {
  const ctx = createDbTestContext();

  afterAll(async () => {
    await ctx.cleanupAll();
  });

  /**
   * Laura as the first closing scenario starts: notice emails on, the Sunday push of `week` 25 hours ago
   * (when the Monday job runs) unless `pushAgo` says otherwise, and her last visit two days before it.
   */
  async function lauraAfterTheSundayPush(week: number, pushAgo = 25 * HOUR): Promise<{ laura: DbTestUser, semanaIso: string }> {
    const laura = await ctx.createUser();
    const { semanaIso } = farWeek(week);
    const pushAt = Date.now() - pushAgo;
    await setNoticeEmails(laura, true);
    await recordDelivery(laura, { channel: 'push', semanaIso, sentAt: new Date(pushAt) });
    await setLastVisit(laura, new Date(noticeDayStart(new Date(pushAt - 2 * DAY))).toISOString());
    return { laura, semanaIso };
  }

  describe('record_visit', () => {
    test('a caller with no session cannot call it', async () => {
      const anon = await rpc('record_visit', {});
      expect([401, 403]).toContain(anon.status);
    });

    test('stores the start of today\'s notice day, never the time of the visit', async () => {
      const user = await ctx.createUser();
      expect(await lastVisit(user)).toBeNull();

      const before = new Date();
      const res = await rpc('record_visit', {}, { token: user.token });
      expect(res.status).toBeLessThan(300);

      expect(Date.parse((await lastVisit(user))!)).toBe(noticeDayStart(before));
    });

    test('moves an older visit forward and leaves today\'s as it is', async () => {
      const user = await ctx.createUser();
      await setLastVisit(user, '2026-01-01T18:00:00Z');
      await rpc('record_visit', {}, { token: user.token });
      const today = await lastVisit(user);
      expect(Date.parse(today!)).toBe(noticeDayStart(new Date()));

      await rpc('record_visit', {}, { token: user.token });
      expect(await lastVisit(user)).toBe(today);
    });

    test('the owner cannot store a time that is not the start of a notice day', async () => {
      const user = await ctx.createUser();
      const res = await rest('user_profiles', { method: 'PATCH', token: user.token, query: `id=eq.${user.id}`, body: { ultima_visita_at: '2026-01-01T12:34:00Z' } });
      expect(res.status).toBe(400);
      expect(await lastVisit(user)).toBeNull();
    });
  });

  describe('reach of the client roles', () => {
    test('a signed-in person cannot read the deliveries, list the recipients or claim an email', async () => {
      const user = await ctx.createUser();
      const read = await rest('notice_deliveries', { token: user.token, query: 'select=id' });
      expect(read.status).toBeGreaterThanOrEqual(400);

      const list = await rpc('get_monday_plan_email_recipients', {}, { token: user.token });
      expect([401, 403]).toContain(list.status);

      const claim = await rpc('claim_notice_email', { p_user_id: user.id, p_notice: 'weekly_plan', p_semana_iso: farWeek(1).semanaIso }, { token: user.token });
      expect([401, 403]).toContain(claim.status);
    });
  });

  describe('who gets the Monday email', () => {
    test('Laura does not open Fresco after the push and gets it, with her address and her unsubscribe token', async () => {
      const { laura, semanaIso } = await lauraAfterTheSundayPush(2);

      const row = await recipientFor(laura);
      expect(row).toBeDefined();
      expect(row!.email).toBe(laura.email);
      expect(row!.semana_iso).toBe(semanaIso);
      expect(row!.token).toMatch(/^[0-9a-f-]{36}$/);
    });

    test('Laura opens Fresco after the push, before the Monday job runs, and does not get it', async () => {
      const { laura } = await lauraAfterTheSundayPush(3);
      await rpc('record_visit', {}, { token: laura.token });

      expect(await recipientFor(laura)).toBeUndefined();
    });

    test('Laura has notice emails off and does not get it', async () => {
      const { laura } = await lauraAfterTheSundayPush(4);
      await setNoticeEmails(laura, false);

      expect(await recipientFor(laura)).toBeUndefined();
    });

    test('Laura already got a notice email in the last 7 days and does not get a second one', async () => {
      const { laura } = await lauraAfterTheSundayPush(5);
      await recordDelivery(laura, { channel: 'email', semanaIso: farWeek(6).semanaIso, sentAt: new Date(Date.now() - 2 * DAY) });

      expect(await recipientFor(laura)).toBeUndefined();
    });

    test('last Monday\'s email does not stop this Monday\'s: the cap counts notice days, not elapsed time', async () => {
      const { laura } = await lauraAfterTheSundayPush(7);
      // The last minute of the notice day a week back: usually less than 7 days ago in elapsed time.
      const weekBack = noticeDayStart(new Date()) - 6 * DAY - MINUTE;
      await recordDelivery(laura, { channel: 'email', semanaIso: farWeek(8).semanaIso, sentAt: new Date(weekBack) });

      expect(await recipientFor(laura)).toBeDefined();
    });

    test('an email in the notice day 6 days back still stops it', async () => {
      const { laura } = await lauraAfterTheSundayPush(13);
      const sixDaysBack = noticeDayStart(new Date()) - 6 * DAY + MINUTE;
      await recordDelivery(laura, { channel: 'email', semanaIso: farWeek(14).semanaIso, sentAt: new Date(sixDaysBack) });

      expect(await recipientFor(laura)).toBeUndefined();
    });

    test('Laura made her menu for that week and does not get it', async () => {
      const { laura, semanaIso } = await lauraAfterTheSundayPush(9);
      await seedMealPlan(laura, farWeek(9));
      expect(semanaIso).toBe(farWeek(9).semanaIso);

      expect(await recipientFor(laura)).toBeUndefined();
    });

    test('without this week\'s push nobody gets it: no push row, or a push older than 48 hours', async () => {
      const noPush = await ctx.createUser();
      await setNoticeEmails(noPush, true);
      expect(await recipientFor(noPush)).toBeUndefined();

      const { laura: oldPush } = await lauraAfterTheSundayPush(10, 49 * HOUR);
      expect(await recipientFor(oldPush)).toBeUndefined();
    });

    test('a push 47 hours old still counts', async () => {
      const { laura } = await lauraAfterTheSundayPush(15, 47 * HOUR);
      expect(await recipientFor(laura)).toBeDefined();
    });

    test('a push less than 23 hours old does not count yet, so a run at the wrong time emails nobody', async () => {
      const { laura } = await lauraAfterTheSundayPush(16, 30 * MINUTE);
      expect(await recipientFor(laura)).toBeUndefined();
    });
  });

  describe('the Sunday push sender\'s write', () => {
    test('records a push row with insert-only rights, and a repeated run adds nothing', async () => {
      const user = await ctx.createUser();
      const write = async () => rest('notice_deliveries', {
        method: 'POST',
        serviceRole: true,
        prefer: 'resolution=ignore-duplicates,return=minimal',
        query: 'on_conflict=user_id,notice,channel,semana_iso',
        body: [{ user_id: user.id, notice: 'weekly_plan', channel: 'push', semana_iso: farWeek(40).semanaIso }],
      });

      expect((await write()).status).toBeLessThan(300);
      expect((await write()).status).toBeLessThan(300);

      const rows = await rest('notice_deliveries', { serviceRole: true, query: `user_id=eq.${user.id}&select=id` });
      expect(rows.body as unknown[]).toHaveLength(1);
    });
  });

  describe('claim_notice_email', () => {
    function claimer(user: DbTestUser): (week: number) => Promise<number | null> {
      return async (week) => {
        const res = await rpc('claim_notice_email', { p_user_id: user.id, p_notice: 'weekly_plan', p_semana_iso: farWeek(week).semanaIso }, { serviceRole: true });
        expect(res.status).toBe(200);
        return res.body as number | null;
      };
    }

    test('lets one notice email through in 7 notice days, and a released claim frees the slot', async () => {
      const user = await ctx.createUser();
      const claim = claimer(user);

      const first = await claim(11);
      expect(typeof first).toBe('number');
      expect(await claim(11)).toBeNull();
      expect(await claim(12)).toBeNull();

      const release = await rest('notice_deliveries', { method: 'DELETE', serviceRole: true, query: `id=eq.${first}` });
      expect(release.status).toBeLessThan(300);
      expect(typeof await claim(12)).toBe('number');
    });

    test('claims that arrive at once for different weeks let exactly one email through', async () => {
      const user = await ctx.createUser();
      const claim = claimer(user);

      // Ten at once: without the per-person lock two of them usually pass the cap check together.
      const results = await Promise.all([30, 31, 32, 33, 34, 35, 36, 37, 38, 39].map(claim));
      expect(results.filter(id => typeof id === 'number')).toHaveLength(1);
    });

    test('an email in the notice day a week back does not stop a new claim', async () => {
      const user = await ctx.createUser();
      const weekBack = noticeDayStart(new Date()) - 6 * DAY - MINUTE;
      await recordDelivery(user, { channel: 'email', semanaIso: farWeek(22).semanaIso, sentAt: new Date(weekBack) });

      expect(typeof await claimer(user)(23)).toBe('number');
    });
  });
});
