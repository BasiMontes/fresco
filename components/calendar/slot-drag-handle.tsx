import type { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core';
import { GripVertical } from 'lucide-react';
import { DAY_WINDOW_CLASSES } from '@/components/calendar/day-window-classes';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SlotDragHandleProps {
  listeners: DraggableSyntheticListeners
  attributes: DraggableAttributes
  disabled: boolean
}

/**
 * Drag activation listeners live ONLY on this handle, not the whole cell
 * (dnd-kit's documented "drag handle" pattern) — spreading them on the outer
 * div, as before FRESCO-15, made the entire cell a drag source, so the
 * PointerSensor captured every pointerdown on the mark buttons below and the
 * drag gesture fired instead of their onClick.
 */
export function SlotDragHandle({ listeners, attributes, disabled }: SlotDragHandleProps) {
  return (
    <Button
      type="button"
      variant="icon"
      size="sm"
      {...listeners}
      {...attributes}
      aria-label="Arrastrar para reordenar"
      disabled={disabled}
      // STORY-FRESCO-88 — dnd-kit's own pointer handling (via
      // `listeners`) must still fire, so no `preventDefault()`
      // here; only stop the `click` from bubbling into the
      // cell's navigation `onClick`.
      onClick={event => event.stopPropagation()}
      // FRESCO-170 — no `touch-none` here (was `cursor-grab
      // touch-none`): `touch-action: none` disables the browser's
      // native touch scrolling unconditionally for any touch that
      // starts on this element, regardless of dnd-kit's own
      // activation logic. The `sensors` activationConstraints
      // arbitrate scroll-vs-drag intent instead.
      // FRESCO-1420: the box is 44 x 44 (the control itself, so a measurement finds 44) and the 36 px circle
      // the person sees sits inside it, at the same spot as before (`left-1 top-1` = the old `left-2 top-2`
      // minus the 4 px of the box around the circle).
      // FRESCO-1430: with one day on screen the only valid drop target (the same meal on another day) is off
      // screen, so the handle goes with the second column: the same container width that shows a second day shows it.
      className={cn(
        'group absolute left-1 top-1 size-11 cursor-grab bg-transparent active:cursor-grabbing hover:bg-transparent disabled:cursor-not-allowed',
        DAY_WINDOW_CLASSES[2].hiddenBelow,
      )}
    >
      <span className="grid size-9 place-items-center rounded-full bg-surface group-hover:bg-neutral-200">
        <GripVertical className="size-6" />
      </span>
    </Button>
  );
}
