-- FRESCO-1393 (PR 3/3): schedules the Monday notice email. This migration only wires up "call
-- /api/cron/monday-plan-email on Monday evening"; who gets it and the sending live in the database
-- (get_monday_plan_email_recipients, claim_notice_email) and in the Next.js route.
--
-- WHY A NEXT.JS ROUTE: the email goes out through the Gmail SMTP sender and the branded template the
-- app already has (lib/email), unit-tested there. pg_cron stays the only scheduler (ADR-0011), as for
-- stripe-reconcile.
--
-- TARGET URL: one Supabase project backs dev/pre/pro, so the job fires once and hits production
-- (fresco-pro.vercel.app). The route also refuses to send anywhere but production (VERCEL_ENV), so a
-- Preview deploy can never email real people.
--
-- AUTH: Authorization: Bearer <CRON_SECRET>, the same plain shared secret the stripe-reconcile route
-- checks. Both routes read the one CRON_SECRET of the Vercel project, so this reads the Vault secret
-- that already holds that value (`stripe_reconcile_cron_secret`, named after its first user) instead
-- of a second copy that would need its own manual step and could drift. Read at execution time, never
-- a literal in this file. Without it the header is `Bearer ` and the route answers 401.
--
-- CADENCE: Mondays at 18:00, 18:20 and 18:40 UTC. The Sunday push goes out at 18:00 UTC, so 18:00 on
-- Monday is the 24 hours the story promises (the recipients query only takes pushes 23 to 48 hours
-- old). One pass sends for at most 45 seconds; the two later runs pick up whoever that pass did not
-- reach. They cannot email anyone twice: a person who got the email (or whose send is uncertain) holds
-- a notice_deliveries row, which both the recipients query and claim_notice_email exclude. A push row
-- written after Sunday 19:40 UTC (a manual re-run of the Sunday function) is never emailed: by the
-- last run it is under 23 hours old. Accepted: the Sunday send runs at 18:00.
--
-- RETENTION: each run first deletes notice_deliveries rows older than 49 days. It lives here, in the
-- database, and not in the route, so it holds even when the route cannot send (no Gmail password, not
-- deployed): the Sunday function writes push rows every week either way. The purge only runs on
-- Mondays, so a row lives up to a week past the cutoff: a Sunday push row goes after 50 days, a Monday
-- email row after 49 to 56. No row outlives the 8 weeks the privacy policy states, and none goes before
-- 7 weeks, time enough to look into a complaint. The cap only reads the last 7 notice days. A
-- multi-statement pg_cron command is one transaction.
--
-- TIMEOUT: net.http_get waits 5 seconds by default; a pass takes up to 45. 65 seconds covers the
-- route's maxDuration of 60, so pg_net does not hang up on a pass that is still sending.
--
-- DEPLOY ORDER: this is applied to the shared database after the merge to staging (the migration drift
-- check on a staging push asks for it), usually before the route reaches production. Until then the
-- Monday runs get a 404 from production and send nothing; the first email goes out on the first Monday
-- after the promotion. When that Monday is not 2026-12-14, move JOB_MONITORED_SINCE for
-- monday-plan-email (lib/jobs/heartbeat.ts) to the Monday before it.
--
-- pg_net calls are fire-and-forget, so cron.job_run_details never shows the HTTP result (ADR-0011).
-- The route writes the `monday-plan-email` heartbeat when a pass worked, and /api/health/jobs watches
-- it (lib/jobs/heartbeat.ts). cron.schedule upserts by job name, so re-running this replaces the job.

create extension if not exists pg_net;

select cron.schedule(
  'monday-plan-email',
  '0,20,40 18 * * 1', -- Mondays at 18:00, 18:20 and 18:40 UTC
  $$
  delete from public.notice_deliveries where sent_at < now() - interval '49 days';
  select net.http_get(
    url := 'https://fresco-pro.vercel.app/api/cron/monday-plan-email',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || coalesce((
        select decrypted_secret from vault.decrypted_secrets
        where name = 'stripe_reconcile_cron_secret'
        limit 1
      ), '')
    ),
    timeout_milliseconds := 65000
  ) as request_id;
  $$
);
