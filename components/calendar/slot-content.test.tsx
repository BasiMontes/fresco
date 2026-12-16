import type { Recipe } from '@schemas';
import { describe, expect, test } from 'bun:test';
import { renderWithProviders, screen } from '@/tests/component-render';
import { SlotContent } from './slot-content';

/** FRESCO-968 (UX-27) — a slot's recipe title is an h2, one level under `/calendar`'s h1. */

describe('SlotContent', () => {
  test('renders the recipe name as an h2', () => {
    const recipe = { nombre: 'Lentejas estofadas', clasificacion: null, dieta: {} } as unknown as Recipe;
    renderWithProviders(<SlotContent dia="lunes" tipo="comida" recipe={recipe} estado="pendiente" />);

    expect(screen.getByRole('heading', { name: 'Lentejas estofadas', level: 2 })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
  });

  // FRESCO-981 — a long catalog title (up to 66 characters, 6 lines on a 320px phone)
  // is shown in full; the clamp is only a guard against a pathological name.
  test('lets the title use up to six lines, and keeps the struck-through style when discarded', () => {
    const recipe = { nombre: 'Berenjena rellena de levadura nutricional con semillas de calabaza', clasificacion: null, dieta: {} } as unknown as Recipe;
    renderWithProviders(<SlotContent dia="lunes" tipo="comida" recipe={recipe} estado="descartada" />);

    const title = screen.getByRole('heading', { level: 2 });

    expect(title).toHaveClass('line-clamp-6');
    expect(title).not.toHaveClass('line-clamp-3');
    expect(title).toHaveClass('line-through');
  });

  // FRESCO-1312/QAFRESCO-5: `excluida` also covers the days already past, so the label
  // does not attribute the empty cell to the person.
  test('an excluded empty slot reads "Sin planificar"', () => {
    renderWithProviders(<SlotContent dia="lunes" tipo="comida" recipe={null} estado="excluida" />);

    const label = screen.getByTestId('calendar_slot_lunes_comida_excluida');

    expect(label).toHaveTextContent('Sin planificar');
    expect(label).not.toHaveTextContent('por ti');
  });

  // FRESCO-1329
  test('shows the category with its accent', () => {
    const recipe = { nombre: 'Yogur con fruta', clasificacion: { categoria: 'lacteos' }, dieta: {} } as unknown as Recipe;
    renderWithProviders(<SlotContent dia="lunes" tipo="comida" recipe={recipe} estado="pendiente" />);

    expect(screen.getByText('lácteos')).toBeInTheDocument();
  });

  // FRESCO-1419: a recipe with no category (read as the empty string at the jsonb boundary) keeps its title and a neutral
  // dash in the kicker; it is never drawn as an empty slot.
  test('a recipe with no category shows its title and a neutral dash, not "Sin receta"', () => {
    const recipe = { nombre: 'Risotto de setas', clasificacion: { categoria: '' }, dieta: {} } as unknown as Recipe;
    renderWithProviders(<SlotContent dia="lunes" tipo="comida" recipe={recipe} estado="pendiente" />);

    expect(screen.getByRole('heading', { name: 'Risotto de setas', level: 2 })).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('Sin receta')).toBeNull();
  });

  test('an open empty slot keeps reading "Sin receta"', () => {
    renderWithProviders(<SlotContent dia="lunes" tipo="comida" recipe={null} estado="pendiente" />);

    expect(screen.getByTestId('calendar_slot_lunes_comida_sin_receta')).toHaveTextContent('Sin receta');
  });
});
