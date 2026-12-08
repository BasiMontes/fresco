import type { APIRequestContext } from '@playwright/test';
import { currentWeekMonday, getAccessToken, isoWeekOf, mondayOfWeekContaining, recordConsents, restHeaders, sendSeedRequest, serviceRoleHeaders } from './test-helpers';

/**
 * Per-test data factory (FRESCO-308) — replaces reuse of the shared, fixed
 * `DEV_USER_EMAIL`/`PRO_USER_EMAIL` accounts for scenarios that WRITE to
 * `meal_plans`/`meal_plan_recipes`/`user_profiles`. Root cause this fixes:
 * those accounts are shared, mutable, real backend state (there is exactly
 * ONE Supabase project, `jdqemhewjrjuopssdurn`, for dev/local/CI alike) — two
 * scenarios racing to reset+reseed the same account's current-week plan is
 * what produced the live RLS 403 / 500 "Error guardando el plan en la BD" /
 * shopping-list timeout failures this ticket exists to fix at the root,
 * rather than only serializing around (FRESCO-289's `concurrency` group).
 *
 * Each scenario that needs one now creates its OWN throwaway Supabase Auth
 * user via the GoTrue admin REST API (`SUPABASE_SERVICE_ROLE_KEY`, same key
 * `serviceRoleHeaders()` already uses elsewhere in this suite), seeds
 * whatever `user_profiles`/`meal_plans` rows that scenario needs under that
 * user's own id, and deletes the auth user afterwards. Deleting the auth
 * user is enough cleanup on its own: every table a scenario could have
 * written to (`user_profiles`, `meal_plans`, `meal_plan_recipes`,
 * `shopping_lists`, `favorites`, `recetas_propias`, `push_subscriptions`)
 * has an `ON DELETE CASCADE` foreign key back to `user_profiles.id` /
 * `auth.users.id` (confirmed live via the Supabase MCP against this
 * project's actual `pg_constraint` — not assumed), so one admin delete call
 * removes everything that scenario created, pass or fail.
 *
 * This is a scoped mitigation, not the KATA migration ADR-0014 explicitly
 * declined ("do not migrate to KATA now"): no ATC units, no `@atc` tags, no
 * suite-wide architecture change — just data-factory functions the existing
 * `playwright-bdd` step files call instead of touching the shared accounts.
 * ADR-0014 itself names "the @aprendizaje shared-state problem needs solving
 * anyway" as a signal that would justify revisiting that decision; this
 * ticket is that signal materializing, addressed at the scope it actually
 * requires today.
 *
 * Real gmail.com address (matching the existing `hola.frescoapp+{dev,pre,
 * pro}-user@gmail.com` test-account convention, not a fabricated `.test`/
 * `.local` domain) — `signup.steps.ts`'s header already documents that this
 * project's email validator rejects fake TLDs. No email is ever actually
 * sent: `email_confirm: true` on admin-created users skips Supabase Auth's
 * confirmation-email flow entirely.
 */

export interface TestUser {
  id: string
  email: string
  password: string
  accessToken: string
}

export interface CreateTestUserOptions {
  /** @default 'free' */
  plan?: 'free' | 'pro' | 'family'
  /**
   * FRESCO-1007: by default the user has already accepted the CURRENT Terms, Privacy Policy and age
   * confirmation, so the blocking re-consent dialog does not cover the screen under test. `true`
   * leaves the registry empty, which is what a pre-registry account looks like.
   * @default false
   */
  withoutConsents?: boolean
  /**
   * FRESCO-1197: by default the user has already seen the first-visit tour, so its overlay does not cover
   * the screen under test: a profile created now starts as "not seen" and the tour would open over every
   * scenario. `true` leaves it as the app creates it, which is what a brand-new account looks like.
   * @default false
   */
  withTour?: boolean
}

/** The `user_profiles` row the factory seeds. See `CreateTestUserOptions.withTour`. */
export function buildProfileRow(userId: string, withTour: boolean): { id: string, recorrido_visto?: true } {
  return withTour ? { id: userId } : { id: userId, recorrido_visto: true };
}

