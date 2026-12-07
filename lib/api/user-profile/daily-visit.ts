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

/** A slow database must not hold every page of the day: past this the call is dropped and the next page retries. */
export const RECORD_VISIT_TIMEOUT_MS = 1000;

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
 * True for a page the person opened: a document navigation, or an App Router navigation inside an open tab.
 * Everything else carries the session cookie too and is not a visit: the notification icon and the service
 * worker update check that the browser fetches on its own when the Sunday push arrives, assets, API calls,
 * and link prefetches. Counting those would mark everyone who got the push as back, and nobody would get
 * the Monday email.
 */
export function isPageVisit(headers: Headers): boolean {
  if (headers.has('service-worker')) {
    return false;
  }
  if (headers.get('rsc') === '1') {
    return !headers.has('next-router-prefetch') && !headers.has('next-router-segment-prefetch');
  }
  const destination = headers.get('sec-fetch-dest');
  if (destination) {
    return destination === 'document';
  }
  // A browser without Fetch Metadata: only a navigation asks for HTML.
  return (headers.get('accept') ?? '').includes('text/html');
}

/**
 * The `sub` claim of an access token, read WITHOUT verifying it: it only keys the cookie, the database
 * verifies the token. Reading it here instead of `session.user` keeps auth-js from warning on every request.
 */
export function subjectOf(accessToken: string | undefined): string | undefined {
  const payload = accessToken?.split('.')[1];
  if (!payload) {
    return undefined;
  }
  try {
    const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { sub?: unknown };
    return typeof claims.sub === 'string' ? claims.sub : undefined;
  }
  catch {
    return undefined;
  }
}

/**
 * Records today's visit of `userId` unless `cookieValue` says it is already recorded. Returns the cookie to
 * set, or null when there is nothing to set: no session, already recorded, or the write failed (the next
 * page tries again). Never throws: a failed write must not break the page.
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
