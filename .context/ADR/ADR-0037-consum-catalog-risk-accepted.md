# ADR-0037 — Consum catalog and prices: run the connector under accepted risk while the consent request is unanswered

- **Status:** Accepted (2026-10-01, founder)
- **Date:** 2026-10-01
- **Deciders:** Founder (Basi Montes)
- **Tags:** product-scope, data-access, legal-risk, supermarket-data-layer
- **Supersedes:** —
- **Superseded by:** —

---

## Context

Fresco already shows Consum prices in the shopping list (FRESCO-520). The data is a generated file, `lib/grocery/consum-catalog.generated.ts`, built by `scripts/gen-consum-catalog.ts` from Consum's public, unauthenticated storefront API (`tienda.consum.es/api/rest/V1.0/catalog/product`). The generator runs by hand, caches locally, and nothing on the request path calls Consum.

`ADR-0036` makes the legal state of each chain executable: the connector registry only runs a connector whose `permiso` is `concedido` or `riesgo-aceptado`, with a reference to the document that justifies it. `ADR-0028` gives Mercadona `riesgo-aceptado` and explicitly says it does NOT extend to other chains.

Consum is `pendiente`. A written consent request was sent on 2026-09-29 with a one-week deadline (FRESCO-764). There is no reply, and silence is not consent.

FRESCO-767 wrapped both catalogs as connectors and registered only Mercadona. FRESCO-768 fills `MappedGroceryItem.precios` through the registry, so Consum items carry `precios: []` and still show their price through the old fields. FRESCO-769 removes those old fields. Without a decision, that step makes Consum prices disappear from the shopping list.

**Consum's own terms.** The legal notice (`consum.es/condiciones-de-uso`, read from a search excerpt on 2026-10-01, not end to end) says no section of the site may be "reproducido, distribuido, transmitido, copiado, comunicado públicamente ni transformado, en todo o en parte [...] sin consentimiento de CONSUM", and that using any part of the content "queda sujeta a la necesidad de solicitar autorización previa de CONSUM". As with Mercadona, copying and displaying their catalog and prices inside Fresco falls inside that clause, so without their consent this is knowingly operating against a stated term, not an ambiguous automation question.

**How this differs from Mercadona.** Mercadona's weekly refresh reads a community dataset (`datania/mercadona-catalog`) and adds no requests to Mercadona (FRESCO-762). Consum's generator calls Consum's storefront API directly, one search per canonical ingredient. The exposure is therefore larger than Mercadona's, even though the volume is small and the run is manual.

## Decision

We will run the Consum connector under `riesgo-aceptado`, citing this ADR as `permisoRef`, and register it in `registroSupermercados`. The scope is the same as `ADR-0028`:

1. Read catalog and price data only, shown to the shopper inside Fresco. No resale, no cart or checkout, no account use.
2. The data stays in the committed generated catalog. Nothing on the request path calls Consum. Any new code that calls Consum's endpoints (for example the runner of FRESCO-770) needs this ADR's risk read again and must keep batches small.
3. The risk is accepted knowingly, not resolved. The consent request stays open.

**Revocation.** If Consum answers no, asks us to stop, or blocks the generator, the connector goes to `rechazado` (or is removed from the registry), the Consum fields stop being shown, and this ADR is superseded. Revocation is one line in `registry.ts` plus dropping the generated file.

**Not covered.** Other chains (Dia, Alcampo, Carrefour). Each needs its own reading of its terms (FRESCO-763, FRESCO-765, FRESCO-766).

## Consequences

- **Positive:** FRESCO-769 can remove the per-chain fields without taking Consum prices off the shopping list. The permission gate keeps working as designed: Consum runs because a document says so, not because the code skipped the gate.
- **Negative / trade-offs:** Fresco knowingly uses data against a clause of Consum's terms, with no contract and no notice if Consum changes or blocks the API. A cooperative with a local brand may react more visibly than a large chain to a small app. If the generator is blocked, Consum prices go stale or disappear, and there is no fallback source.
- **Neutral / follow-ups:**
  - A written reply from Consum (an email counts) scoped to "read catalog and price data, display it in Fresco, no resale, no cart" would turn `riesgo-aceptado` into `concedido` and make this ADR obsolete.
  - Re-read Consum's full legal notice before accepting; this draft quotes it from a search excerpt.
  - The `permiso` of the registered connector changes from `pendiente` to `riesgo-aceptado` with `permisoRef: 'ADR-0037'` once this ADR is Accepted.

## Update 2026-10-06 (FRESCO-790): terms read end to end, kill-switch proved

The Decision above is unchanged and stays `riesgo-aceptado`. What this update adds:

