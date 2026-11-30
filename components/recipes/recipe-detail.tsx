import type { RecetaPropia, Recipe, RecipeDieta } from '@schemas';
import type { RecipeInfoTag } from '@/components/recipes/recipe-info-tags';
import type { RecipeDetail } from '@/lib/api/recipes';
import type { Sustitucion } from '@/lib/ingredients/get-slot-substitution-context';
import { ArrowLeft } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { FavoriteToggleButton } from '@/components/recipe/favorite-toggle-button';
import { RecipePlaceholder } from '@/components/recipe/recipe-placeholder';
import { IngredientList } from '@/components/recipes/ingredient-list';
import { PersonalRecipeActions } from '@/components/recipes/personal-recipe-actions';
import { RecipeInfoTags } from '@/components/recipes/recipe-info-tags';
import { AllergenReminder } from '@/components/ui/allergen-reminder';
import { buttonVariants } from '@/components/ui/button';
import { Tag } from '@/components/ui/tag';
import { ALERGENO_OPTIONS } from '@/lib/constants/dietary-options';
import { categoriaLabel, cocinaLabel, COSTE_ESTIMADO_LABELS, DIETA_LABELS, DIFICULTAD_LABELS } from '@/lib/recipes/labels';

/** Every active diet flag as a display label — unlike `RecipeCard`'s single "first match" pick (space-constrained), the detail view has room to show all of them. */
function activeDietaLabels(dieta: RecipeDieta | null): string[] {
  if (!dieta) { return []; }
  return (Object.keys(DIETA_LABELS) as (keyof RecipeDieta)[])
    .filter(flag => dieta[flag])
    .map(flag => DIETA_LABELS[flag])
    .filter((label): label is string => Boolean(label));
}

function alergenoLabel(value: string): string {
  return ALERGENO_OPTIONS.find(option => option.value === value)?.label ?? value;
}

function BackToLibraryLink({ from }: { from?: string }) {
  return from === 'menu'
    ? (
        <Link href="/menu" className={buttonVariants({ variant: 'ghost' })} data-testid="recipe_detail_back_link">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Volver al menú
        </Link>
      )
    : (
        <Link href="/recipes" className={buttonVariants({ variant: 'ghost' })} data-testid="recipe_detail_back_link">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Volver a la Biblioteca
        </Link>
      );
}

// FRESCO-451 (slice 4/5, densidad y restraint): a recipe with several active
// dieta flags plus its cocina tag was observed live piling up to 9 pills in
// one row. Cocina + dieta are informational, so they get capped with a "+N"
// overflow tag; alergenos stay uncapped below — they're safety-critical
// (recipes the user must avoid), never worth hiding behind a count.
const MAX_VISIBLE_INFO_TAGS = 3;

function CatalogRecipeDetail({ receta, initialIsFavorite, from, slotId, sustitucionIngrediente }: {
  receta: Recipe
  initialIsFavorite: boolean
  from?: string
  /** FRESCO-534 — present only when opened from a specific planned meal. */
  slotId?: string
  sustitucionIngrediente?: Sustitucion | null
}) {
  const dietaLabels = activeDietaLabels(receta.dieta);
  const infoTags: RecipeInfoTag[] = [
    ...(receta.clasificacion?.cocina ? [{ label: cocinaLabel(receta.clasificacion.cocina), variant: 'neutral' as const }] : []),
    ...dietaLabels.map(label => ({ label, variant: 'accent' as const })),
  ];
  const ingredientes = receta.ingredientes_principales ?? [];
  const pasos = receta.pasos_resumen ?? [];

  return (
    <div>
      <BackToLibraryLink from={from} />

      {/* FRESCO-447: same aspect-4/3 ratio + `.recipe-photo` grade as the
          recipe cards (RecipeCardMedia); no-photo falls back to the designed
          RecipePlaceholder, not a bare icon. */}
      <div className="relative mt-4 aspect-4/3 w-full overflow-hidden rounded-card">
        {receta.foto_url
          ? (
              <Image
                src={receta.foto_url}
                alt={receta.nombre}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="recipe-photo object-cover"
              />
            )
          : (
              <RecipePlaceholder name={receta.nombre} categoria={receta.clasificacion?.categoria} size="hero" />
            )}
        <FavoriteToggleButton
          recipeId={receta.id}
          initialIsFavorite={initialIsFavorite}
          className="absolute right-2 top-2"
        />
      </div>

      <p className="mt-4 text-h6 uppercase text-tertiary">{receta.clasificacion?.categoria ? categoriaLabel(receta.clasificacion.categoria) : '—'}</p>
      <h1 className="mt-2 text-h2">{receta.nombre}</h1>

      <div className="mt-2 flex flex-wrap gap-2" data-testid="recipe_detail_tags">
        <RecipeInfoTags tags={infoTags} maxVisible={MAX_VISIBLE_INFO_TAGS} />
        {(receta.alergenos ?? []).map(alergeno => (
          <Tag key={alergeno} variant="allergen">
            {alergenoLabel(alergeno)}
          </Tag>
        ))}
      </div>
      <AllergenReminder className="mt-2" />

      <p className="mt-3 text-body-md text-tertiary">
        {receta.meta?.tiempo_total_min ?? '—'}
        {' '}
        min ·
        {' '}
        {receta.meta?.dificultad ? DIFICULTAD_LABELS[receta.meta.dificultad] : '—'}
        {' '}
        ·
        {' '}
        {receta.meta?.coste_estimado ? COSTE_ESTIMADO_LABELS[receta.meta.coste_estimado] : '—'}
      </p>

      {receta.descripcion_corta && <p className="mt-4 text-body-md">{receta.descripcion_corta}</p>}

      <h2 className="mt-6 text-h4">Ingredientes</h2>
      <IngredientList ingredientes={ingredientes} cantidades={receta.ingredientes_cantidades} slotId={slotId} initialSustitucion={sustitucionIngrediente} />

      <h2 className="mt-6 text-h4">Preparación</h2>
      <ol className="mt-2 list-decimal space-y-2 pl-5 text-body-md" data-testid="recipe_detail_pasos">
        {pasos.map(paso => <li key={paso}>{paso}</li>)}
      </ol>
    </div>
  );
}

