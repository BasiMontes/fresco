# Audit 13 - project maturity pass (agentic-audit, subject=dev, lens=internal)

Date: 2026-12-01. Target: this repository at `857a0f1f` (`main`, `staging` and `dev` level, confirmed with git before measuring). Rubric: `agentic-audit v1`, `references/rubric-dev.md`, the same local copy of the skill as audits 9 to 12 (file dated 2026-11-22). Model: `claude-opus-5-5`, effort `max`, both read from this session (the model id in the session header and the output of `/effort max`); run inline, no subagents. Re-audit of audit 11 (2026-11-24, `3809de78`, 4.47/5) and second opinion on audit 12 (same commit, 4.35/5).

## 0. What this pass is, and what it is not

Same scope as audits 9 to 12: process maturity against the agentic-dev architecture, on six axes. It is not a security, payments, allergen or privacy audit, although it re-read the hosted Supabase security advisor.

**Why this pass exists.** Audit 12 ran on `claude-sonnet-5-5` at `high`, not on the Opus its launch line asked for (its own Comparability paragraph); audits 9 to 11 ran on Opus 5.5. This pass measures the same commit on Opus 5.5 at `max`, so that its scores compare with audit 11 and audit 12's findings get an independent second opinion.

**Cadence.** Off-cycle by explicit owner decision (2026-12-01): the second pass of the day on the same commit, seven days after audit 11. The next regular pass still counts from audit 10 (around 2026-12-23). **No remediation epic is open:** FRESCO-1287 is `Finalizada` and its 8 children (FRESCO-1288 to 1295) are 8 of 8 `Finalizada` (Jira, read today). FRESCO-1261 is `Listo`, but it is the parked epic for blocked work, not a remediation epic. Audit 12's findings have no epic yet. The window holds 108 first-parent commits (2026-11-24 23:36 to 2026-12-01 16:46) plus one side commit, and 65 merged pull requests (#1079 to #1148, all into `staging`).

**Blind order.** Before scoring, this pass had seen of audit 12: the line in the session's memory index ("4.35 ... HIGH: UPEX copyright line is gone from LICENSE on main, review record stops after #1119"), the start of its Engram summary, and lines 3, 9, 11 and 13 of its report (target, model, cadence, comparability, conflict of interest), read to answer the model question. F1 and F3 below were primed by that memory line; both were measured with this pass's own commands before scoring. The six scores were written to a scratch file at 20:14 CET, before the report was opened; section 8 names every change made after.

**Conflict of interest.** The auditor is the same agent family that wrote much of this repository. 107 of 107 non-bot first-parent commits in the window carry the `Worktree:` and `Session:` trailers of an agent session; the one human commit is the web edit `1cfac440` (F1, F9). None was written in this session.

**Constraints set by the brief.** Read-only on the repository; the only files written are in this folder. No login on any deployed environment, no local dev server, no local Supabase stack.

## 1. Scores

