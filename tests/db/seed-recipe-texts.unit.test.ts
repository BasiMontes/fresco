/**
 * FRESCO-1326, FRESCO-1330 and FRESCO-1331 — descriptions that promised spices, herbs or diets the recipe does not have, and
 * names and descriptions without their accents. The local stack and CI are built from `supabase/seed.sql`, so the
 * seed must hold the reviewed texts.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'bun:test';

const SEED = readFileSync(join(import.meta.dir, '../../supabase/seed.sql'), 'utf8').split('\n');

// id, name, slug, description
const REVIEWED: [string, string, string, string][] = [
  ['00bbcdcd-64ff-411b-9423-b0f476ec683c', 'Porridge de avena', 'porridge-de-avena-con-especias-con-canela', 'Porridge de avena con manzana y miel.'],
  ['05d079cc-8962-4924-be90-c39a3b1c354a', 'Tostada con salmón ahumado', 'tostada-con-salmon-ahumado-al-estilo-mediterraneo-con-frutos-rojos', 'Tostada con salmón ahumado al estilo mediterráneo.'],
  ['060a6fc6-f053-45bb-abfd-5cd2ea029f82', 'Crema de calabaza', 'crema-de-calabaza-al-estilo-mediterraneo-version-ligera', 'Crema de calabaza al estilo mediterráneo.'],
  ['0a047b8d-9240-455e-bf1f-56424b10cb71', 'Pasta con setas', 'pasta-con-setas-con-guarnicion-de-temporada', 'Pasta con setas y guarnición de temporada.'],
  ['157b4863-dc9f-4b60-8ae2-cbc8d9532df8', 'Lentejas estofadas', 'lentejas-estofadas-al-estilo-mediterraneo-con-guarnicion-de-temporada', 'Lentejas estofadas al estilo mediterráneo.'],
  ['166e6123-2c6a-4ead-8a34-e30523b59871', 'Salteado de tofu', 'salteado-de-tofu-con-guarnicion-de-temporada', 'Salteado de tofu con guarnición de temporada.'],
  ['1a13b69b-6593-43ed-af93-31096b76bf72', 'Tortilla de patatas', 'tortilla-de-patatas-con-guarnicion-de-temporada', 'Tortilla de patatas con guarnición de temporada.'],
  ['1c049616-1e03-4883-8f68-d360ce4b4617', 'Arroz con pollo', 'arroz-con-pollo-con-guarnicion-de-temporada', 'Arroz con pollo y guarnición de temporada.'],
  ['1de8cc1a-8e96-4e16-a5d7-d26120bcb027', 'Panceta con hígado', 'panceta-con-higado-al-estilo-del-sur-con-guarnicion-de-temporada', 'Panceta con hígado al estilo del sur.'],
  ['21fac519-388a-4fd0-b49b-43b54a3d2510', 'Ensalada de quinoa', 'ensalada-de-quinoa-con-guarnicion-de-temporada', 'Ensalada de quinoa con guarnición de temporada.'],
  ['2285488c-2365-4299-a0ee-575d57b4a286', 'Poke bowl de salmón con sésamo', 'poke-bowl-de-salmon-estilo-casero-con-guarnicion-de-temporada', 'Poke bowl de salmón estilo casero.'],
  ['281acba9-3a7e-4d31-99bc-d0d609ca66ad', 'Tortitas', 'tortitas-con-especias-con-canela', 'Tortitas con miel.'],
  ['2d67544d-f224-4c22-976a-4c465a9f7b7b', 'Berenjenas rellenas', 'berenjenas-rellenas-al-estilo-mediterraneo-con-guarnicion-de-temporada', 'Berenjenas rellenas al estilo mediterráneo.'],
  ['2f7f3fc3-8497-4545-9926-97807ccdfb8c', 'Coliflor al horno', 'coliflor-al-horno-con-especias-version-ligera', 'Coliflor al horno con tahini.'],
  ['372c277d-44df-4405-b2c6-99d9a9fae88c', 'Tostada de aguacate', 'tostada-de-aguacate-al-estilo-mediterraneo-con-frutos-rojos', 'Tostada de aguacate al estilo mediterráneo.'],
  ['3bfec4da-4bb6-4ac0-ace1-6a421d13efeb', 'Albóndigas en salsa', 'albondigas-en-salsa-al-estilo-mediterraneo-con-guarnicion-de-temporada', 'Albóndigas en salsa al estilo mediterráneo.'],
  ['3fdba1be-e81f-4892-a4fe-097903cbe054', 'Pavo al horno', 'pavo-al-horno-al-estilo-mediterraneo-con-guarnicion-de-temporada', 'Pavo al horno al estilo mediterráneo.'],
  ['4846c18c-f1ea-400f-9201-cbe8012815a8', 'Pollo al horno', 'pollo-al-horno-con-guarnicion-de-temporada', 'Pollo al horno con guarnición de temporada.'],
  ['51b03003-63f2-419d-9b7e-f789776eaa9e', 'Huevos poché', 'huevos-poche-al-estilo-mediterraneo-con-canela', 'Huevos poché al estilo mediterráneo.'],
  ['576d87e3-6a78-4d73-a624-a7084d6c2981', 'Bowl de yogur y fruta', 'bowl-de-yogur-y-fruta-con-especias-con-canela', 'Bowl de yogur con manzana y nueces.'],
  ['5a2b8324-625b-490d-931b-75a5a337eb19', 'Ensalada César', 'ensalada-cesar-al-estilo-mediterraneo-con-guarnicion-de-temporada', 'Ensalada César al estilo mediterráneo.'],
  ['69e676eb-3dad-41b6-8e15-3097bf3b93f4', 'Salteado de seitán', 'salteado-de-seitan-al-estilo-mediterraneo-con-guarnicion-de-temporada', 'Salteado de seitán al estilo mediterráneo.'],
  ['73436afa-c3bc-417c-ab5a-5d8a3ecd5aae', 'Salmón al horno', 'salmon-al-horno-al-estilo-mediterraneo-con-guarnicion-de-temporada', 'Salmón al horno al estilo mediterráneo.'],
  ['81a8c4c7-eed4-44f0-9710-6decd8720a90', 'Pollo a la plancha', 'pollo-a-la-plancha-con-guarnicion-de-temporada', 'Pollo a la plancha con guarnición de temporada.'],
  ['82edb728-a851-4c38-b7da-b76e0f4da624', 'Hamburguesa de ternera', 'hamburguesa-de-ternera-al-estilo-mediterraneo-con-guarnicion-de-temporada', 'Hamburguesa de ternera al estilo mediterráneo.'],
  ['8773e3b5-835d-462e-9316-75a8a69a2485', 'Gofres', 'gofres-al-estilo-mediterraneo-con-canela', 'Gofres al estilo mediterráneo.'],
  ['9552b2cb-4ad2-4d53-ac42-df40a76b1012', 'Ensalada de atún', 'ensalada-de-atun-con-guarnicion-de-temporada', 'Ensalada de atún con guarnición de temporada.'],
  ['960b6069-8605-4ed0-844b-a729e8705938', 'Ensalada de garbanzos', 'ensalada-de-garbanzos-con-guarnicion-de-temporada', 'Ensalada de garbanzos con guarnición de temporada.'],
  ['994c34bc-175e-4812-b78e-c6efb20a753b', 'Dorada al horno', 'dorada-al-horno-con-guarnicion-de-temporada', 'Dorada al horno con guarnición de temporada.'],
  ['9faee65c-8b4c-448c-89b9-b9b1779a10ee', 'Garbanzos con espinacas', 'garbanzos-con-espinacas-al-estilo-mediterraneo-version-ligera', 'Garbanzos con espinacas al estilo mediterráneo.'],
  ['a3937eed-03b5-465c-b478-4c27b3234b79', 'Tostada con jamón serrano', 'tostada-con-jamon-serrano-con-frutos-rojos', 'Tostada con jamón serrano.'],
  ['a4dbbb6f-156b-4521-9002-21a227e2833c', 'Cordero al horno', 'cordero-al-horno-con-guarnicion-de-temporada', 'Cordero al horno con guarnición de temporada.'],
  ['a8cc4e66-e1db-439b-9178-feb0c97943ad', 'Mejillones al vapor', 'mejillones-al-vapor-con-guarnicion-de-temporada', 'Mejillones al vapor con guarnición de temporada.'],
  ['b22cea3a-8126-4d29-9271-30a38c62224f', 'Revuelto de champiñones', 'revuelto-de-champinones-con-especias-version-ligera', 'Revuelto de huevo con champiñones y ajo.'],
  ['badcd7b9-1bef-4143-ad33-b35e584a350c', 'Solomillo de cerdo', 'solomillo-de-cerdo-con-guarnicion-de-temporada', 'Solomillo de cerdo con guarnición de temporada.'],
  ['c01e6490-af49-4d67-991c-046281998196', 'Conejo al ajillo', 'conejo-al-ajillo-con-guarnicion-de-temporada', 'Conejo al ajillo con guarnición de temporada.'],
  ['cf42bf0c-e8f4-4e7a-a0d1-44217d9a0fe8', 'Pasta con tomate', 'pasta-con-tomate-al-estilo-mediterraneo-con-guarnicion-de-temporada', 'Pasta con tomate al estilo mediterráneo.'],
  ['d3e80e02-5fb5-4594-b1d3-c01f71dbf1e7', 'Merluza a la plancha', 'merluza-a-la-plancha-con-guarnicion-de-temporada', 'Merluza a la plancha con guarnición de temporada.'],
  ['d67259a9-89a5-4aaa-95dc-a5e3f68806a8', 'Batido verde', 'batido-verde-al-estilo-mediterraneo-con-canela', 'Batido verde al estilo mediterráneo.'],
  ['dd88540d-e87a-4b1d-953b-96467de108a3', 'Wrap de pollo', 'wrap-de-pollo-con-especias-version-ligera', 'Wrap de pollo con aguacate.'],
  ['e29fd4de-2e1c-487f-8aef-f57875dcabac', 'Gambas al ajillo', 'gambas-al-ajillo-con-especias-version-ligera', 'Gambas al ajillo con aceite de oliva.'],
  ['ebdb28bf-d8fa-40d1-b95e-822ea0e64de1', 'Sopa de verduras', 'sopa-de-verduras-al-estilo-mediterraneo-version-ligera', 'Sopa de verduras al estilo mediterráneo.'],
  ['f620e9cc-4e38-48e7-a12f-88a5d2cb3a80', 'Ternera guisada', 'ternera-guisada-con-guarnicion-de-temporada', 'Ternera guisada con guarnición de temporada.'],
  // Second pass: absent spices and herbs.
  ['0aff1ed8-54c1-4def-a56f-c60f84ae5e50', 'Muesli con leche', 'muesli-con-leche-con-especias-con-canela', 'Granola con leche y frutos rojos.'],
  ['d2ce987f-8180-490b-b74f-49ff4d5e4bd1', 'Alubias con verduras', 'alubias-con-verduras-con-especias-version-ligera', 'Alubias con zanahoria y puerro.'],
  ['d4c3e7c4-aa56-457e-9a6e-c18b9252f253', 'Calamares a la plancha', 'calamares-a-la-plancha-con-hierbas-frescas-con-guarnicion-de-temporada', 'Calamares a la plancha con pimiento.'],
  ['e994c27d-225a-4ef5-b4fe-886236d26e8d', 'Bacalao con tomate', 'bacalao-con-tomate-con-especias-con-guarnicion-de-temporada', 'Bacalao en salsa de tomate y cebolla.'],
  ['ead3a62f-2583-4b12-b83d-daa5cc790777', 'Pescado blanco al papillote con limón', 'pescado-blanco-papillote-limon', 'Rape al papillote con limón y aceite de oliva, cocinado al horno.'],
  // FRESCO-1331: curry descriptions without the diet claim.
  ['2432ad18-7b8f-41cd-95cf-0136a78605b1', 'Curry de leche de coco con semillas de calabaza', 'curry-de-y-leche-de-coco-con-semillas-de-calabaza-3', 'Curry de leche de coco con semillas de calabaza.'],
  ['2a34a85b-b46b-4323-b2fc-1b78b12b4540', 'Curry de leche de coco picante', 'curry-de-y-leche-de-coco-picante-con-jengibre-1', 'Curry de leche de coco picante con jengibre.'],
  ['3327228a-0d15-4213-947a-1deba9c5dd9c', 'Tofu al curry verde con aceitunas', 'tofu-al-curry-verde-con-y-leche-de-coco-con-aceitunas-25', 'Tofu al curry verde con leche de coco y aceitunas.'],
  ['641dcbb0-db1d-4477-9f20-8426881f8fe2', 'Tofu al curry verde con lima', 'tofu-al-curry-verde-con-y-leche-de-coco-con-lima-22', 'Tofu al curry verde con leche de coco y lima.'],
  ['9bb2cdf5-b7f3-496c-bc24-2668b07d00f9', 'Tofu al curry verde picante con jengibre', 'tofu-al-curry-verde-con-y-leche-de-coco-picante-con-jengibre-21', 'Tofu al curry verde con leche de coco picante y jengibre.'],
  ['af1ac972-f31f-45ae-9871-66e7dabcb416', 'Curry de leche de coco con lima', 'curry-de-y-leche-de-coco-con-lima-2', 'Curry de leche de coco con lima.'],
  ['c6ed8f1e-346a-4dd9-8c87-4183eabeee9a', 'Curry de leche de coco con cilantro fresco', 'curry-de-y-leche-de-coco-con-cilantro-fresco-4', 'Curry de leche de coco con cilantro fresco.'],
  ['c8672459-7604-4626-a08e-6cacb641ea5b', 'Tofu al curry verde con cilantro fresco', 'tofu-al-curry-verde-con-y-leche-de-coco-con-cilantro-fresco-24', 'Tofu al curry verde con leche de coco y cilantro fresco.'],
  ['de4879ad-fec3-4e29-98e4-e5411786916c', 'Tofu al curry verde con semillas de calabaza', 'tofu-al-curry-verde-con-y-leche-de-coco-con-semillas-de-calabaza-23', 'Tofu al curry verde con leche de coco y semillas de calabaza.'],
  ['e6795c3e-3a40-489d-aea3-8de3533fdf5a', 'Curry de leche de coco con aceitunas', 'curry-de-y-leche-de-coco-con-aceitunas-5', 'Curry de leche de coco con aceitunas.'],
  // FRESCO-1330: a stray word in the coconut bowls.
  ['6e094d24-d2d1-4406-a00f-d25a67316547', 'Boles de coco con limón', 'boles-de-coco-y-con-semillas-de-girasol-con-limon-22', 'Boles de coco con semillas de girasol y limón, apta vegana, sin gluten, sin lácteos y keto.'],
  ['8bef735f-cb28-4329-9b51-4abca7767b3f', 'Boles de coco con lima y cilantro', 'boles-de-coco-y-con-semillas-de-girasol-con-lima-y-cilantro-23', 'Boles de coco con semillas de girasol, lima y cilantro, apta vegana, sin gluten, sin lácteos y keto.'],
  ['917a6a86-88e9-4c4e-baa5-22f0f5a1c1f5', 'Boles de coco con jengibre', 'boles-de-coco-y-con-semillas-de-girasol-con-jengibre-21', 'Boles de coco con semillas de girasol y jengibre, apta vegana, sin gluten, sin lácteos y keto.'],
  ['fdc091b2-5f49-42c3-aee0-bc0cb2bc7c4c', 'Boles de coco con semillas de lino', 'boles-de-coco-y-con-semillas-de-girasol-con-semillas-de-lino-24', 'Boles de coco con semillas de girasol y semillas de lino, apta vegana, sin gluten, sin lácteos y keto.'],
];

describe('reviewed recipe names and descriptions in the seed', () => {
  test.each(REVIEWED)('%s holds the reviewed text', (id, name, slug, description) => {
    const rows = SEED.filter(line => line.startsWith(`\t('${id}', `));

    expect(rows).toHaveLength(1);
    expect(rows[0]).toContain(`, '${name}', '${slug}', '${description}', `);
  });
});
