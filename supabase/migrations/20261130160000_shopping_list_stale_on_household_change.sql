-- FRESCO-1333: the household can now be edited after onboarding. A shopping list is scaled by the household
-- (`adultos`, `ninos`, `num_personas`), so a change makes the lists already generated wrong. This marks them
-- with the stale flag of FRESCO-1010, which shows "Actualizar lista".
--
-- A trigger on the profile covers every path that writes the household (the preferences card, a second pass
-- through onboarding). Only the lists of the current ISO week in Madrid and later ones are marked: a past
-- week was already bought. Saving the same counts marks nothing.

create or replace function public.mark_shopping_lists_stale_after_household_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_semana text := to_char(now() at time zone 'Europe/Madrid', 'IYYY-"W"IW');
begin
  update public.shopping_lists sl
     set desactualizada_desde = coalesce(sl.desactualizada_desde, now())
    from public.meal_plans mp
   where mp.id = sl.meal_plan_id
     and mp.user_id = new.id
     and mp.semana_iso >= v_semana;

  return null;
end;
$$;

revoke execute on function public.mark_shopping_lists_stale_after_household_change() from public, anon, authenticated, service_role;

create trigger user_profiles_mark_shopping_lists_stale
  after update of num_personas, adultos, ninos
  on public.user_profiles
  for each row
  when (
    old.num_personas is distinct from new.num_personas
    or old.adultos is distinct from new.adultos
    or old.ninos is distinct from new.ninos
  )
  execute function public.mark_shopping_lists_stale_after_household_change();

comment on column public.shopping_lists.desactualizada_desde is
  'FRESCO-1010 / FRESCO-1333. When the plan or the household first changed after this list was built; null = the list matches both. Set by mark_shopping_list_stale() and mark_shopping_lists_stale_after_household_change(), cleared by generate-shopping-list in refresh mode.';
