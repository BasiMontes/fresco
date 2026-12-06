import type { TestUser } from '../test-user-factory';
import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { normalizeNombre } from '../../lib/text/normalize-nombre';
import { test } from '../fixtures';
import { loginToApp, restHeaders } from '../test-helpers';
import { generateCurrentWeekPlan, seedShoppingListForCurrentPlan } from '../test-user-factory';

/**
 * Step definitions for `.context/qa/regression.feature` — @lista-compra,
 * STORY-FRESCO-13.
 *
 * No network mocking here, unlike @registro (signup). The whole flow hits
 * the real backend (real Supabase writes; the shopping-list generation is
 * fully deterministic — consolidation + a static aisle map, no LLM, see
 * `supabase/functions/generate-shopping-list/index.ts`).
 *
 * FRESCO-367 (A4-H10): `/shopping-list` now generates the list AUTOMATICALLY
 * on the first visit (server-side, `ensureShoppingListForPlan`) — there is no
 * manual "Generar" step in the happy path anymore. `ShoppingListGenerator`
 * (the button) only renders as a fallback if that lazy generation failed, so
 * these steps just navigate and wait for the list to appear.
 *
 * FRESCO-308: each scenario creates its own throwaway user via
 * `testUserFactory` (`tests/test-user-factory.ts`) and generates that user's
 * own real current-week menu first — no shared account to reset.
 */

const { Given, When, Then } = createBdd(test);

async function seedMenuAndLoginToShoppingList(
  page: import('@playwright/test').Page,
  request: import('@playwright/test').APIRequestContext,
  testUserFactory: () => Promise<TestUser>,
  opts: { seedList?: boolean, openList?: boolean } = {},
): Promise<TestUser> {
  const testUser = await testUserFactory();
  await generateCurrentWeekPlan(request, testUser);
  // Scenarios that only need "a list exists" seed it via the API here, so
  // they don't wait on the UI's automatic first-visit generation (FRESCO-367)
  // — that path has its own dedicated scenario.
  if (opts.seedList) {
    await seedShoppingListForCurrentPlan(request, testUser);
  }

  await loginToApp(page, testUser);
  // FRESCO-852: a scenario whose own `When` opens the list stays on `/menu`.
  // Navigating here too mounted the auto-generating list twice (two overlapping
  // generation calls for one plan), the race that made the first-visit scenario
  // flaky.
  if (opts.openList !== false) {
    await page.goto('/shopping-list');
  }
  return testUser;
}

Given(/^que el usuario tiene un menú semanal generado$/, async ({ page, request, testUserFactory }) => {
  await seedMenuAndLoginToShoppingList(page, request, testUserFactory, { openList: false });
});

When(/^abre la lista de la compra$/, async ({ page }) => {
  await page.goto('/shopping-list');
  // FRESCO-367: no button — the list generates automatically on this visit
  // (client-side, on mount). Deterministic (no LLM) but a generous timeout
  // for a cold CI Edge Function + the one-time consolidation write.
  await expect(page.getByTestId('shopping_list_item_0_0')).toBeVisible({ timeout: 90_000 });
});

Then(/^el sistema consolida los ingredientes y los clasifica por pasillo$/, async ({ page }) => {
  // A real, non-empty aisle heading rendered — proves real classification
  // happened, not just an empty shell.
  // .first(): a real generation typically fills several aisles at once
  // (found live) — any one of them being visible proves real classification
  // happened, no need to match exactly one.
  await expect(page.getByText(/Frutas y verduras|Carnes y aves|Pescados y mariscos/).first()).toBeVisible();
});

Then(/^ve un resumen con el total de productos y el coste estimado$/, async ({ page }) => {
  // Two separate assertions, not one combined regex — FRESCO-191's visual
  // pass (2026-08-13) split "X productos · estimado Y-Z EUR" into a
  // pendientes count and a "Total estimado" figure in separate DOM nodes
  // (Resumen card), so a single cross-node text match no longer applies.
  await expect(page.getByText(/\d+ artículos? pendientes?/)).toBeVisible();
  // FRESCO-1172: the total is the sum of the rows that print a price (not the
  // whole-menu figure `/menu` shows), rendered as one `88,36€` with a comma
  // decimal and a trailing `€` (`formatPrecio`), no longer a `min–max€` range.
  await expect(page.getByTestId('shopping_list_summary_total')).toHaveText(/^\d+(,\d+)?€$/);
});

