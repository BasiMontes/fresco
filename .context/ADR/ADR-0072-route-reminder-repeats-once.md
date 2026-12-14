# ADR-0072 — The route reminder repeats once after 5 idle tool calls and an unread route survives one more prompt, an experiment that amends ADR-0060 decision 4

- **Status:** Accepted
- **Date:** 2026-12-03
- **Deciders:** Founder (accepted on 2026-12-03 in the session of cards FRESCO-1382 and FRESCO-1383; drafted by an AI session; the code it records was reviewed by a clean-context subagent)
- **Tags:** instructions, hooks, experiment, amends-adr-0060
- **Supersedes:** — <!-- amends ADR-0060 decision 4 only; does not replace it -->
- **Superseded by:** —

---

## Context

ADR-0060 decision 4 says the `PostToolUse` re-surface gives ONE `ROUTE-PENDING:` line per prompt, on the first tool call that reads none of the binding sections. Measured on this machine's own Claude Code transcripts (`bun run instructions:audit`, last 30 days, 2026-12-03): recall of binding `ROUTE:` lines is **80.1%** (382 routes, 76 missed), against the 90% constant of the script. Nothing in the audit rubric scores that number, and no concrete harm from an unread section has been shown: it is a health measure of the tooling, not an incident (FRESCO-1381).

Two gaps follow from the code of `pendingRouteReminder` and `routeLines`, and from counts over the same transcripts (structure only, never text):

1. **One reminder is not enough.** In 35 of the 76 missed routes a `ROUTE-PENDING:` had fired in the turn and the agent kept working without opening the file.
2. **A message typed while the agent works wiped the earlier reminder.** `routeLines` replaced the pending set on every prompt. Turns with a queued message failed 28.6% of their routes (26 of 91) against 17.2% for ordinary turns (50 of 291), and 16 of those 26 had no reminder.

## Decision

We will keep ADR-0060 as written except decision 4, which changes in two ways, shipped as an experiment with a written exit:

1. **An unread route survives one more prompt** (FRESCO-1382, PR #1176). The previous prompt's unread section routes join the new pending set once; a `carried` field in the session record stops a second carry; carried routes only fill the room the fresh ones leave under `MAX_ROUTED_SECTIONS`.
2. **The reminder repeats once** (FRESCO-1383, PR #1177). If the pending routes are still unread after `ROUTE_REMIND_AGAIN_AFTER` (5) more tool calls that read none of them, one more `ROUTE-PENDING:` line fires, never more than `MAX_ROUTE_REMINDERS` (2) per prompt. A subagent's calls never advance the counter.

- **Review date.** 2026-12-23, the day of the next regular audit, or earlier once at least 50 routes and 30 routes in turns with a queued message have been written after the merge of #1177.
- **Exit rule.** At the review, run `bun run instructions:audit --days <N>` (N = days since the merge). If the global recall is not above the 80.1% baseline, X2 is reverted by setting `MAX_ROUTE_REMINDERS` to 1; the carry of point 1 stays, because it adds no reminder, and the note records that its effect alone was never separated. If recall is above the baseline, both stay and the number goes in an Update section here.
- The router, its lock fingerprint and the audit's counting do not change.

## Consequences

- **Positive:** the two measured gaps are closed at a small cost: at most one extra `ROUTE-PENDING:` line per prompt with unread routes, and a few extra state writes while a reminder is owed. The ceiling of both together is 93.5% only if every affected route were read; it is an upper bound, not a forecast.
- **Negative / trade-offs:** this contradicts decision 4 of an Accepted ADR, which is why this record exists. The two changes are live together, so the later measurement cannot separate their effects. More reminders can teach the agent to ignore them. A `grep` or `rg` on a section file counts as a read in the hook and in the audit, so a single search silences both reminders; the numbers agree with each other but the repeat loses force.
- **Neutral / follow-ups:** the 27 missed routes in turns with no tool call stay out of reach, because the reminder lives in `PostToolUse`. If recall stays low after the review, the first lead is to count only real reads (`Read`, `cat`, `bat`) in the hook and the audit at the same time. The instructions README and the hook header say what the code does; the text of ADR-0060 is left as the historical record.

## Alternatives considered

- **Leave the reminder at one per prompt.** Rejected for now: it leaves the 35 reminded-but-unread routes untouched, and the experiment is cheap to revert.
- **A `Stop` gate that blocks finishing while routes are unread.** Rejected: it would read the rule after the answer was written, so it raises the audit number without making the agent decide with the rule in front of it.
- **Change what the audit counts** (count reads in later turns, drop turns with no tool call, or open a turn at each queued message). Rejected: the queued-message boundary was measured and lowers recall (80.1% to 78.8% or 75.7%), and the other two change what the number means against earlier audits without changing the agent.
- **Repeat the reminder without a bound.** Rejected: it is the nagging ADR-0060 set out to avoid.
- **Lower the 90% target instead.** Not taken here: the owner chose to act on behavior first (2026-12-03); revising the target by written decision stays open at the review.

## References

- Cards FRESCO-1381 (measurements), FRESCO-1382 (carry), FRESCO-1383 (repeat); PRs #1176 and #1177.
- `.agents/hooks/personality-reinject.mjs` (`routeLines`, `pendingRouteReminder`, `normalizeRouteRecord`, `MAX_ROUTE_REMINDERS`, `ROUTE_REMIND_AGAIN_AFTER`), `cli/lib/instruction-router.test.ts`.
- ADR-0060 (decision 4, amended here), ADR-0056 (`instructions:audit`), `scripts/lib/instructions-audit.ts`.

---

## Update (2026-12-14): early review, both changes stay

The founder closed the review early, on 2026-12-14, nine days before the review date, and kept both changes.

- **Window.** Transcripts of the primary checkout from 2026-12-03 13:29 (+01:00), when the hook with both changes reached this checkout (reflog and file date). One machine, one checkout, no control group.
- **Result.** `bun run instructions:audit --days 11`: 150 binding routes, global recall **88.7%** (129 read in turn, 4 already read, 17 missed), above the 80.1% baseline and below the 90% target. A turn-level count over the same transcripts with the same turn model gives 158 routes, 89.2%.
- **Exit rule.** Not triggered: recall is above the baseline, so X2 stays at `MAX_ROUTE_REMINDERS` 2 and the carry stays.
- **Cost and benefit of X2.** 32 `ROUTE-PENDING:` lines for 158 routes (0.20 per route), of which 5 are second reminders in 5 turns (0.03 per route). 4 routes were pending when a second reminder fired, 2 were read after it and 2 were missed. That sample is too small to separate X2 from chance, and there is no window with only the carry.
- **Not verified.** The 30-routes-in-queued-turns condition for an early review could not be checked: the definition of a turn with a queued message behind the 28.6% figure is not written down, and three definitions tried here give 5, 89 and 88 routes. The 28.6% itself could not be reproduced. The founder closed the review anyway.
- **What stays open.** The 1.3 points to the 90% target. All 17 misses are in turns without a queued human message, so the hook change cannot reach them; the weakest sections are `agent-harnesses.md` (66.7%), `agent-context-map.md` and `agent-skills-and-mcps.md` (75.0%) and `agent-project.md` (77.8%). That work stays in FRESCO-1381.
