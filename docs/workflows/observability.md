# Observability: health, uptime, Sentry release and the minimum alerts

FRESCO-803 (audit-6 A6-D7). Before this, a partial outage (an Edge Function answering 500, the Stripe webhook failing) was noticed only if someone happened to see it, and a Sentry error could not be tied to a deploy.

## What exists in the repo

| Piece | Where | What it does |
|---|---|---|
| Health endpoint | `GET /api/health` (`app/api/health/route.ts`, `lib/health/check-health.ts`) | public, unauthenticated, never cached. `200` when the app answers and Supabase answers a one-row read of the public `recipes` catalog with the anon key; `503` otherwise. Body: `{ status, checks: { app, supabase } }`. It never contains a URL, key, error message, the deployed commit or the Vercel environment (FRESCO-922) |
| Sentry release | `lib/observability/release.ts`, the three SDK inits, `next.config.mjs` | `release` = the first 40 characters of `VERCEL_GIT_COMMIT_SHA`, inlined as `NEXT_PUBLIC_RELEASE` at build so the browser bundle has it too. No release outside Vercel |

The health check is deliberately shallow. It does not call Stripe or the Edge Functions: a monitor hitting them every few minutes would cost real requests. Those failures are covered by the Sentry alerts below.

Edge Functions report to Sentry from `toErrorResponse` (`supabase/functions/_shared/http.ts`): every unexpected error, and every deliberate `HttpError` with status 500 or above (FRESCO-1178), tagged with the function name. A 4xx is the caller's mistake and is never reported. Only a hosted Supabase project with `SENTRY_DSN` set sends anything.

## Uptime monitor

**In place: `.github/workflows/uptime-monitor.yml`** (no account needed, the repo is public so the minutes are free). Every 5 minutes it calls `/api/health` on production, retrying 3 times 15 seconds apart. If it still does not answer `200` it opens ONE issue labelled `uptime-failure` (later failures comment on it), and it closes the issue when the probe recovers. GitHub notifies the owner of the new issue.

- **Limit**: GitHub schedules are best-effort, and in practice the workflow starts far less often than its nominal 5 minutes, with gaps of hours (FRESCO-951). It is a backup, not the primary alert: the external monitor below is.
- **Drill**: Actions > Uptime monitor > Run workflow, with `path` set to `/api/health-drill` (does not exist, answers `404`). It opens an issue labelled `uptime-drill`, separate from the real one. Close it by hand afterwards.

### External monitor (the primary alert, owner action)

FRESCO-951. A monitor outside GitHub Actions, so an outage reaches the owner even when GitHub skips its schedule. UptimeRobot's free plan is enough: 5 minute interval, 0 EUR, and its terms of service allow commercial use (read at `uptimerobot.com/terms`, check it again if the plan changes). Any other free HTTP monitor works the same way.

1. New monitor, type HTTP(s), URL `https://fresco-pro.vercel.app/api/health` (production `web_url` in `.agents/project.yaml`), interval 5 minutes, alert when the status is not `200`.
2. Second monitor, same settings, URL `https://fresco-pro.vercel.app/api/health/jobs`. It answers `503` only when the Stripe reconcile cron has not reported for more than 25 h, so it is the external twin of the cron heartbeat monitor below.
3. Alert contact: the owner's email (the owner is the single on-call contact). Confirm the alert channel is email before relying on it; the free plan's channels are not listed on its pricing page.
4. **Drill, to prove it alerts**: create a third monitor on `https://fresco-pro.vercel.app/api/health-drill` (a path that does not exist, so it answers `404`), wait for the "down" email, then delete it. It must arrive in under 10 minutes. Attach the email or the monitor's event log to the ticket.

## Cron heartbeat

FRESCO-915 (definitive audit C-11). The Stripe reconciliation cron (ADR-0015) is the only safety net for lost payments, and `cron.job_run_details` cannot tell you it stopped: `net.http_get` only enqueues, so the table says `succeeded` even when the route answers `401` (a rotated `CRON_SECRET`) or `500`.

