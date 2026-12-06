# `.context/ADR/` — Architecture Decision Records

Append-only log of the **important, hard-to-reverse** architectural decisions made on this project. One file per decision. Decisions are never deleted — they are **superseded** by newer ADRs that link back, so the history of _why the system is the way it is_ stays intact.

The point: a future human or AI session can read these instead of re-litigating a settled decision or silently violating an invariant it didn't know existed.

---

## What an ADR is (and is not)

An ADR captures a single decision: the context that forced it, the option chosen, the alternatives rejected, and the consequences the team accepted. It is a **source-of-truth document**, not a cache — nothing regenerates it, and it is committed to git like code.

It is the right artifact when a decision passes **both** gates:

| Gate                  | Question                                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------------------- |
| **1 — Architectural** | Does it shape system structure, a cross-cutting concern, or a system-wide invariant?                 |
| **2 — Hard to reverse** | Would changing it later mean touching many files, migrating data, or coordinating across the team? |

Examples that earn an ADR: auth/authorization model, data-access pattern, error/response contract, multi-tenancy model, state-management approach, API style (REST vs RPC vs GraphQL), a framework/library choice with real lock-in, deployment topology, a cross-cutting invariant every feature must uphold.

**NOT an ADR** (these have other homes):

- Bug fixes and their root causes → engram `mem_save` + the story's `bug-fix.md`.
- Local refactors, naming tweaks, formatting → just the commit.
- Single-use code or speculative abstraction → no record needed.
- **Story-local technical decisions** (which hook, which component, a one-file trade-off) → they stay in that story's `implementation-plan.md` under `## Technical Decisions`. Promote one to an ADR **only** when it passes both gates above.

---

## Status lifecycle

```
Proposed ──→ Accepted ──→ Superseded   (by ADR-NNNN, which links back)
                   └────→ Deprecated   (no longer applies; nothing replaces it)
```

- **Proposed** — drafted, under discussion, not yet binding.
- **Accepted** — binding. Downstream work must honor it.
- **Superseded** — a newer ADR replaces it. Set `Superseded by: ADR-NNNN`; the new ADR sets `Supersedes: ADR-MMMM`. **Do not edit the old decision body** — leave it as the historical record.
- **Deprecated** — the decision no longer applies and nothing replaces it (e.g. the feature was removed).

**Append-only.** Never delete an ADR file. Never rewrite a decision after it is Accepted — supersede it with a new one. The only in-place edit allowed on an Accepted ADR is flipping its `Status` line and adding the `Superseded by` / `Deprecated` pointer.

---

## How to write one

1. Copy [`ADR-NNNN-template.md`](./ADR-NNNN-template.md) to `ADR-<NNNN>-<slug>.md`.
   - `<NNNN>` = next free 4-digit number, zero-padded (`0001`, `0002`, …). Numbers are never reused.
   - `<slug>` = short kebab-case summary (`unified-api-authentication`, `event-sourced-orders`).
2. Fill every section. If a decision is still open, set `Status: Proposed` and say what's unresolved.
3. Add a row to the **Index** below.
4. If it supersedes an existing ADR, wire both directions (`Supersedes` / `Superseded by`) and flip the old one's `Status`.

Who authors: a human architect directly, **or** an AI workflow that detected an ADR-worthy decision and drafted it for human approval — `/project-foundation` (SRS architecture phase, seeds the first batch) and `/sprint-development` (Stage 1 planning, promotes a story/feature decision that passes both gates). Either way, the human approves before `Status: Accepted`. The detection + authoring procedure for AI workflows lives in `.claude/skills/agentic-dev-core/references/adr-doctrine.md`.

---

## Index

