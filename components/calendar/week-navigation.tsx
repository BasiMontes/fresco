import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { addIsoWeeks, formatWeekRangeLabel, getIsoWeekMonday } from '@/lib/date/iso-week';

const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;
/** FRESCO-158 — navigation window: 2 weeks back, 2 weeks forward, plus the current week. */
const MAX_WEEK_OFFSET = 2;

/**
 * FRESCO-1420: the arrow stays the 32 px circle FRESCO-157 settled on, drawn inside a 44 px box (the
 * control itself, so a measurement of the element finds 44; `-m-1.5` keeps the row as wide as before).
 * Same pattern as the mark buttons of FRESCO-1199.
 */
function NavCircle({ children }: { children: React.ReactNode }) {
  return (
    <span className="grid size-8 place-items-center rounded-full bg-surface transition-[background-color,transform] duration-(--duration-quick) ease-(--ease-smooth-out) group-hover:bg-neutral-200 group-active:scale-(--scale-medium) motion-reduce:transition-none">
      {children}
    </span>
  );
}

/**
 * FRESCO-61 — prev/next controls for `/calendar`. `mondayIso` is the
 * Monday of `semanaIso`, already resolved by the page (via
 * `getDateFromIsoWeek`) so this component doesn't re-derive it.
 *
 * The label describes the actual Monday-Sunday range ("3–9 feb"), not the
 * month-style label from the user's mockup ("FEB 2026") — the data model is
 * strictly weekly (`meal_plans.semana_iso`), and a month framing doesn't fit
 * a week-granular feature (Rule 14: mockup as inspiration, not literal spec).
 *
 * FRESCO-157 — user-reported finding: this control read as too wide.
 * Circle buttons trimmed `size-9` (36px) -> `size-8` (32px) and the date
 * label's `min-w-24` (96px) -> `min-w-20` (80px), still comfortably fitting
 * the longest label shape ("27 jul – 2 ago") without truncating.
 *
 * FRESCO-158 — user-reported finding: navigation was unbounded, letting a
 * user scroll arbitrarily far into the past/future for a feature whose data
 * model (and generation flow) really only makes sense within a handful of
 * weeks of "now". `weekOffset` is the viewed week's distance from the REAL
 * current week (not from whatever week happens to be on screen), so the
 * bound holds even after several prev/next clicks. Disabled (not hidden) at
 * the edges — hiding would reflow the row's width, which FRESCO-157 already
 * tightened.
 */
export function WeekNavigation({ semanaIso, mondayIso }: { semanaIso: string, mondayIso: string }) {
  // FRESCO-1014: the year shows when the viewed week is not in the current year.
  const label = formatWeekRangeLabel(mondayIso, Number(getIsoWeekMonday().slice(0, 4)));

  const semanaAnterior = addIsoWeeks(semanaIso, -1);
  const semanaSiguiente = addIsoWeeks(semanaIso, 1);

  const currentMonday = getIsoWeekMonday();
  const weekOffset = Math.round(
    (new Date(`${mondayIso}T00:00:00.000Z`).getTime() - new Date(`${currentMonday}T00:00:00.000Z`).getTime()) / MS_PER_WEEK,
  );
  const canGoPrev = weekOffset > -MAX_WEEK_OFFSET;
  const canGoNext = weekOffset < MAX_WEEK_OFFSET;

  return (
    <div className="flex items-center gap-2" data-testid="week_navigation">
      {canGoPrev
        ? (
            <Link
              href={`/calendar?semana=${semanaAnterior}`}
              aria-label="Semana anterior"
              data-testid="week_nav_prev"
              className="group -m-1.5 grid size-11 place-items-center rounded-full text-primary"
            >
              <NavCircle><ChevronLeft className="size-4" /></NavCircle>
            </Link>
          )
        : (
            <span
              aria-label="Semana anterior"
              aria-disabled="true"
              data-testid="week_nav_prev"
              className="-m-1.5 grid size-11 place-items-center text-tertiary opacity-40"
            >
              <NavCircle><ChevronLeft className="size-4" /></NavCircle>
            </span>
          )}
      <p className="min-w-20 text-center text-label uppercase text-text" data-testid="week_nav_label">
        {label}
      </p>
      {canGoNext
        ? (
            <Link
              href={`/calendar?semana=${semanaSiguiente}`}
              aria-label="Semana siguiente"
              data-testid="week_nav_next"
              className="group -m-1.5 grid size-11 place-items-center rounded-full text-primary"
            >
              <NavCircle><ChevronRight className="size-4" /></NavCircle>
            </Link>
          )
        : (
            <span
              aria-label="Semana siguiente"
              aria-disabled="true"
              data-testid="week_nav_next"
              className="-m-1.5 grid size-11 place-items-center text-tertiary opacity-40"
            >
              <NavCircle><ChevronRight className="size-4" /></NavCircle>
            </span>
          )}
    </div>
  );
}
