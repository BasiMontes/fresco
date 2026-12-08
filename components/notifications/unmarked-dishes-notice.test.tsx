import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import * as userProfileClient from '@/lib/client-api/user-profile';
import { renderWithProviders, screen, setupUser } from '@/tests/component-render';
import { UnmarkedDishesNotice } from './unmarked-dishes-notice';

/**
 * FRESCO-1398 — the "Platos sin marcar" card: the count in the person's words, a link to last week of the
 * calendar, a close button that remembers the week, a hit area that clears the WCAG 2.2 SC 2.5.8 minimum, and a
 * title one level under the page h1.
 */

let dismissSpy: ReturnType<typeof spyOn<typeof userProfileClient, 'dismissUnmarkedDishesNotice'>>;

beforeEach(() => {
  dismissSpy = spyOn(userProfileClient, 'dismissUnmarkedDishesNotice').mockResolvedValue(undefined);
});

afterEach(() => {
  dismissSpy.mockRestore();
});

describe('UnmarkedDishesNotice', () => {
  test('says how many dishes of last week are unmarked', () => {
    renderWithProviders(<UnmarkedDishesNotice semanaIso="2026-W50" platosSinMarcar={5} />);

    expect(screen.getByText('Tienes 5 platos de la semana pasada sin marcar.')).toBeInTheDocument();
  });

  test('uses the singular for a single dish', () => {
    renderWithProviders(<UnmarkedDishesNotice semanaIso="2026-W50" platosSinMarcar={1} />);

    expect(screen.getByText('Tienes 1 plato de la semana pasada sin marcar.')).toBeInTheDocument();
  });

  test('"Ver la semana pasada" opens that week of the calendar', () => {
    renderWithProviders(<UnmarkedDishesNotice semanaIso="2026-W50" platosSinMarcar={5} />);

    expect(screen.getByRole('link', { name: 'Ver la semana pasada' })).toHaveAttribute('href', '/calendar?semana=2026-W50');
  });

  test('card title is an h2 (no jump from the page h1)', () => {
    renderWithProviders(<UnmarkedDishesNotice semanaIso="2026-W50" platosSinMarcar={5} />);

    expect(screen.getByRole('heading', { name: 'Platos sin marcar', level: 2 })).toBeInTheDocument();
  });

  test('closing hides the card and remembers that week', async () => {
    renderWithProviders(<UnmarkedDishesNotice semanaIso="2026-W50" platosSinMarcar={5} />);

    await setupUser().click(screen.getByTestId('notifications_unmarked_dishes_notice_dismiss'));

    expect(screen.queryByTestId('notifications_unmarked_dishes_notice')).not.toBeInTheDocument();
    expect(dismissSpy).toHaveBeenCalledWith({ semanaIso: '2026-W50' });
  });

  test('a failed write still hides the card and is logged', async () => {
    const errorSpy = spyOn(console, 'error').mockImplementation(() => {});
    dismissSpy.mockRejectedValue(new Error('offline'));
    renderWithProviders(<UnmarkedDishesNotice semanaIso="2026-W50" platosSinMarcar={5} />);

    await setupUser().click(screen.getByTestId('notifications_unmarked_dishes_notice_dismiss'));

    expect(screen.queryByTestId('notifications_unmarked_dishes_notice')).not.toBeInTheDocument();
    await Promise.resolve();
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  test('close button has a padded hit area of at least 24px', () => {
    renderWithProviders(<UnmarkedDishesNotice semanaIso="2026-W50" platosSinMarcar={5} />);

    const dismiss = screen.getByTestId('notifications_unmarked_dishes_notice_dismiss');
    expect(dismiss).toHaveClass('p-2');
    expect(dismiss).toHaveClass('-m-2');
  });
});
