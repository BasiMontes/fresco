import { describe, expect, test } from 'bun:test';
import { fireEvent, renderWithProviders, screen } from '@/tests/component-render';
import '@/tests/mocks/next-image';

// `next/image` is stubbed by the shared `tests/mocks/next-image.tsx` (FRESCO-1366), which keeps `className`.

const { RecipeCardMedia } = await import('./recipe-card-media');

/**
 * FRESCO-447 — every recipe photo surface crops to the same `aspect-4/3`
 * and carries the single `.recipe-photo` grade; the no-photo placeholder does
 * NOT get the grade (it is a designed gradient).
 */
describe('RecipeCardMedia', () => {
  test('real photo: 4/3 container, cover fit, and the shared .recipe-photo grade', () => {
    const { container } = renderWithProviders(
      <RecipeCardMedia fotoUrl="https://example.com/paella.jpg" nombre="Paella" categoria="arroz" />,
    );

    expect(container.firstElementChild?.className).toContain('aspect-4/3');

    const img = screen.getByRole('img');
    expect(img.className).toContain('recipe-photo');
    expect(img.className).toContain('object-cover');
    expect(screen.queryByTestId('recipe_placeholder')).toBeNull();
  });

  // FRESCO-1419: a photo whose URL fails to load used to leave the alt text spilling over the card and the controls on it.
  test('a photo that fails to load falls back to the placeholder and keeps the overlay', () => {
    renderWithProviders(
      <RecipeCardMedia
        fotoUrl="https://example.com/rota.jpg"
        nombre="Paella"
        categoria="arroz"
        overlay={<button type="button">Arrastrar</button>}
      />,
    );

    fireEvent.error(screen.getByRole('img'));

    expect(screen.getByTestId('recipe_placeholder')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByRole('button', { name: 'Arrastrar' })).toBeInTheDocument();
  });

  test('the failure belongs to that URL: the same card with another URL tries the new photo', () => {
    const { rerender } = renderWithProviders(
      <RecipeCardMedia fotoUrl="https://example.com/rota.jpg" nombre="Paella" categoria="arroz" />,
    );
    fireEvent.error(screen.getByRole('img'));
    expect(screen.queryByRole('img')).toBeNull();

    rerender(<RecipeCardMedia fotoUrl="https://example.com/buena.jpg" nombre="Paella" categoria="arroz" />);

    expect(screen.getByRole('img').getAttribute('src')).toBe('https://example.com/buena.jpg');
    expect(screen.queryByTestId('recipe_placeholder')).toBeNull();
  });

  test('no photo: designed placeholder, no image, no grade class', () => {
    renderWithProviders(<RecipeCardMedia fotoUrl={null} nombre="Paella" categoria="arroz" />);

    const placeholder = screen.getByTestId('recipe_placeholder');
    expect(placeholder).toBeInTheDocument();
    expect(placeholder.className).not.toContain('recipe-photo');
    expect(screen.queryByRole('img')).toBeNull();
  });
});
