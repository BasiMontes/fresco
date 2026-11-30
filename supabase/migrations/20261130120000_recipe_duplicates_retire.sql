-- FRESCO-1327 (owner approved the table on 2026-11-30): 15 active recipes repeated another one (same name in a
-- different order, or the same ingredient list). Each folds into the recipe that stays: favorites and menu slots
-- move to it, then it is deactivated (`activo = false`, reversible). A recipe is deactivated only when no menu slot
-- or favorite points at it any more, and nothing moves unless the recipe that stays is active.
-- Checked on 2026-11-30: 3 menu slots, all of test accounts, past weeks, `pendiente`, no rating, no substitution.
-- `app.mpr_trusted_write` lets the integrity trigger of `meal_plan_recipes` accept the `recipe_id` change.

select set_config('app.mpr_trusted_write', 'on', true);

-- Curry de garbanzos con espinacas <- Curry de garbanzos y espinacas
delete from public.favorites f
using public.favorites k
where f.recipe_id = '4942047f-734d-4103-8ef9-e6fe23eb2554' and k.recipe_id = 'fc8662d7-c5f4-4b26-9ad7-664e18ab36db' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = 'fc8662d7-c5f4-4b26-9ad7-664e18ab36db' and keeper.activo);
update public.favorites set recipe_id = 'fc8662d7-c5f4-4b26-9ad7-664e18ab36db' where recipe_id = '4942047f-734d-4103-8ef9-e6fe23eb2554'
  and exists (select 1 from public.recipes keeper where keeper.id = 'fc8662d7-c5f4-4b26-9ad7-664e18ab36db' and keeper.activo);
update public.meal_plan_recipes set recipe_id = 'fc8662d7-c5f4-4b26-9ad7-664e18ab36db' where recipe_id = '4942047f-734d-4103-8ef9-e6fe23eb2554'
  and exists (select 1 from public.recipes keeper where keeper.id = 'fc8662d7-c5f4-4b26-9ad7-664e18ab36db' and keeper.activo);
update public.recipes set activo = false
where id = '4942047f-734d-4103-8ef9-e6fe23eb2554' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Sopa de calabacín y menta <- Sopa de calabacín con menta
delete from public.favorites f
using public.favorites k
where f.recipe_id = 'a0af9eb2-847a-4ab5-9f20-6b0178f44a56' and k.recipe_id = '44c43290-030b-450d-8c9e-5e7bf30b8c73' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = '44c43290-030b-450d-8c9e-5e7bf30b8c73' and keeper.activo);
update public.favorites set recipe_id = '44c43290-030b-450d-8c9e-5e7bf30b8c73' where recipe_id = 'a0af9eb2-847a-4ab5-9f20-6b0178f44a56'
  and exists (select 1 from public.recipes keeper where keeper.id = '44c43290-030b-450d-8c9e-5e7bf30b8c73' and keeper.activo);
update public.meal_plan_recipes set recipe_id = '44c43290-030b-450d-8c9e-5e7bf30b8c73' where recipe_id = 'a0af9eb2-847a-4ab5-9f20-6b0178f44a56'
  and exists (select 1 from public.recipes keeper where keeper.id = '44c43290-030b-450d-8c9e-5e7bf30b8c73' and keeper.activo);
update public.recipes set activo = false
where id = 'a0af9eb2-847a-4ab5-9f20-6b0178f44a56' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Sopa de tomate y albahaca <- Sopa de tomate con albahaca
delete from public.favorites f
using public.favorites k
where f.recipe_id = 'ca33bf14-c5c9-4d20-90fd-5ab141d0515b' and k.recipe_id = '1b85af10-6641-4cf8-b68a-425a37575391' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = '1b85af10-6641-4cf8-b68a-425a37575391' and keeper.activo);
update public.favorites set recipe_id = '1b85af10-6641-4cf8-b68a-425a37575391' where recipe_id = 'ca33bf14-c5c9-4d20-90fd-5ab141d0515b'
  and exists (select 1 from public.recipes keeper where keeper.id = '1b85af10-6641-4cf8-b68a-425a37575391' and keeper.activo);
