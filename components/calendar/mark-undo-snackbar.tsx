'use client';

import type { PendingMark } from '@/components/calendar/use-slot-marking';
import * as React from 'react';
import { readCssDurationMs } from '@/components/ui/css-duration';
import { cn } from '@/lib/utils';

interface MarkUndoSnackbarProps {
  /** The mark still inside its undo window, or `null` once it was undone or committed. */
  mark: PendingMark | null
  onUndo: () => void
}

function messageFor(estado: PendingMark['estado']): string {
  if (estado === 'cocinada') {
    return 'Marcado como cocinado';
  }
  return estado === 'descartada' ? 'Marcado como descartado' : 'Marca quitada';
}

/** How long to keep the node after the mark goes: the exit animation, or nothing when motion is reduced. */
function exitWaitMs(): number {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return 0;
  }
  return readCssDurationMs('--toast-close', 250);
}

/**
 * FRESCO-1421: the "Deshacer" notice used to appear and vanish with no transition at all. It now enters and
 * leaves with the `.t-toast` animation (`--toast-*` motion tokens in `app/globals.css`), and stays mounted
 * through the exit, holding the last mark so its text does not change while it fades.
 *
 * FRESCO-1424: the bottom offsets keep it above the phone tab bar; `md:bottom-4` where the bar is hidden.
 */
export function MarkUndoSnackbar({ mark, onUndo }: MarkUndoSnackbarProps) {
  const [shown, setShown] = React.useState(mark);
  if (mark && mark !== shown) {
    setShown(mark);
  }
  const closing = shown !== null && mark === null;

  React.useEffect(() => {
    if (!closing) {
      return;
    }
    const timeout = setTimeout(setShown, exitWaitMs(), null);
    return () => clearTimeout(timeout);
  }, [closing]);

  if (!shown) {
    return null;
  }

  return (
    <div
      data-testid="mark_undo_snackbar"
      role="status"
      aria-live="polite"
      // Leaving: `inert` takes it out of the tab order and the accessibility tree (`aria-hidden` on a focusable button would not).
      inert={closing || undefined}
      className={cn(
        't-toast fixed inset-x-4 bottom-[calc(var(--cookie-banner-inset)+max(env(safe-area-inset-bottom),0.75rem)+3.75rem)] z-30 mx-auto md:bottom-4 flex max-w-sm items-center justify-between gap-3 rounded-lg bg-primary px-4 py-2.5 text-body-sm text-on-brand shadow-lg',
        closing && 'is-closing',
      )}
    >
      <span>{messageFor(shown.estado)}</span>
      <button
        type="button"
        data-testid="mark_undo_button"
        onClick={onUndo}
        // Pressed: dips to --scale-medium like every other calendar control, over --duration-quick.
        className="-my-1 flex min-h-11 shrink-0 items-center px-2 font-semibold underline transition-transform duration-(--duration-quick) ease-(--ease-smooth-out) active:scale-(--scale-medium) motion-reduce:transition-none"
      >
        Deshacer
      </button>
    </div>
  );
}
