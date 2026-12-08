import type { Metadata } from 'next';
import type { MenuSemanalPersistido } from '@/lib/api/meal-plan';

import { NoMenuEmptyState } from '@/components/menu/no-menu-empty-state';
import { ShoppingListGenerator } from '@/components/shopping-list/shopping-list-generator';
import { ShoppingListView } from '@/components/shopping-list/shopping-list-view';
import { getMealPlanForWeek } from '@/lib/api/meal-plan';
import { getNombresNuevos, getShoppingListForPlan } from '@/lib/api/shopping-list';
import { getUserDietaryPreferences } from '@/lib/api/user-profile';
import { getAuthUser } from '@/lib/auth/current-user';
import { isValidIsoWeek } from '@/lib/date/iso-week';
import { perfilCompraDesde } from '@/lib/grocery/product-compatibility';
import { resolverCompra } from '@/lib/grocery/shopping-list-compra';
import { createClient } from '@/lib/supabase/server';

// FRESCO-966: per-route tab title (WCAG 2.4.2); the root layout title is the fallback.
export const metadata: Metadata = { title: 'Lista de la compra · Fresco' };

/**
 * `/shopping-list` — EPIC-FRESCO-12 (STORY-FRESCO-13). Reads the current
 * week's menu, then the shopping list generated from it.
 *
 * FRESCO-367 (A4-H10): the list is now generated **automatically** — when
 * none exists yet, `ShoppingListGenerator` renders in `autoGenerate` mode and
 * fires the generation itself on mount (no manual "Generar" click). The PRD
 * always promised an automatic list and only 2/38 plans had one. The button
 * survives inside that component as the manual retry when the automatic
 * attempt fails.
 *
 * FRESCO-1397: `?semana=2026-W51` opens that week's list instead of the current week's; it is how the "Hacer la
 * compra" notice reaches the list of a menu made for next week. A value that is not a real ISO week is ignored.
 * Only the signed-in person's own plans are ever read, whatever the week says.
 *
 * Three states: no menu yet (`NoMenuEmptyState`), menu exists (list shown, or
 * auto-generated then shown), read error (manual `ShoppingListGenerator`).
 */
export default async function ShoppingListPage({ searchParams }: { searchParams?: Promise<{ semana?: string }> } = {}) {
  const supabase = await createClient();
  // FRESCO-483: resolve the session once and thread it through the reads
  // below so none of them repeat the `auth.getUser()` round trip.
  const { data: { user } } = await getAuthUser();

  const requestedSemana = (await searchParams)?.semana;
  const semanaIso = requestedSemana && isValidIsoWeek(requestedSemana) ? requestedSemana : undefined;

  let plan: MenuSemanalPersistido | null;
  try {
    plan = await getMealPlanForWeek(supabase, { userId: user?.id, semanaIso });
  }
  catch (error) {
    // Same judgment call as /menu and /calendar (STORY-FRESCO-7 batch 2):
    // falls back to the empty state rather than crashing the page.
    console.error('[/shopping-list] getMealPlanForWeek failed, falling back to empty state', error);
    plan = null;
  }

  if (!plan) {
    return (
      <div className="mx-auto max-w-2xl">
        <NoMenuEmptyState
          data-testid="shopping_list_no_menu_empty_state"
          titleAs="h1"
          title="Todavía no hay lista de la compra"
          description="Tu lista se genera a partir del menú de la semana: crea el menú y verás los ingredientes agrupados por sección, con su precio orientativo."
        />
      </div>
    );
  }

  try {
    const list = await getShoppingListForPlan(supabase, plan.mealPlanId);

    if (!list) {
      // FRESCO-367: generate automatically on this first visit.
      return (
        <div className="mx-auto max-w-2xl">
          <ShoppingListGenerator mealPlanId={plan.mealPlanId} autoGenerate />
        </div>
      );
    }

    // FRESCO-194 — "Nuevo" badge: which items weren't on last week's list.
    // `getNombresNuevos` is fail-soft (empty set on any error), so no extra
    // try/catch here.
    const nuevosNombres = await getNombresNuevos(supabase, { semanaIsoActual: plan.semanaIso, pasillosActuales: list.pasillos, userId: user?.id });

    // FRESCO-1099: the summary total is the sum of the rows, computed in the view from `compra`.
    const preferences = await getUserDietaryPreferences(supabase, user?.id).catch(() => null);
    const perfil = perfilCompraDesde(preferences);

    // FRESCO-808: prices and supermarket links resolved here, so the catalogs stay out of the client bundle.
    const compra = resolverCompra({ pasillos: list.pasillos, perfil });

    // FRESCO-1010: keyed by the stale state so a refreshed list replaces the one held in client state.
    return <ShoppingListView key={`${list.id}:${list.desactualizada ? 'stale' : 'fresh'}`} list={list} nuevosNombres={nuevosNombres} compra={compra} />;
  }
  catch (error) {
    console.error('[/shopping-list] getShoppingListForPlan failed, falling back to generator', error);
    return (
      <div className="mx-auto max-w-2xl">
        <ShoppingListGenerator mealPlanId={plan.mealPlanId} />
      </div>
    );
  }
}
