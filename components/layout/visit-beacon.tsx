'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { noticeDayStart } from '@/lib/api/user-profile/daily-visit';

/**
 * FRESCO-1436 — tells the server the person is here, once per notice day, for the cases the proxy cannot see:
 * moving around an open tab, and coming back to a tab or an installed app that was left open. Mounted once, in
 * `app/(app)/layout.tsx`, which stays mounted across in-app navigations.
 *
 * It reports when the page mounts, whenever the tab becomes visible and whenever the route changes (a tab that
 * stays visible across the start of a notice day only shows it by navigating), never while it is hidden (a
 * background tab is not a visit), and only once for each notice day it has already reported. A failed report is
 * forgotten so the next moment tries again, except a 401: an expired session is not fixed by asking again. The server skips the database when the day cookie is already set, so
 * a report after the proxy recorded the page load costs one cheap request.
 */
export function VisitBeacon() {
  // A ref, not a variable of the effect: React Strict Mode runs the effect twice on mount in development and
  // keeps refs between the two runs, so the page does not report twice.
  const reportedDay = useRef<number | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const report = () => {
      if (document.visibilityState !== 'visible') {
        return;
      }
      const day = noticeDayStart(new Date()).getTime();
      if (reportedDay.current === day) {
        return;
      }
      reportedDay.current = day;
      const forget = () => { reportedDay.current = null; };
      fetch('/api/visit', { method: 'POST', keepalive: true })
        .then((response) => { if (!response.ok && response.status !== 401) { forget(); } })
        .catch(forget);
    };

    report();
    document.addEventListener('visibilitychange', report);
    return () => document.removeEventListener('visibilitychange', report);
    // `pathname` is not read inside: a new one re-runs the effect, which reports if the notice day changed.
  }, [pathname]);

  return null;
}