update public.meal_plan_recipes set recipe_id = '1b85af10-6641-4cf8-b68a-425a37575391' where recipe_id = 'ca33bf14-c5c9-4d20-90fd-5ab141d0515b'
  and exists (select 1 from public.recipes keeper where keeper.id = '1b85af10-6641-4cf8-b68a-425a37575391' and keeper.activo);
update public.recipes set activo = false
where id = 'ca33bf14-c5c9-4d20-90fd-5ab141d0515b' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Ensalada de langostinos y aguacate <- Ensalada de aguacate y langostinos
delete from public.favorites f
using public.favorites k
where f.recipe_id = '51e9c04f-bc6d-4f69-a55c-29800a57fc76' and k.recipe_id = '11577d54-b49d-4b7d-b35b-e88f39e05721' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = '11577d54-b49d-4b7d-b35b-e88f39e05721' and keeper.activo);
update public.favorites set recipe_id = '11577d54-b49d-4b7d-b35b-e88f39e05721' where recipe_id = '51e9c04f-bc6d-4f69-a55c-29800a57fc76'
  and exists (select 1 from public.recipes keeper where keeper.id = '11577d54-b49d-4b7d-b35b-e88f39e05721' and keeper.activo);
update public.meal_plan_recipes set recipe_id = '11577d54-b49d-4b7d-b35b-e88f39e05721' where recipe_id = '51e9c04f-bc6d-4f69-a55c-29800a57fc76'
  and exists (select 1 from public.recipes keeper where keeper.id = '11577d54-b49d-4b7d-b35b-e88f39e05721' and keeper.activo);
update public.recipes set activo = false
where id = '51e9c04f-bc6d-4f69-a55c-29800a57fc76' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Revuelto de gambas con ajetes <- Revuelto de gambas y ajetes
delete from public.favorites f
using public.favorites k
where f.recipe_id = '017bf4b6-fc8d-4028-b477-d3c525403212' and k.recipe_id = 'a071324d-4a0b-4b85-9b07-e6b9c7cb3ef6' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = 'a071324d-4a0b-4b85-9b07-e6b9c7cb3ef6' and keeper.activo);
update public.favorites set recipe_id = 'a071324d-4a0b-4b85-9b07-e6b9c7cb3ef6' where recipe_id = '017bf4b6-fc8d-4028-b477-d3c525403212'
  and exists (select 1 from public.recipes keeper where keeper.id = 'a071324d-4a0b-4b85-9b07-e6b9c7cb3ef6' and keeper.activo);
update public.meal_plan_recipes set recipe_id = 'a071324d-4a0b-4b85-9b07-e6b9c7cb3ef6' where recipe_id = '017bf4b6-fc8d-4028-b477-d3c525403212'
  and exists (select 1 from public.recipes keeper where keeper.id = 'a071324d-4a0b-4b85-9b07-e6b9c7cb3ef6' and keeper.activo);
update public.recipes set activo = false
where id = '017bf4b6-fc8d-4028-b477-d3c525403212' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Tostada de tomate con queso fresco <- Tostada con queso fresco y tomate
delete from public.favorites f
using public.favorites k
where f.recipe_id = '4e7bae4c-2bd2-4d5c-989b-7be127aaad07' and k.recipe_id = 'b13ac216-3638-43bc-83cc-d1fdec4180e8' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = 'b13ac216-3638-43bc-83cc-d1fdec4180e8' and keeper.activo);
update public.favorites set recipe_id = 'b13ac216-3638-43bc-83cc-d1fdec4180e8' where recipe_id = '4e7bae4c-2bd2-4d5c-989b-7be127aaad07'
  and exists (select 1 from public.recipes keeper where keeper.id = 'b13ac216-3638-43bc-83cc-d1fdec4180e8' and keeper.activo);
