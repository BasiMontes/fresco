/**
 * FRESCO-1429: the container-query classes that let CSS choose the visible day window before any script has
 * measured the grid (see `appearAtCount` in `use-visible-day-window.ts`). Tailwind reads whole class names from the
 * source, so they are written out instead of built from the widths; `day-window-classes.test.ts` checks that every
 * width here is `minContainerWidthFor(count)`, so the two cannot drift apart.
 *
 * Keyed by a day count (2 to 7; one column needs no class: it always fits):
 * - `hiddenBelow`: hides a day that joins the window at that count while the container is narrower than it needs.
 * - `hiddenFrom`: hides the day arrows once the container is wide enough to show all of that many planned days.
 * - `shortHeaderFrom`: drops the day header from the arrows' height (3rem) to its own (2.25rem) at that width.
 */
export const DAY_WINDOW_CLASSES: Record<number, { hiddenBelow: string, hiddenFrom: string, shortHeaderFrom: string }> = {
  2: { hiddenBelow: '@max-[464px]:hidden', hiddenFrom: '@min-[464px]:hidden', shortHeaderFrom: '@min-[464px]:min-h-9' },
  3: { hiddenBelow: '@max-[652px]:hidden', hiddenFrom: '@min-[652px]:hidden', shortHeaderFrom: '@min-[652px]:min-h-9' },
  4: { hiddenBelow: '@max-[840px]:hidden', hiddenFrom: '@min-[840px]:hidden', shortHeaderFrom: '@min-[840px]:min-h-9' },
  5: { hiddenBelow: '@max-[1028px]:hidden', hiddenFrom: '@min-[1028px]:hidden', shortHeaderFrom: '@min-[1028px]:min-h-9' },
  6: { hiddenBelow: '@max-[1216px]:hidden', hiddenFrom: '@min-[1216px]:hidden', shortHeaderFrom: '@min-[1216px]:min-h-9' },
  7: { hiddenBelow: '@max-[1404px]:hidden', hiddenFrom: '@min-[1404px]:hidden', shortHeaderFrom: '@min-[1404px]:min-h-9' },
};
