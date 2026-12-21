import type { CSSProperties } from 'react';

/**
 * FRESCO-1451 — the enter animation of `[data-list-enter]` (rule in `app/globals.css`) for a server component.
 *
 * `useListEnterAnimation` is a client hook, so a screen rendered on the server cannot call it. The animation
 * itself is plain CSS keyed on the attribute, so this returns the same attributes without state: `index` is the
 * position in the stagger, capped at {@link STAGGER_CAP} so the tail of a long list is not held back. Use it
 * where the items are on screen from the first render; for a list that changes on the client (a card added or
 * removed) use the hook, which only animates the keys it has not seen.
 */

/** Items beyond this position enter together with the last staggered one. */
export const STAGGER_CAP = 8;

export function listEnter(index: number): { 'data-list-enter': '', 'style': CSSProperties } {
  return {
    'data-list-enter': '',
    'style': { '--enter-index': Math.min(index, STAGGER_CAP) } as CSSProperties,
  };
}
