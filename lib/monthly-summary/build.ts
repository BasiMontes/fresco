/**
 * FRESCO-1399 — turns the raw numbers of `get_monthly_summary` into what the screen shows, and decides which blocks
 * have enough data to be shown at all. The database answers only with counts; "enough data" is a product rule and
 * lives here, in one place, so changing a threshold never needs a migration.
 *
 * Owner rule (2026-12-08): a block with too little data is left out entirely and is never shown as "0".
 */

import { formatWeekRangeLabel } from '@/lib/date/iso-week';
import { sumarDias } from '@/lib/date/madrid-date';
import { mondaysOfMonth, monthName } from './month';

export interface RawWeek {
  fechaInicio: string
  planificados: number
  cocinados: number
  descartados: number
  /** The cost stored when the person opened `/menu` that week; `null` when she never did. Never recalculated. */
  costeEstimado: number | null
}

export interface MonthlySummaryRaw {
  mes: string
  semanas: RawWeek[]
  favoritas: { total: number, nombres: string[] }
  presupuestoSemanaEuros: number | null
}

/** Minimum data a block needs before it is shown. */
export const THRESHOLDS = {
  /** Dishes marked as cooked in the month. */
  cooked: 3,
  /** Dishes marked as discarded in the month. */
  discarded: 3,
  /** Favorites added in the month. */
  favorites: 1,
  /** Planned weeks, all with a stored cost, before a spend figure means anything. */
  spendWeeks: 2,
} as const;

/** One slot of the 7 x 3 grid of a week. The shape carries the meaning, never the colour alone. */
export type CellMark = 'cooked' | 'planned' | 'discarded' | 'none';

export interface WeekView {
  mondayIso: string
  label: string
  /** The week has a menu row. A week without one is drawn with faint slots and captioned «Sin menú». */
  hasMenu: boolean
  /** The week was still running when the summary was opened: its marks are not final. */
  inProgress: boolean
  planned: number
  cooked: number
  discarded: number
  /** 21 marks, filled day by day: cooked, then discarded, then planned and unmarked, then no dish. */
  cells: CellMark[]
}

export interface SpendWeek {
  label: string
  euros: number
}

export interface SpendView {
  weeks: SpendWeek[]
  total: number
  min: number
  max: number
  /** Right end of the bars, fixed per summary so the weeks compare honestly. */
  scaleMax: number
  budget: number | null
}

export interface MonthlySummaryView {
  mes: string
  monthName: string
  weeksPlanned: number
  plannedDishes: number
  weeks: WeekView[]
  /** Each block is `null` below its threshold; the grid draws a mark only for the blocks that are shown. */
  cooked: { total: number } | null
  discarded: { total: number } | null
  favorites: { total: number, names: string[], more: number } | null
  spend: SpendView | null
  budget: { within: number, of: number } | null
  /** Some week of the month was still running: the screen says its marks are not final. */
  hasWeekInProgress: boolean
}

const SLOTS_PER_WEEK = 21;
const SPEND_SCALE_STEP = 10;
const SPEND_SCALE_MIN = 100;

function buildCells(week: { planned: number, cooked: number, discarded: number, showCooked: boolean, showDiscarded: boolean }): CellMark[] {
  const planned = Math.min(week.planned, SLOTS_PER_WEEK);
  let cooked = week.showCooked ? week.cooked : 0;
  let discarded = week.showDiscarded ? week.discarded : 0;
  const cells: CellMark[] = [];

  for (let slot = 0; slot < SLOTS_PER_WEEK; slot++) {
    if (slot >= planned) {
      cells.push('none');
    }
    else if (cooked > 0) {
      cooked -= 1;
      cells.push('cooked');
    }
    else if (discarded > 0) {
      discarded -= 1;
      cells.push('discarded');
    }
    else {
      cells.push('planned');
    }
  }

  return cells;
}

function buildSpend(planned: RawWeek[], budget: number | null): SpendView | null {
  if (planned.length < THRESHOLDS.spendWeeks) {
    return null;
  }

  const weeks: SpendWeek[] = [];
  for (const week of planned) {
    if (week.costeEstimado === null) {
      return null;
    }
    weeks.push({ label: formatWeekRangeLabel(week.fechaInicio), euros: week.costeEstimado });
  }

  const values = weeks.map(week => week.euros);
  const top = Math.max(...values, budget ?? 0);
  return {
    weeks,
    total: Math.round(values.reduce((sum, value) => sum + value, 0)),
    min: Math.round(Math.min(...values)),
    max: Math.round(Math.max(...values)),
    scaleMax: Math.max(SPEND_SCALE_MIN, Math.ceil(top / SPEND_SCALE_STEP) * SPEND_SCALE_STEP),
    budget,
  };
}

/** `hoy` is the Madrid date (`YYYY-MM-DD`): it only decides which weeks were still running. */
export function buildMonthlySummary(raw: MonthlySummaryRaw, hoy: string): MonthlySummaryView {
  const byMonday = new Map(raw.semanas.map(week => [week.fechaInicio, week]));
  const totalCooked = raw.semanas.reduce((sum, week) => sum + week.cocinados, 0);
  const totalDiscarded = raw.semanas.reduce((sum, week) => sum + week.descartados, 0);
  const showCooked = totalCooked >= THRESHOLDS.cooked;
  const showDiscarded = totalDiscarded >= THRESHOLDS.discarded;

  const weeks: WeekView[] = mondaysOfMonth(raw.mes).map((mondayIso) => {
    const week = byMonday.get(mondayIso);
    const planned = week?.planificados ?? 0;
    const cooked = week?.cocinados ?? 0;
    const discarded = week?.descartados ?? 0;
    return {
      mondayIso,
      label: formatWeekRangeLabel(mondayIso),
      hasMenu: week !== undefined,
      inProgress: sumarDias(mondayIso, 6) >= hoy,
      planned,
      cooked,
      discarded,
      cells: buildCells({ planned, cooked, discarded, showCooked, showDiscarded }),
    };
  });

  const plannedWeeks = raw.semanas.filter(week => week.planificados > 0);
  const spend = buildSpend(plannedWeeks, raw.presupuestoSemanaEuros);
  const budget = spend && spend.budget !== null
    ? { within: spend.weeks.filter(week => week.euros <= (spend.budget as number)).length, of: spend.weeks.length }
    : null;

  const namesShown = raw.favoritas.nombres.length;
  return {
    mes: raw.mes,
    monthName: monthName(raw.mes),
    weeksPlanned: plannedWeeks.length,
    plannedDishes: raw.semanas.reduce((sum, week) => sum + week.planificados, 0),
    weeks,
    cooked: showCooked ? { total: totalCooked } : null,
    discarded: showDiscarded ? { total: totalDiscarded } : null,
    favorites: raw.favoritas.total >= THRESHOLDS.favorites
      ? { total: raw.favoritas.total, names: raw.favoritas.nombres, more: Math.max(0, raw.favoritas.total - namesShown) }
      : null,
    spend,
    budget,
    hasWeekInProgress: weeks.some(week => week.hasMenu && week.inProgress),
  };
}
