import type { DraggableAttributes } from '@dnd-kit/core';
import { describe, expect, test } from 'bun:test';
import { DAY_WINDOW_CLASSES } from '@/components/calendar/day-window-classes';
import { renderWithProviders, screen } from '@/tests/component-render';
import { SlotDragHandle } from './slot-drag-handle';

/**
 * FRESCO-1420: the drag handle is a 44 px box (FRESCO-478) with the 36 px circle inside it, at the spot the circle
 * had before. happy-dom has no layout, so this pins the classes that make the 44 px; the measurement is the
 * browser check. The long-press behaviour of FRESCO-170 lives in the listeners, which this change does not touch.
 */

const attributes = {} as DraggableAttributes;

describe('SlotDragHandle', () => {
  test('the control is 44 px and the visible circle stays 36 px', () => {
    renderWithProviders(<SlotDragHandle listeners={undefined} attributes={attributes} disabled={false} />);

    const handle = screen.getByRole('button', { name: 'Arrastrar para reordenar' });
    expect(handle).toHaveClass('size-11');
    expect(handle.querySelector('span')).toHaveClass('size-9');
  });

  test('the circle sits where it did: 4 px of box around it, so left-1 top-1 stands in for the old left-2 top-2', () => {
    renderWithProviders(<SlotDragHandle listeners={undefined} attributes={attributes} disabled={false} />);

    const handle = screen.getByRole('button', { name: 'Arrastrar para reordenar' });
    expect(handle).toHaveClass('left-1');
    expect(handle).toHaveClass('top-1');
  });

  test('it is hidden while the container shows one day, from the same width that shows the second column (FRESCO-1430)', () => {
    renderWithProviders(<SlotDragHandle listeners={undefined} attributes={attributes} disabled={false} />);

    const handle = screen.getByRole('button', { name: 'Arrastrar para reordenar' });
    expect(handle).toHaveClass(DAY_WINDOW_CLASSES[2].hiddenBelow);
    expect(DAY_WINDOW_CLASSES[2].hiddenBelow).toBe('@max-[464px]:hidden');
  });

  test('it does not take over touch scrolling (FRESCO-170)', () => {
    renderWithProviders(<SlotDragHandle listeners={undefined} attributes={attributes} disabled={false} />);

    expect(screen.getByRole('button', { name: 'Arrastrar para reordenar' })).not.toHaveClass('touch-none');
  });
});
