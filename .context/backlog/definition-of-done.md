# Definition of Done

> Decision record for **A4-PROC** (audit-4, FRESCO-404, spawned from FRESCO-392).
> Not an ADR — this is a process choice, revisitable at any time without touching
> code. Sibling of [`estimation-and-tracking-model.md`](./estimation-and-tracking-model.md).

## The principle

**Close on the metric, not the mechanism.**

A ticket does not move to `Finalizada` until the problem that created it is
**measurably zero** — not when the fix has been written, not when a mechanism to
prevent recurrence exists, and not when a follow-up is merely "planned".

The one escape hatch: a **residue that is explicitly accepted** and carries its own
follow-up ticket (see [§ Accepted residue](#accepted-residue)). "We'll finish it
later" without a ticket is not acceptance — it is an open ticket wearing a `Finalizada`
label.

### Why this exists

FRESCO-392 (A4-FWD-ONLY) had to re-open and re-verify four tickets — FRESCO-282,
313, 320, 328 — that had been marked `Finalizada` while the finding's metric was
still non-zero: defects with no traceability link, acceptance criteria that were not
actually testable, an "isolation" fix that was really a deferral. The audit called
this the *forward-only closure habit*. This document is the gate against it.

## Close gates by ticket kind

Before transitioning to a terminal status, the closer confirms the row for that
ticket kind. If the evidence is not there, the ticket is **not** closable — produce
the missing evidence first, or accept the residue explicitly.

| Ticket kind | "Done" means | Required evidence |
|---|---|---|
| **Defect** (`Error`) | the reproduction was reproduced, then is no longer reproducible after the fix | numbered repro steps **or** a documented rejection rationale (FRESCO-313); `Relates`/`parent` link to the regressed story/epic + evidence of the kind the defect has (FRESCO-282, refined by FRESCO-1372): a **screen** defect carries a screenshot attached to the card; a **data, catalog, security or integration** defect carries the query or the reproduction and its result, in the evidence field or a comment; a **network/API** defect carries a HAR. When the original was not captured, a screenshot of the corrected state is accepted if the comment says so; `severity` + `error_type` set, `root_cause` set at close (FRESCO-281); **the test that would have caught it is in the SAME PR as the fix**, not in a follow-up PR (FRESCO-797 / A6-T8: FRESCO-333 shipped with no test and its e2e landed in another PR, so a fix existed for days with nothing guarding it) |
| **Data / backlog task** | the verification query returns **0** (or hits the stated target) | the exact query + its `0` result, pasted in a comment or the trail doc |
| **Feature story** | every AC scenario is covered by a passing test, manual evidence, or an explicit `exempt:<reason>` | Stage 3 Spec Compliance Matrix with no `uncovered` rows (`/sprint-development`); Gherkin AC scenarios automated in the same PR unless the ADR-0018 budget clause applies (binding trigger: `test:e2e` wall-clock). **ADR accepted**: when the story implements a decision recorded as a `Proposed` ADR, that ADR is flipped to `Accepted` (dated, with the implementing commit) in the same PR, never left `Proposed` once the code is in production (FRESCO-835) |
| **Flaky e2e scenario** (a `flaky` entry in the `test:e2e` job summary) | the scenario no longer needs its retry, or it is quarantined with a reason | one ticket per scenario listed by `scripts/e2e-flaky-budget.ts` (warns from 1 flaky per run, fails the job from 3; FRESCO-797 / A6-T7); the closing comment links a run where the scenario passed first try. `retries: 1` hides a flake, it does not fix it |
| **Decision / deferral** | the decision is recorded where it belongs | goes to `Rechazos` with a pointer to the ADR or process note — **never** `Finalizada`. A deferral is not a completion |
| **Process / docs task** | the artifact exists at its stated path **and** the things it claims to wire are actually wired | the doc, plus each cross-reference it promises (skill pointer, README section, ADR backlink) verified present |
| **Any ticket** (all kinds) | a closing comment exists | at least one comment at close that points to the PR/commit and the proof; `bun run jira:closure-evidence` lists tickets resolved in the last 7 days with none and must print 0 (FRESCO-812, audit-6 A6-P8) |

## Accepted residue

A ticket may close with known remaining work **only if all three hold**:

1. The residue is **named explicitly** — in a closing comment or the ticket body,
   not left implicit.
2. It carries its **own follow-up ticket** (or is folded into a named existing one),
   linked `Relates`.
3. The follow-up ticket's scope is concrete enough that someone else could pick it
   up — not "revisit this area".

Absent any of the three, the residue is just unfinished work and the ticket stays
open.

## Defect traceability: measured, and forward only (decision 2026-10-14, FRESCO-926)

The Defect row above asks for an epic (`parent`) and a link to what the defect regressed.
That is now **measured** instead of trusted: `bun run jira:closure-evidence` also lists,
over the same window, the defects (`Error`) resolved with no epic or no link, saying which
of the two is missing, and exits 1 while there is any. Run it after a batch of closures,
next to the closing-comment check; it must print 0 for both.

The same run also lists, over the same window, the defects of `error_type` visual resolved with nothing
attached (FRESCO-1443, audit 15 finding F6): the screenshot the Defect row asks for for a screen defect. It
checks that a file is attached, not that it is the right one, and not that the comment says it shows the
corrected state when the original was not captured: those stay a review call. And it lists the epics still open
whose children are all `Finalizada` or `Rechazos` (FRESCO-1440, audit 15 finding F3), over every open epic and not
only the window, because an epic stays forgotten after the window closes. An epic in `Aplazada` is a decision
already taken and is not listed; a child in `Aplazada` keeps its epic out, since that work was set aside, not
finished.

The same run lists the defects resolved in the window with no Root Cause (`root_cause`, FRESCO-1354,
audits 12 and 13 finding F6) and exits 1 while there is any: FRESCO-1300, 1302 and 1337 had closed
without one because nothing measured it. It is forward only too. A wider window (`--days 90`) still lists
15 older defects with no Root Cause, and they stay as they are for the same reason as above.

**The history is not repaired.** On 2026-10-14, 136 of the 165 `Error` tickets had no
`parent`, and none of the 136 was open. Closed work that nobody depends on is not worth 122
case-by-case judgments about which feature each one regressed, and the answer would not
change a number anyone reads. Defects closed before **2026-09-01** stay as they are. The
defect-density-per-feature metric (Gotcha 24 of `/sprint-development`) counts from
2026-09-01 on.

**Since 2026-09-01** a defect gets its epic by theme, and a link only where the cause is
evident: a link guessed to satisfy a check is worse than none. Reopen this if the metric is
ever wanted for the older months.

## Regression test for a closed BLOCKER or ALTO finding (FRESCO-916, audit C-12)

A finding closed as BLOCKER or ALTO (the audit's severity, or a defect with `severity`
critica or mayor) is not done until a **regression test that fails without the fix**
exists, and the closing comment says where it is: the test path, and the fact that it
fails on the commit before the fix. The audit found closures with no such test, and the
same defect came back (audit-5's RPC bypass reopened in audit-6).

The only way out is a stated reason in the closing comment, `exempt:<reason>`, and it
has to be specific: a change to configuration, CI or documentation that has no behavior
to test; a data fix whose proof is the verification query returning 0 (the "Data /
backlog task" row); a defect that only reproduces against a hosted service and is covered
by a DB-integration or e2e scenario named in the comment. "Hard to test" is not a reason.

This is a rule checked by the person who closes, not by a script: matching a finding to
its pull request has no reliable key today. A mechanical check on `fix(` pull requests
(a changed `*.test.*` file or an explicit exemption line in the body) is possible and
left as a decision for the founder.

## Chaos findings are defects (decision 2026-11-24, audit 11 A11-F1)

A weakness found by a chaos experiment (`docs/workflows/chaos-experiments.md`) that the user can see (a wrong
message, a reverted mark, a screen that disagrees with the database) is a **defect**: open it as `Error`, not
`Tarea`, so the Defect row above and `bun run jira:closure-evidence` apply to it. Its reproduction is the
experiment itself: before the card closes, re-run that experiment after the fix and record the dated row in the
registry. That row is the evidence that the reproduction no longer reproduces; a deploy status is not.

A weakness with no effect the user can see (a slower recovery nobody notices, a log line) stays a `Tarea`.
Origin: FRESCO-1283 and FRESCO-1284 were opened as `Tarea`, and FRESCO-1283 was closed on "code on `main`, deploy
success" without the re-run its own plan listed.

## A defect the user sees is an `Error`, also before public use (decision 2026-12-18, audit 15 F5, FRESCO-1442)

A defect a user can see in the app is opened as `Error`, not `Tarea`: a wrong or false message, a field that accepts
a value it cannot save, a broken photo, a touch target or a contrast below the accessibility limit, a notice that
promises something untrue, a product matched to the wrong ingredient. That holds while the app is still unreleased:
the type decides which checks apply (severity, `error_type`, root cause and evidence, the capture row above, the
parent and link checks of `bun run jira:closure-evidence`), and none of them looks at a `Tarea`. A change with no
effect the user can see (a refactor, a log line, a script) stays a `Tarea`.

The decision is **forward only**, like the traceability one above: audit 15 found eight such defects typed `Tarea` in
the window of 2026-12-02 to 2026-12-17 (FRESCO-1387, 1414, 1416, 1419, 1420, 1426, 1434, 1435); the six already
`Finalizada` stay as they are, and only the two still open (FRESCO-1434 and 1435) were retyped. Retyping a closed card
means filling severity and root cause for a fix nobody measured at the time. A card retyped from `Tarea` needs the
Jira bulk-move API (a team-managed project cannot change the type by edit) and `error_type` and `root_cause` set
afterwards by REST.

## Where this plugs in

- **`bug-fix-workflow.md`** — Phase 3 (reproduction-or-rejection gate) and Phase 7
  (close confirmations) are the **defect-specific instance** of this DoD. The
  FRESCO-281 / 282 / 313 contracts enumerated there are the "Defect" row above.
- **`/sprint-development`** — Stage 3's Spec Compliance Matrix is the "Feature story"
  row's gate; Gotcha 13 (structured QA fields) is part of the "Defect" row.
- **`audit-process.md` §2 / §3** — "one remediation epic open at a time" depends on
  *every* child actually being done by this definition before the next audit epic
  opens; §3 is the summary of this document.

## Revisit triggers

Loosen or restructure this when:

- A dedicated QA phase / repo comes online and owns the defect close gates directly
  (the FRESCO-281/282/313 contracts move there), **or**
- Fixed sprints with a formal Definition of Done ceremony are adopted (this becomes
  the team's DoD checklist, maintained there), **or**
- The `Rechazos` vs `Finalizada` distinction stops being meaningful in the Jira
  workflow (e.g. the workflow is redesigned).

Until then: a ticket is done when its finding's metric is zero, or the residue is a
named, ticketed, concrete follow-up.
