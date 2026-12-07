-- FRESCO-1395: the bell of /menu shows its unseen dot when a batch of recipes is published and at least one
-- recipe of the batch fits the person's diet and allergies. Opening the Centro de Avisos turns the dot off
-- until the next batch.
--
-- A batch is the recipes inserted by one migration (FRESCO-1327 is the model): they take the default
-- `created_at`, the time the migration is applied, and retiring a recipe only switches `activo` off. So
-- `created_at` is the publication time and no column is added to `recipes`.
--
-- `aviso_recetas_visto_at` is when the person last opened the Centro de Avisos. Existing rows take the time
-- of this migration and new rows the time of their onboarding, so nobody gets the dot for recipes published
-- before. The person can write their own row, as with `aviso_bienvenida_visto`: the most they can do is
-- change their own dot. The visit time comes from the app server's clock and a batch's `created_at` from
-- the start of the migration that inserts it, so someone who opens the centre while that migration is still
-- running gets the batch marked as seen before they can see it. Accepted: the window lasts as long as the
-- migration, and the recipes still show in the recommendations.
--
-- has_unseen_new_recipes() answers for the caller only. Authorization (rpc-authorization.md section 4):
-- SECURITY INVOKER and no identity parameter, the same shape as filter_allowed_recipe_ids (FRESCO-1153). It
-- reads auth.uid(), so a caller cannot ask about somebody else. It first checks, with a cheap query, whether
-- any active recipe was published after that time, and only then asks get_filtered_recipes, the single
-- food-safety choke point (ADR-0001), whether one of them fits. A caller with no profile row gets false
-- (fail closed). EXECUTE is revoked from public and anon, as PostgreSQL grants it to PUBLIC by default.

alter table public.user_profiles
  add column aviso_recetas_visto_at timestamptz not null default now();

comment on column public.user_profiles.aviso_recetas_visto_at is
  'FRESCO-1395: when the person last opened the Centro de Avisos. A recipe published after it that passes get_filtered_recipes lights the bell dot of /menu.';

create or replace function public.has_unseen_new_recipes()
returns boolean
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  select case
    when not exists (
      select 1
      from public.user_profiles p
      join public.recipes r on r.activo and r.created_at > p.aviso_recetas_visto_at
      where p.id = auth.uid()
    ) then false
    else exists (
      select 1
      from public.get_filtered_recipes(auth.uid()) r
      where r.created_at > (
        select p.aviso_recetas_visto_at from public.user_profiles p where p.id = auth.uid()
      )
    )
  end;
$$;

comment on function public.has_unseen_new_recipes() is
  'FRESCO-1395: whether a recipe published after the caller last opened the Centro de Avisos passes get_filtered_recipes for them (diet, allergens, disliked ingredients, active). SECURITY INVOKER, no identity parameter: it reads auth.uid().';

revoke execute on function public.has_unseen_new_recipes() from public, anon;
grant execute on function public.has_unseen_new_recipes() to authenticated;
