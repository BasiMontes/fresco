import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';
import { getMonthlySummaryNotice } from '../monthly-summary';
import { UserProfileError } from './errors';
import { isPaymentFailedAlertActive } from './plan';

/**
 * Whether the CURRENTLY authenticated user has any unseen Centro de Avisos
 * notice (FRESCO-234, `/menu`'s bell-icon badge) — a binary dot indicator,
 * not a count, so this only ever needs a boolean OR across the same
 * booleans that already gate each notice section on `/notifications`:
 * the welcome notice (`aviso_bienvenida_visto`), the routes notice
 * (`aviso_rutas_descartado`), and the payment-failed alert (`plan === 'pro'`
 * with a non-null `payment_failed_at`, same gate as `/profile`'s card).
 * FRESCO-1395 adds new recipes: a recipe published after the person last
 * opened the Centro de Avisos that fits their diet and allergies
 * (`has_unseen_new_recipes`, asked only when nothing else is unseen).
 * FRESCO-1397 adds "Hacer la compra" (`get_shopping_notice`, asked before the
 * recipes because it is the cheaper of the two). FRESCO-1398 adds "Platos sin
 * marcar" (`get_unmarked_dishes_notice`), asked right after the shopping
 * notice. FRESCO-1399 adds "Resumen del mes" (`get_monthly_summary_notice`), asked right after the unmarked dishes
 * notice and before the recipes. All four functions read
 * `auth.uid()`, so they always answer for the session user, which is the only
 * user this is ever called for. Same conservative-default
 * pattern as `getShouldShowWelcomeNotice`: a missing profile row just means
 * nothing is unseen.
 */
export async function getHasUnseenNotifications(
  client: SupabaseClient<Database>,
  userId?: string,
): Promise<boolean> {
  let resolvedUserId = userId;

  if (!resolvedUserId) {
    const { data: { user }, error: userError } = await client.auth.getUser();

    if (userError || !user) {
      throw new UserProfileError('No hay una sesión autenticada para leer el perfil.');
    }

    resolvedUserId = user.id;
  }

  const { data, error } = await client
    .from('user_profiles')
    .select('aviso_bienvenida_visto, aviso_rutas_descartado, payment_failed_at, plan')
    .eq('id', resolvedUserId)
    .maybeSingle();

  if (error) {
    throw new UserProfileError(`No se pudo leer el perfil: ${error.message}`);
  }

  if (!data) {
    return false;
  }

  if (!data.aviso_bienvenida_visto
    || !data.aviso_rutas_descartado
    || isPaymentFailedAlertActive(data.plan, data.payment_failed_at)) {
    return true;
  }

  if (await getShoppingNotice(client)) {
    return true;
  }

  if (await getUnmarkedDishesNotice(client)) {
    return true;
  }

  if (await getMonthlySummaryNotice(client)) {
    return true;
  }

  const { data: hasNewRecipes, error: recipesError } = await client.rpc('has_unseen_new_recipes');

  if (recipesError) {
    throw new UserProfileError(`No se pudieron comprobar las recetas nuevas: ${recipesError.message}`);
  }

  return hasNewRecipes === true;
}

/**
 * FRESCO-1395 — records that the CURRENTLY authenticated user opened the
 * Centro de Avisos, so recipes published until now stop lighting the bell
 * dot of `/menu` until the next batch. Called when `/notifications` renders,
 * like `markWelcomeNoticeSeen`. The time is the server's; recipes take the
 * database's, and a skew of a second or two between them does not matter
 * for a batch published by a migration. Public method: fails fast (throws),
 * per `references/error-handling.md`.
 */
export async function markNewRecipesSeen(
  client: SupabaseClient<Database>,
  userId?: string,
): Promise<void> {
  let resolvedUserId = userId;

  if (!resolvedUserId) {
    const { data: { user }, error: userError } = await client.auth.getUser();

    if (userError || !user) {
      throw new UserProfileError('No hay una sesión autenticada para guardar el perfil.');
    }

    resolvedUserId = user.id;
  }

  const { error } = await client
    .from('user_profiles')
    .update({ aviso_recetas_visto_at: new Date().toISOString() })
    .eq('id', resolvedUserId);

  if (error) {
    throw new UserProfileError(`No se pudo guardar el perfil: ${error.message}`);
  }
}

