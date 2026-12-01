import type { RecipeCardData } from './recipe-card';
import { describe, expect, mock, test } from 'bun:test';
import { renderWithProviders, screen, setupUser } from '@/tests/component-render';

/**
 * `next/image` reads `window.location` during render and pulls the Next
 * image loader — neither is worth booting for a card unit test. A plain
 * `<img>` passthrough keeps the photo-vs-placeholder branch assertion
 * honest without the framework weight. Local to this file; no other
 * component test renders `next/image`.
 */
void mock.module('next/image', () => ({
  default: ({ src, alt }: { src: string, alt: string }) => <img src={src} alt={alt} />,
}));

const { RecipeCard } = await import('./recipe-card');

/**
 * FRESCO-441 — photo-forward recipe card. Pins the photo-vs-placeholder
 * branch, the calmed `h5` title, and the favourite overlay wiring.
 */
const RECIPE: RecipeCardData = {
  id: 'r-1',
  nombre: 'Paella de marisco',
  foto_url: null,
  dieta: null,
  clasificacion: {
    tipo_plato: 'comida',
    categoria: 'arroz',
    cocina: 'española',
    es_contundente: true,
    es_ligero: false,
    es_comfort_food: true,
    apto_tupper: true,
    apto_congelar: false,
  },
  meta: {
    tiempo_prep_min: 15,
    tiempo_coccion_min: 35,
    tiempo_total_min: 50,
    raciones: 4,
    coste_estimado: 'medio',
    dificultad: 'media',
  },
};

describe('RecipeCard', () => {
  test('renders the designed placeholder (not a bare icon) when there is no photo', () => {
    renderWithProviders(<RecipeCard recipe={RECIPE} />);
    expect(screen.getByTestId('recipe_placeholder')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });

  test('renders the real photo when foto_url is set, and drops the placeholder', () => {
    renderWithProviders(<RecipeCard recipe={{ ...RECIPE, foto_url: 'https://example.com/paella.jpg' }} />);
    expect(screen.getByRole('img')).toHaveAttribute('alt', 'Paella de marisco');
    expect(screen.queryByTestId('recipe_placeholder')).toBeNull();
  });

  // FRESCO-1329
  test('shows the category with its accent', () => {
    renderWithProviders(<RecipeCard recipe={{ ...RECIPE, clasificacion: { ...RECIPE.clasificacion!, categoria: 'sandwich' } }} />);
    expect(screen.getByText('sándwich')).toBeInTheDocument();
  });

  test('shows the recipe name as a calm h5 title', () => {
    renderWithProviders(<RecipeCard recipe={RECIPE} />);
    const title = screen.getByRole('heading', { name: 'Paella de marisco' });
    expect(title.className).toContain('text-h5');
    // FRESCO-981: six lines, enough for the longest catalog title on a 320px phone.
    expect(title.className).toContain('line-clamp-6');
    expect(title.className).not.toContain('line-clamp-3');
  });

  test('fires onToggleFavorite from the overlay favourite button', async () => {
    const user = setupUser();
    let toggled = 0;
    // `isFavorite` already true → the click is an un-like, which skips the
    // like-burst path (that path is covered by FRESCO-248's own tests).
    renderWithProviders(<RecipeCard recipe={RECIPE} isFavorite onToggleFavorite={() => { toggled += 1; }} />);

    await user.click(screen.getByRole('button', { name: 'Quitar de favoritos' }));
    expect(toggled).toBe(1);
  });
  test('shows no "añadir al menú" icon unless the surface asks for one (FRESCO-878)', () => {
    renderWithProviders(<RecipeCard recipe={RECIPE} />);
    expect(screen.queryByTestId('recipe_card_add_to_menu_button')).toBeNull();
  });

  test('the "añadir al menú" icon fires onAddToMenu without toggling the favourite (FRESCO-878)', async () => {
    const user = setupUser();
    let added = 0;
    let toggled = 0;
    renderWithProviders(
      <RecipeCard
        recipe={RECIPE}
        isFavorite
        onToggleFavorite={() => { toggled += 1; }}
        onAddToMenu={() => { added += 1; }}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Añadir al menú' }));
    expect(added).toBe(1);
    expect(toggled).toBe(0);
  });

  // regression.feature, "dificultad y coste humanizados": the card shows the cost label, not the raw enum.
  test('shows the cost as "muy bajo", never the raw muy_bajo enum value', () => {
    renderWithProviders(<RecipeCard recipe={{ ...RECIPE, meta: { ...RECIPE.meta!, coste_estimado: 'muy_bajo' } }} />);

    expect(screen.getByText(/muy bajo/)).toBeInTheDocument();
    expect(screen.queryByText(/muy_bajo/)).toBeNull();
  });
});
