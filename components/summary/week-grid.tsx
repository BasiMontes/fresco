import type { CellMark, WeekView } from '@/lib/monthly-summary/build';
import { plural } from '@/lib/monthly-summary/plural';
import { cn } from '@/lib/utils';

/**
 * FRESCO-1399 — one week of the monthly summary as a 7 x 3 grid (7 days by 3 meals, filled day by day). The SHAPE of
 * each mark carries the meaning and colour never does alone: a filled dot is cooked, a ring is planned and not marked,
 * a short bar is discarded, a faint dot is no dish. Built from the tokens of the mockup ratified on 2026-12-08.
 */

const MARK_SHAPE: Record<CellMark, string> = {
  cooked: 'absolute inset-px rounded-full bg-primary',
  planned: 'absolute inset-px rounded-full border-[1.5px] border-primary',
  discarded: 'absolute inset-x-px top-[5px] h-0.5 rounded-sm bg-tertiary',
  none: 'absolute inset-1 rounded-full bg-border',
};

/** A single mark, also used by the legend. */
export function Mark({ kind }: { kind: CellMark }) {
  return (
    <span className="relative block size-3 shrink-0" aria-hidden="true">
      <span className={MARK_SHAPE[kind]} />
    </span>
  );
}

/** What a screen reader hears for the grid: only what is true and above zero, never «0 cocinados». */
function describeWeek(week: WeekView): string {
  if (!week.hasMenu) {
    return `Semana del ${week.label}: sin menú`;
  }

  const counts = (kind: CellMark) => week.cells.filter(cell => cell === kind).length;
  const parts = [
    counts('cooked') > 0 ? plural(counts('cooked'), ['cocinado', 'cocinados']) : null,
    counts('discarded') > 0 ? plural(counts('discarded'), ['descartado', 'descartados']) : null,
    counts('planned') > 0 ? `${counts('planned')} ${counts('cooked') + counts('discarded') > 0 ? 'sin marcar' : (counts('planned') === 1 ? 'plato planificado' : 'platos planificados')}` : null,
  ].filter(part => part !== null);

  return `Semana del ${week.label}: ${parts.length > 0 ? parts.join(', ') : 'sin platos'}${week.inProgress ? ' (en curso)' : ''}`;
}

/** The caption under the grid: the range, then what happened that week. */
function captionOf(week: WeekView, showCooked: boolean): string {
  if (!week.hasMenu) {
    return 'Sin menú';
  }
  if (showCooked && week.cooked > 0) {
    return plural(week.cooked, ['cocinado', 'cocinados']);
  }
  return week.planned > 0 ? plural(week.planned, ['plato', 'platos']) : 'Sin platos';
}

export function WeekGrid({ week, showCooked }: { week: WeekView, showCooked: boolean }) {
  return (
    <li className={cn('grid content-start gap-3', !week.hasMenu && 'opacity-70')} data-testid="monthly_summary_week">
      <div
        role="img"
        aria-label={describeWeek(week)}
        className="grid grid-flow-col grid-cols-[repeat(7,12px)] grid-rows-[repeat(3,12px)] gap-[5px]"
      >
        {week.cells.map((cell, index) => (
          // The 21 slots are positional and never reorder: the index is the identity of a slot.
          <Mark key={index} kind={cell} />
        ))}
      </div>
      <p className="text-body-sm text-tertiary">
        <b className="font-semibold text-text">{week.label}</b>
        <br />
        {captionOf(week, showCooked)}
        {week.hasMenu && week.inProgress ? ' · En curso' : ''}
      </p>
    </li>
  );
}
