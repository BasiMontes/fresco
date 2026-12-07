-- FRESCO-1393: on Monday, 24 hours after the Sunday push, Fresco emails the people who got that push, have
-- not opened Fresco since, still have no menu for the week and have notice emails switched on. At most one
-- notice email per person in 7 notice days, counting every notice email of FRESCO-1389: an email sent on
-- one Monday does not stop the next Monday's.
--
-- This migration is the database half (PR 1 of 3). Nothing calls it yet: PR 2 adds the visit recording,
-- the push record and the email route, PR 3 schedules the Monday job.
--
-- 1. `user_profiles.ultima_visita_at`: the start of the "notice day" of the person's last visit. A notice
--    day starts at 18:00 UTC, the time the Sunday push goes out, so one stored day separates a Sunday
--    morning visit (before the push) from a Sunday evening one (after it). It holds a day, not the time of
--    the visit (a check constraint refuses any other value), and `record_visit()` writes it at most once a
--    day. Null means no visit recorded yet.
-- 2. `notice_deliveries`: one row per notice sent, per person, notice, channel and ISO week. The Sunday push
--    writes a `push` row (the "got the push" condition, which nothing recorded before), and every notice
--    email writes an `email` row (the cap). Readable and writable by service_role only; the rows go
--    with the account and the sender deletes those older than 8 weeks.
-- 3. `claim_notice_email()`: checks the cap and writes the `email` row in one transaction, under a
--    per-person lock, so a repeated job cannot send two emails. The sender deletes the row when the send
--    fails.
-- 4. `get_monday_plan_email_recipients()`: who gets the Monday email.
--
-- Authorization (rpc-authorization.md section 4):
--   - record_visit(): SECURITY INVOKER and no identity parameter, like has_unseen_new_recipes (FRESCO-1395).
--     It updates the caller's own row through RLS (`profiles_update_own`), so the most a caller can do is
--     move their own visit, which only changes whether they get an email themselves.
--   - claim_notice_email(): SECURITY INVOKER, EXECUTE for service_role only. Its user id comes from the
--     recipients list the sender just read, never from a client.
--   - get_monday_plan_email_recipients(): SECURITY DEFINER because it reads auth.users (email address,
--     guest flag), which service_role cannot read over SQL. No identity parameter: it is cross-user by
--     design, like get_push_subscriptions_without_current_plan, and EXECUTE is granted to service_role only.
--     Every returned row is scoped by the conditions below; none is selected by caller input.

alter table public.user_profiles
  add column ultima_visita_at timestamptz;

comment on column public.user_profiles.ultima_visita_at is
  'FRESCO-1393: start of the notice day (18:00 UTC to 18:00 UTC) of the last visit to the app, written at most once a day by record_visit(). Null: no visit recorded yet.';

-- The notice day that contains p_at: it starts at 18:00 UTC, the time of the Sunday push. The arithmetic
-- runs on a UTC timestamp without time zone, so every step is immutable and the check constraint below
-- may call it.
create function public.notice_day_start(p_at timestamptz)
returns timestamptz
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
  select (date_trunc('day', (p_at at time zone 'UTC') - interval '18 hours') + interval '18 hours') at time zone 'UTC';
$$;

comment on function public.notice_day_start(timestamptz) is
  'FRESCO-1393: start of the notice day that contains the given time. A notice day runs from 18:00 UTC to 18:00 UTC, so the Sunday push opens one.';

-- authenticated runs it inside record_visit() and the check constraint; service_role inside the email cap.
revoke execute on function public.notice_day_start(timestamptz) from public, anon;
grant execute on function public.notice_day_start(timestamptz) to authenticated, service_role;

-- The owner can still write the column directly (table UPDATE through profiles_update_own), so the "a day,
-- never the time" promise is held here rather than only in record_visit().
alter table public.user_profiles
  add constraint user_profiles_ultima_visita_is_notice_day
  check (ultima_visita_at = public.notice_day_start(ultima_visita_at));

create function public.record_visit()
returns void
language sql
volatile
security invoker
set search_path = public, pg_temp
as $$
  update public.user_profiles
  set ultima_visita_at = public.notice_day_start(now())
  where id = auth.uid()
    and (ultima_visita_at is null or ultima_visita_at < public.notice_day_start(now()));
$$;

comment on function public.record_visit() is
  'FRESCO-1393: records that the caller opened Fresco today (the start of the notice day, never the time). Writes at most once a day. SECURITY INVOKER, no identity parameter: it reads auth.uid().';

revoke execute on function public.record_visit() from public, anon;
grant execute on function public.record_visit() to authenticated;

create table public.notice_deliveries (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  notice     text not null check (notice in ('weekly_plan')),
  channel    text not null check (channel in ('push', 'email')),
  semana_iso text not null check (semana_iso ~ '^[0-9]{4}-W[0-9]{2}$'),
  sent_at    timestamptz not null default now(),
  unique (user_id, notice, channel, semana_iso)
);

