import type { APIRequestContext, Page } from '@playwright/test';
import type { TestUser, TestUserFactory } from '../test-user-factory';
import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { test } from '../fixtures';
import { loginToApp, recordHealthDataConsent, restHeaders, serviceRoleHeaders } from '../test-helpers';
import { previousMadridMonth, seedFullWeekMenu, seedLastWeekMenu, seedPreviousMonthMenu } from '../test-user-factory';
import { revealCalendarDay } from './support/calendar-day';

/**
 * Step definitions for `.context/qa/regression.feature` — @notificaciones
 * (FRESCO-226 Centro de Avisos):
 * - "Se puede marcar como favorita una receta recomendada..." (FRESCO-355)
 * - the payment-failed notice + bell-icon badge trio (FRESCO-399 / A4-L14,
 *   promoted from @pendiente).
 * - the new-recipes bell dot trio (FRESCO-1395): a batch that fits lights it,
 *   opening the centre clears it, a batch that does not fit leaves it off.
 *
 * Throwaway factory user per scenario (FRESCO-308), seeds its own data.
 */

const { Given, When, Then } = createBdd(test);

interface Ctx { testUser: TestUser | null, batchRecipeIds: string[] }
const ctx: Ctx = { testUser: null, batchRecipeIds: [] };
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

async function loginAndGoTo(page: Page, testUser: TestUser, path: string): Promise<void> {
  await loginToApp(page, testUser);
  await page.goto(path);
}

Given(/^que Laura ve una receta recomendada en \/notifications$/, async ({ page, request, testUserFactory }) => {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  // The recommendations notice needs a planning_selection on the profile.
  await request.patch(`${SUPABASE_URL}/rest/v1/user_profiles?id=eq.${testUser.id}`, {
    headers: restHeaders(testUser.accessToken),
    data: { planning_selection: { lunes: ['comida', 'cena'] } },
  });
  await loginAndGoTo(page, testUser, '/notifications');
  await expect(page.getByTestId('notifications_recommended_recipes_notice')).toBeVisible();
});

When(/^pulsa "Guardar en favoritos" en esa tarjeta$/, async ({ page }) => {
  // The heart flips optimistically, so wait for the real write to land before
  // the Then step navigates away and reads /favorites.
  const saved = page.waitForResponse(res => res.url().includes('/rest/v1/favorites') && res.request().method() === 'POST');
  await page.getByTestId('notifications_recommended_recipes_notice')
    .getByRole('button', { name: 'Guardar en favoritos' })
    .first()
    .click();
  await saved;
});

Then(/^la receta se añade a sus favoritos, visible en \/favorites$/, async ({ page }) => {
  await page.goto('/favorites');
  await expect(page.getByTestId('favorites_grid')).toBeVisible();
  await expect(page.getByTestId('favorites_grid').getByRole('link')).toHaveCount(1);
});

// ── FRESCO-399 (A4-L14): payment-failed notice + bell-icon badge ──────────

Given(/^que Laura tiene plan Pro y su último cobro de suscripción falló$/, async ({ request, testUserFactory }) => {
  const testUser = await testUserFactory({ plan: 'pro' });
  ctx.testUser = testUser;
  // `payment_failed_at` is a subscription-protected column (ADR-0007's
  // `protect_subscription_columns` trigger) — service-role write only, the
  // same mechanism the factory itself uses to set `plan`. No real Stripe call.
  const res = await request.patch(`${SUPABASE_URL}/rest/v1/user_profiles?id=eq.${testUser.id}`, {
    headers: { ...serviceRoleHeaders(), Prefer: 'return=minimal' },
    data: { payment_failed_at: new Date().toISOString() },
  });
  if (!res.ok()) { throw new Error(`[notificaciones] seed payment_failed_at: ${res.status()} ${await res.text()}`); }
});

When(/^abre \/notifications$/, async ({ page }) => {
  await loginAndGoTo(page, ctx.testUser!, '/notifications');
});

