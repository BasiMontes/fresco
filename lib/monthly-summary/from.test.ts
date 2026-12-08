import { describe, expect, test } from 'bun:test';
import { DEFAULT_MONTHLY_SUMMARY_FROM, monthlySummaryFrom } from './from';

// FRESCO-1399 — the floor of the notice. The owner's rule is no retroactive summary: the first one is December's, so
// anything that is not a clear `YYYY-MM` must read as that rule, never as an open door to older months.

describe('monthlySummaryFrom', () => {
  test('the default is December 2026, the first summary the owner wants announced', () => {
    expect(DEFAULT_MONTHLY_SUMMARY_FROM).toBe('2026-12');
    expect(monthlySummaryFrom(undefined)).toBe('2026-12');
  });

  test('uses MONTHLY_SUMMARY_FROM when it is a month, also one before the app existed (the e2e floor)', () => {
    expect(monthlySummaryFrom('2027-03')).toBe('2027-03');
    expect(monthlySummaryFrom('2000-01')).toBe('2000-01');
    expect(monthlySummaryFrom(' 2027-03 ')).toBe('2027-03');
  });

  test.each(['', '   ', 'noviembre', '2026-13', '2026-00', '2026-1', '2026-11-01', '202611'])('%p falls back to the default instead of opening older months', (value) => {
    expect(monthlySummaryFrom(value)).toBe('2026-12');
  });
});
