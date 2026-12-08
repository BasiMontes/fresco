import { describe, expect, test } from 'bun:test';
import { renderWithProviders, screen } from '@/tests/component-render';
import { MonthlySummaryNotice } from './monthly-summary-notice';
import '@/tests/mocks/next-navigation';

// FRESCO-1399 — the card of the Centro de Avisos. It names the month in Spanish, links to that month's summary and
// has no way to close it: only opening the summary makes it go away.

describe('MonthlySummaryNotice', () => {
  test('says the summary of the month is ready and links to it', () => {
    renderWithProviders(<MonthlySummaryNotice mes="2026-11" />);

    expect(screen.getByRole('heading', { level: 2, name: 'Resumen de noviembre' })).toBeInTheDocument();
    expect(screen.getByText('Tu resumen de noviembre ya está listo.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver mi resumen de noviembre' })).toHaveAttribute('href', '/resumen?mes=2026-11');
  });

  test('names whichever month it is given', () => {
    renderWithProviders(<MonthlySummaryNotice mes="2026-12" />);

    expect(screen.getByRole('heading', { level: 2, name: 'Resumen de diciembre' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver mi resumen de diciembre' })).toHaveAttribute('href', '/resumen?mes=2026-12');
  });

  test('has no close button: it stays until the summary is opened', () => {
    renderWithProviders(<MonthlySummaryNotice mes="2026-11" />);

    expect(screen.queryByRole('button')).toBeNull();
  });
});