Then(/^ve el aviso "Tu último pago falló" en primer lugar, antes que el resto de secciones$/, async ({ page }) => {
  const notice = page.getByTestId('notifications_payment_failed_notice');
  await expect(notice).toBeVisible();
  await expect(notice).toContainText('Tu último pago falló');
  // page.tsx renders it above every curated section — assert the DOM order
  // against the welcome card, which a fresh factory user always also has.
  const welcome = page.getByTestId('notifications_welcome_card');
  await expect(welcome).toBeVisible();
  const [noticeBox, welcomeBox] = await Promise.all([notice.boundingBox(), welcome.boundingBox()]);
  expect(noticeBox!.y).toBeLessThan(welcomeBox!.y);
});

Then(/^ve el botón "Gestionar mi suscripción" para ir al Billing Portal de Stripe$/, async ({ page }) => {
  await expect(page.getByTestId('manage_subscription_button')).toBeVisible();
});

Given(/^que Laura tiene un aviso de bienvenida sin ver y su menú de la semana generado$/, async ({ request, testUserFactory }) => {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  // `/menu` only renders the header (and the bell) in its has-plan branch.
  await seedFullWeekMenu(request, testUser);
  // `aviso_bienvenida_visto` DB-defaults to false → getHasUnseenNotifications() true.
});

Given(/^que Laura ya vio la bienvenida, ya descartó las rutas y no tiene pagos fallidos, con su menú de la semana generado$/, async ({ request, testUserFactory }) => {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  await seedFullWeekMenu(request, testUser);
  // Both notice-state booleans are user-writable (not subscription-protected);
  // free plan + no payment_failed_at means the third OR term is false too.
  const res = await request.patch(`${SUPABASE_URL}/rest/v1/user_profiles?id=eq.${testUser.id}`, {
    headers: { ...restHeaders(testUser.accessToken), Prefer: 'return=minimal' },
    data: { aviso_bienvenida_visto: true, aviso_rutas_descartado: true },
  });
  if (!res.ok()) { throw new Error(`[notificaciones] seed avisos vistos: ${res.status()} ${await res.text()}`); }
});

When(/^abre \/menu$/, async ({ page }) => {
  await loginAndGoTo(page, ctx.testUser!, '/menu');
});

Then(/^ve un punto rojo sobre el icono de Notificaciones de la cabecera, sin ningún número$/, async ({ page }) => {
  const badge = page.getByTestId('notificaciones_badge');
  await expect(badge).toBeVisible();
  await expect(badge).toHaveText('');
});

Then(/^el icono de Notificaciones se ve sin ningún punto rojo$/, async ({ page }) => {
  await expect(page.getByTestId('notificaciones_button')).toBeVisible();
  await expect(page.getByTestId('notificaciones_badge')).toHaveCount(0);
});

// ── FRESCO-1395: the bell dot for new recipes ─────────────────────────────

/** Saves the user's own profile fields with their own token, the way the app writes them. */
async function patchOwnProfile(request: APIRequestContext, testUser: TestUser, data: Record<string, unknown>): Promise<void> {
  const res = await request.patch(`${SUPABASE_URL}/rest/v1/user_profiles?id=eq.${testUser.id}`, {
    headers: { ...restHeaders(testUser.accessToken), Prefer: 'return=minimal' },
    data,
  });
  if (!res.ok()) { throw new Error(`[notificaciones] patch profile: ${res.status()} ${await res.text()}`); }
}

/** The recipes `get_filtered_recipes` lets through for this user, newest first: the same source as the recommendations. */
async function fittingRecipesNewestFirst(request: APIRequestContext, testUser: TestUser): Promise<{ id: string, created_at: string }[]> {
  const res = await request.post(`${SUPABASE_URL}/rest/v1/rpc/get_filtered_recipes?select=id,created_at&order=created_at.desc&limit=50`, {
    headers: restHeaders(testUser.accessToken),
    data: { p_user_id: testUser.id },
  });
  if (!res.ok()) { throw new Error(`[notificaciones] get_filtered_recipes: ${res.status()} ${await res.text()}`); }
  const rows = await res.json() as { id: string, created_at: string }[];
  if (rows.length === 0) { throw new Error('[notificaciones] the catalogue has no recipe for this profile'); }
  return rows;
}

