# Audit 14 - project maturity pass (agentic-audit, subject=dev, lens=internal)

Date: 2026-12-02. Target: this repository at `9cea0e6a` (`main`, `staging` and `dev` level, confirmed with `git ls-remote` before measuring; no commit landed during the pass). Rubric: `agentic-audit v1`, `references/rubric-dev.md`, the same local copy of the skill as audits 9 to 13 (file dated 2026-11-22). Model: `claude-opus-5-5`, effort `max`, both read from this session's log (every model field reads `claude-opus-5-5`, 509 entries; every effort field reads `max`, 506 entries); run inline, no subagents. Re-audit of audit 13 (2026-12-01, `857a0f1f`, 4.25/5) and of audit 11 (2026-11-24, `3809de78`, 4.47/5), after remediation epic FRESCO-1343.

## 0. What this pass is, and what it is not

Same scope as audits 9 to 13: process maturity against the agentic-dev architecture, on six axes. It is not a security, payments, allergen or privacy audit, although it re-read the hosted Supabase security advisor and its invariant queries.

**Why this pass exists.** Audits 12 and 13 found the same problems on `857a0f1f`. The owner opened remediation epic FRESCO-1343 with a target of 4.73 and closed it today. This pass measures the repository after that remediation, so that its scores compare with audit 13 (same model, same effort) and audit 11, and so that each of the twelve findings of audits 12 and 13 is judged closed, open or regressed (section 3).

