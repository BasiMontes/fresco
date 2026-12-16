import type { DiaSemana } from '@/lib/api/types';
import * as React from 'react';

/** Day columns are at least 11rem (176px) wide and stretch to fill the row (`calendar-grid.tsx`), with a 0.75rem (`gap-3`) gap. */
const DAY_COLUMN_PX = 176;
const GRID_GAP_PX = 12;
/** Widest meal-type label ("DESAYUNO", measured ~77px) plus headroom. */
const LABEL_COLUMN_PX = 88;
const MAX_VISIBLE_DAYS = 7;

/**
 * How many whole day columns fit next to the meal-type label column in a
 * container `containerWidth` px wide. Always at least 1 (a single column is
 * the floor, even if it has to be tight), never more than a full week (7).
 */
export function visibleDayCountFor(containerWidth: number): number {
  const fitting = Math.floor((containerWidth - LABEL_COLUMN_PX) / (DAY_COLUMN_PX + GRID_GAP_PX));
  return Math.min(MAX_VISIBLE_DAYS, Math.max(1, fitting));
}

/** The narrowest container (px) in which `days` day columns fit: the inverse of `visibleDayCountFor`. */
export function minContainerWidthFor(days: number): number {
  return LABEL_COLUMN_PX + days * (DAY_COLUMN_PX + GRID_GAP_PX);
}

/**
 * FRESCO-1429: the smallest number of visible columns at which each planned day is in the window. The window is
 * `[min(focus, total - count), +count)`, so a day at or after the focus joins at `index - focus + 1` and a day
 * before it joins only once the window has been pushed back far enough to reach it, at `total - index`. That makes
 * the window a function of the container width alone, so CSS can pick it before any script has measured anything
 * (`minContainerWidthFor` turns each count into a width). `focusDia` that is not planned counts as the first day.
 */
export function appearAtCount(planningDays: DiaSemana[], focusDia?: DiaSemana): number[] {
  const focus = Math.max(0, focusDia ? planningDays.indexOf(focusDia) : 0);
  return planningDays.map((_, index) => (index >= focus ? index - focus + 1 : planningDays.length - index));
}

/**
 * FRESCO-271 — replaces the FRESCO-170/FRESCO-222 approach entirely
 * instead of patching it a third time: both prior fixes tried to keep the
 * meal-type label column visually pinned while COUNTER-TRANSLATING it
 * against a continuously-changing `scrollLeft` (first on the `scroll`
 * event, then on every `requestAnimationFrame` when the `scroll` event
 * proved too slow on mobile) — any sync mechanism against a continuously
 * moving scroll position has more edge cases to reopen the same "se
 * mueve" symptom (a new input path, a faster device, a drag-triggered
 * auto-scroll). Removing the continuous scroll removes the entire class
 * of bug: the grid no longer scrolls at all. Only `startIndex` (which day
 * the visible window starts at) changes, and only on a discrete arrow
 * click — the label column is simply never inside anything that moves.
 *
 * Extracted from `CalendarGrid` (A5-M1, god-component split) — no
 * behavior change from the original inline implementation.
 */
export function useVisibleDayWindow(
  planningDays: DiaSemana[],
  {
    containerRef,
    focusDia,
  }: {
    containerRef: React.RefObject<HTMLElement | null>
    /**
     * FRESCO-1014 (A7-UI-13): the day to open on when the viewed week is the current one (`undefined` for
     * any other week). On a phone, where one column fits, the window starts there instead of on Monday.
     * FRESCO-1429: the window starts there from the first render (the server knows today), not after a
     * measurement, so nothing has to correct it once the page is up.
     */
    focusDia?: DiaSemana
  },
) {
  const [startIndex, setStartIndex] = React.useState(() => Math.max(0, focusDia ? planningDays.indexOf(focusDia) : 0));
  // False until the container has been measured. Until then the grid renders every planned day and lets CSS
  // choose the window (`appearAtCount`), so the first paint is already the final one (FRESCO-1429).
  const [measured, setMeasured] = React.useState(false);
  // How many day columns fit in the grid's OWN container — not the window.
  // FRESCO-786: sizing off the viewport ignored the app sidebar (256px from
  // 768px up), so at 768px two 15rem columns were asked to fit in 442px and
  // the page grew a horizontal scrollbar. Starts at the mobile default (1)
  // so server and client render the same markup on hydration; the observer
  // below corrects it to the real width right after mount.
  const [visibleDayCount, setVisibleDayCount] = React.useState(1);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') { return; }
    const update = () => {
      setVisibleDayCount(visibleDayCountFor(container.clientWidth));
      setMeasured(true);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef]);

  // FRESCO-970: the window is always full (clamped), so day columns, which
  // stretch to fill the row, keep one width while paging; and when the whole
  // week fits there is nothing to page (`hasDayOverflow` false).
  const maxStart = Math.max(0, planningDays.length - visibleDayCount);
  const clampedStart = Math.min(startIndex, maxStart);
  const visibleDays = planningDays.slice(clampedStart, clampedStart + visibleDayCount);
  const canGoPrevDay = clampedStart > 0;
  const canGoNextDay = clampedStart < maxStart;
  const hasDayOverflow = maxStart > 0;

  return { visibleDays, startIndex: clampedStart, setStartIndex, canGoPrevDay, canGoNextDay, hasDayOverflow, measured };
}
