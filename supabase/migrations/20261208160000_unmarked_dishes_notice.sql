-- FRESCO-1398: while the previous week still has dishes the person never marked as cooked or discarded, Fresco
-- shows a "Platos sin marcar" notice in the Centro de Avisos ("Tienes 5 platos de la semana pasada sin marcar"),
-- lights the bell dot of /menu, and links to that week of the calendar, where each dish is marked. Marking is
-- what feeds the learning of the next menus.
--
-- This migration is the database half (PR 1 of 3). Nothing calls it yet: PR 2 adds the card, the bell dot and
-- the page, PR 3 the Gherkin scenarios and the design plan.
--
-- Owner decisions of 2026-12-08, recorded on FRESCO-1398:
--   - The notice is shown during the whole current week (Madrid calendar), for the PREVIOUS week only. It
--     disappears when nothing is left to mark, when the person closes it, or when the next Monday arrives
--     and the week it was about is no longer the previous one. Older weeks are out of scope.
--   - Closing is remembered by week in `user_profiles.aviso_platos_descartado_semana`, like the shopping notice
--     (`aviso_compra_descartado_semana`): the person can only hide their own notice.
--
-- "Unmarked dish": a slot of that week that has a recipe and is neither `cocinada` nor `descartada`, that is
-- `pendiente` or `sustituida` (a substituted slot holds a new dish nobody marked yet). A slot the person
-- excluded from planning (`excluida`) and a gap with no recipe (`recipe_id` is null: no safe candidate) are
-- not dishes, so they never count. Marking a past week is already allowed: `update-recipe-status` only
-- blocks changing a dish that is ALREADY marked outside the current week.
--
-- "The previous week": the plan whose `fecha_inicio` (its Monday) is the Monday of the current Madrid week
-- minus seven days. `date_trunc('week', ...)` returns the ISO Monday.
--
-- The count can only go down while the week is the previous one: a mark outside the current week is final, so
-- nothing puts a marked dish back to `pendiente`. Deleting that week's menu removes the notice with it.

-- Authorization (rpc-authorization.md section 4): get_unmarked_dishes_notice() is SECURITY INVOKER with no
-- identity parameter. It reads auth.uid() and the caller's own rows through RLS (and says so again in the
-- WHERE), so a caller cannot ask about somebody else. No SECURITY DEFINER is needed: nothing outside the
-- caller's own plans is read.

-- The week whose "Platos sin marcar" notice the person closed. One value: closing a newer week replaces it.
alter table public.user_profiles
  add column aviso_platos_descartado_semana text
    constraint user_profiles_aviso_platos_semana_format check (aviso_platos_descartado_semana ~ '^[0-9]{4}-W(0[1-9]|[1-4][0-9]|5[0-3])$');

comment on column public.user_profiles.aviso_platos_descartado_semana is
  'FRESCO-1398: the ISO week whose "Platos sin marcar" notice the person closed; null = none closed. Written by the person under their own session, like aviso_compra_descartado_semana: the most they can do is hide their own notice.';

create function public.get_unmarked_dishes_notice()
returns table (meal_plan_id uuid, semana_iso text, platos_sin_marcar integer)
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  select mp.id, mp.semana_iso, count(*)::integer
  from public.meal_plans mp
  join public.meal_plan_recipes mpr on mpr.meal_plan_id = mp.id
  where mp.user_id = auth.uid()
    -- The previous week, by the Madrid calendar (fecha_inicio is its Monday).
    and mp.fecha_inicio = date_trunc('week', now() at time zone 'Europe/Madrid')::date - 7
    -- A dish nobody marked: it has a recipe and no cooked/discarded mark. `excluida` and gaps are not dishes.
    and mpr.recipe_id is not null
    and mpr.estado in ('pendiente', 'sustituida')
    -- Not closed by the person (a missing profile row closes nothing).
    and mp.semana_iso is distinct from (
      select p.aviso_platos_descartado_semana from public.user_profiles p where p.id = auth.uid()
    )
  group by mp.id, mp.semana_iso;
$$;

comment on function public.get_unmarked_dishes_notice() is
  'FRESCO-1398: the previous week (plan id, ISO week) of the caller and how many of its dishes are still unmarked (a recipe that is neither cocinada nor descartada), when that is at least one and the person has not closed the notice; no row otherwise. SECURITY INVOKER, no identity parameter: it reads auth.uid().';

revoke execute on function public.get_unmarked_dishes_notice() from public, anon;
grant execute on function public.get_unmarked_dishes_notice() to authenticated;