| Piece | Where | What it does |
|---|---|---|
| Heartbeat | table `job_heartbeat`, `lib/jobs/heartbeat.ts`, `app/api/cron/stripe-reconcile/route.ts` | the route upserts `last_success_at` for `stripe-reconcile` when a pass gets to the end. Not written when Stripe answered for none of the profiles checked. Closed to every client role; only the service role writes it. |
| Status endpoint | `GET /api/health/jobs` (`app/api/health/jobs/route.ts`) | public, never cached. `200` when each monitored job is `ok` or `pending`, `503` when one is `stale` (no heartbeat for more than its window, 25 h for the daily jobs, or none at all once that window has passed since its writer went live) or the heartbeats cannot be read. The body carries statuses only, no timestamps. |
| Monitor | `.github/workflows/cron-heartbeat-monitor.yml` | scheduled hourly, it calls `/api/health/jobs` on production, retrying 3 times, and opens ONE issue labelled `cron-heartbeat-failure` when it does not answer `200`; it closes the issue when it recovers. GitHub runs it less often than nominal, so the external monitor on the same URL (see above) is the primary alert. |
| Sentry | the reconcile route | a missing `CRON_SECRET` or price id, a failed profile load, a failing row, a failed checkout sweep and a failed heartbeat write are reported with the tag `cron_job: stripe-reconcile`. A wrong secret answers `401` without reporting, so a probe cannot flood Sentry. |

- **Timing**: the cron fires at 04:17 UTC daily, so a healthy heartbeat is about 24 h old. The limit is 25 h and the monitor probes hourly, so a stopped job raises an alert within roughly 26 h of its last success.
- **`pending` is not an alert, until its window passes**: a job that has never reported (the table is new, or the cron has not run since this was deployed) is `pending`, because alerting on it would fire before the first scheduled run. FRESCO-1057 closed the gap that left: each job names in `JOB_MONITORED_SINCE` (`lib/jobs/heartbeat.ts`) when its heartbeat writer went live, and a job with no heartbeat at all once its own window has passed since then is `stale`. Two Edge Function jobs had answered `401` to the cron for weeks and sat in `pending` the whole time.
- **Limit**: GitHub schedules are best-effort, like the uptime monitor above, and the hourly probe runs less often than nominal (FRESCO-951). Treat the 26 h figure as a best case and rely on the external monitor of this URL.
- **Weekly push window (FRESCO-1188 review)**: `send-weekly-reengagement-push` is monitored at 169 h, a week plus one hour. That is already the tightest a weekly job can be, so the threshold stays. What changed is what counts as success: since FRESCO-1183 a pass in which every send failed (a 403 from VAPID keys that do not match the stored subscriptions) writes no heartbeat and answers 500 to Sentry, so the same failure now shows up at once in Sentry and at 169 h in the heartbeat, instead of never. The same holds for `retry-posthog-erasures`. The slow part is GitHub's hourly probe, and the answer to that is the external monitor of `/api/health/jobs` (step 2 above), which only the owner can create and confirm: until step 2 is done, a broken weekly job reaches the owner through the GitHub issue and Sentry only.
- **Drill**: Actions > Cron heartbeat monitor > Run workflow, with `path` set to `/api/health/jobs-drill` (does not exist, answers `404`). It opens an issue labelled `cron-heartbeat-drill`, separate from the real one. Close it by hand afterwards.
- **If it fires**: open `https://fresco-pro.vercel.app/api/health/jobs`. `stale` means the cron stopped or never gets past authentication: check `CRON_SECRET` in the Vercel Production scope against the Supabase Vault secret the `pg_cron` job sends, and Sentry for events tagged `cron_job: stripe-reconcile`, `cron_job: monday-plan-email`, `cron_job: inactive-user-email` or `cron_job: shopping-list-email`. `unknown` means the heartbeats could not be read: check Supabase.
- **Adding a job**: write its heartbeat and add the name, with its staleness window, to `JOB_STALE_AFTER_HOURS` in `lib/jobs/heartbeat.ts`. The writer depends on where the job runs, see the table below.

FRESCO-1017 (A7-OPS-02) extended the heartbeat to the other `pg_cron` jobs. Each job has its own window because the weekly push cannot report every 25 h:

