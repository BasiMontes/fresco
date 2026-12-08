import { isMonthFormat } from './month';

/**
 * FRESCO-1399 — the first month whose summary may be announced. The owner decided there is no retroactive summary:
 * the first one is December's, announced from 2027-01-01, so months before this floor never light the notice.
 */
export const DEFAULT_MONTHLY_SUMMARY_FROM = '2026-12';

/**
 * The floor the notice is asked with: `MONTHLY_SUMMARY_FROM` (a `YYYY-MM`) when it is set to one, the default
 * otherwise. A value that is empty or malformed falls back to the default instead of failing, because the safe
 * reading of a typo is the owner's rule, not an announcement of a month nobody asked for. `.env.ci` lowers it so the
 * e2e suite can seed last month's menu on any date; no deployed environment sets it.
 */
export function monthlySummaryFrom(value: string | undefined = process.env.MONTHLY_SUMMARY_FROM): string {
  const trimmed = value?.trim();
  return trimmed && isMonthFormat(trimmed) ? trimmed : DEFAULT_MONTHLY_SUMMARY_FROM;
}