/**
 * "Laura ya abrió su centro de avisos": every other notice is seen, so the only thing that can light the dot
 * is a new recipe, and her last visit is now. `/menu` renders the bell only with a menu for the week.
 */
async function lauraWhoOpenedTheCentre(request: APIRequestContext, testUserFactory: TestUserFactory): Promise<TestUser> {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  ctx.batchRecipeIds = [];
  await seedFullWeekMenu(request, testUser);
  await patchOwnProfile(request, testUser, {
    aviso_bienvenida_visto: true,
    aviso_rutas_descartado: true,
    planning_selection: { lunes: ['comida', 'cena'] },
    aviso_recetas_visto_at: new Date().toISOString(),
  });
  return testUser;
}

/**
 * A batch published after her last visit, without inserting recipes into the shared catalogue: the last
 * visit moves to one second before the newest recipe that fits her, so that recipe (and any published with
 * it) counts as new.
 */
async function publishBatchThatFits(request: APIRequestContext, testUser: TestUser): Promise<void> {
  const rows = await fittingRecipesNewestFirst(request, testUser);
  const lastVisit = new Date(Date.parse(rows[0].created_at) - 1000).toISOString();
  ctx.batchRecipeIds = rows.filter(row => row.created_at > lastVisit).map(row => row.id);
  await patchOwnProfile(request, testUser, { aviso_recetas_visto_at: lastVisit });
}

Given(/^que Laura ya abrió su centro de avisos$/, async ({ request, testUserFactory }) => {
  await lauraWhoOpenedTheCentre(request, testUserFactory);
});

When(/^se publica un lote con al menos una receta que encaja con su dieta y sus alergias$/, async ({ request }) => {
  await publishBatchThatFits(request, ctx.testUser!);
});

const DIET_FLAGS = ['dieta_keto', 'dieta_vegano', 'dieta_vegetariano', 'dieta_sin_gluten', 'dieta_sin_lactosa', 'dieta_sin_huevo', 'dieta_halal'] as const;

When(/^se publica un lote sin ninguna receta compatible con su dieta o sus alergias$/, async ({ request }) => {
  const testUser = ctx.testUser!;
  // A diet write needs her health-data consent (FRESCO-917).
  await recordHealthDataConsent(testUser.id);
  const newest = await request.get(
    `${SUPABASE_URL}/rest/v1/recipes?select=created_at&activo=eq.true&order=created_at.desc&limit=1`,
    { headers: restHeaders(testUser.accessToken) },
  );
  const newestActiveAt = Date.parse(((await newest.json()) as { created_at: string }[])[0].created_at);
  // Laura follows the first diet whose newest recipe is older than the newest batch, picked now so the
  // scenario does not depend on what a batch holds. Her last visit goes to that recipe: everything
  // published after it does not fit her.
  for (const flag of DIET_FLAGS) {
    await patchOwnProfile(request, testUser, Object.fromEntries(DIET_FLAGS.map(other => [other, other === flag])));
    const res = await request.post(`${SUPABASE_URL}/rest/v1/rpc/get_filtered_recipes?select=created_at&order=created_at.desc&limit=1`, {
      headers: restHeaders(testUser.accessToken),
      data: { p_user_id: testUser.id },
    });
    const [lastFitting] = await res.json() as { created_at: string }[];
    if (lastFitting && Date.parse(lastFitting.created_at) < newestActiveAt) {
      await patchOwnProfile(request, testUser, { aviso_recetas_visto_at: lastFitting.created_at });
      return;
    }
  }
  throw new Error('[notificaciones] no diet leaves the newest batch out: this catalogue cannot build the scenario');
});

Then(/^la campana de \/menu muestra el punto de avisos sin ver$/, async ({ page }) => {
  await loginAndGoTo(page, ctx.testUser!, '/menu');
  await expect(page.getByTestId('notificaciones_badge')).toBeVisible();
});

Then(/^la campana de \/menu no muestra el punto$/, async ({ page }) => {
  await loginAndGoTo(page, ctx.testUser!, '/menu');
  await expect(page.getByTestId('notificaciones_button')).toBeVisible();
  await expect(page.getByTestId('notificaciones_badge')).toHaveCount(0);
});