export type TestUserFactory = (options?: CreateTestUserOptions) => Promise<TestUser>;

function supabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL!;
}

function uniqueTestEmail(): string {
  return `hola.frescoapp+e2e-${crypto.randomUUID()}@gmail.com`;
}

function generateTestPassword(): string {
  return `E2e-Test-${crypto.randomUUID()}-Aa1!`;
}

async function createAuthUser(request: APIRequestContext, email: string, password: string): Promise<string> {
  const res = await request.post(`${supabaseUrl()}/auth/v1/admin/users`, {
    headers: serviceRoleHeaders(),
    data: { email, password, email_confirm: true },
  });
  if (!res.ok()) { throw new Error(`[test-user-factory] Failed to create test user: ${res.status()} ${await res.text()}`); }
  const body = await res.json() as { id: string };
  return body.id;
}

async function deleteAuthUser(request: APIRequestContext, userId: string): Promise<void> {
  const res = await request.delete(`${supabaseUrl()}/auth/v1/admin/users/${userId}`, {
    headers: serviceRoleHeaders(),
  });
  // 404 = already gone: a normal outcome now that a scenario can delete its
  // own factory user mid-test (@perfil "Borrar cuenta definitivamente",
  // FRESCO-355). Only a real failure (403/500/network) is worth surfacing.
  if (!res.ok() && res.status() !== 404) {
    throw new Error(`[test-user-factory] Failed to delete test user ${userId}: ${res.status()} ${await res.text()}`);
  }
}

async function createUserProfileRow(request: APIRequestContext, userId: string, accessToken: string, plan: NonNullable<CreateTestUserOptions['plan']>, withTour: boolean): Promise<void> {
  // Two-step seed (FRESCO-360): the row is INSERTed exactly how the real app
  // does it — the signed-in user's own token, no `plan` override, so it
  // DB-defaults to `'free'`. `protect_subscription_columns` (ADR-0007) is now
  // BEFORE INSERT OR UPDATE and rejects any non-`service_role` INSERT that
  // sets `plan` (or a Stripe column) away from its default, closing the
  // self-grant-Pro bypass — which also means this factory can no longer set
  // `plan` on the INSERT itself.
  // FRESCO-1136: a 5xx from the gateway is retried; a 409 after such a retry means the first attempt did
  // reach the database before the gateway answered, so the row is already there.
  const { res, retried } = await sendSeedRequest(async () => request.post(`${supabaseUrl()}/rest/v1/user_profiles`, {
    headers: { ...restHeaders(accessToken), Prefer: 'return=minimal' },
    data: buildProfileRow(userId, withTour),
  }));
  const alreadySeeded = retried && res.status() === 409;
  if (!res.ok() && !alreadySeeded) { throw new Error(`[test-user-factory] Failed to seed user_profiles for ${userId}: ${res.status()} ${await res.text()}`); }

  if (plan === 'free') { return; }

  // A paid plan is applied as a second write with service-role headers — the
  // same mechanism `suscripcion.steps.ts` `seedProBaseline` uses, and the
  // only role the trigger lets touch subscription columns. Setting a plan is idempotent, so a retry is safe.
  const { res: patchRes } = await sendSeedRequest(async () => request.patch(`${supabaseUrl()}/rest/v1/user_profiles?id=eq.${userId}`, {
    headers: { ...serviceRoleHeaders(), Prefer: 'return=minimal' },
    data: { plan },
  }));
  if (!patchRes.ok()) { throw new Error(`[test-user-factory] Failed to set plan=${plan} for ${userId}: ${patchRes.status()} ${await patchRes.text()}`); }
}

/**
 * Deletes every id, all of them even if some fail, and returns the ids that could not be deleted. Each failure
 * is logged with a GitHub `::error::` annotation so it shows on the run page, not only in the log.
 */
