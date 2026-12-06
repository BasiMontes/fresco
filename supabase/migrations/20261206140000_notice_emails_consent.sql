-- FRESCO-1392: consent for notice emails, recorded in the consent registry, and a way out without logging in.
--
-- Fresco will send notice emails (FRESCO-1389) only to people who switched them on in their profile. The
-- LSSI-CE (art. 21) asks for prior consent and an unsubscribe link in every email; the GDPR (art. 7) asks
-- that consent can be proved and withdrawn as easily as it was given.
--
-- What this adds:
--   1. Two kinds in `user_consents`, the single append-only consent registry of ADR-0040:
--      `notice_emails` (switched on, with the version of the text the person accepted) and
--      `notice_emails_withdrawn` (switched off). Each change is a new row; the current state is the
--      latest row of those two kinds, and no row means off. Nothing is updated or deleted.
--   2. The once-per-version unique index now names the four legal kinds it covers, so a person can switch
--      notice emails on, off and on again under the same text version. `record_consents` changes two lines
--      of its FRESCO-1021 body: the ON CONFLICT target, to match that index, and its 100-row cap, which now
--      counts only the five legal kinds, so notice rows never block a legal consent (a checkout waiver).
--   3. `notice_email_tokens`: one random unsubscribe token per account, created the first time the person
--      switches notice emails on. No client role can read or write it; the email sender reads it with the
--      service role to build the link.
--   4. `set_notice_emails`, the only writer of the two kinds, and `unsubscribe_notice_emails`, which switches
--      them off from a token. EXECUTE: service_role only, like `record_consents`.
--
-- references/rpc-authorization.md §4, the six questions:
--   1. DEFINER needed? Yes: service_role has no write grant on `user_consents` (FRESCO-794 gave it SELECT
--      only) nor on `notice_email_tokens`, so the writer runs with the owner's rights (ADR-0040).
--   2. Identity parameter removable? `set_notice_emails`: no, the caller is service_role, which has no
--      auth.uid(); the route takes the user id from the verified session. `unsubscribe_notice_emails`: yes,
--      and it is removed: the token is the capability, there is no user id parameter.
--   3. Actor bind: `set_notice_emails` step 0 (`auth.uid() is not null and auth.uid() <> p_user_id` raises
--      P0002). `unsubscribe_notice_emails` has no identity to bind. As with `record_consents`, no client
--      role can EXECUTE either function, so the tests prove that grant; the bind is the second wall, for the
--      day someone grants EXECUTE wider by mistake.
--   4. Returned rows crossing a tenant boundary: none. `set_notice_emails` returns the new state of
--      p_user_id; `unsubscribe_notice_emails` returns whether the token matched an account, nothing else.
--      Every read is `where user_id = p_user_id` or `where token = p_token`.
--   5. Failure path: a wrong token returns false, exactly like a token of a deleted account; no error names
--      another user's data.
--   6. Proof against the real database: tests/db/notice-emails.test.ts (spoof, EXECUTE closed for anon and
--      authenticated, append-only, one row per change, concurrent calls, the daily cap, a guest cannot
--      switch on, a valid, a wrong and a null token), plus tests/db/user-consents.test.ts for
--      `record_consents`.
--
-- Concurrency: `set_notice_emails` takes a transaction-level advisory lock per user before it reads the
-- current state, and stamps each row with `clock_timestamp()`, so two tabs flipping the switch at once are
-- applied one after the other and "latest row" is the order they were applied in.
--
-- Caps: switching on is refused after 20 notice rows in the last 24 hours, a rolling window no person
-- reaches by hand, and after 1,000 notice rows in all, so a script cannot grow the registry without end.
-- Switching off is never refused (GDPR art. 7.3). Both caps raise P0001, the repo's code for a cap; the
-- HINT tells them apart (`notice_emails_daily_limit`, `notice_emails_lifetime_limit`), so the route can say
-- "try tomorrow" only when tomorrow works. The tests cover the daily cap; neither the edge of the
-- window nor the 1,000 ceiling can be reached from a test, because no test role may backdate
-- `accepted_at` and the daily cap stops a test long before 1,000 rows.

alter table public.user_consents
  drop constraint user_consents_kind_check;

alter table public.user_consents
  add constraint user_consents_kind_check
  check (kind in ('age_14', 'terms', 'privacy', 'health_data', 'withdrawal_waiver', 'notice_emails', 'notice_emails_withdrawn'));

