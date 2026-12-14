# Measured Gotchas

> Loaded by `business-feature-context`, when reading this project's feature map could mislead a competent session. Every row was measured on the date given against the source it names. Rows that stop being true move to "No longer true"; they are never deleted. Proposed and applied through `references/refresh.md` (approval first).

## 1 · Reading the map

| # | Gotcha | Symptom | Fix | Measured | Verified against |
|---|---|---|---|---|---|
| 1 | `rating`, `veces_calificada` and the `rating` request field are retired | A story asks for a rating UI because the old map listed one | Do not build it: a `rating` in the body is ignored and learning counts once per user and recipe | 2026-10-30 | `supabase/functions/update-recipe-status/validation.ts` (FRESCO-1012), `ADR-0063` |
| 2 | A cooked or discarded mark changes only inside the current ISO week; `sustituida` has no screen | A story assumes marks can be edited any week, or that a screen replaces a dish | Only `pendiente` or the other mark inside the current week; outside it the function answers 409. Only `app/qa/page.tsx` and a landing test mention `sustituida` | 2026-10-30 | `supabase/functions/update-recipe-status/validation.ts` (FRESCO-1014), grep of `components/` and `app/` |
| 3 | A live count belongs in a pointer to the data map, never in a feature row | A feature row keeps a recipe or user count that goes stale | Cite the data map `entity-*` section; the one literal count in `overview` carries its production read date | 2026-10-30 | `business-feature-map.html` `overview`, `business-data-context` map |
| 4 | `?semana=YYYY-Www` picks the week on `/calendar` and on `/shopping-list`; `/calendar?semana=` is where the unmarked-dishes notice lands | A story assumes the list or the calendar always shows the current week | Pass the ISO week; the pages read it from `searchParams` (an invalid value is ignored) | 2026-12-14 | `app/(app)/shopping-list/page.tsx` (FRESCO-1397), `app/(app)/calendar/page.tsx` (FRESCO-61) |
| 5 | A "no fix in the log" claim in `discovery-gaps` can be stale | A refresh keeps a WIP row for a bug that was already fixed | At each UPDATE, search the log for the ticket number before carrying such a row | 2026-12-14 | FRESCO-1284 and 1285, fixed 2026-11-27 and still listed as open in the 2026-12-02 text |
| 6 | The three notice emails and the Monday cron answer 403 outside production and have no Resend path | A story tests the email in Preview or staging and sees a 403 | Test the pass through the `notice-email-pass` unit tests, never the route | 2026-12-14 | `app/api/cron/monday-plan-email/route.ts` (`VERCEL_ENV !== 'production'`), `lib/email/notice-email-pass.ts` (Gmail SMTP only) |

## 2 · No longer true

_(empty)_
