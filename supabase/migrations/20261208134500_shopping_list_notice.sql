-- FRESCO-1397: the day after a person's menu is created, if nothing on that week's shopping list is ticked,
-- Fresco shows a "Hacer la compra" notice in the Centro de Avisos (and lights the bell dot of /menu) and,
-- for people with notice emails on, sends one email inside the weekly cap of FRESCO-1393.
--
-- This migration is the database half (PR 1 of 4). Nothing calls it yet: PR 2 adds the notice card and the
-- bell dot, PR 3 the email and its route, PR 4 the daily schedule.
--
-- Owner decisions of 2026-12-08, recorded on FRESCO-1397:
--   - The notice stays until the menu's week is over (Madrid date), unless the person ticks an item or
--     closes it.
--   - One notice per menu week. Closing it is remembered by week (not by plan id), so remaking the menu of
--     the same week does not bring it back; the email is one per week through the unique key of
--     `notice_deliveries`.
--
-- "The day after": a menu counts from 23 hours after it was created, the same margin the Monday email uses
-- after the Sunday push. The email only goes out for menus 23 to 48 hours old; the notice in the centre has
-- no upper bound, it lasts as long as the week.
--
-- "Nothing ticked": a list that does not exist yet counts as nothing ticked (the list is built when the
-- person opens it). A list with a ticked item does not. "Compra realizada" deletes the ticked items, which
-- would make a half-bought list look untouched again, so the first tick is remembered in
-- `shopping_lists.primer_tachado_at`, set by a trigger on every write path of `items`, and never cleared.
-- A list that was ticked before this migration has no mark, so the check reads the items too, and the trigger
-- also looks at the items being replaced: pressing "Compra realizada" on such a list still leaves the mark.
-- A list already ticked and cleared before this migration cannot be recovered (nothing says it was ticked).
--
-- Accepted trade-offs (clean-context review, 2026-12-08):
--   - The email window is 25 hours wide (23 to 48 hours old). A day on which the weekly cap holds or the job
--     fails loses that menu's email for good; the notice in the centre is not lost. Unlike `inactive_5d` there
--     is no catch-up: the story says "the day after".
--   - Deleting a menu and making it again creates a new plan and a new list, so ticks of the old list do not
--     carry over and the notice can show again 23 hours after the remake (closing and the email stay tied to
--     the week, so they do not repeat).
--   - With two menus that qualify the later week is shown; closing it shows the earlier one next.
--
-- Authorization (rpc-authorization.md section 4):
--   - get_shopping_notice() is SECURITY INVOKER with no identity parameter. It reads auth.uid() and the
--     caller's own rows through RLS (and says so again in the WHERE), so a caller cannot ask about somebody
--     else.
--   - get_shopping_reminder_email_recipients() is SECURITY DEFINER because it reads auth.users (address,
--     guest flag), which service_role cannot read over SQL. No identity parameter: it is cross-user by
--     design, like get_inactive_user_email_recipients, and EXECUTE is granted to service_role only. Every
--     returned row is scoped by the conditions below; none is selected by caller input.

alter table public.notice_deliveries
  drop constraint notice_deliveries_notice_check;

alter table public.notice_deliveries
  add constraint notice_deliveries_notice_check check (notice in ('weekly_plan', 'inactive_5d', 'shopping_list'));

comment on table public.notice_deliveries is
  'FRESCO-1393, FRESCO-1394 and FRESCO-1397: the notices Fresco sent, one row per person, notice, channel and ISO week. A push row is the "got the Sunday push" condition; email rows enforce at most one notice email in 7 notice days, one `inactive_5d` per absence and one `shopping_list` per menu week. service_role only; rows older than 8 weeks are deleted by the schedules and all of them with the account.';

-- The week whose "Hacer la compra" notice the person closed. One value: closing a newer week replaces it.
alter table public.user_profiles
  add column aviso_compra_descartado_semana text
    constraint user_profiles_aviso_compra_semana_format check (aviso_compra_descartado_semana ~ '^[0-9]{4}-W(0[1-9]|[1-4][0-9]|5[0-3])$');

comment on column public.user_profiles.aviso_compra_descartado_semana is
  'FRESCO-1397: the ISO week whose "Hacer la compra" notice the person closed; null = none closed. Written by the person under their own session, like aviso_rutas_descartado: the most they can do is hide their own notice.';

-- The first moment an item of the list was ticked. Never cleared: "Compra realizada" removes the ticked items
-- but the person did start shopping.
alter table public.shopping_lists
  add column primer_tachado_at timestamptz;

comment on column public.shopping_lists.primer_tachado_at is
  'FRESCO-1397: when an item of this list was first ticked as bought; null = nothing ticked yet. Set by mark_shopping_list_first_ticked() and never cleared, so removing the bought items does not bring the "Hacer la compra" notice back.';

create function public.mark_shopping_list_first_ticked()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.primer_tachado_at is null
     and (
       jsonb_path_exists(new.items, '$[*].items[*] ? (@.comprado == true)')
       -- The items being replaced: "Compra realizada" writes a list with no ticks over one that had them.
       or (tg_op = 'UPDATE' and jsonb_path_exists(old.items, '$[*].items[*] ? (@.comprado == true)'))
     ) then
    new.primer_tachado_at := now();
  end if;
  return new;
