import type { SpendView } from '@/lib/monthly-summary/build';
import { cn } from '@/lib/utils';

/**
 * FRESCO-1399 — estimated grocery spend of each planned week against the weekly budget. One bar per week on a scale
 * fixed for the whole summary, so the weeks compare honestly; a dashed line marks the budget. A bar that goes over the
 * budget is HOLLOW and its figure is written next to it: shape and number say it, colour never does alone.
 */

const LABEL_COLUMN = '72px';
const FIGURE_COLUMN = '64px';

export function SpendBars({ spend }: { spend: SpendView }) {
  const { budget, scaleMax } = spend;
  const description = spend.weeks.map(week => `${week.label}, ${Math.round(week.euros)} euros`).join('; ');
  const budgetPercent = budget === null ? null : (budget / scaleMax) * 100;

  return (
    <>
      <div
        role="img"
        aria-label={`Gasto estimado por semana${budget === null ? '' : ` frente al presupuesto de ${budget} euros`}: ${description}`}
        className="relative mt-4 grid gap-3"
        data-testid="monthly_summary_spend_bars"
      >
        {spend.weeks.map((week) => {
          const over = budget !== null && week.euros > budget;
          return (
            <div
              key={week.label}
              className="grid items-center gap-3 text-body-sm text-tertiary"
              style={{ gridTemplateColumns: `${LABEL_COLUMN} 1fr ${FIGURE_COLUMN}` }}
            >
              <span>{week.label}</span>
              <div className="relative h-3">
                <div
                  className={cn('absolute inset-y-0 left-0 rounded-full', over ? 'border-2 border-primary' : 'bg-primary')}
                  style={{ width: `${(week.euros / scaleMax) * 100}%` }}
                  data-over-budget={over ? 'true' : undefined}
                />
              </div>
              <b className="text-right font-semibold tabular-nums text-text">
                {Math.round(week.euros)}
                {' '}
                €
              </b>
            </div>
          );
        })}
        {budgetPercent !== null && (
          <div
            className="absolute -inset-y-1 w-0 border-l-[1.5px] border-dashed border-tertiary"
            style={{ left: `calc(${LABEL_COLUMN} + 0.75rem + (100% - ${LABEL_COLUMN} - ${FIGURE_COLUMN} - 1.5rem) * ${budgetPercent / 100})` }}
            aria-hidden="true"
          />
        )}
      </div>
      {budget !== null && (
        <p className="mt-2 flex items-center gap-2 text-body-sm text-tertiary">
          <i className="inline-block h-3.5 w-0 border-l-[1.5px] border-dashed border-tertiary" aria-hidden="true" />
          {`Tu presupuesto semanal: ${budget} €. Una barra hueca supera el presupuesto.`}
        </p>
      )}
    </>
  );
}
