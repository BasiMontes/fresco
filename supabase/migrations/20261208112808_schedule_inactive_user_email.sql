-- FRESCO-1394 (PR 4/4): schedules the "days without visiting" notice email. This migration only wires up
-- "call /api/cron/inactive-user-email every evening"; who gets it lives in the database
-- (get_inactive_user_email_recipients, claim_notice_email) and the sending in the Next.js route, as for the
-- Monday email (20261207161126_schedule_monday_plan_email.sql, whose reasons for a route, the target URL and
-- the auth header apply here unchanged).
--
-- TARGET URL: one Supabase project backs dev/pre/pro, so the job fires once and hits production
-- (fresco-pro.vercel.app). The route also refuses to send anywhere but production (VERCEL_ENV).
--
-- AUTH: Authorization: Bearer <CRON_SECRET>, read at execution time from the Vault secret the
-- stripe-reconcile and Monday jobs already read (`stripe_reconcile_cron_secret`). Never a literal here.
-- A rotation of that secret breaks all three jobs.
--
-- CADENCE: every day at 19:00, 19:20 and 19:40 UTC. Why 19:00: the Monday email runs at 18:00, 18:20 and
-- 18:40 UTC and the two share one cap (a single notice email in 7 notice days), so on a Monday this job runs
-- after the Monday job has finished and cannot take the cap from it within the same evening. The cap is
-- weekly, though: an inactive-user email sent earlier in the week (a Sunday at 19:00, say) also uses the
-- week's cap, and the Monday email then finds that person capped. The person still gets exactly one email.
-- A notice day starts at 18:00 UTC, so 19:00 is also the first hour of the notice day: the "5 days without
-- visiting" count in get_inactive_user_email_recipients is the same all evening, and the week label
-- `semana_iso` (UTC ISO week) cannot flip between the three runs. One pass sends for at most 45 seconds;
-- the two later runs pick up whoever it did not reach. They cannot email anyone twice: a person who got the
-- email (or whose send is uncertain) holds a notice_deliveries row, which both the recipients function and
-- claim_notice_email exclude.
--
-- RETENTION: each run deletes notice_deliveries rows older than 49 days, the same statement the Monday job
-- runs. It is repeated here so the 8-week limit of the privacy policy holds even if the Monday job is ever
-- removed or renamed: the table has two writers now. Running it daily makes a row live 49 to 50 days, inside
-- the 7 to 8 weeks the policy states (the Monday job's own comment says 49 to 56 days, which assumed it was
-- the only purge). A multi-statement pg_cron command is one
-- transaction.
--
-- TIMEOUT: net.http_get waits 5 seconds by default; a pass takes up to 45. 65 seconds covers the route's
-- maxDuration of 60, so pg_net does not hang up on a pass that is still sending.
--
-- DEPLOY ORDER: applied to the shared database after the merge to staging (the migration drift check on a
-- staging push asks for it), usually before the route reaches production. Until then the daily runs get a
-- 404 from production and send nothing. The monitor is told when to start expecting a heartbeat through
-- JOB_MONITORED_SINCE in lib/jobs/heartbeat.ts: when the promotion that ships the route lands after
-- 2026-12-14, move that date to the day before the first run production will serve.
--
-- pg_net calls are fire-and-forget, so cron.job_run_details never shows the HTTP result (ADR-0011). The route
-- writes the `inactive-user-email` heartbeat when a pass worked, and /api/health/jobs watches it. cron.schedule
-- upserts by job name, so re-running this replaces the job.

create extension if not exists pg_net;

select cron.schedule(
  'inactive-user-email',
  '0,20,40 19 * * *', -- every day at 19:00, 19:20 and 19:40 UTC
  $$
  delete from public.notice_deliveries where sent_at < now() - interval '49 days';
  select net.http_get(
    url := 'https://fresco-pro.vercel.app/api/cron/inactive-user-email',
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
