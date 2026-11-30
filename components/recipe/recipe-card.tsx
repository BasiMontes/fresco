'use client';

import type { Recipe } from '@schemas';

import { CalendarPlus, Heart } from 'lucide-react';
import * as React from 'react';
import { LIKE_PARTICLE_COUNT, triggerLikeBurst } from '@/components/recipe/like-burst';
import { RecipeCardMedia } from '@/components/recipe/recipe-card-media';
import { Button } from '@/components/ui/button';
import { Tag } from '@/components/ui/tag';
import { categoriaLabel, cocinaLabel, COSTE_ESTIMADO_LABELS, firstActiveDietaLabel } from '@/lib/recipes/labels';
import { cn } from '@/lib/utils';

/**
 * Mirrors DESIGN.md's `components.recipe-card` (v2, FRESCO-441): photo-forward
 * anatomy — a full-bleed image area at the top of the card (shared
 * `RecipeCardMedia`: real photo when `recipe.foto_url` is set, else the
 * designed `RecipePlaceholder` — a category gradient + typographic initial,
 * never a lone icon), the favorite button floated top-right over it, then a
 * padded body with an `h6` kicker, a calm `h5` title (2 lines max), one tag,
 * and a meta line ("50 min · fácil · 2,80€/persona"). The P1 photography
 * deferral from mvp-scope.md is being backfilled recipe by recipe
 * (FRESCO-31/442), so the photo state is real, not just the fallback.
 *
 * The same `RecipeCardMedia` renders on `/menu`, `/calendar` (via
 * `calendar-grid`'s `SlotCell`) and `/recipes`, so the card reads identically
 * everywhere per the story's "misma card en todas partes" AC.
 *
 * Consumes the real, nested `@schemas` `Recipe` shape (`clasificacion`/
 * `meta`/`dieta` objects, the live DB/Edge Function contract) — not a flat
 * hand-duplicated shape. `meta`/`clasificacion`/`dieta` may be `null` (jsonb
 * columns the seeding pipeline populated only partially, per that type's own
 * doc comment), so every field read below is optional-chained with a
 * fallback rather than assumed present.
 *
 * FRESCO-78 — `h-full flex flex-col` on the root: cards in the same grid
 * row were visually uneven bottom edges when one title wrapped to more
 * lines than its neighbors (grid stretches the *grid item* to row height
 * by default, but this card's own box just sat at its natural content
 * height inside that taller cell, leaving blank space below it). Callers
 * whose grid item isn't this card's own root directly (e.g. `/menu`'s
 * "hoy" slots, which put a label above the card in the same cell) pass
 * `flex-1` via `className` instead — `flex-basis:0` from `flex-1` takes
 * precedence over `height:100%` from `h-full` here, so the two compose
 * correctly rather than fighting.
 *
 * FRESCO-511 — same problem on the horizontal axis: `HorizontalScrollRow`
 * (`components/menu/horizontal-scroll-row.tsx`) wraps each card in a
 * `flex w-60 shrink-0` link, a row-direction flex container. Row-direction
 * `align-items:stretch` only governs the cross axis (height), not width —
 * without `w-full` here, this root sized itself via `flex-basis:auto`
 * (content-based), so a card with less text content shrank narrower than
 * its `w-60` (240px) parent instead of filling it. Confirmed live: 6 cards
 * at the same `w-60` wrapper width measured between 144px and 240px before
 * this fix.
 */
/**
 * Everything `RecipeCard` actually reads off a recipe. A full `@schemas`
 * `Recipe` satisfies it; so does the card-sized `get_catalog` projection
 * (`CatalogCard`, FRESCO-384) — the browse grid no longer needs the whole row.
 */
export type RecipeCardData = Pick<Recipe, 'id' | 'nombre' | 'foto_url' | 'dieta' | 'clasificacion' | 'meta'>;

export interface RecipeCardProps {
  recipe: RecipeCardData
  isFavorite?: boolean
  onToggleFavorite?: () => void
  /** FRESCO-878 — when set, a calendar icon next to the heart opens "añadir al menú" for this recipe. */
  onAddToMenu?: () => void
  className?: string
}

export function RecipeCard({ recipe, isFavorite, onToggleFavorite, onAddToMenu, className }: RecipeCardProps) {
  const dietaLabel = firstActiveDietaLabel(recipe.dieta);
  const favoriteButtonRef = React.useRef<HTMLButtonElement>(null);

  return (
    <div className={cn('flex h-full w-full flex-col rounded-card border border-border bg-surface-raised shadow-sm transition-shadow hover:shadow-md', className)}>
      <RecipeCardMedia
        fotoUrl={recipe.foto_url}
        nombre={recipe.nombre}
        categoria={recipe.clasificacion?.categoria}
        overlay={(
          <>
            {onAddToMenu && (
              <Button
                variant="icon"
                size="sm"
                aria-label="Añadir al menú"
                data-testid="recipe_card_add_to_menu_button"
                onClick={(event) => {
                  // Same as the heart: the card sits inside a Link to the detail page.
                  event.preventDefault();
                  event.stopPropagation();
                  onAddToMenu();
                }}
                className="absolute right-12 top-2"
              >
                <CalendarPlus className="size-6" />
              </Button>
            )}
            <Button
              ref={favoriteButtonRef}
              variant="icon"
              size="sm"
              aria-label={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
              data-liked={Boolean(isFavorite)}
              onClick={(event) => {
              // FRESCO-69 — the card is now wrapped in a Link to the detail
              // page; without this the favorite button's click would bubble
              // into a navigation instead of toggling the favorite.
                event.preventDefault();
                event.stopPropagation();
                // AC-1: `isFavorite` here is still the pre-click value (state
                // update happens in the parent, after this handler returns), so
                // a `false` value means this click is a like — the burst should
                // only play on that transition, matching favorite-toggle-button.tsx.
                if (!isFavorite) {
                  triggerLikeBurst(favoriteButtonRef.current);
                }
                onToggleFavorite?.();
              }}
              className="t-like absolute right-2 top-2"
            >
              <span className="t-like-icon">
                <Heart className="t-like-heart size-6" />
              </span>
              <span className="t-like-particles" aria-hidden="true" data-testid="recipe_card_favorite_particles">
                {Array.from({ length: LIKE_PARTICLE_COUNT }, (_, index) => (
                  <i key={index} />
                ))}
              </span>
            </Button>
          </>
        )}
      />
      <div className="flex flex-1 flex-col p-3">
        <p className="text-h6 uppercase text-tertiary">{recipe.clasificacion?.categoria ? categoriaLabel(recipe.clasificacion.categoria) : '—'}</p>
        {/* FRESCO-981: `line-clamp-6`, not 3. Measured on the 1,173 catalog titles in
            a real card: at 393px the longest needs 4 lines (15 titles were cut at 3),
            at 360px 5 and at 320px 6. Six shows every title in full on any phone and
            only guards against a pathological name. */}
        <h3 className="line-clamp-6 text-h5">{recipe.nombre}</h3>
        <div className="mt-1">
          <Tag variant={dietaLabel ? 'accent' : 'neutral'}>
            {dietaLabel ?? (recipe.clasificacion?.cocina ? cocinaLabel(recipe.clasificacion.cocina) : '—')}
          </Tag>
        </div>
        <p className="mt-2 text-body-sm text-tertiary">
          {recipe.meta?.tiempo_total_min ?? '—'}
          {' '}
          min ·
          {' '}
          {recipe.meta?.coste_estimado ? COSTE_ESTIMADO_LABELS[recipe.meta.coste_estimado] : '—'}
        </p>
      </div>
    </div>
  );
}
