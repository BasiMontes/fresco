/**
 * FRESCO-1393 — "has opened Fresco since the Sunday push", the condition that stops the Monday email.
 *
 * The proxy calls `record_visit()` (SECURITY INVOKER: it writes the row of `auth.uid()`) at most once per
 * device and notice day, and remembers it in a cookie so the other requests of that day skip the database.
 * A notice day runs from 18:00 UTC to 18:00 UTC, so the Sunday push opens one; the database stores the day
 * with its own `notice_day_start`, and this copy of the rule only decides when the cookie expires. It has to
 * expire when the next notice day starts, not at midnight: otherwise a Sunday afternoon visit would hide the
 * evening one and the person would still get the email.
 *
 * The value names the account too, so another account that signs in on the same device that day is recorded.
 */
export const DAILY_VISIT_COOKIE = 'fresco_visit';

const DAY_MS = 24 * 60 * 60 * 1000;
const NOTICE_DAY_START_HOUR_UTC = 18;

interface DailyVisitCookie {
  name: string
  value: string
  expires: Date
}

/** Start of the notice day that contains `at`: 18:00 UTC of that day, or of the day before when `at` is earlier. */
export function noticeDayStart(at: Date): Date {
  const sixPm = Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate(), NOTICE_DAY_START_HOUR_UTC);
  return new Date(at.getTime() >= sixPm ? sixPm : sixPm - DAY_MS);
}

/**
 * Records today's visit of `userId` unless `cookieValue` says it is already recorded. Returns the cookie to
 * set, or null when there is nothing to set: no session, already recorded, or the write failed (the next
 * request tries again). Never throws: a failed write must not break the page.
 */
export async function recordDailyVisit({ record, userId, cookieValue, now = new Date() }: {
  record: () => PromiseLike<{ error: { message: string } | null }>
  userId: string | undefined
  cookieValue: string | undefined
  now?: Date
}): Promise<DailyVisitCookie | null> {
  if (!userId) {
    return null;
  }
  const dayStart = noticeDayStart(now);
  const value = `${userId}.${dayStart.getTime()}`;
  if (cookieValue === value) {
    return null;
  }

  try {
    const { error } = await record();
    if (error) {
      console.warn('[proxy] record_visit failed', error.message);
      return null;
    }
  }
  catch (error) {
    console.warn('[proxy] record_visit failed', error instanceof Error ? error.message : String(error));
    return null;
  }

  return { name: DAILY_VISIT_COOKIE, value, expires: new Date(dayStart.getTime() + DAY_MS) };
}
