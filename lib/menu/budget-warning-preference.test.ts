import { describe, expect, test } from 'bun:test';
import { addDismissedWeek, budgetWarningProps, parseDismissedWeeks } from './budget-warning-preference';

describe('budget warning preference (FRESCO-1340)', () => {
  test('reads only ISO weeks from the cookie value', () => {
    expect(parseDismissedWeeks('2026-W49.nope..2027-W01')).toEqual(['2026-W49', '2027-W01']);
    expect(parseDismissedWeeks(undefined)).toEqual([]);
  });

  test('adds a week once and keeps the latest eight', () => {
    expect(addDismissedWeek('2026-W49.2026-W50', '2026-W49')).toBe('2026-W50.2026-W49');

    const many = Array.from({ length: 9 }, (_, i) => `2026-W${10 + i}`).reduce((value, week) => addDismissedWeek(value, week), '');
    expect(parseDismissedWeeks(many)).toHaveLength(8);
    expect(many).not.toContain('2026-W10');
  });

  test('a closed week is closed only for that week', () => {
    const cookie = { value: '2026-W49' };

    expect(budgetWarningProps({ cookie, aviso: 'x', semanaIso: '2026-W49' }).dismissedOnLoad).toBe(true);
    expect(budgetWarningProps({ cookie, aviso: 'x', semanaIso: '2026-W50' }).dismissedOnLoad).toBe(false);
  });
});
