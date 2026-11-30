-- FRESCO-1326 / QAFRESCO-38 (owner approved the texts on 2026-11-30): recipe descriptions that promised spices
-- the recipe does not list, and names and descriptions written without their accents. Slugs and ingredient lists
-- are left as they are. Each row changes only while it still holds the old value.

update public.recipes as r
set descripcion_corta = v.new_value
from (
  values
    ('00bbcdcd-64ff-411b-9423-b0f476ec683c', 'Porridge de avena con especias.', 'Porridge de avena con manzana y miel.'),
    ('05d079cc-8962-4924-be90-c39a3b1c354a', 'Tostada con salmon ahumado al estilo mediterraneo.', 'Tostada con salmón ahumado al estilo mediterráneo.'),
    ('060a6fc6-f053-45bb-abfd-5cd2ea029f82', 'Crema de calabaza al estilo mediterraneo.', 'Crema de calabaza al estilo mediterráneo.'),
    ('0a047b8d-9240-455e-bf1f-56424b10cb71', 'Pasta con setas y guarnicion de temporada.', 'Pasta con setas y guarnición de temporada.'),
    ('157b4863-dc9f-4b60-8ae2-cbc8d9532df8', 'Lentejas estofadas al estilo mediterraneo.', 'Lentejas estofadas al estilo mediterráneo.'),
    ('166e6123-2c6a-4ead-8a34-e30523b59871', 'Salteado de tofu con guarnicion de temporada.', 'Salteado de tofu con guarnición de temporada.'),
    ('1a13b69b-6593-43ed-af93-31096b76bf72', 'Tortilla de patatas con guarnicion de temporada.', 'Tortilla de patatas con guarnición de temporada.'),
    ('1c049616-1e03-4883-8f68-d360ce4b4617', 'Arroz con pollo y guarnicion de temporada.', 'Arroz con pollo y guarnición de temporada.'),
    ('1de8cc1a-8e96-4e16-a5d7-d26120bcb027', 'Panceta con higado al estilo del sur.', 'Panceta con hígado al estilo del sur.'),
    ('21fac519-388a-4fd0-b49b-43b54a3d2510', 'Ensalada de quinoa con guarnicion de temporada.', 'Ensalada de quinoa con guarnición de temporada.'),
    ('2285488c-2365-4299-a0ee-575d57b4a286', 'Poke bowl de salmon estilo casero.', 'Poke bowl de salmón estilo casero.'),
    ('281acba9-3a7e-4d31-99bc-d0d609ca66ad', 'Tortitas con especias.', 'Tortitas con miel.'),
    ('2d67544d-f224-4c22-976a-4c465a9f7b7b', 'Berenjenas rellenas al estilo mediterraneo.', 'Berenjenas rellenas al estilo mediterráneo.'),
    ('2f7f3fc3-8497-4545-9926-97807ccdfb8c', 'Coliflor al horno con especias.', 'Coliflor al horno con tahini.'),
    ('372c277d-44df-4405-b2c6-99d9a9fae88c', 'Tostada de aguacate al estilo mediterraneo.', 'Tostada de aguacate al estilo mediterráneo.'),
    ('3bfec4da-4bb6-4ac0-ace1-6a421d13efeb', 'Albondigas en salsa al estilo mediterraneo.', 'Albóndigas en salsa al estilo mediterráneo.'),
    ('3fdba1be-e81f-4892-a4fe-097903cbe054', 'Pavo al horno al estilo mediterraneo.', 'Pavo al horno al estilo mediterráneo.'),
    ('4846c18c-f1ea-400f-9201-cbe8012815a8', 'Pollo al horno con guarnicion de temporada.', 'Pollo al horno con guarnición de temporada.'),
    ('51b03003-63f2-419d-9b7e-f789776eaa9e', 'Huevos poche al estilo mediterraneo.', 'Huevos poché al estilo mediterráneo.'),
    ('576d87e3-6a78-4d73-a624-a7084d6c2981', 'Bowl de yogur y fruta con especias.', 'Bowl de yogur con manzana y nueces.'),
    ('5a2b8324-625b-490d-931b-75a5a337eb19', 'Ensalada cesar al estilo mediterraneo.', 'Ensalada César al estilo mediterráneo.'),
    ('69e676eb-3dad-41b6-8e15-3097bf3b93f4', 'Salteado de seitan al estilo mediterraneo.', 'Salteado de seitán al estilo mediterráneo.'),
    ('73436afa-c3bc-417c-ab5a-5d8a3ecd5aae', 'Salmon al horno al estilo mediterraneo.', 'Salmón al horno al estilo mediterráneo.'),
    ('81a8c4c7-eed4-44f0-9710-6decd8720a90', 'Pollo a la plancha con guarnicion de temporada.', 'Pollo a la plancha con guarnición de temporada.'),
    ('82edb728-a851-4c38-b7da-b76e0f4da624', 'Hamburguesa de ternera al estilo mediterraneo.', 'Hamburguesa de ternera al estilo mediterráneo.'),
    ('8773e3b5-835d-462e-9316-75a8a69a2485', 'Gofres al estilo mediterraneo.', 'Gofres al estilo mediterráneo.'),
    ('9552b2cb-4ad2-4d53-ac42-df40a76b1012', 'Ensalada de atun con guarnicion de temporada.', 'Ensalada de atún con guarnición de temporada.'),
    ('960b6069-8605-4ed0-844b-a729e8705938', 'Ensalada de garbanzos con guarnicion de temporada.', 'Ensalada de garbanzos con guarnición de temporada.'),
    ('994c34bc-175e-4812-b78e-c6efb20a753b', 'Dorada al horno con guarnicion de temporada.', 'Dorada al horno con guarnición de temporada.'),
    ('9faee65c-8b4c-448c-89b9-b9b1779a10ee', 'Garbanzos con espinacas al estilo mediterraneo.', 'Garbanzos con espinacas al estilo mediterráneo.'),
    ('a3937eed-03b5-465c-b478-4c27b3234b79', 'Tostada con jamon serrano.', 'Tostada con jamón serrano.'),
    ('a4dbbb6f-156b-4521-9002-21a227e2833c', 'Cordero al horno con guarnicion de temporada.', 'Cordero al horno con guarnición de temporada.'),
    ('a8cc4e66-e1db-439b-9178-feb0c97943ad', 'Mejillones al vapor con guarnicion de temporada.', 'Mejillones al vapor con guarnición de temporada.'),
    ('b22cea3a-8126-4d29-9271-30a38c62224f', 'Revuelto de champinones con especias.', 'Revuelto de huevo con champiñones y ajo.'),
    ('badcd7b9-1bef-4143-ad33-b35e584a350c', 'Solomillo de cerdo con guarnicion de temporada.', 'Solomillo de cerdo con guarnición de temporada.'),
    ('c01e6490-af49-4d67-991c-046281998196', 'Conejo al ajillo con guarnicion de temporada.', 'Conejo al ajillo con guarnición de temporada.'),
    ('cf42bf0c-e8f4-4e7a-a0d1-44217d9a0fe8', 'Pasta con tomate al estilo mediterraneo.', 'Pasta con tomate al estilo mediterráneo.'),
    ('d3e80e02-5fb5-4594-b1d3-c01f71dbf1e7', 'Merluza a la plancha con guarnicion de temporada.', 'Merluza a la plancha con guarnición de temporada.'),
    ('d67259a9-89a5-4aaa-95dc-a5e3f68806a8', 'Batido verde al estilo mediterraneo.', 'Batido verde al estilo mediterráneo.'),
    ('dd88540d-e87a-4b1d-953b-96467de108a3', 'Wrap de pollo con especias.', 'Wrap de pollo con aguacate.'),
    ('e29fd4de-2e1c-487f-8aef-f57875dcabac', 'Gambas al ajillo con especias.', 'Gambas al ajillo con aceite de oliva.'),
    ('ebdb28bf-d8fa-40d1-b95e-822ea0e64de1', 'Sopa de verduras al estilo mediterraneo.', 'Sopa de verduras al estilo mediterráneo.'),
    ('f620e9cc-4e38-48e7-a12f-88a5d2cb3a80', 'Ternera guisada con guarnicion de temporada.', 'Ternera guisada con guarnición de temporada.')
) as v (id, old_value, new_value)
where r.id = v.id::uuid and r.descripcion_corta = v.old_value;

update public.recipes as r
set nombre = v.new_value
from (
  values
    ('1de8cc1a-8e96-4e16-a5d7-d26120bcb027', 'Panceta con higado', 'Panceta con hígado'),
    ('3bfec4da-4bb6-4ac0-ace1-6a421d13efeb', 'Albondigas en salsa', 'Albóndigas en salsa'),
    ('51b03003-63f2-419d-9b7e-f789776eaa9e', 'Huevos poche', 'Huevos poché'),
    ('5a2b8324-625b-490d-931b-75a5a337eb19', 'Ensalada cesar', 'Ensalada César'),
    ('69e676eb-3dad-41b6-8e15-3097bf3b93f4', 'Salteado de seitan', 'Salteado de seitán'),
    ('73436afa-c3bc-417c-ab5a-5d8a3ecd5aae', 'Salmon al horno', 'Salmón al horno'),
    ('9552b2cb-4ad2-4d53-ac42-df40a76b1012', 'Ensalada de atun', 'Ensalada de atún'),
    ('b22cea3a-8126-4d29-9271-30a38c62224f', 'Revuelto de champinones', 'Revuelto de champiñones')
) as v (id, old_value, new_value)
where r.id = v.id::uuid and r.nombre = v.old_value;
