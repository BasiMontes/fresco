import { describe, expect, test } from 'bun:test';
import { currentMonth, isPastMonth, isSummaryMonth, mondaysOfMonth, monthName } from './month';

// FRESCO-1399 — the calendar of the monthly summary: a week belongs to the month its Monday is in.

describe('isSummaryMonth', () => {
  test.each(['2026-01', '2026-11', '2026-12', '2027-03'])('%s can have a summary', (mes) => {
    expect(isSummaryMonth(mes)).toBe(true);
  });

  test.each(['', 'noviembre', '2026-13', '2026-00', '2026-1', '26-11', '2026-11-01', '2025-12', '0000-01'])('"%s" cannot', (mes) => {
    expect(isSummaryMonth(mes)).toBe(false);
  });
});

describe('isPastMonth', () => {
  test('a month that is over is past', () => {
    expect(isPastMonth('2026-11', '2026-12-01')).toBe(true);
    expect(isPastMonth('2026-12', '2027-01-01')).toBe(true);
  });

  test('the month that is running, and the ones after it, are not', () => {
    expect(isPastMonth('2026-12', '2026-12-31')).toBe(false);
    expect(isPastMonth('2027-01', '2026-12-31')).toBe(false);
  });

  test('the current month is the first ten characters of today, cut at the month', () => {
    expect(currentMonth('2026-12-08')).toBe('2026-12');
  });
});

describe('monthName', () => {
  test('is the Spanish name in lower case', () => {
    expect(monthName('2026-01')).toBe('enero');
    expect(monthName('2026-11')).toBe('noviembre');
    expect(monthName('2026-12')).toBe('diciembre');
  });
});

describe('mondaysOfMonth', () => {
  test('November 2026 has Mondays on the 2nd, 9th, 16th, 23rd and 30th', () => {
    expect(mondaysOfMonth('2026-11')).toEqual(['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30']);
  });

  test('December 2026 has four, the last on the 28th: the week of 28 Dec belongs to December although it ends in January', () => {
    expect(mondaysOfMonth('2026-12')).toEqual(['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
  });

  test('a month that starts on a Monday counts that first day', () => {
    expect(mondaysOfMonth('2026-06')[0]).toBe('2026-06-01');
  });
});
