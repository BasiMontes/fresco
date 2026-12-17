---
id: project
title: "Project instructions"
load_when: "anything specific to this project: its own rules, conventions, exceptions and its reading of shared doctrine"
triggers: ["bit[aá]cora", "feature[- ]?map", "git:promote", "promot(e|ion)", "promoci[oó]n", "\\bhandoff\\b", "\\brelevo\\b", "\\bbreak-ui\\b"]
paths: [".context/bitacora.md"]
---

# Project instructions

> Section `project` of the project instructions: the PROJECT-OWNED overlay. Every other file in `.agents/instructions/` is shared doctrine that `bun sync` keeps in step with the boilerplate; this one holds what is true only for this repository, and no sync ever touches it. A rule here may narrow a shared rule for this project and must say which one; it never silently contradicts a Critical Rule.

<!-- Add one `##` heading per topic. Name the source of truth for any value that changes (Critical Rule #17); keep values themselves in `.agents/project.yaml` or the tracker. -->

## Project rules (each narrows a shared Critical Rule)

<!-- binds-in-section: project-owned narrowings of Rules 4, 11, 12 and 14; the L0 binding sentence of each rule stays in AGENTS.md -->

### Communication mode: caveman (narrows Rule 11)

The owner runs the `caveman` plugin at user level. When `~/.claude/skills/caveman/` is installed, reply in caveman level `full` by default: drop articles, fillers and pleasantries, fragments are fine, technical terms stay exact. Revert to plain prose only when the user asks for it ("normal mode", "habla normal", "stop caveman", "be verbose", "más detallado" or a clear equivalent). Code, commits, PR bodies and security warnings are always written in full sentences, as Rule 11 requires. Plugin not installed: this heading is a no-op, so no reply depends on it.

### Jira artifacts are written in Spanish (narrows Rule 12)

Every Jira issue and comment (epics, stories, acceptance criteria, scope, descriptions) is written in Spanish by default. This is a standing project override of the English default for tracker artifacts, not a per-ticket request, and it holds until the owner says otherwise. Every other repo artifact (code, commits, PRs, branch names) stays English.

### UI stories: no hard stop on a missing screen row (narrows Rule 14)

A story with UI whose screen has no row in `.context/design/master-design-plan.md` §8, or no plan at all, does NOT stop the work. Build live-UI-first against the current live UI, the `DESIGN.md` tokens and the Jira mockup, then add the screen's §8 row, plus a §5 divergence note if the build departed from a mockup, as part of the story. Hard-stop only when the screen is genuinely novel (no analog anywhere in the live UI AND no mockup), and then offer Rule 14's options (a), (b) and (c). Hand-authoring a mockup outside a design skill stays forbidden. Full contract: `.agents/skills/agentic-dev-core/references/ui-fidelity-doctrine.md`.

### Promotion to `main` (narrows Rule 4)

Whatever `git_strategy.policy.direct_push_to_protected` resolves to, a promotion to `main` runs through `bun run git:promote`: dry run first, `--yes` only after the user confirms. Never promote a SHA without a finished green staging PR Check, never with a placeholder identity, never a code commit without its `(#PR)`. The script and `docs/workflows/promotion.md` own the mechanics; the accepted host divergence and its compensating control live in `git_strategy.policy.accepted_divergences` of `.agents/project.yaml`.

### Supabase MCP is read-only and scoped to one project (narrows `[DB_TOOL]`, Rule 9)

`.mcp.json` launches the Supabase MCP with `--read-only --project-ref=<db_project_ref of .agents/project.yaml>` and an exact package version (FRESCO-1017). Reads (`execute_sql` with a `SELECT`, `list_tables`, `get_advisors`, `query_logs`, `list_migrations`) work; `apply_migration`, `deploy_edge_function` and any write do not. A schema change goes through the Supabase CLI (`stack.database.migrations_tool: supabase-cli`: `supabase db push --linked`, dry run first), and an Edge Function deploys from CI. Account tools (`list_projects`) are off because the server is project-scoped. The pins live in `cli/lib/agent-compatibility-contracts.ts` (on `updater.protected_paths`) and `scripts/mcp-pinned-versions.test.ts` fails on an unpinned package, so a bump is a reviewed diff there plus the three MCP configs.

## Agent discipline: read the destination, keep deviations, get a clean-context review

<!-- binds-in-section: project-owned discipline rules from audits 12 and 13 (FRESCO-1353); Rule #16 carries the read-the-destination principle, and the review record they name is the `## Spec compliance` of `/sprint-development` Stage 3 -->

### Read the destination before saying something is protected (narrows Rule 16)

Before saying that a change, a line or a file is protected, kept or safe, read it where it lives: `git show origin/main:<file>` for a file on `main`, the host setting for a branch rule, the deployed page for something served. A local branch, a handoff note or the memory of an earlier check is not the destination. It applies to the cleanup before an audit, to deleting a branch, and to any closing: a session that cleaned up on 2026-12-01 called a copyright line protected without reading `main`, where the same change had already landed.

### A deviation noted in a handoff is copied where git sees it

A handoff under `.session/` is git-ignored, so a deviation from a project rule that only the handoff holds disappears with the session. When a handoff notes one (a skill not loaded, a gate skipped, a rule bent for the session), the session also writes it in `.context/bitacora.md` or in the description of the PR it affected: the rule bent, why, and who was told. The 2026-12-01 interface cards loaded only `frontend-design` instead of the design set of Rule 14, and that deviation is recorded in the log.

### A PR that touches payments, migrations or authentication gets a clean-context review

A session that wrote a diff does not review it alone: the audits of 2026-12 found that agent sessions wrote nearly every commit of their window, so no second pair of eyes exists unless the workflow makes one. A PR of any type whose diff touches payments, a database migration or authentication is reviewed by a reviewer with fresh context: a subagent, or a session that did not write the diff. The paths of the three areas are `CLEAN_CONTEXT_PATHS` in `scripts/check-pr-spec-compliance.ts`, the one list the `spec-compliance` check enforces (FRESCO-1368). The verdict goes in the PR description as the `Review:` line of `## Spec compliance`, written `Review: clean-context (<reviewer>): <verdict>`, with each finding and its decision. The check fails the PR without that mark. It reads the mark and cannot prove who reviewed, and it runs on PRs, so a direct push to a protected branch skips it. The reviewer proposes and does not apply. A fresh-eyes pass by the session that wrote the diff does not satisfy this rule for these three areas.

## Browser support (read by `modern-web-guidance`)

Decided by the owner on 2026-11-17 after the `modern-web-guidance` skill asked for a documented policy. The baseline target is the `browserslist` key of `package.json`; the policy below says how new web-platform features relate to it.

<!-- binds-in-section: project-owned browser-support policy the modern-web-guidance skill asks AGENTS.md or CLAUDE.md to document; no shared rule carries it -->

- Use features that are **Baseline Widely available** without a fallback.
- Use **Baseline Newly available** features only behind feature detection, and make sure the page still works when they are missing.
- No polyfills. If a feature cannot degrade gracefully, redesign the interaction or leave the feature out.
- A feature that is not Baseline at all is not used in shipped UI.

## `break-ui`: worst-case data skill, with the owner's conditions

The `break-ui` skill (stress-tests a screen with the worst realistic data and reports each break with its fix) was adopted by the owner in FRESCO-1390 and installed in FRESCO-1431. It is a third-party skill committed as a pinned copy in `.agents/skills/break-ui/`, listed in `cli/install.ts`; `git log -- .agents/skills/break-ui` names the upstream commit it was taken from. Nothing in this section edits that copy, so an update is a reviewed diff of those two files.

<!-- binds-in-section: project-owned conditions the owner set when adopting break-ui (FRESCO-1390); the skill's own SKILL.md is third-party and must stay byte-identical to its pin -->

- **Never `bunx skills add` it over the repository.** Its package also ships skills we already hold (`emil-design-eng`), and the command would overwrite our copies. An update is a manual copy of `SKILL.md` and `CATALOG.md` at a named upstream commit, through a PR.
- **The data toggle is development-only.** The "Demo data / Worst case" switch lives under a route protected by the app's own login and is never reachable in production. It enters through a PR like any other code.
- **Local stack only, no hosted writes.** A run uses the local Supabase stack (why local is the place for authenticated checks: `.agents/skills/sprint-development/references/live-ui-validation.md` §3.6) and never writes to the hosted database. Reading a hosted row to know a real limit goes through the read-only Supabase MCP.
- **Report first, fix on request.** The skill stops after its report; each fix worth making gets its own card (FRESCO-1390 scope rule), never a "while I'm here" edit.

## Session log: `bitacora.md`

Append one entry to `.context/bitacora.md` ONLY when a session completes a Jira story, resolves a critical bug or ships a deploy. Never for trivial work, text edits or exploratory sessions.

<!-- binds-in-section: the parent CLAUDE.md and AGENTS.md carry the trigger on every session; this section holds the mechanics -->

- **Append blind**: `echo` a block with the shape `## <date> - <short title>` then `- Qué: ...`, `- Por qué: ...`, `- Siguiente: ...` into the file. NEVER read the file before writing.
- **Verify the last entry**: only with `tail -n 10 .context/bitacora.md`, never a full read.
- **Rotate** when the file passes 50 entries: `mv` it to `.context/bitacora-<range>.md` and restart `bitacora.md` with its header plus the last ~15 entries, never empty.
- The parent `CLAUDE.md` and `AGENTS.md` ("Session logging") point here as the source of truth for the trigger. If one says "every session", that is drift: fix it toward this section.

## Feature map sync: the business feature map

The map is the HTML one inside the `business-feature-context` skill (read it with `bun run context:map business-feature-context`); the old `.context/business/business-feature-map.md` is superseded (FRESCO-1274) and is never updated. Update the business feature map ONLY when an entire Epic closes or a major new business capability ships. Never for bugs, refactors or UI tweaks.

<!-- binds-in-section: project-owned trigger for the feature map; no shared rule carries it -->

- Read only the section of the domain being changed (a table, not the whole file), update it and rewrite that section. Do it when the story closes; skip it when the change is trivial.
- Refresh the whole map through `/project-context` mode `features`, not by hand.

## Git Strategy (this repository)

None recorded yet. `git-flow-master` reads the strategy and its policy from the `git_strategy:` block of `.agents/project.yaml`; an exception this project accepts on purpose (a host rule it bypasses, a divergence it keeps) is written here, with its reason, by the people who decided it.

## Project context skills

The `<aspect>-context` skills this project created (`/project-context context-skill`), one row each. The prompt hook routes a prompt that matches a row's Triggers to that skill's `SKILL.md`, and `bun run docs:check` counts a skill listed here as rostered. This file survives `bun sync`, so a row here keeps routing after every update; the shared skills section does not. Triggers are backticked, case-insensitive regexes separated by commas; write a `|` inside one as `\|`.

<!-- project-skills:start -->
| Skill | Load when | Triggers | Loaded by |
| --- | --- | --- | --- |
| `brag` | turning the project website into a short shareable launch video | `/brag`, `launch video`, `make a launch video` | the user |
| `resend-cli` | sending or managing transactional email through the Resend CLI | `\bresend\b`, `transactional email` | the user |
<!-- project-skills:end -->

## Retired planning files (FRESCO-1278)

`.context/dev-roadmap.md` and `.context/master-implementation-plan.md` are retired (owner decision of 2026-11-23, audit 10 finding F8): kept in git as the history of the MVP master sprints, not maintained, not a source of order. Ordering, blockers and what to work next come from a live tracker query. The shared doctrine that still mentions them (`agent-context-map.md`, `/sprint-development` Phase 0b, `/project-context`, `/product-management` sequencing) describes a project that keeps them; here the retired banner in each file and the Phase 0b override in `.agents/skills/sprint-development/SKILL.md` win.
