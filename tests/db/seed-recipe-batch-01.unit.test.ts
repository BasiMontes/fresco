/**
 * FRESCO-1327 — batch 1: breakfasts for the profile that had the fewest (vegan, gluten-free, no soy, no tree nuts).
 * The local stack and CI are built from `supabase/seed.sql`.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { parseSeedRecipes } from '../../scripts/recipe-duplicates';

const seed = readFileSync(new URL('../../supabase/seed.sql', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../../supabase/migrations/20261201121957_recipe_batch_vegan_breakfasts.sql', import.meta.url), 'utf8');

const BATCH = [
  '8447eff9-158a-56f9-a66f-edb7672f4ed4', // Pan sin gluten con tomate y orégano
  'c94289d6-8c72-59dc-9efc-fc482681468b', // Tostada de garbanzos aplastados con pimentón
  'fd8fde82-1da6-5ea0-bb9d-db6c79803eb5', // Tostada de champiñones al ajillo
  'd5cb1637-1b0b-59f5-b7e3-60492a4d1eda', // Tostada de plátano con canela y chía
  'ae793f9d-f591-52fc-a9ed-4c195cd2818c', // Tortillas de maíz con alubias negras y aguacate
  '8e45c939-6286-5f0f-aef3-f388e9d736b0', // Arepa con aguacate y tomate
  '142f0ec7-098d-506b-a1b3-8acd782690b7', // Tortitas de maíz y plátano
  '20e5f022-f032-5e47-8ba5-392abb8d143d', // Arroz con leche de coco y mango
  'af9fd198-fd50-5ab9-93f5-6c33f8667bf2', // Porridge de quinoa con manzana y canela
  'd3281e7f-4bbc-55ba-88ec-0cb4cba397f9', // Pudin de chía con mango
  'afddcde1-8e08-51d7-a381-6289f59a637a', // Bol de plátano y arándanos con pipas
  '47368ff8-97c4-5ba4-a023-ce41764d6f22', // Macedonia de piña y fresas con menta
  '27d92ee2-0665-57f8-9728-37ee4541a536', // Compota de pera con vainilla
  'df624953-ca20-5676-a030-dff4f61314a1', // Patatas salteadas con pimiento y pimentón
  '030a5f34-1c03-5763-acc9-0247b9b531c5', // Batido de fresas y plátano con coco
  '614065fe-3c47-5a8e-989d-8b05768d9520', // Batido de cacao y pera
  '0674d96d-9f63-5927-bb8c-fbd7faebeecc', // Batido de mango y naranja
  '7fafb1b9-d1ec-5c7a-a1ac-e0ea5873f809', // Batido de uvas y espinacas
];

describe('recipe batch 1: vegan gluten-free breakfasts', () => {
  test('every recipe of the batch is active in the seed', () => {
    const active = new Set(parseSeedRecipes(seed).map(recipe => recipe.id));

    expect(BATCH.filter(id => !active.has(id))).toEqual([]);
  });

  test('the migration inserts the same recipes, and only into a database that already has some', () => {
    expect(BATCH.filter(id => !migration.includes(`'${id}'::uuid`))).toEqual([]);
    expect(migration).toContain('where exists (select 1 from public.recipes)');
  });
});
