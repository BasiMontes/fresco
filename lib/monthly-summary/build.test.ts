import type { MonthlySummaryRaw, RawWeek } from './build';
import { describe, expect, test } from 'bun:test';
import { buildMonthlySummary, THRESHOLDS } from './build';

// FRESCO-1399 — which blocks of the monthly summary have enough data to be shown, and how the week grid is drawn.
// A block below its threshold is `null`, never a "0" sentence (owner decision 2026-12-08).

const AFTER_NOVEMBER = '2026-12-01';

const week = (fechaInicio: string, over: Partial<RawWeek> = {}): RawWeek => ({
  fechaInicio,
  planificados: 21,
  cocinados: 0,
  descartados: 0,
  costeEstimado: null,
  ...over,
});

const raw = (over: Partial<MonthlySummaryRaw> = {}): MonthlySummaryRaw => ({
  mes: '2026-11',
  semanas: [week('2026-11-09')],
  favoritas: { total: 0, nombres: [] },
  presupuestoSemanaEuros: null,
  ...over,
});

const FOUR_WEEKS = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23'];

describe('the weeks of the month', () => {
  test('lists every Monday of the month, drawing the ones without a menu as such', () => {
    const view = buildMonthlySummary(raw({ semanas: [week('2026-11-09'), week('2026-11-16')] }), AFTER_NOVEMBER);

    expect(view.weeks.map(w => [w.mondayIso, w.hasMenu])).toEqual([
      ['2026-11-02', false],
      ['2026-11-09', true],
      ['2026-11-16', true],
      ['2026-11-23', false],
      ['2026-11-30', false],
    ]);
    expect(view.weeksPlanned).toBe(2);
    expect(view.plannedDishes).toBe(42);
  });

  test('a menu row with no dish in it is not a planned week', () => {
    const view = buildMonthlySummary(raw({ semanas: [week('2026-11-09'), week('2026-11-16', { planificados: 0 })] }), AFTER_NOVEMBER);

    expect(view.weeksPlanned).toBe(1);
    expect(view.plannedDishes).toBe(21);
  });

  test('a week without a menu is 21 faint slots with nothing planned', () => {
    const [first] = buildMonthlySummary(raw(), AFTER_NOVEMBER).weeks;

    expect(first.planned).toBe(0);
    expect(first.cells).toEqual(Array.from({ length: 21 }).fill('none'));
  });

  test('a week still running on the day the summary opens is flagged, because its marks are not final', () => {
    const view = buildMonthlySummary(
      raw({ mes: '2026-12', semanas: [week('2026-12-21'), week('2026-12-28')] }),
      '2027-01-01',
    );

    expect(view.weeks.map(w => [w.mondayIso, w.inProgress])).toEqual([
      ['2026-12-07', false],
      ['2026-12-14', false],
      ['2026-12-21', false],
      ['2026-12-28', true],
    ]);
    expect(view.hasWeekInProgress).toBe(true);
  });

  test('a week in progress with no menu does not raise the flag', () => {
    const view = buildMonthlySummary(raw({ mes: '2026-12', semanas: [week('2026-12-14')] }), '2027-01-01');

    expect(view.hasWeekInProgress).toBe(false);
  });

  test('uses the Spanish name and the week range label of the calendar', () => {
    const view = buildMonthlySummary(raw(), AFTER_NOVEMBER);

    expect(view.monthName).toBe('noviembre');
    expect(view.weeks[1].label).toBe('9–15 nov');
  });
});

describe('the week grid', () => {
  test('fills day by day: cooked, then discarded, then planned and unmarked, then no dish', () => {
    const view = buildMonthlySummary(
      raw({ semanas: [week('2026-11-09', { planificados: 10, cocinados: 4, descartados: 3 })] }),
      AFTER_NOVEMBER,
    );
    // Only this week has marks, so both blocks are below threshold unless the totals reach it: 4 cooked, 3 discarded.
    const cells = view.weeks[1].cells;

    expect(cells.slice(0, 4)).toEqual(['cooked', 'cooked', 'cooked', 'cooked']);
    expect(cells.slice(4, 7)).toEqual(['discarded', 'discarded', 'discarded']);
    expect(cells.slice(7, 10)).toEqual(['planned', 'planned', 'planned']);
    expect(cells.slice(10)).toEqual(Array.from({ length: 11 }).fill('none'));
  });

  test('draws a mark only for a block that is shown: below its threshold those dishes are plain planned slots', () => {
    const view = buildMonthlySummary(
      raw({ semanas: [week('2026-11-09', { cocinados: 2, descartados: 1 })] }),
      AFTER_NOVEMBER,
    );

    expect(view.cooked).toBeNull();
    expect(view.discarded).toBeNull();
    expect(view.weeks[1].cells).toEqual(Array.from({ length: 21 }).fill('planned'));
  });

  test('never draws more than 21 slots even with a corrupt count', () => {
    const view = buildMonthlySummary(raw({ semanas: [week('2026-11-09', { planificados: 30 })] }), AFTER_NOVEMBER);

    expect(view.weeks[1].cells).toHaveLength(21);
  });
});