drop index public.user_consents_once_per_version;

create unique index user_consents_once_per_version
  on public.user_consents (user_id, kind, version)
  where kind in ('age_14', 'terms', 'privacy', 'health_data');

create index user_consents_notice_emails_by_time
  on public.user_consents (user_id, accepted_at desc)
  where kind in ('notice_emails', 'notice_emails_withdrawn');

-- Same signature and body as 20261023121936 (FRESCO-1021) except two lines: the ON CONFLICT predicate,
-- because Postgres infers a partial unique index only when the ON CONFLICT predicate implies the index
-- predicate, and the 100-row cap, which counts the legal kinds only.
create or replace function public.record_consents(
  p_user_id uuid,
  p_kinds text[],
  p_version text,
  p_waiver_window interval default interval '30 minutes'
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_kind text;
  v_new int;
  v_waiver_wanted boolean;
  v_waiver_recent boolean := false;
begin
  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'record_consents: caller does not own user_id %', p_user_id
      using errcode = 'P0002';
  end if;

  if p_version is null or length(p_version) not between 1 and 60 then
    raise exception 'record_consents: the version must be 1 to 60 characters'
      using errcode = '22023';
  end if;

  if p_kinds is null or cardinality(p_kinds) not between 1 and 5 then
    raise exception 'record_consents: between 1 and 5 kinds are required'
      using errcode = '22023';
  end if;

  if p_waiver_window is null or p_waiver_window < interval '0' or p_waiver_window > interval '1 day' then
    raise exception 'record_consents: the waiver window must be between 0 and 1 day'
      using errcode = '22023';
  end if;

  foreach v_kind in array p_kinds loop
    if v_kind is null or v_kind not in ('age_14', 'terms', 'privacy', 'health_data', 'withdrawal_waiver') then
      raise exception 'record_consents: unknown kind %', v_kind
        using errcode = '22023';
    end if;
  end loop;

  v_waiver_wanted := 'withdrawal_waiver' = any(p_kinds);

  if v_waiver_wanted then
    select exists (
      select 1
      from public.user_consents c
      where c.user_id = p_user_id
        and c.kind = 'withdrawal_waiver'
        and c.version = p_version
        and c.accepted_at > now() - p_waiver_window
    ) into v_waiver_recent;
  end if;

  -- Rows this call would add: the once-per-version kinds not recorded yet, plus the waiver when
  -- there is none inside the window.
  select count(*) into v_new
  from (select distinct unnest(p_kinds) as kind) as wanted
  where wanted.kind <> 'withdrawal_waiver'
    and not exists (
      select 1
      from public.user_consents c
      where c.user_id = p_user_id and c.kind = wanted.kind and c.version = p_version
    );

  if v_waiver_wanted and not v_waiver_recent then
    v_new := v_new + 1;
  end if;

  if (
    select count(*) from public.user_consents
    where user_id = p_user_id
      and kind in ('age_14', 'terms', 'privacy', 'health_data', 'withdrawal_waiver')
  ) + v_new > 100 then
    raise exception 'record_consents: user % reached the limit of 100 consent rows', p_user_id
      using errcode = 'P0001';
  end if;

  insert into public.user_consents (user_id, kind, version)
  select p_user_id, wanted.kind, p_version
  from (select distinct unnest(p_kinds) as kind) as wanted
  where wanted.kind <> 'withdrawal_waiver'
  on conflict (user_id, kind, version) where kind in ('age_14', 'terms', 'privacy', 'health_data') do nothing;

  if v_waiver_wanted and not v_waiver_recent then
    insert into public.user_consents (user_id, kind, version)
    values (p_user_id, 'withdrawal_waiver', p_version);
  end if;
end;
$$;

create table public.notice_email_tokens (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  token      uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);

comment on table public.notice_email_tokens is
  'FRESCO-1392: the unsubscribe token of each account that ever switched notice emails on. The token is the capability of the unsubscribe link, so no client role may read it. Written only by set_notice_emails; read by the email sender with the service role.';

alter table public.notice_email_tokens enable row level security;
-- No policies: no client role reads or writes this table. service_role may only read it (the email
-- sender); the rows are written by set_notice_emails alone.
revoke all on table public.notice_email_tokens from public, anon, authenticated, service_role;
grant select on table public.notice_email_tokens to service_role;

create function public.set_notice_emails(
  p_user_id uuid,
  p_enabled boolean,
  p_version text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_current boolean;
  v_rows int;
begin
  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'set_notice_emails: caller does not own user_id %', p_user_id
      using errcode = 'P0002';
  end if;

  if p_enabled is null then
    raise exception 'set_notice_emails: p_enabled is required'
      using errcode = '22023';
  end if;

  if p_version is null or length(p_version) not between 1 and 60 then
    raise exception 'set_notice_emails: the version must be 1 to 60 characters'
      using errcode = '22023';
  end if;

  -- One change per user at a time: two tabs flipping the switch together are applied one after the other,
  -- and the read below sees the row the other call committed.
  perform pg_advisory_xact_lock(hashtextextended('set_notice_emails:' || p_user_id::text, 0));

  -- A guest has no email address, so there is nothing to switch on.
  if p_enabled and exists (select 1 from auth.users u where u.id = p_user_id and u.is_anonymous) then
    raise exception 'set_notice_emails: a guest account has no email address'
      using errcode = '22023';
  end if;

  select c.kind = 'notice_emails' into v_current
  from public.user_consents c
  where c.user_id = p_user_id
    and c.kind in ('notice_emails', 'notice_emails_withdrawn')
  order by c.accepted_at desc
  limit 1;

  -- No row means off. A request for the state it already has adds nothing.
  if coalesce(v_current, false) = p_enabled then
    return p_enabled;
  end if;

  if p_enabled then
    select count(*) into v_rows
    from public.user_consents c
    where c.user_id = p_user_id
      and c.kind in ('notice_emails', 'notice_emails_withdrawn')
      and c.accepted_at > clock_timestamp() - interval '24 hours';

    if v_rows >= 20 then
      raise exception 'set_notice_emails: user % changed notice emails 20 times in the last 24 hours', p_user_id
        using errcode = 'P0001', hint = 'notice_emails_daily_limit';
    end if;

    select count(*) into v_rows
    from public.user_consents c
    where c.user_id = p_user_id
      and c.kind in ('notice_emails', 'notice_emails_withdrawn');

    if v_rows >= 1000 then
      raise exception 'set_notice_emails: user % reached the limit of 1000 notice email changes', p_user_id
        using errcode = 'P0001', hint = 'notice_emails_lifetime_limit';
    end if;
  end if;

  -- clock_timestamp(), not now(): with the lock above, the row order is the order the calls were applied.
  insert into public.user_consents (user_id, kind, version, accepted_at)
  values (p_user_id, case when p_enabled then 'notice_emails' else 'notice_emails_withdrawn' end, p_version, clock_timestamp());

  if p_enabled then
    insert into public.notice_email_tokens (user_id)
    values (p_user_id)
    on conflict (user_id) do nothing;
  end if;

  return p_enabled;
end;
$$;

comment on function public.set_notice_emails(uuid, boolean, text) is
  'FRESCO-1392: the only writer of the notice_emails / notice_emails_withdrawn consent rows. EXECUTE: service_role only. The user id comes from the verified session and the version from NOTICE_EMAILS_TEXT_VERSION, both set by PUT /api/profile/notice-emails. Adds a row only when the state changes; returns the new state.';

revoke execute on function public.set_notice_emails(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.set_notice_emails(uuid, boolean, text) to service_role;

create function public.unsubscribe_notice_emails(
  p_token uuid,
  p_version text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
begin
  if p_token is null then
    return false;
  end if;

  select t.user_id into v_user_id
  from public.notice_email_tokens t
  where t.token = p_token;

  if v_user_id is null then
    return false;
  end if;

  perform public.set_notice_emails(v_user_id, false, p_version);
  return true;
end;
$$;

comment on function public.unsubscribe_notice_emails(uuid, text) is
  'FRESCO-1392: switches notice emails off for the account that owns p_token, the capability carried by the unsubscribe link. EXECUTE: service_role only, called by POST /api/notice-emails/unsubscribe. Returns false for a token that matches no account and discloses nothing else.';

revoke execute on function public.unsubscribe_notice_emails(uuid, text) from public, anon, authenticated;
grant execute on function public.unsubscribe_notice_emails(uuid, text) to service_role;