| ADR | Title | Status | Supersedes | Superseded by |
| --- | ----- | ------ | ---------- | ------------- |
| [ADR-0001](./ADR-0001-behavioral-learning-moat.md) | Behavioral-learning moat as the Free/Pro pricing boundary | Accepted | — | — |
| [ADR-0002](./ADR-0002-position-swaps-bypass-learning-trigger.md) | Slot-position swaps must bypass `recipe_learning_trigger` | Accepted | — | — |
| [ADR-0003](./ADR-0003-guest-auth-anonymous-sign-in.md) | Guest-mode authentication via Supabase Anonymous Sign-In | Accepted | — | — |
| [ADR-0004](./ADR-0004-guest-data-reassignment-on-email-conflict.md) | Guest-data reassignment on email conflict: password-verified, service-role-only RPC | Accepted | — | ADR-0022 (verification step only) |
| [ADR-0005](./ADR-0005-deterministic-menu-slot-selection.md) | Deterministic algorithm fills the 21 menu slots (title's "Gemini for the Pro explanation" clause is now historical — pipeline is 100% LLM-free, see the ADR's 2026-09-02 status note) | Accepted | — | — |
| [ADR-0006](./ADR-0006-pro-learning-loop-driven-by-personal-marks.md) | Pro learning loop keyed off personal cocinada/descartada marks, not raw calendar presence | Accepted | — | — |
| [ADR-0007](./ADR-0007-stripe-checkout-hosted-webhook-driven-subscription.md) | Stripe Checkout (hosted) + webhook-driven subscription state | Accepted | — | — |
| [ADR-0008](./ADR-0008-scorerecipe-personal-engagement-nudge-pro-only.md) | `scoreRecipe()` personal engagement nudge, Pro/Family-only, sourced from `meal_plan_recipes.estado` | Accepted | — | — |
| [ADR-0009](./ADR-0009-sentry-error-tracking.md) | Sentry as the error-tracking vendor (client/server/edge) | Accepted | — | — |
| [ADR-0010](./ADR-0010-postgres-atomic-counter-rate-limiting.md) | Rate limiting on Edge Functions via a Postgres atomic-counter table, no external dependency | Accepted | — | — |
| [ADR-0011](./ADR-0011-pg-cron-pg-net-scheduled-http-triggers.md) | `pg_cron` + `pg_net` for scheduled HTTP-triggered jobs (Edge Function invocation) | Accepted | — | — |
| [ADR-0012](./ADR-0012-web-push-library-for-vapid-payload-encryption.md) | `web-push` npm library for VAPID signing + payload encryption | Accepted | — | — |
| [ADR-0013](./ADR-0013-posthog-product-analytics.md) | PostHog as the product-analytics vendor (EU region, client + server capture) | Accepted | — | — |
| [ADR-0014](./ADR-0014-testing-architecture-playwright-bdd.md) | Testing architecture stays `playwright-bdd`; do not migrate to KATA | Superseded | — | ADR-0018 |
| [ADR-0015](./ADR-0015-stripe-subscription-reconciliation-job.md) | Daily `pg_cron`→`pg_net`→Next.js route reconciles `user_profiles` subscription state against Stripe | Accepted | — | — |
| [ADR-0016](./ADR-0016-local-fork-of-agentic-skills.md) | Local fork of the agentic skills; we do not track upstream (`bun run up`) | Superseded | — | ADR-0039 |
| [ADR-0017](./ADR-0017-ci-e2e-local-supabase-stack.md) | CI e2e runs against an ephemeral local Supabase stack, not the prod project | Accepted | — | — |
| [ADR-0018](./ADR-0018-e2e-test-architecture-revisit-threshold.md) | E2E test architecture revisit: CI wall-clock is the binding revisit trigger, not scenario count | Accepted | ADR-0014 | — |
| [ADR-0019](./ADR-0019-security-response-headers-and-csp.md) | Explicit security response headers + enforcing nonce-based Content-Security-Policy | Accepted | — | — |
| [ADR-0020](./ADR-0020-single-supabase-project-until-pro.md) | One Supabase project for all environments until Supabase Pro; explicit reopen triggers | Accepted | — | — |
| [ADR-0021](./ADR-0021-progressive-signup-otp-deliverability.md) | Keep the Gmail-SMTP email OTP for progressive signup through the early cohort; deliverability now measured | Accepted | — | — |
| [ADR-0022](./ADR-0022-guest-reassignment-verify-via-session-token.md) | Guest-data reassignment verifies target ownership via a session token + rate limit, not a server-side password sign-in | Accepted | ADR-0004 (verification step only) | — |
| [ADR-0023](./ADR-0023-delete-account-recent-reauth.md) | `delete-account` requires a recent re-authentication (verified as a token, per ADR-0022) + a per-user rate limit | Accepted | — | — |
| [ADR-0024](./ADR-0024-component-test-infra-happy-dom-rtl.md) | Component tests run on happy-dom + React Testing Library, registered globally for `bun test` | Accepted | — | — |
| [ADR-0025](./ADR-0025-cookie-consent-gate-strategy.md) | Cookie consent gates `posthog.init()` itself, not `opt_out_capturing_by_default` | Accepted | — | — |
| [ADR-0026](./ADR-0026-db-integration-test-layer.md) | DB-integration tests (`bun test`, real Postgres) run against the Supabase CLI local stack in a dedicated CI job, never a hosted project | Accepted | — | — |
| [ADR-0027](./ADR-0027-supermarket-integration-out-of-blacklist.md) | Supermarket integration + price comparison removed from the Out-of-Scope Blacklist; bounded to zero-cost (export + affiliate) by the standing no-extra-spend constraint | Accepted | — | — |
| [ADR-0028](./ADR-0028-mercadona-read-api-read-write-distinction.md) | Mercadona catalog/price read API is a distinct, unblocked surface from the cart-write API; production use gated on a founder ToS/legal decision | Accepted | — | — |
| [ADR-0029](./ADR-0029-static-csp-public-routes.md) | Build-time CSP nonce for a small allowlist of fully-static public routes (`/`, `/sobre-nosotros`), regains CDN caching without weakening `script-src`; carves a narrow exception into ADR-0019's ratified posture | Superseded | — | ADR-0030 |
| [ADR-0030](./ADR-0030-static-csp-public-routes-rejected.md) | Rejects ADR-0029's implementation: the only Next.js mechanism (multiple root layouts) forces a full page reload on landing→login/signup, the app's primary conversion path — not worth the TTFB win | Accepted | ADR-0029 | — |
| [ADR-0031](./ADR-0031-edge-nonce-substitution-spike.md) | Edge-cache + nonce-substitution spike: confirmed viable (single nonce reused across all 62 script tags, tested substitution), but only recovers TTFB not bfcache; production wiring scoped to a separate future ticket | Accepted | — | — |
| [ADR-0032](./ADR-0032-ingredient-substitution-catalog-invoker-rpc.md) | Ingredient substitution: global curated catalog (never mutates `recipes`) + `SECURITY INVOKER` RPC with no identity parameter, diverging from `get_filtered_recipes`'s `DEFINER`+`p_user_id` pattern | Accepted | — | — |
| [ADR-0033](./ADR-0033-per-slot-ingredient-substitution-storage.md) | Per-slot ingredient substitution: nullable jsonb column on `meal_plan_recipes` + `SECURITY INVOKER` RPC relying on existing RLS (`mpr_update_own`) for ownership, no identity parameter | Accepted | — | — |
| [ADR-0034](./ADR-0034-defer-client-sentry-init.md) | Defer client-side Sentry init to idle time (dynamic import): ~358 KiB less unused JS on the critical path, at the cost of not capturing client errors that fire before the SDK's idle-scheduled load completes | Accepted | — | — |
| [ADR-0035](./ADR-0035-supabase-session-cookie-stays-js-readable.md) | Supabase session cookie stays JS-readable (no `httpOnly`, no BFF): the enforcing nonce CSP of ADR-0019 plus 1h JWT and refresh-token rotation cover XSS token theft; a BFF would rewrite 32 client files and still not stop in-session abuse | Accepted | — | — |
| [ADR-0036](./ADR-0036-supermarket-data-layer-source-agnostic.md) | Supermarket price data: one source-agnostic product contract (the price is always the whole pack), a permission gate enforced in code (fail-closed), and a Postgres price model; refresh only what menus need, in budgeted batches | Accepted | — | — |
| [ADR-0037](./ADR-0037-consum-catalog-risk-accepted.md) | Consum catalog and prices: run the connector under accepted risk (mirrors ADR-0028 for Mercadona) while the written consent request is unanswered; revocable in one line | Accepted | — | — |
| [ADR-0038](./ADR-0038-multi-harness-single-source.md) | One instruction source (`AGENTS.md`) and one skill store (`.agents/skills/`) for three harnesses (Claude Code, OpenCode, Codex); each reaches them through a generated shim, alias or native discovery. Renumbered from a duplicate ADR-0002 (FRESCO-789) | Accepted | — | ADR-0046, ADR-0048 |
| [ADR-0039](./ADR-0039-skills-sync-with-protected-doctrine.md) | Skills are synced from the boilerplate; project-owned doctrine is protected from the sync (`updater.protected_paths` + a grep test) | Accepted | ADR-0016 | — |
| [ADR-0040](./ADR-0040-consent-registry-append-only.md) | Consent registry: an append-only `user_consents` table written under the user's own RLS with a column-level INSERT grant; the version is the server's | Accepted | — | — |
| [ADR-0041](./ADR-0041-ui-data-access-through-lib-client-api.md) | The UI reaches data through plain `lib/` functions (`lib/client-api`); `components/` owns hooks and never imports a Supabase client; route handlers orchestrate, they do not query | Accepted | — | — |
| [ADR-0042](./ADR-0042-recipe-ingredient-quantities-parallel-column.md) | Catalog recipes carry ingredient quantities in a parallel `ingredientes_cantidades` column (checked in the DB), not by reshaping `ingredientes_principales` | Accepted | — | — |
| [ADR-0043](./ADR-0043-stripe-in-edge-functions-only-for-account-deletion.md) | Stripe is called from Edge Functions only to cancel billing and delete the customer on account deletion; failure blocks the deletion | Accepted | — | — |
| [ADR-0044](./ADR-0044-server-analytics-requires-stored-consent.md) | Server-side PostHog events are sent only when `user_profiles.analytics_consent` is true (the cookie-banner decision stored in the database); null and errors suppress | Accepted | — | — |
| [ADR-0045](./ADR-0045-forensic-measurements-ledger.md) | Doctrine keeps the why; the measured figures and dates live here | Accepted | — | — |
| [ADR-0046](./ADR-0046-harness-agnostic-commit-trailers.md) | Harness-agnostic forensic trailers on every agent commit | Accepted | ADR-0038 | — |
| [ADR-0047](./ADR-0047-harness-level-mcps-and-capabilities.md) | Remote API-key MCPs run at harness level; skills resolve tools by capability | Accepted | — | — |
| [ADR-0048](./ADR-0048-skill-plus-mode-invocation.md) | A skill is invoked by its name plus a mode; the command-alias layer is retired | Accepted | ADR-0038 | — |
| [ADR-0049](./ADR-0049-discovery-runs-without-approval-gate.md) | Unattended `discovery` runs create within the per-run cap; no approval gate | Accepted | — | — |
| [ADR-0050](./ADR-0050-adoption-contract.md) | Adopting an existing app: two layers, nine owner decisions, one measured contract | Accepted | — | — |
| [ADR-0051](./ADR-0051-progressive-disclosure-of-instructions.md) | Progressive disclosure of the project instructions: an always-on L0, routed sections, a hook that names what to read | Accepted | — | — |
| [ADR-0052](./ADR-0052-varlock-env-schema-and-launch.md) | varlock owns the env schema and launches the agent harnesses | Accepted | — | ADR-0058 |
| [ADR-0053](./ADR-0053-secret-manager-advanced-option.md) | Secret values live in `.env` by default; a secret manager is the advanced, provider-agnostic opt-in | Accepted | — | ADR-0058 |
| [ADR-0054](./ADR-0054-mcp-env-loader.md) | Every MCP server reads `.env` through one filtered varlock loader; the plaintext harness copies are retired | Accepted | — | — |
| [ADR-0055](./ADR-0055-declared-harnesses.md) | A project declares the harnesses it uses; the gates check only those, the boilerplate checks all three | Accepted | — | — |
| [ADR-0056](./ADR-0056-instructions-maintenance-locks.md) | Keeping progressive disclosure from eroding: a placement doctrine, one edit procedure, three lint locks and a recall audit | Accepted | — | — |
| [ADR-0057](./ADR-0057-no-shell-autoloader.md) | No shell autoloader: each process loads its own config, nothing exports `.env` into a shell | Accepted | ADR-0052, ADR-0054 | ADR-0058 |
| [ADR-0058](./ADR-0058-retire-harness-launchers.md) | Retire the harness launch scripts: a harness opens as its bare binary, no secret enters its process | Accepted | ADR-0052, ADR-0053, ADR-0057 | — |
| [ADR-0059](./ADR-0059-documentation-contracts.md) | Documentation contracts: region markers, a push and CI gate with a `Docs-Checked:` escape, an edit-time reminder | Accepted | — | — |
| [ADR-0060](./ADR-0060-route-adherence.md) | Routes the agent actually reads: a scoped, ranked and capped `ROUTE:` cue, re-surfaced once on Claude Code, and hook groups that reach every project | Accepted | — | — |
| [ADR-0061](./ADR-0061-stripe-mode-guard.md) | Stripe mode guard: the Stripe mode is a fact of the shared database (deploy key, `billing_mode`, profile), not of the deploy that receives the event | Accepted | — | — |
| [ADR-0062](./ADR-0062-stripe-webhook-transient-failures-retry.md) | Stripe webhook: a transient Stripe failure answers 500 so Stripe retries; subscription state is decided from the live subscription | Accepted | — | — |
| [ADR-0063](./ADR-0063-recipe-learning-once-per-user-no-rating.md) | Recipe learning counts once per user and recipe, and the rating signal is retired | Accepted | — | — |
| [ADR-0064](./ADR-0064-recipe-tag-coherence-barrier-in-the-database.md) | An active recipe cannot be saved with allergen or diet tags that contradict its text | Accepted | — | — |
| [ADR-0065](./ADR-0065-browser-sentry-starts-after-cookie-consent.md) | The browser Sentry SDK starts only after the visitor accepts cookies | Accepted | — | — |
| [ADR-0066](./ADR-0066-launch-legal-texts-without-a-lawyer-until-revenue.md) | Launch legal texts: AI-assisted review and accepted risk until revenue pays for a lawyer | Accepted | — | — |
| [ADR-0067](./ADR-0067-recipe-season-is-computed-from-its-ingredients.md) | A recipe's season is computed from its ingredients and the database refuses one that does not fit | Accepted | — | — |
| [ADR-0068](./ADR-0068-recipe-season-also-reflects-the-dish.md) | A recipe's season also reflects when the dish is wanted: stews, soups and legume dishes go to autumn and winter | Accepted | — | — |
| [ADR-0069](./ADR-0069-guest-email-change-needs-a-database-grant.md) | A guest's pending email can only be written with a one-shot database grant, created by the app route after captcha and limits | Accepted | — | — |
| [ADR-0070](./ADR-0070-recipe-marks-outlive-their-week.md) | The cocinada and descartada marks of a week outlive that week: they are archived when a plan is deleted | Accepted | — | — |
| [ADR-0071](./ADR-0071-pro-soft-preferences-amend-the-moat.md) | Pro adds soft menu preferences (cuisines, goal, level) next to the behavioral-learning moat; amends ADR-0001 | Accepted | — | — |
| [ADR-0072](./ADR-0072-route-reminder-repeats-once.md) | The route reminder repeats once after 5 idle tool calls and an unread route survives one more prompt, an experiment with a review date that amends ADR-0060 decision 4 | Accepted | — | — |

