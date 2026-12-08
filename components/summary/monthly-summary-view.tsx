import type { ReactNode } from 'react';
import type { CellMark, MonthlySummaryView } from '@/lib/monthly-summary/build';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Tag } from '@/components/ui/tag';
import { plural } from '@/lib/monthly-summary/plural';
import { cn } from '@/lib/utils';
import { SpendBars } from './spend-bars';
import { Mark, WeekGrid } from './week-grid';

/**
 * FRESCO-1399 — the monthly summary screen: «Tu noviembre en Fresco». One column, the month week by week, then a ledger
 * with one row per block that has enough data. Every block below its threshold is simply absent (see
 * `lib/monthly-summary/build.ts`), and no sentence anywhere says «0». Mockup ratified 2026-12-08
 * (`.context/designs/fresco/monthly-summary/`); tokens and components are the live ones, not the mockup's.
 */

/** Staggered entrance: `[data-list-enter]` is the shared 250 ms rise, off under reduced motion. */
const enter = (index: number) => ({ 'data-list-enter': '', 'style': { '--enter-index': index } as React.CSSProperties });

function LedgerRow({ label, index, testId, children }: { label: string, index: number, testId: string, children: ReactNode }) {
  return (
    <div
      {...enter(index)}
      className="grid gap-3 border-b border-border py-6 md:grid-cols-[180px_1fr] md:gap-6"
      data-testid={testId}
    >
      <h6 className="text-h6 uppercase text-tertiary">{label}</h6>
      <div>{children}</div>
    </div>
  );
}

function Legend({ view }: { view: MonthlySummaryView }) {
  const items: { kind: CellMark, text: string }[] = [
    ...(view.cooked ? [{ kind: 'cooked' as const, text: 'Cocinado' }] : []),
    { kind: 'planned', text: view.cooked || view.discarded ? 'Planificado sin marcar' : 'Plato planificado' },
    ...(view.discarded ? [{ kind: 'discarded' as const, text: 'Descartado' }] : []),
    { kind: 'none', text: 'Sin plato' },
  ];

  return (
    <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-4" aria-label="Leyenda de la cuadrícula">
      {items.map(item => (
        <li key={item.kind} className="inline-flex items-center gap-2 text-body-sm text-tertiary">
          <Mark kind={item.kind} />
          {item.text}
        </li>
      ))}
    </ul>
  );
}

export function MonthlySummary({ view }: { view: MonthlySummaryView }) {
  /** One row per block that has enough data, in order; the position sets the stagger of its entrance. */
  const rows: ReactNode[] = [];

  if (view.cooked) {
    const { total } = view.cooked;
    rows.push((
      <LedgerRow key="cooked" label="Cocinado" index={rows.length + 2} testId="monthly_summary_cooked">
        <h3 className="text-h3 tabular-nums">{`Marcaste ${plural(total, ['plato', 'platos'])} como ${total === 1 ? 'cocinado' : 'cocinados'}.`}</h3>
        <p className="mt-2 text-body-sm text-tertiary">
          {view.hasWeekInProgress
            ? 'Incluye la semana en curso, que aún no ha terminado.'
            : `De los ${view.plannedDishes} que tenías en el menú.`}
        </p>
      </LedgerRow>
    ));
  }

  if (view.discarded) {
    const { total } = view.discarded;
    rows.push((
      <LedgerRow key="discarded" label="Descartado" index={rows.length + 2} testId="monthly_summary_discarded">
        <h3 className="text-h3 tabular-nums">{`Descartaste ${plural(total, ['plato', 'platos'])}.`}</h3>
        <p className="mt-2 text-body-sm text-tertiary">Platos del menú que quitaste antes de cocinarlos.</p>
      </LedgerRow>
    ));
  }

  if (view.favorites) {
    const { total, names, more } = view.favorites;
    rows.push((
      <LedgerRow key="favorites" label="Favoritas" index={rows.length + 2} testId="monthly_summary_favorites">
        <h3 className="text-h3 tabular-nums">{`Guardaste ${plural(total, ['receta', 'recetas'])} en favoritas.`}</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {names.map(name => (
            <li key={name}><Tag variant="neutral">{name}</Tag></li>
          ))}
          {more > 0 && <li><Tag variant="neutral">{`+${more} más`}</Tag></li>}
        </ul>
      </LedgerRow>
    ));
  }

  if (view.spend) {
    const { spend } = view;
    rows.push((
      <LedgerRow key="spend" label="Compra estimada" index={rows.length + 2} testId="monthly_summary_spend">
        <h3 className="text-h3 tabular-nums">{`La compra de ${view.monthName} costó unos ${spend.total} €.`}</h3>
        <p className="mt-2 text-body-sm text-tertiary">
          {`Entre ${spend.min} € y ${spend.max} € por semana, según los precios de referencia.`}
        </p>
        <SpendBars spend={spend} />
      </LedgerRow>
    ));
  }

  if (view.budget) {
    const { within, of } = view.budget;
    rows.push((
      <LedgerRow key="budget" label="Presupuesto" index={rows.length + 2} testId="monthly_summary_budget">
        <h3 className="text-h3 tabular-nums">
          {within > 0
            ? `Te quedaste dentro de tu presupuesto en ${within} de ${of} semanas.`
            : `Superaste tu presupuesto semanal en las ${of} semanas.`}
        </h3>
      </LedgerRow>
    ));
  }

  return (
    <article className="mx-auto max-w-[45rem]" data-testid="monthly_summary">
      <header {...enter(0)}>
        <h6 className="mb-3 text-h6 uppercase text-tertiary">{`Resumen de ${view.monthName}`}</h6>
        <h1 className="text-h1">{`Tu ${view.monthName} en Fresco`}</h1>
        <p className="mt-4 max-w-[46ch] text-body-md">
          {view.cooked ? 'Esto es lo que planificaste y cocinaste este mes.' : 'Esto es lo que planificaste este mes.'}
        </p>
      </header>

      <section {...enter(1)} className="mt-12" aria-labelledby="monthly-summary-weeks">
        <h2 id="monthly-summary-weeks" className="mb-2 text-h2">{`Planificaste ${plural(view.weeksPlanned, ['semana', 'semanas'])}.`}</h2>
        <p className="text-body-sm tabular-nums text-tertiary">{`${plural(view.plannedDishes, ['plato', 'platos'])} en tu menú, semana a semana.`}</p>
        <ul className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(118px,1fr))] gap-x-4 gap-y-6">
          {view.weeks.map(week => (
            <WeekGrid key={week.mondayIso} week={week} showCooked={view.cooked !== null} />
          ))}
        </ul>
        <Legend view={view} />
      </section>

      {rows.length > 0 && (
        <div className="mt-12 border-t border-border">
          {rows}
        </div>
      )}

      <footer {...enter(rows.length + 3)} className="mt-8 grid justify-items-start gap-4">
        <div className="flex flex-wrap gap-3">
          <Link href="/calendar" className={cn(buttonVariants())} data-testid="monthly_summary_menu_link">
            Ver el menú de esta semana
          </Link>
          <Link href="/notifications" className={cn(buttonVariants({ variant: 'ghost' }))} data-testid="monthly_summary_back_link">
            Volver a avisos
          </Link>
        </div>
        {view.spend && (
          <p className="text-body-sm text-tertiary">El gasto es una estimación con precios de referencia, no lo que pagaste en la tienda.</p>
        )}
      </footer>
    </article>
  );
}
