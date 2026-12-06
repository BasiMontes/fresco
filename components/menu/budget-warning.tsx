'use client';

import { Info, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useBudgetWarningStore } from '@/lib/store/budget-warning-store';

export interface BudgetWarningProps {
  /** The budget message of the week on screen; `null` when there is nothing to warn about. */
  aviso: string | null
  semanaIso: string
  /** Whether the server's cookie read already had this week as closed. */
  dismissedOnLoad: boolean
}

function useIsDismissed(semanaIso: string, dismissedOnLoad: boolean): boolean {
  const closedNow = useBudgetWarningStore(state => state.closedWeeks.includes(semanaIso));

  return dismissedOnLoad || closedNow;
}

/**
 * FRESCO-1340 — the budget warning, apart from the `AlertBanner`: that one holds food-safety warnings and can
 * never be closed (DESIGN.md), this one is about money and can. Closing it leaves `BudgetWarningInfo`.
 */
export function BudgetWarningNote({ aviso, semanaIso, dismissedOnLoad }: BudgetWarningProps) {
  const dismissed = useIsDismissed(semanaIso, dismissedOnLoad);
  const close = useBudgetWarningStore(state => state.close);

  if (!aviso || dismissed) { return null; }

  return (
    <div
      role="status"
      data-testid="budget_warning_note"
      className="flex items-start gap-3 rounded-card border border-accent-2-600 bg-accent-2-100 p-4 text-accent-2-800"
    >
      <Info aria-hidden="true" className="size-5 shrink-0" />
      <p className="flex-1 text-body-md">{aviso}</p>
      <button
        type="button"
        data-testid="budget_warning_close"
        aria-label="Cerrar aviso de presupuesto"
        onClick={() => close(semanaIso)}
        className="-m-3 inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-accent-2-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

/**
 * The closed state of the budget warning: an amber info icon that shows the message on hover or keyboard focus,
 * and on a tap on touch screens. `Escape` or a press outside closes it. The message sits inside the hover area,
 * so the pointer can move onto it (WCAG 1.4.13).
 */
export function BudgetWarningInfo({ aviso, semanaIso, dismissedOnLoad }: BudgetWarningProps) {
  const dismissed = useIsDismissed(semanaIso, dismissedOnLoad);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  // A second tap closes: remembered on pointer down, because focus opens the message before the click lands.
  const tappedWhileOpen = useRef(false);
  const messageId = useId();

  useEffect(() => {
    if (!open) { return; }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') { setOpen(false); }
    }
    function handlePointerDown(event: Event) {
      if (!rootRef.current?.contains(event.target as Node)) { setOpen(false); }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open]);

  if (!aviso || !dismissed) { return null; }

  return (
    <span
      ref={rootRef}
      className="relative inline-flex"
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') { setOpen(true); } }}
      onPointerLeave={(event) => { if (event.pointerType === 'mouse') { setOpen(false); } }}
    >
      <button
        type="button"
        data-testid="budget_warning_info"
        aria-label="Aviso de presupuesto"
        aria-expanded={open}
        aria-describedby={open ? messageId : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onPointerDown={(event) => { tappedWhileOpen.current = event.pointerType !== 'mouse' && open; }}
        onClick={() => {
          setOpen(!tappedWhileOpen.current);
          tappedWhileOpen.current = false;
        }}
        className="-my-3 inline-flex size-11 items-center justify-center rounded-full text-accent-2-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Info aria-hidden="true" className="size-5" />
      </button>
      {open && (
        <span id={messageId} role="tooltip" data-testid="budget_warning_tooltip" className="absolute right-0 top-full z-100 w-64 pt-2">
          <span className="block rounded-card border border-accent-2-600 bg-accent-2-100 p-3 text-left text-body-sm text-accent-2-800 shadow-lg">
            {aviso}
          </span>
        </span>
      )}
    </span>
  );
}