update public.meal_plan_recipes set recipe_id = 'b13ac216-3638-43bc-83cc-d1fdec4180e8' where recipe_id = '4e7bae4c-2bd2-4d5c-989b-7be127aaad07'
  and exists (select 1 from public.recipes keeper where keeper.id = 'b13ac216-3638-43bc-83cc-d1fdec4180e8' and keeper.activo);
update public.recipes set activo = false
where id = '4e7bae4c-2bd2-4d5c-989b-7be127aaad07' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Tostada de tomate con queso fresco <- Tostada con queso fresco
delete from public.favorites f
using public.favorites k
where f.recipe_id = 'efd079c7-f5af-419e-a33f-c21d32417ed3' and k.recipe_id = 'b13ac216-3638-43bc-83cc-d1fdec4180e8' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = 'b13ac216-3638-43bc-83cc-d1fdec4180e8' and keeper.activo);
update public.favorites set recipe_id = 'b13ac216-3638-43bc-83cc-d1fdec4180e8' where recipe_id = 'efd079c7-f5af-419e-a33f-c21d32417ed3'
  and exists (select 1 from public.recipes keeper where keeper.id = 'b13ac216-3638-43bc-83cc-d1fdec4180e8' and keeper.activo);
update public.meal_plan_recipes set recipe_id = 'b13ac216-3638-43bc-83cc-d1fdec4180e8' where recipe_id = 'efd079c7-f5af-419e-a33f-c21d32417ed3'
  and exists (select 1 from public.recipes keeper where keeper.id = 'b13ac216-3638-43bc-83cc-d1fdec4180e8' and keeper.activo);
update public.recipes set activo = false
where id = 'efd079c7-f5af-419e-a33f-c21d32417ed3' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Crema de puerros y patata <- Crema de puerros con patata
delete from public.favorites f
using public.favorites k
where f.recipe_id = '5d835d33-1b39-4099-826f-7fd68745a41f' and k.recipe_id = 'b91d4a0f-5654-42cf-aeee-3c09bb0b20ce' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = 'b91d4a0f-5654-42cf-aeee-3c09bb0b20ce' and keeper.activo);
update public.favorites set recipe_id = 'b91d4a0f-5654-42cf-aeee-3c09bb0b20ce' where recipe_id = '5d835d33-1b39-4099-826f-7fd68745a41f'
  and exists (select 1 from public.recipes keeper where keeper.id = 'b91d4a0f-5654-42cf-aeee-3c09bb0b20ce' and keeper.activo);
update public.meal_plan_recipes set recipe_id = 'b91d4a0f-5654-42cf-aeee-3c09bb0b20ce' where recipe_id = '5d835d33-1b39-4099-826f-7fd68745a41f'
  and exists (select 1 from public.recipes keeper where keeper.id = 'b91d4a0f-5654-42cf-aeee-3c09bb0b20ce' and keeper.activo);
update public.recipes set activo = false
where id = '5d835d33-1b39-4099-826f-7fd68745a41f' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Sándwich de pavo y queso <- Sándwich de pavo con queso
delete from public.favorites f
using public.favorites k
where f.recipe_id = 'ecd9d775-c393-45e8-a0f8-bfb8919054ba' and k.recipe_id = '5f8c3403-95d7-4041-9739-f2af71841093' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = '5f8c3403-95d7-4041-9739-f2af71841093' and keeper.activo);
update public.favorites set recipe_id = '5f8c3403-95d7-4041-9739-f2af71841093' where recipe_id = 'ecd9d775-c393-45e8-a0f8-bfb8919054ba'
  and exists (select 1 from public.recipes keeper where keeper.id = '5f8c3403-95d7-4041-9739-f2af71841093' and keeper.activo);
update public.meal_plan_recipes set recipe_id = '5f8c3403-95d7-4041-9739-f2af71841093' where recipe_id = 'ecd9d775-c393-45e8-a0f8-bfb8919054ba'
  and exists (select 1 from public.recipes keeper where keeper.id = '5f8c3403-95d7-4041-9739-f2af71841093' and keeper.activo);