- **Consum's terms, read end to end.** The full page `consum.es/condiciones-de-uso` was extracted and read on 2026-10-06 (about 68,000 characters), not from a search excerpt. The clause the ADR relied on is confirmed word for word: no section of the site may be "reproducido, distribuido, transmitido, copiado, comunicado públicamente ni transformado, en todo o en parte [...] sin consentimiento de CONSUM", and any use "queda sujeta a la necesidad de solicitar autorización previa de CONSUM y/o terceros titulares legítimos". Nothing softens it.
- **What the terms do not say.** They say nothing about automated access, robots or scraping, nothing about third-party use of catalog data, and nothing that disclaims price accuracy. Section 6 says the prices shown are PVP with VAT included and that Consum guarantees, to its own online customers, the price of the day the order was placed. So a price shown in Fresco on a later day can differ from the one Consum would charge, which is why the shopping list now says the prices are indicative.
- **Links.** The legal notice has a "HIPERENLACES" section: links to consum.es are authorized only under conditions listed there, and any other link "requerirá de la autorización escrita de CONSUM". The list of conditions did not survive the page extraction, so it is NOT verified whether our deep links to `tienda.consum.es` product pages meet them. They are covered by this same accepted risk and by the same revocation.
- **Kill-switch.** The revocation described above is now a tested procedure, documented in `lib/grocery/supermarket/registry.ts`: delete the connector from the array and no price and no link reach the shopper (shopping list, weekly cost, savings cards). `lib/grocery/map-item.test.ts` ("Consum kill-switch (ADR-0037)") covers removal, `permiso: 'rechazado'`, a missing `permisoRef`, and Mercadona staying untouched.
- **Shown to the user.** The shopping-list summary says the prices are indicative, names the chains that priced a row and points to the date on each item; the Terms of Service have a section "Precios y enlaces de supermercados" that says the same without naming any chain.
- **Still open.** No reply from Consum to the 2026-09-29 request (FRESCO-764, deadline about 2026-10-06). The lawyer's opinion on database rights, or a dated decision to keep accepting the risk, is still pending (FRESCO-790).

## Update 2026-10-09 (FRESCO-790): risk acceptance dated, review scheduled

The founder decided on 2026-10-09 to keep accepting the risk instead of commissioning the lawyer's opinion now. The Decision stays `riesgo-aceptado`; this update only gives it an owner, a date and a condition.

- **Decision.** Keep showing Consum prices and links under `riesgo-aceptado`, with the indicative-prices clause visible on `/shopping-list` and in the Terms.
- **Review date.** 2026-11-06, or earlier if Consum answers the 2026-09-29 request (FRESCO-764) or sends any objection.
- **Condition for public launch.** A lawyer's opinion on database rights is required BEFORE the public launch. Accepting the risk now does not waive it.
- **Revocation.** Unchanged: delete the connector from the array in `lib/grocery/supermarket/registry.ts`. Tested in `lib/grocery/map-item.test.ts` ("Consum kill-switch (ADR-0037)").
- **Still blocked.** FRESCO-772 (live Consum connector) does not start until Consum answers.

## Update 2026-11-11 (FRESCO-1192): weekly refresh of the catalog, risk read again

Consum prices stop showing 30 days after the date the generated file carries (FRESCO-1028, FRESCO-1177), and the generator was only ever run by hand. Point 2 of the Decision says new code that calls Consum's endpoints needs this ADR's risk read again, so the question was put to the founder with a recommendation, and on 2026-11-11 the founder chose to schedule the refresh under the same `riesgo-aceptado`, over withdrawing Consum.

- **What runs.** `.github/workflows/refresh-consum-catalog.yml`, weekly, runs `scripts/gen-consum-catalog.ts` and opens a PR with the regenerated catalog and ingredient dictionary. About 160 searches per run, two at a time with a pause after each. Nothing on the request path calls Consum; point 2's first half still holds. This is a batch job, not the live connector of FRESCO-772, which stays blocked.
- **Kept small and visible.** The generator stops before it writes when more than one search in twenty fails, so a blocked or changed Consum cannot turn into a catalog with no prices; the run then fails and opens an issue. Every PR lists the entries that are new, whose product changed or that are gone.
- **Revocation.** One more step than before: besides the registry line, disable the workflow (`docs/workflows/supermarket-data-withdrawal.md`). If Consum answers no, asks us to stop or blocks the generator, both go.
- **Review.** The review date of the 2026-10-09 update, 2026-11-06, passed without a recorded review. A new date is the founder's to set; it is not set here.

## Update 2026-12-01 (FRESCO-1350): the missed review is read, risk kept, next review dated

The review date of the 2026-10-09 update, 2026-11-06, passed with nobody reading the risk again; the weekly refresh of the previous update kept running in the meantime (audits 12 and 13, finding F2). On 2026-12-01 the founder decided to keep the risk, so the Decision stays `riesgo-aceptado`.

