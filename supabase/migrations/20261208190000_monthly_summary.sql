-- FRESCO-1399: on day 1 of each month Fresco shows a "Resumen de <mes>" notice in the Centro de Avisos, lights
-- the bell dot of /menu, and links to a new screen (`/resumen?mes=YYYY-MM`) that recaps the month before:
-- weeks planned, dishes cooked, dishes discarded, favorites added, estimated grocery spend, budget against spend.
--
-- This migration is the database half (PR 1 of 3). Nothing calls it yet: PR 2 adds the screen, PR 3 the notice
-- card, the bell dot and the Gherkin scenarios.
--
-- Owner decisions of 2026-12-08, recorded on FRESCO-1399:
--   - The notice is computed from state (no table, no job, no email), like the shopping and unmarked-dishes
--     notices. It is shown during the whole current Madrid month, for the PREVIOUS month only, so it stops
--     by itself on the last day of the month. It disappears once the person opens the summary.
--   - "Opened" is remembered in `user_profiles.resumen_mensual_abierto_mes` as the HIGHEST month opened
--     ('YYYY-MM'), so reading an older month later does not bring a newer notice back.
--   - A month with no menu has no notice. No retroactive summary: the caller passes the first month that may
--     be announced (`p_desde`), defaulting to 2026-12, the first month after publishing.
--   - Spend uses the cost already stored in `meal_plans.coste_estimado` (written the first time /menu is
--     opened for that week). It is never recalculated here, so past weeks can have no figure; the screen
--     decides what to show (the thresholds live in TypeScript, not here).
--
-- "A week of the month": the plan whose `fecha_inicio` (its Monday) falls inside the month, by the Madrid
-- calendar. A week that starts on 30 November counts for November even though it ends in December.
-- "Planned dish": a slot with a recipe that the person did not exclude (`excluida`). Cooked and discarded
-- are the `cocinada` and `descartada` marks. A substituted slot holds a new, still unmarked dish.
--
-- Authorization (rpc-authorization.md section 4): both functions are SECURITY INVOKER with no identity
-- parameter. They read auth.uid() and the caller's own rows through RLS (and say so again in the WHERE), so a
-- caller cannot ask about somebody else. No SECURITY DEFINER is needed: nothing outside the caller's own plans
-- and favorites is read, and the catalog `recipes` table is readable by any signed-in user.