update public.recipes set activo = false
where id = 'ecd9d775-c393-45e8-a0f8-bfb8919054ba' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Yogur griego con nueces y miel <- Yogur griego con miel y nueces
delete from public.favorites f
using public.favorites k
where f.recipe_id = '748b1ab4-64e4-4b2e-8e68-fdc5671ab694' and k.recipe_id = 'ff22a096-1273-4521-a54d-4a00c7f570c0' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = 'ff22a096-1273-4521-a54d-4a00c7f570c0' and keeper.activo);
update public.favorites set recipe_id = 'ff22a096-1273-4521-a54d-4a00c7f570c0' where recipe_id = '748b1ab4-64e4-4b2e-8e68-fdc5671ab694'
  and exists (select 1 from public.recipes keeper where keeper.id = 'ff22a096-1273-4521-a54d-4a00c7f570c0' and keeper.activo);
update public.meal_plan_recipes set recipe_id = 'ff22a096-1273-4521-a54d-4a00c7f570c0' where recipe_id = '748b1ab4-64e4-4b2e-8e68-fdc5671ab694'
  and exists (select 1 from public.recipes keeper where keeper.id = 'ff22a096-1273-4521-a54d-4a00c7f570c0' and keeper.activo);
update public.recipes set activo = false
where id = '748b1ab4-64e4-4b2e-8e68-fdc5671ab694' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Garbanzos con espinacas <- Espinacas con garbanzos
delete from public.favorites f
using public.favorites k
where f.recipe_id = 'cff73448-225d-412f-967f-6fd820f8cf6c' and k.recipe_id = '9faee65c-8b4c-448c-89b9-b9b1779a10ee' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = '9faee65c-8b4c-448c-89b9-b9b1779a10ee' and keeper.activo);
update public.favorites set recipe_id = '9faee65c-8b4c-448c-89b9-b9b1779a10ee' where recipe_id = 'cff73448-225d-412f-967f-6fd820f8cf6c'
  and exists (select 1 from public.recipes keeper where keeper.id = '9faee65c-8b4c-448c-89b9-b9b1779a10ee' and keeper.activo);
update public.meal_plan_recipes set recipe_id = '9faee65c-8b4c-448c-89b9-b9b1779a10ee' where recipe_id = 'cff73448-225d-412f-967f-6fd820f8cf6c'
  and exists (select 1 from public.recipes keeper where keeper.id = '9faee65c-8b4c-448c-89b9-b9b1779a10ee' and keeper.activo);
update public.recipes set activo = false
where id = 'cff73448-225d-412f-967f-6fd820f8cf6c' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Crema de calabaza y jengibre <- Sopa de calabaza con jengibre
delete from public.favorites f
using public.favorites k
where f.recipe_id = 'f06317f0-6658-40b1-a2df-946eae29bbe4' and k.recipe_id = 'ca33cdcd-5725-4086-804c-669c73684c7d' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = 'ca33cdcd-5725-4086-804c-669c73684c7d' and keeper.activo);
update public.favorites set recipe_id = 'ca33cdcd-5725-4086-804c-669c73684c7d' where recipe_id = 'f06317f0-6658-40b1-a2df-946eae29bbe4'
  and exists (select 1 from public.recipes keeper where keeper.id = 'ca33cdcd-5725-4086-804c-669c73684c7d' and keeper.activo);
update public.meal_plan_recipes set recipe_id = 'ca33cdcd-5725-4086-804c-669c73684c7d' where recipe_id = 'f06317f0-6658-40b1-a2df-946eae29bbe4'
  and exists (select 1 from public.recipes keeper where keeper.id = 'ca33cdcd-5725-4086-804c-669c73684c7d' and keeper.activo);
