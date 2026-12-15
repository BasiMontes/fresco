import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';
import { renderWithProviders, screen, setupUser, waitFor } from '@/tests/component-render';
import { routerMock } from '@/tests/mocks/next-navigation';

/**
 * FRESCO-1010 — the banner of a stale shopping list: it says the menu changed, and "Actualizar lista" asks
 * `generate-shopping-list` to rebuild THIS plan's list (refresh mode), then re-reads the page.
 */

void mock.module('@/lib/supabase/client', () => ({
  createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'token-1' } } }) } }),
}));

const { ShoppingListStaleBanner } = await import('./shopping-list-stale-banner');

let fetchSpy: ReturnType<typeof spyOn>;

beforeEach(() => {
  routerMock.refresh.mockClear();
  fetchSpy = spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ shopping_list_id: 'l1', pasillos: [], resumen: {} }), { status: 200 }));
});

afterEach(() => {
  fetchSpy.mockRestore();
});

describe('ShoppingListStaleBanner', () => {
  test('says the menu changed and what the refresh keeps, unchecks and removes', () => {
    renderWithProviders(<ShoppingListStaleBanner mealPlanId="plan-1" />);

    const banner = screen.getByTestId('shopping_list_stale_banner');
    expect(banner).toHaveTextContent('Tu menú o tu hogar han cambiado');
    // FRESCO-1416: the only way to add an item is "Sugerencias para ti", and only the menu removes one; the notice names both.
    expect(banner).toHaveTextContent('Lo que añadiste desde «Sugerencias para ti» se queda');
    // FRESCO-1412: the kept mark follows the quantity the list showed, not what was bought; the notice says so.
    expect(banner).toHaveTextContent('Lo comprado sigue marcado mientras lo que hace falta ahora no supere la cantidad que ponía la lista antes de actualizarla (no sabemos cuánto compraste de verdad); si hace falta más, volverá a salir sin marcar y con la cantidad total que hace falta, no solo con la diferencia');
    expect(banner).toHaveTextContent('Lo que tu menú ya no necesite desaparecerá');
  });

  test('"Actualizar lista" asks for a refresh of that plan and re-reads the page', async () => {
    const user = setupUser();
    renderWithProviders(<ShoppingListStaleBanner mealPlanId="plan-1" />);

    await user.click(screen.getByTestId('shopping_list_refresh_button'));

    await waitFor(() => expect(routerMock.refresh).toHaveBeenCalledTimes(1));
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('generate-shopping-list');
    expect(JSON.parse(init.body as string)).toEqual({ meal_plan_id: 'plan-1', refresh: true });
  });

  test('a refresh that times out says it is taking longer than usual (FRESCO-1249)', async () => {
    const edgeFunctions = await import('@/lib/api/edge-functions');
    const generateSpy = spyOn(edgeFunctions, 'generateShoppingList').mockRejectedValue(new edgeFunctions.EdgeFunctionTimeoutError('generate-shopping-list', 15_000));
    const original = console.error;
    console.error = () => {};
    try {
      const user = setupUser();
      renderWithProviders(<ShoppingListStaleBanner mealPlanId="plan-1" />);

      await user.click(screen.getByTestId('shopping_list_refresh_button'));

      expect(await screen.findByTestId('shopping_list_refresh_error_message')).toHaveTextContent('Está tardando más de lo normal. Inténtalo de nuevo.');
      expect(routerMock.refresh).not.toHaveBeenCalled();
    }
    finally {
      console.error = original;
      generateSpy.mockRestore();
    }
  });

  test('a failed refresh says so, does not re-read the page and lets the person try again', async () => {
    fetchSpy.mockResolvedValue(new Response(JSON.stringify({ error: 'boom' }), { status: 500 }));
    const original = console.error;
    console.error = () => {};
    try {
      const user = setupUser();
      renderWithProviders(<ShoppingListStaleBanner mealPlanId="plan-1" />);

      await user.click(screen.getByTestId('shopping_list_refresh_button'));

      expect(await screen.findByTestId('shopping_list_refresh_error_message')).toBeInTheDocument();
      expect(routerMock.refresh).not.toHaveBeenCalled();
      expect(screen.getByTestId('shopping_list_refresh_button')).toBeEnabled();
    }
    finally {
      console.error = original;
    }
  });
});
