-- FRESCO-1449: the "today token" of the voice shortcut. A person who wants to ask Siri "what do we eat
-- today?" through Apple's Shortcuts app creates one token in their profile; the shortcut sends it to
-- GET /api/today, which answers the dish names of today and nothing else.
--
-- The token is 32 random bytes shown once. Only its SHA-256 is stored here, so a database read never gives
-- anyone a working token. One token per person (the primary key): creating a new one replaces the old one,
-- and revoking is deleting the row, so nothing about a revoked token is kept. It expires, and `last_used_at`
-- lets the profile show whether it is still in use.
--
-- Only `service_role` reads or writes this table, through the Next.js routes (a signed-in person's own
-- session cannot touch it): RLS on with no policy, plus an explicit grant list. There is no SQL function
-- and nothing here takes an identity parameter, so there is no definer function to authorize.
create table public.voice_access_tokens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_used_at timestamptz
);

comment on table public.voice_access_tokens is
  'FRESCO-1449: hashed token of the voice shortcut, one per person, read by GET /api/today with the service role only.';

alter table public.voice_access_tokens enable row level security;

revoke all on table public.voice_access_tokens from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.voice_access_tokens to service_role;

-- Retention: a token that expired a week ago is of no use to anyone, so its hash is not kept. A live one is
-- never touched here; revoking or replacing it already deletes the row.
select cron.schedule(
  'purge-voice-access-tokens',
  '40 3 * * *',
  $$delete from public.voice_access_tokens where expires_at < now() - interval '7 days'$$
);
