/**
 * FRESCO-1399 — the calendar of the monthly summary. A month is `YYYY-MM` on the Madrid calendar, and a week belongs to
 * the month its Monday is in (the same rule as `get_monthly_summary`), so this module only needs Mondays.
 */

const MONTH_PATTERN = /^\d{4}-(?:0[1-9]|1[0-2])$/;

/** First month a summary can exist for: the app did not exist before it, and year 0 is not a date for the database. */
const FIRST_MONTH = '2026-01';

const MONTH_NAMES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** `mes` has the shape `YYYY-MM` with a real month. Says nothing about whether a summary can exist for it. */
export function isMonthFormat(mes: string): boolean {
  return MONTH_PATTERN.test(mes);
}

/** `mes` is a well-formed `YYYY-MM` the summary can be asked for (not before the app existed). */
export function isSummaryMonth(mes: string): boolean {
  return isMonthFormat(mes) && mes >= FIRST_MONTH;
}

/** The month that is still running: its summary does not exist yet. `hoy` is the Madrid date, `YYYY-MM-DD`. */
export function currentMonth(hoy: string): string {
  return hoy.slice(0, 7);
}

/** Only a month that is over has a summary. */
export function isPastMonth(mes: string, hoy: string): boolean {
  return mes < currentMonth(hoy);
}

/** Spanish name of a `YYYY-MM` month in lower case: «noviembre». */
export function monthName(mes: string): string {
  return MONTH_NAMES[Number(mes.slice(5, 7)) - 1];
}

/** Every Monday (`YYYY-MM-DD`) that falls inside `mes`, oldest first: the weeks the summary can show. */
export function mondaysOfMonth(mes: string): string[] {
  const mondays: string[] = [];
  const cursor = new Date(`${mes}-01T00:00:00Z`);

  while (cursor.toISOString().slice(0, 7) === mes) {
    if (cursor.getUTCDay() === 1) {
      mondays.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return mondays;
}
