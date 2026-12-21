import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';
import * as favoritesApi from '@/lib/api/favorites';
import * as monthlySummaryApi from '@/lib/api/monthly-summary';
import * as recipesApi from '@/lib/api/recipes';
import * as userProfileApi from '@/lib/api/user-profile';
import { makeFixtureRecipes } from '@/lib/fixtures/recipe';
import { renderWithProviders, screen } from '@/tests/component-render';
import '@/tests/mocks/next-navigation';

// FRESCO-1078 — /notifications. A real alert (payment failed) comes first, the
// curated notices follow, and a failing read hides its notice instead of breaking
// the page. Only the Supabase client and the data reads are replaced.

void mock.module('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: 'user-1' } }, error: null }) } }),
}));

const { default: NotificationsPage } = await import('./page');

let planSpy: ReturnType<typeof spyOn<typeof userProfileApi, 'getUserPlan'>>;
let failedAtSpy: ReturnType<typeof spyOn<typeof userProfileApi, 'getPaymentFailedAt'>>;
let welcomeSpy: ReturnType<typeof spyOn<typeof userProfileApi, 'getShouldShowWelcomeNotice'>>;
let routesSpy: ReturnType<typeof spyOn<typeof userProfileApi, 'getShouldShowRoutesNotice'>>;
let shoppingSpy: ReturnType<typeof spyOn<typeof userProfileApi, 'getShoppingNotice'>>;
let unmarkedSpy: ReturnType<typeof spyOn<typeof userProfileApi, 'getUnmarkedDishesNotice'>>;
let monthlySummarySpy: ReturnType<typeof spyOn<typeof monthlySummaryApi, 'getMonthlySummaryNotice'>>;
let seenSpy: ReturnType<typeof spyOn<typeof userProfileApi, 'markWelcomeNoticeSeen'>>;
let recipesSeenSpy: ReturnType<typeof spyOn<typeof userProfileApi, 'markNewRecipesSeen'>>;
let latestSpy: ReturnType<typeof spyOn<typeof recipesApi, 'getLatestAvailableRecipes'>>;
let favoritesSpy: ReturnType<typeof spyOn<typeof favoritesApi, 'getFavoriteRecipeIds'>>;
let errorSpy: ReturnType<typeof spyOn<typeof console, 'error'>>;

beforeEach(() => {
  planSpy = spyOn(userProfileApi, 'getUserPlan').mockResolvedValue('free');
  failedAtSpy = spyOn(userProfileApi, 'getPaymentFailedAt').mockResolvedValue(null);
  welcomeSpy = spyOn(userProfileApi, 'getShouldShowWelcomeNotice').mockResolvedValue(false);
  routesSpy = spyOn(userProfileApi, 'getShouldShowRoutesNotice').mockResolvedValue(false);
  shoppingSpy = spyOn(userProfileApi, 'getShoppingNotice').mockResolvedValue(null);
  unmarkedSpy = spyOn(userProfileApi, 'getUnmarkedDishesNotice').mockResolvedValue(null);
  monthlySummarySpy = spyOn(monthlySummaryApi, 'getMonthlySummaryNotice').mockResolvedValue(null);
  seenSpy = spyOn(userProfileApi, 'markWelcomeNoticeSeen').mockResolvedValue(undefined);
  recipesSeenSpy = spyOn(userProfileApi, 'markNewRecipesSeen').mockResolvedValue(undefined);
  latestSpy = spyOn(recipesApi, 'getLatestAvailableRecipes').mockResolvedValue([]);
  favoritesSpy = spyOn(favoritesApi, 'getFavoriteRecipeIds').mockResolvedValue(new Set<string>());
  errorSpy = spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  for (const spy of [planSpy, failedAtSpy, welcomeSpy, routesSpy, shoppingSpy, unmarkedSpy, monthlySummarySpy, seenSpy, recipesSeenSpy, latestSpy, favoritesSpy, errorSpy]) { spy.mockRestore(); }
});

async function renderPage() {
  renderWithProviders(await NotificationsPage());
}

