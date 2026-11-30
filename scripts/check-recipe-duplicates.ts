#!/usr/bin/env bun

// FRESCO-1327 — filter for a batch of new recipes, run before writing its migration.
//
// Usage:
//   bun scripts/check-recipe-duplicates.ts <batch.json>
//
// The batch is a JSON array with the columns { id, nombre, clasificacion: { categoria }, ingredientes_principales }.
// It is compared with the active recipes of supabase/seed.sql and with itself. Exits 1 when a recipe repeats
// another one; a "review" line is for a person to decide and does not fail the run. Reads files only.

import type { RecipeColumns } from './recipe-duplicates.ts';
import { findBatchDuplicates, parseSeedRecipes, toComparable } from './recipe-duplicates.ts';

async function main() {
  const batchPath = process.argv[2];
  if (!batchPath) {
    console.error('Usage: bun scripts/check-recipe-duplicates.ts <batch.json>');
    process.exit(2);
  }
  const batch = (await Bun.file(batchPath).json() as RecipeColumns[]).map(toComparable);
  const catalog = parseSeedRecipes(await Bun.file(new URL('../supabase/seed.sql', import.meta.url)).text());
  const matches = findBatchDuplicates(batch, catalog);

  for (const { level, reason, recipe, other } of matches) {
    console.log(`${level.toUpperCase().padEnd(6)} ${reason}: "${recipe.nombre}" ~ "${other.nombre}" (${other.id.slice(0, 8)})`);
  }
  const rejected = new Set(matches.filter(m => m.level === 'reject').map(m => m.recipe)).size;
  console.log(`${batch.length} new recipe(s) against ${catalog.length} active: ${rejected} rejected, ${matches.filter(m => m.level === 'review').length} to review.`);
  if (rejected > 0) { process.exit(1); }
}

void main();
