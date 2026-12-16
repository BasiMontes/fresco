import { afterEach, describe, expect, it } from 'bun:test';
import { appearAtCount, minContainerWidthFor, useVisibleDayWindow, visibleDayCountFor } from '@/components/calendar/use-visible-day-window';
import { act, renderHook, waitFor } from '@/tests/component-render';

/**
 * FRESCO-786 (audit-6 A6-L2): the day count used to follow the VIEWPORT, so at
 * 768px (app sidebar = 256px) two 15rem columns were forced into a 442px
 * container and the page scrolled horizontally. It now follows the container.
 */
describe('visibleDayCountFor', () => {
  it('never returns less than one day, however narrow the container', () => {
    expect(visibleDayCountFor(0)).toBe(1);
    expect(visibleDayCountFor(120)).toBe(1);
  });

  it('shows two days once label + 2 columns + gaps fit (88 + 2 x 188 = 464)', () => {
    expect(visibleDayCountFor(463)).toBe(1);
    expect(visibleDayCountFor(464)).toBe(2);
  });

  it('FRESCO-970: shows at least five days in the 1120px content area at a 1440px viewport', () => {
    expect(visibleDayCountFor(1120)).toBeGreaterThanOrEqual(5);
  });

  it('FRESCO-970: shows two days in the ~640px left beside the icon rail at 768px', () => {
    expect(visibleDayCountFor(640)).toBe(2);
  });

  it('caps at the full week on very wide containers', () => {
    expect(visibleDayCountFor(3000)).toBe(7);
  });
});

/**
 * FRESCO-1014 (A7-UI-13): on a phone the single visible column opens on today when the viewed week is the
 * current one. The hook measures its container with a ResizeObserver, so the test gives it one.
 */
describe('useVisibleDayWindow — opens on today', () => {
  const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const;
  const realObserver = globalThis.ResizeObserver;

  afterEach(() => {
    globalThis.ResizeObserver = realObserver;
  });

  function withWidth(width: number) {
    globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
    return { current: { clientWidth: width } as HTMLElement };
  }

  it('starts on the focus day when a single column fits (360 px phone)', async () => {
    const { result } = renderHook(() => useVisibleDayWindow([...DIAS], { containerRef: withWidth(360), focusDia: 'viernes' }));

    await waitFor(() => expect(result.current.visibleDays).toEqual(['viernes']));
    expect(result.current.canGoPrevDay).toBe(true);
  });

  it('starts on Monday when the viewed week is not the current one (no focus day)', async () => {
    const { result } = renderHook(() => useVisibleDayWindow([...DIAS], { containerRef: withWidth(360) }));

    await waitFor(() => expect(result.current.visibleDays).toEqual(['lunes']));
  });

  it('does not move when the whole week fits', async () => {
    const { result } = renderHook(() => useVisibleDayWindow([...DIAS], { containerRef: withWidth(3000), focusDia: 'viernes' }));

    await waitFor(() => expect(result.current.visibleDays).toHaveLength(7));
    expect(result.current.hasDayOverflow).toBe(false);
  });

  it('opens on the focus day only once: paging away is not undone', async () => {
    const container = withWidth(360);
    const { result } = renderHook(() => useVisibleDayWindow([...DIAS], { containerRef: container, focusDia: 'viernes' }));
    await waitFor(() => expect(result.current.visibleDays).toEqual(['viernes']));

    act(() => result.current.setStartIndex(0));

    expect(result.current.visibleDays).toEqual(['lunes']);
  });

  it('a focus day the household does not plan falls back to the first planned day', async () => {
    const { result } = renderHook(() => useVisibleDayWindow(['lunes', 'martes', 'miercoles'], { containerRef: withWidth(360), focusDia: 'viernes' }));

    await waitFor(() => expect(result.current.visibleDays).toEqual(['lunes']));
  });
});

/**
 * FRESCO-1429: the window is a function of the container width alone, so CSS can choose it before any script has
 * measured the grid. `appearAtCount` says from how many columns each day shows; these tests pin it to the window
 * the hook really computes, for every size of week, focus day and column count.
 */
describe('minContainerWidthFor', () => {
  it('is the narrowest container that still shows that many columns', () => {
    for (let days = 1; days <= 7; days++) {
      expect(visibleDayCountFor(minContainerWidthFor(days))).toBe(days);
      if (days > 1) { expect(visibleDayCountFor(minContainerWidthFor(days) - 1)).toBe(days - 1); }
    }
  });
});

describe('appearAtCount', () => {
  const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const;

  it('on a Wednesday the focus day shows first, then the days after it, then the earlier ones as the window is pushed back', () => {
    expect(appearAtCount([...DIAS], 'miercoles')).toEqual([7, 6, 1, 2, 3, 4, 5]);
  });

  it('without a focus day it counts from Monday', () => {
    expect(appearAtCount([...DIAS])).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('a focus day the household does not plan counts as the first planned day', () => {
    expect(appearAtCount(['lunes', 'martes', 'miercoles'], 'viernes')).toEqual([1, 2, 3]);
  });

  it('works on the planned days only', () => {
    expect(appearAtCount(['lunes', 'miercoles', 'viernes'], 'viernes')).toEqual([3, 2, 1]);
  });

  it('matches the window the hook computes for every week size, focus day and column count', () => {
    for (let total = 1; total <= 7; total++) {
      const planned = DIAS.slice(0, total);
      for (const focus of [undefined, ...planned]) {
        const joins = appearAtCount([...planned], focus);
        const focusIndex = Math.max(0, focus ? planned.indexOf(focus) : 0);
        for (let count = 1; count <= 7; count++) {
          const start = Math.min(focusIndex, Math.max(0, total - count));
          const window = planned.slice(start, start + count);
          const byThreshold = planned.filter((_, index) => joins[index] <= count);
          expect(byThreshold).toEqual(window);
        }
      }
    }
  });
});

describe('useVisibleDayWindow — before the container is measured (FRESCO-1429)', () => {
  const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const;
  const realObserver = globalThis.ResizeObserver;

  afterEach(() => {
    globalThis.ResizeObserver = realObserver;
  });

  it('is not measured yet and already starts on the focus day, with no effect needed to move it', () => {
    globalThis.ResizeObserver = undefined as never;
    const { result } = renderHook(() => useVisibleDayWindow([...DIAS], { containerRef: { current: { clientWidth: 360 } as HTMLElement }, focusDia: 'viernes' }));

    expect(result.current.measured).toBe(false);
    expect(result.current.startIndex).toBe(4);
    expect(result.current.visibleDays).toEqual(['viernes']);
  });

  it('is measured once the container has a width', async () => {
    globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
    const { result } = renderHook(() => useVisibleDayWindow([...DIAS], { containerRef: { current: { clientWidth: 360 } as HTMLElement }, focusDia: 'viernes' }));

    await waitFor(() => expect(result.current.measured).toBe(true));
  });
});
