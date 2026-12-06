import type { Page } from '@playwright/test';
import type { TestUser } from '../test-user-factory';
import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { test } from '../fixtures';
import { loginToApp, serviceRoleHeaders } from '../test-helpers';

/**
 * Step definitions for `.context/qa/regression.feature` — @avisos-correo (FRESCO-1392): the "Avisos por
 * correo" switch of `/profile` and the `/baja-avisos` page the link in every notice email opens.
 *
 * Throwaway free-plan factory user (FRESCO-308). The unsubscribe token is readable only by the service
 * role (the future email sender), so the step that plays "Laura got an email" reads it with
 * `serviceRoleHeaders`, the same seeding path as `recordConsents`.
 */

const { Given, When, Then } = createBdd(test);

interface Ctx { testUser: TestUser | null, token: string | null }
const ctx: Ctx = { testUser: null, token: null };

const noticeSwitch = (page: Page) => page.getByTestId('notice_emails_switch');

async function readUnsubscribeToken(userId: string): Promise<string> {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/notice_email_tokens?user_id=eq.${userId}&select=token`,
    { headers: serviceRoleHeaders() },
  );
  const rows = await response.json() as Array<{ token: string }>;
  expect(rows).toHaveLength(1);
  return rows[0].token;
}

Then(/^ve el interruptor "Avisos por correo" apagado$/, async ({ page }) => {
  await expect(noticeSwitch(page)).toHaveAttribute('aria-checked', 'false');
});

When(/^enciende el interruptor "Avisos por correo"$/, async ({ page }) => {
  await noticeSwitch(page).click();
  await expect(noticeSwitch(page)).toHaveAttribute('aria-checked', 'true');
});

Then(/^el interruptor "Avisos por correo" sigue encendido al recargar la página$/, async ({ page }) => {
  await page.reload();
  await expect(noticeSwitch(page)).toHaveAttribute('aria-checked', 'true');
});

Given(/^que Laura activó los avisos por correo y recibió un correo de avisos$/, async ({ page, testUserFactory }) => {
  const testUser = await testUserFactory();
  ctx.testUser = testUser;
  await loginToApp(page, testUser);
  await page.goto('/profile');
  await noticeSwitch(page).click();
  await expect(noticeSwitch(page)).toHaveAttribute('aria-checked', 'true');
  ctx.token = await readUnsubscribeToken(testUser.id);
});

When(/^abre el enlace "Darme de baja" del correo, sin haber iniciado sesión$/, async ({ page }) => {
  await page.context().clearCookies();
  await page.goto(`/baja-avisos?token=${ctx.token}`);
});

Given(/^un enlace de baja que no corresponde a ninguna cuenta$/, async () => {
  ctx.token = randomUUID();
});

When(/^alguien lo abre, sin haber iniciado sesión$/, async ({ page }) => {
  await page.goto(`/baja-avisos?token=${ctx.token}`);
});

When(/^pulsa el botón "Darme de baja" de la página$/, async ({ page }) => {
  await page.getByTestId('notice_emails_unsubscribe_button').click();
});

Then(/^ve "Ya no te enviaremos avisos por correo\."$/, async ({ page }) => {
  await expect(page.getByTestId('notice_emails_unsubscribe_done')).toHaveText('Ya no te enviaremos avisos por correo.');
});

Then(/^ve "Este enlace no es válido\. Puedes desactivar los avisos desde tu perfil\."$/, async ({ page }) => {
  await expect(page.getByTestId('notice_emails_unsubscribe_invalid')).toHaveText('Este enlace no es válido. Puedes desactivar los avisos desde tu perfil.');
});

Then(/^al abrir su perfil el interruptor "Avisos por correo" está apagado$/, async ({ page }) => {
  await loginToApp(page, ctx.testUser!);
  await page.goto('/profile');
  await expect(noticeSwitch(page)).toHaveAttribute('aria-checked', 'false');
});
