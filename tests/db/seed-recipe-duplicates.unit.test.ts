/**
 * FRESCO-1327 — no new active recipe may repeat another one (same name or same ingredient list). The local stack and
 * CI are built from `supabase/seed.sql`. The pairs below were already in the catalog when the filter arrived: the
 * list only shrinks, so retiring or rewriting one of them means removing its line.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { findBatchDuplicates, parseSeedRecipes } from '../../scripts/recipe-duplicates';

const recipes = parseSeedRecipes(readFileSync(new URL('../../supabase/seed.sql', import.meta.url), 'utf8'));

const KNOWN_PAIRS = [
  '017bf4b6 a071324d', // Revuelto de gambas y ajetes ~ Revuelto de gambas con ajetes
  '11577d54 51e9c04f', // Ensalada de aguacate y langostinos ~ Ensalada de langostinos y aguacate
  '1b85af10 ca33bf14', // Sopa de tomate y albahaca ~ Sopa de tomate con albahaca
  '1eec4534 884e869a', // Skyr con fresas y chía ~ Bol de skyr
  '24cc9f34 3ce5c126', // Galletas de avena y plátano ~ Avena con plátano y canela
  '26116c3a 835c9ed0', // Poke bowl de atún y edamame ~ Poke bowl de atún
  '3070746e c846f90d', // Tempura de verduras ~ Pastel de calabacín
  '334dca1a 9b0b28d2', // Sándwich de hummus y pepino ~ Tostada con hummus y pepino
  '3cd9ae0f 8b5b69e7', // Pisto ligero con huevo escalfado ~ Pisto manchego con huevo
  '44c43290 a0af9eb2', // Sopa de calabacín con menta ~ Sopa de calabacín y menta
  '4942047f fc8662d7', // Curry de garbanzos con espinacas ~ Curry de garbanzos y espinacas
  '4e7bae4c b13ac216', // Tostada con queso fresco y tomate ~ Tostada de tomate con queso fresco
  '5be222ab cb6d6d5b', // Ensalada de espárragos con jamón ~ Huevos cocidos con espárragos y jamón
  '5d835d33 b91d4a0f', // Crema de puerros con patata ~ Crema de puerros y patata
  '5f8c3403 ecd9d775', // Sándwich de pavo y queso ~ Sándwich de pavo con queso
  '748b1ab4 ff22a096', // Yogur griego con miel y nueces ~ Yogur griego con nueces y miel
  '7c2055e5 c3d5e272', // Creps de avena y plátano ~ Bowl de avena
  '7f1e18bc be744eb9', // Revuelto de cúrcuma y ajo con limón ~ Tofu a la plancha con limón y ajo asado
  '974464f4 b180b96a', // Cordero al horno con romero ~ Chuletillas de cordero
  '9faee65c cff73448', // Espinacas con garbanzos ~ Garbanzos con espinacas
  'a10a3985 a56dc047', // Yogur griego con granola ~ Bol de yogur griego con granola
  'b13ac216 efd079c7', // Tostada con queso fresco ~ Tostada de tomate con queso fresco
  'ca33cdcd f06317f0', // Crema de calabaza y jengibre ~ Sopa de calabaza con jengibre
];

describe('seed catalogue: repeated recipes', () => {
  test('the seed is read (the check is not vacuous)', () => {
    expect(recipes.length).toBeGreaterThan(500);
  });

  test('no pair of active recipes repeats beyond the known ones', () => {
    const repeated = findBatchDuplicates(recipes, [])
      .filter(match => match.level === 'reject')
      .map(match => [match.other.id.slice(0, 8), match.recipe.id.slice(0, 8)].sort().join(' '));

    expect(repeated.sort()).toEqual(KNOWN_PAIRS);
  });
});