| # | Axis | Audit 13 | Audit 11 | Δ | Audit 12 | Why it moved |
|---|---|---|---|---|---|---|
| 1 | Foundation | **3.8** | 4.4 | -0.6 | 4.3 | The data map is current against migrations (A11-F6 closed); 71 ADRs, index complete. But the upstream MIT notice is gone from `LICENSE` on a public repository (F1), the Consum risk acceptance lapsed while its weekly refresh keeps running (F2), and the glossary and the data map lag the product (F7) |
| 2 | Backlog | **4.0** | 4.2 | -0.2 | 4.0 | 0 open cards without an epic; 33 defects typed `Error`, 33 of 33 with severity and type; story criteria testable (three read). But the §5 check returns 8, five of them with no criterion the sync can read (F4); root cause 30 of 33 and attachments 17 of 33 (F8); two known defects without a card (F6) |
| 3 | Traceability | **4.6** | 4.7 | -0.1 | 4.6 | 108 of 108 first-parent commits conventional, 52 of 52 code commits with key and PR, 107 of 107 non-bot commits with both trailers, 43 direct commits all inside the docs policy, 19 of 20 production deployments from a green staging SHA. The twentieth is a web edit on `main` (F9) |
| 4 | Architecture | **4.5** | 4.5 | 0 | 4.6 | The 241 s Stripe wait is gone (16.5 s measured today); 498 files, no cycle; no import from `lib/` into `components/` or `app/`; no raw colour added. Offset: one accepted-advisor invariant now returns a row (F5) |
| 5 | Verification | **4.7** | 4.6 | +0.1 | 4.7 | 7979 tests, 0 fail; types clean; 59 of 59 manual scenarios guaranteed (A11-F5 closed); flake failures counted (A11-F2 closed); 39 of 39 fix commits ship a test; 20 of 20 production smokes green. The pre-pass chaos set was not run (F10) |
| 6 | Agent discipline | **3.9** | 4.4 | -0.5 | 3.9 | The log says what was not verified, and the chaos registry discarded a contaminated run. But 0 of 19 `feat` and `fix` PRs since #1120 carry the Stage 3 record that rule S4 says gates the merge (F3), and the pre-audit cleanup recorded the licence line as protected without reading `main` (F1) |
| | **Overall (plain mean)** | **4.25** | 4.47 | -0.22 | 4.35 | 25.5 / 6 = 4.25 exactly. Audit 11 is 4.4667, published as 4.47 |

`README.md` still applies: the trend is measured by findings closed, not by the score. On that measure all 9 audit-11 findings are closed; F8 is closed in text, and its execution is F10 (section 3).

## 2. Findings, ordered by return on effort

Severity means cost to the project's own method. There is no BLOCKER. "New" means it was not there, or not reported, in audit 11; each finding also names its audit-12 counterpart.

### F1. The upstream copyright notice is gone from `LICENSE` on the public `main` (Foundation, HIGH, real problem, new; audit 12 F1)

`git show origin/main:LICENSE` carries one notice: `Copyright (c) 2026 Basilio Montes`. The repository started as `62715337` ("initial commit from agentic-dev-boilerplate", 2026-07-24) with `Copyright (c) 2026 UPEX Galaxy`. #1090 (`87ef03ea`, 2026-11-25) added the owner's line under it, which is the right form. On 2026-11-27 two identical GitHub web edits on the same parent `08dda5d6`, 21 seconds apart, deleted the UPEX line: `9c7c1fdc` (10:32:23, branch `BasiMontes-patch-1`) and `1cfac440` (10:32:44, straight on `main`; its message: "Updated copyright holder from 'UPEX Galaxy' to 'Basilio Montes'"). #1113 merged `1cfac440` into `staging`; its body says the edit was "confirmed by the owner on 2026-11-27".

The repository is public (`gh repo view`: `PUBLIC`) and still ships upstream code (116 tracked files under `cli/` alone, kept in step by `bun run up`). The licence's one condition: "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software."

The agent side, weighed under Agent discipline: handoff 08 line 64 (gitignored) records deleting `BasiMontes-patch-1` because "it removed the `UPEX Galaxy` copyright line, which MIT requires keeping", and `.context/bitacora.md:262` logs the deletion. The identical change had been on `main` for four days. The destination was not read (`AGENTS.md` rule 16).

Fix (10 minutes): a pull request that restores the UPEX Galaxy line above the owner's line, and a log entry that corrects line 262. If UPEX Galaxy granted other terms in writing, record that permission in the repository instead. Question for the owner: was the removal meant, and on what basis? This is not legal advice.

### F2. The Consum risk acceptance lapsed 25 days ago while its weekly refresh keeps running (Foundation, MEDIUM, real problem, new; audit 12 F2)

