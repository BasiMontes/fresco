-- FRESCO-1397 (PR 4/4): schedules the "Hacer la compra" notice email. This migration only wires up
-- "call /api/cron/shopping-list-email every evening"; who gets it lives in the database
-- (get_shopping_reminder_email_recipients, claim_notice_email) and the sending in the Next.js route, as for the
-- Monday and the five-days emails (20261207161126_schedule_monday_plan_email.sql and
-- 20261208112808_schedule_inactive_user_email.sql, whose reasons for a route, the target URL and the auth header
-- apply here unchanged).
--
-- TARGET URL: one Supabase project backs dev/pre/pro, so the job fires once and hits production
-- (fresco-pro.vercel.app). The route also refuses to send anywhere but production (VERCEL_ENV).
--
-- AUTH: Authorization: Bearer <CRON_SECRET>, read at execution time from the Vault secret the other three jobs
-- already read (`stripe_reconcile_cron_secret`). Never a literal here. A rotation of that secret breaks all four.
--
-- CADENCE: every day at 20:00, 20:20 and 20:40 UTC. The three notice emails share one cap (a single notice email
-- in 7 notice days) and a notice day starts at 18:00 UTC, so this job runs after the Monday email (18:xx, Mondays)
-- and the five-days email (19:xx) have finished and cannot take the cap from them within the same evening. The
-- cap is weekly, though: this email sent earlier in the week uses the week's cap, and the Monday or the
-- five-days email then finds that person capped. The person still gets exactly one email.
--
-- WHY THREE RUNS: the recipients function selects menus made 23 to 48 hours ago, a 25 hour window, and the pass
-- sends for at most 45 seconds. The two later runs pick up whoever the first did not reach. They cannot email
-- anyone twice: a person who got the email (or whose send is uncertain) holds a notice_deliveries row, which
-- both the recipients function and claim_notice_email exclude. A day on which no run works is mostly not caught up:
-- the runs are 24 hours apart and the window is 25 hours wide, so only the menus made in the one hour the two
-- windows share are still reached the next day. That trade-off is documented in the migration of the notice
-- (20261208134500_shopping_list_notice.sql).
--
-- RETENTION: each run deletes notice_deliveries rows older than 49 days, the same statement the Monday and the
-- five-days jobs run. It is repeated so the 8-week limit of the privacy policy holds even if one of them is ever
-- removed or renamed: the table has three writers now. A multi-statement pg_cron command is one transaction.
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
-- writes the `shopping-list-email` heartbeat when a pass worked, and /api/health/jobs watches it. cron.schedule
-- upserts by job name, so re-running this replaces the job.

create extension if not exists pg_net;

select cron.schedule(
  'shopping-list-email',
  '0,20,40 20 * * *', -- every day at 20:00, 20:20 and 20:40 UTC
  $$
  delete from public.notice_deliveries where sent_at < now() - interval '49 days';
  select net.http_get(
    url := 'https://fresco-pro.vercel.app/api/cron/shopping-list-email',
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
