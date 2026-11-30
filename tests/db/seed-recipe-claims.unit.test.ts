/**
 * FRESCO-1331 / QAFRESCO-39 — ten curry descriptions claimed "apta vegana, sin gluten" after FRESCO-1092 and FRESCO-1118 had
 * withdrawn those labels. A description may only claim a diet the recipe's own labels grant.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'bun:test';
import { parseSeedRows } from '../../scripts/recipe-duplicates';

const ROWS = parseSeedRows(readFileSync(join(import.meta.dir, '../../supabase/seed.sql'), 'utf8'));

// Dieta label, and the words that claim it in a description without accents.
const CLAIMS: [string, RegExp][] = [
  ['vegano', /\bvegan[oa]s?\b/],
  ['vegetariano', /\bvegetarian[oa]s?\b/],
  ['sin_gluten', /\bsin gluten\b/],
  ['sin_lactosa', /\bsin (?:lacteos|lactosa)\b/],
  ['keto', /\bketo\b/],
  ['sin_huevo', /\bsin huevo\b/],
  ['paleo', /\bpaleo\b/],
];

function claimedDiets(description: string): string[] {
  const plain = description.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  return CLAIMS.filter(([, words]) => words.test(plain)).map(([label]) => label);
}

describe('diet claims in the seed descriptions', () => {
  test('reads the claims a description makes', () => {
    expect(claimedDiets('Sopa, apta vegana, sin gluten, sin lácteos y keto.')).toEqual(['vegano', 'sin_gluten', 'sin_lactosa', 'keto']);
    expect(claimedDiets('Sopa de verduras.')).toEqual([]);
  });

  test('no active description claims a diet its labels do not grant', () => {
    const contradicted = ROWS.flatMap((row) => {
      const labels = JSON.parse(row.dieta) as Record<string, unknown>;
      return claimedDiets(row.descripcion_corta)
        .filter(label => labels[label] !== true)
        .map(label => `${row.id.slice(0, 8)} ${label}`);
    });

    expect(ROWS.length).toBeGreaterThan(0);
    expect(contradicted).toEqual([]);
  });
});
