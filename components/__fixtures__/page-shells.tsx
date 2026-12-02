import { BookOpen, Plus, Search } from 'lucide-react';
import { CalendarGrid } from '@/components/calendar/calendar-grid';
import { DeleteWeekButton } from '@/components/calendar/delete-week-button';
import { WeekNavigation } from '@/components/calendar/week-navigation';
import { AvailableRecipesCard } from '@/components/menu/available-recipes-card';
import { LatestRecipesSection } from '@/components/menu/latest-recipes-section';
import { MenuHeader } from '@/components/menu/menu-header';
import { MenuTodaysMeals } from '@/components/menu/menu-todays-meals';
import { SavingsEstimateCards } from '@/components/menu/savings-estimate-cards';
import { FavoriteRecipeCard } from '@/components/recipe/favorite-recipe-card';
import { RecipeDetailView } from '@/components/recipes/recipe-detail';
import { ShoppingListView } from '@/components/shopping-list/shopping-list-view';
import { AllergenReminder } from '@/components/ui/allergen-reminder';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { makeFixtureRecipe, makeFixtureRecipes, makeFixtureShoppingList, makeFixtureWeekGrid } from '@/lib/fixtures/recipe';

const MEAL_TABS: { value: string, label: string }[] = [
  { value: 'todo', label: 'Todo' },
  { value: 'desayuno', label: 'Desayuno' },
  { value: 'comida', label: 'Comida' },
  { value: 'cena', label: 'Cena' },
];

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
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-h2">Biblioteca</h1>
      <p className="mt-1 text-body-md text-tertiary">
        Descubre recetas de tu catálogo, dentro de tu perfil de seguridad alimentaria.
      </p>

      <div className="mt-6 flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tertiary" aria-hidden="true" />
          <Input type="search" placeholder="Buscar receta, ingrediente..." className="pl-9" readOnly />
        </div>
        <Button type="button" variant="secondary">
          <Plus className="size-4" aria-hidden="true" />
          Crear propia
        </Button>
      </div>

      <SegmentedControl className="mt-4" aria-label="Filtrar por tipo de comida" options={MEAL_TABS} value="todo" onChange={() => {}} />

      <div className="mt-4 flex flex-wrap gap-2">
        {['Todas las cocinas', 'Cualquier dieta', 'Sin evitar ningún alérgeno'].map(label => (
          <span key={label} className="flex h-9 items-center gap-1 rounded-full border border-border bg-surface px-3 text-body-sm text-text">
            <BookOpen className="size-3" aria-hidden="true" />
            {label}
          </span>
        ))}
      </div>

      <p className="mt-4 text-body-sm text-tertiary">12 recetas encontradas</p>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {makeFixtureRecipes(8).map(recipe => (
          <FavoriteRecipeCard key={recipe.id} recipe={recipe} initialIsFavorite={false} />
        ))}
      </div>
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

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex items-center justify-between">
        <h1 className="text-h2">Calendario semanal</h1>
        <div className="flex items-center gap-2">
          <WeekNavigation semanaIso={FIXTURE_SEMANA_ISO} mondayIso={FIXTURE_MONDAY_ISO} />
          <DeleteWeekButton mealPlanId="fixture-meal-plan" platos={21} />
        </div>
      </div>
      <p className="mt-1 text-body-md text-tertiary">Arrastra cualquier plato para reorganizar tu semana.</p>

      <div className="mt-6">
        <CalendarGrid initialMenu={menu} slotIds={slotIds} initialEstados={estados} />
      </div>
    </div>
  );
}

export function ShoppingListPageFixture() {
  return <ShoppingListView list={makeFixtureShoppingList()} />;
}