**Cadence.** An anticipated pass by explicit owner decision (2026-12-02), not the regular monthly one of `audit-process.md` §1. §2 allows it because the previous remediation epic is closed: FRESCO-1343 is `Finalizada` (closed 2026-12-02 17:13 CET) and its 19 children, FRESCO-1347 to FRESCO-1365, are 19 of 19 `Finalizada` (Jira, read today). FRESCO-1344, the Consum review due 2026-12-23, was never its child (parent FRESCO-332). This pass does not reset the §1 clock: the next regular pass still falls around 2026-12-23. The window holds 28 first-parent commits, from `7fb28d08` (2026-12-01 22:37 CET) to `9cea0e6a` (2026-12-02 15:56 CET), and 18 merged pull requests (#1149 to #1166), all into `staging`.

**Blind order.** Before scoring, this pass had seen: the two lines of the session's memory index on audits 12 and 13 (4.35 and 4.25, the licence and review-record findings, epic FRESCO-1343 and which of its children were still open on the morning of 2026-12-02); the Engram preview injected at session start, which lists audit 13's six axis scores (line 10 of the session log); the brief; and the 19 children of FRESCO-1343 with the repository artefacts they produced, whose titles name the finding each one remediates (for example `scripts/license-notice.test.ts` for FRESCO-1347, the header of `pr-spec-compliance.yml` for FRESCO-1348, the accepted history of the F3 window in `audit-process.md`). The folders of audits 12 and 13 and the full Engram observations were not opened. The six scores were written to a scratch file at 16:43:56 UTC (17:43 CET), before the audit-13 report was opened; section 8 names each change made after.

**Conflict of interest.** The auditor is the same agent family that wrote this repository, and the remediation being measured was written by agents. 27 of 28 first-parent commits in the window carry the `Worktree:` and `Session:` trailers of agent sessions (the chain `fresco-audit-12-handoff-01` to `-03`); the 28th, `c0f6ebeb`, is the weekly Mercadona refresh opened by a workflow (#1154). None was written in this session. Weigh axes 3 and 6 accordingly.

**Constraints set by the brief.** Read-only on the repository; the only files written are in this folder. No login on any deployed environment; no local dev server and no local Supabase stack, so the chaos exercise is judged from its registry row; live surface on `fresco-pre` only.

## 1. Scores

| # | Axis | Audit 14 | Audit 13 | Δ | Audit 11 | Δ | Why it moved |
|---|---|---|---|---|---|---|---|
| 1 | Foundation | **4.5** | 3.8 | +0.7 | 4.4 | +0.1 | The upstream notice is back in `LICENSE` with a test (A13-F1), the Consum risk has a review date that `adr:check` watches (A13-F2), the glossary and the data map caught up with the product (A13-F7), and `context:stale` gives 0 notices. Offset: the superseded markdown maps are still named as live, and one feature PR wrote only to one of them (F4) |
| 2 | Backlog | **4.3** | 4.0 | +0.3 | 4.2 | +0.1 | Both queries that must return 0 return 0, and `jira:closure-evidence` now runs the §5 one and checks root causes (A13-F4, A13-F8 in part); the two known defects got cards and fixes (A13-F6). Offsets: 4 screen defects closed with no capture (F5); three finished epics left open and a ready card inside the parked epic (F3) |
| 3 | Traceability | **4.8** | 4.6 | +0.2 | 4.7 | +0.1 | 28 of 28 first-parent commits conventional and keyed, 18 of 18 code commits through a PR, 8 of 8 pushes to `main` since 2026-12-01 from a SHA with a green staging `PR Check`, and a workflow now checks every push to `main` (A13-F9). Left: a hand push is detected after the fact, not blocked (accepted divergence) |
| 4 | Architecture | **4.6** | 4.5 | +0.1 | 4.5 | +0.1 | The accepted-advisor invariants return no rows again (A13-F5); 498 files, no cycle; `knip` clean; 191 migrations, with the same last one as the hosted ledger. Small offsets: 114 arbitrary Tailwind values and one raw hex inside a `color-mix` (`components/shopping-list/receipt-ticket.tsx:91`) |
| 5 | Verification | **4.7** | 4.7 | 0 | 4.6 | +0.1 | 8058 tests, 0 fail; coverage over its three floors in CI; 12 of 12 `fix` and `feat` commits ship a test; the chaos set ran in the same week (A13-F10). Offsets: the mail-container exclusion has been a no-op since 2026-08-31 and a test comment repeats the belief (F2); the LCP budget has not run since 2026-10-01 (F7); the newest e2e run took 6m39s |
| 6 | Agent discipline | **4.3** | 3.9 | +0.4 | 4.4 | -0.1 | 12 of 12 `feat` and `fix` PRs carry the review record, and a required check fails without it (A13-F3); the log names its own mistakes. Offsets: 0 of 12 had an independent reviewer, and the clean-context rule for payments, migrations and auth is enforced by nothing (F1); the chaos note names suspects that cannot explain half of its measurement (F6) |
| | **Overall (plain mean)** | **4.53** | 4.25 | +0.28 | 4.47 | +0.06 | 27.2 / 6 = 4.533, truncated. The epic's target, 4.73, needed 28.4 points; this pass gives 27.2 |

`README.md` still applies: the trend is measured by findings closed, not by the score. Of the twelve findings of audits 12 and 13, 10 are closed, 2 are closed in part (F8 and F12) and none regressed (section 3).

## 2. Findings, ordered by return on effort

Severity means cost to the project's own method. There is no BLOCKER and no HIGH. "New" means not reported in audits 12 and 13; "carried" names the audit-13 finding it continues.

### F1. The clean-context review for payments, migrations and auth is a rule that no check enforces (Agent discipline, MEDIUM, real problem, new; continues A13-F3 in shape)

`.agents/instructions/agent-project.md:51-53` (FRESCO-1353): a PR whose diff touches payments (`lib/billing/`, `app/api/stripe/`, the reconcile job), a migration (`supabase/migrations/`) or authentication (`app/auth/`, `app/api/auth/`, `lib/auth/`, `proxy.ts`) gets a clean-context review, with the verdict in the `Review:` line of `## Spec compliance`. The check that FRESCO-1348 made required on `main`, `staging` and `dev`, `scripts/check-pr-spec-compliance.ts` (88 lines), passes any `feat` or `fix` PR whose body has a `## Spec compliance` heading and one matrix row. It reads neither the `Review:` line nor the files of the PR.

| `feat` and `fix` PRs, #1149 to #1166 | Count |
|---|---|
| With `## Spec compliance` and a `Review:` line | 12 of 12 |
| `Review:` names an independent reviewer | 0 of 12 |
| "fresh-eyes pass in Solo mode", allowed by `sprint-development/SKILL.md:482` | 7: the five that change the app (#1159, #1160, #1161, #1164, #1165), plus #1155 and #1156 |
| "no separate reviewer run" | 5: #1149 to #1153 (the licence, two repository scripts, a workflow, the check itself) |
| Files in a clean-context path | 0 |

So the record held where a check exists, and every PR complies with S4 as written (`SKILL.md:712` binds PRs "that touch production behavior"). But the new rule has not met a single PR yet, and nothing would stop the first payments or migration PR from merging on an in-session pass. The history says what happens here to a gate that is only written: the Stage 3 record lapsed for 19 PRs in a row (#1121 to #1148) while it was a rule without a check, and held 12 of 12 as soon as one existed. With one maintainer, `require_pr_reviews: 0` and one database shared by every environment, this rule is the last control on the riskiest diffs.

Fix (1 to 2 hours): in the same check, fail a `feat` or `fix` PR without a `Review:` line; when the files of the PR (GitHub API) match the clean-context paths, require the line to carry a fixed marker that names the clean-context reviewer. Prove it with a fixture PR that touches `supabase/migrations/`.

### F2. The `inbucket` exclusion has been a no-op since 2026-08-31, and a test comment repeats the belief (Verification, LOW, real problem, new)

`.github/workflows/pr-check.yml:185` and `:433` start the local stack with `supabase start -x realtime,storage-api,imgproxy,studio,inbucket,logflare,vector`. `SUPABASE_CLI_VERSION` has been `2.109.1` since `6913075a` (2026-08-31, FRESCO-357), and that CLI calls the mail container `mailpit`. The log of run 46909047390 prints, in both `test:db-integration` and `test:e2e`, "WARNING: The following container names are not valid to exclude: inbucket" and lists `mailpit` as valid. The mail container has started in every CI run for three months. `tests/db/guest-email-direct-auth.test.ts:42` explains its gating with "its stack has no inbox (`-x inbucket`)": harmless, because the suite gates on `mailer_autoconfirm`, but the premise is false. `docs/workflows/chaos-experiments.md:18` and `:287` give the same flag, and the 2026-12-02 chaos row lost its first stack start next to that warning. The CI runs answer the row's open question in part: the warning alone does not fail a start, since every CI job starts with it.

Fix (15 minutes): rename the token to `mailpit` in the four places and correct the test comment, or drop it. `audit-process.md` §4 freezes CI optimisation and excluding `mailpit` removes a container, so the choice between the two is the owner's.

### F3. Three finished epics are still open, and a ready card sits in the parked epic (Backlog, LOW, real problem, new)

FRESCO-244 has no open child; FRESCO-469 has one, in `Rechazos`; FRESCO-484 has two, both in `Rechazos`. All three epics are `Listo`. `Rechazos` is where a decision not to do something ends (`definition-of-done.md`, "Decision / deferral" row), so the three are done. Inside the parked epic FRESCO-1261, seven of eight children are `Aplazada` or `Rechazos`; FRESCO-911 ("Puerta de cobro: Vercel Pro, Supabase Pro, alta de autónomo y dictamen legal firmado") is `Listo` while it "is blocked by" FRESCO-1061 and waits on spending the owner has deferred. The cost is small and real: the open-epic list overstates the open scope, and a `Listo` filter offers a card that cannot start.

Fix (5 minutes): close the three epics; move FRESCO-911 to `Aplazada` like its siblings, or say on the card why it stays `Listo`.

### F4. The superseded markdown maps are still named as live (Foundation, LOW, real problem, new)

FRESCO-1274 (2026-11-24) retired the markdown maps: `.context/business/business-feature-map.md:3` opens with "SUPERSEDED (FRESCO-1274, audit 10)" and points at the HTML map of the `business-feature-context` skill. Yet `.agents/instructions/agent-project.md:77` still heads its trigger "Feature map sync: `business-feature-map.md`". On 2026-12-01, `f56972d2` (FRESCO-1333, #1137) wrote its feature-map update to the markdown file only; the HTML caught up a day later in `5a884822` (#1158). `60310180` (FRESCO-1341, #1145) wrote both. `.context/business/domain-glossary.md` carries 8 pointers to `business-data-map.md` §2, and its line 95 says the recipe catalogue has "**1000 rows**"; the hosted table holds 1287 (639 active), read today. Rule 17 asks committed prose to name the source of truth and not its value; that line does both, and the value is stale.

Fix (30 minutes): point the `agent-project.md` section at the HTML map and `/project-context` mode `features`; replace the glossary pointers and drop the count. 22 tracked non-test files still name a markdown map, some on purpose (`cli/lib/context-maps.ts`); sweep the rest when they are next touched.

### F5. Four screen defects closed with no capture, and the definition of done asks for one on every defect (Backlog, LOW, real problem, carried from A13-F8)

The root-cause half of A13-F8 is closed: `jira:closure-evidence` lists defects closed without one (FRESCO-1354, `9aaa20b7`) and printed 0. The capture half is not. 35 `Error` cards were created since 2026-11-24, 35 are `Finalizada`, 21 have an attachment (audit 13: 17 of 33). Of the 14 without one, 10 are data, catalogue-content, security or integration defects whose evidence field holds the query or the reproduction (FRESCO-1304, 1305, 1306, 1317, 1323, 1326, 1330, 1331, 1334, 1335), and 4 are screen defects with no image anywhere in Jira: FRESCO-1318 (a photo), 1320 (a missing budget warning), 1321 (an allergen left marked) and 1346 (the budget amount). The QA cards they cite, QAFRESCO-30, 36 and 37, have no attachment either. `.context/backlog/definition-of-done.md:36` asks for "a screenshot in `evidence`" on every defect, which fits the four and not the ten.

Fix (30 minutes): reword the row (screen defect: a screenshot; data defect: the query and its result; network defect: a HAR), then attach the four captures or accept their absence in a comment.

### F6. The chaos note on `abrir-lista` names three suspects that cannot explain `generar-menu` (Verification, INFO, known to the owner; the analysis is new)

Judged on tracking and content, as the brief asks. The 2026-12-02 row (`docs/workflows/chaos-experiments.md:130-145`) measured, against the 2026-11-24 steady state:

| Flow | 2026-11-24 | 2026-12-02 | Goes through the Edge runtime |
|---|---|---|---|
| `login` | 0.118 to 0.124 s | 0.119 s | no |
| `generar-menu` | 0.064 to 0.072 s (0.25 s on the cold first call) | 0.23 to 0.25 s, in both runs | yes |
| `abrir-lista` | 0.044 to 0.050 s | 0.18 s | yes |
| `marcar-producto` | 0.004 to 0.005 s | 0.005 s | no |

The note flags only `abrir-lista`, about four times slower, and lists FRESCO-1332, 1334 and 1358 as candidates, all of them changes to `generate-shopping-list`. `generar-menu` slowed about 3.5 times in both runs, so not as a cold start, and `generate-meal-plan` has no commit since 2026-11-24. Its `_shared` imports (cors, http, supabase-client, service-role-client, auth, logger, sentry) did not change either: the only `_shared` commit of the period, `9065b54f`, adds `household-servings.ts`, which only `generate-shopping-list` imports. Both flows that go through the Edge runtime slowed by a similar factor and the two that do not stayed flat, so the stronger lead is the runtime itself. The row says its container had exited with code 137 23 hours earlier and that the stack needed a stop and a start.

What is good: the note says "No se ha investigado y no se sabe la causa", keeps the 2 s limit in view (still ten times under it), and is written as an observation, not as a weakness. What is missing: `generar-menu`, and a dated trigger for the next measurement.

Fix (10 minutes for the note, 30 for the measurement): add `generar-menu` to the observation; in the next row, measure `flows` on a warmed runtime and right after a fresh Docker start before bisecting commits.

### F7. The LCP budget has not run since 2026-10-01 (Verification, INFO, new)

`.github/workflows/lcp-budget.yml` runs only by hand; its last run is from 2026-10-01 (success). Since then the landing replaced its video (FRESCO-1203, 2026-11-13) and its menu capture (FRESCO-1322, 2026-11-27). Today's live reading is fine (LCP 468 ms, warm and unthrottled, section 6), but it is not the budget's measurement.

Fix (5 minutes): run it once now, and add it to the standing checks of `audit-process.md`, or schedule it.

### F8. FRESCO-1219 is tracked well, and its rate is inside the new limit (Verification, INFO, known to the owner)

The card now closes on a rate (owner decision 2026-12-01, recorded 2026-12-02): at most 1 relaunch per 50 `PR Check` runs over 14 days, with each failure's cause on the card. Measured today over the last 14 days: 416 runs, 7 relaunched (1 per 59), 16 failed, 1 cancelled. The two flakes of 2026-12-02 are on the card with their run ids (FRESCO-1365), and FRESCO-1366 tracks the `sections.test.tsx` one with its own 14-day criterion. Question for the owner: do the 14 days count from 2026-12-01, when the rule took effect, or as a rolling window? The card does not say.

### F9. Hygiene (INFO)

- **Lint:** 0 errors, 4 warnings, the same count as audits 10 to 13: three `no-explicit-any` in `cli/lib/updater-settings.test.ts` and one unused name (`EdgeErrorBody`) in `components/onboarding/use-generate-meal-plan.test.tsx`.
- **Docs:** `docs:check` passes with one warning: `INSTALLER.md:270` names a script that does not exist, `supabase:types`.
- **Instructions size:** `AGENTS.md` is 23531 bytes, over the 16384-byte target (ceiling 24576), unchanged since audit 13.
- **Map staleness issue:** #1135, opened by the 2026-11-30 run, is still open although `context:stale` gives 0 notices; by design it closes on the next Monday run.
- **e2e wall-clock:** the newest of the 12 green staging runs took 6m39s, over the 6m30s early warning; the one before took 5m19s. One more run over 6m30s fires the ADR-0018 warning.

## 3. Audit 12 and 13 findings, re-checked

Audits 12 and 13 numbered the same twelve findings; this table uses those numbers.

| Finding | State | Card and commit on `main` | Checked today with |
|---|---|---|---|
| F1 licence notice | Closed | FRESCO-1347, `7fb28d08` (#1149) | `git show origin/main:LICENSE`: lines 3 and 4 carry `Copyright (c) 2026 UPEX Galaxy` and `Copyright (c) 2026 Basilio Montes`; `scripts/license-notice.test.ts` asserts both and runs with the unit suite |
| F2 Consum review | Closed | FRESCO-1350, `d1326cf0` (#1150) | ADR-0037, update of 2026-12-01: review dated 2026-12-23, tracked by FRESCO-1344 (due the same day, labelled for both audits); `scripts/check-adrs.ts` warns when the latest review date of an Accepted ADR has passed. The weekly refresh due today at 06:00 UTC had not started at 16:45 UTC; GitHub ran this week's other schedules 11 to 21 hours late |
| F3 Stage 3 record | Closed | FRESCO-1348 `5e7119e3` (#1153); FRESCO-1349 `52266e9c`; FRESCO-1353 `19aaf205` (#1157) | 12 of 12 `feat` and `fix` PRs in the window carry `## Spec compliance` with a `Review:` line; `git:checks verify` lists `spec-compliance` as required on the three branches; `audit-process.md` records the 19 PRs of the gap (3 reviewed after the fact, #1133, #1137 and #1141; 16 accepted). What remains is F1 |
| F4 §5 query | Closed | FRESCO-1351, `35bfe419` (#1152) | the §5 query returns 0; `jira:closure-evidence` prints the count of the same query, 0 |
| F5 advisor invariant | Closed | FRESCO-1356, `adf6a449` (#1151) | query 2 of `supabase-advisor-accepted.md` excludes `recipes` and gives the reason; it returns 0 rows, the definer query returns none, `cron` usage is `false` for both API roles; `hosted-advisor-invariants.yml` runs the queries weekly (one dispatched run so far, success) |
| F6 known defects without a card | Closed | FRESCO-1345 `9f792769` (#1159), FRESCO-1346 `55958cf3` (#1160), FRESCO-1362 `77284941` (#1165) | `lib/menu/budget-warning.ts:27` formats with `formatPrecio`; `bones/menu-page.bones.json` regenerated, with a shell test in `components/__fixtures__/page-shells.test.ts` |
| F7 glossary and data map | Closed | FRESCO-1352 `5a884822` (#1158), FRESCO-1361 `a26a372d`, FRESCO-1360 `7a90b104` (#1162) | the glossary accepts **menú de hoy** (line 119) and has "Sin planificar", the stale list and the child serving (0.7), each with its owning code; `business-data-map.html:423` names `householdServings()`; line 96 says `user_profiles` is live; a parity test compares the two serving copies. New residue: F4 |
| F8 defect close gate | Closed in part | FRESCO-1354, `9aaa20b7` (#1156) | root cause: `jira:closure-evidence` lists defects without one and prints 0. Captures: 21 of 35 (F5) |
| F9 web edit outside the gates | Closed | FRESCO-1355, `a22a26a5` (#1155) | `main-push-staging-gate.yml` fails, and opens an issue, when a `main` SHA has no successful staging `PR Check`; green on the three pushes since it exists (`765e3acd`, `c0f6ebeb`, `9cea0e6a`) |
| F10 chaos set | Closed | FRESCO-1357: `c2f69e34`, `8716ea8d`, `9cea0e6a` | the 2026-12-02 row (week 2026-W49) ran `flows`, the four faults and `chaos:stripe-stall`; §6 says what an off-cycle pass does; the FRESCO-1285 wording is fixed. Its content: F6 |
| F11 FRESCO-1219 criterion | Closed | owner decision 2026-12-01, written on the card 2026-12-02 | the card closes on a rate; measured in F8 |
| F12 hygiene | Closed in part | FRESCO-1363 `95153842`, FRESCO-1353 `2dde08af` | maps: 0 notices; log rotated (16 entries, archive listed in its header); the design-set deviation is written in `agent-project.md`. Still open: the 4 lint warnings and the size of `AGENTS.md` |

Also in the epic, without an audit finding behind it: FRESCO-1358 (`264d5d63`, #1161) fixed a stale-list flag that a refresh could lose, found while remediating; FRESCO-1359 settled the wording of the household hint; FRESCO-1364 formatted the chaos registry; FRESCO-1365 recorded two flakes.

### Standing checks the process asks every pass to repeat

| Check | Result today | Trend |
|---|---|---|
| §2 query (open cards without an epic) | **0** | 0 in audits 11 and 13 |
| §5 query (closing criterion, created since 11-24) | **0** | 8 in audit 13, 0 in audit 11 |
| `bun run ci:e2e-wallclock` (last 12 green staging runs, all on 12-02) | mean **5m45s**, max **6m39s**; two runs over 6m30s, never two in a row, so ADR-0018 has not fired | audit 13: 5m48s and 6m38s; audit 11: 5m49s and 6m32s. Mean flat, maximum up 1 s |
| `bun run jira:closure-evidence` | 77 closed in 7 days; 0 without a comment, 0 defects without an epic or a link, 0 defects without a root cause, 0 cards without a closing criterion | audit 13: 68, 0, 0; the last two lines are new |
| Chaos (§6) | row of 2026-12-02, same week: hypotheses held; `stripe-stall` gives up at 16.5 s | audit 13: `stripe-stall` only. Content in F6 |
| `bun run qa:manual-stale` | 59 manual scenarios: 55 guarded by a test, 4 verified within 42 days, 0 expired, 0 undated, 0 broken guards | unchanged |
| `bun run qa:stripe-portal` | all checks pass, **test mode** only | unchanged |
| `bun run context:stale` | 0 notices; maps dated 2026-12-02 | 4 in audit 13 |
| `bun run test` | 8058 tests in 611 files: **7288 pass, 770 skip, 0 fail**, 81.6 s | audit 13: 7979, 7209, 770, 0. The skips are the DB-integration suite, which its own CI job runs |
| `bun run types:check` | clean | |
| `bun run lint:check` | 0 errors, 4 warnings | unchanged |
| Coverage (CI on `9cea0e6a`) | functions 93.83 % (floor 93.00), lines 96.53 % (96.00), honest lines 94.12 % (92.50) | not read in audit 13 |
| `adr:check`, `cycles:check`, `knip:check` | 71 ADRs, index complete, no stale Proposed; 498 files, no cycle; clean | 71; 498 |
| `git:checks verify`, `git:policy verify` | six declared checks required on `main`, `staging` and `dev`; 0 drift; force-push and deletion blocked by the classic protection; `enforce_admins` off (accepted divergence) | five checks in audit 13; `spec-compliance` added |
| `PR Check`, last 14 days | 416 runs: 7 relaunched, 16 failed, 1 cancelled | F8 |
| Pushes to `main` since 2026-12-01 | 8 of 8 from a SHA with a green staging `PR Check`; the gate workflow green on the last 3; latest production deployment `c0f6ebeb`, with a green post-deploy smoke; the three later SHAs skipped by `scripts/vercel-ignore-build.sh` (tests and docs only) | audit 13: 19 of 20 deployments |
| Hosted security advisor | 28 WARN and 17 INFO, all inside the four accepted families; the invariant queries return no rows | 28 and 17 in audit 13, with one invariant row (A13-F5) |
| Scheduled workflows, last 8 days | the daily ones ran 7 times each, 18 to 21 hours late; the Monday ones once, 11 to 13 hours late; the hourly heartbeat 18 times, the 5-minute uptime probe 20 times | both monitor headers say GitHub schedules are best-effort (FRESCO-951) and name an external monitor as primary (blind spot) |

## 4. Known items, judged by how they are tracked

| Item | Tracking | Verdict |
|---|---|---|
| PR #1127 and FRESCO-1327 | PR open and mergeable (6 checks green, 2 skipped, 1 status context), last updated 2026-12-01; card `WIP` under FRESCO-867; the waits (images, an unapplied migration) are named in the log; the card has no link or due date for them | Good |
| FRESCO-1219 | `WIP`; criterion on a rate since 2026-12-01; every recurrence commented with run id and cause, the two of 2026-12-02 included | Good; when the 14 days start is not written (F8) |
| FRESCO-1366 | `Merged`; fix `9a0fc918` (#1166) on `main`; closes after 14 days without another `sections.test.tsx` failure; linked to FRESCO-1219 | Good |
| FRESCO-1344 | `Listo`, due 2026-12-23, labelled for both audits; ADR-0037 names it; `adr:check` warns if the date passes | Good |
| FRESCO-1245 | `Listo`; a dated comment for each batch, the last one today (16 icons applied); the 2026-11-30 comment names what is left and that it waits on the Cloudflare daily quota | Good |
| `abrir-lista` four times slower | an observation in the 2026-12-02 row, with no card by design | Honest and incomplete: it misses `generar-menu` and the runtime lead (F6) |

## 5. What the evidence supports

Measured or quoted, not general praise.

- **The remediation closed what it said it would, mostly with machines.** 19 of 19 children `Finalizada`, and for most findings a check now holds the line instead of a promise: a test for the licence, an `adr:check` warning for review dates, a required PR check for the review record, the §5 query and root causes inside `jira:closure-evidence`, a weekly workflow for the advisor invariants, a workflow on every push to `main`.
- **Every change is traceable.** 28 of 28 first-parent commits conventional and keyed; 27 of 28 with both trailers, the 28th made by a workflow; 18 of 18 code commits through a squash-merged PR; the 10 direct commits touch only paths the docs policy allows. No AI attribution line in the history, and no `Claude-Session` trailer since 2026-10-15.
- **Every fix ships its test.** 12 of 12 `fix` and `feat` commits in the window change a test file in the same PR. The `Review:` line of #1149 says its test "was proven to fail without the fix".
- **The log owns its mistakes.** The release entry of 2026-12-02 has a paragraph headed "Dos errores míos corregidos en el camino" (the `coalesce` flaw and a missing `Relates` link). The chaos note writes "No se ha investigado y no se sabe la causa" instead of guessing.
- **The release gate held.** 8 of 8 pushes to `main` since 2026-12-01 came from a SHA with a green staging `PR Check`; the gate workflow confirmed the last three; the production deployment of `c0f6ebeb` got a green smoke; three later commits that changed only tests and docs were not deployed at all.
- **Defects close with their cause.** 35 of 35 defects created since 2026-11-24 closed with a root cause and a comment. FRESCO-1346 carries steps, expected and actual result, evidence, severity, root cause and the test that catches it.
- **Hosted security keeps its accepted shape.** 28 WARN and 17 INFO, all in the four families that `supabase-advisor-accepted.md` explains; its queries return no rows; `cron` is unreachable for both API roles.
- **Secrets stay out.** No `.env` file was ever committed; the only token-shaped strings in tracked files are the public local-demo Supabase keys in `scripts/seed-e2e-users.ts`, commented as such.

## 6. Live surface

Anonymous and read-only on `fresco-pre`, one browser session run from the scratch directory and closed at the end. `fresco-pre` serves the staging preview of `c0f6ebeb` (deployment created 2026-12-02 14:55 CET); the three later commits change only tests and docs.

- **`/` at 390 and 1440 px.** `lang="es"`, one `h1`, headings in order, 20 of 20 images with `alt`, no horizontal overflow at either width. 3 of 33 targets are under 44 px; the only two under 24 px are the skip link (1×1 until focused) and the "Política de privacidad" link inside the consent sentence of the waitlist form (124×15), both exempt under WCAG 2.5.8. Console: 0 errors, 0 warnings. TTFB 104 ms, DOM ready 380 ms, load 902 ms, LCP 468 ms on the `h1`, CLS 0 (warm, unthrottled Chrome, not a field figure); 44.6 KB transferred, 452 KB decoded.
- **Server time, cold and warm.** `curl` on `/`: 2.10 s to first byte on the first request, 0.21 to 0.31 s after it. `cache-control: private, no-store`, the documented price of the nonce CSP (FRESCO-386).
- **Headers.** CSP with a per-request nonce and `strict-dynamic`, `frame-ancestors 'none'`; HSTS with `preload`; `X-Frame-Options: DENY`; `nosniff`; referrer and permissions policies.
- **`/login` at 390 px.** One `h1` ("Inicia sesión"); email and password labelled, with `autocomplete` set to `email` and `current-password`; fields and buttons at least 44 px. The 4 console errors come from the Cloudflare Turnstile iframe.
- **Redirects, health, indexing.** `/recipes` answers 307 to `/login?next=%2Frecipes`; `/menu` to `/login`, without `next`, as in audit 13. `/api/health` answers 200 in 1.13 s. Staging stays out of search engines: `robots.txt` disallows everything, `noindex, nofollow`, empty sitemap.

## 7. Blind spots

- **The authenticated app was not exercised:** no login, by brief. The household editor, the stale-list banner and the skeleton changes of this window are unmeasured live.
- **Chaos** was judged from its registry row; nothing was re-run.
- **Production (`fresco-pro`)** was not measured, by brief; its deployment and smoke were read from GitHub.
- **The external uptime monitor** that both monitor workflows call primary was not reachable (owner's account), so how well production is watched rests on those headers and on GitHub runs.
- **Review inside a session** leaves only the `Review:` line; other sessions' transcripts were not opened (F1).
- **Screenshots kept outside Jira** (the `fresco-qa` repository, local files) were not looked at (F5).
- **Test quality** was counted and its coverage read; no mutation run, and `qa:manual-stale` checks that a guard file exists, not that it guards its scenario.
- **Hosted settings:** the security advisor and its queries, the branch protection, the repository merge settings and the Vercel deployments were read; not the performance advisor, the Auth settings or the Vercel project settings.
- **Live timings** are single unthrottled readings.
- **Blindness to audits 12 and 13 was partial** (section 0): their axis scores and the shape of their findings were visible before scoring.

## 8. Reconciliation with audits 12 and 13

The six scores were fixed at 16:43:56 UTC. Then the English report of audit 13 was read in full, and the parts of audit 12 that differ from it (its comparability note, F1, F7 and F11). Every finding of both was re-checked with this pass's own commands (section 3); none is disputed on facts, none regressed.

**Score changes after the read,** each one for something this pass verified itself:

- Backlog 4.4 to **4.3**: F5. After reading A13-F8, this pass counted the attachments itself: 21 of 35, with 4 screen defects that have no capture in Jira nor on their QA cards.
- Agent discipline 4.2 to **4.3**: the blind score counted the five "no separate reviewer run" PRs against the axis. Read in full, they touch the licence, two repository scripts, a workflow and the check itself; `SKILL.md:712` binds PRs that touch production behaviour, and `SKILL.md:482` allows a fresh-eyes pass in Solo. All 12 comply with the rule as written; F1 keeps what does not hold.
- Foundation, Traceability, Architecture and Verification unchanged. The blind mean was also 4.53 (27.2 / 6): the two changes cancel out.

| Axis | Audit 14 | Audit 13 | Δ | What explains the difference |
|---|---|---|---|---|
| Foundation | 4.5 | 3.8 | +0.7 | A13-F1 (about -0.3 in audit 13), A13-F2 and A13-F7 are closed, two of them with a mechanical guard; F4 is smaller than any of them |
| Backlog | 4.3 | 4.0 | +0.3 | A13-F4 and A13-F6 closed, A13-F8 half closed; F3 and F5 are hygiene |
| Traceability | 4.8 | 4.6 | +0.2 | A13-F9 closed by a workflow; no web edit and no unkeyed commit in the window |
| Architecture | 4.6 | 4.5 | +0.1 | A13-F5 closed; it was the offset audit 13 kept against the Stripe fix. Audit 12 had already given 4.6 |
| Verification | 4.7 | 4.7 | 0 | A13-F10 closed, but F2 and F7 are new, and the newest e2e run sits over the warning line |
| Agent discipline | 4.3 | 3.9 | +0.4 | A13-F3 closed by a required check, and the belief behind A13-F1 corrected in the log. Still 0 independent reviews (F1), one stale instruction followed (F4), one incomplete analysis (F6). Audit 11 could cite an independent review that caught a bug before merge (#1064), so the axis stays under its 4.4 |
| **Overall** | **4.53** | **4.25** | **+0.28** | |

Audit 12 (Sonnet 5.5, `high`) weighed the licence under Agent discipline and gave Foundation 4.3 and Architecture 4.6; its F11 asked whether FRESCO-1219's window was reachable and suggested the rate the owner then chose. None of that changes a score here.

## 9. Suggested order of work (not a plan, no cards created)

1. **F1:** make the clean-context rule mechanical before the first payments or migration PR meets it.
2. **F2 and F3:** twenty minutes together; F2 needs the owner's word on the §4 freeze.
3. **F4 and F5:** one documentation pass: the map pointers, the glossary count, the defect-evidence row.
4. **F6 and F7:** at the next chaos row and before the next regular pass (around 2026-12-23).
5. **F8:** one line on FRESCO-1219 saying when its 14 days start.