Then(/^la sección de recomendaciones del centro de avisos incluye esa receta$/, async ({ page }) => {
  await page.goto('/notifications');
  const section = page.getByTestId('notifications_recommended_recipes_notice');
  await expect(section).toBeVisible();
  const hrefs = await section.locator('a[href^="/recipes/"]').evaluateAll(links => links.map(link => link.getAttribute('href')));
  expect(hrefs.some(href => ctx.batchRecipeIds.some(id => href === `/recipes/${id}`))).toBe(true);
});

Given(/^que la campana muestra el punto por recetas nuevas$/, async ({ page, request, testUserFactory }) => {
  const testUser = await lauraWhoOpenedTheCentre(request, testUserFactory);
  await publishBatchThatFits(request, testUser);
  await loginAndGoTo(page, testUser, '/menu');
  await expect(page.getByTestId('notificaciones_badge')).toBeVisible();
});

When(/^Laura abre el centro de avisos$/, async ({ page }) => {
  await page.getByTestId('notificaciones_button').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Centro de Avisos' })).toBeVisible();
});

Then(/^al volver a \/menu la campana ya no muestra el punto$/, async ({ page }) => {
  await page.getByTestId('notifications_back_link').click();
  await expect(page).toHaveURL(/\/menu$/);
  await expect(page.getByTestId('notificaciones_button')).toBeVisible();
  await expect(page.getByTestId('notificaciones_badge')).toHaveCount(0);
});

// ── FRESCO-1397: the "Hacer la compra" notice ─────────────────────────────

const SHOPPING_ITEMS = (comprado: boolean) => [{ nombre: 'Verduras', orden: 1, items: [{ nombre: 'Tomate', cantidad: 1, unidad: 'ud', comprado }, { nombre: 'Cebolla', cantidad: 2, unidad: 'ud', comprado: false }] }];

/**
 * Laura whose menu of the week was created 25 hours ago, with a shopping list that has (or has not) a ticked item.
 * Her welcome and routes notices are seen and no recipe is new, so the only possible reason for the bell dot is the
 * shopping notice.
 */
async function lauraWithYesterdaysMenu(request: APIRequestContext, testUserFactory: TestUserFactory, tickedItem: boolean): Promise<void> {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  const { planId } = await seedFullWeekMenu(request, testUser, { createdHoursAgo: 25 });
  await patchOwnProfile(request, testUser, { aviso_bienvenida_visto: true, aviso_rutas_descartado: true, aviso_recetas_visto_at: new Date().toISOString() });
  const res = await request.post(`${SUPABASE_URL}/rest/v1/shopping_lists`, {
    headers: { ...restHeaders(testUser.accessToken), Prefer: 'return=minimal' },
    data: { user_id: testUser.id, meal_plan_id: planId, items: SHOPPING_ITEMS(tickedItem) },
  });
  if (!res.ok()) { throw new Error(`[notificaciones] seed shopping list: ${res.status()} ${await res.text()}`); }
}

Given(/^que Laura creó ayer su menú de la semana y su lista de la compra no tiene ningún elemento tachado$/, async ({ request, testUserFactory }) => {
  await lauraWithYesterdaysMenu(request, testUserFactory, false);
});

Given(/^que Laura creó ayer su menú y ya tachó un elemento de la lista$/, async ({ request, testUserFactory }) => {
  await lauraWithYesterdaysMenu(request, testUserFactory, true);
});

When(/^abre Fresco$/, async ({ page }) => {
  await loginAndGoTo(page, ctx.testUser!, '/menu');
});

Then(/^la campana de \/menu ya muestra el punto de avisos sin ver$/, async ({ page }) => {
  await expect(page.getByTestId('notificaciones_badge')).toBeVisible();
});