`.context/ADR/ADR-0037-consum-catalog-risk-accepted.md:63`: "Review date. 2026-11-06". Line 75: "passed without a recorded review. A new date is the founder's to set; it is not set here." It is still not set, and no open card holds it (a Jira search for `ADR-0037` lists five cards, all `Finalizada`). Meanwhile `.github/workflows/refresh-consum-catalog.yml:29` runs `cron: '0 6 * * 3'`, every Wednesday, next on 2026-12-02. The log noticed it twice on 2026-11-30 ("pasó sin revisión", "sin fecha") and nothing was scheduled. The risk accepted is third-party catalogue data without written consent.

Fix (15 minutes): the founder sets a new date or revokes; a dated update in the ADR; a card under an open epic.

### F3. No `feat` or `fix` PR since #1120 carries the Stage 3 review record (Agent discipline, HIGH, real problem, new; audit 12 F3)

`.agents/skills/sprint-development/SKILL.md:693`, rule S4: "NEVER bypass code review on a PR that touches production behavior. Review checklist + Spec Compliance Matrix gate the merge." Line 473 calls the matrix the "required output of Stage 3".

| `feat` and `fix` PRs | With a review section or matrix (body or comment) |
|---|---|
| #1079 to #1119 | 23 of 28 (the body heading is `## Spec compliance`) |
| #1120 to #1148 | **0 of 19** |

The 19: #1121, 1123, 1124, 1125, 1126, 1128, 1129, 1130, 1132, 1133, 1136, 1137, 1141, 1142, 1144, 1145, 1146, 1147, 1148. No other durable home was found: no compliance-matrix file under `.context/`, no PR template, 0 GitHub reviews, the only PR comment is the Vercel bot, no review wording in the Jira comments of six of their cards (FRESCO-1303, 1333, 1335, 1338, 1340, 1342), and the archived session file of FRESCO-1335 stops at its Stage 1 entry (`progress.md`, 13 lines). The set includes the Stripe webhook retry (#1141), the household editor with a migration on the shared database (#1137) and the child serving rule (#1133).

