import type { PendingMark } from './use-slot-marking';
import { afterEach, describe, expect, test } from 'bun:test';
import { act, renderWithProviders, screen, waitFor } from '@/tests/component-render';
import { MarkUndoSnackbar } from './mark-undo-snackbar';

/**
 * FRESCO-1421: the "Deshacer" notice enters and leaves with the `.t-toast` animation (`--toast-*` motion
 * tokens in `app/globals.css`) instead of popping in and out. It stays mounted through the exit, holding the
 * last mark, and with reduced motion it goes at once. happy-dom runs no animation, so this pins the state
 * machine (classes, mounting, `inert`) and the browser check measures the motion itself.
 */

const mark: PendingMark = { dia: 'lunes', tipo: 'comida', estado: 'cocinada', prevEstado: 'pendiente' };
const originalMatchMedia = window.matchMedia.bind(window);

afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

describe('MarkUndoSnackbar', () => {
  test('a mark shows the notice with the enter animation class and the right text', () => {
    renderWithProviders(<MarkUndoSnackbar mark={mark} onUndo={() => {}} />);

    const snackbar = screen.getByTestId('mark_undo_snackbar');
    expect(snackbar).toHaveClass('t-toast');
    expect(snackbar).not.toHaveClass('is-closing');
    expect(snackbar).toHaveTextContent('Marcado como cocinado');
  });

  test('when the mark goes the notice stays through its exit, with the same text and out of reach, then leaves', async () => {
    const { rerender } = renderWithProviders(<MarkUndoSnackbar mark={mark} onUndo={() => {}} />);

    rerender(<MarkUndoSnackbar mark={null} onUndo={() => {}} />);

    const leaving = screen.getByTestId('mark_undo_snackbar');
    expect(leaving).toHaveClass('is-closing');
    expect(leaving).toHaveAttribute('inert');
    expect(leaving).toHaveTextContent('Marcado como cocinado');

    await waitFor(() => expect(screen.queryByTestId('mark_undo_snackbar')).toBeNull(), { timeout: 2000 });
  });

  test('with reduced motion the notice goes at once, no exit wait', async () => {
    window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia;
    const { rerender } = renderWithProviders(<MarkUndoSnackbar mark={mark} onUndo={() => {}} />);

    rerender(<MarkUndoSnackbar mark={null} onUndo={() => {}} />);

    // 50 ms is far under the 250 ms exit of --toast-close: only the reduced-motion shortcut can have removed it.
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });

    expect(screen.queryByTestId('mark_undo_snackbar')).toBeNull();
  });

  test('a new mark while the notice is leaving brings it back instead of closing it', async () => {
    const { rerender } = renderWithProviders(<MarkUndoSnackbar mark={mark} onUndo={() => {}} />);
    rerender(<MarkUndoSnackbar mark={null} onUndo={() => {}} />);

    rerender(<MarkUndoSnackbar mark={{ ...mark, estado: 'descartada' }} onUndo={() => {}} />);

    const snackbar = screen.getByTestId('mark_undo_snackbar');
    expect(snackbar).not.toHaveClass('is-closing');
    expect(snackbar).not.toHaveAttribute('inert');
    expect(snackbar).toHaveTextContent('Marcado como descartado');
    await new Promise(resolve => setTimeout(resolve, 400));
    expect(screen.getByTestId('mark_undo_snackbar')).toBeInTheDocument();
  });

  test('"Deshacer" is a pressable 44 px control that dips on press, and runs onUndo', async () => {
    let undone = 0;
    renderWithProviders(<MarkUndoSnackbar mark={mark} onUndo={() => { undone += 1; }} />);

    const button = screen.getByTestId('mark_undo_button');
    expect(button).toHaveClass('min-h-11');
    expect(button).toHaveClass('active:scale-(--scale-medium)');
    button.click();
    expect(undone).toBe(1);
  });
});
