import type { MonthlySummaryRaw, RawWeek } from '@/lib/monthly-summary/build';
import { describe, expect, test } from 'bun:test';
import { buildMonthlySummary } from '@/lib/monthly-summary/build';
import { renderWithProviders, screen, within } from '@/tests/component-render';
import { MonthlySummary } from './monthly-summary-view';
import '@/tests/mocks/next-navigation';

// FRESCO-1399 — the monthly summary screen. The view model comes from the real `buildMonthlySummary`, so these tests
// prove what the person SEES for a full month and for a sparse one, including that no sentence ever says «0».

const week = (fechaInicio: string, over: Partial<RawWeek> = {}): RawWeek => ({
  fechaInicio,
  planificados: 21,
  cocinados: 0,
  descartados: 0,
  costeEstimado: null,
  ...over,
});

const FULL: MonthlySummaryRaw = {
  mes: '2026-11',
  semanas: [
    week('2026-11-02', { cocinados: 9, descartados: 2, costeEstimado: 79 }),
    week('2026-11-09', { cocinados: 8, descartados: 3, costeEstimado: 82 }),
    week('2026-11-16', { cocinados: 6, descartados: 1, costeEstimado: 71 }),
    week('2026-11-23', { cocinados: 8, descartados: 3, costeEstimado: 80 }),
  ],
  favoritas: { total: 5, nombres: ['Lentejas estofadas', 'Tortilla de calabacín', 'Merluza al horno'] },
  presupuestoSemanaEuros: 80,
};

const SPARSE: MonthlySummaryRaw = {
  mes: '2026-11',
  semanas: [week('2026-11-09'), week('2026-11-16'), week('2026-11-23')],
  favoritas: { total: 2, nombres: ['Lentejas estofadas', 'Tortilla de calabacín'] },
  presupuestoSemanaEuros: null,
};

const renderRaw = (raw: MonthlySummaryRaw, hoy = '2026-12-01') => {
  renderWithProviders(<MonthlySummary view={buildMonthlySummary(raw, hoy)} />);
};