comment on table public.notice_deliveries is
  'FRESCO-1393: the notices Fresco sent, one row per person, notice, channel and ISO week. A push row is the "got the Sunday push" condition; email rows enforce at most one notice email in 7 notice days. service_role only; rows older than 8 weeks are deleted by the sender and all of them with the account.';

create index notice_deliveries_email_by_time
  on public.notice_deliveries (user_id, sent_at desc)
  where channel = 'email';

create index notice_deliveries_by_sent_at
  on public.notice_deliveries (sent_at);

alter table public.notice_deliveries enable row level security;
-- No policies: no client role reads or writes this table.
revoke all on table public.notice_deliveries from public, anon, authenticated, service_role;
grant select, insert, delete on table public.notice_deliveries to service_role;

create function public.claim_notice_email(p_user_id uuid, p_notice text, p_semana_iso text)
returns bigint
language plpgsql
volatile
security invoker
set search_path = public, pg_temp
as $$
declare
  v_id bigint;
begin
  -- One claim per person at a time, so two runs cannot both pass the cap check.
  perform pg_advisory_xact_lock(hashtextextended('notice_email:' || p_user_id::text, 0));

  -- The cap counts notice days, not elapsed time: an email sent today or in the 6 notice days before
  -- stops this one, so last Monday's email never stops this Monday's, whatever second each job ran.
  if exists (
    select 1
    from public.notice_deliveries d
    where d.user_id = p_user_id
      and d.channel = 'email'
      and d.sent_at >= public.notice_day_start(now()) - interval '6 days'
  ) then
    return null;
  end if;

  insert into public.notice_deliveries (user_id, notice, channel, semana_iso)
  values (p_user_id, p_notice, 'email', p_semana_iso)
  on conflict (user_id, notice, channel, semana_iso) do nothing
  returning id into v_id;

  return v_id;
end;
$$;

comment on function public.claim_notice_email(uuid, text, text) is
  'FRESCO-1393: reserves a notice email for the person if they got none today or in the 6 notice days before; returns the notice_deliveries id, or null when the cap or an earlier claim for the same notice and week stops it. The sender deletes the row when the send fails. EXECUTE: service_role only.';

revoke execute on function public.claim_notice_email(uuid, text, text) from public, anon, authenticated;
grant execute on function public.claim_notice_email(uuid, text, text) to service_role;

create function public.get_monday_plan_email_recipients()
returns table (user_id uuid, email text, token uuid, semana_iso text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select push.user_id, u.email::text, t.token, push.semana_iso
  from public.notice_deliveries push
  join auth.users u on u.id = push.user_id
  join public.user_profiles p on p.id = push.user_id
  join public.notice_email_tokens t on t.user_id = push.user_id
  where push.notice = 'weekly_plan'
    and push.channel = 'push'
    -- This week's push only, and at least 23 hours old: the job runs 24 hours after it, and a run at the
    -- wrong time (a manual trigger, a schedule typo) must not email people right after the push.
    and push.sent_at > now() - interval '48 hours'
    and push.sent_at <= now() - interval '23 hours'
    and not coalesce(u.is_anonymous, false)
    and u.email is not null
    -- A confirmed address only, so an unconfirmed sign-up with someone else's address gets no email. It
    -- protects only while email confirmations are on in the hosted auth settings.
    and u.email_confirmed_at is not null
    -- Not opened since the push: the last visit belongs to an earlier notice day than the push.
    and (p.ultima_visita_at is null or p.ultima_visita_at < public.notice_day_start(push.sent_at))
    -- Still no menu for the week the push was about.
    and not exists (
      select 1
      from public.meal_plans mp
      where mp.user_id = push.user_id
        and mp.semana_iso = push.semana_iso
    )
    -- Notice emails switched on: the latest consent row of the two kinds (FRESCO-1392); no row means off.
    and (
      select c.kind
      from public.user_consents c
      where c.user_id = push.user_id
        and c.kind in ('notice_emails', 'notice_emails_withdrawn')
      order by c.accepted_at desc
      limit 1
    ) = 'notice_emails'
    -- At most one notice email in 7 notice days, counted as in claim_notice_email (which checks it again
    -- under a lock).
    and not exists (
      select 1
      from public.notice_deliveries e
      where e.user_id = push.user_id
        and e.channel = 'email'
        and e.sent_at >= public.notice_day_start(now()) - interval '6 days'
    );
$$;

comment on function public.get_monday_plan_email_recipients() is
  'FRESCO-1393: the people who get the Monday email: got this week''s Sunday push, have not opened Fresco since, still have no menu for that week, have notice emails on and got no notice email in 7 notice days. Returns their email address and unsubscribe token. SECURITY DEFINER (reads auth.users), no identity parameter, EXECUTE: service_role only.';

revoke execute on function public.get_monday_plan_email_recipients() from public, anon, authenticated;
grant execute on function public.get_monday_plan_email_recipients() to service_role;
