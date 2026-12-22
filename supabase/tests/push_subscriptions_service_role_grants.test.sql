-- pgTAP test for the service_role grants on push_subscriptions (FRESCO-1454).
-- Run by `supabase test db` (CI: the e2e job in .github/workflows/pr-check.yml, right after
-- `supabase db reset`).
--
-- The push Edge Functions run as service_role: they bump last_used_at after a send and delete a
-- subscription whose endpoint is gone. Without select, update and delete the daily push of
-- 2026-12-22 could not clean up a dead endpoint. insert stays with the owner.
--
-- The migration revokes everything from service_role before granting, so these checks pin the
-- final state on any stack. They guard that state against a later change; they do not prove the
-- bug on a local stack whose default privileges already gave service_role the three privileges.

begin;
select plan(5);

select ok(
  has_table_privilege('service_role', 'public.push_subscriptions', 'SELECT'),
  'service_role can read the rows its WHERE clauses filter on'
);

select ok(
  has_table_privilege('service_role', 'public.push_subscriptions', 'UPDATE'),
  'service_role can bump last_used_at after a send'
);

select ok(
  has_table_privilege('service_role', 'public.push_subscriptions', 'DELETE'),
  'service_role can delete a subscription whose endpoint answered 404 or 410'
);

select ok(
  not has_table_privilege('service_role', 'public.push_subscriptions', 'INSERT'),
  'service_role still cannot create a subscription: it is the user''s own row'
);

select ok(
  not has_table_privilege('anon', 'public.push_subscriptions', 'SELECT'),
  'anon still reads nothing'
);

select * from finish();
rollback;