function PersonalRecipeDetail({ receta, from }: { receta: RecetaPropia, from?: string }) {
  return (
    <div>
      <BackToLibraryLink from={from} />

      {/* FRESCO-447: personal recipes carry no photo — same aspect-4/3
          media area as the catalog detail + its own card, rendered as the
          designed placeholder. */}
      <div className="relative mt-4 aspect-4/3 w-full overflow-hidden rounded-card">
        <RecipePlaceholder name={receta.nombre} categoria={null} size="hero" />
      </div>

      <div className="mt-4 flex items-start justify-between gap-2">
        <h1 className="text-h2">{receta.nombre}</h1>
        <PersonalRecipeActions receta={receta} />
      </div>
      <div className="mt-2">
        <Tag variant="outline">Tu receta</Tag>
      </div>
      <AllergenReminder className="mt-2" />

      <h2 className="mt-6 text-h4">Ingredientes</h2>
      {receta.ingredientes.length > 0
        ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-body-md" data-testid="recipe_detail_ingredientes">
              {receta.ingredientes.map(ingrediente => <li key={ingrediente}>{ingrediente}</li>)}
            </ul>
          )
        : (
            <p className="mt-2 text-body-sm italic text-tertiary" data-testid="recipe_detail_ingredientes_vacio">
              Sin ingredientes añadidos.
            </p>
          )}

      <h2 className="mt-6 text-h4">Preparación</h2>
      {receta.pasos.length > 0
        ? (
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-body-md" data-testid="recipe_detail_pasos">
              {receta.pasos.map(paso => <li key={paso}>{paso}</li>)}
            </ol>
          )
        : (
            <p className="mt-2 text-body-sm italic text-tertiary" data-testid="recipe_detail_pasos_vacio">
              Sin pasos añadidos.
            </p>
          )}
    </div>
  );
}

/** Personal recipes now support edit/delete (FRESCO-236); rate/menu-add/share remain OOS. The shell (back link, name, ingredients, steps) is identical for both recipe types — only the metadata/actions block differs, so this dispatches to one of two small render branches rather than duplicating the shell. */
export function RecipeDetailView({ detail, initialIsFavorite, from, slotId, sustitucionIngrediente }: {
  detail: RecipeDetail
  initialIsFavorite: boolean
  from?: string
  /** FRESCO-534 — present only when opened from a specific planned meal; ignored for personal recipes. */
  slotId?: string
  sustitucionIngrediente?: Sustitucion | null
}) {
  return detail.kind === 'catalogo'
    ? <CatalogRecipeDetail receta={detail.receta} initialIsFavorite={initialIsFavorite} from={from} slotId={slotId} sustitucionIngrediente={sustitucionIngrediente} />
    : <PersonalRecipeDetail receta={detail.receta} from={from} />;
}

/**
 * FRESCO-1158: the recipe exists but the person's profile rules it out (an allergen, a diet or an ingredient they
 * declared). Says so, names the recipe they tapped and sends them back to the menu or the library, instead of
 * "no encontrada". It shows nothing of the recipe itself: it is not safe for them.
 */
export function RecipeProfileConflictState({ nombre, from }: { nombre: string, from?: string }) {
  return (
    <div>
      <BackToLibraryLink from={from} />
      <h1 className="mt-6 text-h3 text-text">{nombre}</h1>
      {/* A safety notice, so it reads at full strength: the muted `text-tertiary` of the not-found line is for what is merely missing. */}
      <p className="mt-3 text-body-md text-text" data-testid="recipe_detail_profile_conflict">
        Esta receta no encaja con tu perfil: contiene algo que has indicado evitar (un alérgeno, un ingrediente o algo que tu dieta no permite). Por tu seguridad no te la mostramos.
        {' '}
        Puedes cambiarla por otra desde el menú.
      </p>
    </div>
  );
}

export function RecipeNotFoundState({ from }: { from?: string }) {
  return (
    <div>
      <BackToLibraryLink from={from} />
      <p className="mt-6 text-body-md text-tertiary" data-testid="recipe_detail_not_found">
        No encontramos esta receta. Puede que ya no esté disponible para tu perfil.
      </p>
    </div>
  );
}