Given(/^que el usuario tiene una lista de la compra generada$/, async ({ page, request, testUserFactory }) => {
  await seedMenuAndLoginToShoppingList(page, request, testUserFactory, { seedList: true });
  await expect(page.getByTestId('shopping_list_item_0_0')).toBeVisible({ timeout: 30_000 });
});

When(/^marca un producto como comprado$/, async ({ page }) => {
  // FRESCO-1336: the box shows checked before `jsonb_set_comprado` answers, and a later reload cuts the write.
  const saved = page.waitForResponse(res => res.url().includes('/rest/v1/rpc/jsonb_set_comprado') && res.request().method() === 'POST');
  await page.getByTestId('shopping_list_item_0_0').check();
  const response = await saved;
  expect(response.ok(), `jsonb_set_comprado answered ${response.status()}: the bought mark was not saved`).toBe(true);
});

Then(/^el producto se muestra visualmente como comprado$/, async ({ page }) => {
  await expect(page.getByTestId('shopping_list_item_0_0')).toBeChecked();
});

// ── Sin conexión (FRESCO-1014, A7-UI-10) ────────────────────────────────────

When(/^se queda sin conexión y marca un producto como comprado$/, async ({ page }) => {
  await page.context().setOffline(true);
  await page.getByTestId('shopping_list_item_0_0').check();
});

Then(/^el producto sigue marcado y ve un aviso visible de que se guardará al volver la señal$/, async ({ page }) => {
  await expect(page.getByTestId('shopping_list_item_0_0')).toBeChecked();
  const alert = page.getByRole('alert').filter({ hasText: 'Sin conexión' });
  await expect(alert).toBeVisible();
  await expect(alert).toBeInViewport();
});

Then(/^al recuperar la conexión el aviso desaparece$/, async ({ page }) => {
  await page.context().setOffline(false);
  // The browser fires `online`; the queued tick is sent and the notice goes.
  await expect(page.getByRole('alert').filter({ hasText: 'Sin conexión' })).toHaveCount(0, { timeout: 15_000 });
  await expect(page.getByTestId('shopping_list_item_0_0')).toBeChecked();
});

// ── Precio por producto (FRESCO-191, segunda vuelta) ────────────────────────

Then(/^cada producto muestra su cantidad, unidad y precio estimado$/, async ({ page }) => {
  // Real deterministic price (aisle-pricing.ts), same format the app uses
  // elsewhere ("2,80€" — comma decimal, no space, per recipe-card.tsx).
  await expect(page.getByText(/\d+(,\d+)? \S+ · \d+,\d{2}€/).first()).toBeVisible();
});

Then(/^el precio se conserva la próxima vez que abre la lista$/, async ({ page }) => {
  await page.reload();
  await expect(page.getByText(/\d+(,\d+)? \S+ · \d+,\d{2}€/).first()).toBeVisible();
});

// ── Compra realizada (FRESCO-191, QA rework; copy per FRESCO-215) ──────────