export async function deleteTrackedUsers(ids: string[], deleteOne: (id: string) => Promise<void>): Promise<string[]> {
  const failed: string[] = [];
  await Promise.all(ids.map(async (id) => {
    try {
      await deleteOne(id);
    }
    catch (error) {
      failed.push(id);
      console.error(`::error::[test-user-factory] cleanup failed for ${id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }));
  return failed;
}

/**
 * Builds a fresh `{ factory, cleanupAll }` pair, one per test — `factory()`
 * creates and tracks a new isolated test user, `cleanupAll()` deletes every
 * user that scenario created. Wired into `tests/fixtures.ts`'s `testUserFactory`
 * fixture, whose teardown (guaranteed by Playwright to run after the test
 * body regardless of pass/fail) calls `cleanupAll()` — no step file needs to
 * remember to clean up after itself.
 */
export function createTestUserFactory(request: APIRequestContext): { factory: TestUserFactory, cleanupAll: () => Promise<void> } {
  const createdIds: string[] = [];

  const factory: TestUserFactory = async (options = {}) => {
    const email = uniqueTestEmail();
    const password = generateTestPassword();
    const id = await createAuthUser(request, email, password);
    // Tracked for cleanup immediately — if seeding below throws, teardown
    // still removes this (now orphaned) auth user and anything cascaded
    // from it, instead of leaking it into the shared backend.
    createdIds.push(id);
    const accessToken = await getAccessToken(request, email, password);
    await createUserProfileRow(request, id, accessToken, options.plan ?? 'free', options.withTour ?? false);
    if (!options.withoutConsents) { await recordConsents(id, ['age_14', 'terms', 'privacy']); }
    return { id, email, password, accessToken };
  };

  const cleanupAll = async (): Promise<void> => {
    const failed = await deleteTrackedUsers(createdIds, async id => deleteAuthUser(request, id));
    // FRESCO-1016 (A7-TEST-09): on the post-deploy smoke the users live in the REAL shared Supabase, so a user
    // left behind is data in production that nobody is told about. `E2E_STRICT_CLEANUP=1` (set by that workflow)
    // makes a failed delete fail the run; everywhere else it stays best-effort, as it always was.
    if (failed.length > 0 && process.env.E2E_STRICT_CLEANUP === '1') {
      throw new Error(`[test-user-factory] ${failed.length} test user(s) could NOT be deleted and are still in the database: ${failed.join(', ')}`);
    }
  };

  return { factory, cleanupAll };
}

const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const;
const TIPOS = ['desayuno', 'comida', 'cena'] as const;

/**
 * Seeds a full current-week plan (21 slots, one real recipe per `tipo_plato`,
 * distinct names so a caller can assert "swapped" vs "unchanged" the same
 * way `calendario.steps.ts` originally did against the shared `PRO_USER_EMAIL`
 * account's plan) for `testUser`'s own current week.
 */
export async function seedFullWeekMenu(request: APIRequestContext, testUser: TestUser, options: { createdHoursAgo?: number } = {}): Promise<{ planId: string, comidaNombre: string, cenaNombre: string }> {
  const headers = restHeaders(testUser.accessToken);
  const { semanaIso, fechaInicio } = currentWeekMonday();

  const recipesByTipo: Record<string, { id: string, nombre: string }> = {};
  for (const tipo of TIPOS) {
    const res = await request.get(
      `${supabaseUrl()}/rest/v1/recipes?select=id,nombre&clasificacion->>tipo_plato=eq.${tipo}&limit=1`,
      { headers },
    );
    const [recipe] = await res.json() as { id: string, nombre: string }[];
    if (!recipe) { throw new Error(`No hay ninguna receta de tipo ${tipo} en el catálogo para sembrar el fixture.`); }
    recipesByTipo[tipo] = recipe;
  }

  // FRESCO-777: authenticated cannot INSERT meal_plans / meal_plan_recipes any
  // more (only generate-meal-plan writes them); fixtures seed as service role.
  // FRESCO-1149: a 5xx from the gateway is retried like the other seeding writes (FRESCO-1136). A 409 after such a
  // retry means the first attempt did reach the database (`unique_user_semana`, `unique_slot`), so the rows are
  // already there: the plan id is read back and the slots are taken as written.
  const { res: planRes, retried: planRetried } = await sendSeedRequest(async () => request.post(`${supabaseUrl()}/rest/v1/meal_plans`, {
    headers: { ...serviceRoleHeaders(), Prefer: 'return=representation' },
    // FRESCO-1397: `createdHoursAgo` makes the menu older, for the notices that start the day after it is created.
    data: { user_id: testUser.id, semana_iso: semanaIso, fecha_inicio: fechaInicio, advertencias: [], ...(options.createdHoursAgo ? { created_at: new Date(Date.now() - options.createdHoursAgo * 3_600_000).toISOString() } : {}) },
  }));
  let planRows: { id: string }[];
  if (planRes.ok()) {
    planRows = await planRes.json() as { id: string }[];
  }
  else if (planRetried && planRes.status() === 409) {
    const existing = await request.get(
      `${supabaseUrl()}/rest/v1/meal_plans?select=id&user_id=eq.${testUser.id}&semana_iso=eq.${semanaIso}`,
      { headers: serviceRoleHeaders() },
    );
    planRows = await existing.json() as { id: string }[];
  }
  else {
    throw new Error(`Failed to seed meal_plans: ${planRes.status()} ${await planRes.text()}`);
  }
  const [plan] = planRows;
  if (!plan) { throw new Error('Failed to seed meal_plans: the plan row is not there after a retried write.'); }

  const slots = DIAS.flatMap(dia => TIPOS.map(tipo => ({
    meal_plan_id: plan.id,
    recipe_id: recipesByTipo[tipo].id,
    dia,
    tipo_plato: tipo,
  })));
  const { res: slotsRes, retried: slotsRetried } = await sendSeedRequest(async () => request.post(`${supabaseUrl()}/rest/v1/meal_plan_recipes`, { headers: serviceRoleHeaders(), data: slots }));
  if (!slotsRes.ok() && !(slotsRetried && slotsRes.status() === 409)) { throw new Error(`Failed to seed meal_plan_recipes: ${slotsRes.status()} ${await slotsRes.text()}`); }

  return { planId: plan.id, comidaNombre: recipesByTipo.comida.nombre, cenaNombre: recipesByTipo.cena.nombre };
}

/**
 * Seeds a real "last week, all slots cocinada" plan for `testUser` — the
 * real history `get_recent_recipe_marks()` (2-week window, ADR-0006) needs
 * to find, same fixture `aprendizaje-pro.steps.ts` originally seeded on the
 * shared `PRO_USER_EMAIL` account.
 */
export async function seedLastWeekCookedHistory(request: APIRequestContext, testUser: TestUser): Promise<void> {
  await seedLastWeekMenu(request, testUser, { unmarked: 0 });
}

/**
 * FRESCO-1398 — last week's menu for `testUser`, 21 slots, of which the first `unmarked` are still `pendiente`
 * (lunes desayuno, comida, cena, then martes desayuno, comida...) and the rest `cocinada`. With `unmarked: 0` it is
 * the history `seedLastWeekCookedHistory` has always written.
 */
export async function seedLastWeekMenu(request: APIRequestContext, testUser: TestUser, options: { unmarked: number }): Promise<void> {
  const lastMonday = mondayOfWeekContaining(new Date());
  lastMonday.setUTCDate(lastMonday.getUTCDate() - 7);
  await seedPastMenu(request, testUser, lastMonday, slot => (slot < options.unmarked ? 'pendiente' : 'cocinada'));
}

/**
 * FRESCO-1399 — the previous Madrid month, named the way the monthly summary does: `mes` (`YYYY-MM`), `nombre`
 * («noviembre») and the first Monday inside it, the week that belongs to that month. Computed from the date of the run,
 * so a scenario about "last month" holds on any day (it needs `MONTHLY_SUMMARY_FROM` below that month, see `.env.ci`).
 */
export function previousMadridMonth(now: Date = new Date()): { mes: string, nombre: string, firstMonday: Date } {
  const [year, month] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(now).split('-').map(Number);
  const first = new Date(Date.UTC(year, month - 2, 1));
  const firstMonday = new Date(first);
  while (firstMonday.getUTCDay() !== 1) { firstMonday.setUTCDate(firstMonday.getUTCDate() + 1); }
  return {
    mes: first.toISOString().slice(0, 7),
    nombre: new Intl.DateTimeFormat('es-ES', { month: 'long', timeZone: 'UTC' }).format(first),
    firstMonday,
  };
}

/**
 * FRESCO-1399 — one full menu in the previous Madrid month, every dish marked: the first 12 `cocinada`, the other 9
 * `descartada`. All marked, so no "Platos sin marcar" notice can light the bell when that week is also last week.
 */
export async function seedPreviousMonthMenu(request: APIRequestContext, testUser: TestUser): Promise<void> {
  await seedPastMenu(request, testUser, previousMadridMonth().firstMonday, slot => (slot < 12 ? 'cocinada' : 'descartada'));
}

async function seedPastMenu(request: APIRequestContext, testUser: TestUser, monday: Date, estadoOf: (slot: number) => 'pendiente' | 'cocinada' | 'descartada'): Promise<void> {
  const headers = restHeaders(testUser.accessToken);

  const recipesRes = await request.get(`${supabaseUrl()}/rest/v1/recipes?select=id&limit=5`, { headers });
  const recipes = await recipesRes.json() as { id: string }[];
  if (recipes.length === 0) { throw new Error('No recipes available in the catalog to seed the fixture.'); }

  const semanaIso = isoWeekOf(monday);
  // FRESCO-1219: a 502 from the gateway while writing the history failed a scenario (run 45891399506). Same retry
  // as `seedFullWeekMenu`: a 409 after a retried 5xx means the first attempt was committed (`unique_user_semana`,
  // `unique_slot`), so the plan id is read back and the slots are taken as written.
  const { res: planRes, retried: planRetried } = await sendSeedRequest(async () => request.post(`${supabaseUrl()}/rest/v1/meal_plans`, {
    headers: { ...serviceRoleHeaders(), Prefer: 'return=representation' },
    data: {
      user_id: testUser.id,
      semana_iso: semanaIso,
      fecha_inicio: monday.toISOString().slice(0, 10),
      advertencias: [],
    },
  }));
  let planRows: { id: string }[];
  if (planRes.ok()) {
    planRows = await planRes.json() as { id: string }[];
  }
  else if (planRetried && planRes.status() === 409) {
    const existing = await request.get(
      `${supabaseUrl()}/rest/v1/meal_plans?select=id&user_id=eq.${testUser.id}&semana_iso=eq.${semanaIso}`,
      { headers: serviceRoleHeaders() },
    );
    planRows = await existing.json() as { id: string }[];
  }
  else {
    throw new Error(`Failed to seed last week's meal_plans: ${planRes.status()} ${await planRes.text()}`);
  }
  const [lastWeekPlan] = planRows;
  if (!lastWeekPlan) { throw new Error('Failed to seed last week\'s meal_plans: the plan row is not there after a retried write.'); }

  const lastWeekSlots = DIAS.flatMap((dia, dIdx) => TIPOS.map((tipo, tIdx) => ({
    meal_plan_id: lastWeekPlan.id,
    recipe_id: recipes[dIdx % recipes.length].id,
    dia,
    tipo_plato: tipo,
    estado: estadoOf(dIdx * TIPOS.length + tIdx),
  })));
  const { res: seedRes, retried: seedRetried } = await sendSeedRequest(async () => request.post(`${supabaseUrl()}/rest/v1/meal_plan_recipes`, { headers: serviceRoleHeaders(), data: lastWeekSlots }));
  if (!seedRes.ok() && !(seedRetried && seedRes.status() === 409)) { throw new Error(`Failed to seed last week's history: ${seedRes.status()} ${await seedRes.text()}`); }
}

/**
 * Real, deterministic (no Gemini call, ADR-0005/ADR-0006) generation of
 * `testUser`'s CURRENT week plan via the real `generate-meal-plan` edge
 * function — used wherever a scenario needs a real menu to exist (e.g. before
 * `/shopping-list` will offer "Generar lista de la compra") without caring
 * about its exact contents.
 */
export async function generateCurrentWeekPlan(request: APIRequestContext, testUser: TestUser, options: { timeoutMs?: number } = {}): Promise<void> {
  const headers = restHeaders(testUser.accessToken);
  const { semanaIso, fechaInicio } = currentWeekMonday();

  // FRESCO-1219: a 502 from the gateway of the local stack ("Connection reset by peer" from PostgREST, seen in run
  // 44934372466) reaches the caller as this function's 500 "Error guardando el plan en la BD". It is retried like
  // the other seeding writes (FRESCO-1136). A 409 after such a retry means the first attempt was committed, so the
  // plan is already there; a 409 with no earlier 5xx is still a real conflict.
  const { res: genRes, retried } = await sendSeedRequest(async () => request.post(`${supabaseUrl()}/functions/v1/generate-meal-plan`, {
    headers,
    data: { semana_iso: semanaIso, fecha_inicio: fechaInicio },
    timeout: options.timeoutMs ?? 120_000,
  }));
  if (!genRes.ok() && !(retried && genRes.status() === 409)) {
    throw new Error(`generate-meal-plan failed: ${genRes.status()} ${await genRes.text()}`);
  }
}

/**
 * Puts a warning on `testUser`'s CURRENT week plan (`meal_plans.advertencias`),
 * the same field the generator fills when a food-safety filter could not be
 * honored. Fixtures need it when a scenario must see the `/menu` warning banner
 * next to something else: with `advertencias: []` the banner is not rendered at
 * all, and "never mixes with the banner" would have nothing to check (FRESCO-797).
 * Run it AFTER `generateCurrentWeekPlan`, which creates the row. It goes through
 * the user's own token (RLS `meal_plans_update_own`): `service_role` has no
 * UPDATE on `meal_plans` (20261002072502), which is why the first attempt 403'd.
 */
export async function seedPlanWarning(request: APIRequestContext, testUser: TestUser, advertencia: string): Promise<void> {
  const { semanaIso } = currentWeekMonday();
  const res = await request.patch(
    `${supabaseUrl()}/rest/v1/meal_plans?user_id=eq.${testUser.id}&semana_iso=eq.${semanaIso}`,
    { headers: { ...restHeaders(testUser.accessToken), Prefer: 'return=representation' }, data: { advertencias: [advertencia] } },
  );
  if (!res.ok()) { throw new Error(`Failed to seed the plan warning: ${res.status()} ${await res.text()}`); }
  const rows = await res.json() as unknown[];
  if (rows.length === 0) { throw new Error('seedPlanWarning found no current-week plan to update — generate it first.'); }
}

/**
 * FRESCO-367: seeds the shopping list for `testUser`'s current-week plan via
 * the real Edge Function (deterministic — no LLM). Used by the `@lista-compra`
 * scenarios that need "a list already exists" without paying that generation
 * cost through the UI's automatic first-visit path (which those scenarios
 * aren't testing). `unique_user_semana` guarantees one plan per user, so the
 * plain `user_id` lookup is unambiguous.
 */
export async function seedShoppingListForCurrentPlan(request: APIRequestContext, testUser: TestUser): Promise<void> {
  const headers = restHeaders(testUser.accessToken);

  const planRes = await request.get(
    `${supabaseUrl()}/rest/v1/meal_plans?user_id=eq.${testUser.id}&select=id&limit=1`,
    { headers },
  );
  const [plan] = await planRes.json() as { id: string }[];
  if (!plan) { throw new Error('seedShoppingListForCurrentPlan: no meal plan found — call generateCurrentWeekPlan first.'); }

  // FRESCO-1219: the rate-limit RPC behind this function answered 502 from the gateway (run 44934372466) and the
  // function turned it into a 500, so a 5xx is retried like the other seeding writes (FRESCO-1136).
  const { res: genRes } = await sendSeedRequest(async () => request.post(`${supabaseUrl()}/functions/v1/generate-shopping-list`, {
    headers,
    data: { meal_plan_id: plan.id },
    timeout: 120_000,
  }));
  // 409 = list already exists (also what a retry finds when the first attempt was committed) — fine, the scenario
  // just needs one to be there.
  if (!genRes.ok() && genRes.status() !== 409) {
    throw new Error(`generate-shopping-list failed: ${genRes.status()} ${await genRes.text()}`);
  }
}
