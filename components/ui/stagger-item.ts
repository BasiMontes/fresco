import type { CSSProperties } from 'react';

/**
 * FRESCO-1450 — props for one item of a `<Reveal stagger>` block: the marker the CSS looks for and the item's
 * position (`--i`), which the `[data-stagger-item]` rule turns into its delay. Its own file, not `reveal.tsx`,
 * because `reveal.tsx` is a client module and a server component (the landing sections) cannot call a function
 * it exports.
 */
export function staggerItem(index: number): { 'data-stagger-item': string, 'style': CSSProperties } {
  return { 'data-stagger-item': '', 'style': { '--i': index } as CSSProperties };
}
