import type { MenuSemanalPersistido } from '@/lib/api/meal-plan';
import { describe, expect, test } from 'bun:test';
import { makeFixtureWeekGrid } from '@/lib/fixtures/recipe';
import { renderWithProviders, screen } from '@/tests/component-render';
import { MenuTodaysMeals } from './menu-todays-meals';

// FRESCO-1078 — today's row of /menu. A slot shows its recipe, or "Sin receta" when nothing
// safe fit; a meal excluded that day has no column at all (FRESCO-1338). Only the data is
// built; the cards are real.

function makePlan(edit: (plan: MenuSemanalPersistido) => void = () => {}): MenuSemanalPersistido {
  const grid = makeFixtureWeekGrid();
  const plan = { mealPlanId: 'plan1', semanaIso: '2026-W45', ...grid, advertencias: [], explicacionAprendizaje: null } as MenuSemanalPersistido;
  edit(plan);
  return plan;
}

// 2026-W45 starts on Monday 2026-11-02; the default "today" is that Monday.
const MONDAY = '2026-11-02';
const render = (plan: MenuSemanalPersistido, favoriteIds = new Set<string>(), hoyIso = MONDAY) =>
  renderWithProviders(<MenuTodaysMeals plan={plan} favoriteIds={favoriteIds} mondayIso={MONDAY} hoyIso={hoyIso} />);

type Dia = keyof MenuSemanalPersistido['menu'];
const exclude = (plan: MenuSemanalPersistido, dia: Dia, ...slots: ('desayuno' | 'comida' | 'cena')[]) => {
  for (const slot of slots) {
    plan.menu[dia][slot] = null;
    plan.estados[dia][slot] = 'excluida';
  }
};
const columns = () => screen.queryAllByText(/^(desayuno|comida|cena)$/).map(n => n.textContent);

describe('MenuTodaysMeals', () => {
  test('it shows the three meals in order, each a link to its recipe', () => {
    render(makePlan());
    expect(columns()).toEqual(['desayuno', 'comida', 'cena']);
    const links = screen.getAllByRole('link').map(l => l.getAttribute('href'));
    expect(links).toEqual([
      '/recipes/fixture-lunes-desayuno?from=menu',
      '/recipes/fixture-lunes-comida?from=menu',
      '/recipes/fixture-lunes-cena?from=menu',
    ]);
  });

  test('the meals enter one after another (FRESCO-1451)', () => {
    render(makePlan());
    const entering = ['desayuno', 'comida', 'cena'].map(slot => screen.getByText(slot).parentElement as HTMLElement);
    expect(entering.map(column => column.hasAttribute('data-list-enter'))).toEqual([true, true, true]);
    expect(entering.map(column => column.style.getPropertyValue('--enter-index'))).toEqual(['0', '1', '2']);
  });

  test('has an accessible heading for the section', () => {
    render(makePlan());
    expect(screen.getByRole('heading', { level: 2, name: 'Menú de hoy por comida' })).toBeInTheDocument();
  });

  // FRESCO-1338: an empty card the size of a recipe read as a failed load.
  test('a meal excluded that day has no column, whatever the rest of the week plans', () => {
    render(makePlan(plan => exclude(plan, 'lunes', 'cena')));
    expect(columns()).toEqual(['desayuno', 'comida']);
    expect(screen.queryByText('Sin planificar')).toBeNull();
    expect(screen.queryByTestId('menu_slot_cena_sin_receta')).toBeNull();
  });

  test('a slot with no safe recipe says "Sin receta"', () => {
    render(makePlan((plan) => { plan.menu.lunes.comida = null; }));
    expect(screen.getByTestId('menu_slot_comida_sin_receta')).toHaveTextContent('Sin receta');
    expect(screen.queryByTestId('menu_slot_comida_excluida')).toBeNull();
  });

  // FRESCO-1171 — it used to show Monday's meals every day of the week.
  test('on a Tuesday it shows Tuesday\'s recipes, not Monday\'s', () => {
    render(makePlan(), new Set(), '2026-11-03');
    const links = screen.getAllByRole('link').map(l => l.getAttribute('href'));
    expect(links).toEqual([
      '/recipes/fixture-martes-desayuno?from=menu',
      '/recipes/fixture-martes-comida?from=menu',
      '/recipes/fixture-martes-cena?from=menu',
    ]);
    expect(screen.queryByTestId('menu_todays_meals_next_day')).toBeNull();
  });

  test('a day the user excluded is judged by its own state, not Monday\'s', () => {
    render(makePlan(plan => exclude(plan, 'martes', 'cena')), new Set(), '2026-11-03');
    expect(columns()).toEqual(['desayuno', 'comida']);
  });

  test('when today has no recipes it shows the next day with recipes and names it', () => {
    render(makePlan(plan => exclude(plan, 'martes', 'desayuno', 'comida', 'cena')), new Set(), '2026-11-03');
    expect(screen.getByTestId('menu_todays_meals_next_day')).toHaveTextContent('miércoles');
    expect(screen.getAllByRole('link')[0]).toHaveAttribute('href', '/recipes/fixture-miercoles-desayuno?from=menu');
  });

  test('on the last day of the week with nothing planned it says so instead of an empty row', () => {
    render(makePlan(plan => exclude(plan, 'domingo', 'desayuno', 'comida', 'cena')), new Set(), '2026-11-08');
    expect(screen.getByTestId('menu_todays_meals_empty')).toHaveTextContent('Hoy no hay platos en tu menú.');
    expect(columns()).toEqual([]);
  });
});