update public.recipes set activo = false
where id = 'f06317f0-6658-40b1-a2df-946eae29bbe4' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Poke bowl de atún y edamame <- Poke bowl de atún
delete from public.favorites f
using public.favorites k
where f.recipe_id = '835c9ed0-feb4-47d1-b596-df4208687f08' and k.recipe_id = '26116c3a-baa3-4881-9407-202d914e0fa5' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = '26116c3a-baa3-4881-9407-202d914e0fa5' and keeper.activo);
update public.favorites set recipe_id = '26116c3a-baa3-4881-9407-202d914e0fa5' where recipe_id = '835c9ed0-feb4-47d1-b596-df4208687f08'
  and exists (select 1 from public.recipes keeper where keeper.id = '26116c3a-baa3-4881-9407-202d914e0fa5' and keeper.activo);
update public.meal_plan_recipes set recipe_id = '26116c3a-baa3-4881-9407-202d914e0fa5' where recipe_id = '835c9ed0-feb4-47d1-b596-df4208687f08'
  and exists (select 1 from public.recipes keeper where keeper.id = '26116c3a-baa3-4881-9407-202d914e0fa5' and keeper.activo);
update public.recipes set activo = false
where id = '835c9ed0-feb4-47d1-b596-df4208687f08' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Yogur griego con granola <- Bol de yogur griego con granola
delete from public.favorites f
using public.favorites k
where f.recipe_id = 'a10a3985-36b0-476d-b1e8-25a0237d5bda' and k.recipe_id = 'a56dc047-8a39-4294-aa52-b1eadf1fc8e9' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = 'a56dc047-8a39-4294-aa52-b1eadf1fc8e9' and keeper.activo);
update public.favorites set recipe_id = 'a56dc047-8a39-4294-aa52-b1eadf1fc8e9' where recipe_id = 'a10a3985-36b0-476d-b1e8-25a0237d5bda'
  and exists (select 1 from public.recipes keeper where keeper.id = 'a56dc047-8a39-4294-aa52-b1eadf1fc8e9' and keeper.activo);
update public.meal_plan_recipes set recipe_id = 'a56dc047-8a39-4294-aa52-b1eadf1fc8e9' where recipe_id = 'a10a3985-36b0-476d-b1e8-25a0237d5bda'
  and exists (select 1 from public.recipes keeper where keeper.id = 'a56dc047-8a39-4294-aa52-b1eadf1fc8e9' and keeper.activo);
update public.recipes set activo = false
where id = 'a10a3985-36b0-476d-b1e8-25a0237d5bda' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);

-- Skyr con fresas y chía <- Bol de skyr
delete from public.favorites f
using public.favorites k
where f.recipe_id = '1eec4534-2113-4c52-93a0-7ee25a3e22b8' and k.recipe_id = '884e869a-36c9-4d0e-b21b-9dd8ed5725c1' and k.user_id = f.user_id
  and exists (select 1 from public.recipes keeper where keeper.id = '884e869a-36c9-4d0e-b21b-9dd8ed5725c1' and keeper.activo);
update public.favorites set recipe_id = '884e869a-36c9-4d0e-b21b-9dd8ed5725c1' where recipe_id = '1eec4534-2113-4c52-93a0-7ee25a3e22b8'
  and exists (select 1 from public.recipes keeper where keeper.id = '884e869a-36c9-4d0e-b21b-9dd8ed5725c1' and keeper.activo);
update public.meal_plan_recipes set recipe_id = '884e869a-36c9-4d0e-b21b-9dd8ed5725c1' where recipe_id = '1eec4534-2113-4c52-93a0-7ee25a3e22b8'
  and exists (select 1 from public.recipes keeper where keeper.id = '884e869a-36c9-4d0e-b21b-9dd8ed5725c1' and keeper.activo);
update public.recipes set activo = false
where id = '1eec4534-2113-4c52-93a0-7ee25a3e22b8' and activo
  and not exists (select 1 from public.meal_plan_recipes m where m.recipe_id = recipes.id)
  and not exists (select 1 from public.favorites f where f.recipe_id = recipes.id);
