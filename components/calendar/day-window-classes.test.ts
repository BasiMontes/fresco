import { describe, expect, it } from 'bun:test';
import { DAY_WINDOW_CLASSES } from '@/components/calendar/day-window-classes';
import { minContainerWidthFor } from '@/components/calendar/use-visible-day-window';

/**
 * FRESCO-1429: Tailwind needs the whole class name in the source, so the container-query widths are written out by
 * hand. This keeps them equal to the widths the hook measures with.
 */
describe('DAY_WINDOW_CLASSES', () => {
  it('has an entry for 2 to 7 days and none for one (one column always fits)', () => {
    expect(Object.keys(DAY_WINDOW_CLASSES).map(Number)).toEqual([2, 3, 4, 5, 6, 7]);
  });

  it('uses, for each count, the width the hook measures with (`minContainerWidthFor`)', () => {
    for (const [count, classes] of Object.entries(DAY_WINDOW_CLASSES)) {
      const width = minContainerWidthFor(Number(count));
      expect(classes.hiddenBelow).toBe(`@max-[${width}px]:hidden`);
      expect(classes.hiddenFrom).toBe(`@min-[${width}px]:hidden`);
      expect(classes.shortHeaderFrom).toBe(`@min-[${width}px]:min-h-9`);
    }
  });
});
