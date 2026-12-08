/**
 * FRESCO-1394 — the email to whoever has gone 5 days without opening Fresco, proven against the real database.
 *
 * What must hold (the closing criteria of the story, plus the owner's decision on the weekly cap):
 *   1. Laura who last came 5 notice days ago, with notice emails on, is a recipient, with her address and her
 *      unsubscribe token. Fewer than 5 days, more than 11, or no recorded visit: she is not.
 *   2. One email per absence: once the email went out, the following days do not repeat it; if she comes back
 *      and leaves again, the new absence can email her.
 *   3. Without her permission (never on, switched off) she gets nothing, and neither does a guest.
 *   4. The weekly cap holds back the email, and the email goes out on the first free day up to the 11th.
 *   5. `claim_notice_email` accepts the new notice and shares the one-per-week cap with the Monday email.
 *   6. The function is out of reach of every client role.
 *
 * Each test builds its own user, and writes the last visit and the earlier emails with the service role, the way
 * the real senders do. The last visit is placed relative to the start of today's notice day, so the file passes
 * at any hour.
 *
 * Runs only when `RUN_DB_INTEGRATION=1` AND the local Supabase stack answers: `bun run test:db`. See
 * `tests/db/README.md`.
 */

import type { DbTestUser } from './harness';
import { afterAll, afterEach, describe, expect, test } from 'bun:test';
import { anonKey, createDbTestContext, farWeek, nativeFetch, resolveUrl, rest, rpc, serviceRoleKey, stackReachable } from './harness';

const RUN = process.env.RUN_DB_INTEGRATION === '1';
const reachable = RUN ? await stackReachable() : false;

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

interface Recipient { user_id: string, email: string, token: string, semana_iso: string }

/** Start of the notice day that contains `at`: 18:00 UTC of that day, or of the day before when `at` is earlier. */
function noticeDayStart(at: Date): number {
  const sixPm = Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate(), 18);
  return at.getTime() >= sixPm ? sixPm : sixPm - DAY;
}

/**
 * Today's notice day, fixed when the file loads: the function under test reads `now()` in the database, so a run that
 * crosses 18:00 UTC would shift it by a day. `afterEach` below fails such a test with a clear message instead of a
 * confusing assertion.
 */
const TODAY_START = noticeDayStart(new Date());

/** The start of the notice day `days` days before today's: the last visit of someone absent for that long. */
const visitDaysAgo = (days: number): string => new Date(TODAY_START - days * DAY).toISOString();

async function setNoticeEmails(user: { id: string }, enabled: boolean): Promise<void> {
  const res = await rpc('set_notice_emails', { p_user_id: user.id, p_enabled: enabled, p_version: 'db-test' }, { serviceRole: true });
  expect(res.status).toBe(200);
}

async function setLastVisit(user: { id: string }, at: string | null): Promise<void> {
  const res = await rest('user_profiles', { method: 'PATCH', serviceRole: true, query: `id=eq.${user.id}`, body: { ultima_visita_at: at } });
  expect(res.status).toBeLessThan(300);
}

async function recordEmail(user: { id: string }, row: { notice: 'weekly_plan' | 'inactive_5d', week: number, sentAt: Date }): Promise<{ status: number }> {
  return rest('notice_deliveries', {
    method: 'POST',
    serviceRole: true,
    prefer: 'return=minimal',
    body: { user_id: user.id, notice: row.notice, channel: 'email', semana_iso: farWeek(row.week).semanaIso, sent_at: row.sentAt.toISOString() },
  });
}

async function recipients(): Promise<Recipient[]> {
  const res = await rpc('get_inactive_user_email_recipients', {}, { serviceRole: true });
  expect(res.status).toBe(200);
  return res.body as Recipient[];
}

const recipientFor = async (user: { id: string }): Promise<Recipient | undefined> => (await recipients()).find(row => row.user_id === user.id);