- **Decision.** Keep showing Consum prices and links, and keep the weekly refresh, under `riesgo-aceptado`. Nothing changes in scope: read catalog and price data only, shown inside Fresco, no resale, no cart.
- **Review date.** 2026-12-23, tracked by FRESCO-1344 (due the same day), or earlier if Consum answers the 2026-09-29 request (FRESCO-764) or sends any objection. The review reads the weekly refresh runs since this update, any reply from Consum, and whether the lawyer's opinion required before public launch is still pending.
- **So the date cannot pass unseen again.** `bun run adr:check` now warns about an Accepted ADR whose latest `Review date` line is in the past. A review that keeps the risk records the next date in a new update, and the warning clears.
- **Revocation.** Unchanged: the registry line in `lib/grocery/supermarket/registry.ts` plus disabling `.github/workflows/refresh-consum-catalog.yml` (`docs/workflows/supermarket-data-withdrawal.md`).

## Update 2026-12-15 (FRESCO-1344): review read, risk kept, next review dated

The review of 2026-12-23 was held early, on 2026-12-15. The Decision stays `riesgo-aceptado`. What the review read:

- **Weekly refresh.** `refresh-consum-catalog.yml` ran on schedule on 2026-11-18, 2026-11-25, 2026-12-03 and 2026-12-09, all successful, with no sign that Consum blocked or changed the storefront API. The PR of the 2026-12-09 run is still open at the time of writing.
- **Consum.** No reply to the 2026-09-29 request and no objection since the review of 2026-12-01. FRESCO-764 is `Aplazada` with a reopening condition of a written reply and a 60-day window ending 2027-01-16.
- **Lawyer's opinion.** Still pending and still required BEFORE the public launch. Keeping the risk does not waive it.

- **Decision.** Keep showing Consum prices and links, and keep the weekly refresh, under `riesgo-aceptado`. Scope unchanged: read catalog and price data only, shown inside Fresco, no resale, no cart.
- **Review date.** 2027-01-16, the end of the 60-day window of FRESCO-764, or earlier if Consum answers or sends any objection. The next review is tracked by its own card with that due date.
- **Revocation.** Unchanged: the registry line in `lib/grocery/supermarket/registry.ts` plus disabling `.github/workflows/refresh-consum-catalog.yml` (`docs/workflows/supermarket-data-withdrawal.md`).

## Update 2026-12-17 (FRESCO-1425): review read, risk kept, next review dated

The review set for 2027-01-16 was held early, on 2026-12-17, two days after the previous one. The Decision stays `riesgo-aceptado`. What the review read:

- **Weekly refresh.** `refresh-consum-catalog.yml` ran on schedule on 2026-12-16 and failed with "A refresh PR is already open" because the PR of 2026-12-09 was still open; that is a guard of the workflow, not a block by Consum, and the PR was merged on 2026-12-17. The runs before it (2026-11-18 to 2026-12-09) all succeeded.
- **Consum.** No reply and no objection, confirmed by the founder on 2026-12-17. FRESCO-764 stays `Aplazada`.
- **Lawyer's opinion.** Still pending and still required BEFORE the public launch. Keeping the risk does not waive it.

- **Decision.** Keep showing Consum prices and links, and keep the weekly refresh, under `riesgo-aceptado`. Scope unchanged: read catalog and price data only, shown inside Fresco, no resale, no cart.
- **Silence is not a refusal.** FRESCO-764 says that without a reply by 2027-01-16 the request is taken as denied and the card closed. This ADR reads it the other way: silence is neither consent nor refusal, so reaching that date closes the tracking card but does not revoke the connector. Only a written no, a request to stop or a block does.
- **Review date.** 2027-03-16, another 60 days, or earlier if Consum answers or sends any objection. The next review is tracked by FRESCO-1432 with that due date.
- **Revocation.** Unchanged: the registry line in `lib/grocery/supermarket/registry.ts` plus disabling `.github/workflows/refresh-consum-catalog.yml` (`docs/workflows/supermarket-data-withdrawal.md`).

## Alternatives considered

- **Keep Consum out of the registry and drop its prices at step 3.** Safest legally and fully reversible, but removes a price the app shows today and weakens the "real prices" promise for users near a Consum store.
- **Wait for Consum's reply before step 3.** Cleanest, and the deadline is about 2026-10-06, but it blocks the series on a third party that may never answer, and silence is not consent.
- **Switch to a community dataset like Mercadona's.** Lowers direct exposure, but no equivalent Consum dataset is known, and it would not change the clause on reproducing the content.

## References

- `ADR-0028` — Mercadona: same risk decision, same scope, and the "other chains are not covered" line.
- `ADR-0036` — source-agnostic supermarket data layer and the permission gate.
- `.context/design/supermarket-data-layer.md` §8 — migration path (steps 1 to 4).
- `scripts/gen-consum-catalog.ts`, `lib/grocery/consum-catalog.generated.ts` — how the data is obtained.
- Jira FRESCO-764 (consent request), FRESCO-767 and FRESCO-768 (connectors and normalized prices), FRESCO-769 (removal of per-chain fields), FRESCO-520 (Consum prices).
- `consum.es/condiciones-de-uso` — Consum's legal notice, consulted 2026-10-01.
- `docs/workflows/supermarket-data-withdrawal.md` — runbook to withdraw a chain's prices and links within hours, and what each switch controls (FRESCO-921).