describe('NotificationsPage', () => {
  test('with nothing to say it shows the empty state', async () => {
    await renderPage();
    expect(screen.getByTestId('notifications_empty_state')).toHaveTextContent('Sin notificaciones');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Centro de Avisos');
    expect(screen.getByTestId('notifications_back_link')).toHaveAttribute('href', '/menu');
  });

  test('the welcome card shows once and is marked as seen for this user', async () => {
    welcomeSpy.mockResolvedValue(true);
    await renderPage();
    expect(screen.getByTestId('notifications_welcome_card')).toBeInTheDocument();
    expect(seenSpy).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('notifications_empty_state')).toBeNull();
  });

  test('when marking the welcome as seen fails, the card still shows', async () => {
    welcomeSpy.mockResolvedValue(true);
    seenSpy.mockRejectedValue(new Error('db down'));
    await renderPage();
    expect(screen.getByTestId('notifications_welcome_card')).toBeInTheDocument();
  });

  test('no welcome means nothing is marked as seen', async () => {
    await renderPage();
    expect(seenSpy).not.toHaveBeenCalled();
  });

  // FRESCO-1395: opening the centre turns off the bell dot for the recipes published so far.
  test('opening the page marks the new recipes as seen for this user, whatever else it shows', async () => {
    await renderPage();
    expect(recipesSeenSpy).toHaveBeenCalledTimes(1);
    expect(recipesSeenSpy.mock.calls[0][1]).toBe('user-1');
  });

  test('when marking the new recipes as seen fails, the page still renders', async () => {
    recipesSeenSpy.mockRejectedValue(new Error('db down'));
    await renderPage();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Centro de Avisos');
    expect(errorSpy).toHaveBeenCalledWith('[/notifications] markNewRecipesSeen failed', expect.any(Error));
  });

  test('when the recommendations cannot be read, the new recipes are not marked as seen', async () => {
    latestSpy.mockRejectedValue(new Error('rpc down'));
    await renderPage();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Centro de Avisos');
    expect(recipesSeenSpy).not.toHaveBeenCalled();
  });

  test('the routes notice shows when it is due', async () => {
    routesSpy.mockResolvedValue(true);
    await renderPage();
    expect(screen.getByTestId('notifications_routes_notice')).toBeInTheDocument();
    expect(screen.queryByTestId('notifications_empty_state')).toBeNull();
  });

  // FRESCO-1397: the notice comes from the database, the page only shows what it is given.
  test('the notices that show enter one after another, in order (FRESCO-1451)', async () => {
    welcomeSpy.mockResolvedValue(true);
    routesSpy.mockResolvedValue(true);
    shoppingSpy.mockResolvedValue({ mealPlanId: 'plan-1', semanaIso: '2026-W51' });
    await renderPage();
    const entering = [
      screen.getByTestId('notifications_welcome_card'),
      screen.getByTestId('notifications_routes_notice').closest('[data-list-enter]') as HTMLElement,
      screen.getByTestId('notifications_shopping_notice').closest('[data-list-enter]') as HTMLElement,
    ];
    expect(entering.map(element => element.style.getPropertyValue('--enter-index'))).toEqual(['0', '1', '2']);
  });

  test('the shopping notice shows with a link to the list of its week and replaces the empty state', async () => {
    shoppingSpy.mockResolvedValue({ mealPlanId: 'plan-1', semanaIso: '2026-W51' });
    await renderPage();
    expect(screen.getByTestId('notifications_shopping_notice')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver mi lista' })).toHaveAttribute('href', '/shopping-list?semana=2026-W51');
    expect(screen.queryByTestId('notifications_empty_state')).toBeNull();
  });

  test('without a shopping notice the card is not there', async () => {
    await renderPage();
    expect(screen.queryByTestId('notifications_shopping_notice')).toBeNull();
  });

  test('when the shopping notice cannot be read the card is hidden and the page still renders', async () => {
    shoppingSpy.mockRejectedValue(new Error('rpc down'));
    await renderPage();
    expect(screen.queryByTestId('notifications_shopping_notice')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Centro de Avisos');
    expect(errorSpy).toHaveBeenCalledWith('[/notifications] getShoppingNotice failed, defaulting to hidden', expect.any(Error));
  });

  // FRESCO-1398: same shape as the shopping notice, from last week.
  test('the unmarked dishes notice shows the count and a link to last week of the calendar, and replaces the empty state', async () => {
    unmarkedSpy.mockResolvedValue({ mealPlanId: 'plan-1', semanaIso: '2026-W50', platosSinMarcar: 5 });
    await renderPage();
    expect(screen.getByTestId('notifications_unmarked_dishes_notice')).toBeInTheDocument();
    expect(screen.getByTestId('notifications_unmarked_dishes_notice_text')).toHaveTextContent('Tienes 5 platos de la semana pasada sin marcar.');
    expect(screen.getByRole('link', { name: 'Ver la semana pasada' })).toHaveAttribute('href', '/calendar?semana=2026-W50');
    expect(screen.queryByTestId('notifications_empty_state')).toBeNull();
  });

  test('without an unmarked dishes notice the card is not there', async () => {
    await renderPage();
    expect(screen.queryByTestId('notifications_unmarked_dishes_notice')).toBeNull();
  });

  test('when the unmarked dishes notice cannot be read the card is hidden and the page still renders', async () => {
    unmarkedSpy.mockRejectedValue(new Error('rpc down'));
    await renderPage();
    expect(screen.queryByTestId('notifications_unmarked_dishes_notice')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Centro de Avisos');
    expect(errorSpy).toHaveBeenCalledWith('[/notifications] getUnmarkedDishesNotice failed, defaulting to hidden', expect.any(Error));
  });

  // FRESCO-1399: the monthly summary notice has no close button and links to the month that ended.
  test('the monthly summary notice names the month, links to it, has no close button and replaces the empty state', async () => {
    monthlySummarySpy.mockResolvedValue({ mes: '2026-11' });
    await renderPage();
    expect(screen.getByTestId('notifications_monthly_summary_notice')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Resumen de noviembre' })).toBeInTheDocument();
    expect(screen.getByTestId('notifications_monthly_summary_notice_text')).toHaveTextContent('Tu resumen de noviembre ya está listo.');
    expect(screen.getByTestId('notifications_monthly_summary_notice_link')).toHaveAttribute('href', '/resumen?mes=2026-11');
    expect(screen.queryByRole('button', { name: 'Descartar aviso' })).toBeNull();
    expect(screen.queryByTestId('notifications_empty_state')).toBeNull();
  });

  test('without a monthly summary notice the card is not there', async () => {
    await renderPage();
    expect(screen.queryByTestId('notifications_monthly_summary_notice')).toBeNull();
  });

  test('opening the centre does not clear the monthly summary notice: only opening the summary does', async () => {
    monthlySummarySpy.mockResolvedValue({ mes: '2026-11' });
    await renderPage();
    expect(seenSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('notifications_monthly_summary_notice')).toBeInTheDocument();
  });

  test('when the monthly summary notice cannot be read the card is hidden and the page still renders', async () => {
    monthlySummarySpy.mockRejectedValue(new Error('rpc down'));
    await renderPage();
    expect(screen.queryByTestId('notifications_monthly_summary_notice')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Centro de Avisos');
    expect(errorSpy).toHaveBeenCalledWith('[/notifications] getMonthlySummaryNotice failed, defaulting to hidden', expect.any(Error));
  });

  test('recommended recipes show and replace the empty state, asking for at most 3', async () => {
    latestSpy.mockResolvedValue(makeFixtureRecipes(3));
    await renderPage();
    expect(screen.getByTestId('notifications_recommended_recipes_notice')).toBeInTheDocument();
    expect(screen.queryByTestId('notifications_empty_state')).toBeNull();
    expect(latestSpy.mock.calls[0]?.[1]).toMatchObject({ userId: 'user-1', limit: 3 });
  });

  // FRESCO-405 (Option A): recommendations do NOT exclude recipes the user already favorited.
  test('a favorited recipe still shows among the recommendations, with its heart filled', async () => {
    const recipes = makeFixtureRecipes(3);
    latestSpy.mockResolvedValue(recipes);
    favoritesSpy.mockResolvedValue(new Set([recipes[1].id]));
    await renderPage();

    for (const recipe of recipes) {
      expect(screen.getByText(recipe.nombre)).toBeInTheDocument();
    }
    expect(screen.getAllByLabelText('Quitar de favoritos')).toHaveLength(1);
    expect(screen.getAllByLabelText('Guardar en favoritos')).toHaveLength(2);
    // The query is the same with or without favorites: nothing is handed over to exclude.
    expect(latestSpy.mock.calls[0]?.[1]).toEqual({ userId: 'user-1', limit: 3 });
  });

  test('a Pro user with a failed payment sees the payment alert', async () => {
    planSpy.mockResolvedValue('pro');
    failedAtSpy.mockResolvedValue('2026-11-01T10:00:00.000Z');
    await renderPage();
    expect(screen.getByTestId('notifications_payment_failed_notice')).toBeInTheDocument();
    expect(screen.queryByTestId('notifications_empty_state')).toBeNull();
  });

  test('a free user never sees the payment alert, even with a failed date on record', async () => {
    failedAtSpy.mockResolvedValue('2026-11-01T10:00:00.000Z');
    await renderPage();
    expect(screen.queryByTestId('notifications_payment_failed_notice')).toBeNull();
  });

  test('every failing read falls back to hiding its notice, and the page still renders', async () => {
    const boom = new Error('read failed');
    planSpy.mockRejectedValue(boom);
    failedAtSpy.mockRejectedValue(boom);
    welcomeSpy.mockRejectedValue(boom);
    routesSpy.mockRejectedValue(boom);
    latestSpy.mockRejectedValue(boom);
    favoritesSpy.mockRejectedValue(boom);
    await renderPage();
    expect(screen.getByTestId('notifications_empty_state')).toBeInTheDocument();
    expect(errorSpy).toHaveBeenCalledTimes(6);
  });
});
