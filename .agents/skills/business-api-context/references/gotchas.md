# Measured Gotchas

> Loaded by `business-api-context`, when reading this project's API map could mislead a competent session. Every row was measured on the date given against the source it names. Rows that stop being true move to "No longer true"; they are never deleted. Proposed and applied through `references/refresh.md` (approval first).

## 1 · Reading the map

| # | Gotcha | Symptom | Fix | Measured | Verified against |
|---|---|---|---|---|---|
| 1 | One Vault secret, `stripe_reconcile_cron_secret`, serves four cron jobs although it is named after the first | Rotating it for Stripe silently breaks the three notice-email jobs; `/api/health/jobs` goes stale a day later | Rotate it and verify all four routes together | 2026-12-14 | the four schedule migrations that reference it: `20260828174500`, `20261207161126`, `20261208112808`, `20261208150000` |
| 2 | The three notice-email routes answer 403 outside `VERCEL_ENV = production` on purpose | A Preview or local call looks broken | Test the pass through the `notice-email-pass` unit tests, never the route | 2026-12-14 | `app/api/cron/monday-plan-email/route.ts` and its two siblings |
| 3 | `JOB_MONITORED_SINCE` for the three email jobs assumes the first production run on 2026-12-14 | A later promotion leaves the monitor expecting heartbeats that cannot exist | Move the dates to 24 h before the first run (daily jobs) or 168 h (the weekly one) that production can serve | 2026-12-14 | `lib/jobs/heartbeat.ts` (`JOB_MONITORED_SINCE` and its comments) |

## 2 · No longer true

_(empty)_
