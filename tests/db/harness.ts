/**
 * DB-integration test harness (FRESCO-464) — `bun test`, real Postgres, NOT e2e.
 *
 * This is the project's first test layer that runs against a real database
 * instead of a mocked `db.rpc` / mocked PostgREST client. It exists to satisfy
 * `.agents/skills/sprint-development/references/rpc-authorization.md` §5: a
 * `SECURITY DEFINER` function with a caller-supplied identity/scope parameter
 * needs a test that *attempts the spoof against the real database* — a mocked
 * call proves nothing about the function.
 *
 * ## What it talks to
 *
 * ONLY the Supabase CLI local stack (`supabase start`) on `127.0.0.1:54321`.
 * `assertLocalStack()` hard-refuses any non-localhost URL, the same last line of
 * defence `scripts/seed-e2e-users.ts` uses — a developer's `.env` normally
 * points `NEXT_PUBLIC_SUPABASE_URL` at the hosted project, and this harness
 * creates + deletes auth users, so it must never reach a hosted database.
 *
 * ## Credentials
 *
 * Supabase's public local-dev demo constants only (`iss: supabase-demo`),
 * read from the committed `.env.ci`. No hosted-project keys anywhere.
 *
 * ## Cleanup model (mirrors `tests/test-user-factory.ts`)
 *
 * Create a GoTrue auth user via the admin API → seed rows under that id with
 * the user's own token → `cleanupAll()` deletes the auth users → every
 * user-data table has an `ON DELETE CASCADE` FK back to `auth.users.id` /
 * `user_profiles.id`, so one admin delete removes everything the test created.
 * Uses `fetch` (not Playwright's `APIRequestContext`) so it runs under
 * `bun test`.
 */

import { join } from 'node:path';
import { getDateFromIsoWeek, getIsoWeek, getIsoWeekMonday } from '../../lib/date/iso-week';
import { hoyEnMadrid, sumarDias } from '../../lib/date/madrid-date';

export interface DbTestUser {
  id: string
  email: string
  /** A `password` grant access token → the `authenticated` Postgres role. */
  token: string
}

export interface CreateDbTestUserOptions {
  /** @default 'free' */
  plan?: 'free' | 'pro' | 'family'
  /**
   * Record a `health_data` consent for the user (FRESCO-917). The database refuses a client
   * write of allergies or diet without one, so a test that PATCHes `alergenos` / `dieta_*` with
   * the user's own token needs this.
   * @default false
   */
  healthDataConsent?: boolean
}

export interface RpcResult {
  status: number
  /** Parsed JSON body when the response had one, else the raw text, else null. */
  body: unknown
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  /** A user access token → `authenticated` role. Omit + `serviceRole` for the seed/teardown path. */
  token?: string
  serviceRole?: boolean
  body?: unknown
  prefer?: string
}

const LOCAL_STACK_URL = 'http://127.0.0.1:54321';

/**
 * Bun's native `fetch`. Under `bun test`, `bun-test-setup.ts` stashes it here
 * before happy-dom swaps the global for an XHR-backed impl that rejects the
 * plain-HTTP local stack as mixed content. Outside the runner the global is
 * already native, so the fallback is a no-op.
 */
export const nativeFetch: typeof fetch
  = (globalThis as { __FRESCO_NATIVE_FETCH__?: typeof fetch }).__FRESCO_NATIVE_FETCH__ ?? globalThis.fetch;

export function resolveUrl(): string {
  const url = process.env.DB_IT_SUPABASE_URL ?? LOCAL_STACK_URL;
  assertLocalStack(url);
  return url.replace(/\/$/, '');
}

/**
 * Refuses anything that is not the local CLI stack. A hosted URL here would
 * mean this harness is about to create and delete real auth users on a shared
 * project. Same guard shape as `scripts/seed-e2e-users.ts`.
 */
export function assertLocalStack(url: string): void {
  let host: string;
  try {
    host = new URL(url).hostname;
  }
  catch {
    throw new Error(`[db-harness] DB_IT_SUPABASE_URL is not a valid URL: ${url}`);
  }
  if (host !== '127.0.0.1' && host !== 'localhost') {
    throw new Error(
      `[db-harness] refusing to run against a non-local Supabase host: ${host}. `
      + 'DB-integration tests only run against the `supabase start` local stack.',
    );
  }
}

let cachedCiEnv: Record<string, string> | undefined;

