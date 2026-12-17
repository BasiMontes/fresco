import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import {
  DAILY_VISIT_COOKIE,
  dailyVisitCookieOptions,
  dailyVisitValue,
  RECORD_VISIT_TIMEOUT_MS,
  recordDailyVisit,
  subjectOf,
} from '@/lib/api/user-profile/daily-visit';
import { createClient } from '@/lib/supabase/server';

/**
 * POST /api/visit — records that the signed-in person is here today (FRESCO-1436). The proxy records the first
 * page load of each notice day, but Next 16 removes the App Router headers before the proxy runs, so it cannot
 * tell a navigation inside an open tab from a prefetch. A person who comes back to a tab or an installed app
 * left open, and only moves around it, would never be recorded and would get the inactivity email or the Monday
 * email without deserving it. The page reports itself instead (`VisitBeacon`).
 *
 * It goes through the same `recordDailyVisit` as the proxy: the same `record_visit()` function (SECURITY
 * INVOKER, it writes the row of the verified `auth.uid()`, never one named by the caller) and the same day
 * cookie, so whichever of the two comes first records the day and the other finds the cookie and skips the
 * database. The body is ignored: nothing the caller sends decides whose visit is written.
 *
 * Answers 204 both when it recorded and when the cookie said it was already recorded, 401 without a session,
 * and 500 when the write failed (no cookie is set, so the next report tries again).
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  // Like the proxy: the unverified token only keys the cookie, the database verifies it in `record_visit()`.
  const { data: { session } } = await supabase.auth.getSession();
  const userId = subjectOf(session?.access_token);

  if (!userId) {
    return NextResponse.json({ error: 'No hay una sesión autenticada.' }, { status: 401 });
  }

  const cookieValue = request.cookies.get(DAILY_VISIT_COOKIE)?.value;
  if (cookieValue === dailyVisitValue(userId, new Date())) {
    return new NextResponse(null, { status: 204 });
  }

  const visit = await recordDailyVisit({
    record: () => supabase.rpc('record_visit').abortSignal(AbortSignal.timeout(RECORD_VISIT_TIMEOUT_MS)),
    userId,
    cookieValue,
    source: '/api/visit',
  });
  if (!visit) {
    return NextResponse.json({ error: 'No se pudo registrar tu visita.' }, { status: 500 });
  }

  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(visit.name, visit.value, dailyVisitCookieOptions(visit, request.nextUrl.protocol === 'https:'));
  return response;
}
