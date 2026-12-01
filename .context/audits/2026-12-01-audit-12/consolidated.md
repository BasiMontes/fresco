# Audit 12 - project maturity pass (agentic-audit, subject=dev, lens=internal)

Date: 2026-12-01. Target: this repository at `857a0f1f` (`main`, `staging` and `dev` level). Rubric: `agentic-audit v1`, `references/rubric-dev.md`, the same local copy of the skill as audits 9 to 11. Model: `claude-sonnet-5-5`, effort `high`, both read from this session's log; run inline, no subagents. Re-audit of audit 11 (2026-11-24, `3809de78`, 4.47/5).

## 0. What this pass is, and what it is not

Same scope as audits 9 to 11: process maturity against the agentic-dev architecture, on six axes. It is not a security, payments, allergen or privacy audit, although it re-read the hosted Supabase security advisor.

**Cadence.** Off-cycle by explicit owner decision (2026-12-01), seven days after audit 11. The next regular pass still counts from audit 10 (around 2026-12-23). **No remediation epic is open:** FRESCO-1287 is `Finalizada` and its 8 children (FRESCO-1288 to 1295) are 8 of 8 `Finalizada` (Jira, read today). FRESCO-1261 is `Listo` and carries audit labels, but it is the parked epic for blocked work, not a remediation epic. The delta is 108 first-parent commits and 65 merged pull requests (FRESCO-1296 to 1342).

**Comparability.** Audits 9 to 11 ran on Opus 5.5. This one ran on `claude-sonnet-5-5` at `high`, although the launch line in the request asks for `--model opus --effort high`. Same rubric, different auditor: read the score deltas with that in mind. The findings carry their own evidence and do not depend on the model.

**Conflict of interest.** The auditor is the same agent family that wrote much of this repository. 106 of 107 non-bot, non-merge commits in the window carry an agent `Session:` trailer; none was written in this session.

**Constraints set by the brief.** Read-only on the repository; the only files written are in this folder. No login on any deployed environment, no local dev server, no local Supabase stack.

## 1. Scores

| # | Axis | Audit 12 | Audit 11 | Δ | Why it moved |
|---|---|---|---|---|---|
| 1 | Foundation | **4.3** | 4.4 | -0.1 | The data map residue of audit 11 is closed. New: the Consum risk review is 25 days overdue with no card (F2); a product rule from this week is in no business document and the data map says otherwise (F7) |
| 2 | Backlog | **4.0** | 4.2 | -0.2 | 0 open cards without an epic, 68 of 68 closures with a comment. But the closing-criterion query that must return 0 returns 8 (F4), the defect gate is partly unmet (F8) and known work has no card (F6) |
| 3 | Traceability | **4.6** | 4.7 | -0.1 | 108 of 109 commits conventional, 52 of 52 code commits with key and PR, 19 of 20 production deployments from a green staging SHA. The twentieth is a web edit straight to `main` (F9) |
| 4 | Architecture | **4.6** | 4.5 | +0.1 | The 241 s Stripe wait is gone (16.5 s measured today); 498 files with no cycle, no new raw colour, no new lint suppression. One database invariant check now returns a row (F5) |
| 5 | Verification | **4.7** | 4.6 | +0.1 | 59 of 59 manual scenarios hold a current guarantee (1 of 59 in audit 11); 7209 tests pass; 20 of 20 deployments smoke green. The pre-pass chaos set was not run (F10) |
| 6 | Agent discipline | **3.9** | 4.4 | -0.5 | Closing comments still say what was not seen. But the upstream copyright line is gone from `main` while the log reads as if it had been protected (F1), and the Stage 3 review record stops after #1119 (F3) |
| | **Overall (plain mean)** | **4.35** | 4.47 | -0.12 | Two decimals, not rounded up |

`README.md` says the trend is measured by findings closed. On that measure all 9 audit-11 findings are closed, one of them in text only (section 3).

## 2. Findings, ordered by return on effort

Severity means cost to the project's own method. "Carried" means the finding continues an earlier one; "new" means it was not there, or not reported, before.

### F1. The upstream copyright line is gone from `LICENSE` on `main`, and the cleanup believed it had stopped that (Agent discipline, HIGH, real problem, new)

`origin/main:LICENSE:3` carries one notice, `Copyright (c) 2026 Basilio Montes`. The repository started as `62715337` "initial commit from agentic-dev-boilerplate" with `Copyright (c) 2026 UPEX Galaxy`, and still ships upstream code (116 tracked files under `cli/` alone). The licence text says the notice "shall be included in all copies or substantial portions of the Software", and the repository is public (GitHub API, `visibility: public`). A tracked search finds no other UPEX copyright notice outside `.context/`.