-- The highest month whose summary the person opened. One value: opening a newer month replaces it.
alter table public.user_profiles
  add column resumen_mensual_abierto_mes text
    constraint user_profiles_resumen_mensual_mes_format check (resumen_mensual_abierto_mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$');

comment on column public.user_profiles.resumen_mensual_abierto_mes is
  'FRESCO-1399: the highest month (YYYY-MM) whose monthly summary the person opened; null = none opened. Written by the person under their own session: the most they can do is hide their own notice.';

-- Raw numbers of one month for the caller. The screen turns them into blocks (and drops the ones with too
-- little data), so this function never decides what is "enough".
create function public.get_monthly_summary(p_month text)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  v_start date;
  v_end date;
  v_semanas jsonb;
  v_favoritas jsonb;
  v_presupuesto numeric;
begin
  if p_month is null or p_month !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then
    raise exception 'p_month must be YYYY-MM' using errcode = '22023';
  end if;

  v_start := (p_month || '-01')::date;
  v_end := (v_start + interval '1 month')::date;

  select coalesce(jsonb_agg(w order by w.fecha_inicio), '[]'::jsonb)
    into v_semanas
  from (
    select mp.fecha_inicio,
           count(*) filter (where mpr.recipe_id is not null and mpr.estado <> 'excluida')::integer as planificados,
           count(*) filter (where mpr.recipe_id is not null and mpr.estado = 'cocinada')::integer as cocinados,
           count(*) filter (where mpr.recipe_id is not null and mpr.estado = 'descartada')::integer as descartados,
           mp.coste_estimado
    from public.meal_plans mp
    left join public.meal_plan_recipes mpr on mpr.meal_plan_id = mp.id
    where mp.user_id = auth.uid()
      and mp.fecha_inicio >= v_start
      and mp.fecha_inicio < v_end
    group by mp.id, mp.fecha_inicio, mp.coste_estimado
  ) w;

  -- Favorites added during the month, by the Madrid calendar. Up to three names, newest first.
  select jsonb_build_object(
           'total', count(*)::integer,
           'nombres', coalesce(
             (select jsonb_agg(n.nombre order by n.created_at desc)
                from (
                  select r2.nombre, f2.created_at
                  from public.favorites f2
                  join public.recipes r2 on r2.id = f2.recipe_id
                  where f2.user_id = auth.uid()
                    and (f2.created_at at time zone 'Europe/Madrid')::date >= v_start
                    and (f2.created_at at time zone 'Europe/Madrid')::date < v_end
                  order by f2.created_at desc
                  limit 3
                ) n),
             '[]'::jsonb))
    into v_favoritas
  from public.favorites f
  where f.user_id = auth.uid()
    and (f.created_at at time zone 'Europe/Madrid')::date >= v_start
    and (f.created_at at time zone 'Europe/Madrid')::date < v_end;

  select p.presupuesto_semana_euros into v_presupuesto
  from public.user_profiles p
  where p.id = auth.uid();

  return jsonb_build_object(
    'mes', p_month,
    'semanas', v_semanas,
    'favoritas', v_favoritas,
    'presupuesto_semana_euros', v_presupuesto
  );
end;
$$;

comment on function public.get_monthly_summary(text) is
  'FRESCO-1399: raw monthly numbers of the caller for p_month (YYYY-MM): per week of the month (by fecha_inicio) planned, cooked and discarded dishes and the stored estimated cost; favorites added in the month (total and up to three names); the weekly budget. Weeks the caller never planned are absent. SECURITY INVOKER, no identity parameter: it reads auth.uid() through RLS. Thresholds are the screen''s business, not this function''s.';

revoke execute on function public.get_monthly_summary(text) from public, anon;
grant execute on function public.get_monthly_summary(text) to authenticated;

-- The month to announce, if any: the previous Madrid month when the caller planned at least one menu in it,
-- has not opened its summary, and it is not before `p_desde`. Returns no row otherwise.
create function public.get_monthly_summary_notice(p_desde text default '2026-12')
returns table (mes text)
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  v_prev date;
  v_mes text;
begin
  if p_desde is null or p_desde !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then
    raise exception 'p_desde must be YYYY-MM' using errcode = '22023';
  end if;

  v_prev := (date_trunc('month', now() at time zone 'Europe/Madrid') - interval '1 month')::date;
  v_mes := to_char(v_prev, 'YYYY-MM');

  if v_mes < p_desde then
    return;
  end if;

  return query
  select v_mes
  where exists (
          select 1
          from public.meal_plans mp
          where mp.user_id = auth.uid()
            and mp.fecha_inicio >= v_prev
            and mp.fecha_inicio < (v_prev + interval '1 month')::date
        )
    -- Not opened yet (a missing profile row opens nothing).
    and v_mes > coalesce(
          (select p.resumen_mensual_abierto_mes from public.user_profiles p where p.id = auth.uid()),
          '0000-00');
end;
$$;

comment on function public.get_monthly_summary_notice(text) is
  'FRESCO-1399: the previous Madrid month (YYYY-MM) as a one-row result when the caller planned at least one menu in it, has not opened its summary and it is not before p_desde (default 2026-12, so no retroactive summary); no row otherwise. p_desde is a floor, not an identity: passing an older one only shows the caller their own notice. SECURITY INVOKER, reads auth.uid() through RLS.';

revoke execute on function public.get_monthly_summary_notice(text) from public, anon;
grant execute on function public.get_monthly_summary_notice(text) to authenticated;