async function ciEnv(): Promise<Record<string, string>> {
  if (cachedCiEnv) {
    return cachedCiEnv;
  }
  const parsed: Record<string, string> = {};
  try {
    const text = await Bun.file(join(import.meta.dir, '../../.env.ci')).text();
    for (const line of text.split('\n')) {
      const eq = line.indexOf('=');
      if (eq === -1) {
        continue;
      }
      const key = line.slice(0, eq).trim();
      if (/^[A-Z0-9_]+$/.test(key)) {
        parsed[key] = line.slice(eq + 1).trim();
      }
    }
  }
  catch {
    // No .env.ci (unexpected — it is committed). Fall through to process.env.
  }
  cachedCiEnv = parsed;
  return parsed;
}

export async function anonKey(): Promise<string> {
  const env = await ciEnv();
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) {
    throw new Error('[db-harness] no anon key: .env.ci is missing NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }
  return key;
}

export async function serviceRoleKey(): Promise<string> {
  const env = await ciEnv();
  const key = env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error('[db-harness] no service-role key: .env.ci is missing SUPABASE_SERVICE_ROLE_KEY');
  }
  return key;
}

/** One probe: GET `/rest/v1/` → 200 means PostgREST (and Postgres behind it) is up. */
async function probeStack(): Promise<boolean> {
  try {
    const res = await nativeFetch(`${resolveUrl()}/rest/v1/`, {
      headers: { apikey: await anonKey() },
      signal: AbortSignal.timeout(2500),
    });
    return res.ok;
  }
  catch {
    return false;
  }
}

export interface ResolveStackOptions {
  /** `true` when the suite was explicitly asked to run (`RUN_DB_INTEGRATION=1`): an unreachable stack is then an ERROR, never a skip. */
  required: boolean
  attempts?: number
  delayMs?: number
  /** Injected in unit tests. */
  probe?: () => Promise<boolean>
  sleep?: (ms: number) => Promise<void>
}

/**
 * FRESCO-781 (audit-6 A6-T3): fail CLOSED. Every `tests/db/*.test.ts` guards its
 * `describe` with `skipIf(!(RUN && reachable))`, so a stack that did not answer
 * a single 2.5 s probe used to skip the whole suite and let CI go green with
 * `0 pass / 117 skip` — the very net that closed the audit-4 and audit-5
 * BLOCKERs. When the run is required we retry (a stack that is still starting
 * is normal) and then THROW; only a run that was never requested may skip.
 */
export async function resolveStackReachable(opts: ResolveStackOptions): Promise<boolean> {
  const attempts = opts.attempts ?? 5;
  const delayMs = opts.delayMs ?? 2000;
  const probe = opts.probe ?? probeStack;
  const sleep = opts.sleep ?? (async (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)));

  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (await probe()) {
      return true;
    }
    if (attempt < attempts) {
      await sleep(delayMs);
    }
  }

  if (opts.required) {
    throw new Error(
      `[db-harness] RUN_DB_INTEGRATION=1 but the local Supabase stack did not answer after ${attempts} attempts — refusing to skip the DB-integration suite silently. Start it with \`supabase start\` (CI: the "Start local Supabase" step).`,
    );
  }
  return false;
}

// Cached per process: every test file calls `stackReachable()` at import time,
// and a dead stack must cost one retry window, not one per file.
let cachedReachability: Promise<boolean> | undefined;

export async function stackReachable(): Promise<boolean> {
  cachedReachability ??= resolveStackReachable({ required: process.env.RUN_DB_INTEGRATION === '1' }).then(async (up) => {
    if (up) {
      await warmEdgeFunctions();
    }
    return up;
  });
  return cachedReachability;
}

/**
 * FRESCO-975: the local functions runtime boots a function's worker on its
 * first request, and on a loaded CI runner that boot outlasts bun's 5 s test
 * timeout. The first test of `delete-catalog-recipe` ("401 when called with no
 * token") hit 5001 ms while the next call to the same function took 5 ms.
 * Warming here, at import time, keeps the boot out of any test's clock.
 *
 * Only the functions with a tokenless 401 contract in tests/db/edge-functions
 * are listed, so the warm-up request is one those tests already send. Best
 * effort: a failure is ignored and the tests assert as before.
 */
