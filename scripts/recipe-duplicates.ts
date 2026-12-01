// FRESCO-1327 — decides whether a recipe repeats another one. The catalog once held hundreds of near-copies, so a
// new recipe is checked before it goes in:
//   reject: the same name (order, accents, connectors and wrapper phrases aside) or the same ingredient list
//   review: most ingredients repeat inside the same category, a person decides

import { stripFillerPhrases } from './clean-recipe-names.ts';

/** Share of common ingredients (over all of both) from which two recipes of a category need a look. */
const REVIEW_SIMILARITY = 0.75;
const CONNECTORS = new Set(['a', 'al', 'con', 'de', 'del', 'el', 'en', 'la', 'las', 'los', 'y']);
const RECIPES_INSERT = 'INSERT INTO "public"."recipes" (';

export interface ComparableRecipe {
  id: string
  nombre: string
  ingredientes: string[]
  categoria: string
}

export interface Verdict {
  level: 'reject' | 'review'
  reason: 'name' | 'ingredients' | 'similar-ingredients'
}

export interface DuplicateMatch extends Verdict {
  recipe: ComparableRecipe
  other: ComparableRecipe
}

function plain(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

export function recipeNameKey(name: string): string {
  const words = plain(stripFillerPhrases(name)).split(/[^a-z0-9]+/).filter(word => word && !CONNECTORS.has(word));
  return [...new Set(words)].sort().join(' ');
}

function similarity(one: Set<string>, other: Set<string>): number {
  const common = [...one].filter(item => other.has(item)).length;
  const total = one.size + other.size - common;
  return total === 0 ? 0 : common / total;
}

export function compareRecipes(recipe: ComparableRecipe, other: ComparableRecipe): Verdict | null {
  if (recipeNameKey(recipe.nombre) === recipeNameKey(other.nombre)) { return { level: 'reject', reason: 'name' }; }
  const shared = similarity(new Set(recipe.ingredientes.map(plain)), new Set(other.ingredientes.map(plain)));
  if (shared === 1) { return { level: 'reject', reason: 'ingredients' }; }
  if (shared >= REVIEW_SIMILARITY && recipe.categoria === other.categoria) { return { level: 'review', reason: 'similar-ingredients' }; }
  return null;
}

/** Every new recipe against the catalog and against the ones before it in the same batch. */
export function findBatchDuplicates(batch: ComparableRecipe[], catalog: ComparableRecipe[]): DuplicateMatch[] {
  return batch.flatMap((recipe, position) => [...catalog, ...batch.slice(0, position)].flatMap((other) => {
    const verdict = compareRecipes(recipe, other);
    return verdict ? [{ ...verdict, recipe, other }] : [];
  }));
}

/** A recipe as the database and a new batch write it (column names). */
export interface RecipeColumns {
  id: string
  nombre: string
  clasificacion: { categoria?: string }
  ingredientes_principales: string[]
}

export function toComparable({ id, nombre, clasificacion, ingredientes_principales }: RecipeColumns): ComparableRecipe {
  return { id, nombre, categoria: clasificacion.categoria ?? '', ingredientes: ingredientes_principales };
}

/** The values of one `(...)` tuple of a data dump: quoted strings (with '' escapes) or bare words. */
function tupleValues(line: string): string[] {
  const values: string[] = [];
  const token = /\s*(?:'((?:[^']|'')*)'|([^,'()\s]+))\s*([,)])/y;
  token.lastIndex = line.indexOf('(') + 1;
  for (;;) {
    const match = token.exec(line);
    if (!match) { throw new Error(`Unreadable recipes row: ${line.slice(0, 80)}`); }
    values.push(match[1] === undefined ? match[2] : match[1].replaceAll('\'\'', '\''));
    if (match[3] === ')') { return values; }
  }
}

/** Active recipe rows of `supabase/seed.sql`, as column name to raw text. */
export function parseSeedRows(sql: string): Record<string, string>[] {
  const lines = sql.split('\n');
  const header = lines.findIndex(line => line.startsWith(RECIPES_INSERT));
  if (header === -1) { throw new Error('No INSERT block for public.recipes in the seed'); }
  const columns = [...lines[header].slice(RECIPES_INSERT.length).matchAll(/"([^"]+)"/g)].map(match => match[1]);

  const rows: Record<string, string>[] = [];
  for (const line of lines.slice(header + 1)) {
    if (!line.startsWith('\t(')) { break; }
    const values = tupleValues(line);
    if (values.length !== columns.length) { throw new Error(`Unreadable recipes row: ${line.slice(0, 80)}`); }
    const row = Object.fromEntries(columns.map((column, index) => [column, values[index]]));
    if (row.activo === 'true') { rows.push(row); }
  }
  return rows;
}

/** Active recipes of `supabase/seed.sql`, the catalog the local stack and CI are built from. */
export function parseSeedRecipes(sql: string): ComparableRecipe[] {
  return parseSeedRows(sql).map(row => toComparable({
    id: row.id,
    nombre: row.nombre,
    clasificacion: JSON.parse(row.clasificacion) as RecipeColumns['clasificacion'],
    ingredientes_principales: JSON.parse(row.ingredientes_principales) as string[],
  }));
}