| Job | Runs | Writer | Stale after |
|---|---|---|---|
| `stripe-reconcile` | daily 04:17 UTC | the Next.js route (`recordJobHeartbeat`) | 25 h |
| `cleanup-abandoned-guest-users` | daily 03:00 UTC | the last statement of its cron command (migration `20261020100000_cron_job_heartbeats.sql`) | 25 h |
| `purge-waitlist-signups` | daily 03:30 UTC | the last statement of its cron command (same migration) | 25 h |
| `retry-posthog-erasures` | daily 04:30 UTC | its Edge Function, via `supabase/functions/_shared/job-heartbeat.ts`; not written when the PostHog credentials are missing | 25 h |
| `send-weekly-reengagement-push` | Sundays 18:00 UTC | its Edge Function, via `_shared/job-heartbeat.ts` | 169 h |
| `send-daily-meal-push` | daily 07:00 UTC (FRESCO-1210), 08:00 in Madrid in winter and 09:00 in summer | its Edge Function, via `_shared/job-heartbeat.ts`; not written when the function answers 401 or 500 (VAPID secrets missing, targets unreadable) or when nothing went out and every send failed. A day with nobody to push still writes it. The same cron command deletes `daily_push_deliveries` rows older than 3 days | 25 h |
| `monday-plan-email` | Mondays 18:00, 18:20 and 18:40 UTC (FRESCO-1393) | the Next.js route (`recordJobHeartbeat`); not written when the route answers 401, 403 or 500 (wrong `CRON_SECRET`, not production, no Gmail password, recipients unreadable), when the pass stopped on a Gmail failure, or when nothing went out and something failed. Its Sentry events carry `cron_job: monday-plan-email`. It sends the same `CRON_SECRET` as `stripe-reconcile`, from the same Vault secret, so a rotation breaks all four. The same cron command also deletes `notice_deliveries` rows older than 49 days | 169 h |
| `inactive-user-email` | daily 19:00, 19:20 and 19:40 UTC (FRESCO-1394), after the Monday email on a Monday; both share one cap per week, so an inactive-user email sent earlier in the week also uses it and the Monday email then skips that person | the Next.js route (`recordJobHeartbeat`); not written when the route answers 401, 403 or 500 (wrong `CRON_SECRET`, not production, no Gmail password, recipients unreadable), when the pass stopped on a Gmail failure, or when nothing went out and something failed. Its Sentry events carry `cron_job: inactive-user-email`. It sends the same `CRON_SECRET` as `stripe-reconcile` and `monday-plan-email`, from the same Vault secret, so a rotation breaks all four. Its cron command also deletes `notice_deliveries` rows older than 49 days, so retention does not depend on the Monday job | 25 h |
| `shopping-list-email` | daily 20:00, 20:20 and 20:40 UTC (FRESCO-1397), after the Monday and the five-days emails; the three share one cap per week, so a shopping email sent earlier in the week also uses it and the other two then skip that person | the Next.js route (`recordJobHeartbeat`); not written when the route answers 401, 403 or 500 (wrong `CRON_SECRET`, not production, no Gmail password, recipients unreadable), when the pass stopped on a Gmail failure, or when nothing went out and something failed. Its Sentry events carry `cron_job: shopping-list-email`. It sends the same `CRON_SECRET` as the other three jobs, from the same Vault secret, so a rotation breaks all four. Its cron command also deletes `notice_deliveries` rows older than 49 days | 25 h |