const WARM_FUNCTIONS = [
  'delete-account',
  'delete-catalog-recipe',
  'generate-meal-plan',
  'generate-shopping-list',
  'get-shopping-list-suggestions',
  'reassign-guest-data',
  'send-daily-meal-push',
  'send-weekly-reengagement-push',
  'update-recipe-status',
] as const;

const WARM_TIMEOUT_MS = 30_000;

async function warmEdgeFunctions(): Promise<void> {
  const apikey = await anonKey();
  await Promise.all(WARM_FUNCTIONS.map(async (name) => {
    try {
      await nativeFetch(`${resolveUrl()}/functions/v1/${name}`, {
        method: 'POST',
        headers: { 'apikey': apikey, 'Content-Type': 'application/json' },
        body: '{}',
        signal: AbortSignal.timeout(WARM_TIMEOUT_MS),
      });
    }
    catch {
      // Best effort: the tests that follow assert the real contract.
    }
  }));
}

async function request(path: string, opts: RequestOptions = {}): Promise<RpcResult> {
  const method = opts.method ?? 'GET';
  const apikey = opts.serviceRole ? await serviceRoleKey() : await anonKey();
  const bearer = opts.serviceRole ? apikey : opts.token;
  const headers: Record<string, string> = { apikey, 'Content-Type': 'application/json' };
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }
  if (opts.prefer) {
    headers.Prefer = opts.prefer;
  }

  const res = await nativeFetch(`${resolveUrl()}${path}`, {
    method,
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });

  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    }
    catch {
      body = text;
    }
  }
  return { status: res.status, body };
}

/** Call a PostgREST RPC endpoint. `token` → `authenticated`; omit + `serviceRole: true` for the service path. */
export async function rpc(
  fn: string,
  args: Record<string, unknown>,
  opts: { token?: string, serviceRole?: boolean } = {},
): Promise<RpcResult> {
  return request(`/rest/v1/rpc/${fn}`, {
    method: 'POST',
    token: opts.token,
    serviceRole: opts.serviceRole,
    body: args,
  });
}

/** Table read/write over PostgREST. `query` is the raw querystring, e.g. `id=eq.<uuid>&select=*`. */
export async function rest(
  table: string,
  opts: RequestOptions & { query?: string } = {},
): Promise<RpcResult> {
  const qs = opts.query ? `?${opts.query}` : '';
  return request(`/rest/v1/${table}${qs}`, opts);
}

/**
 * Every row of a table, read in pages: PostgREST caps one response at 1000 rows
 * (`max_rows`), so a bare `limit=3000` silently returns the first 1000. A check
 * that must cover the WHOLE catalogue (more than 1000 recipes) reads it with this.
 */
export async function restAll<Row>(
  table: string,
  opts: RequestOptions & { select: string, order: string },
): Promise<Row[]> {
  const PAGE = 1000;
  const rows: Row[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const res = await rest(table, {
      ...opts,
      query: `select=${opts.select}&order=${opts.order}&limit=${PAGE}&offset=${offset}`,
    });
    const page = res.body as Row[];
    rows.push(...page);
    if (page.length < PAGE) {
      return rows;
    }
  }
}

export interface FunctionCallResult {
  status: number
  /** Parsed JSON body when the response had one, else the raw text, else null. */
  body: unknown
}

/** Calls a Supabase Edge Function on the local stack over real HTTP (not mocked). */
export async function callFunction(
  name: string,
  opts: { token?: string, body?: unknown } = {},
): Promise<FunctionCallResult> {
  const headers: Record<string, string> = { 'apikey': await anonKey(), 'Content-Type': 'application/json' };
  if (opts.token) { headers.Authorization = `Bearer ${opts.token}`; }
  const res = await nativeFetch(`${resolveUrl()}/functions/v1/${name}`, {
    method: 'POST',
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    }
    catch {
      body = text;
    }
  }
  return { status: res.status, body };
}

