/**
 * FRESCO-1334 — every ingredient of an active recipe has a shopping-list aisle, so a recipe batch that
 * brings a new name fails here instead of listing it under "Otros".
 *
 * Reads the catalog of the stack under test. Runs only with `RUN_DB_INTEGRATION=1` and a reachable
 * local stack: `bun run test:db`.
 */

import { describe, expect, test } from 'bun:test';
import { normalizeNombre } from '../../supabase/functions/_shared/normalize.ts';
import { OTROS_A_PROPOSITO, pasilloFor } from '../../supabase/functions/generate-shopping-list/aisle-pricing.ts';
import { rest, stackReachable } from './harness';

const RUN = process.env.RUN_DB_INTEGRATION === '1';
const reachable = RUN ? await stackReachable() : false;

const PAGE_SIZE = 1000;

interface Row { ingredientes_principales: string[] | null }

async function activeIngredientNames(): Promise<Set<string>> {
  const names = new Set<string>();
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const res = await rest('recipes', { serviceRole: true, query: `activo=eq.true&select=ingredientes_principales&order=id&limit=${PAGE_SIZE}&offset=${offset}` });
    const rows = res.body as Row[];
    for (const row of rows) {
      for (const nombre of row.ingredientes_principales ?? []) { names.add(normalizeNombre(nombre)); }
    }
    if (rows.length < PAGE_SIZE) { return names; }
  }
}

describe.skipIf(!(RUN && reachable))('shopping-list aisles over the stack\'s catalog (real DB)', () => {
  test('every ingredient of the active recipes has an aisle, unless "Otros" was chosen for it', async () => {
    const names = await activeIngredientNames();

    expect(names.size).toBeGreaterThan(0);
    expect([...names].filter(nombre => pasilloFor(nombre) === 'Otros' && !OTROS_A_PROPOSITO.has(nombre))).toEqual([]);
  });
});
