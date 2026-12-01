import { create } from 'zustand';
import { writeBudgetWarningDismissed } from '@/lib/menu/budget-warning-preference';

interface BudgetWarningState {
  /** Weeks closed since the app loaded; the server's cookie read covers the ones closed before. */
  closedWeeks: string[]
  close: (week: string) => void
}

/**
 * FRESCO-1340: the note and its info icon sit in different places of the page, so closing one has to show the
 * other at once, without waiting for the server to read the cookie again.
 */
export const useBudgetWarningStore = create<BudgetWarningState>(set => ({
  closedWeeks: [],
  close: (week) => {
    writeBudgetWarningDismissed(week);
    set(state => ({ closedWeeks: [...state.closedWeeks, week] }));
  },
}));