Then(/^el centro de avisos muestra "Hacer la compra" con un enlace a su lista de la compra$/, async ({ page }) => {
  await page.getByTestId('notificaciones_button').click();
  const notice = page.getByTestId('notifications_shopping_notice');
  await expect(notice).toBeVisible();
  await expect(notice.getByRole('heading', { name: 'Hacer la compra' })).toBeVisible();
  const link = notice.getByRole('link', { name: 'Ver mi lista' });
  await expect(link).toHaveAttribute('href', /^\/shopping-list\?semana=\d{4}-W\d{2}$/);
  await link.click();
  await expect(page).toHaveURL(/\/shopping-list/);
  await expect(page.getByText('Tomate')).toBeVisible();
});

When(/^abre el centro de avisos$/, async ({ page }) => {
  await loginAndGoTo(page, ctx.testUser!, '/notifications');
  await expect(page.getByRole('heading', { level: 1, name: 'Centro de Avisos' })).toBeVisible();
});

Then(/^no ve el aviso "Hacer la compra"$/, async ({ page }) => {
  await expect(page.getByTestId('notifications_shopping_notice')).toHaveCount(0);
});

When(/^abre el centro de avisos y cierra el aviso "Hacer la compra"$/, async ({ page }) => {
  await loginAndGoTo(page, ctx.testUser!, '/notifications');
  await expect(page.getByTestId('notifications_shopping_notice')).toBeVisible();
  const saved = page.waitForResponse(response => response.url().includes('/rest/v1/user_profiles') && response.request().method() === 'PATCH');
  await page.getByTestId('notifications_shopping_notice_dismiss').click();
  expect((await saved).ok()).toBe(true);
});

Then(/^al recargar el centro de avisos el aviso ya no está$/, async ({ page }) => {
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Centro de Avisos' })).toBeVisible();
  await expect(page.getByTestId('notifications_shopping_notice')).toHaveCount(0);
});

// ── FRESCO-1398: the "Platos sin marcar" notice ───────────────────────────

/** The marking reaches `update-recipe-status` (Edge Function): kept generous for a cold first hit. */
const MARK_RESULT_TIMEOUT_MS = 20_000;

/**
 * Laura whose menu of last week has `unmarked` dishes still `pendiente` (the rest cocinada). With `thisWeekMenu` she
 * also has this week's menu, just created (so the shopping notice is not due yet); without it `/menu` is the view of
 * a week with no menu, which keeps the bell too. Her welcome and routes notices are seen and no recipe is new, so the only possible reason for
 * the bell dot is the unmarked dishes notice. FRESCO-1399: a week belongs to the month of its Monday, so in the first
 * days of a month "last week" is in the previous month and the summary notice (floor lowered by `.env.ci`) would light
 * the bell too; her summary of that month is marked as opened.
 */
async function lauraWithUnmarkedDishes(request: APIRequestContext, testUserFactory: TestUserFactory, options: { unmarked: number, thisWeekMenu?: boolean }): Promise<void> {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  await seedLastWeekMenu(request, testUser, { unmarked: options.unmarked });
  if (options.thisWeekMenu) { await seedFullWeekMenu(request, testUser); }
  await patchOwnProfile(request, testUser, { aviso_bienvenida_visto: true, aviso_rutas_descartado: true, aviso_recetas_visto_at: new Date().toISOString(), resumen_mensual_abierto_mes: previousMadridMonth().mes });
}

Given(/^que Laura aún no ha hecho el menú de esta semana y la semana pasada dejó 5 platos sin marcar$/, async ({ request, testUserFactory }) => {
  await lauraWithUnmarkedDishes(request, testUserFactory, { unmarked: 5 });
});

Given(/^que la semana pasada Laura tenía menú y dejó 5 platos sin marcar$/, async ({ request, testUserFactory }) => {
  await lauraWithUnmarkedDishes(request, testUserFactory, { unmarked: 5, thisWeekMenu: true });
});

