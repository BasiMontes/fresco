import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MonthlySummary } from '@/components/summary/monthly-summary-view';
import { SummaryOpenedMarker } from '@/components/summary/summary-opened-marker';
import { getMonthlySummary } from '@/lib/api/monthly-summary';
import { hoyEnMadrid } from '@/lib/date/madrid-date';
import { buildMonthlySummary } from '@/lib/monthly-summary/build';
import { isPastMonth, isSummaryMonth } from '@/lib/monthly-summary/month';
import { createClient } from '@/lib/supabase/server';

// FRESCO-966: per-route tab title (WCAG 2.4.2); the root layout title is the fallback.
export const metadata: Metadata = { title: 'Resumen mensual · Fresco' };

/**
 * `/resumen?mes=YYYY-MM` — the monthly summary (FRESCO-1399): what the person planned, cooked, discarded, saved and
 * spent in a month that is already over. Reached from the notice that the Centro de Avisos shows from day 1 of the
 * next month.
 *
 * A malformed month, a month that has not finished (the current one and the future) and a month in which the person
 * planned no dish have no summary: `notFound()`, never a half-empty page. A database failure is NOT «no summary»: it
 * throws to the error boundary so the person can retry.
 *
 * The page only READS. Remembering that it was opened (which turns the notice off) is done by `SummaryOpenedMarker`
 * from the browser, because a GET must not write and a prefetched link renders this page without anyone opening it.
 */
export default async function ResumenPage({ searchParams }: { searchParams: Promise<{ mes?: string | string[] }> }) {
  const { mes } = await searchParams;
  const hoy = hoyEnMadrid();

  if (typeof mes !== 'string' || !isSummaryMonth(mes) || !isPastMonth(mes, hoy)) {
    notFound();
  }

  const raw = await getMonthlySummary(await createClient(), mes);

  // A menu row with no dish in it (all excluded, or never filled) is not a planned week: with none, there is nothing to sum up.
  if (!raw.semanas.some(week => week.planificados > 0)) {
    notFound();
  }

  return (
    <>
      <SummaryOpenedMarker mes={mes} />
      <MonthlySummary view={buildMonthlySummary(raw, hoy)} />
    </>
  );
}