describe('cooked and discarded blocks', () => {
  test('appear from the threshold and not before, and count the whole month', () => {
    const below = buildMonthlySummary(raw({ semanas: [week('2026-11-09', { cocinados: THRESHOLDS.cooked - 1 })] }), AFTER_NOVEMBER);
    const at = buildMonthlySummary(raw({ semanas: [week('2026-11-09', { cocinados: 1 }), week('2026-11-16', { cocinados: 2 })] }), AFTER_NOVEMBER);

    expect(below.cooked).toBeNull();
    expect(at.cooked).toEqual({ total: 3 });
  });

  test('discarded follows its own threshold', () => {
    const below = buildMonthlySummary(raw({ semanas: [week('2026-11-09', { descartados: 2 })] }), AFTER_NOVEMBER);
    const at = buildMonthlySummary(raw({ semanas: [week('2026-11-09', { descartados: 3 })] }), AFTER_NOVEMBER);

    expect(below.discarded).toBeNull();
    expect(at.discarded).toEqual({ total: 3 });
  });
});

describe('favorites block', () => {
  test('is shown from one favorite', () => {
    const view = buildMonthlySummary(raw({ favoritas: { total: 1, nombres: ['Lentejas'] } }), AFTER_NOVEMBER);

    expect(view.favorites).toEqual({ total: 1, names: ['Lentejas'], more: 0 });
  });

  test('is left out with none', () => {
    expect(buildMonthlySummary(raw(), AFTER_NOVEMBER).favorites).toBeNull();
  });

  test('shows up to three names and counts the rest as «+N más»', () => {
    const view = buildMonthlySummary(
      raw({ favoritas: { total: 5, nombres: ['Lentejas', 'Tortilla', 'Merluza'] } }),
      AFTER_NOVEMBER,
    );

    expect(view.favorites).toEqual({ total: 5, names: ['Lentejas', 'Tortilla', 'Merluza'], more: 2 });
  });
});

describe('spend block', () => {
  const costed = (euros: number[]) => FOUR_WEEKS.slice(0, euros.length).map((monday, i) => week(monday, { costeEstimado: euros[i] }));

  test('needs at least two planned weeks', () => {
    expect(buildMonthlySummary(raw({ semanas: costed([79]) }), AFTER_NOVEMBER).spend).toBeNull();
  });

  test('needs a stored cost in EVERY planned week: one gap hides the block instead of under-reporting', () => {
    const semanas = [week('2026-11-02', { costeEstimado: 79 }), week('2026-11-09', { costeEstimado: null }), week('2026-11-16', { costeEstimado: 71 })];

    expect(buildMonthlySummary(raw({ semanas }), AFTER_NOVEMBER).spend).toBeNull();
  });

  test('a menu with no dishes is not a planned week, so its missing cost does not hide the block', () => {
    const semanas = [...costed([79, 82]), week('2026-11-23', { planificados: 0, costeEstimado: null })];

    expect(buildMonthlySummary(raw({ semanas }), AFTER_NOVEMBER).spend?.weeks).toHaveLength(2);
  });

  test('adds the stored costs, never recalculates, and gives the range per week', () => {
    const spend = buildMonthlySummary(raw({ semanas: costed([79, 82, 71, 80]) }), AFTER_NOVEMBER).spend;

    expect(spend).toMatchObject({ total: 312, min: 71, max: 82, budget: null });
    expect(spend?.weeks.map(w => [w.label, w.euros])).toEqual([['2–8 nov', 79], ['9–15 nov', 82], ['16–22 nov', 71], ['23–29 nov', 80]]);
  });

  test('the bars end at 100 € at least, and grow in steps of 10 when a week or the budget goes beyond', () => {
    expect(buildMonthlySummary(raw({ semanas: costed([79, 82]) }), AFTER_NOVEMBER).spend?.scaleMax).toBe(100);
    expect(buildMonthlySummary(raw({ semanas: costed([79, 123]) }), AFTER_NOVEMBER).spend?.scaleMax).toBe(130);
    expect(buildMonthlySummary(raw({ semanas: costed([60, 70]), presupuestoSemanaEuros: 140 }), AFTER_NOVEMBER).spend?.scaleMax).toBe(140);
  });
});

describe('budget block', () => {
  const costed = (euros: number[]) => euros.map((value, i) => week(FOUR_WEEKS[i], { costeEstimado: value }));

  test('counts the weeks within the budget, the limit included', () => {
    const view = buildMonthlySummary(raw({ semanas: costed([79, 82, 71, 80]), presupuestoSemanaEuros: 80 }), AFTER_NOVEMBER);

    expect(view.budget).toEqual({ within: 3, of: 4 });
  });

  test('is left out when the person has no budget', () => {
    expect(buildMonthlySummary(raw({ semanas: costed([79, 82]) }), AFTER_NOVEMBER).budget).toBeNull();
  });

  test('is left out when the spend block is, even with a budget', () => {
    expect(buildMonthlySummary(raw({ semanas: costed([79]), presupuestoSemanaEuros: 80 }), AFTER_NOVEMBER).budget).toBeNull();
  });
});

describe('a sparse month', () => {
  test('only the favorites survive and nothing says zero', () => {
    const view = buildMonthlySummary(
      raw({ semanas: [week('2026-11-09'), week('2026-11-16')], favoritas: { total: 2, nombres: ['Lentejas', 'Tortilla'] } }),
      AFTER_NOVEMBER,
    );

    expect([view.cooked, view.discarded, view.spend, view.budget]).toEqual([null, null, null, null]);
    expect(view.favorites?.total).toBe(2);
  });
});
