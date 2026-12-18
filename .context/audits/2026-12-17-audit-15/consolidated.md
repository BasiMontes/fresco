# Audit 15 - project maturity pass (agentic-audit, subject=dev, lens=internal)

Date: 2026-12-17. Target: this repository at `aa07e115`, the `staging` tip; `main` and `dev` are at `c620067b`, three commits behind (FRESCO-1434, FRESCO-1435, FRESCO-1436), waiting for the next batch promotion. Rubric: `agentic-audit v1`, `references/rubric-dev.md`, the same local copy of the skill as audits 9 to 14. Model: `claude-opus-5-5` at `max` effort. Mode: `subject=dev · lens=internal`. Window: `9cea0e6a..aa07e115`, 109 first-parent commits from 2026-12-02 to 2026-12-17 (74 squash-merged PRs, #1127 and #1167 to #1244, plus 35 direct documentation commits).

## 0. What this pass is, and what it is not

- **Cadence.** `audit-process.md` §1 sets a monthly pass, and audit 14 placed the next regular one around 2026-12-23. The owner asked for this one on 2026-12-17, six days early. It is treated as the regular pass brought forward, as audit 10 was, not as an off-cycle pass. So §6 (a chaos row from the same week) applies, and its absence is F4. If the owner runs the chaos exercise this week with the stack freshly started, F4 closes by re-reading the registry; this report does not wait for it.
- **Precondition §2.** The remediation epic of audit 14, FRESCO-1367, is still `Listo` although its 16 children are `Finalizada` (the last one, FRESCO-1381, on 2026-12-15). The pass ran on the owner's request anyway. That is recorded here with the counts, as §2 asks, and the open epic is F3.
- **Not blind to audit 14.** Its report was read in full before scoring, to re-check its nine findings. The scores in section 1 were written to a scratch file at 2026-12-17T15:59Z, before its score table was reopened, and were not changed afterwards. Section 8 reconciles them.
- **Conflict of interest.** The auditor is the same model family as the sessions that wrote most of the window's code, cards and logs. The mitigation is the one audits 13 and 14 used: every claim points at a file, a command, a query or a run id, and the owner can re-run each one.
- **Constraints.** Read-only on the repository: the only files written are this report's four. No login on any deployed environment; the live surface is anonymous and on `fresco-pre` only. The local Supabase stack was not started and no chaos experiment was run (owner decision 2026-11-24). The hosted database was read through the read-only MCP only.

## 1. Scores

| # | Axis | Audit 15 | Audit 14 | Δ | Audit 11 | Δ | Why it moved |
|---|---|---|---|---|---|---|---|
| 1 | Foundation | **4.4** | 4.5 | -0.1 | 4.4 | 0 | ADRs, the design plan, the business maps and `DESIGN.md` kept pace with a large epic, and most of A14-F4 is fixed. Offset: the glossary still defines push and notices as having no email and no event push, two weeks after both shipped (F1). |
| 2 | Backlog | **4.2** | 4.3 | -0.1 | 4.2 | 0 | Both queries that must return 0 return 0, and `jira:closure-evidence` is clean. Offset: three gaps the checks cannot see: the remediation epic left open (F3), defects typed `Tarea` (F5), a screen defect closed without its capture (F6). Two of them are recurrences. |
| 3 | Traceability | **4.8** | 4.8 | 0 | 4.7 | +0.1 | 109 of 109 commits conventional, every human commit with its forensic trailers, 0 attribution leaks, 20 of 20 pushes to `main` through the staging gate, 0 policy drift, 202 of 202 migrations in the hosted ledger. |
| 4 | Architecture | **4.7** | 4.6 | +0.1 | 4.5 | +0.2 | Lint warnings went from 4 to 0, cycles and dead code stay at 0, the advisor stays inside the accepted families, and the risk-path reviews caught real blockers before merge. The framework assumption behind F2 is counted under Verification, where its cost landed. |
| 5 | Verification | **4.5** | 4.7 | -0.2 | 4.6 | -0.1 | The suite grew and stayed at 0 failures, coverage rose, the e2e wall clock dropped. Offset: a shipped contract that feeds two outbound emails escaped every automated check (F2), and the chaos row is not from this week (F4). |
| 6 | Agent discipline | **4.7** | 4.3 | +0.4 | 4.4 | +0.3 | A14-F1, the axis's only named gap, is closed by a gate that fails PRs, and the reviews it forces found real problems. The session log records deviations and unverified items. |
| | **Overall** | **4.55** | **4.53** | **+0.02** | **4.47** | **+0.08** | |

`README.md` still applies: the trend is measured by findings closed, not by the score. Of audit 14's nine findings, seven are closed and two are closed in part (F4 and F9). Two of the closed ones came back in a new instance: F3's shape with FRESCO-1367, and F5 once with FRESCO-1424 (section 3).

## 2. Findings, ordered by return on effort

Severity means cost to the project's own method. There is no BLOCKER and no HIGH: two MEDIUM, four LOW, three INFO. "New" means not reported in audit 14; "carried" names the audit-14 finding it continues.

### F1. The glossary still says the product sends no email and no event push, two weeks after both shipped (Foundation, MEDIUM, real problem, new)

`.context/business/domain-glossary.md:83` defines push as "used only by the weekly re-engagement reminder (`FRESCO-241`) … a single weekly opt-in reminder". Line 85 defines an aviso as "**Explicitly not push, not email, not native notifications** — those are out of MVP scope".

Between 2026-12-06 and 2026-12-17, epic FRESCO-1389 shipped the "Avisos por correo" switch and three notice emails (FRESCO-1392, 1393, 1394, 1397), the shopping and unmarked-dishes notices (1397, 1398), the monthly summary with its day-1 notice (1399) and the new-recipes bell dot (1395). The legal text (`components/legal/legal-content-data.ts:205` and `:221`), the email templates, the business maps (the feature map module "Notice centre, web push and notice emails", the data map's `notice_deliveries` and `notice_email_tokens`) and the design plan (§4.24, §5-AG to §5-AK) all describe them. The glossary is the one source that did not move.

Why it matters: the glossary is the domain-language source the agents load for naming and scope. An agent asked to extend notifications reads "not email … out of MVP scope" and either pushes back on valid work or names things against the code. The rule that should have caught it exists: `docs-follow-through.md:22` asks for a glossary review "when the change introduces or changes a DOMAIN term", and the epic's stories introduced at least three. It is the shape of A14-F4 again: a documentation rule with no mechanical check.

Fix: rewrite the two entries (push now also carries event pushes, inside the weekly cap of FRESCO-1386; aviso now includes the email channel behind the FRESCO-1392 consent) and add `aviso por correo`, `resumen del mes` and `visita diaria` (`ultima_visita_at`). Twenty minutes. A mechanical guard is optional: `docs:check` could flag a glossary entry that calls something "out of MVP scope" when the feature map marks it implemented.

### F2. A shipped contract that feeds two outbound emails had no test that ran the real runtime, and the fix adds none (Verification, MEDIUM, real problem, new)

FRESCO-1393 (the Monday email) and FRESCO-1394 (the fifth-day email) decide whom to write to from `user_profiles.ultima_visita_at`, which `record_visit()` writes on the first page of each notice day. The proxy recognised a page visit partly by the `rsc` header. Next 16.5 deletes the App Router headers before `proxy.ts` runs (PR #1244 cites `node_modules/next/dist/server/web/adapter.js` lines 147-160), so that branch never ran. The unit tests faked the header and passed; PR #1244 says "the tests that faked the header now assert what the proxy really sees". Full page loads from a normal browser still counted (`sec-fetch-dest: document`), client-side navigations never did, so a day spent only inside a long-lived tab or the installed app counts as no visit.

The dead branch reached production with the 2026-12-08 promotion and is still there: the fix (#1244, `aa07e115`) is on `staging` only. It was found by a real-world check on `fresco-pre` (FRESCO-1436, 2026-12-17), because the owner holds FRESCO-1393, 1394 and 1397 in `Merged` until a real email is seen. No automated check found it.

The fix ships unit tests only: `app/api/visit/route.test.ts`, `components/layout/visit-beacon.test.tsx`, `lib/api/user-profile/daily-visit.test.ts`, `proxy.test.ts`. Searching `tests/` for `record_visit`, `ultima_visita`, `api/visit` and `fresco_visit` finds only the DB-integration tests of the email selection (`tests/db/inactive-user-email.test.ts`, `tests/db/monday-plan-email.test.ts`), which seed the column directly.

Blast radius today: one account has `notice_emails` consent on the hosted project (read-only query, 2026-12-17), and the session log of 2026-12-16 records no rows in `notice_deliveries` since 2026-12-07. Low now, and it grows with every opt-in.

Why it matters beyond this bug: `AGENTS.md` opens with "This is NOT the Next.js you know". A test that fakes a framework contract proves the code against the author's model of Next, not against Next, and the class will recur wherever the proxy reads a request property.

Fix: one e2e scenario that signs in, navigates client-side to a second page and asserts that `/api/visit` answered (or reads `ultima_visita_at` through the service-role helper the suite already uses for seeding). Land it before or with the promotion of `aa07e115`, so the fix reaches production with its net. Half a day.

### F3. The remediation epic of audit 14 is still open with all its children done (Backlog, LOW, real problem, carried in shape from A14-F3)

FRESCO-1367 is `Listo`, last updated 2026-12-02, with 0 comments, and its 16 children (FRESCO-1368 to FRESCO-1383) are all `Finalizada`, the last on 2026-12-15. `audit-process.md` §2 makes `Finalizada` the precondition of the next pass. FRESCO-1384 (competitor epic) also has 4 of 4 children `Finalizada`; memory says the swipe and the counter ideas are parked, but no `Aplazada` child records them, so from Jira alone the epic reads as done.

Why it matters: §2 is the one-epic-at-a-time rule, and an epic that never closes makes it unverifiable. This is the second pass in a row that finds the shape (audit 14: FRESCO-244, 469 and 484).

Fix: close FRESCO-1367 with a comment that cites its 16 children, and decide FRESCO-1384 (close it, or add the parked ideas as `Aplazada` children). The durable part is one line in `jira:closure-evidence` that lists open epics whose children are all in a terminal status. Ten minutes plus the check.

### F4. No chaos row this week, and the measurement the last row promised is pending (Verification, LOW, real problem, new)

The last dated row of `docs/workflows/chaos-experiments.md` is 2026-12-02 (W49). Its FRESCO-1373 follow-up ends: "Siguiente medición: en la fila de la pasada ordinaria de auditoría (hacia el 2026-12-23), con la pila recién arrancada: una ejecución en frío y tres en caliente." No commit has touched the file since. §6 counts a row from the same week, and an older one is a finding for a regular pass.

Why it matters: low by itself. The cold-versus-warm measurement is what decides whether the first-run cost described in FRESCO-1373 is a flake source.

Fix: run the exercise with the stack freshly started before 2026-12-23 and append the row with one cold run and three warm ones. If the owner prefers to count this pass as off-cycle, say so in the README row and F4 drops.

### F5. Most user-visible defects of the window were typed `Tarea`, so the defect checks see a fraction (Backlog, LOW, question for the owner, new)

Behind the window's 24 `fix(...)` commits, 3 cards are `Error` (FRESCO-1391, 1424, 1436) and 21 are `Tarea`. At least eight of those describe a defect a user sees: FRESCO-1414 (the adults field accepts 1,5 and saving does nothing; found by a clean-context QA session), 1416 (a notice promises something false), 1419 (a broken photo and a truncated name), 1420 (touch targets under 44 px), 1426 (email button contrast 2.65:1), 1387 (stacked weekly pushes on a phone that was offline), 1434 and 1435 (Consum matches a tin or a preserved product for a fresh ingredient). Their fixes are well documented and tested; the gap is the type.

`definition-of-done.md:101-111` makes user-visible chaos findings an `Error`; no written rule makes defects found before public use a `Tarea`. `jira:closure-evidence` checks root cause and links only on `Error`, and the capture row of the definition of done (`definition-of-done.md:36`) applies to defects. So defect counts, root-cause coverage and the capture rule cover 3 of 11.

Question for the owner: is `Tarea` for these deliberate? If yes, one sentence in the definition of done closes this. If not, retype the eight (the Jira bulk-move API is the path that works, per the memory note) and add the type to the triage step.

### F6. A screen defect was closed without the capture its row of the definition of done asks for (Backlog, LOW, real problem, carried in part from A14-F5)

FRESCO-1424 (`Error`, `error_type` visual, severity mayor, root cause `code_error`) went to `Finalizada` on 2026-12-15 with 0 attachments. Its evidence field names "Captura mn-mobile-snackbar-orig-position.png", but nothing is attached. `definition-of-done.md:36`, refined by FRESCO-1372 after A14-F5, asks for the screenshot on the card for a screen defect. `jira:closure-evidence` does not look at attachments.

Fix: attach the capture, or the corrected-state one with the comment the definition of done allows. Add an attachment check for `error_type = visual` to `jira:closure-evidence`, in the same change as F3's open-epic line. The check is the durable part: A14-F5 was fixed by hand and came back within two weeks.

### F7. The decision to send notice emails through the Gmail account lives in the epic, not in the ADR that owns Gmail SMTP (Foundation, INFO, new)

ADR-0021 ("Keep the Gmail-SMTP email OTP for progressive signup through the early cohort") has not changed since 2026-10-19, and its reopen triggers (`:109-111`) count signups, not notice volume. Epic FRESCO-1389's description records the extension: "Remitente: la cuenta Gmail de Fresco (unos 500 envíos al día, según Google) hasta que se compre el dominio (FRESCO-886)". `lib/email/gmail-smtp.ts` confirms that Auth codes, subscription confirmations and the three notice emails share the account. `lib/email/notice-email-pass.ts` caps each recipient per week (`claim_notice_email`) and stops when Gmail refuses everything, but has no daily ceiling that keeps a share for Auth.

Why it is INFO: one account has opted in, so the shared cap is far away, and the decision is written down. It becomes LOW when opt-ins approach the point where a weekly pass could crowd out signup codes.

Fix: a dated update in ADR-0021 that names the notice emails and adds a reopen trigger for their volume, or a daily ceiling in the pass.

### F8. The LCP budget median hides the first visit (Verification, INFO, new)

`lcp-budget.yml` run 50088354381 (this pass, `fresco-pre`): median 760 ms against a 2500 ms budget, runs 2076, 832, 652, 760 and 688 ms. The 2026-12-02 run: 2448, 768, 720, 744, 776. The 2026-10-01 run: 1992, 764, 1080, 712, 816. The first run is consistently 2.0 to 2.45 s, 80 to 98 % of the budget, and `curl` showed the same shape on the HTML (TTFB 1.90 s cold, then 0.35 and 0.33 s).

Why it is INFO: a preview deployment's cold start is not production's, and the budget is met. But it is the number a first-time visitor pays, and a median is built to ignore it.

Fix: print the first run next to the median in the workflow summary. Decide a separate cold budget only if production shows the same shape.

### F9. Hygiene (INFO)

- `bun run context:stale`: 4 notices. The feature map is behind 4 `app/` commits and 1 Edge Function since 2026-12-14; the API map behind 1 API route and 1 Edge Function.
- `AGENTS.md` is 17929 bytes committed, against the 16384-byte target of `instructions:check`. FRESCO-1376 was closed by the owner at that size with "revisar el objetivo", and the target has not been revised, so the check warns on every run.
- The primary checkout carries an uncommitted 8-line block in `AGENTS.md` written by `next dev` (the `nextjs-agent-upgrade` reminder). Not written by this pass; the memory note says to restore it after stopping the dev server.
- `domain-glossary.md:33` and `:122` still cite the superseded markdown maps as sources; the rest of A14-F4 is fixed.
- Arbitrary Tailwind values in app and component TSX: 114 at `9cea0e6a`, 131 now (+17, with 15 more files). The new ones are transition-property lists, 1.5 px borders, small calendar grids and `ch` widths. A pattern note, not a defect.
- `git_strategy.meta.policy_verified` still says 2026-11-23. `git:policy verify` reports 0 drift today, so `--stamp` would record it.

## 3. Audit 14 findings, re-checked

| A14 | Severity then | Now | Evidence |
|---|---|---|---|
| F1 clean-context review unenforced | MEDIUM | Closed | FRESCO-1368: `CLEAN_CONTEXT_PATHS` in `scripts/check-pr-spec-compliance.ts`, 24 tests. The `spec-compliance` check failed 4 of 131 runs in the window, the FRESCO-1368 probe among them. 13 of 13 PRs that touched those paths carry `Review: clean-context (<independent reviewer>)` with findings adjudicated and fix commits named. |
| F2 `inbucket` exclusion a no-op | LOW | Closed | `pr-check.yml:189` and `:437` exclude `mailpit`; `SUPABASE_CLI_VERSION: '2.119.0'`; the latest db-integration and e2e logs have 0 "not valid to exclude" lines. |
| F3 finished epics open, ready card in a parked epic | LOW | Closed; shape recurred | FRESCO-244, 469, 484 `Finalizada`; FRESCO-911 `Aplazada`. FRESCO-1367 now shows the same shape (F3). |
| F4 superseded maps named as live | LOW | Closed in part | `agent-project.md` names the HTML maps; the glossary row count is fixed. `domain-glossary.md:33` and `:122` still cite the markdown maps (F9). |
| F5 screen defects closed without capture | LOW | Closed; recurred once | The definition-of-done row was refined (FRESCO-1372) and the captures attached. FRESCO-1424 closed without one (F6). |
| F6 chaos note misses `generar-menu` | INFO | Closed | FRESCO-1373 follow-up, `chaos-experiments.md:148-165`. |
| F7 LCP budget idle since 2026-10-01 | INFO | Closed | Ran on 2026-12-02 and in this pass (run 50088354381). |
| F8 FRESCO-1219 window start | INFO | Closed | FRESCO-1219 `Finalizada` 2026-12-15, closed by rate; FRESCO-1366 closed 2026-12-16 after 14 quiet days. |
| F9 hygiene | INFO | Closed in part | Lint warnings 4 to 0; the `INSTALLER.md:270` warning is gone from `docs:check`; issue #1135 closed 2026-12-14; e2e max 6m33s. `AGENTS.md` is 17929 bytes with the target unrevised (F9). |

### Standing checks of `audit-process.md`

| § | Check | Result |
|---|---|---|
| §1 | Monthly cadence | 15 days after audit 14; the regular pass brought forward six days. |
| §2 | One remediation epic, `Finalizada` before the next pass | FRESCO-1367 `Listo` with 16 of 16 children `Finalizada` (F3). Open cards without an epic: 0. |
| §3 | Definition of done, `bun run jira:closure-evidence` | 43 cards closed in 7 days: 0 without a comment, 0 defects without an epic or link, 0 without root cause, 0 without "Criterio de cierre". Outside its reach: F5, F6. |
| §4 | CI freeze, `bun run ci:e2e-wallclock` | Last 12 green staging runs: mean 5m37s, max 6m33s, no two consecutive above 6m30s (ADR-0018). Audit 14: 5m45s and 6m39s. |
| §5 | Closing-criterion query | 0. |
| §6 | Chaos row from the same week | Last row 2026-12-02 (F4). |
| §7 | `bun run context:stale` | 4 notices (F9). |
| §8 | `bun run qa:manual-stale`, `bun run qa:stripe-portal` | 65 manual scenarios: 61 guarded by a test, 4 verified in the last 42 days, 0 expired, undated or broken. Portal: 3 of 3 checks pass, test mode only. |
| §9 | `lcp-budget.yml` on `staging` | Run 50088354381: median 760 ms (F8). |

### Other checks run in this pass

| Check | Result |
|---|---|
| `bun run test` | 8818 tests in 658 files: 7873 pass, 945 skip, 0 fail (67.6 s). Audit 14: 8058 tests, 7288 pass. |
| `types:check`, `lint:check`, `format:check` | Clean; lint 0 errors and 0 warnings (audit 14: 4 warnings). |
| `adr:check`, `cycles:check`, `knip:check`, `docs:check` | 72 ADRs, index complete, no stale Proposed; 541 files, no cycle; clean; 612 files, no blocking finding. |
| `instructions:check` | Passes; router eval recall 100 %, binding 100 %, precision 93.3 % over 60 prompts. |
| `git:checks verify`, `git:policy verify` | Six checks required on `main`, `staging` and `dev`; 0 drift. |
| Coverage (CI on `aa07e115`) | Functions 94.15 % (floor 93.00), lines 96.65 % (96.00), honest lines 94.39 % (92.50). Audit 14: 93.83, 96.53, 94.12. |
| PR Check runs since 2026-12-03 | 199: 188 success, 11 failure, 2 relaunched (1 in about 100; limit 1 in 50). Each failed run id is cited on FRESCO-1219, FRESCO-1417 or FRESCO-1433. |
| Promotion and deploys | 20 of 20 pushes to `main` passed `main-push-staging-gate`; 12 of 12 production deployments `success`, with `post-deploy-smoke` green on each. |
| Automated workflows since 2026-12-09 | All green except one cancelled run and two correct refusals: `edge-functions-drift` declined to deploy over a red PR Check (run 50020645767), and `refresh-consum-catalog` stopped while a refresh PR was open (issue #1238, closed 2026-12-17). |
| Hosted advisor (read-only) | WARN 28, INFO 19 (audit 14: 17 INFO), all inside the four accepted families of `supabase-advisor-accepted.md`; the four invariant queries return no rows. |
| Migrations | 202 in the repository and 202 in the hosted ledger, same last version `20261208190000`; 11 added in the window, none modified. |
| Commits in the window | 109 conventional; 99 keyed (the 10 without: 3 Dependabot, 6 session-log entries, 1 README link); 104 with `Worktree:` and `Session:` (the 5 without are bot commits); 0 attribution leaks. 67 of 74 PR branches follow `{prefix}/FRESCO-N-slug`; the other 7 are bot branches. |
| GitHub issues | 0 open; #1238, #1190 and #1135 closed in the window. |

## 4. Known items, judged by how they are tracked

- **FRESCO-1393, 1394 and 1397** have been `Merged` since 2026-12-06 and 2026-12-08, held open until a real email is seen, with the reason on each card. The hold is what found FRESCO-1436.
- **FRESCO-1436** is `Merged`: the fix is on `staging`, and production still runs the proxy-only recording (F2). Promotion is pending under the batch policy.
- **FRESCO-1417** is `Listo` and closes after 14 days without `Bus error`; the session log sets the re-sweep for 2026-12-29.
- **FRESCO-1396**: the Stripe expiring-card email is active in test mode only, by owner choice, and waits for the real email.
- **FRESCO-1425** is closed and **FRESCO-1432** holds the next Consum review (2027-03-16). The lawyer's opinion is still pending and is required before a public launch (session log, 2026-12-17).
- **FRESCO-1376 and FRESCO-1381** were closed on written owner decisions: `AGENTS.md` kept at 17929 bytes, router recall accepted at 88.7 %.
- **`staging` three commits ahead of `main`**: the batch-promotion policy, not drift.
- **`db-restore-drill`**: quarterly; last success 2026-10-08, next run 2027-01-01.
- **Domain not bought** (FRESCO-886, `Aplazada`): the reason the sender is Gmail (F7).

## 5. What the evidence supports

Listed because these facts carry the scores, not as praise.

- **The clean-context rule is now a gate that bites.** All 13 risk-path PRs had an independent review, and those reviews found real problems. On PR #1187 the reviewer found a BLOCKER: every request with the session cookie counted as a visit, including the notification icon the service worker fetches with credentials, so everyone who got the Sunday push would look back and nobody would get the email; fixed in `9f5ab23a`. On PR #1244 the reviewer found a MAJOR: the beacon reported only on mount and on `visibilitychange`; fixed in `2c6c89c5`. Across all 50 `feat` and `fix` PRs, 22 had an independent reviewer (audit 14: 0 of 12); the other 28 used the author's fresh-eyes pass, which the rule allows outside the risk paths.
- **Closure at the destination works as designed.** FRESCO-1436 exists because the owner refused to close the email stories on a `200` from the cron route: "Los correos de 1394 y 1397 se cierran con un envío real, no con un `200` de la ruta" (session log, 2026-12-08).
- **Every CI failure of the window is on a card**, and the relaunch rate (2 in 199) is half the limit.
- **The promotion chain held**: 20 of 20 gated pushes to `main`, 12 of 12 production deployments with a green smoke.
- **Decisions are written where they will be read**: FRESCO-1411 rejected; 1412, 1413 and 1416 kept with reworded notices; 1422 decided (option a); 1425 kept with an ADR-0037 update and a new review card.
- **The session log is honest.** 26 entries in the window. They carry "Desviaciones" (inline work without subagents, Engram unavailable, an extra `pkill` that may have hit another `next-server`) and lists of what was not verified.
- **The tests track the product**: 7873 passing (+585 since audit 14), 676 unit test files (+47), 107 DB tests (+8), 182 `@automatizado` tags (+18). 48 of 50 `feat` and `fix` PRs change a test; the two that do not are a dependency bump and a CI version bump.
- **The new email channel gets the privacy details right.** The unsubscribe page never acts on GET ("a mail scanner that fetches the link unsubscribes nobody", `app/baja-avisos/page.tsx:15`), the token is scrubbed from analytics and errors (`lib/observability/scrub-url-token.ts`), the page is `noindex`, and switching off is never capped (GDPR art. 7.3, `supabase/migrations/20261206140000_notice_emails_consent.sql:48`).

## 6. Live surface

Anonymous, on `fresco-pre`, serving `aa07e115` (GitHub deployment 8632325959, Preview, `success` at 12:47Z). Single readings from one network; nothing here is a finding.

- `curl /`: 200. TTFB 1.90 s cold, then 0.35 s and 0.33 s. Headers: CSP (`default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; …`, with a Sentry report endpoint), HSTS two years with `preload`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` with camera, microphone and geolocation off, `Cache-Control: private, no-store`. Production returns the same HSTS, frame and sniffing headers.
- `/` at 390 × 844: `lang="es"`, one `h1`, heading order without skips, 20 images with 0 missing `alt`, 34 visible targets. Two are under 44 px: the skip link (1 × 1 until focused, by design) and a "Política de privacidad" text link (124 × 15). No horizontal overflow. Console: 0 errors, 0 warnings.
- `/` at 1440 × 1000, warm reload: TTFB 28 ms, DOMContentLoaded 391 ms, load 798 ms, LCP 512 ms, CLS 0, about 52 KB transferred.
- `/login` at 390: `h1` "Inicia sesión"; the email and password inputs are labelled, with `autocomplete` `email` and `current-password`, 44 px tall; the show-password button is 44 × 44 with `aria-label` "Mostrar contraseña" and `aria-pressed`. Console: 0 errors and 1 warning, from the Turnstile iframe.
- `/baja-avisos` without a token: `h1` "Avisos por correo", the message "Este enlace no es válido. Puedes desactivar los avisos desde tu perfil.", `noindex, nofollow`.
- `/recipes`, `/notifications` and `/resumen` answer 307 to `/login?next=…`; `/menu` answers 307 to `/login`; `/api/health` answers 200.
- Indexing follows the environment: `fresco-pre` serves `Disallow: /` and an empty sitemap; production allows `/`, disallows `/api` and lists 6 URLs.

## 7. Blind spots

- The signed-in app was not exercised on any deployed environment: Turnstile blocks headless login there, and the auditor does not log in. Screens are judged from code, tests, the design plan and the cards' evidence.
- The chaos exercise was not run (F4); resilience is judged from the 2026-12-02 row.
- Production was not measured in a browser; only its headers and indexing.
- The external uptime monitor's dashboard was not reachable; the 17 green `uptime-monitor.yml` runs since 2026-12-09 stand in for it.
- Other sessions' transcripts were not opened; the session log and the cards are the record.
- The `fresco-qa` repository, where the clean-context QA session that found FRESCO-1414 lives, was not read.
- The hosted performance advisor, the Auth settings and the Vercel project settings were not read.
- Gmail sending volume and refusals are not observable from here.

## 8. Reconciliation with audit 14

| Axis | Audit 15 (blind) | Audit 14 | Δ | What explains the difference |
|---|---|---|---|---|
| Foundation | 4.4 | 4.5 | -0.1 | A14-F4 is mostly closed, and the maps, design plan, `DESIGN.md` and ADRs kept pace with a large epic. The glossary contradiction (F1) is a bigger gap than the stale row count it replaces. |
| Backlog | 4.2 | 4.3 | -0.1 | The queries are at 0 and the closure check is clean, but three small gaps sit where the checks cannot see (F3, F5, F6), and two of them are recurrences. |
| Traceability | 4.8 | 4.8 | 0 | Unchanged and clean; nothing to take off. |
| Architecture | 4.7 | 4.6 | +0.1 | Lint warnings to 0, structural checks clean, risk-path reviews catching blockers before merge. |
| Verification | 4.5 | 4.7 | -0.2 | The suite grew and stayed green, but a shipped contract escaped every automated check (F2), and the chaos row is stale (F4). |
| Agent discipline | 4.7 | 4.3 | +0.4 | A14-F1 was the axis's one named gap, and it closed with a gate that fails PRs and reviews that found real problems. |
| **Overall** | **4.55** | **4.53** | **+0.02** | |

The blind scores were not changed after the audit-14 table was reopened. The overall moved little because the gains (an enforcement gap closed for good) and the losses (a test-realism gap, two documentation and hygiene recurrences) are of similar size.

## 9. Suggested order of work (not a plan, no cards created)

1. **F2:** one e2e scenario for the daily visit, landed before or with the promotion of `aa07e115`, so the fix reaches production with its net.
2. **F1:** the two glossary entries and the three new terms, in the same sitting as the map pointers of F9 (`:33`, `:122`).
3. **F3 and F6:** close FRESCO-1367 and decide FRESCO-1384, attach the FRESCO-1424 capture; then one `jira:closure-evidence` change with both checks (open epics with only terminal children, visual defects without an attachment).
4. **F5:** the owner's answer on defect typing, then a sentence in the definition of done or a retype.
5. **F4:** the chaos exercise before 2026-12-23, with the cold and warm measurement.
6. **F7 and F8:** when convenient; F7 matters only as opt-ins grow.
7. **F9:** `git:policy verify --stamp`, a decision on the `AGENTS.md` target, the uncommitted block in the primary checkout.

This pass did not edit `.context/audits/README.md`; the row for audit 15 is the owner's to add.
