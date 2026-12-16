import type { DraggableAttributes } from '@dnd-kit/core';
import { describe, expect, test } from 'bun:test';
import { Button } from '@/components/ui/button';
import { getIsoWeekMonday } from '@/lib/date/iso-week';
import { renderWithProviders, screen } from '@/tests/component-render';
import { SlotDragHandle } from './slot-drag-handle';
import { SlotChangeMarkControls, SlotMarkControls } from './slot-mark-controls';
import { WeekNavigation } from './week-navigation';

/**
 * FRESCO-1421: a pressed control dips to `--scale-medium` (0.97) over `--duration-quick`, and only reduced
 * motion turns the transition off. The page had no `:active` state anywhere. The dip goes on the circle the
 * person sees (never on the 44 px box, so the hit area does not move) or on the control itself where it is
 * the visible shape. happy-dom has no layout or `:active`, so this pins the classes; the browser check holds
 * the pointer down and reads the computed transform.
 */

const PRESS = 'active:scale-(--scale-medium)';
const GROUP_PRESS = 'group-active:scale-(--scale-medium)';
const MOTION_TOKENS = ['duration-(--duration-quick)', 'ease-(--ease-smooth-out)'];

describe('press feedback', () => {
  test('the shared Button dips on press with the motion tokens, and skips the transition when motion is reduced', () => {
    renderWithProviders(<Button>Cerrar</Button>);

    const button = screen.getByRole('button', { name: 'Cerrar' });
    expect(button).toHaveClass(PRESS);
    for (const token of MOTION_TOKENS) {
      expect(button).toHaveClass(token);
    }
    expect(button).toHaveClass('motion-reduce:transition-none');
  });

  test('the week arrows dip their circle, not the 44 px link around it', () => {
    renderWithProviders(<WeekNavigation mondayIso={getIsoWeekMonday()} semanaIso="2026-W51" />);

    const link = screen.getByTestId('week_nav_prev');
    expect(link).not.toHaveClass(PRESS);
    const circle = link.firstElementChild!;
    expect(circle).toHaveClass(GROUP_PRESS);
    expect(circle).toHaveClass('motion-reduce:transition-none');
  });

  test('the mark and change-mark buttons dip their circle', () => {
    renderWithProviders(
      <>
        <SlotMarkControls dia="lunes" tipo="comida" nombre="Lentejas" pending={false} onMark={() => {}} />
        <SlotChangeMarkControls dia="martes" tipo="comida" nombre="Lentejas" estado="cocinada" pending={false} onMark={() => {}} />
      </>,
    );

    for (const testId of ['calendar_slot_lunes_comida_mark_cocinada', 'calendar_slot_lunes_comida_mark_descartada', 'calendar_slot_martes_comida_unmark', 'calendar_slot_martes_comida_switch']) {
      const button = screen.getByTestId(testId);
      expect(button).not.toHaveClass(PRESS);
      const circle = button.firstElementChild!;
      expect(circle).toHaveClass(GROUP_PRESS);
      // The pill still opens over --duration-fast; only the press dip uses the shorter --duration-quick.
      expect(circle).toHaveClass('[transition-duration:var(--duration-fast),var(--duration-fast),var(--duration-quick)]');
    }
  });

  test('the drag handle reads "grabbing" while held', () => {
    renderWithProviders(<SlotDragHandle listeners={undefined} attributes={{} as DraggableAttributes} disabled={false} />);

    const handle = screen.getByRole('button', { name: 'Arrastrar para reordenar' });
    expect(handle).toHaveClass('cursor-grab');
    expect(handle).toHaveClass('active:cursor-grabbing');
  });
});