- **SQL jobs**: a multi-statement `pg_cron` command is one transaction, so the heartbeat row exists only when the whole pass completed.
- **Edge jobs**: a failed heartbeat write is logged and never fails the run, so the worst case is a false `stale`, the safe direction.
- **Not monitored on purpose**: `cleanup-expired-rate-limits`. If it stops, only `rate_limits` grows.
- **First deploy**: every new job is `pending` until its first run after the deploy, or until its window closes, so no alert fires before its first scheduled run.
- **`monday-plan-email` first deploy**: its `JOB_MONITORED_SINCE` is a fixed date, 168 h before its first expected run (Monday 2026-12-14 18:00 UTC), so it turns `stale` at 19:00 that day if that run did not work. If the promotion that ships the route lands after that Monday, move the date to the Monday before the first run production will serve, in the same promotion, or the monitor reports `stale` for a week.
- **`monday-plan-email` heartbeat proves the job ran, not that the emails went out**: a send whose outcome is unknown (timeout, closed connection) keeps its claim, so if the 18:00 pass fails that way the 18:20 run finds nobody left, counts no failure and writes the heartbeat. The 18:00 failure still reaches Sentry as one event (`The Monday email pass failed`); that event, not the heartbeat, is the signal that a week's emails did not go out.
- **`inactive-user-email` first deploy**: its `JOB_MONITORED_SINCE` is a fixed date, 24 h before the first run production can serve (2026-12-14 19:00 UTC), so it turns `stale` at 20:00 that day if that run did not work. The schedule is applied to the shared database when the PR merges to staging, before the route usually reaches production, and the runs in between get a 404 and send nothing. If the promotion that ships the route lands after 2026-12-14, move the date to the day before the first run production will serve, in the same promotion, or the monitor reports `stale` for a day.
- **`inactive-user-email` heartbeat proves the job ran, not that the emails went out**: same as the Monday job, a send of unknown outcome keeps its claim, so a failed 19:00 pass followed by clean 19:20 and 19:40 runs still writes the heartbeat. The 19:00 failure reaches Sentry as one event (`The inactive-user email pass failed`); that event is the signal that a day's emails did not go out.
- **`shopping-list-email` first deploy**: its `JOB_MONITORED_SINCE` is a fixed date, 24 h before the first run production can serve (2026-12-14 20:00 UTC), so it turns `stale` at 21:00 that day if that run did not work. Same deploy order as `inactive-user-email`: the schedule is applied to the shared database when the PR merges to staging, the runs before the route reaches production get a 404 and send nothing. If the promotion that ships the route lands after 2026-12-14, move the date to the day before the first run production will serve, in the same promotion.
- **`shopping-list-email` heartbeat proves the job ran, not that the emails went out**: same as the other two notice jobs. A failed 20:00 pass followed by clean 20:20 and 20:40 runs still writes the heartbeat, and the failure reaches Sentry as one event (`The shopping-list email pass failed`). A day on which no run works is mostly not caught up: the runs are 24 hours apart and the window is 25 hours wide, so only the menus made in the hour the two windows share are still reached the next day.
- **A job `stale` with no heartbeat ever**: for the Edge Function jobs the usual cause is a `401` from `requireServiceRoleCaller`, which means the Vault secret `edge_function_secret_key` that the cron sends no longer matches the function's `SUPABASE_SECRET_KEYS`. The Edge Function logs show `POST | 401`. Update the secret with `vault.update_secret` and wait for the next run.

## Sentry: minimum alerts (owner action)

Project settings > Alerts, environment `production`, notify the owner by email:

| Alert | Condition | Why |
|---|---|---|
| New issue | "A new issue is created" | the first sign of a regression from a deploy |
| Spike | an issue seen more than 10 times in 1 hour | a known error that suddenly matters |
| Payments | an issue whose `transaction` is `/api/stripe/webhook` or `/api/stripe/checkout`, any occurrence | a failing webhook means a customer paid and was not upgraded |

The Edge Functions report to the same Sentry project from Deno (`SENTRY_DSN`, `SENTRY_ENVIRONMENT`). Check one real event first to see which `transaction` names they use, then add an alert on them: that name was not verified here.

## When an alert fires

1. `curl -i https://fresco-pro.vercel.app/api/health`: the body says whether it is the app or Supabase. It does not say which commit is live (FRESCO-922); for that use `vercel ls` / `vercel inspect` or the Release of a Sentry event (step 2).
2. In Sentry, the event's **Release** is the commit that produced it. If the errors start at the release of the latest deploy, roll back (`vercel rollback`, see the `vercel-cli` skill) and investigate afterwards.
3. Supabase down: check status.supabase.com and the project's dashboard before touching the app.
4. Stripe webhook failing: Stripe dashboard > Developers > Webhooks > recent deliveries shows the response our route gave.

## Checking the release (after the first deploy with this change)

Any error from production in Sentry shows `Release: <40-character commit>`; compare it with the commit of the latest production deployment in `vercel ls`. `/api/health` no longer reports the commit (FRESCO-922). If an event shows no release, the build did not receive `VERCEL_GIT_COMMIT_SHA`: check Project Settings > Environment Variables > "Automatically expose System Environment Variables".

## Public surface left open on purpose (FRESCO-922)

The 2026-10-12 audit (C-20, C-21, C-25 and an optional note on the catalog) listed four things reachable without a session. Each has either a change or a decision, recorded here so the next audit does not reopen it without new facts. Decided with the founder on 2026-10-14.