> Keep this table in sync whenever an ADR is added or its status changes. It is the fast index every session reads first. `bun run adr:check` (part of `repo:check`) fails on a file missing from this table, a duplicate number, a status that disagrees with the file, or an ADR left `Proposed` for more than 14 days. It also warns (without failing) about an Accepted ADR whose latest `- **Review date.** YYYY-MM-DD` line is in the past; record the next date in an `## Update` section.

### Upstream numbers

Files synced from the boilerplate cite its ADR numbers, and this project renumbered those ADRs on import. Read an upstream citation through this table. `bun run adr:reconcile` keeps it: run it right after `bun sync` (dry run by default, `--yes` writes), then `bun run adr:check`.

<!-- upstream-adr-map:start -->

| Upstream | Ours |
| --- | --- |
| ADR-0002 | [ADR-0038](./ADR-0038-multi-harness-single-source.md) |
| ADR-0003 | [ADR-0045](./ADR-0045-forensic-measurements-ledger.md) |
| ADR-0004 | [ADR-0046](./ADR-0046-harness-agnostic-commit-trailers.md) |
| ADR-0005 | [ADR-0047](./ADR-0047-harness-level-mcps-and-capabilities.md) |
| ADR-0006 | [ADR-0048](./ADR-0048-skill-plus-mode-invocation.md) |
| ADR-0007 | [ADR-0049](./ADR-0049-discovery-runs-without-approval-gate.md) |
| ADR-0008 | [ADR-0050](./ADR-0050-adoption-contract.md) |
| ADR-0009 | [ADR-0051](./ADR-0051-progressive-disclosure-of-instructions.md) |
| ADR-0010 | [ADR-0052](./ADR-0052-varlock-env-schema-and-launch.md) |
| ADR-0011 | [ADR-0053](./ADR-0053-secret-manager-advanced-option.md) |
| ADR-0012 | [ADR-0054](./ADR-0054-mcp-env-loader.md) |
| ADR-0013 | [ADR-0055](./ADR-0055-declared-harnesses.md) |
| ADR-0014 | [ADR-0056](./ADR-0056-instructions-maintenance-locks.md) |
| ADR-0015 | [ADR-0057](./ADR-0057-no-shell-autoloader.md) |
| ADR-0016 | [ADR-0058](./ADR-0058-retire-harness-launchers.md) |
| ADR-0017 | [ADR-0059](./ADR-0059-documentation-contracts.md) |
| ADR-0018 | [ADR-0060](./ADR-0060-route-adherence.md) |

<!-- upstream-adr-map:end -->

---

## References

- Template: [`ADR-NNNN-template.md`](./ADR-NNNN-template.md)
- AI detection + authoring doctrine: `.claude/skills/agentic-dev-core/references/adr-doctrine.md`
- Where this folder sits in the bigger map: `.context/README.md` and root `CONTEXT.md` §6
- Decisions about _the framework itself_ (why the repo is structured this way) live in `CONTEXT.md` §6, not here. This folder is for decisions about **the product you are building** with the boilerplate.