Two identical web edits were made on 2026-11-27, 21 seconds apart, on the same parent `08dda5d6`: `9c7c1fdc` on branch `BasiMontes-patch-1` and `1cfac440` directly on `main`. The second was merged into `staging` by #1113. On 2026-12-01 the pre-audit cleanup deleted the branch, and handoff 08 (gitignored) records why: "it removed the `UPEX Galaxy` copyright line, which MIT requires keeping". `.context/bitacora.md:264` repeats it. The identical change had been on `main` for four days. This is `AGENTS.md` rule 16: the destination was not read.

Fix (10 minutes): restore the UPEX Galaxy line above the owner's line through a pull request, and append a bitácora entry that corrects line 264. If UPEX Galaxy authorised the removal, record that permission in the repo instead. Question for the owner: is there such a permission? This pass is not legal advice.

### F2. The Consum risk review is 25 days overdue and no card holds it (Foundation, MEDIUM, real problem, new to the audits)

`.context/ADR/ADR-0037-consum-catalog-risk-accepted.md:63` sets "Review date. 2026-11-06". Line 75, written on 2026-11-11, says it "passed without a recorded review. A new date is the founder's to set; it is not set here." It is still not set. A Jira search for `ADR-0037` shows no open card about the review (the consent follow-up FRESCO-764 and the live connector FRESCO-772 are `Aplazada`). Meanwhile `refresh-consum-catalog.yml` runs every Wednesday (`cron: '0 6 * * 3'`), next on 2026-12-02. The risk accepted is third-party data without written consent.

Fix (15 minutes): the founder sets a date or revokes; a dated update in the ADR; a card under an open epic.

### F3. The Stage 3 review record stops after #1119 (Agent discipline, HIGH, real problem, new)

`sprint-development/SKILL.md:693` (S4): "NEVER bypass code review on a PR that touches production behavior. Review checklist + Spec Compliance Matrix gate the merge." Line 485: no merge with an uncovered row. `spec-compliance-matrix.md:18` puts the durable copy in the PR body or a PR comment.

| `feat` and `fix` PRs in the window | With a review verdict or a matrix |
|---|---|
| #1080 to #1118 (27) | 22 (21 in the body, #1091 in a comment) |
| #1119 to #1148 (20) | 1 (#1119) |

The 19 without one: #1121, 1123, 1124, 1125, 1126, 1128, 1129, 1130, 1132, 1133, 1136, 1137, 1141, 1142, 1144, 1145, 1146, 1147, 1148. Checked: their bodies, every PR comment in the window, GitHub reviews (0 on each of the 19), the comments of their 17 Jira cards (a text search for review wording and verdict labels found no review record), and `.session/` (no `review.md` newer than 2026-11-25). The set includes the Stripe webhook retry (#1141), a database trigger on the shared project (#1137) and a change to shopping quantities and weekly cost (#1133). #1129, #1133, #1137 and #1144 say in their own body that the screen had not been seen, against `SKILL.md`'s rule that a UI story is not approved without a browser pass; their cards record the screens being looked at later.

This proves no durable record exists, not that nobody reviewed inside a session. With one maintainer, 0 required approvals and the agent merging its own work, that record is the only evidence the gate ran. A structural reason it went unnoticed: no `Historia` card has been created since 2026-11-25, features are typed `Tarea`, so the "Feature story" row of `definition-of-done.md:38` never applies.

Fix (1 to 2 hours): either a pull-request check that fails a `feat` or `fix` PR whose body has no review section and matrix, or a dated decision that drops S4 and updates the skill and the definition of done. Today the rule says one thing and the history says another.

### F4. The closing-criterion query that must return 0 returns 8 (Backlog, MEDIUM, real problem, new; it returned 0 in audit 11)

`audit-process.md` §5 query, run today: **8** of 59 non-epic cards. Read one by one, all 8 are `Finalizada` and were created on 2026-11-30 or 12-01:

| Cards | What the description has | Read by `sync-jira-issues.ts` |
|---|---|---|
| FRESCO-1328, 1329, 1330 | no criteria section, only "Resultado esperado" | no |
| FRESCO-1333, 1334 | `## Criterios de aceptación (propuesta)` | no: the pattern at line 1417 requires the heading to end there |
| FRESCO-1332, 1336, 1337 | `## Criterios de aceptación` or `## Criterio de aceptación` | yes, as a synonym |

Five cards closed with no criterion the project's own parser can read, two of them still labelled "proposal". `jira:closure-evidence` printed 0 and 0 because it does not look.

