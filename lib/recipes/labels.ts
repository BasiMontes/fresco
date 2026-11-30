import type { CategoriaReceta, CosteEstimado, DificultadReceta, RecipeDieta } from '@schemas';

/**
 * Humanized labels for the enum/flag values the DB stores raw (snake_case,
 * `muy_bajo`, `sin_gluten`...) but the UI must show in readable Spanish.
 *
 * Deliberately NOT in `components/recipe/recipe-card.tsx` (a `'use client'`
 * file) despite that being their original home — FRESCO-117 found live that
 * a Server Component (`recipe-detail.tsx`'s `CatalogRecipeDetail`) importing
 * a plain data export from a `'use client'` module gets a client-reference
 * stub instead of the real object (`{}` at runtime, confirmed via a debug
 * dump), not a build error — so lookups into it silently render nothing.
 * This module has no `'use client'` directive, so both server and client
 * components can import it safely.
 */
// FRESCO-451: Title Case, matching the same vocabulary's casing in
// `components/profile/preferences-form.tsx`'s `DIETA_FIELDS` — these render
// as `Tag` pills everywhere (recipe cards, filters, recipe detail), never
// inline mid-sentence, so Title Case is safe app-wide.
export const DIETA_LABELS: Partial<Record<keyof RecipeDieta, string>> = {
  vegetariano: 'Vegetariano',
  vegano: 'Vegano',
  sin_gluten: 'Sin gluten',
  sin_lactosa: 'Sin lactosa',
  sin_huevo: 'Sin huevo',
  bajo_fodmap: 'Bajo FODMAP',
  keto: 'Keto',
  paleo: 'Paleo',
  halal: 'Halal',
  kosher: 'Kosher',
};

export const COSTE_ESTIMADO_LABELS: Record<CosteEstimado, string> = {
  muy_bajo: 'muy bajo',
  bajo: 'bajo',
  medio: 'medio',
  alto: 'alto',
};

export const DIFICULTAD_LABELS: Record<DificultadReceta, string> = {
  muy_facil: 'muy fácil',
  facil: 'fácil',
  media: 'media',
  avanzada: 'avanzada',
};

const CATEGORIA_LABELS: Record<CategoriaReceta, string> = {
  pasta: 'pasta',
  arroz: 'arroz',
  legumbres: 'legumbres',
  carne: 'carne',
  pescado: 'pescado',
  verdura: 'verdura',
  huevos: 'huevos',
  sopa: 'sopa',
  ensalada: 'ensalada',
  sandwich: 'sándwich',
  pizza: 'pizza',
  guiso: 'guiso',
  bowls: 'bowls',
  batidos: 'batidos',
  reposteria: 'repostería',
  tostadas: 'tostadas',
  lacteos: 'lácteos',
  wrap: 'wrap',
};

// Looked up by plain string, as `category-gradient.ts` does: `clasificacion.categoria` is typed `string`.
const LABELS_BY_CATEGORY: ReadonlyMap<string, string> = new Map(Object.entries(CATEGORIA_LABELS));

/**
 * FRESCO-1329: `clasificacion.categoria` is stored without accents because it is also a key
 * (placeholder gradient, database check). Translate it at display time; an unknown value
 * shows as it is stored.
 */
export function categoriaLabel(categoria: string): string {
  return LABELS_BY_CATEGORY.get(categoria) ?? categoria;
}

/**
 * FRESCO-973 (UX-25): `clasificacion.cocina` is stored lowercase
 * (`mediterránea`, `asiática`) while every other tag label is Title Case, so a
 * recipe showed "mediterránea" next to "Vegetariano". Capitalise at display
 * time instead of rewriting the catalog: the lowercase value is also the
 * filter key (`?cocina=`), so the data stays as it is.
 */
export function cocinaLabel(cocina: string): string {
  return cocina.charAt(0).toLocaleUpperCase('es') + cocina.slice(1);
}

/**
 * First active diet flag on `dieta`, as a display label, or `null` if
 * none/unknown. `vegano` wins over the map order (FRESCO-1310/QAFRESCO-6): every vegan
 * recipe is also `vegetariano`, and the one label shown is the specific one.
 */
export function firstActiveDietaLabel(dieta: RecipeDieta | null): string | null {
  if (!dieta) { return null; }
  const flags = Object.keys(DIETA_LABELS) as (keyof RecipeDieta)[];
  const active = dieta.vegano ? 'vegano' : flags.find(flag => dieta[flag]);
  return active ? (DIETA_LABELS[active] ?? null) : null;
}
