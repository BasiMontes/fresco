-- FRESCO-1394: Fresco emails the people who have gone 5 notice days without opening it, once per absence,
-- when they have notice emails switched on and no other notice email counts against the weekly cap.
--
-- This migration is the database half (PR 1 of 4). Nothing calls it yet: PR 2 extracts the shared sender,
-- PR 3 adds the notice, its template and the route, PR 4 schedules the daily job.
--
-- It reuses what FRESCO-1393 built: `user_profiles.ultima_visita_at` (the start of the notice day of the
-- last visit), `notice_deliveries` (one row per notice sent) and `claim_notice_email` (the weekly cap under a
-- lock). It adds the notice name `inactive_5d` and the function that says who gets the email.
--
-- Who gets it (owner decisions of 2026-12-08, recorded on FRESCO-1394):
--   - Absence is counted in notice days (18:00 UTC to 18:00 UTC), as the weekly cap is: the days between the
--     start of today's notice day and the notice day of the last visit. The email is due from the 5th and
--     still goes out up to the 11th, so a person the weekly cap held back on day 5 gets it on the first free
--     day instead of losing it. After the 11th it never goes out for that absence.
--   - A person with no recorded visit (null) is left out: we do not know when they last came.
--   - One email per absence comes from the window and the weekly cap together, with no extra check: an email
--     sent on any day from the 5th to the 11th keeps the cap closed for 7 notice days, which covers the rest
--     of the window, so nobody is emailed twice for one absence. If they come back and leave again, the new
--     absence starts with a later last visit and can email them again once the cap of the earlier email is
--     over. Shortening the cap below the 7 days of the window, or widening the window, would break this: the
--     database test "an email sent on any day of the window closes the rest of it" pins it.
--   - The same conditions as the Monday email: an account with a confirmed address (no guest), notice emails
--     switched on (FRESCO-1392), and no notice email in the last 7 notice days (checked again, under a lock,
--     by claim_notice_email).
--
-- The `semana_iso` it returns is the UTC ISO week of today. It is only the label that keeps a repeated pass from
-- sending the same notice twice in one week (the unique key of `notice_deliveries`); it is not the week the app
-- shows. One consequence, accepted: an email sent early on a Monday (UTC) belongs to the notice day that began
-- the Sunday before, so the cap frees on Sunday 18:00 UTC, still the same ISO week, and a claim that evening is
-- refused until the next notice day. That is a delay of at most one day, inside the window, and it cannot happen
-- while the daily job runs at 19:00 UTC (PR 4), because every send then falls on the same hour.
--
-- Authorization (rpc-authorization.md section 4): SECURITY DEFINER because it reads auth.users (address,
-- guest flag), which service_role cannot read over SQL. No identity parameter: it is cross-user by design,
-- like get_monday_plan_email_recipients, and EXECUTE is granted to service_role only. Every returned row is
-- scoped by the conditions below; none is selected by caller input.

alter table public.notice_deliveries
  drop constraint notice_deliveries_notice_check;

alter table public.notice_deliveries
  add constraint notice_deliveries_notice_check check (notice in ('weekly_plan', 'inactive_5d'));

comment on table public.notice_deliveries is
  'FRESCO-1393 and FRESCO-1394: the notices Fresco sent, one row per person, notice, channel and ISO week. A push row is the "got the Sunday push" condition; email rows enforce at most one notice email in 7 notice days and, for `inactive_5d`, one email per absence. service_role only; rows older than 8 weeks are deleted by the schedule and all of them with the account.';

create function public.get_inactive_user_email_recipients()
returns table (user_id uuid, email text, token uuid, semana_iso text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.id, u.email::text, t.token, to_char(now() at time zone 'UTC', 'IYYY-"W"IW')
  from public.user_profiles p
  join auth.users u on u.id = p.id
  join public.notice_email_tokens t on t.user_id = p.id
  where not coalesce(u.is_anonymous, false)
    and u.email is not null
    -- A confirmed address only, as in the Monday email (it protects only while email confirmations are on).
    and u.email_confirmed_at is not null
    -- 5 to 11 notice days since the last visit. Hours, not days, so the bounds do not depend on the session
    -- time zone. No recorded visit never matches: the comparison is null.
    and public.notice_day_start(now()) - p.ultima_visita_at between interval '120 hours' and interval '264 hours'
    -- Notice emails switched on: the latest consent row of the two kinds (FRESCO-1392); no row means off.
    and (
      select c.kind
      from public.user_consents c
      where c.user_id = p.id
        and c.kind in ('notice_emails', 'notice_emails_withdrawn')
      order by c.accepted_at desc
      limit 1
    ) = 'notice_emails'
    -- At most one notice email in 7 notice days, counted as in claim_notice_email (which checks it again
    -- under a lock).
    and not exists (
      select 1
      from public.notice_deliveries e
      where e.user_id = p.id
        and e.channel = 'email'
        and e.sent_at >= public.notice_day_start(now()) - interval '6 days'
    );
$$;

comment on function public.get_inactive_user_email_recipients() is
  'FRESCO-1394: the people who get the "you have not been in for days" email: 5 to 11 notice days since their last visit, notice emails on, a confirmed address and no notice email in 7 notice days (which makes it one email per absence, because the cap is as long as the window). Returns their email address, unsubscribe token and the ISO week of today. SECURITY DEFINER (reads auth.users), no identity parameter, EXECUTE: service_role only.';

revoke execute on function public.get_inactive_user_email_recipients() from public, anon, authenticated;
grant execute on function public.get_inactive_user_email_recipients() to service_role;