This proves that no durable record exists, not that nobody reviewed inside a session. With one maintainer, `require_pr_reviews: 0` and agent sessions merging their own work, the record is the only evidence the gate ran. Audit 11 could quote an independent review that caught a real bug before merge (#1064); this window has nothing comparable after #1119.

Fix (1 to 2 hours): restore the record and add a pull-request check that fails a `feat` or `fix` PR without a review section, or write a dated owner decision that drops or slims S4 (for example for Solo mode and token cost) and update the skill and `definition-of-done.md` with it. Question for the owner: deliberate or lost?

### F4. The closing-criterion check that must return 0 returns 8, and five of those cards have no criterion the sync can read (Backlog, MEDIUM, real problem, new; audit 12 F4)

`audit-process.md` §5 query, run today with `acli`: **8** (audit 11: 0). All 8 are `Finalizada` and were created on 2026-11-30 or 12-01. Read one by one:

| Cards | Heading in the description | Read by `sync-jira-issues.ts` |
|---|---|---|
| FRESCO-1328, 1329, 1330 | none; defect template only (Resumen, Pasos, Resultado esperado) | no |
| FRESCO-1333, 1334 | `Criterios de aceptación (propuesta)` | no |
| FRESCO-1332, 1336, 1337 | `Criterios de aceptación` or `Criterio de aceptación` | yes, as a synonym |

`scripts/sync-jira-issues.ts:1417` (`CLOSING_CRITERIA_HEADING`) accepts the synonym only when the heading ends there, so "(propuesta)" breaks it. Five of eight cards closed with no criterion the project's own parser reads, two of them on criteria still labelled a proposal. `jira:closure-evidence` printed 0 and 0 because it does not run §5.

Fix (1 hour): add the section to the five cards; make `jira:closure-evidence` run the §5 query and exit 1, so an audit is not the first to find it.

### F5. An accepted-advisor invariant returns a row (Architecture, LOW, real problem, new; audit 12 F5)

`docs/workflows/supabase-advisor-accepted.md:8`: a family is accepted only while its query returns no rows, and a row is a regression. Query 2 (lines 31 to 36), run read-only today, returns `recipes.Recetas públicas para lectura` (`{authenticated}`, `SELECT`, `using (true)`). Cause: migration `20261126210000_recipes_anon_reads_active_only.sql` (FRESCO-1315, #1102) gave `anon` an active-only policy and kept the whole catalogue for signed-in users because "menus already generated point at recipes retired since". The decision is deliberate and documented in the migration, and the table holds no personal data; the page's reason (line 27) and its query were not updated, so the invariant has failed for five days. Advisor today: 28 WARN (audit 11: 27) and 17 INFO, all inside the four families; the definer and no-policy queries return no rows, and the `cron` check returns `false` for both API roles.

Fix (10 minutes): exclude `recipes` in query 2 and add the reason to line 27.

### F6. Two known defects live only in the log and a handoff (Backlog, LOW, known to the owner; audit 12 F6)

Judged on tracking only, as the brief asks. The stale `/menu` loading skeleton: `bones/menu-page.bones.json` was last committed on 2026-09-08 (`05c6645a`), before #1145 removed a card and #1148 changed the spacing; it is a "Siguiente" line of the log. The budget message: `lib/menu/budget-warning.ts:25` builds `${exceso.toFixed(2)}€`, so it prints a dot where the shared `formatPrecio` (`lib/utils.ts:60`, FRESCO-819) prints a comma; it is only in handoff 08, which is gitignored. The owner's standing rule is that real work gets a card.

Fix (10 minutes): one card each under an open epic.

### F7. The glossary and the data map lag the product (Foundation, LOW, real problem, new; audit 12 F7 covers the serving rule)

The rubric's sharpest test fails in one place: `.context/business/domain-glossary.md:112` says a single day's meals "is not given its own term" and tells the reader not to invent "daily menu", while the home header says "Tu menú de hoy, listo." (`components/menu/menu-header.tsx:17`) and cards and the tour use "Tu menú de hoy". Line 96 still calls `user_profiles` "Designed, not yet live". The glossary (last commit 2026-11-23) has no entry for the three concepts this window added: "Sin planificar" (FRESCO-1312), the stale shopping list (FRESCO-1333, 1337) and the child serving, 0.7 of an adult (FRESCO-1332). `business-data-map.html:423` still says consolidation "scales by household size over `meta.raciones`". `context:stale` calls the data map current because it follows migrations, and this drift came with none.

Fix (30 minutes): glossary entries for the three concepts; accept "menú de hoy" as a term or change the copy; the data-map sentence.

### F8. The defect close gate is met in part (Backlog, LOW, real problem, new; audit 12 F8)

33 `Error` cards created since 2026-11-24, all `Finalizada`. Severity 33 of 33, error type 33 of 33, evidence field 33 of 33, root cause **30 of 33** (missing on FRESCO-1300, 1302, 1337), an attachment **17 of 33**. For screen defects the evidence field names PNG files in "repo fresco-qa, local" (FRESCO-1328, 1337) and nothing is attached. `definition-of-done.md:36` asks for the root cause at close and a screenshot in the evidence. `scripts/check-closure-evidence.ts:109` fetches summary, type, comments, parent and links only. What holds: 39 of 39 `fix` commits in the window ship a test file in the same PR, as the same row of the definition of done requires.

Fix (1 hour): set the three root causes, attach the captures, and add the root cause to `jira:closure-evidence`.

### F9. A web edit reached `main` and production outside every gate (Traceability, LOW, real problem, new; audit 12 F9)

`1cfac440` has no conventional subject, no key, no PR and no trailers. Its production deployment was created at 2026-11-27 09:34Z and no staging `PR Check` exists for that SHA; the other 19 production deployments of the window had a green one, and all 20 got a green post-deploy smoke. It also broke the fast-forward mirror, so #1113 (`ca738662`, parents `c4a63878` and `1cfac440`) is a merge commit in a repository that allows only squash merges (`mergeCommitAllowed: false` today); its body explains why. `accepted_divergences` in `.agents/project.yaml` already says that "a hand-typed `git push origin main` is not blocked"; a web edit is the same hole. The content was a licence line, so no code reached users untested.

Fix (1 hour): a workflow on push to `main` that fails, and opens an issue, when the SHA has no successful staging `PR Check`.

### F10. The pre-pass chaos set was not run this week (Verification, LOW, carried in shape from A11-F8; audit 12 F10)

`docs/workflows/chaos-experiments.md:349-356` asks, before each pass, for `flows` with exit 0, the four infrastructure faults, `chaos:stripe-stall` and a new dated row. The rows dated 2026-12-01 cover FRESCO-1286's fake Stripe (S1e to S1h, S2a and S2b, the `webhook-db-drop` re-run), hypothesis first: good work, but not that set. The last `flows` row is from 2026-11-24 and the fault rows from 2026-11-22 and 11-24. `audit-process.md` §6: older or missing is a finding. This pass ran the stack-free part: `chaos:stripe-stall` gave up after **16.5 s** with 2 connections (registry 16.6 s, audit 11 241.0 s). Line 355 still words the limit as one FRESCO-1285 "will agree", though FRESCO-1285 set it (8 s, 1 retry).

Fix (30 to 60 minutes): run the set before the next regular pass, or write in §6 that an off-cycle pass skips it; fix the wording of line 355.

### F11. FRESCO-1219 is tracked well, and its earliest close date moved (Verification, INFO, known to the owner; audit 12 F11)

All three recurrences of the window are commented with run ids and causes read from the logs: 11-30 `f307a52c` (failed, not relaunched), 11-30 `24f65996` (relaunched; Kong answered 502 on `jsonb_set_comprado`) and 12-01 `faa08d1f` (relaunched; `Bus error` while starting local Supabase). Staging push `PR Check`: 100 runs, 96 of 99 completed runs green on the first attempt, 1 failure, 1 cancelled. The criterion asks for 14 days with no relaunch, so the 12-01 relaunch moves the earliest close to 2026-12-15; the card does not say so. Audit 12 asked whether that window is reachable at this rate; the question stands.

### F12. Hygiene (INFO)

- **Lint:** 0 errors, 4 warnings, the same four as audits 10 to 12.
- **Business maps:** `context:stale` gives 4 notices: the feature map (2026-11-25) has 10 commits in `app/` and 2 in Edge Functions after it; the API map (2026-11-23), 2 and 2.
- **Instructions size:** `instructions:check` passes with `AGENTS.md` at 23531 bytes over the 16384-byte target (ceiling 24576).
- **Design set:** handoff 08 line 66 records that the UI cards of 2026-12-01 loaded only `frontend-design`, not the design set `AGENTS.md` rule 14 asks for, "a gap against the project rule". It lives only in that gitignored file.
- **Log rotation:** `.context/bitacora.md` holds 48 entries; rotation is due past 50.

## 3. Audit 11 findings, re-checked

| Audit 11 | State | Checked today with |
|---|---|---|
| F1 chaos defects typed `Tarea` | Closed | FRESCO-1283 and 1284 are `Error`; step 4 and 5 of "Cómo añadir un experimento" require the type and a re-run; E1 re-run row dated 11-25; the next chaos weakness, FRESCO-1335, was typed `Error` and closed with a re-run row on 12-01 |
| F2 flake counts relaunches | Closed | FRESCO-1219 records a failure that was not relaunched (`f307a52c`) |
| F3 portal and links | Closed | 1283, 1284 and 1285 link to FRESCO-1251; the portal button aborts at 20 s (`components/profile/manage-subscription-button.tsx:31`) |
| F4 override trail | Closed, not exercised | `scripts/git-promote.ts` writes `promote-override/*` tags; none on `origin`, so no override in the window |
| F5 manual scenarios | Closed | `qa:manual-stale`: 55 guarded by a test, 4 verified under 42 days, 0 expired |
| F6 data map | Closed against migrations | content drift in F7 |
| F7 PostHog check | Closed, criterion rewritten | FRESCO-1289, 2026-11-25: PostHog EU answered 200 to `captureServerEvent` on `posthog-node` 6; the rewrite is owner-approved and gives its reason |
| F8 chaos and read-only passes | Answered in text | §6 rewritten; not executed this week (F10) |
| F9 cadence | Closed | `README.md` row for audit 11 |

### Standing checks the process asks every pass to repeat

| Check | Result today | Trend |
|---|---|---|
| §2 query (open cards without an epic) | **0** | 0 in audit 11 |
| §5 query (closing criterion, created since 11-24) | **8** | 0 in audit 11 (F4) |
| `bun run ci:e2e-wallclock` (last 12 green staging runs, all on 12-01) | mean **5m48s**, max **6m38s**; one run over 6m30s, never two in a row, so the ADR-0018 trigger has not fired | audit 11: 5m49s and 6m32s. Mean flat, maximum up 6 s |
| `bun run jira:closure-evidence` | 68 closed in 7 days, 0 without a comment, 0 defects without an epic or a link | 61, 0, 0; it does not look at root cause or §5 (F4, F8) |
| Chaos (§6) | `stripe-stall` only: 16.5 s, 2 connections | 241.0 s in audit 11 (F10) |
| `bun run qa:manual-stale` | 59 of 59 guaranteed, 0 expired, 0 undated, 0 broken guard | 1 of 59 current in audit 11 |
| `bun run qa:stripe-portal` | 3 of 3 checks pass, **test mode** only | |
| `bun run context:stale` | 4 notices (F12) | |
| `bun run test` | 7979 tests in 605 files: **7209 pass, 770 skip, 0 fail**, 84 s | 7563, 6819 pass, 744 skip. The skips are the DB-integration suite, which its own CI job runs |
| `bun run types:check` | clean | |
| `bun run lint:check` | 0 errors, 4 warnings | unchanged |
| `adr:check`, `cycles:check` | 71 ADRs, index complete; 498 files, no cycle | 71; 485 |
| `git:checks verify`, `git:policy verify` | the five declared checks required on `main`, `staging` and `dev`; 0 drift; force-push and deletion blocked by the classic protection | unchanged |
| Staging push `PR Check` since audit 11 | 100 runs: 98 green (2 of them after a relaunch), 1 red, 1 cancelled | F11 |
| Production deployments since audit 11 | 20: 19 from a SHA with a green staging `PR Check`, 20 with a green post-deploy smoke, 0 overrides | F9 |

## 4. Known items, judged by how they are tracked

| Item | Tracking | Verdict |
|---|---|---|
| PR #1127 and FRESCO-1327 | PR open and mergeable (6 checks green, 2 skipped, 1 pending); card `WIP`; the log names the image it waits for and its unapplied migration | Good |
| FRESCO-1219 | `WIP`; every recurrence commented with run id and cause | Good; the earliest close date is stale (F11) |
| Stale `/menu` skeleton | one log line | No card (F6) |
| Budget message cents | gitignored handoff only | No card (F6) |

## 5. What the evidence supports

Measured or quoted, not general praise.

- **Every change is traceable.** 108 of 108 first-parent commits conventional; 52 of 52 `feat`, `fix`, `refactor`, `perf` and `test` commits carry a `FRESCO-` key and a `(#PR)`; 107 of 107 non-bot commits carry both trailers; no AI attribution; the 43 commits without a PR touch only paths the docs policy allows; median 2 files per commit, maximum 25.
- **Every fix ships its test.** 39 of 39 `fix` commits in the window change a test file in the same PR.
- **The release gate held for code.** 19 of 20 production deployments came from a SHA whose staging `PR Check` passed, 20 of 20 got a green post-deploy smoke, and no promotion was forced.
- **Chaos found a payment bug and closed it the same day.** S2b, hypothesis written first, showed the webhook answering `200` with the database stopping; FRESCO-1335 was typed `Error`, fixed in #1141 with a test, and re-run in a dated row. The registry also throws away a contaminated run and says why: "**Pasada descartada:** la primera ejecución de S2a no vale. El Stripe falso firmaba con el `STRIPE_WEBHOOK_SECRET_DEV` que exportaba la terminal".
- **The log says what was not seen.** FRESCO-1333: "el retest no fue independiente. Sin probar: conservar productos añadidos desde sugerencias". FRESCO-1337's last comment corrects its own previous one: "La pantalla se verificó en fresco-pre con el mismo commit; en producción no se miró."
- **Story criteria are testable.** FRESCO-1342: "En una ventana de 1280 × 687, con menú, se ve entero el título «Últimas recetas añadidas» sin hacer scroll." A failing test can be written from it without asking a question; the same holds for FRESCO-1339 and 1340.
- **The shape holds.** No import from `lib/` into `components/` or `app/`, none from `components/` into `app/`, no raw colour value added; the one arbitrary value added is a 44 px tap target. Stripe now gives up after 16.5 s instead of 241 s.
- **Credential hygiene.** `.env` was never committed; 0 token-shaped strings in the 260 files changed since audit 11; a count-only scan of the 35 files under `.playwright/` finds 0 of the six deployed test passwords.

## 6. Live surface

Anonymous and read-only on `fresco-pre`, one browser session run from the scratch directory and closed at the end. `fresco-pre` serves `668ffbfa`: `vercel inspect` resolves it to the preview deployment created at 2026-12-01 16:23 CET, which GitHub records for that SHA; `857a0f1f` only adds a log entry.

- **`/` at 390 and 1440 px.** `lang="es"`, one `h1`, 15 headings with no skips, 20 of 20 images with `alt`, no horizontal overflow at either width. The only targets under 24 px are the skip link (1x1 until focused) and the inline "Política de privacidad" link (124x15), both exempt under WCAG 2.5.8. On a repeat load: TTFB 28 ms, DOM ready 349 ms, load 587 ms, LCP 384 ms, CLS 0 (warm cache, unthrottled desktop Chrome, not a field figure).
- **Console.** 0 errors, 0 warnings.
- **`/legal/cookies`.** The `budget_warning_dismissed` row from #1147 is live; one `h1`, no overflow.
- **Anonymous redirects and health.** `/menu` answers 307 to `/login`; `/calendar`, `/shopping-list`, `/profile`, `/profile/preferences` and `/admin/recipes` answer 307 to `/login?next=…`. `/api/health` answers `{"status":"ok","checks":{"app":"ok","supabase":"ok"}}` in 1.3 s. Staging `robots.txt` disallows everything.

## 7. Blind spots

- **The authenticated app was not exercised:** no login and no local stack, by brief. FRESCO-1333's household editor and the 12-01 menu changes are unmeasured live.
- **Review inside a session** leaves no trace this pass could read; other sessions' transcripts were not opened (F3).
- **Chaos §6** ran only `stripe-stall`.
- **`.env.ci` was not opened**, so the local-stack test passwords were not part of the count-only scan.
- **Screenshots in the `fresco-qa` repository** were not looked at (F8).
- **Licence:** whether UPEX Galaxy permitted the removal is unknown (F1).
- **Test quality** was counted, not sampled; no coverage or mutation run. `qa:manual-stale` checks that a named guard file exists, not that it guards the scenario.
- **Hosted settings:** only the security advisor, its four queries, the `recipes` policies, the branch protection and the Stripe test-mode portal were read; not the performance advisor, the Vercel settings or the Auth settings.
- **Live timings** come from a repeat load.
- **Design fidelity** was checked only through the screen-plan diff and the raw-colour scan.
- **Blindness to audit 12 was partial** (section 0).

## 8. Reconciliation with audit 12

Audit 12 measured the same commit earlier the same day. Its English report was read in full after the six scores were fixed.

| Audit 12 | Verdict | Evidence in this pass |
|---|---|---|
| F1 licence line | Confirmed | measured independently (section 2, F1). Placed differently: audit 12 weighs it under Agent discipline; this pass weighs the licence state under Foundation and the cleanup's unverified belief under Agent discipline. Its line citation `bitacora.md:264` is line 262 today |
| F2 Consum review | Confirmed | ADR lines and Jira search; the weekly cron verified after reading |
| F3 Stage 3 record | Confirmed | own count: 23 of 28 before #1120, 0 of 19 after; the same 19 PRs |
| F4 §5 returns 8 | Confirmed | the 8 cards read one by one; the parser regex verified after reading |
| F5 advisor row | Confirmed | same query, same row, same cause |
| F6 known work without a card | Confirmed | the skeleton file date verified after reading |
| F7 child serving rule | Confirmed | `business-data-map.html:423` verified after reading; this pass adds the glossary contradiction and two missing concepts |
| F8 defect gate | Confirmed | root cause 30 of 33 found before reading; attachments 17 of 33 and the local evidence files verified after |
| F9 web edit on `main` | Confirmed | own deployment and run data |
| F10 chaos set | Confirmed | `stripe-stall` reproduced at 16.5 s |
| F11 FRESCO-1219 | Confirmed | adds the stale earliest close date |
| F12 hygiene | Confirmed | instructions size and the design-set note verified after reading |

No audit-12 finding is disputed on facts, and none failed to reproduce. This pass adds what audit 12 did not have: the glossary contradiction (F7), the commit `fresco-pre` serves and the count-only password scan (both audit-12 blind spots), the 39 of 39 fixes with tests, and the three story criteria read.

**Score changes after reading audit 12,** each one for a finding this pass verified itself:

- Foundation 3.9 to **3.8**: F2 raised from LOW to MEDIUM after verifying the weekly cron in `refresh-consum-catalog.yml:29`.
- Backlog 4.1 to **4.0**: F4 raised from LOW to MEDIUM after verifying that `CLOSING_CRITERIA_HEADING` reads none of the criteria of five of the eight cards.
- Agent discipline 4.1 to **3.9**: F3 raised from MEDIUM to HIGH after verifying rule S4 at `SKILL.md:693`; and the cleanup's belief in F1, verified at handoff 08 line 64.
- Traceability, Architecture and Verification unchanged. The blind mean was 4.31 (25.9 / 6 = 4.316, truncated).

| Axis | Audit 13 | Audit 12 | Δ | Why they differ |
|---|---|---|---|---|
| Foundation | 3.8 | 4.3 | -0.5 | the licence state is weighed here (about -0.3), plus the glossary contradiction audit 12 did not report |
| Backlog | 4.0 | 4.0 | 0 | |
| Traceability | 4.6 | 4.6 | 0 | |
| Architecture | 4.5 | 4.6 | -0.1 | this pass keeps the advisor regression as an offset to the Stripe fix; audit 12 lets the fix move the axis |
| Verification | 4.7 | 4.7 | 0 | |
| Agent discipline | 3.9 | 3.9 | 0 | same level, different contents: audit 12 holds the licence and the review record here; this pass, the review record and the cleanup's belief |
| **Overall** | **4.25** | **4.35** | **-0.10** | with the licence weighed as audit 12 does, this pass would land near 4.30; the remaining 0.05 is Foundation (F2, F7) and Architecture |

The model change moved the score less than the placement of one finding did. Both passes found the same problems.

## 9. Suggested order of work (not a plan, no cards created)

Audits 12 and 13 measured the same commit and their findings overlap almost fully, so `audit-process.md` §2 points to one remediation epic for both.

1. **F1:** restore the notice, or record the permission.
2. **F2:** set or revoke the Consum risk before the next Wednesday refresh.
3. **F3 and F4:** decide what the review gate is, then make it and §5 mechanical.
4. **F5, F6 and F7:** under an hour together.
5. **F8, F9 and F10:** one hygiene card per axis.
6. **F11:** an owner decision on FRESCO-1219's criterion.