async function createAuthUser(email: string, password: string): Promise<string> {
  const key = await serviceRoleKey();
  const res = await nativeFetch(`${resolveUrl()}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { 'apikey': key, 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  if (!res.ok) {
    throw new Error(`[db-harness] create auth user failed: ${res.status} ${await res.text()}`);
  }
  const json = await res.json() as { id: string };
  return json.id;
}

async function deleteAuthUser(id: string): Promise<void> {
  const key = await serviceRoleKey();
  const res = await nativeFetch(`${resolveUrl()}/auth/v1/admin/users/${id}`, {
    method: 'DELETE',
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`[db-harness] delete auth user ${id} failed: ${res.status} ${await res.text()}`);
  }
}

async function passwordGrant(email: string, password: string): Promise<string> {
  const res = await nativeFetch(`${resolveUrl()}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { 'apikey': await anonKey(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    throw new Error(`[db-harness] password grant failed: ${res.status} ${await res.text()}`);
  }
  const json = await res.json() as { access_token: string };
  return json.access_token;
}

async function seedProfileRow(
  id: string,
  accessToken: string,
  plan: NonNullable<CreateDbTestUserOptions['plan']>,
): Promise<void> {
  // Two-step seed, exactly as `tests/test-user-factory.ts`: the row is INSERTed
  // with the user's own token and no `plan` override, so it DB-defaults to
  // 'free'. A paid plan is a second write with the service-role key — the only
  // role `protect_subscription_columns` (ADR-0007) lets touch subscription
  // columns.
  const insert = await rest('user_profiles', {
    method: 'POST',
    token: accessToken,
    prefer: 'return=minimal',
    body: { id },
  });
  if (insert.status >= 300) {
    throw new Error(`[db-harness] seed user_profiles(${id}) failed: ${insert.status} ${JSON.stringify(insert.body)}`);
  }
  if (plan === 'free') {
    return;
  }
  const patch = await rest('user_profiles', {
    method: 'PATCH',
    serviceRole: true,
    query: `id=eq.${id}`,
    prefer: 'return=minimal',
    body: { plan },
  });
  if (patch.status >= 300) {
    throw new Error(`[db-harness] set plan=${plan} for ${id} failed: ${patch.status} ${JSON.stringify(patch.body)}`);
  }
}

/**
 * Records consent rows for `userId` the way the server does: through `record_consents` with the
 * service role. The registry has no INSERT grant for a client role (FRESCO-1007), so a test that
 * needs "this user already consented" cannot write the table with the user's own token any more.
 * The version is the test's to choose, because the route's constant is not the point of the fixture.
 */
export async function recordConsentRows(userId: string, kinds: string[], version = 'db-test'): Promise<RpcResult> {
  return rpc('record_consents', { p_user_id: userId, p_kinds: kinds, p_version: version }, { serviceRole: true });
}

export interface DbTestContext {
  /** Create + track an isolated auth user with a seeded `user_profiles` row. */
  createUser: (options?: CreateDbTestUserOptions) => Promise<DbTestUser>
  /** Delete every auth user this context created (cascade removes their data). */
  cleanupAll: () => Promise<void>
}

/**
 * One `{ createUser, cleanupAll }` pair per test file. Wire `cleanupAll` into an
 * `afterAll` (or `afterEach`) so a failed assertion never leaks a user into the
 * stack.
 */
export function createDbTestContext(): DbTestContext {
  const createdIds: string[] = [];

  const createUser = async (options: CreateDbTestUserOptions = {}): Promise<DbTestUser> => {
    const email = `hola.frescoapp+dbit-${crypto.randomUUID()}@gmail.com`;
    const password = `Db-It-${crypto.randomUUID()}-Aa1!`;
    const id = await createAuthUser(email, password);
    createdIds.push(id);
    const token = await passwordGrant(email, password);
    await seedProfileRow(id, token, options.plan ?? 'free');
    if (options.healthDataConsent) {
      const consent = await recordConsentRows(id, ['health_data']);
      if (consent.status >= 300) {
        throw new Error(`[db-harness] health_data consent for ${id} failed: ${consent.status} ${JSON.stringify(consent.body)}`);
      }
    }
    return { id, email, token };
  };

  const cleanupAll = async (): Promise<void> => {
    await Promise.all(createdIds.map(async (id) => {
      try {
        await deleteAuthUser(id);
      }
      catch (error) {
        console.error(`[db-harness] cleanup failed for ${id}:`, error);
      }
    }));
    createdIds.length = 0;
  };

  return { createUser, cleanupAll };
}

const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const;

/** Seeds a meal plan for `user` in a far-future week (no collision with any real plan). */
export async function seedMealPlan(
  user: DbTestUser,
  opts: { semanaIso?: string, fechaInicio?: string } = {},
): Promise<{ id: string, semanaIso: string }> {
  const semanaIso = opts.semanaIso ?? '2099-W01';
  const fechaInicio = opts.fechaInicio ?? '2099-01-05';
  // FRESCO-777: `authenticated` cannot INSERT into meal_plans / meal_plan_recipes
  // any more (only the generate-meal-plan Edge Function writes them), so the
  // fixtures seed through the service-role path, like the other seed helpers.
  const res = await rest('meal_plans', {
    method: 'POST',
    serviceRole: true,
    prefer: 'return=representation',
    body: { user_id: user.id, semana_iso: semanaIso, fecha_inicio: fechaInicio, advertencias: [] },
  });
  if (res.status >= 300 || !Array.isArray(res.body)) {
    throw new Error(`[db-harness] seedMealPlan failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { id: (res.body[0] as { id: string }).id, semanaIso };
}

/**
 * N catalog recipe ids (the local stack's seed loads 1000). Active recipes only
 * (FRESCO-879): `recipes` also holds soft-deleted rows (`activo = false`, which
 * `get_filtered_recipes` never returns), and a test that picks one as the
 * recipe to place or substitute fails with a validation error instead of the
 * behaviour it is about. `includeInactive` is for the one caller that only needs
 * many existing ids as favorite targets (the 1000-favorites quota), where the
 * ~600 active recipes are not enough.
 */
export async function catalogRecipeIds(
  user: DbTestUser,
  count: number,
  { includeInactive = false }: { includeInactive?: boolean } = {},
): Promise<string[]> {
  const active = includeInactive ? '' : '&activo=eq.true';
  const res = await rest('recipes', { token: user.token, query: `select=id${active}&order=id.asc&limit=` });
  if (!Array.isArray(res.body) || res.body.length < count) {
    throw new Error(`[db-harness] catalogRecipeIds: expected ${count}, got ${JSON.stringify(res.body)}`);
  }
  return (res.body as { id: string }[]).map(r => r.id);
}

/**
 * Seeds `meal_plan_recipes` rows for `planId`. Each entry gets a distinct day so
 * the `(meal_plan_id, dia, tipo_plato)` uniqueness never trips.
 */
export async function seedSlots(
  user: DbTestUser,
  planId: string,
  slots: { recipeId: string | null, tipoPlato: 'desayuno' | 'comida' | 'cena', estado?: string }[],
): Promise<string[]> {
  const rows = slots.map((s, i) => ({
    meal_plan_id: planId,
    recipe_id: s.recipeId,
    dia: DIAS[i % DIAS.length],
    tipo_plato: s.tipoPlato,
    estado: s.estado ?? 'pendiente',
  }));
  const res = await rest('meal_plan_recipes', {
    method: 'POST',
    serviceRole: true,
    prefer: 'return=representation',
    body: rows,
  });
  if (res.status >= 300 || !Array.isArray(res.body)) {
    throw new Error(`[db-harness] seedSlots failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return (res.body as { id: string }[]).map(r => r.id);
}

/** Seeds a `shopping_lists` row for `planId` owned by `user`. */
export async function seedShoppingList(
  user: DbTestUser,
  planId: string,
  items: unknown[] = [{ nombre: 'Verduras', orden: 1, items: [{ nombre: 'Tomate', comprado: false }] }],
): Promise<string> {
  const res = await rest('shopping_lists', {
    method: 'POST',
    token: user.token,
    prefer: 'return=representation',
    body: { user_id: user.id, meal_plan_id: planId, items },
  });
  if (res.status >= 300 || !Array.isArray(res.body)) {
    throw new Error(`[db-harness] seedShoppingList failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return (res.body[0] as { id: string }).id;
}

/**
 * The ISO week `offset` weeks from today in Madrid, as `copy_meal_plan_to_week` expects it (FRESCO-1012: that
 * function only targets the current week, `0`, or the next one, `1`).
 */
export function plannedWeek(offset: number): { semanaIso: string, fechaInicio: string } {
  const day = new Date(`${sumarDias(hoyEnMadrid(), offset * 7)}T12:00:00Z`);
  return { semanaIso: getIsoWeek(day), fechaInicio: getIsoWeekMonday(day) };
}

/** Week `n` (1-52) of 2099 with its real Monday: a plan the CHECK on `meal_plans` accepts and no real plan collides with. */
export function farWeek(n: number): { semanaIso: string, fechaInicio: string } {
  const semanaIso = `2099-W${String(n).padStart(2, '0')}`;
  return { semanaIso, fechaInicio: getDateFromIsoWeek(semanaIso).toISOString().slice(0, 10) };
}