describe('a month with data in every block', () => {
  test('says whose month it is and what the page is', () => {
    renderRaw(FULL);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tu noviembre en Fresco');
    expect(screen.getByText('Resumen de noviembre')).toBeInTheDocument();
    expect(screen.getByText('Esto es lo que planificaste y cocinaste este mes.')).toBeInTheDocument();
  });

  test('counts the weeks and the dishes planned', () => {
    renderRaw(FULL);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Planificaste 4 semanas.');
    expect(screen.getByText('84 platos en tu menú, semana a semana.')).toBeInTheDocument();
  });

  test('draws every week of the month, the one without a menu captioned as such', () => {
    renderRaw(FULL);

    const weeks = screen.getAllByTestId('monthly_summary_week');
    expect(weeks).toHaveLength(5);
    expect(within(weeks[4]).getByText('Sin menú')).toBeInTheDocument();
    expect(within(weeks[0]).getByText('2–8 nov')).toBeInTheDocument();
    expect(within(weeks[0]).getByText('9 cocinados')).toBeInTheDocument();
  });

  test('describes each grid to a screen reader with the shapes it shows', () => {
    renderRaw(FULL);

    expect(screen.getByRole('img', { name: 'Semana del 2–8 nov: 9 cocinados, 2 descartados, 10 sin marcar' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Semana del 30 nov – 6 dic: sin menú' })).toBeInTheDocument();
  });

  test('shows the legend of the four marks', () => {
    renderRaw(FULL);

    const legend = screen.getByRole('list', { name: 'Leyenda de la cuadrícula' });
    expect(legend).toHaveTextContent('Cocinado');
    expect(legend).toHaveTextContent('Planificado sin marcar');
    expect(legend).toHaveTextContent('Descartado');
    expect(legend).toHaveTextContent('Sin plato');
  });

  test('has a row for each of the five blocks, in order', () => {
    renderRaw(FULL);

    expect(['cooked', 'discarded', 'favorites', 'spend', 'budget'].map(id => screen.getByTestId(`monthly_summary_${id}`).textContent)).toEqual([
      expect.stringContaining('Marcaste 31 platos como cocinados.'),
      expect.stringContaining('Descartaste 9 platos.'),
      expect.stringContaining('Guardaste 5 recetas en favoritas.'),
      expect.stringContaining('La compra de noviembre costó unos 312 €.'),
      expect.stringContaining('Te quedaste dentro de tu presupuesto en 3 de 4 semanas.'),
    ]);
    expect(screen.getByTestId('monthly_summary_cooked')).toHaveTextContent('De los 84 que tenías en el menú.');
  });

  test('lists up to three favorites and the rest as «+N más»', () => {
    renderRaw(FULL);

    const row = screen.getByTestId('monthly_summary_favorites');
    expect(within(row).getByText('Lentejas estofadas')).toBeInTheDocument();
    expect(within(row).getByText('Merluza al horno')).toBeInTheDocument();
    expect(within(row).getByText('+2 más')).toBeInTheDocument();
  });

  test('spend: a bar over the budget is hollow and its figure is written, the others are filled', () => {
    renderRaw(FULL);

    const bars = screen.getByTestId('monthly_summary_spend_bars');
    expect(bars).toHaveAccessibleName(expect.stringContaining('presupuesto de 80 euros'));
    expect(bars.querySelectorAll('[data-over-budget="true"]')).toHaveLength(1);
    expect(bars).toHaveTextContent('82 €');
    expect(screen.getByText('Tu presupuesto semanal: 80 €. Una barra hueca supera el presupuesto.')).toBeInTheDocument();
  });

  test('says the spend is an estimate', () => {
    renderRaw(FULL);

    expect(screen.getByText('El gasto es una estimación con precios de referencia, no lo que pagaste en la tienda.')).toBeInTheDocument();
  });

  test('offers the menu of this week and the way back to the notices', () => {
    renderRaw(FULL);

    expect(screen.getByTestId('monthly_summary_menu_link')).toHaveAttribute('href', '/calendar');
    expect(screen.getByTestId('monthly_summary_back_link')).toHaveAttribute('href', '/notifications');
  });
});

describe('a month with little data', () => {
  test('keeps only the blocks with enough data, and says nothing about the rest', () => {
    renderRaw(SPARSE);

    expect(screen.getByTestId('monthly_summary_favorites')).toBeInTheDocument();
    for (const id of ['cooked', 'discarded', 'spend', 'budget']) {
      expect(screen.queryByTestId(`monthly_summary_${id}`)).toBeNull();
    }
    expect(screen.queryByText(/estimación con precios/)).toBeNull();
  });

  test('draws rings only and a shorter legend, and does not claim the person cooked', () => {
    renderRaw(SPARSE);

    expect(screen.getByText('Esto es lo que planificaste este mes.')).toBeInTheDocument();
    const legend = screen.getByRole('list', { name: 'Leyenda de la cuadrícula' });
    expect(legend).toHaveTextContent('Plato planificado');
    expect(legend).not.toHaveTextContent('Cocinado');
    expect(legend).not.toHaveTextContent('Descartado');
    expect(screen.getAllByTestId('monthly_summary_week')[1]).toHaveTextContent('21 platos');
  });

  test('never writes a sentence about zero of anything', () => {
    renderRaw({ ...SPARSE, favoritas: { total: 1, nombres: ['Lentejas estofadas'] } });

    expect(screen.getByTestId('monthly_summary').textContent).not.toMatch(/(^|\s)0\s+(platos?|recetas?|semanas?|cocinados?|descartados?|€)/);
  });

  test('a single week and a single favorite read in the singular', () => {
    renderRaw({ ...SPARSE, semanas: [week('2026-11-09', { planificados: 1 })], favoritas: { total: 1, nombres: ['Lentejas estofadas'] } });

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Planificaste 1 semana.');
    expect(screen.getByText('1 plato en tu menú, semana a semana.')).toBeInTheDocument();
    expect(screen.getByTestId('monthly_summary_favorites')).toHaveTextContent('Guardaste 1 receta en favoritas.');
  });
});

describe('budget wording', () => {
  test('when every week went over, it says so instead of «0 de N»', () => {
    renderRaw({ ...FULL, presupuestoSemanaEuros: 50 });

    expect(screen.getByTestId('monthly_summary_budget')).toHaveTextContent('Superaste tu presupuesto semanal en las 4 semanas.');
  });
});

describe('a week still running', () => {
  test('is captioned «En curso» and the cooked block says its marks are not final', () => {
    renderRaw(
      {
        mes: '2026-12',
        semanas: [week('2026-12-07', { cocinados: 2 }), week('2026-12-21', { cocinados: 1 }), week('2026-12-28', { cocinados: 1 })],
        favoritas: { total: 0, nombres: [] },
        presupuestoSemanaEuros: null,
      },
      '2027-01-01',
    );

    expect(within(screen.getAllByTestId('monthly_summary_week')[3]).getByText(/En curso/)).toBeInTheDocument();
    expect(screen.getByTestId('monthly_summary_cooked')).toHaveTextContent('Incluye la semana en curso, que aún no ha terminado.');
  });
});