Then(/^el centro de avisos muestra "Tienes 5 platos de la semana pasada sin marcar" con un enlace a esa semana del calendario$/, async ({ page }) => {
  await page.getByTestId('notificaciones_button').click();
  const notice = page.getByTestId('notifications_unmarked_dishes_notice');
  await expect(notice).toBeVisible();
  await expect(notice.getByRole('heading', { name: 'Platos sin marcar' })).toBeVisible();
  await expect(notice.getByTestId('notifications_unmarked_dishes_notice_text')).toHaveText('Tienes 5 platos de la semana pasada sin marcar.');
  const link = notice.getByRole('link', { name: 'Ver la semana pasada' });
  await expect(link).toHaveAttribute('href', /^\/calendar\?semana=\d{4}-W\d{2}$/);
  await link.click();
  await expect(page).toHaveURL(/\/calendar\?semana=/);
  await revealCalendarDay(page, 'lunes');
  // Last week's grid, with the Monday dishes still waiting for a mark.
  await expect(page.getByTestId('calendar_slot_lunes_comida_mark_cocinada')).toBeVisible();
});

Given(/^que el centro de avisos muestra el aviso de platos sin marcar$/, async ({ page, request, testUserFactory }) => {
  await lauraWithUnmarkedDishes(request, testUserFactory, { unmarked: 3 });
  await loginAndGoTo(page, ctx.testUser!, '/notifications');
  await expect(page.getByTestId('notifications_unmarked_dishes_notice_text')).toHaveText('Tienes 3 platos de la semana pasada sin marcar.');
});

When(/^Laura marca todos los platos de la semana pasada como cocinados o descartados$/, async ({ page, request }) => {
  await page.getByTestId('notifications_unmarked_dishes_notice_link').click();
  await revealCalendarDay(page, 'lunes');
  // Marking is allowed on a week that is over: only changing a mark already made is not.
  for (const [tipo, mark] of [['desayuno', 'cocinada'], ['comida', 'descartada'], ['cena', 'cocinada']] as const) {
    const slot = `calendar_slot_lunes_${tipo}`;
    await page.getByTestId(`${slot}_mark_${mark}`).click();
    await expect(page.getByTestId(`${slot}_estado_badge`)).toHaveText(mark === 'cocinada' ? 'Cocinado' : 'Descartado', { timeout: MARK_RESULT_TIMEOUT_MS });
  }
  // The marks commit to the backend after a 5 s undo window (FRESCO-373): wait for the rows themselves, or the
  // next page races the writes still in flight.
  await expect(page.getByTestId('mark_undo_snackbar')).toHaveCount(0, { timeout: 15_000 });
  await expect.poll(async () => {
    const res = await request.get(
      `${SUPABASE_URL}/rest/v1/meal_plan_recipes?select=id,meal_plans!inner(user_id)&estado=in.(pendiente,sustituida)&meal_plans.user_id=eq.${ctx.testUser!.id}`,
      { headers: restHeaders(ctx.testUser!.accessToken) },
    );
    return ((await res.json()) as unknown[]).length;
  }, { timeout: 2 * MARK_RESULT_TIMEOUT_MS }).toBe(0);
});

Then(/^el aviso desaparece del centro de avisos$/, async ({ page }) => {
  await page.goto('/notifications');
  await expect(page.getByRole('heading', { level: 1, name: 'Centro de Avisos' })).toBeVisible();
  await expect(page.getByTestId('notifications_unmarked_dishes_notice')).toHaveCount(0);
});

Given(/^que Laura marcó todos los platos de la semana pasada$/, async ({ request, testUserFactory }) => {
  await lauraWithUnmarkedDishes(request, testUserFactory, { unmarked: 0 });
});

Then(/^no ve el aviso "Platos sin marcar"$/, async ({ page }) => {
  await expect(page.getByTestId('notifications_unmarked_dishes_notice')).toHaveCount(0);
});

When(/^abre el centro de avisos y cierra el aviso "Platos sin marcar"$/, async ({ page }) => {
  await loginAndGoTo(page, ctx.testUser!, '/notifications');
  await expect(page.getByTestId('notifications_unmarked_dishes_notice')).toBeVisible();
  const saved = page.waitForResponse(response => response.url().includes('/rest/v1/user_profiles') && response.request().method() === 'PATCH');
  await page.getByTestId('notifications_unmarked_dishes_notice_dismiss').click();
  expect((await saved).ok()).toBe(true);
});

