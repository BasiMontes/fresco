import { describe, expect, test } from 'bun:test';
import { makeFixtureRecipes } from '@/lib/fixtures/recipe';
import { renderWithProviders, screen } from '@/tests/component-render';
import { LatestRecipesSection } from './latest-recipes-section';

// FRESCO-1451 — the strip of new recipes on /menu: it renders nothing when empty, and its cards enter one after another.

describe('LatestRecipesSection', () => {
  test('renders nothing when there are no recipes', () => {
    renderWithProviders(<LatestRecipesSection recipes={[]} favoriteRecipeIds={new Set()} />);
    expect(screen.queryByTestId('latest_recipes_section')).toBeNull();
  });

  test('each card links to its recipe and enters one after another, capped so the tail is not held back', () => {
    const recipes = makeFixtureRecipes(10);
    renderWithProviders(<LatestRecipesSection recipes={recipes} favoriteRecipeIds={new Set()} />);

    const cards = screen.getAllByRole('link').filter(link => link.getAttribute('href')?.startsWith('/recipes/'));
    expect(cards).toHaveLength(10);
    expect(cards.every(card => card.hasAttribute('data-list-enter'))).toBe(true);
    expect(cards.map(card => card.style.getPropertyValue('--enter-index'))).toEqual(
      ['0', '1', '2', '3', '4', '5', '6', '7', '8', '8'],
    );
  });
});