end;
$$;

revoke execute on function public.mark_shopping_list_first_ticked() from public, anon, authenticated;

create trigger shopping_lists_mark_first_ticked
  before insert or update of items on public.shopping_lists
  for each row execute function public.mark_shopping_list_first_ticked();

create index meal_plans_by_created_at on public.meal_plans (created_at);

create function public.get_shopping_notice()
returns table (meal_plan_id uuid, semana_iso text)
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  select mp.id, mp.semana_iso
  from public.meal_plans mp
  where mp.user_id = auth.uid()
    -- The day after the menu was created.
    and mp.created_at <= now() - interval '23 hours'
    -- The week is not over yet, by the Madrid calendar (fecha_inicio is its Monday).
    and (now() at time zone 'Europe/Madrid')::date < mp.fecha_inicio + 7
    -- Nothing ticked: no list yet, or a list with no tick ever.
    and not exists (
      select 1
      from public.shopping_lists sl
      where sl.meal_plan_id = mp.id
        and sl.user_id = auth.uid()
        and (
          sl.primer_tachado_at is not null
          or jsonb_path_exists(sl.items, '$[*].items[*] ? (@.comprado == true)')
        )
    )
    -- Not closed by the person (a missing profile row closes nothing).
    and mp.semana_iso is distinct from (
      select p.aviso_compra_descartado_semana from public.user_profiles p where p.id = auth.uid()
    )
  order by mp.fecha_inicio desc
  limit 1;
$$;

comment on function public.get_shopping_notice() is
  'FRESCO-1397: the menu (id and ISO week) whose "Hacer la compra" notice the caller should see: created at least 23 hours ago, week not over (Madrid date), nothing ticked on its list, not closed. The most recent week when several qualify; no row when none does. SECURITY INVOKER, no identity parameter: it reads auth.uid().';

revoke execute on function public.get_shopping_notice() from public, anon;
grant execute on function public.get_shopping_notice() to authenticated;

create function public.get_shopping_reminder_email_recipients()
returns table (user_id uuid, email text, token uuid, semana_iso text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select distinct on (mp.user_id) mp.user_id, u.email::text, t.token, mp.semana_iso
  from public.meal_plans mp
  join public.user_profiles p on p.id = mp.user_id
  join auth.users u on u.id = mp.user_id
  join public.notice_email_tokens t on t.user_id = mp.user_id
  where mp.created_at > now() - interval '48 hours'
    and mp.created_at <= now() - interval '23 hours'
    and (now() at time zone 'Europe/Madrid')::date < mp.fecha_inicio + 7
    and not coalesce(u.is_anonymous, false)
    and u.email is not null
    -- A confirmed address only, as in the other notice emails.
    and u.email_confirmed_at is not null
    -- Notice emails switched on: the latest consent row of the two kinds (FRESCO-1392); no row means off.
    and (
      select c.kind
      from public.user_consents c
      where c.user_id = mp.user_id
        and c.kind in ('notice_emails', 'notice_emails_withdrawn')
      order by c.accepted_at desc
      limit 1
    ) = 'notice_emails'
    -- Nothing ticked and not closed, as in get_shopping_notice.
    and not exists (
      select 1
      from public.shopping_lists sl
      where sl.meal_plan_id = mp.id
        and (
          sl.primer_tachado_at is not null
          or jsonb_path_exists(sl.items, '$[*].items[*] ? (@.comprado == true)')
        )
    )
    and p.aviso_compra_descartado_semana is distinct from mp.semana_iso
    -- One email per menu week, even when the menu is remade (the unique key of notice_deliveries says the
    -- same at claim time).
    and not exists (
      select 1
      from public.notice_deliveries e
      where e.user_id = mp.user_id
        and e.notice = 'shopping_list'
        and e.channel = 'email'
        and e.semana_iso = mp.semana_iso
    )
    -- At most one notice email in 7 notice days, counted as in claim_notice_email (which checks it again
    -- under a lock).
    and not exists (
      select 1
      from public.notice_deliveries e
      where e.user_id = mp.user_id
        and e.channel = 'email'
        and e.sent_at >= public.notice_day_start(now()) - interval '6 days'
    )
  order by mp.user_id, mp.fecha_inicio desc;
$$;

comment on function public.get_shopping_reminder_email_recipients() is
  'FRESCO-1397: the people who get the "Hora de hacer la compra" email: a menu 23 to 48 hours old whose week is not over, nothing ticked on its list, not closed, notice emails on, a confirmed address, no email for that week yet and none in 7 notice days. Returns their email address, unsubscribe token and the ISO week of the menu. SECURITY DEFINER (reads auth.users), no identity parameter, EXECUTE: service_role only.';

revoke execute on function public.get_shopping_reminder_email_recipients() from public, anon, authenticated;
grant execute on function public.get_shopping_reminder_email_recipients() to service_role;
