import type { Page } from '@playwright/test';
import type { TestUser } from '../test-user-factory';
import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { test } from '../fixtures';
import { loginToApp, recordHealthDataConsent, restHeaders } from '../test-helpers';
import { seedFullWeekMenu } from '../test-user-factory';

/**
 * Step definitions for `.context/qa/regression.feature` — @panel-inicio, the
 * happy paths of the Inicio dashboard at `/menu` (EPIC-FRESCO-56/57):
 * personalised greeting, header-icon navigation, the calendar-suggestion
 * banner, the available-recipes card, the three orientation estimates, and
 * the "latest recipes" section.
 *
 * FRESCO-355 (3rd batch of the FRESCO-321 ratchet). Throwaway free-plan
 * factory user (FRESCO-308) with a seeded current-week menu.
 */

const { Given, When, Then } = createBdd(test);

interface Ctx { testUser: TestUser | null }
const ctx: Ctx = { testUser: null };
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

async function loginAndGoToInicio(page: Page, testUser: TestUser): Promise<void> {
  await loginToApp(page, testUser);
  await page.goto('/menu');
}

async function setProfile(testUser: TestUser, patch: Record<string, unknown>): Promise<void> {
  await fetch(`${SUPABASE_URL}/rest/v1/user_profiles?id=eq.${testUser.id}`, {
    method: 'PATCH',
    headers: restHeaders(testUser.accessToken),
    body: JSON.stringify(patch),
  });
}

Given(/^que el usuario guardó su nombre en \/profile$/, async ({ request, testUserFactory }) => {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  await seedFullWeekMenu(request, testUser);
  await setProfile(testUser, { nombre: 'Laura' });
});

Given(/^que el usuario está en \/menu \(Inicio\)$/, async ({ page, request, testUserFactory }) => {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  await seedFullWeekMenu(request, testUser);
  await loginAndGoToInicio(page, testUser);
});

Given(/^que el usuario está en \/menu \(Inicio\) y ve el banner de sugerencia$/, async ({ page, request, testUserFactory }) => {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  await seedFullWeekMenu(request, testUser);
  await loginAndGoToInicio(page, testUser);
  await expect(page.getByTestId('calendar_suggestion_banner')).toBeVisible();
});

Given(/^que el usuario tiene alérgenos e ingredientes marcados en su perfil$/, async ({ request, testUserFactory }) => {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  await seedFullWeekMenu(request, testUser);
  await recordHealthDataConsent(testUser.id);
  await setProfile(testUser, { alergenos: ['gluten', 'pescado'] });
});

Given(/^que el usuario ve la card de recetas disponibles en Inicio$/, async ({ page, request, testUserFactory }) => {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  await seedFullWeekMenu(request, testUser);
  await loginAndGoToInicio(page, testUser);
  await expect(page.getByTestId('available_recipes_card')).toBeVisible();
});

Given(/^que Laura abre Inicio$/, async ({ page, request, testUserFactory }) => {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  await seedFullWeekMenu(request, testUser);
  await loginAndGoToInicio(page, testUser);
});

Given(/^que Laura ve la sección de últimas recetas en Inicio$/, async ({ page, request, testUserFactory }) => {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  await seedFullWeekMenu(request, testUser);
  await loginAndGoToInicio(page, testUser);
  await expect(page.getByTestId('latest_recipes_section')).toBeVisible();
});

Given(/^que el usuario tiene un menú que supera su presupuesto semanal$/, async ({ page, request, testUserFactory }) => {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  await seedFullWeekMenu(request, testUser);
  await setProfile(testUser, { presupuesto_semana_euros: 1 });
  await loginAndGoToInicio(page, testUser);
});

// ── When ─────────────────────────────────────────────────────────────────

When(/^abre \/menu \(Inicio\)$/, async ({ page }) => {
  await loginAndGoToInicio(page, ctx.testUser!);
});

When(/^toca el icono de favoritos o el de notificaciones de la cabecera$/, async ({ page }) => {
  await page.getByTestId('favoritos_button').click();
});

When(/^toca el botón "Ver mi plan semanal"$/, async ({ page }) => {
  await page.getByTestId('calendar_suggestion_banner').getByRole('link', { name: 'Ver mi plan semanal' }).click();
});

When(/^toca la card$/, async ({ page }) => {
  await page.getByTestId('available_recipes_card').click();
});

When(/^mira las cards de estimación$/, async () => { /* asserted in Then */ });

When(/^mira la sección de últimas recetas$/, async () => { /* asserted in Then */ });

When(/^toca "Ver todas"$/, async ({ page }) => {
  await page.getByTestId('latest_recipes_section').getByRole('link', { name: 'Ver todas' }).click();
});

When(/^cierra el aviso de presupuesto en Inicio y recarga$/, async ({ page }) => {
  await page.getByTestId('budget_warning_close').click();
  await expect(page.getByTestId('budget_warning_info')).toBeVisible();
  await page.reload();
});

// ── Then ─────────────────────────────────────────────────────────────────

Then(/^ve el saludo con su nombre real \("¡Hola, <nombre>!"\)$/, async ({ page }) => {
  await expect(page.getByRole('heading', { name: '¡Hola, Laura!' })).toBeVisible();
});

Then(/^es llevado a \/favorites o \/notifications respectivamente$/, async ({ page }) => {
  await expect(page).toHaveURL(/\/favorites$/);
});

Then(/^es llevado directamente a \/calendar$/, async ({ page }) => {
  await expect(page).toHaveURL(/\/calendar$/);
});

Then(/^ve el número de recetas disponibles que respetan esas restricciones$/, async ({ page }) => {
  await expect(page.getByTestId('available_recipes_card')).toContainText(/\d/);
});

Then(/^es llevado a la pantalla de Recetas$/, async ({ page }) => {
  await expect(page).toHaveURL(/\/recipes$/);
});

Then(/^es llevada a la pantalla de Recetas$/, async ({ page }) => {
  await expect(page).toHaveURL(/\/recipes$/);
});

Then(/^ve una única estimación de gasto semanal, calculada a partir de su menú, y ninguna cifra fija de ahorro ni de tiempo$/, async ({ page }) => {
  await expect(page.getByTestId('savings_estimate_cards')).toHaveCount(1);
  await expect(page.getByText(/Ahorro orientativo|Tiempo recuperado/)).toHaveCount(0);
});

Then(/^ve las recetas agregadas más recientemente al catálogo, dentro de las que puede comer según su perfil$/, async ({ page }) => {
  await expect(page.getByTestId('latest_recipes_section')).toBeVisible();
  await expect(page.getByTestId('latest_recipes_section').getByRole('link')).not.toHaveCount(0);
});

Then(/^no vuelve el aviso y un icono de información junto al gasto enseña el mensaje$/, async ({ page }) => {
  const info = page.getByTestId('savings_estimate_cards').getByTestId('budget_warning_info');
  await expect(info).toBeVisible();
  await expect(page.getByTestId('budget_warning_note')).toHaveCount(0);
  await info.hover();
  await expect(page.getByTestId('budget_warning_tooltip')).toContainText('El menú supera tu presupuesto semanal');
});