/**
 * Whether the Centro de Avisos welcome notice (FRESCO-224) should be shown to
 * the CURRENTLY authenticated user. Same conservative-default pattern as
 * `getUserPlan`/`getUserNombre`: a missing profile row (onboarding not
 * completed) is not an error — it just means the notice stays hidden, same as
 * a row that already has it marked seen.
 */
export async function getShouldShowWelcomeNotice(
  client: SupabaseClient<Database>,
  userId?: string,
): Promise<boolean> {
  let resolvedUserId = userId;

  if (!resolvedUserId) {
    const { data: { user }, error: userError } = await client.auth.getUser();

    if (userError || !user) {
      throw new UserProfileError('No hay una sesión autenticada para leer el perfil.');
    }

    resolvedUserId = user.id;
  }

  const { data, error } = await client
    .from('user_profiles')
    .select('aviso_bienvenida_visto')
    .eq('id', resolvedUserId)
    .maybeSingle();

  if (error) {
    throw new UserProfileError(`No se pudo leer el perfil: ${error.message}`);
  }

  return data !== null && !data.aviso_bienvenida_visto;
}

/**
 * Marks the Centro de Avisos welcome notice (FRESCO-224) as seen for the
 * CURRENTLY authenticated user, so it never shows again. Public method —
 * fails fast (throws) rather than swallowing errors, per
 * `references/error-handling.md`, mirroring `updateNombre`.
 */
export async function markWelcomeNoticeSeen(
  client: SupabaseClient<Database>,
  userId?: string,
): Promise<void> {
  let resolvedUserId = userId;

  if (!resolvedUserId) {
    const { data: { user }, error: userError } = await client.auth.getUser();

    if (userError || !user) {
      throw new UserProfileError('No hay una sesión autenticada para guardar el perfil.');
    }

    resolvedUserId = user.id;
  }

  const { error } = await client
    .from('user_profiles')
    .update({ aviso_bienvenida_visto: true })
    .eq('id', resolvedUserId);

  if (error) {
    throw new UserProfileError(`No se pudo guardar el perfil: ${error.message}`);
  }
}

/**
 * Whether the Centro de Avisos main-routes notice (FRESCO-225) should be
 * shown to the CURRENTLY authenticated user. Same conservative-default
 * pattern as `getShouldShowWelcomeNotice`: a missing profile row (onboarding
 * not completed) is not an error — it just means the notice stays hidden,
 * same as a row that already has it marked dismissed.
 */
export async function getShouldShowRoutesNotice(
  client: SupabaseClient<Database>,
  userId?: string,
): Promise<boolean> {
  let resolvedUserId = userId;

  if (!resolvedUserId) {
    const { data: { user }, error: userError } = await client.auth.getUser();

    if (userError || !user) {
      throw new UserProfileError('No hay una sesión autenticada para leer el perfil.');
    }

    resolvedUserId = user.id;
  }

  const { data, error } = await client
    .from('user_profiles')
    .select('aviso_rutas_descartado')
    .eq('id', resolvedUserId)
    .maybeSingle();

  if (error) {
    throw new UserProfileError(`No se pudo leer el perfil: ${error.message}`);
  }

  return data !== null && !data.aviso_rutas_descartado;
}

/**
 * Marks the Centro de Avisos main-routes notice (FRESCO-225) as dismissed
 * for the CURRENTLY authenticated user, so it never shows again. Public
 * method — fails fast (throws) rather than swallowing errors, per
 * `references/error-handling.md`, mirroring `markWelcomeNoticeSeen`. Called
 * from the client (`RoutesNotice`'s dismiss button) via a browser Supabase
 * client, same pattern `NombreForm` already uses for `updateNombre`.
 */
export async function markRoutesNoticeDismissed(
  client: SupabaseClient<Database>,
  userId?: string,
): Promise<void> {
  let resolvedUserId = userId;

  if (!resolvedUserId) {
    const { data: { user }, error: userError } = await client.auth.getUser();

    if (userError || !user) {
      throw new UserProfileError('No hay una sesión autenticada para guardar el perfil.');
    }

    resolvedUserId = user.id;
  }

  const { error } = await client
    .from('user_profiles')
    .update({ aviso_rutas_descartado: true })
    .eq('id', resolvedUserId);

  if (error) {
    throw new UserProfileError(`No se pudo guardar el perfil: ${error.message}`);
  }
}