async function createGuest(): Promise<{ id: string, token: string }> {
  const res = await nativeFetch(`${resolveUrl()}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'apikey': await anonKey(), 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  if (!res.ok) {
    throw new Error(`[inactive-user-email.test] anonymous sign-in failed: ${res.status} ${await res.text()}`);
  }
  const json = await res.json() as { access_token: string, user: { id: string } };
  return { id: json.user.id, token: json.access_token };
}

describe.skipIf(!(RUN && reachable))('inactive user email (real DB)', () => {
  const ctx = createDbTestContext();

  afterAll(async () => {
    await ctx.cleanupAll();
  });

  afterEach(() => {
    if (noticeDayStart(new Date()) !== TODAY_START) {
      throw new Error('[inactive-user-email.test] the run crossed 18:00 UTC, when the notice day changes: rerun the file');
    }
  });

  /** Laura with notice emails on whose last visit was `days` notice days ago. */
  async function lauraAbsentFor(days: number): Promise<DbTestUser> {
    const laura = await ctx.createUser();
    await setNoticeEmails(laura, true);
    await setLastVisit(laura, visitDaysAgo(days));
    return laura;
  }

  describe('who gets it', () => {
    test('Laura last came 5 days ago and gets it, with her address, her unsubscribe token and the week of today', async () => {
      const laura = await lauraAbsentFor(5);

      const row = await recipientFor(laura);
      expect(row).toBeDefined();
      expect(row!.email).toBe(laura.email);
      expect(row!.token).toMatch(/^[0-9a-f-]{36}$/);
      expect(row!.semana_iso).toMatch(/^\d{4}-W\d{2}$/);
    });

    test('fewer than 5 days is too soon, and more than 11 is too late', async () => {
      expect(await recipientFor(await lauraAbsentFor(4))).toBeUndefined();
      expect(await recipientFor(await lauraAbsentFor(11))).toBeDefined();
      expect(await recipientFor(await lauraAbsentFor(12))).toBeUndefined();
    });

    test('with no recorded visit nobody knows how long she has been away, so she gets nothing', async () => {
      const laura = await ctx.createUser();
      await setNoticeEmails(laura, true);

      expect(await recipientFor(laura)).toBeUndefined();
    });

    test('Laura opens Fresco again and is no longer absent', async () => {
      const laura = await lauraAbsentFor(6);
      expect((await rpc('record_visit', {}, { token: laura.token })).status).toBeLessThan(300);

      expect(await recipientFor(laura)).toBeUndefined();
    });
  });

  describe('permission', () => {
    test('Laura never switched notice emails on and gets nothing', async () => {
      const laura = await ctx.createUser();
      await setLastVisit(laura, visitDaysAgo(5));

      expect(await recipientFor(laura)).toBeUndefined();
    });

    test('Laura switched them off after switching them on and gets nothing', async () => {
      const laura = await lauraAbsentFor(5);
      await setNoticeEmails(laura, false);

      expect(await recipientFor(laura)).toBeUndefined();
    });

    test('a guest cannot switch notice emails on, so whatever her last visit says she is never a recipient', async () => {
      const guest = await createGuest();
      try {
        // The profile is written with the guest's own session, as the app does: the service role has no INSERT on it.
        const profile = await rest('user_profiles', { method: 'POST', token: guest.token, prefer: 'return=minimal', body: { id: guest.id } });
        expect(profile.status).toBeLessThan(300);
        await setLastVisit(guest, visitDaysAgo(5));
        const switchOn = await rpc('set_notice_emails', { p_user_id: guest.id, p_enabled: true, p_version: 'db-test' }, { serviceRole: true });
        expect(switchOn.status).toBeGreaterThanOrEqual(400);

        expect(await recipientFor(guest)).toBeUndefined();
      }
      finally {
        const key = await serviceRoleKey();
        await nativeFetch(`${resolveUrl()}/auth/v1/admin/users/${guest.id}`, { method: 'DELETE', headers: { apikey: key, Authorization: `Bearer ${key}` } });
      }
    });
  });

  describe('one email per absence', () => {
    test('an email sent on any day of the window closes the rest of it, so one absence gets one email', async () => {
      // [sent on day, asked on day]: the edges that matter. Sent on day 5, the email is 6 notice days old on day 11,
      // the last day it still counts against the cap.
      for (const [sentOnDay, absentDays] of [[5, 5], [5, 11], [6, 11], [11, 11]] as const) {
        const laura = await lauraAbsentFor(absentDays);
        const sent = await recordEmail(laura, { notice: 'inactive_5d', week: 20, sentAt: new Date(TODAY_START - (absentDays - sentOnDay) * DAY) });
        expect(sent.status).toBeLessThan(300);

        expect(await recipientFor(laura)).toBeUndefined();
      }
    });

    test('she came back the very day the email went out and left again: the new absence can email her', async () => {
      // Emailed on the notice day of her last visit (she opened Fresco that day too), then absent 7 days: the
      // email is 7 notice days old, so the weekly cap is free, and it does not belong to this absence.
      const laura = await lauraAbsentFor(7);
      await recordEmail(laura, { notice: 'inactive_5d', week: 21, sentAt: new Date(TODAY_START - 7 * DAY + 60 * MINUTE) });

      expect(await recipientFor(laura)).toBeDefined();
    });

    test('a new visit and a new absence can email her again', async () => {
      const laura = await lauraAbsentFor(5);
      await recordEmail(laura, { notice: 'inactive_5d', week: 22, sentAt: new Date(TODAY_START - 9 * DAY) });

      expect(await recipientFor(laura)).toBeDefined();
    });

    test('a Monday plan email is not an email of this notice, so it does not count as the absence email', async () => {
      const laura = await lauraAbsentFor(8);
      await recordEmail(laura, { notice: 'weekly_plan', week: 23, sentAt: new Date(TODAY_START - 7 * DAY) });

      expect(await recipientFor(laura)).toBeDefined();
    });
  });

  describe('the weekly cap', () => {
    test('another notice email 2 days ago holds it back on day 5', async () => {
      const laura = await lauraAbsentFor(5);
      await recordEmail(laura, { notice: 'weekly_plan', week: 30, sentAt: new Date(Date.now() - 2 * DAY) });

      expect(await recipientFor(laura)).toBeUndefined();
    });

    test('held back on day 5 by an email 3 notice days old, it goes out on day 9, when that email is 7 notice days old', async () => {
      const heldOnDay5 = await lauraAbsentFor(5);
      await recordEmail(heldOnDay5, { notice: 'weekly_plan', week: 31, sentAt: new Date(TODAY_START - 3 * DAY) });
      expect(await recipientFor(heldOnDay5)).toBeUndefined();

      // The same person four days later: the same email is now 7 notice days old and the cap lets it through.
      const sameOnDay9 = await lauraAbsentFor(9);
      await recordEmail(sameOnDay9, { notice: 'weekly_plan', week: 31, sentAt: new Date(TODAY_START - 7 * DAY) });
      expect(await recipientFor(sameOnDay9)).toBeDefined();
    });

    test('an email 6 notice days back still holds it back, and 7 notice days back does not', async () => {
      const held = await lauraAbsentFor(6);
      await recordEmail(held, { notice: 'weekly_plan', week: 32, sentAt: new Date(TODAY_START - 6 * DAY + MINUTE) });
      expect(await recipientFor(held)).toBeUndefined();

      const free = await lauraAbsentFor(6);
      await recordEmail(free, { notice: 'weekly_plan', week: 33, sentAt: new Date(TODAY_START - 7 * DAY + MINUTE) });
      expect(await recipientFor(free)).toBeDefined();
    });
  });

  describe('claim_notice_email with the new notice', () => {
    const claim = async (user: { id: string }, notice: string, week: number) => {
      const res = await rpc('claim_notice_email', { p_user_id: user.id, p_notice: notice, p_semana_iso: farWeek(week).semanaIso }, { serviceRole: true });
      expect(res.status).toBe(200);
      return res.body as number | null;
    };

    test('lets one notice email through a week, whichever notice it is', async () => {
      const user = await ctx.createUser();

      expect(typeof await claim(user, 'inactive_5d', 40)).toBe('number');
      expect(await claim(user, 'weekly_plan', 41)).toBeNull();
      expect(await claim(user, 'inactive_5d', 42)).toBeNull();
    });

    test('a notice that does not exist is refused by the table', async () => {
      const user = await ctx.createUser();
      const res = await rpc('claim_notice_email', { p_user_id: user.id, p_notice: 'made_up', p_semana_iso: farWeek(43).semanaIso }, { serviceRole: true });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('reach of the client roles', () => {
    test('a signed-in person and a caller with no session cannot list the recipients', async () => {
      const user = await ctx.createUser();

      const signedIn = await rpc('get_inactive_user_email_recipients', {}, { token: user.token });
      expect([401, 403]).toContain(signedIn.status);

      const anon = await rpc('get_inactive_user_email_recipients', {});
      expect([401, 403]).toContain(anon.status);
    });
  });
});