Given(/^que el usuario tiene una lista de la compra generada con un producto marcado como comprado$/, async ({ page, request, testUserFactory }) => {
  await seedMenuAndLoginToShoppingList(page, request, testUserFactory, { seedList: true });
  await expect(page.getByTestId('shopping_list_item_0_0')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('shopping_list_item_0_0').check();
  await expect(page.getByTestId('shopping_list_item_0_0')).toBeChecked();
});

When(/^pulsa "Compra realizada" y cierra el recibo$/, async ({ page }) => {
  // db2899c / FRESCO-450: "Compra realizada" no borra al instante — abre el
  // ReceiptTicket. Cerrarlo ("Listo") es lo que dispara `jsonb_clear_comprados`
  // y retira los items comprados. Son dos pasos, no uno.
  await page.getByTestId('shopping_list_clear_comprados_button').click();
  await expect(page.getByTestId('receipt_ticket_dialog')).toBeVisible();
  await page.getByTestId('receipt_ticket_done_button').click();
  await expect(page.getByTestId('receipt_ticket_dialog')).toHaveCount(0);
});

Then(/^los productos comprados desaparecen de la lista$/, async ({ page }) => {
  // Se eliminan (no se desmarcan), así que no queda ningún checkbox marcado
  // en toda la lista.
  await expect(
    page.locator('main input[type="checkbox"][data-testid^="shopping_list_item_"]:checked'),
  ).toHaveCount(0);
});

Then(/^el botón "Compra realizada" desaparece$/, async ({ page }) => {
  await expect(page.getByTestId('shopping_list_clear_comprados_button')).toHaveCount(0);
});

// ── Todo comprado (FRESCO-842) ───────────────────────────────────────────────

When(/^marca todos los productos como comprados y cierra el recibo$/, async ({ page }) => {
  const items = page.locator('main input[type="checkbox"][data-testid^="shopping_list_item_"]');
  await expect(items.first()).toBeVisible({ timeout: 30_000 });
  const total = await items.count();
  for (let i = 0; i < total; i++) {
    await items.nth(i).check();
  }
  await expect(page.locator('main input[type="checkbox"][data-testid^="shopping_list_item_"]:not(:checked)')).toHaveCount(0);
  await page.getByTestId('shopping_list_clear_comprados_button').click();
  await expect(page.getByTestId('receipt_ticket_dialog')).toBeVisible();
  await page.getByTestId('receipt_ticket_done_button').click();
  await expect(page.getByTestId('receipt_ticket_dialog')).toHaveCount(0);
});

Then(/^ve que ha comprado todo lo de la semana$/, async ({ page }) => {
  await expect(page.getByTestId('shopping_list_all_bought')).toContainText('Has comprado todo lo de esta semana.');
});

Then(/^puede ir a su menú, a las recetas y al calendario$/, async ({ page }) => {
  const state = page.getByTestId('shopping_list_all_bought');
  await expect(state.getByRole('link', { name: 'Ver mi menú' })).toHaveAttribute('href', '/menu');
  await expect(state.getByRole('link', { name: 'Ver las recetas' })).toHaveAttribute('href', '/recipes');
  await expect(state.getByRole('link', { name: 'Ver el calendario' })).toHaveAttribute('href', '/calendar');
});

// ── Sugerencias basadas en favoritos (FRESCO-194) ───────────────────────────

Given(
  /^que el usuario tiene una lista de la compra generada y una receta favorita con un ingrediente que no está en la lista$/,
  async ({ page, request, testUserFactory }) => {
    const testUser = await seedMenuAndLoginToShoppingList(page, request, testUserFactory, { seedList: true });
    await expect(page.getByTestId('shopping_list_item_0_0')).toBeVisible({ timeout: 30_000 });

    const headers = restHeaders(testUser.accessToken);
    const userId = testUser.id;

    // Real ingredient names already on the just-generated list, normalized
    // the same way get-shopping-list-suggestions excludes against.
    const listRes = await request.get(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/shopping_lists?user_id=eq.${userId}&select=items`,
      { headers },
    );
    const [list] = await listRes.json() as { items: { items: { nombre: string }[] }[] }[];
    const enLista = new Set(
      list.items.flatMap(pasillo => pasillo.items.map(item => normalizeNombre(item.nombre))),
    );

    // A real catalog recipe whose ingredientes_principales are ENTIRELY
    // disjoint from the just-generated list — guarantees the suggestion
    // carousel has something to show, deterministically, instead of hoping
    // a fixed recipe id happens not to overlap this run's random menu.
    // Active recipes only: get-shopping-list-suggestions keeps the favourites that pass
    // filter_allowed_recipe_ids, which drops inactive ones, so an inactive pick (the seed has some, such as
    // "Ensalada de atun") leaves the carousel empty whenever the random menu happens to be disjoint from it.
    const recipesRes = await request.get(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/recipes?select=id,ingredientes_principales&activo=eq.true&limit=200`,
      { headers },
    );
    const recipes = await recipesRes.json() as { id: string, ingredientes_principales: string[] | null }[];
    const disjointRecipe = recipes.find(r =>
      (r.ingredientes_principales ?? []).length > 0
      && r.ingredientes_principales!.every(ingrediente => !enLista.has(normalizeNombre(ingrediente))));
    if (!disjointRecipe) {
      throw new Error('No se encontró ninguna receta del catálogo con ingredientes fuera de la lista generada — no se pudo sembrar el fixture.');
    }

    // Belt-and-braces: this is a brand-new factory user with no prior
    // favorites, but deleting first keeps this step correct even if that
    // ever stops being true (e.g. a future factory option pre-seeds one).
    // FRESCO-1148: check both writes. In CI run 43228945828 this scenario failed on the suggestions section never
    // showing, and nothing here said whether the favorite had been saved. A failed write now fails right here with
    // its status, instead of surfacing later as a missing carousel.
    const deleted = await request.delete(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/favorites?user_id=eq.${userId}`, { headers });
    expect(deleted.ok(), `clearing the favorites: ${deleted.status()}`).toBe(true);
    const favorited = await request.post(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/favorites`, {
      headers,
      data: { user_id: userId, recipe_id: disjointRecipe.id },
    });
    expect(favorited.ok(), `seeding the favorite: ${favorited.status()}`).toBe(true);

    await page.reload();
    // 30 s like the list above: `get-shopping-list-suggestions` is an Edge Function, and the first call on a CI
    // worker can boot the Deno runtime (same cold start FRESCO-421 documents for generate-meal-plan).
    await expect(page.getByTestId('shopping_list_suggestions_section')).toBeVisible({ timeout: 30_000 });
  },
);

let addedSuggestionNombre = '';

When(/^pulsa "Añadir" en esa sugerencia$/, async ({ page }) => {
  // `shopping_list_add_suggestion_<nombre>` embeds the raw (uncapitalized)
  // ingredient name — captured before clicking so the Then step can assert
  // the SAME product landed in the real list, not just "something did".
  const button = page.getByTestId('shopping_list_suggestions_section').getByRole('button', { name: 'Añadir' }).first();
  const testId = await button.getAttribute('data-testid');
  addedSuggestionNombre = testId!.replace('shopping_list_add_suggestion_', '');
  // FRESCO-1148: the row shows up optimistically and `jsonb_add_item` runs in the background. The last Then step
  // reloads the page, and a reload that lands before the write drops it, so the product was not there afterwards
  // (CI run 42588605392: "Fresas" not found after the reload). Wait for the real write to answer, like the
  // favorites step in notificaciones.steps.ts.
  const saved = page.waitForResponse(res => res.url().includes('/rest/v1/rpc/jsonb_add_item') && res.request().method() === 'POST');
  await button.click();
  await saved;
});

Then(/^el producto aparece en la lista, en su pasillo correspondiente$/, async ({ page }) => {
  const capitalized = addedSuggestionNombre.charAt(0).toUpperCase() + addedSuggestionNombre.slice(1);
  // Outside the suggestions carousel — proves it landed in a real aisle
  // list item row, not just still sitting in the (about-to-shrink) card.
  await expect(page.locator('main').getByText(capitalized, { exact: true })).toBeVisible();
});

Then(/^la sugerencia desaparece del carrusel$/, async ({ page }) => {
  // Checks the ADDED suggestion specifically, not "the whole carousel is
  // gone" — the seeded favorite recipe can have up to 3
  // ingredientes_principales, each its own suggestion (MAX_SUGGESTIONS=3
  // truncates by ingredient, not by recipe), so adding one doesn't
  // necessarily empty the section if the recipe had others.
  await expect(page.getByTestId(`shopping_list_add_suggestion_${addedSuggestionNombre}`)).toHaveCount(0);
});

Then(/^el producto se conserva la próxima vez que abre la lista$/, async ({ page }) => {
  const capitalized = addedSuggestionNombre.charAt(0).toUpperCase() + addedSuggestionNombre.slice(1);
  await page.reload();
  await expect(page.locator('main').getByText(capitalized, { exact: true })).toBeVisible();
});

Then(/^el estado se conserva la próxima vez que abre la lista$/, async ({ page }) => {
  await page.reload();
  await expect(page.getByTestId('shopping_list_item_0_0')).toBeChecked();
});