Fix (1 hour): add the section to the five cards, and make `scripts/check-closure-evidence.ts` run the §5 query and exit 1, so a pass is not the first to find it.

### F5. An accepted-advisor check now returns a row (Architecture, LOW, real problem, new)

`docs/workflows/supabase-advisor-accepted.md:8` says a family is accepted only while its query returns no rows, and that a row is a regression. The anonymous sign-in query, run read-only today, returns `recipes.Recetas públicas para lectura`. Cause: migration `20261126210000` (FRESCO-1315) moved that policy to `authenticated` with `using (true)` and gave `anon` an active-only policy. The change is an owner decision and the table is the shared catalogue, so this pass found no exposure; the invariant on line 36 was not updated and has failed for five days. The other three queries return no rows. Advisor today: 28 WARN and 17 INFO, all inside the four families.

Fix (10 minutes): exclude `recipes` in the query and say why on the page.

### F6. Known open work has no card (Backlog, LOW, carried: known to the owner)

Handoff 08 §8 D lists "No card: stale `/menu` loading skeleton; cents format of the budget message". The format is real: `lib/menu/budget-warning.ts:25` uses `toFixed(2)` with `€`, a dot where the spend tile uses a comma. `bones/menu-page.bones.json` was last committed on 2026-09-08, before the card removal (#1145) and the spacing change (#1148); handoff 08 says it still holds the removed card. The skeleton is in the bitácora (line 264); the cents format only in a gitignored handoff. §8 E also lists two recipes with contradictory cooking times (not re-checked here). A handoff is disposable by design, and the project's rule is that a finding without a task is forgotten.

Fix (10 minutes): one card each under an open epic.

### F7. The child-serving rule is in no business document, and the data map says otherwise (Foundation, LOW, real problem, new)

FRESCO-1332 (owner decision, 2026-11-30): a child under 12 counts 0.7 of an adult serving, for quantities and weekly cost. A search of the glossary, the business model, the three maps, the SRS and the PRD finds nothing; the rule lives in `lib/grocery/household-servings.ts`, its Edge twin, UI copy and the card. `business-data-map.html:423` says consolidation "scales by household size over `meta.raciones`". The map is stamped 2026-11-30 and `context:stale` calls it current, because its check follows migrations and this change had none. `SRS/api-contracts.md:138` (`num_personas / raciones`) is old too, but its validity note sends the reader to the maps.

Fix (20 minutes): a glossary entry for adult serving and child, and the data-map section.

### F8. The defect close gate is met in part (Backlog, LOW, real problem, new)

33 `Error` cards resolved since 2026-11-25. `severity` and `error_type`: 33 of 33. `root_cause`: 30 of 33 (missing on FRESCO-1300, 1302, 1337). An attachment: 17 of 33. `definition-of-done.md:36` asks for a screenshot; for the screen defects FRESCO-1328, 1329 and 1337 the evidence field names `.png` files in a second repository on the local disk ("repo fresco-qa, local") and nothing is attached. Several of the other 13 are data or header defects where a screenshot would add little. Closing comments are otherwise detailed.

Fix (1 hour): attach the screen captures, set the three root causes, and have `jira:closure-evidence` check `root_cause`.

### F9. A web edit went to `main` and to production outside every gate (Traceability, LOW, real problem, new)

`1cfac440` is the one commit in the window with no conventional subject, no key, no PR before landing and no `Worktree:` or `Session:` trailers. Pushed at 09:32:44Z on 2026-11-27; production deployment created 09:34:26Z; `test:db-integration` on that push finished 09:37:25Z and `test:e2e` was skipped. It also broke the fast-forward mirror, so `ca738662` is a merge commit in a squash-only repository. `project.yaml:121` accepts that admins skip checks on promotion and names `git:promote` as the compensating control; a web edit never passes through it. The content was a licence line (F1), so no code reached users untested.

Fix (1 hour): a workflow on push to `main` that fails, and opens an issue, when the SHA has no successful staging `PR Check`.

### F10. The chaos set due before this pass was not run (Verification, LOW, real problem, carried in shape from A11-F8)

`chaos-experiments.md:349-356` asks, before each pass, for `flows` with exit 0, the four infrastructure faults, `chaos:stripe-stall` and a new dated row. Rows dated this week cover the fake-Stripe work (S1, S2, `webhook-db-drop`), which was good work but is not that set. The last `flows` measurement is from 2026-11-24 and the last `stripe-stall` row from 11-27. §6 of `audit-process.md`: a row older or missing is a finding. This pass ran only the stack-free part: `stripe-stall` gave up after **16.5 s** with 2 connections (registry: 16.6 s). Handoff 08 notes the Docker socket was not answering. Step 3 of the doc still words the limit as one FRESCO-1285 "will agree".

Fix (30 to 60 minutes): run the set and add the row, or write that an off-cycle pass skips it.

### F11. FRESCO-1219 is well tracked, and its closing criterion may be out of reach (Verification, INFO, question)

The audit-11 correction was applied: failures count, not only relaunches, and the comments record 11-26, 11-27, 11-30 and 12-01 with root-cause evidence from the logs. Since 2026-11-24 22:00Z: staging push `PR Check` 100 runs (98 success, 1 failed on e2e, 1 cancelled, 2 passed on a relaunch); pull-request runs 76 (3 relaunched). The criterion wants 14 days with no relaunch at all. At roughly 25 runs a day and this rate, an inference from one week, that window is unlikely to close without removing the causes. Question: keep the criterion and fund the causes, or replace it with a rate?

### F12. Hygiene (INFO)

- **Lint:** 0 errors, 4 warnings, the same four as audits 10 and 11.
- **Business maps:** `context:stale` gives 4 notices. Feature map (2026-11-25): 10 commits in `app/`, 2 in Edge Functions. API map (11-23): 2 and 2.
- **Design set:** handoff 08 §3 records that the four UI cards of 12-01 loaded `frontend-design` only, a gap against `AGENTS.md` rule 14. Said to the owner; recorded only in a gitignored file.
- **Instructions size:** `instructions:check` passes with `AGENTS.md` at 23531 bytes over a 16384 target (ceiling 24576).

## 3. Audit 11 findings, re-checked

| Audit 11 | State | Checked today with |
|---|---|---|
| F1 chaos defects typed `Tarea` | Closed | FRESCO-1283 and 1284 are `Error` with QA fields; E1 re-run row dated 11-25; step 5 of "Cómo añadir un experimento" requires the re-run |
| F2 flake counts relaunches | Closed, see F11 | criterion in FRESCO-1219 counts failures |
| F3 portal and links | Closed | portal in FRESCO-1285's description; 1283, 1284, 1285 linked to 1251 |
| F4 override reason | Closed, never exercised | `git-promote.ts` writes `promote-override/*` tags; no such tag on `origin` |
| F5 manual scenarios | Closed | `qa:manual-stale`: 59 of 59 guaranteed |
| F6 data map behind | Closed, new gap | current against migrations; content gap in F7 |
| F7 PostHog check | Closed | `bitacora.md` 11-25, with the criterion rewritten |
| F8 chaos and read-only passes | Closed in text, not executed | §6 rewritten; F10 |
| F9 cadence | Closed | `README.md` row |

### Standing checks the process asks every pass to repeat

| Check | Result today | Trend |
|---|---|---|
| §2 query (open cards without an epic) | **0** | 0 in audit 11 |
| §5 query (closing criterion since 11-24) | **8** | 0 in audit 11 (F4) |
| `ci:e2e-wallclock` (last 12 green staging runs, all 12-01) | mean **5m48s**, max **6m38s**; one run over 6m30s, never two in a row, ADR-0018 not fired | audit 10: 365 s and 393 s; audit 11: 5m49s and 6m32s. Mean flat, maximum up 6 s |
| `jira:closure-evidence` | 68 closed in 7 days, 0 without a comment, 0 defects without epic or link | 61, 0, 0 |
| Chaos (§6) | `stripe-stall` only: 16.5 s | 241.0 s in audit 11 |
| `qa:manual-stale` | 55 guarded by a test, 4 verified under 42 days, 0 expired | 1 of 59 current in audit 11 |
| `qa:stripe-portal` | 3 of 3 checks pass, **test mode** only | first run in an audit |
| `context:stale` | 4 notices (F12) | |
| `bun run test` | 7979 tests in 605 files: **7209 pass, 770 skip, 0 fail**, 82 s | 7563 and 6819 pass |
| `types:check` | exit 0 | clean |
| `lint:check` | exit 0, 0 errors, 4 warnings | unchanged |
| Static checks | `adr` (71), `cycles` (498 files), `knip`, `format`, `vars`, `vars:env`, `skills` (5 warnings), `skills:registry`, `agents:compat`, `docs` (1), `instructions` (1): all exit 0 | |
| `git:checks verify`, `git:policy verify` | 5 checks required on `main`, `staging`, `dev`; 0 drift | unchanged |

## 4. Known items, judged by how they are tracked

| Item | Tracking | Verdict |
|---|---|---|
| PR #1127 and FRESCO-1327 | `WIP`, dated comments, migration re-dated and recorded, checks green, `CLEAN`, 5 commits behind `staging` | Good |
| FRESCO-1219 | `WIP`, criterion revised, each occurrence commented | Good; see F11 |
| Stale `/menu` skeleton | bitácora line and gitignored handoff | No card (F6) |
| Budget message cents | gitignored handoff only | No card (F6) |

## 5. What the evidence supports

- **The release path held for code.** 19 of 20 production deployments came from a SHA whose staging `PR Check` had passed before the deployment; 20 of 20 got a green post-deploy smoke; no forced promotion.
- **The migration gate is in the script.** `git:promote` refuses a SHA with a migration not applied on the hosted project, and fails closed. 12 drift runs on `staging` went red; of the four whose logs gave a reason, three were a migration not yet applied (the apply-after-merge window) and one a Supabase 502. The other eight were not read.
- **Chaos found a payment bug and closed it the same day.** The S2 run, hypothesis written first, showed the webhook answering `200` with the database down. The registry also says "la primera ejecución de S2a no vale" and why. FRESCO-1335 shipped with a failing test first and a dated re-run row.
- **Closing comments say what was not seen.** FRESCO-1337: "Retest no independiente: lo hizo la misma sesión que escribió el cambio", followed by a correction of its own previous comment about production.
- **Traceability is routine.** 64 of 64 human PR branches follow the naming rule; 106 of 107 non-bot, non-merge commits carry both trailers; no AI attribution; median 2 files per commit, maximum 25.
- **The shape holds.** No import from `lib/` into `components/` or `app/`, none from `components/` into `app/`, no new raw colour value and no new lint or type suppression in the diff.
- **Credential hygiene.** `.env` never committed; 0 token-shaped lines added since audit 11.

## 6. Live surface

Anonymous and read-only on `fresco-pre`, one browser session run from the scratch directory and closed.

- **`/` at the default 1280 px:** `lang="es"`, one `h1`, 15 headings with no skips, 20 of 20 images with `alt`, none broken, CLS 0, TTFB 95 ms and LCP 1324 ms on the first load (unthrottled desktop, not a field figure).
- **Widths:** no horizontal overflow on `/`, `/login` and `/legal/cookies` at 390 px, nor on `/` at 1440 px. The only visible target under 24 px is one inline link ("Política de privacidad", 124x15), which WCAG 2.5.8 exempts. Console: 0 errors, 0 warnings.
- **Cookie policy:** the new `budget_warning_dismissed` row from #1147 is live; its table scrolls inside its own wrapper at 390 px.
- **Routes:** `/menu`, `/calendar`, `/shopping-list`, `/profile`, `/recipes`, `/admin/recipes` answer 307 to `/login`; an unknown path answers 404; `/api/health` is `ok`; staging `robots.txt` disallows everything; the production sitemap lists six public URLs. CSP, HSTS, `X-Frame-Options: DENY` and `Permissions-Policy` present.

## 7. Blind spots

- **The authenticated app was not exercised:** no login, no local stack. The four menu changes of 12-01 were not seen by this pass.
- **Review inside a session** leaves no trace this pass could read; session transcripts of other sessions were not opened (F3).
- **Chaos §6** ran only `stripe-stall`.
- **`.env.ci` and `.playwright/`** were not opened (36 files under `.playwright/`); the count-only password scan of earlier passes was not repeated.
- **Screenshots in the `fresco-qa` repository** were not looked at (F8).
- **Licence:** whether UPEX Galaxy permitted the removal is unknown (F1).
- **Test quality** was counted, not sampled; `test:coverage` and mutation runs were not done.
- **Hosted settings:** only the security advisor, its queries, the `recipes` policies, the branch protection and the Stripe test-mode portal were read.
- **Which commit `fresco-pre` serves** was not confirmed.
- **Design fidelity** was checked only through the diff of `DESIGN.md`, the screen plan and the raw-colour scan.
- **E2E timing** comes from a single day.
- **`README.md`** in this folder's parent has no row for this pass: writing outside the report folder was out of scope.

## 8. Suggested order of work (not a plan, no cards created)

1. **F1:** restore the notice, or record the permission.
2. **F2:** set or revoke the Consum risk.
3. **F3 and F4:** decide what the review gate is, then make both gates mechanical.
4. **F5, F6, F7:** under an hour together.
5. **F8, F9, F10:** one hygiene card per axis, under one remediation epic, as `audit-process.md` §2 describes.
6. **F11:** an owner decision on the criterion.
