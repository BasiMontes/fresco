'use client';

import Image from 'next/image';

import * as React from 'react';
import { RecipePlaceholder } from '@/components/recipe/recipe-placeholder';
import { cn } from '@/lib/utils';

/**
 * FRESCO-441 — the single shared media area for every recipe card, so
 * `/menu`, `/calendar` and `/recipes` render the same photo-forward
 * anatomy. Owns the photo-vs-placeholder decision and nothing else:
 *
 * - Real photo (`fotoUrl` set) → `next/image` `fill` + `object-cover`, with
 *   the shared `.recipe-photo` grade (FRESCO-447) so photos from many
 *   sources read as one brand.
 * - No photo → `<RecipePlaceholder>` (category gradient + typographic
 *   initial), never a bare icon. The grade is NOT applied here — the
 *   placeholder is a designed per-category gradient.
 * - FRESCO-1419 — a photo URL that fails to load falls back to the same
 *   placeholder, so the broken-image alt text no longer spills over the card
 *   and the overlay controls. The failure is remembered per URL: a card that
 *   later gets another URL tries that one. This is a client component for
 *   that state only; the overlay stays a plain slot.
 *
 * "Sin marco": no border, no `bg-neutral-200` box — just the image or the
 * designed placeholder. The media is full-bleed at the top of the card, so
 * it rounds its own top corners to the card radius (`rounded-t-card`) — the
 * card root is NOT `overflow-hidden` (that would clip the favourite
 * button's like-particle burst, FRESCO-248). A consumer that needs
 * different rounding overrides it through `className`.
 *
 * `overlay` is an absolutely-positioned slot for controls that sit ON the
 * photo — the favourite heart (`RecipeCard`) or the drag handle
 * (`calendar-grid`'s `SlotCell`). The caller positions its own node
 * (`absolute right-2 top-2` etc.); this component only provides the
 * positioned context.
 *
 * FRESCO-511 — `shrink-0`: `RecipeCard`'s root is `flex h-full flex-col`, and
 * this media box sits above a `flex-1` text body. Without `shrink-0`, this
 * item's default `shrink: 1` let the flex algorithm steal height from
 * the `aspect-4/3` box to satisfy the body's content-driven min-height
 * (longer titles, more meta text) — the outer card stayed a uniform height
 * (the `h-full` stretch still worked), but the photo itself silently
 * violated its own aspect ratio card-to-card (confirmed live: 107-179px tall
 * at a fixed 240px width, never the correct 180px). `shrink-0` takes this
 * box out of that contest entirely, so only the body's `flex-1` absorbs
 * leftover space and the aspect ratio holds everywhere this renders.
 */
export interface RecipeCardMediaProps {
  'fotoUrl': string | null | undefined
  'nombre': string
  'categoria': string | null | undefined
  'priority'?: boolean
  'sizes'?: string
  'overlay'?: React.ReactNode
  'className'?: string
  'data-testid'?: string
}

const DEFAULT_SIZES = '(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw';

export function RecipeCardMedia({
  fotoUrl,
  nombre,
  categoria,
  priority,
  sizes,
  overlay,
  className,
  'data-testid': dataTestId,
}: RecipeCardMediaProps) {
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null);
  const showPhoto = Boolean(fotoUrl) && failedUrl !== fotoUrl;

  return (
    <div data-testid={dataTestId} className={cn('relative aspect-4/3 w-full shrink-0 overflow-hidden rounded-t-card', className)}>
      {showPhoto && fotoUrl
        ? (
            <Image
              src={fotoUrl}
              alt={nombre}
              fill
              sizes={sizes ?? DEFAULT_SIZES}
              priority={priority}
              className="recipe-photo object-cover"
              // `next/image` replays an error that happened before hydration once `onError` is set
              // (node_modules/next/dist/client/image-component.js), so a server-rendered card falls back too.
              onError={() => setFailedUrl(fotoUrl)}
            />
          )
        : (
            <RecipePlaceholder name={nombre} categoria={categoria} />
          )}
      {overlay}
    </div>
  );
}
