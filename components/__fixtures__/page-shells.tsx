import { History } from 'lucide-react';
import Link from 'next/link';
import { CalendarGrid } from '@/components/calendar/calendar-grid';
import { DAY_WINDOW_CLASSES } from '@/components/calendar/day-window-classes';
import { DeleteWeekButton } from '@/components/calendar/delete-week-button';
import { WeekNavigation } from '@/components/calendar/week-navigation';
import { AvailableRecipesCard } from '@/components/menu/available-recipes-card';
import { LatestRecipesSection } from '@/components/menu/latest-recipes-section';
import { MenuHeader } from '@/components/menu/menu-header';
import { MenuTodaysMeals } from '@/components/menu/menu-todays-meals';
import { SavingsEstimateCards } from '@/components/menu/savings-estimate-cards';
import { RecipeDetailView } from '@/components/recipes/recipe-detail';
import { RecipeLibrary } from '@/components/recipes/recipe-library';
import { ShoppingListView } from '@/components/shopping-list/shopping-list-view';
import { AllergenReminder } from '@/components/ui/allergen-reminder';
import { makeFixtureCompra, makeFixtureRecipe, makeFixtureRecipes, makeFixtureShoppingList, makeFixtureWeekGrid } from '@/lib/fixtures/recipe';
import { EMPTY_FILTER_STATE } from '@/lib/recipes/recipe-filters';

const FIXTURE_SEMANA_ISO = '2026-W01';
const FIXTURE_MONDAY_ISO = '2026-01-05';

/**
 * Fixture-fed shells mirroring each real page's happy-path layout — used
 * ONLY by `app/dev/skeleton-capture/page.tsx` (boneyard's CLI capture
 * target) and never rendered to a real user. Kept here, not inlined in the
 * capture page, so a future layout change to a real page has one obvious
 * place to update the matching fixture shape too.
 */

export function MenuPageFixture() {
  const { menu, slotIds, estados } = makeFixtureWeekGrid();
  // FRESCO-1345: the same components the page renders, in the same order and the same wrapper, so the skeleton
  // captured from here cannot drift from the page. `components/__fixtures__/page-shells.test.ts` holds the two
  // together. The conditional blocks of the page (push prompt, notices) are left out on purpose.
  const plan = { mealPlanId: 'fixture-plan', semanaIso: FIXTURE_SEMANA_ISO, menu, slotIds, estados, advertencias: [], explicacionAprendizaje: null };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <MenuHeader nombre="Ana" hasUnseenNotifications={false} />

      <div className="grid grid-cols-2 gap-4">
        <AvailableRecipesCard count={625} />
        <SavingsEstimateCards costeEstimado={45} />
      </div>

      <AllergenReminder />

      <MenuTodaysMeals plan={plan} favoriteIds={new Set()} mondayIso={FIXTURE_MONDAY_ISO} hoyIso={FIXTURE_MONDAY_ISO} />

      <LatestRecipesSection recipes={makeFixtureRecipes(6)} favoriteRecipeIds={new Set()} />
    </div>
  );
}

export function RecipesPageFixture() {
  // FRESCO-1362: the page's own heading and the real `RecipeLibrary`, so the search row, the filter button and the
  // grid cannot drift from the page. `components/__fixtures__/page-shells.test.ts` holds the two together.
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-h2">Biblioteca</h1>
      <p className="mt-1 text-body-md text-tertiary">
        Descubre recetas de tu catálogo, dentro de tu perfil de seguridad alimentaria.
      </p>

      <h2 className="sr-only">Recetas del catálogo</h2>
      <RecipeLibrary
        recipes={makeFixtureRecipes(8)}
        total={12}
        page={1}
        facets={{ mealTypes: {}, cocinas: {}, dietas: {}, alergenos: {} }}
        appliedFilters={EMPTY_FILTER_STATE}
        query=""
        recetasPropias={[]}
        favoriteRecipeIds={new Set()}
      />
    </div>
  );
}

/** Mirrors `/recipes/[id]`'s own outer container (page.tsx). */
export function RecipeDetailPageFixture() {
  return (
    <div className="mx-auto max-w-2xl">
      <RecipeDetailView
        detail={{ kind: 'catalogo', receta: makeFixtureRecipe() }}
        initialIsFavorite={false}
      />
    </div>
  );
}

export function CalendarPageFixture() {
  const { menu, slotIds, estados } = makeFixtureWeekGrid();

  // FRESCO-1362: the same wrapper, header and blocks as the page's week view. The conditional blocks (budget
  // warning, advertencias banner, learning bridge) are left out on purpose, as in `MenuPageFixture`.
  return (
    <div className="mx-auto max-w-7xl space-y-12">
      <div>
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1">
            <h1 className="text-h2">Calendario semanal</h1>
          </div>
          <div className="flex items-center gap-2">
            <WeekNavigation semanaIso={FIXTURE_SEMANA_ISO} mondayIso={FIXTURE_MONDAY_ISO} />
            <DeleteWeekButton mealPlanId="fixture-meal-plan" platos={21} />
          </div>
        </div>
        <p className="@container mt-1 text-body-md text-tertiary">
          <span className={DAY_WINDOW_CLASSES[2].hiddenBelow}>Arrastra cualquier plato para reorganizar tu semana.</span>
        </p>
        <Link
          href="/historial"
          className="-my-1.5 mt-1 inline-flex items-center gap-1 py-1.5 text-body-sm text-primary hover:underline"
        >
          <History className="size-4" aria-hidden="true" />
          Ver semanas anteriores
        </Link>
      </div>

      <CalendarGrid initialMenu={menu} slotIds={slotIds} initialEstados={estados} mondayIso={FIXTURE_MONDAY_ISO} hoyIso={FIXTURE_MONDAY_ISO} />
    </div>
  );
}

export function ShoppingListPageFixture() {
  // FRESCO-1362: the page passes the purchase data of every row (price and supermarket link), so the fixture does too.
  const list = makeFixtureShoppingList();
  return <ShoppingListView list={list} compra={makeFixtureCompra(list)} />;
}