/** The menu behind the "Hacer la compra" notice of the Centro de Avisos (FRESCO-1397). */
export interface ShoppingNotice {
  mealPlanId: string
  semanaIso: string
}

/**
 * FRESCO-1397 — the "Hacer la compra" notice of the CURRENTLY authenticated user, or `null` when there is none:
 * the day after a menu is created, while its week is not over, with nothing ticked on its list and not closed.
 * The rule lives in the database (`get_shopping_notice`, SECURITY INVOKER, no identity parameter), so the bell dot
 * of `/menu` and the card of `/notifications` cannot disagree. Public method: fails fast (throws), a failed read
 * is never "no notice".
 */
export async function getShoppingNotice(client: SupabaseClient<Database>): Promise<ShoppingNotice | null> {
  const { data, error } = await client.rpc('get_shopping_notice');

  if (error) {
    throw new UserProfileError(`No se pudo comprobar el aviso de la compra: ${error.message}`);
  }

  const row = data?.[0];
  return row ? { mealPlanId: row.meal_plan_id, semanaIso: row.semana_iso } : null;
}

/**
 * FRESCO-1397 — the person closes the "Hacer la compra" notice of a week. Remembered by ISO week, not by menu, so
 * making the menu of that week again does not bring it back. Written under the person's own session, like
 * `markRoutesNoticeDismissed`: the most they can do is hide their own notice. Public method: fails fast (throws).
 */
export async function dismissShoppingNotice(
  client: SupabaseClient<Database>,
  { semanaIso, userId }: { semanaIso: string, userId?: string },
): Promise<void> {
  let resolvedUserId = userId;

  if (!resolvedUserId) {
    const { data: { user }, error: userError } = await client.auth.getUser();

    if (userError || !user) {
      throw new UserProfileError('No hay una sesión autenticada para guardar el perfil.');
    }

    resolvedUserId = user.id;
  }

  const { error } = await client
    .from('user_profiles')
    .update({ aviso_compra_descartado_semana: semanaIso })
    .eq('id', resolvedUserId);

  if (error) {
    throw new UserProfileError(`No se pudo guardar el perfil: ${error.message}`);
  }
}

/** Last week's menu behind the "Platos sin marcar" notice of the Centro de Avisos (FRESCO-1398). */
export interface UnmarkedDishesNotice {
  mealPlanId: string
  semanaIso: string
  platosSinMarcar: number
}

/**
 * FRESCO-1398 — the "Platos sin marcar" notice of the CURRENTLY authenticated user, or `null` when there is none:
 * the previous week has dishes the person never marked as cooked or discarded, and she has not closed the notice.
 * The rule lives in the database (`get_unmarked_dishes_notice`, SECURITY INVOKER, no identity parameter), so the
 * bell dot of `/menu` and the card of `/notifications` cannot disagree. Public method: fails fast (throws), a
 * failed read is never "no notice".
 */
export async function getUnmarkedDishesNotice(client: SupabaseClient<Database>): Promise<UnmarkedDishesNotice | null> {
  const { data, error } = await client.rpc('get_unmarked_dishes_notice');

  if (error) {
    throw new UserProfileError(`No se pudo comprobar el aviso de platos sin marcar: ${error.message}`);
  }

  const row = data?.[0];
  return row ? { mealPlanId: row.meal_plan_id, semanaIso: row.semana_iso, platosSinMarcar: row.platos_sin_marcar } : null;
}

/**
 * FRESCO-1398 — the person closes the "Platos sin marcar" notice of a week. Remembered by ISO week, like
 * `dismissShoppingNotice`, and written under the person's own session: the most they can do is hide their own
 * notice. Public method: fails fast (throws).
 */
export async function dismissUnmarkedDishesNotice(
  client: SupabaseClient<Database>,
  { semanaIso, userId }: { semanaIso: string, userId?: string },
): Promise<void> {
  let resolvedUserId = userId;

  if (!resolvedUserId) {
    const { data: { user }, error: userError } = await client.auth.getUser();

    if (userError || !user) {
      throw new UserProfileError('No hay una sesión autenticada para guardar el perfil.');
    }

    resolvedUserId = user.id;
  }

  const { error } = await client
    .from('user_profiles')
    .update({ aviso_platos_descartado_semana: semanaIso })
    .eq('id', resolvedUserId);

  if (error) {
    throw new UserProfileError(`No se pudo guardar el perfil: ${error.message}`);
  }
}