| Surface | State | Why | Revisit when |
|---|---|---|---|
| `GET /api/health` | **Changed.** The body is `{ status, checks }`; the commit and the Vercel environment are gone. | They told anyone which build was live and nothing reads them: both monitors read the status code only. | Never needed again unless a monitor must read the commit; then add a token, do not put it back in the public body. |
| `/qa` (`app/qa/page.tsx`) | **Kept public.** It already has `robots: { index: false, follow: false }` (FRESCO-395) and renders `<PROJECT_REF>` instead of the real project ref. No redirect in production. | It is a public surface by design: the page exists so an external evaluator can test Fresco without help from the team. The `@smoke` scenario "La guía de testeabilidad en /qa es pública…" and the production warm-up in `.github/workflows/post-deploy-smoke.yml` both request it, so a production redirect would turn the post-deploy smoke red on every promotion. | The evaluator use ends, or the page starts to carry anything not meant for a stranger (credentials, real project identifiers). |
| `POST /api/waitlist` | **Turnstile (FRESCO-1103) and 5 signups per address per hour.** A build with a Turnstile site key requires a valid token before the limit is spent (400 missing or rejected, 503 for an unset secret or an unreachable Cloudflare, never a pass), the same contract as `/api/auth/guest-email`. A confirmation email that fails to send goes to Sentry (tag `route: waitlist`) and its signup is removed, so the retry sends again. | Every new address makes the app mail a stranger from the account that also sends the Stripe receipts (ADR-0021), so the captcha is what puts a price on one. The table stays insert-only for the browser roles and holds no personal data beyond an email (`supabase/migrations/20261011140000_waitlist_signups.sql`). | Revisit when the row count or the junk ratio looks wrong. |
| `recipes` readable by `anon` | **Kept.** | It is the shared, founder-curated catalog, not user data (ADR-0032), and `/api/health` probes Supabase with a one-row read of it using the anon key, so closing it would also take the uptime monitor down. | Recipe content becomes part of the paid plan. |

## Card-less trial and alias accounts (FRESCO-923)

Audit C-22 (BAJO): the card-less trial is once per account (`lib/legal/pro-terms.ts`, FRESCO-778), but a new `name+anything@gmail.com` is a new account and gets another 7 days of Pro. Decided with the founder on 2026-10-14.

| Question | Decision | Why |
|---|---|---|
| Ask for a card to start the trial? | **No, for now.** | Pro value is narrow (4 `isPro` gates in `generate-meal-plan`), so an abused trial costs little. A card wall would cut legitimate sign-ups before launch. |
| How do we watch it? | `trial_started` carries `email_domain` and `email_plus_alias` | Server-side, from `lib/billing/grant-pro.ts` via `lib/billing/trial-email-signals.ts`. The address is never sent; the domain is kept only for public providers (gmail, outlook, hotmail, yahoo, icloud, proton), else `other`. |
| When do we revisit? | More than **20 %** of `trial_started` with `email_plus_alias = true`, over at least **30** trials in the period | Below that the `+` alias is normal use (many people filter mail with it). Review monthly. |

**PostHog query** (SQL insight, last 30 days):

```sql
select properties.email_domain as domain,
       count() as trials,
       countIf(properties.email_plus_alias = true) as aliased
from events
where event = 'trial_started' and timestamp > now() - interval 30 day
group by domain
order by trials desc
```

Events from before 2026-10-14 lack both properties. If the threshold is crossed, the options are a card at trial start (Stripe `payment_method_collection: 'always'` in `/api/stripe/checkout`) or blocking `+` aliases on first trial; both are a product decision.

## Login widget check (Turnstile on `/login`)

FRESCO-1016 (A7-TEST-06). Nothing else in CI renders the Turnstile widget: the local stack has no captcha, the e2e job blanks the site key and the post-deploy smoke gets its session from the admin API. `.github/workflows/login-widget-check.yml` loads the real `/login` of staging AND production in Chromium once a day (a matrix of two; A8-TEST-03), with no credentials, and fails unless the widget rendered (a `cf-turnstile-response` input in `captcha_widget`, or a Cloudflare iframe). It opens ONE issue per environment, labelled `login-widget-failure` (staging) or `login-widget-failure-production` (later failures comment on it), and closes it when the widget is back.

- **Run it by hand**: Actions > Login widget check > Run workflow (checks both environments); or `bun scripts/check-login-widget.ts <url>` locally for any other deployment.
- **What to check first when it fails**: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in the Vercel scope of that environment, the Content-Security-Policy in `proxy.ts` (`script-src`, `frame-src`, `connect-src` for `challenges.cloudflare.com`), and the Turnstile site in the Cloudflare dashboard.
- **Limits**: GitHub schedules are best-effort. A passed check does not prove a person can solve a challenge, only that the widget is there and Cloudflare is not blocked.

