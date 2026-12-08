import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import * as userProfileClient from '@/lib/client-api/user-profile';
import { renderWithProviders, screen, setupUser } from '@/tests/component-render';
import { ShoppingNotice } from './shopping-notice';

/**
 * FRESCO-1397 — the "Hacer la compra" card: a link to the list of THAT week, a close button that remembers the
 * week, a hit area that clears the WCAG 2.2 SC 2.5.8 minimum, and a title one level under the page h1.
 */

let dismissSpy: ReturnType<typeof spyOn<typeof userProfileClient, 'dismissShoppingNotice'>>;

beforeEach(() => {
  dismissSpy = spyOn(userProfileClient, 'dismissShoppingNotice').mockResolvedValue(undefined);
});

afterEach(() => {
  dismissSpy.mockRestore();
});

describe('ShoppingNotice', () => {
  test('"Ver mi lista" opens the shopping list of the notice week', () => {
    renderWithProviders(<ShoppingNotice semanaIso="2026-W51" />);

    expect(screen.getByRole('link', { name: 'Ver mi lista' })).toHaveAttribute('href', '/shopping-list?semana=2026-W51');
  });

  test('card title is an h2 (no jump from the page h1)', () => {
    renderWithProviders(<ShoppingNotice semanaIso="2026-W51" />);

    expect(screen.getByRole('heading', { name: 'Hacer la compra', level: 2 })).toBeInTheDocument();
  });

  test('closing hides the card and remembers that week', async () => {
    renderWithProviders(<ShoppingNotice semanaIso="2026-W51" />);

    await setupUser().click(screen.getByTestId('notifications_shopping_notice_dismiss'));

    expect(screen.queryByTestId('notifications_shopping_notice')).not.toBeInTheDocument();
    expect(dismissSpy).toHaveBeenCalledWith({ semanaIso: '2026-W51' });
  });

  test('a failed write still hides the card and is logged', async () => {
    const errorSpy = spyOn(console, 'error').mockImplementation(() => {});
    dismissSpy.mockRejectedValue(new Error('offline'));
    renderWithProviders(<ShoppingNotice semanaIso="2026-W51" />);

    await setupUser().click(screen.getByTestId('notifications_shopping_notice_dismiss'));

    expect(screen.queryByTestId('notifications_shopping_notice')).not.toBeInTheDocument();
    await Promise.resolve();
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  test('close button has a padded hit area of at least 24px', () => {
    renderWithProviders(<ShoppingNotice semanaIso="2026-W51" />);

    const dismiss = screen.getByTestId('notifications_shopping_notice_dismiss');
    expect(dismiss).toHaveClass('p-2');
    expect(dismiss).toHaveClass('-m-2');
  });
});
