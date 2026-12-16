'use client';

import type { RecetaPropia, RecipeDieta, TipoCocina } from '@schemas';
import type { AddToMenuRecipe } from '@/components/recipes/add-to-menu-dialog';
import type { CatalogCard, CatalogFacets } from '@/lib/api/recipes';
import type { MealTab, RecipeFilterState } from '@/lib/recipes/recipe-filters';
import { BookOpen, Loader2, Plus, Search, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';
import { FavoriteRecipeCard } from '@/components/recipe/favorite-recipe-card';
import { AddToMenuDialog } from '@/components/recipes/add-to-menu-dialog';
import { CreateRecipeForm } from '@/components/recipes/create-recipe-form';
import { FilterSection } from '@/components/recipes/filter-section';
import { PersonalRecipeCard } from '@/components/recipes/personal-recipe-card';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { FilterDrawer } from '@/components/ui/filter-drawer';
import { Input } from '@/components/ui/input';
import { useListEnterAnimation } from '@/components/ui/use-list-enter-animation';
import { ALERGENO_OPTIONS } from '@/lib/constants/dietary-options';
import { MEAL_LABELS, MEAL_SLOTS } from '@/lib/meal-labels';
import { DIETA_LABELS } from '@/lib/recipes/labels';
import { countActiveFilters, EMPTY_FILTER_STATE } from '@/lib/recipes/recipe-filters';
import { capitalize } from '@/lib/utils';

const COCINA_OPTIONS: TipoCocina[] = ['española', 'italiana', 'mexicana', 'asiática', 'mediterránea', 'latina', 'internacional'];
const DIETA_OPTIONS = Object.keys(DIETA_LABELS) as (keyof RecipeDieta)[];
const MEAL_TYPE_OPTIONS: { value: MealTab, label: string }[] = MEAL_SLOTS.map(value => ({ value, label: MEAL_LABELS[value] }));

const COCINA_FILTER_OPTIONS = COCINA_OPTIONS.map(option => ({ value: option, label: capitalize(option) }));
const DIETA_FILTER_OPTIONS = DIETA_OPTIONS.map(option => ({ value: option, label: DIETA_LABELS[option] ?? option }));

/**
 * FRESCO-1418: how long the search box waits after the last key before it asks the server. Measured: of the ~475 ms
 * between the last key and the new list, ~340 ms were this wait (it was 300) and the server and database together
 * took under 100 ms. Lower means more intermediate searches while typing slowly, each one superseding the last.
 */
export const SEARCH_DEBOUNCE_MS = 200;

/** One removable chip per active filter value — flattened across all 4 sections for the drawer's "Filtros aplicados" row. */
function activeFilterChips(filters: RecipeFilterState): { section: keyof RecipeFilterState, value: string, label: string }[] {
  const chips: { section: keyof RecipeFilterState, value: string, label: string }[] = [];
  for (const value of filters.mealTypes) {
    chips.push({ section: 'mealTypes', value, label: capitalize(value) });
  }
  for (const value of filters.cocinas) {
    chips.push({ section: 'cocinas', value, label: capitalize(value) });
  }
  for (const value of filters.dietas) {
    chips.push({ section: 'dietas', value, label: DIETA_LABELS[value] ?? value });
  }
  for (const value of filters.alergenos) {
    chips.push({ section: 'alergenos', value, label: ALERGENO_OPTIONS.find(option => option.value === value)?.label ?? value });
  }
  return chips;
}

const FILTER_PARAM: Record<keyof RecipeFilterState, string> = {
  mealTypes: 'meal',
  cocinas: 'cocina',
  dietas: 'dieta',
  alergenos: 'alergeno',
};

/**
 * The live URL query, read at call time — NOT from a React prop. Navigation
 * runs inside a transition, so between an action and the RSC re-render the
 * `appliedFilters` / `query` props are stale; building the next URL off a
 * stale prop drops whatever the previous action set (e.g. filter-then-type
 * losing the filter). `window.location.search` is always current.
 */
function currentSearchParams(): URLSearchParams {
  return new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
}

function withSearchParams(pathname: string, search: URLSearchParams): string {
  const qs = search.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

function applyFilterParams(search: URLSearchParams, filters: RecipeFilterState): void {
  for (const [section, param] of Object.entries(FILTER_PARAM) as [keyof RecipeFilterState, string][]) {
    const values = filters[section];
    if (values.length > 0) { search.set(param, values.join(',')); }
    else { search.delete(param); }
  }
}

/** The "añadir al menú" action of a catalog card, or `undefined` when the recipe has no meal type to match a slot against. */
function toAddToMenuRecipe(recipe: CatalogCard, open: (recipe: AddToMenuRecipe) => void): (() => void) | undefined {
  const tipoPlato = recipe.clasificacion?.tipo_plato;
  if (tipoPlato !== 'desayuno' && tipoPlato !== 'comida' && tipoPlato !== 'cena') { return undefined; }
  return () => open({ id: recipe.id, nombre: recipe.nombre, tipoPlato });
}

export interface RecipeLibraryProps {
  recipes: CatalogCard[]
  total: number
  page: number
  facets: CatalogFacets
  appliedFilters: RecipeFilterState
  query: string
  recetasPropias: RecetaPropia[]
  favoriteRecipeIds: Set<string>
}

export function RecipeLibrary({
  recipes,
  total,
  page,
  facets,
  appliedFilters,
  query,
  recetasPropias,
  favoriteRecipeIds,
}: RecipeLibraryProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = React.useTransition();

  const [searchInput, setSearchInput] = React.useState(query);
  const [draftFilters, setDraftFilters] = React.useState<RecipeFilterState>(appliedFilters);
  const [filterDrawerOpen, setFilterDrawerOpen] = React.useState(false);
  const [misRecetas, setMisRecetas] = React.useState(recetasPropias);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [addToMenuRecipe, setAddToMenuRecipe] = React.useState<AddToMenuRecipe | null>(null);
  // FRESCO-246 — one instance covers both grids; recipe ids are unique across
  // "Tus recetas" and the catalogue, so a card only ever animates once.
  const getCardEnterProps = useListEnterAnimation();

  // Keep the input aligned with the URL when navigation comes from elsewhere
  // (back/forward, a removed chip).
  React.useEffect(() => {
    setSearchInput(query);
  }, [query]);

  const navigate = React.useCallback((search: URLSearchParams) => {
    startTransition(() => router.push(withSearchParams(pathname, search)));
  }, [router, pathname]);

  // Debounced search → URL. Resets to page 1; preserves whatever filters the
  // live URL already carries.
  React.useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === query) { return; }
    const timer = setTimeout(() => {
      const search = currentSearchParams();
      search.delete('page');
      if (trimmed) { search.set('q', trimmed); }
      else { search.delete('q'); }
      navigate(search);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput, query, navigate]);

  function openFilterDrawer() {
    setDraftFilters(appliedFilters);
    setFilterDrawerOpen(true);
  }

  function toggleDraftValue(section: keyof RecipeFilterState, value: string) {
    setDraftFilters((current) => {
      const list = current[section] as string[];
      const next = list.includes(value) ? list.filter(item => item !== value) : [...list, value];
      return { ...current, [section]: next };
    });
  }

  function applyDraftFilters() {
    setFilterDrawerOpen(false);
    const search = currentSearchParams();
    search.delete('page');
    applyFilterParams(search, draftFilters);
    // Carry whatever is typed right now, even if the search debounce has not
    // fired yet — otherwise applying a filter mid-type would drop the query.
    const typed = searchInput.trim();
    if (typed) { search.set('q', typed); }
    else { search.delete('q'); }
    navigate(search);
  }

  function loadMore() {
    const search = currentSearchParams();
    search.set('page', String(page + 1));
    navigate(search);
  }

  const activeCount = countActiveFilters(appliedFilters);
  const noNarrowing = activeCount === 0 && query === '';
  const hasMore = recipes.length < total;

  return (
    <div data-tour="recipes-library">
      {/* FRESCO-448 (P1-d): search — Biblioteca's primary action — was
          crushed to a ~40px unlabelled box between two non-shrinking
          buttons on mobile. It now takes its own full-width row below
          ≥sm, and the two secondary buttons collapse to icons there. */}
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full flex-1 sm:max-w-96">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tertiary" aria-hidden="true" />
          <Input
            type="search"
            placeholder="Buscar receta, ingrediente..."
            value={searchInput}
            onChange={event => setSearchInput(event.target.value)}
            className="truncate pl-9"
            data-testid="recipe_search_input"
            aria-label="Buscar receta o ingrediente"
          />
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setCreateOpen(true)}
            data-testid="crear_propia_button"
            // FRESCO-1013 (A7-UI-08): the name starts with the visible text ("Crear propia"), WCAG 2.5.3.
            aria-label="Crear propia receta"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Crear propia</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={openFilterDrawer}
            data-testid="filtrar_y_ordenar_button"
            aria-label="Filtrar y ordenar"
          >
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Filtrar y ordenar</span>
            {activeCount > 0 && (
              <span className="ml-1 inline-flex size-5 items-center justify-center rounded-full bg-primary text-caption text-on-brand">
                {activeCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      <CreateRecipeForm
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={receta => setMisRecetas(current => [receta, ...current])}
      />

      <FilterDrawer
        open={filterDrawerOpen}
        onOpenChange={setFilterDrawerOpen}
        title="Filtrar y ordenar"
        onClearAll={() => setDraftFilters(EMPTY_FILTER_STATE)}
        hasActiveFilters={activeFilterChips(draftFilters).length > 0}
        aria-label="Filtrar y ordenar recetas"
        data-testid="recipe_filter_drawer"
        footer={(
          <Button
            type="button"
            className="w-full"
            onClick={applyDraftFilters}
            data-testid="recipe_filter_drawer_apply_button"
          >
            Aplicar filtros
          </Button>
        )}
      >
        {activeFilterChips(draftFilters).length > 0 && (
          <div className="flex flex-wrap gap-2 bg-neutral-100 p-4">
            {activeFilterChips(draftFilters).map(chip => (
              <button
                key={`${chip.section}-${chip.value}`}
                type="button"
                onClick={() => toggleDraftValue(chip.section, chip.value)}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-3 py-1 text-body-sm text-text"
              >
                <span aria-hidden="true">×</span>
                {chip.label}
              </button>
            ))}
          </div>
        )}

        {/* Facet counts are computed server-side by `get_catalog` for the
            APPLIED filter state (FRESCO-384). A number next to an unchecked
            box is "how many recipes if you also checked this"; after toggling
            draft boxes the counts refresh on Apply, not per click. */}
        <FilterSection
          label="Comida"
          options={MEAL_TYPE_OPTIONS}
          selected={draftFilters.mealTypes}
          onToggle={value => toggleDraftValue('mealTypes', value)}
          countFor={value => facets.mealTypes[value] ?? 0}
          data-testid="recipe_filter_section_comida"
        />
        <FilterSection
          label="Cocina"
          options={COCINA_FILTER_OPTIONS}
          selected={draftFilters.cocinas}
          onToggle={value => toggleDraftValue('cocinas', value)}
          countFor={value => facets.cocinas[value] ?? 0}
          data-testid="recipe_filter_section_cocina"
        />
        <FilterSection
          label="Dieta"
          options={DIETA_FILTER_OPTIONS}
          selected={draftFilters.dietas}
          onToggle={value => toggleDraftValue('dietas', value)}
          countFor={value => facets.dietas[value] ?? 0}
          data-testid="recipe_filter_section_dieta"
        />
        <FilterSection
          label="Alérgeno"
          options={ALERGENO_OPTIONS}
          selected={draftFilters.alergenos}
          onToggle={value => toggleDraftValue('alergenos', value)}
          countFor={value => facets.alergenos[value] ?? 0}
          data-testid="recipe_filter_section_alergeno"
        />
      </FilterDrawer>

      {misRecetas.length > 0 && (
        <div className="mt-6" data-testid="personal_recipes_section">
          <h2 className="text-h6 uppercase text-tertiary">Tus recetas</h2>
          <div className="mt-2 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {misRecetas.map((receta, index) => (
              <Link key={receta.id} href={`/recipes/${receta.id}`} {...getCardEnterProps(receta.id, index)}>
                <PersonalRecipeCard receta={receta} />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* FRESCO-1418: while a search or a filter is loading, the count line says so, in the same line height so nothing
          jumps. Before, the only sign was the grid fading to 60 % opacity, with no words. */}
      {isPending && (
        <p
          role="status"
          className="mt-4 flex items-center gap-2 text-body-sm text-tertiary"
          data-testid="recipe_library_searching"
        >
          <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          Buscando…
        </p>
      )}

      {total > 0 && !isPending && (
        <p className="mt-4 text-body-sm text-tertiary" data-testid="recipe_library_count">
          {total}
          {' '}
          {total === 1 ? 'receta encontrada' : 'recetas encontradas'}
        </p>
      )}

      {total === 0 && noNarrowing && <EmptyCatalogState />}

      {total === 0 && !noNarrowing && (
        <EmptyState
          data-testid="recipe_search_empty_state"
          className="mt-6"
          icon={<Search className="size-8 text-tertiary" aria-hidden="true" />}
          title="No encontramos nada en el catálogo para tu búsqueda"
          description="Prueba con otro nombre, ingrediente o filtro. La búsqueda y los filtros no aplican a tus recetas propias, que siguen visibles arriba."
        />
      )}

      {total > 0 && (
        <>
          <div
            className={`mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4${isPending ? ' opacity-60' : ''}`}
            data-testid="recipe_library_grid"
          >
            {recipes.map((recipe, index) => (
              <Link
                key={recipe.id}
                href={`/recipes/${recipe.id}`}
                {...getCardEnterProps(recipe.id, index)}
              >
                <FavoriteRecipeCard
                  recipe={recipe}
                  initialIsFavorite={favoriteRecipeIds.has(recipe.id)}
                  onAddToMenu={toAddToMenuRecipe(recipe, setAddToMenuRecipe)}
                />
              </Link>
            ))}
          </div>
          <AddToMenuDialog recipe={addToMenuRecipe} onClose={() => setAddToMenuRecipe(null)} />
          {hasMore && (
            <div className="mt-6 flex justify-center">
              <Button
                type="button"
                variant="secondary"
                data-testid="recipe_library_load_more_button"
                disabled={isPending}
                onClick={loadMore}
              >
                Ver más recetas
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Catalog itself came back empty for this profile — distinct from a no-results search (see `RecipeLibrary` above). */
function EmptyCatalogState() {
  return (
    <EmptyState
      data-testid="recipe_catalog_empty_state"
      className="mt-6"
      icon={<BookOpen className="size-8 text-tertiary" aria-hidden="true" />}
      title="No encontramos recetas para tu perfil"
      description="Prueba revisando tus restricciones de dieta o alérgenos en tu perfil."
    />
  );
}
