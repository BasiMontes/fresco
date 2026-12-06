/**
 * FRESCO-1393 — the Monday email to whoever got the Sunday push and did not come back, proven against the
 * real database.
 *
 * What must hold:
 *   1. `record_visit()` stores the start of the notice day (18:00 UTC to 18:00 UTC), never the time, only
 *      for the caller, and a caller with no session cannot call it.
 *   2. `notice_deliveries`, `claim_notice_email` and `get_monday_plan_email_recipients` are out of reach of
 *      every client role.
 *   3. The recipients are exactly the closing criteria: got this week's push, no visit since, no menu for
 *      that week, notice emails on, no notice email in 7 days.
 *   4. `claim_notice_email` lets one email through per person in 7 days, and a released claim frees it.
 *
 * Each test builds its own user and its own week (`farWeek`), so the file passes in any order. The push
 * rows are written the way PR 2's push sender will write them: with the service role.
 *
 * Runs only when `RUN_DB_INTEGRATION=1` AND the local Supabase stack answers —
 * `bun run test:db`. See `tests/db/README.md`.
 */

import type { DbTestUser } from './harness';
import { afterAll, describe, expect, test } from 'bun:test';
import { createDbTestContext, farWeek, rest, rpc, seedMealPlan, stackReachable } from './harness';

const RUN = process.env.RUN_DB_INTEGRATION === '1';
const reachable = RUN ? await stackReachable() : false;

const HOUR = 60 * 60 * 1000;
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
  const res = await rest('user_profiles', { method: 'PATCH', token: user.token, query: `id=eq.${user.id}`, body: { ultima_visita_at: at } });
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
   * Laura as the first closing scenario starts: notice emails on, the Sunday push of `week` one hour ago,
   * and her last visit three days before it.
   */
  async function lauraAfterTheSundayPush(week: number): Promise<{ laura: DbTestUser, semanaIso: string }> {
    const laura = await ctx.createUser();
    const { semanaIso } = farWeek(week);
    await setNoticeEmails(laura, true);
    await recordDelivery(laura, { channel: 'push', semanaIso, sentAt: new Date(Date.now() - HOUR) });
    await setLastVisit(laura, new Date(noticeDayStart(new Date(Date.now() - 3 * DAY))).toISOString());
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

    test('Laura opens Fresco before the 24 hours pass and does not get it', async () => {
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

    test('a notice email more than 7 days old does not stop it', async () => {
      const { laura } = await lauraAfterTheSundayPush(7);
      await recordDelivery(laura, { channel: 'email', semanaIso: farWeek(8).semanaIso, sentAt: new Date(Date.now() - 8 * DAY) });

      expect(await recipientFor(laura)).toBeDefined();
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

      const oldPush = await ctx.createUser();
      await setNoticeEmails(oldPush, true);
      await recordDelivery(oldPush, { channel: 'push', semanaIso: farWeek(10).semanaIso, sentAt: new Date(Date.now() - 3 * DAY) });
      expect(await recipientFor(oldPush)).toBeUndefined();
    });
  });

  describe('claim_notice_email', () => {
    test('lets one notice email through in 7 days, and a released claim frees the slot', async () => {
      const user = await ctx.createUser();
      const claim = async (week: number) => {
        const res = await rpc('claim_notice_email', { p_user_id: user.id, p_notice: 'weekly_plan', p_semana_iso: farWeek(week).semanaIso }, { serviceRole: true });
        expect(res.status).toBe(200);
        return res.body as number | null;
      };

      const first = await claim(11);
      expect(typeof first).toBe('number');
      expect(await claim(11)).toBeNull();
      expect(await claim(12)).toBeNull();

      const release = await rest('notice_deliveries', { method: 'DELETE', serviceRole: true, query: `id=eq.${first}` });
      expect(release.status).toBeLessThan(300);
      expect(typeof await claim(12)).toBe('number');
    });
  });
});