Then(/^al recargar el centro de avisos el aviso de platos sin marcar ya no está$/, async ({ page }) => {
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Centro de Avisos' })).toBeVisible();
  await expect(page.getByTestId('notifications_unmarked_dishes_notice')).toHaveCount(0);
});

// ── FRESCO-1399: the monthly summary notice ───────────────────────────────

/**
 * Laura with (or without) a full menu in the previous Madrid month, every dish marked. Her welcome and routes notices
 * are seen and no recipe is new, so the only possible reason for the bell dot is the summary notice. Date-dependent on
 * purpose: "last month" is computed from the day of the run, and the floor of the notice (`MONTHLY_SUMMARY_FROM`) is
 * lowered by `.env.ci`, so these scenarios do not run against a deployment that keeps the app default (2026-12).
 */
async function lauraWhoPlannedLastMonth(request: APIRequestContext, testUserFactory: TestUserFactory, options: { menu: boolean }): Promise<void> {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  if (options.menu) { await seedPreviousMonthMenu(request, testUser); }
  await patchOwnProfile(request, testUser, { aviso_bienvenida_visto: true, aviso_rutas_descartado: true, aviso_recetas_visto_at: new Date().toISOString() });
}

Given(/^que Laura planificó el mes pasado y aún no ha abierto su resumen$/, async ({ request, testUserFactory }) => {
  await lauraWhoPlannedLastMonth(request, testUserFactory, { menu: true });
});

Given(/^que Laura no planificó ningún menú el mes pasado$/, async ({ request, testUserFactory }) => {
  await lauraWhoPlannedLastMonth(request, testUserFactory, { menu: false });
});

Then(/^el centro de avisos muestra el aviso del resumen del mes pasado con un enlace a su resumen$/, async ({ page }) => {
  const { mes, nombre } = previousMadridMonth();
  await page.getByTestId('notificaciones_button').click();
  const notice = page.getByTestId('notifications_monthly_summary_notice');
  await expect(notice).toBeVisible();
  await expect(notice.getByRole('heading', { name: `Resumen de ${nombre}` })).toBeVisible();
  await expect(notice.getByTestId('notifications_monthly_summary_notice_text')).toHaveText(`Tu resumen de ${nombre} ya está listo.`);
  await expect(notice.getByRole('link', { name: `Ver mi resumen de ${nombre}` })).toHaveAttribute('href', `/resumen?mes=${mes}`);
  // No close button: the notice stays until the summary is opened.
  await expect(notice.getByRole('button')).toHaveCount(0);
});

When(/^abre el centro de avisos y entra en su resumen del mes pasado$/, async ({ page }) => {
  const { mes, nombre } = previousMadridMonth();
  await loginAndGoTo(page, ctx.testUser!, '/notifications');
  // Opening the summary records the month from the browser: wait for that write, or the next page races it.
  const saved = page.waitForResponse(response => response.url().includes('/rest/v1/user_profiles') && response.request().method() === 'PATCH');
  await page.getByTestId('notifications_monthly_summary_notice_link').click();
  await expect(page).toHaveURL(new RegExp(`/resumen\\?mes=${mes}$`));
  await expect(page.getByRole('heading', { level: 1, name: `Tu ${nombre} en Fresco` })).toBeVisible();
  expect((await saved).ok()).toBe(true);
});

Then(/^el resumen cuenta 12 platos cocinados y 9 descartados$/, async ({ page }) => {
  await expect(page.getByTestId('monthly_summary_cooked')).toContainText('Marcaste 12 platos como cocinados.');
  await expect(page.getByTestId('monthly_summary_discarded')).toContainText('Descartaste 9 platos.');
});

Then(/^el aviso del resumen mensual ya no está en el centro de avisos$/, async ({ page }) => {
  await page.goto('/notifications');
  await expect(page.getByRole('heading', { level: 1, name: 'Centro de Avisos' })).toBeVisible();
  await expect(page.getByTestId('notifications_monthly_summary_notice')).toHaveCount(0);
});

Then(/^no ve el aviso del resumen mensual$/, async ({ page }) => {
  await expect(page.getByTestId('notifications_monthly_summary_notice')).toHaveCount(0);
});
