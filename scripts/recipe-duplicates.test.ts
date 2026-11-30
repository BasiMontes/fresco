/**
 * FRESCO-1327 — what counts as a repeated recipe, so the catalog can grow without the near-copies it once had.
 */

import type { ComparableRecipe } from './recipe-duplicates.ts';
import { describe, expect, test } from 'bun:test';
import { compareRecipes, findBatchDuplicates, parseSeedRecipes, recipeNameKey } from './recipe-duplicates.ts';

function recipe(id: string, nombre: string, ingredientes: string[], categoria = 'ensalada'): ComparableRecipe {
  return { id, nombre, ingredientes, categoria };
}

const salad = recipe('a', 'Ensalada de langostinos y aguacate', ['langostinos', 'aguacate', 'lechuga', 'limón']);

describe('recipeNameKey', () => {
  test.each([
    ['Ensalada de aguacate y langostinos', 'Ensalada de langostinos y aguacate'],
    ['Sopa de tomate con albahaca', 'Sopa de tomate y albahaca'],
    ['Crema de calabacin', 'Crema de calabacín'],
    ['Merluza a la plancha versión ligera', 'Merluza a la plancha'],
    ['Pollo al horno con guarnición de temporada', 'Pollo al horno'],
  ])('reads "%s" as the same name as "%s"', (one, other) => {
    expect(recipeNameKey(one)).toBe(recipeNameKey(other));
  });

  test('tells apart names with a different main word', () => {
    expect(recipeNameKey('Lentejas con chorizo')).not.toBe(recipeNameKey('Garbanzos con chorizo'));
  });

  test('keeps every word of a long name', () => {
    expect(recipeNameKey('Tofu a la plancha con ajo y limón y jengibre')).not.toBe(recipeNameKey('Tofu a la plancha con ajo y limón y cilantro'));
  });
});

describe('compareRecipes', () => {
  test('rejects the same name, whatever the ingredients', () => {
    const other = recipe('b', 'Ensalada de aguacate y langostinos', ['rúcula'], 'bowls');

    expect(compareRecipes(other, salad)).toEqual({ level: 'reject', reason: 'name' });
  });

  test('rejects the same ingredient list, ignoring order, case and accents', () => {
    const other = recipe('b', 'Cóctel marinero', ['Limon', 'Lechuga', 'Aguacate', 'langostinos'], 'bowls');

    expect(compareRecipes(other, salad)).toEqual({ level: 'reject', reason: 'ingredients' });
  });

  test('asks for a review when most ingredients repeat within a category', () => {
    const other = recipe('b', 'Ensalada templada del puerto', ['langostinos', 'aguacate', 'lechuga']);

    expect(compareRecipes(other, salad)).toEqual({ level: 'review', reason: 'similar-ingredients' });
  });

  test('allows the same overlap in another category', () => {
    const other = recipe('b', 'Wrap del puerto', ['langostinos', 'aguacate', 'lechuga'], 'wrap');

    expect(compareRecipes(other, salad)).toBeNull();
  });

  test('allows a dish that shares only part of its ingredients', () => {
    const other = recipe('b', 'Ensalada de pollo', ['pollo', 'lechuga', 'limón']);

    expect(compareRecipes(other, salad)).toBeNull();
  });

  test('does not call two recipes without ingredients equal', () => {
    expect(compareRecipes(recipe('b', 'Uno', []), recipe('c', 'Otro', []))).toBeNull();
  });
});

describe('findBatchDuplicates', () => {
  test('checks each new recipe against the catalog and against the rest of the batch', () => {
    const batch = [
      recipe('n1', 'Ensalada de aguacate y langostinos', ['rúcula']),
      recipe('n2', 'Gachas de avena', ['avena', 'leche'], 'bowls'),
      recipe('n3', 'Gachas de avena', ['avena', 'bebida de avena'], 'bowls'),
    ];

    expect(findBatchDuplicates(batch, [salad]).map(m => [m.recipe.id, m.other.id, m.reason])).toEqual([
      ['n1', 'a', 'name'],
      ['n3', 'n2', 'name'],
    ]);
  });
});

describe('parseSeedRecipes', () => {
  const sql = [
    'INSERT INTO "public"."recipes" ("id", "nombre", "clasificacion", "ingredientes_principales", "foto_url", "activo") VALUES',
    '\t(\'1\', \'Sopa de la abuela\', \'{"categoria": "sopa"}\', \'["fideos", "l\'\'ingrediente, raro"]\', NULL, true),',
    '\t(\'2\', \'Retirada\', \'{"categoria": "sopa"}\', \'["fideos"]\', NULL, false);',
    'INSERT INTO "public"."otra" ("id") VALUES',
    '\t(\'3\');',
  ].join('\n');

  test('reads the active recipes of the seed, with quotes and commas inside a value', () => {
    expect(parseSeedRecipes(sql)).toEqual([
      { id: '1', nombre: 'Sopa de la abuela', categoria: 'sopa', ingredientes: ['fideos', 'l\'ingrediente, raro'] },
    ]);
  });

  test('fails loudly without a recipes block', () => {
    expect(() => parseSeedRecipes('select 1;')).toThrow('recipes');
  });
});
