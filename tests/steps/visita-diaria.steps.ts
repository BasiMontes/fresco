import type { TestUser } from '../test-user-factory';
import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { noticeDayStart } from '../../lib/api/user-profile/daily-visit';
import { test } from '../fixtures';
import { loginToApp, serviceRoleHeaders } from '../test-helpers';

/**
 * Step definitions for `.context/qa/regression.feature` — @visita-diaria (FRESCO-1439): the daily visit that
 * the Monday (FRESCO-1393) and fifth-day (FRESCO-1394) emails read from `user_profiles.ultima_visita_at`.
 *
 * Why an e2e: the proxy recognised a page visit partly by the `rsc` header, but Next 16.5 removes the App
 * Router headers before `proxy.ts` runs, so that branch never executed and the unit tests, which faked the
 * header, passed (FRESCO-1436). Only the real Next runtime can say whether the column gets written.
 *
 * The Chrome that Playwright drives sends `sec-fetch-dest: empty` even on a full page load, where a normal
 * Chrome sends `document`. The proxy therefore never counts these loads and only `VisitBeacon` (which posts
 * to `/api/visit`) can write the date: without the beacon the column stays null and the last step fails.
 *
 * The date is read with `serviceRoleHeaders`, the same path the rest of the suite uses to seed and read
 * protected data. Throwaway free-plan factory user (FRESCO-308).
 */

const { Given, When, Then } = createBdd(test);

interface Ctx { testUser: TestUser | null, dayAtStart: number }
const ctx: Ctx = { testUser: null, dayAtStart: 0 };

/** The `ultima_visita_at` of the user, or null when no visit is recorded yet. */
async function readLastVisit(userId: string): Promise<string | null> {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/user_profiles?id=eq.${userId}&select=ultima_visita_at`,
    { headers: serviceRoleHeaders() },
  );
  const rows = await response.json() as Array<{ ultima_visita_at: string | null }>;
  expect(rows).toHaveLength(1);
  return rows[0].ultima_visita_at;
}

Given(/^que Laura inicia sesión y aún no tiene ninguna visita registrada$/, async ({ page, testUserFactory }) => {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  // Taken before the sign-in: a notice day can change (18:00 UTC) while the scenario runs.
  ctx.dayAtStart = noticeDayStart(new Date()).getTime();
  expect(await readLastVisit(testUser.id)).toBeNull();
  await loginToApp(page, testUser);
});

When(/^pasa a otra página desde la navegación sin recargar$/, async ({ page }) => {
  // A property of the live `window`: a full page load would throw it away, so finding it again after the
  // click proves the move was a client-side navigation and not a reload.
  await page.evaluate(() => { (window as unknown as { __clientNavigation: boolean }).__clientNavigation = true; });
  await page.locator('a[href="/calendar"]:visible').first().click();
  await page.waitForURL(url => url.pathname === '/calendar');
  const stillThere = await page.evaluate(() => (window as unknown as { __clientNavigation?: boolean }).__clientNavigation);
  expect(stillThere).toBe(true);
});

Then(/^su visita del día queda registrada$/, async () => {
  const userId = ctx.testUser!.id;
  // The beacon posts in the background, so the write can land a moment after the page settled.
  await expect.poll(async () => readLastVisit(userId), { timeout: 15_000 }).not.toBeNull();
  const recorded = await readLastVisit(userId);
  // The column holds the start of the notice day (18:00 UTC), not the time of the visit.
  expect([ctx.dayAtStart, noticeDayStart(new Date()).getTime()]).toContain(new Date(recorded!).getTime());
});
