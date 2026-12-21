-- FRESCO-1210 (PR 1/2): the daily push that says what is for today. This migration holds the database
-- half; the Edge Function `send-daily-meal-push` does the sending and PR 2 adds the profile switch.
--
-- Owner decisions (2026-12-21, recorded on the card): fixed morning time, an own switch that is OFF by
-- default (so the Sunday reminder keeps its own permission), the dish names in the text, every plan, and
-- nothing is sent on a day without dishes.
--
-- What this adds:
--   1. `user_profiles.aviso_diario_push`: the switch. Written by the person under their own session, like
--      `aviso_rutas_descartado`: the most they can do is turn their own notice on or off. Off by default.
--   2. `daily_push_deliveries`: one row per person and calendar day (Europe/Madrid) that got the push. It is
--      what makes a second firing of the cron, or a hand re-run, send nothing twice. service_role only.
--   3. `get_daily_meal_push_targets`: who to push and which dishes to name, read by the Edge Function.
--   4. The cron job `send-daily-meal-push`, every day at 07:00 UTC (08:00 in Madrid in winter, 09:00 in
--      summer: pg_cron has no per-job time zone and the Sunday job accepts the same one-hour drift).
--
-- references/rpc-authorization.md §4, the six questions, for `get_daily_meal_push_targets`:
--   1. DEFINER needed? Yes: it reads push_subscriptions, user_profiles, meal_plans and recipes across every
--      user, and service_role has no SELECT on all of them (same reason as
--      `get_push_subscriptions_without_current_plan`, 20260823212347).
--   2. Identity parameter removable? There is none: the three parameters (ISO week, weekday, calendar day)
--      select a day, not a caller or a tenant.
--   3. Actor bind: not applicable, no identity parameter. The wall is the grant: EXECUTE is revoked from
--      public, anon and authenticated and given to service_role only, so nobody but the Edge Function can
--      ask. The DB test proves that grant against the real database.
--   4. Returned rows crossing a tenant boundary: every row is one person's own subscription and dishes, and
--      it is meant to leave the database only inside the Edge Function that sends that person's push. A
--      caller without EXECUTE gets nothing.
--   5. Failure path: an unknown week or day returns no rows, and a person whose switch is off, who has no
--      plan, or whose day has no dishes never appears.
--   6. Proof against the real database: tests/db/daily-push-targets.test.ts.

alter table public.user_profiles
  add column aviso_diario_push boolean not null default false;

comment on column public.user_profiles.aviso_diario_push is
  'FRESCO-1210: the person switched on the daily push that names today''s dishes. Off by default; the Sunday push does not depend on it. Written by the person under their own session: the most they can do is turn their own notice on or off.';

create table public.daily_push_deliveries (
  user_id uuid not null references auth.users (id) on delete cascade,
  dia     date not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, dia)
);

comment on table public.daily_push_deliveries is
  'FRESCO-1210: one row per person and calendar day (Europe/Madrid) that got the daily push, so a repeated run sends nothing twice. service_role only; the cron job deletes rows older than 3 days, and the rows go with the account.';

alter table public.daily_push_deliveries enable row level security;
-- No policies: no client role reads or writes this table.
revoke all on table public.daily_push_deliveries from public, anon, authenticated, service_role;
grant select, insert, delete on table public.daily_push_deliveries to service_role;

create function public.get_daily_meal_push_targets(p_semana_iso text, p_dia public.dia_semana, p_fecha date)
returns table (
  subscription_id uuid,
  user_id uuid,
  endpoint text,
  p256dh text,
  auth text,
  platos text[]
) as $$
  select
    ps.id,
    ps.user_id,
    ps.endpoint,
    ps.p256dh,
    ps.auth,
    array_agg(r.nombre order by
      case mpr.tipo_plato
        when 'desayuno' then 1
        when 'comida' then 2
        when 'cena' then 3
        else 4
      end
    ) as platos
  from public.push_subscriptions ps
  join public.user_profiles up on up.id = ps.user_id and up.aviso_diario_push
  join public.meal_plans mp on mp.user_id = ps.user_id and mp.semana_iso = p_semana_iso
  join public.meal_plan_recipes mpr on mpr.meal_plan_id = mp.id
    and mpr.dia = p_dia
    and mpr.estado not in ('descartada', 'excluida')
  join public.recipes r on r.id = mpr.recipe_id
  where not exists (
    select 1
    from public.daily_push_deliveries d
    where d.user_id = ps.user_id
      and d.dia = p_fecha
  )
  group by ps.id, ps.user_id, ps.endpoint, ps.p256dh, ps.auth;
$$ language sql stable security definer set search_path = public, pg_temp;

comment on function public.get_daily_meal_push_targets(text, public.dia_semana, date) is
  'FRESCO-1210: push subscriptions of people who switched the daily push on, with the names of the dishes planned for that weekday of that ISO week, skipping people who already got it on p_fecha and slots the person discarded or removed. service_role only: called exclusively by the send-daily-meal-push Edge Function, which computes the three parameters itself from the Europe/Madrid date.';

revoke execute on function public.get_daily_meal_push_targets(text, public.dia_semana, date) from public, anon, authenticated;
grant execute on function public.get_daily_meal_push_targets(text, public.dia_semana, date) to service_role;

-- The job only calls the Edge Function; who gets what is decided above and in the function. Same wiring and
-- the same Vault secret as `send-weekly-reengagement-push` (20260823234500). pg_net is fire-and-forget, so
-- cron.job_run_details never shows the HTTP result (ADR-0011): the function writes its own heartbeat and
-- /api/health/jobs watches it. cron.schedule upserts by job name, so re-running this replaces the job.
create extension if not exists pg_net;

select cron.schedule(
  'send-daily-meal-push',
  '0 7 * * *', -- every day at 07:00 UTC
  $$
  delete from public.daily_push_deliveries where dia < current_date - 3;
  select net.http_post(
    url := 'https://jdqemhewjrjuopssdurn.supabase.co/functions/v1/send-daily-meal-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'edge_function_secret_key'
        limit 1
      )
    ),
    body := '{}'::jsonb
  ) as request_id;
  $$
);
