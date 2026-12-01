/**
 * Which weeks had their budget warning closed on this device (FRESCO-1340).
 *
 * Same pattern as `lib/calendar/learning-bridge-preference.ts`: a plain cookie, read server-side so the note or
 * the info icon is right on the first byte. The value is a list of ISO weeks separated by dots, newest last.
 */
export const BUDGET_WARNING_DISMISSED_COOKIE = 'budget_warning_dismissed';

/** Five weeks: a closed warning only matters while its week is still being looked at. */
const MAX_AGE_SECONDS = 60 * 60 * 24 * 35;
const MAX_WEEKS = 8;
const ISO_WEEK = /^\d{4}-W\d{2}$/;

/** The closed weeks in a raw cookie value; anything that is not an ISO week is ignored. */
export function parseDismissedWeeks(value: string | undefined | null): string[] {
  return (value ?? '').split('.').filter(week => ISO_WEEK.test(week));
}

/** The cookie value after closing `week`, keeping the latest `MAX_WEEKS`. */
export function addDismissedWeek(value: string | undefined | null, week: string): string {
  return [...parseDismissedWeeks(value).filter(w => w !== week), week].slice(-MAX_WEEKS).join('.');
}

/** Client-side write; the server picks it up on the next request. */
export function writeBudgetWarningDismissed(week: string): void {
  if (typeof document === 'undefined') { return; }

  const current = document.cookie
    .split('; ')
    .find(entry => entry.startsWith(`${BUDGET_WARNING_DISMISSED_COOKIE}=`))
    ?.split('=')[1];

  document.cookie = `${BUDGET_WARNING_DISMISSED_COOKIE}=${addDismissedWeek(current, week)}; path=/; max-age=${MAX_AGE_SECONDS}; samesite=lax`;
}

interface BudgetWarningPropsArgs {
  /** The cookie as the server's cookie store returns it. */
  cookie: { value: string } | undefined
  aviso: string | null
  semanaIso: string
}

/** What both screens hand to the note and the info icon. */
export function budgetWarningProps({ cookie, aviso, semanaIso }: BudgetWarningPropsArgs) {
  return { aviso, semanaIso, dismissedOnLoad: parseDismissedWeeks(cookie?.value).includes(semanaIso) };
}
