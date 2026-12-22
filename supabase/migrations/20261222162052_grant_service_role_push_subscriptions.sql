-- FRESCO-1454: the push Edge Functions run as service_role and could not touch push_subscriptions.
--
-- push_subscriptions was created with grants for `authenticated` only (20260823180041), and this
-- project revokes the default table privileges, so service_role held none of select, update or
-- delete. Both senders (send-daily-meal-push, send-weekly-reengagement-push) bump last_used_at
-- after a send and delete a row whose endpoint answered 404 or 410. Both failed with
-- "permission denied for table push_subscriptions", so a dead subscription was never removed and
-- last_used_at never moved.
--
-- select is needed with update and delete: Postgres requires it on every column a WHERE clause
-- reads, and both statements filter on id. insert stays out on purpose: a subscription is the
-- user's own row, created from their session (lib/api/push-subscriptions.ts).
--
-- The revoke makes the result the same on every stack. Hosted holds only truncate, references,
-- trigger and maintain for service_role on this table, while the local stack's default privileges
-- may hand it everything, and no migration in the repo sets either state. Starting from nothing
-- leaves exactly select, update and delete, as daily_push_deliveries and voice_access_tokens do.

revoke all on table public.push_subscriptions from service_role;
grant select, update, delete on table public.push_subscriptions to service_role;
