<!--
OWNER: /design-system screen-mapping phase (`.claude/skills/design-system/references/screen-design-mapping.md`).
UPSERT on re-run — never wipe existing screen specs, ratified divergences (§5), or the scorecard (§1).
Section numbers match the canonical layout so cross-references from /sprint-development and Critical Rule #14 resolve
(§0 Engagement rule · §1 Scorecard · §2 Frozen design contract · §4 Screen specs · §5 Divergence register ·
§8 US→Screen map · §9 Maintenance). §3/§6/§7 are intentionally absent.
-->

# Master Design Plan — Fresco

> **Status of this document.** Fresco is already fully built and shipped. This plan was created
> retroactively (FRESCO-294) to document the **current live UI**, screen by screen, and to give
> Critical Rule #14 and the ~9 skill files that reference `.context/design/master-design-plan.md`
> a real file to resolve against. It is **not** a forward-looking design: every screen spec below
> describes what IS in `app/**` + `components/**` today, tokenised against `DESIGN.md`.
>
> **No external mockup round-trip was ever run for this app.** There is no
> `.context/designs/<project>/` drop zone with Claude Design / Open Design bundles. The fidelity
> source for every screen is the **live UI itself** (LIVE-UI-FIRST, Rule 14). Where a screenshot
> mockup was used as *inspiration* during backlog seeding, it is cited as provenance in §4 and, where
> the build deliberately departed from it, recorded in §5.

---

## §0 — Engagement rule

Any story with UI **must** be looked up here before coding:

1. Find the story row in **§8 (US→Screen map)**. It names the screen(s) the story renders into.
2. Open that screen's spec in **§4**. Build against the spec + the `DESIGN.md` tokens it points at +
   the live components it names.
3. **LIVE-UI-FIRST.** The current live UI is the real fidelity source. Inspect and reuse the live
   components named in the spec first. A screenshot mockup (when one exists) is inspiration, not a
   pixel contract — do not re-derive a mockup detail the live UI already improved on.
4. If the story is **not in §8**, STOP and follow Rule 14's options: just-in-time screen brief
   (`/design-system` screen-mapping phase), spec-only ratification, or a user-approved
   `DESIGN.md`-only build. Then UPSERT a §4 spec + a §8 row so the next story isn't blocked.
5. A deliberate departure from a screen's spec or from `DESIGN.md` is a **defect** unless it is
   ratified in **§5** with a reason.

This ties into the `/sprint-development` design-fidelity gate (its input #10): sprint-dev reads this
file for every UI story, and falls back to `DESIGN.md`-only fidelity only when a screen has no §4 spec.

---

## §1 — Scorecard

Fidelity status per screen. `built` = shipped and in production; `partial` = shipped but a known gap
or placeholder remains; `missing` = specified and ratified but not built yet; `n/a` = not a user-facing fidelity surface.

| Screen | Route | Status | Notes |
|---|---|---|---|
| Landing / marketing site | `/` | built | 11 components in `components/landing/`. Rebuilt from an approved-content HTML mock with real tokens, not the mock's CSS (§5-A). **Restructure of FRESCO-1134 built 2026-11-06 (#912, `70399963`, on staging):** the order and sections of §4.1 "Restructure" are the target; `Layout` above is the order before it. |
| Login | `/login` | built | `app/login/page.tsx` + own `layout.tsx` (auth title). |
| Signup (email/password → OTP → guest-conflict reassign) | `/signup` | built | Multi-step. `app/signup/page.tsx` + `layout.tsx`. |
| Forgot password | `/forgot-password` | built | `app/forgot-password/page.tsx` + `layout.tsx`. |
| Update password | `/update-password` | built | `app/update-password/page.tsx`. |
| Onboarding wizard | `/onboarding` | built | `IdentityStep` + 4 wizard steps. `app/onboarding/page.tsx`, `components/onboarding/*`. |
| Home dashboard | `/menu` | built | `components/menu/*` — greeting, suggestion banner, available-recipes card, savings cards, latest-recipes row, insight card. |
| Weekly calendar | `/calendar` | built | `components/calendar/*` — horizontal-scroll grid, week nav, delete-week, generate-week. |
| Shopping list | `/shopping-list` | built | `components/shopping-list/*` — summary card, aisle headers, circular checkboxes, "Vaciar comprados". |
| Recipe library (catalog + personal + filter drawer + create dialog) | `/recipes` | built | `components/recipes/*` + `components/ui/filter-drawer.tsx`. |
| Recipe detail | `/recipes/[id]` | built | `components/recipes/recipe-detail.tsx`. Personal recipes: no edit/delete surface by design (feature-map gap 3). |
| Favorites | `/favorites` | built | `components/recipe/favorites-grid.tsx`, `favorite-recipe-card.tsx`. |
| Profile & account | `/profile` | built | `components/profile/*` — identity header, preferences form, Ayuda section, danger zone, Pro/subscription controls. |
| Notifications centre | `/notifications` | built | `components/notifications/*` — welcome, routes guide, recipe recs, payment-failed. Was a stub until EPIC-FRESCO-223. |
| QA testability guide | `/qa` | built | `app/qa/page.tsx` + `components/qa/*`. Static + one env-gated link. |
| Admin recipe management | `/admin/recipes` | built | `components/admin/*`. Gated by `ADMIN_USER_ID` env var. Internal tool. |
| App shell / navigation | wraps `/(app)/*` | built | `components/layout/app-shell.tsx`, `sidebar.tsx` (desktop), `bottom-tab-bar.tsx` (mobile), `sidebar-account.tsx`. |
| Legal modal | cross-cutting overlay | built | `components/legal/legal-modal.tsx`, `legal-links.tsx`. Triggered from signup, profile, landing footer. |
| Motion & transitions layer | cross-cutting | built | EPIC-FRESCO-244 — page transitions, list/card enter-exit, modal open/close, micro-interactions, `prefers-reduced-motion`. |
| Error & not-found screens | `error.tsx` / `global-error.tsx` / `not-found.tsx` | built | Safety net (TECHDEBT-FRESCO-46); `not-found.tsx` styled (DEFECT-FRESCO-182). |
| First-visit tour + replay row | overlay on `/(app)/*`, `/profile` Configuración | built | FRESCO-1197. Mockup ratified 2026-11-12 (§4.21); built in #986 to #989 and merged to `staging` through #990. Components in `components/onboarding/first-visit-tour/`, the replay row in `components/profile/ayuda-section.tsx`. Reviewed by the owner on the preview of #990 (2026-11-12). Screen reader pass still manual. |
| Landing hero, clay illustrations | `/` (hero, right column) | mockup ratified | FRESCO-1141. Mockup ratified 2026-11-12 (§4.23, option A), not built yet. Replaces the 8 Unsplash photos with 8 clay icons and a visible AI-illustration caption (divergence §5-AD). |
| Monthly summary + day-1 notice | `/resumen?mes=YYYY-MM`, card in `/notifications` | built | FRESCO-1399. Mockup ratified 2026-12-08 (§4.24), built in three PRs: database, the screen, the notice card with the bell dot. Six data blocks, a block with too little data is left out, the notice stays until the summary is opened. |
| Auth confirm | `/auth/confirm` | n/a | Route handler, no UI. |
| Dev skeleton-capture | `/dev/skeleton-capture` | n/a | Dev-only visual-regression tooling (`boneyard-js`). Not a fidelity surface. |

---

## §2 — Frozen design contract

**`DESIGN.md` at the repo root is the single source of truth for every token.** This plan owns
*screens*; `DESIGN.md` owns *tokens and components*. Token values are **not** duplicated here — read
them from `DESIGN.md`. Pointers:

> **`DESIGN.md` is at `version: beta` (v2, epic FRESCO-436).** The calm-editorial redesign is landing token-by-token; the pointers below track v2. Shipped so far: FRESCO-437 (contract), 438 (Fraunces on h1/h2), 439 (`surface-raised` + hairline cards, radii, hairline tags). A few §4 specs may still name a v1 token mid-migration — swept as each redesign card ships; see the v2 note under §5.

| Concern | Where in `DESIGN.md` |
|---|---|
| Design thesis ("un ritual semanal, no una app") — governs every visual decision | prose §Tesis |
| Colours (primary `verde corporativo`, secondary `naranja corporativo`, cream background, **v2 `surface-raised` card fill**, warm neutral + accent ramps, error clay-red) | frontmatter `colors:` + prose §Colors |
| **Colour discipline (v2)** — near-monochrome, one accent = CTA, tags lose fills (except `tag-allergen`), no decorative orange | prose §Colors → "Color discipline (v2)" |
| Typography (**v2: Fraunces display `h1`/`h2` ONLY; Figtree for `h3`–`h6` + card titles + button labels**, 15px body base) | frontmatter `typography:` + prose §Typography |
| Spacing (4.4px base unit, `space-1`…`space-8`, **v2 page-rhythm `space-12/16/24`**) | frontmatter `spacing:` + prose §Layout |
| Radii (**v2 option A: `sm` 6 / `md` 12 / `lg` 16 / `image` 16 / `card` 20 / `full` 999 — buttons & tags stay pills**) | frontmatter `rounded:` + prose §Shapes |
| Elevation (**v2: hairline border on every card**, then 3 warm-based shadow levels; `lg` for overlays only) | prose §Elevation & Depth |
| **Motion (v2)** — *intent* over the existing transitions-dev tokens (`--duration-*` / `--ease-*` in `globals.css`, FRESCO-247): prefer the calm end, add no new spring; `prefers-reduced-motion` already wired (FRESCO-244) | frontmatter `motion:` + prose §Motion |
| Components (button variants incl. `button-action` orange, **v2 hairline `tag` + `tag-allergen`**, `input` **+ focus ring**, `segmented-control`, `card` / `card-insight` / `card-pro` / **photo-forward `recipe-card`**, `nav-sidebar` / `nav-bottom-tab`, `icon` 2px stroke) | frontmatter `components:` + prose §Components |
| Logo lockups (`Logo base` / `Logo negativo` / `Logo naranja`) | prose §Overview |
| Amber WCAG-AA contrast rule (FRESCO-283/285/299/303) | prose §Do's and Don'ts |

Token-level fixes already **reconciled into `DESIGN.md`** and therefore *not* open divergences:
FRESCO-283 (amber CTA → near-black label), FRESCO-285/299 (`text-tertiary` darkened to `#6F5F43`),
FRESCO-303 (pricing feature-check colour), FRESCO-70 (sidebar on `primary` green), FRESCO-298 (icon
stroke held at 2px). See §5 for the screen-level divergences that remain ratified.

---

## §4 — Screen specs

Each spec: **purpose · layout · `DESIGN.md` tokens in play · live component(s) · checklist ·
provenance.** Since the UI is built, the spec describes what IS. Cross-story defects are tracked in
Jira / `.context/qa/regression.feature`, not re-listed here.

### 4.1 Landing / marketing site — `/`

- **Purpose.** Anonymous entry point. Sells the "AI that learns from what you actually cook" promise,
  routes to `/onboarding` (primary) and `/signup` / `/login`.
- **Layout.** `site-nav` → `hero` → `pain-points` → `brand-video` → `how-it-works` → `learns-pro` → `impact-stats` →
  `pricing` → `faq` → `final-cta` → `site-footer`.
- **Tokens.** Cream `background`; Fraunces `h1`/`h2`; `button` (primary green) + `button-action`
  (orange, single hero CTA); `card` for pain-point / how-it-works tiles; amber-as-text uses
  `accent-2-700` per the Do's/Don'ts contrast rule.
- **Components.** `components/landing/*` (11 files), composed by `app/page.tsx`. Every section
  below the hero is wrapped in `components/ui/reveal.tsx` for a scroll-in settle (FRESCO-446).
  `brand-video` (FRESCO-761) is a bare `<video>` with no heading: `preload="none"` + poster,
  `controls`, never `autoPlay` (music only, no speech, so no caption track). Files live in
  `public/video/`.
- **Checklist.** [ ] one orange CTA only · [ ] amber text at `accent-2-700` not `secondary` ·
  [ ] header logo links to `/` and is legible over every section (DEFECT-FRESCO-169/173) ·
  [ ] footer copyright year not hard-coded (DEFECT-FRESCO-235) · [ ] "ya tengo cuenta" → `/login`
  (DEFECT-FRESCO-129).
- **Provenance.** Content ratified from a standalone HTML mock (`fresco_landing.html`, 2026-07-26);
  rebuilt as token components, **not** the mock's CSS — see §5-A. No inflated social-proof numbers
  (§5-B).
- **Restructure (FRESCO-1134, mockup ratified and built 2026-11-06, #912 on staging).** Goal: fewer template
  signals (Anti Web Slop 48 % on `fresco-pre`). Target layout: `site-nav` → `hero` (unchanged) →
  `brand-video` → `how-it-works` → `pain-points` → `learns-pro` → `pricing` → `faq` → `final-cta` →
  `site-footer`. Changes against the layout above:
  - `brand-video` moves right after the hero.
  - `how-it-works` becomes a vertical list of four steps (hairline rows, no cards, no numerals) beside
    one sticky catalogue photo (`aspect-[4/3]` below 900 px, `aspect-[4/5]` from 900 px); the fourth
    step keeps the `card-insight` treatment. The "Menú variado" claim of `impact-stats` ("sin comidas
    ni cenas repetidas en la misma semana") moves into step 2; `landing-claims.test.ts` follows it.
  - `pain-points` becomes three text rows on the `primary` band (no cards, no ✗ squares), after the
    steps instead of before them.
  - `learns-pro` becomes a timeline: four nodes on one line from `md`, vertical below it; the Semana
    8+ node is the `card-insight` moment. Only these nodes settle in; the page-wide `Reveal` wrapper
    is dropped.
  - `impact-stats` is removed.
  - `pricing`: the Pro plan is the wide column (5fr / 7fr from 900 px), features are hairline rows
    instead of ✓ circles, CTA labels lose the trailing "→" (hero, pricing, final CTA).
  - Unchanged: nav, hero copy and photos, pricing content, FAQ copy (11 questions), final CTA with the
    waitlist form, footer.
  Mockup: `.context/designs/fresco/landing-restructure/landing-restructure.html` (previews at 1440 and
  390 px, `BRIEF.md` names the method: Mode C with the design set loaded). It is inspiration, not a
  CSS source: build with the existing token components (Rule 14). Open at build time: a real `/menu`
  screenshot in place of the dish photo beside the steps.
- **Depth (FRESCO-1452, mockup ratified 2026-12-18, not built).** The page is correct but flat, so seven
  pieces add depth. Each is independent and can be dropped alone if the Anti Web Slop score moves
  (goal: not above 7 % and still "Hecha a mano"; 2 % on 2026-12-18). Copy, order, prices and FAQ text do not change.
  - `hero`: the h1 is set at `display-xl` (§5-AM), beside the clay plates with a 53 px gap (the copy takes 8 of 12 columns so it never covers them; the plates lag only from 768 px and the hero keeps a bottom padding of at least 13svh for it). The eyebrow
    "Tu menú semanal, listo en 30 segundos" is replaced by a round seal (§5-AN) hanging off "Deja de".
    Parallax: the copy rises a little faster than the page and the plates lag (CSS scroll-driven animation,
    `@supports (animation-timeline: scroll())`, off under reduced motion). Plates tilt 1.5 degrees and grow
    4 % on hover (150 ms, `--duration-quick`, `(hover: hover) and (pointer: fine)` only).
  - `brand-video` becomes a `primary` band (transcript text in `accent-200`). `how-it-works` sits on an
    `accent-100` band and its fourth step becomes a `surface-raised` card with a hairline. Resulting bands:
    cream, dark, sage, dark, beige, dark, cream, beige, dark.
  - Entries after the video, played once when a block reaches the viewport (same mechanism as `Reveal`
    and `staggerItem` of FRESCO-1450, which this replaces for the sections it covers): titles rise, items settle
    in turn, the Pro timeline draws its line and then lights its dots, the FAQ opens its answer with a
    250 ms height and fade. No uniform fade of whole sections (FRESCO-1134).
  - `faq`: two independent columns, each a flex column in reading order (the first half on the left, the rest
    on the right; one list in order below 768 px), so opening an answer no longer stretches its neighbour and the
    focus order matches the reading order. The mockup interleaved the items (1, 3, 5 and 2, 4, 6) with CSS `order`;
    the build keeps them in the DOM in order instead.
  - `site-footer`: the wordmark is the background and the links and copyright sit in front of it (§5-AO);
    the footer is about 290 px tall on desktop.
  - `how-it-works` capture: `public/brand/menu-example-clay.webp` is regenerated with 20 px of margin on all
    four sides (it had 17, 5, 52 and 64) and the forced 4/3 ratio is dropped.
  Mockup: `.context/designs/fresco/landing-depth/landing-depth.html` (previews at 1440 and 390 px; the panel
  at the bottom left switches each piece on and off; `BRIEF.md` names the method: Mode C with the design set loaded).

### 4.2 Login — `/login`

- **Purpose.** Password sign-in for existing accounts.
- **Layout.** Centred single-column card: `h3` "Inicia sesión", email + password inputs, primary
  submit, `/forgot-password` link, `/signup` link. Own `layout.tsx` sets an auth-specific `<title>`
  (DEFECT-FRESCO-174) and shows logo + spacing (DEFECT-FRESCO-252/269).
- **Tokens.** `input` (pill, on `surface`); `button` primary; `button-ghost` for secondary links;
  `background` canvas.
- **Components.** `app/login/page.tsx`, `components/ui/input.tsx`, `password-input.tsx`,
  `email-input.tsx`, `alert-banner.tsx`.
- **Checklist.** [ ] accessible input labels (TECHDEBT-FRESCO-41) · [ ] `aria-live` on error/loading
  (TECHDEBT-FRESCO-45) · [ ] submit disabled while in-flight (DEFECT-FRESCO-114) · [ ] Supabase auth
  errors shown translated, not raw English (DEFECT-FRESCO-106) · [ ] vertical centring correct
  (DEFECT-FRESCO-269) · [ ] Turnstile area reserved at 65px from the first render, with a text status
  (checking / slow / expired / failed) and a "Reintentar" button, so the form never jumps and a failed
  check is explained (FRESCO-944) · [ ] submit stays enabled except while sending; missing fields and an
  unfinished check are named in line (FRESCO-944).
- **Provenance.** Live UI as built. No mockup.

### 4.3 Signup — `/signup`

- **Purpose.** Progressive registration: (1) email + password + terms, (2) OTP code confirmation,
  (3) guest-conflict → reassign-guest-data step when the email already has a guest session.
- **Layout.** Same auth card frame as login, stepped. Terms checkbox gates submit. OTP step: 6-digit
  code field (rejects < 6 digits — DEFECT-FRESCO-126). Confirmation redirects to `/onboarding`, not
  `/menu` (DEFECT-FRESCO-250/254).
- **Tokens.** `input`; `button` primary; checkbox = `components/ui/checkbox.tsx` (circular, FRESCO-191
  component); `alert-banner` for errors.
- **Components.** `app/signup/page.tsx` + `layout.tsx`.
- **Checklist.** [ ] password strength enforced before OTP (DEFECT-FRESCO-123) · [ ] direct signup
  does not create an anon session first (DEFECT-FRESCO-190) · [ ] terms links open the legal modal
  (§4.18) · [ ] own `<title>` (DEFECT-FRESCO-174).
- **Provenance.** Live UI as built. Terms step = STORY-FRESCO-53. No mockup.

### 4.4 Forgot password — `/forgot-password`

- **Purpose.** Request a password-reset email.
- **Layout.** Single email input + primary submit + confirmation message. Own `layout.tsx` title.
- **Tokens.** `input`, `button` primary, `alert-banner`, `background`.
- **Components.** `app/forgot-password/page.tsx` + `layout.tsx`.
- **Checklist.** [ ] `aria-live` confirmation · [ ] neutral copy (no account-existence leak) ·
  [ ] own `<title>`.
- **Provenance.** Live UI as built (EPIC-FRESCO-50). No mockup.

### 4.5 Update password — `/update-password`

- **Purpose.** Set a new password after following the reset link (recovery session).
- **Layout.** New password + confirm-password, match check, `minLength=6`, primary submit.
- **Tokens.** `input`, `button` primary, `alert-banner`.
- **Components.** `app/update-password/page.tsx`.
- **Checklist.** [ ] stale-error message cleared on retry (DEFECT-FRESCO-233) · [ ] match-mismatch
  shown inline · [ ] expired-recovery-session handled.
- **Provenance.** Live UI as built (EPIC-FRESCO-50). No mockup.

### 4.6 Onboarding wizard — `/onboarding`

- **Purpose.** First-run capture of household + diet + cuisine + planning scope, then trigger the
  first menu generation. Also the guest-vs-account fork (`IdentityStep`).
- **Layout.** `IdentityStep` (guest or create account) → step 1 identity (name + sex dropdown,
  TECHDEBT-FRESCO-132) → step 2 diet / allergens / disliked ingredients / cuisine (chips —
  TECHDEBT-FRESCO-133; allergen locking implied by diet — FRESCO-275/TECHDEBT-FRESCO-131; cuisines
  folded in here from a former standalone step — FRESCO-371) → step 3 household (adults/children,
  bounded — DEFECT-FRESCO-110) + weekly budget (**optional** — FRESCO-371, was required under
  DEFECT-FRESCO-263/265) + planning selection grid (which meals × which days — TECHDEBT-FRESCO-135/136,
  `PlanningSelectionGrid`; "ninguno" blocks generation — DEFECT-FRESCO-165/172). 3-step wizard
  (FRESCO-371 / A4-H14 — PRD hard limit; per-step funnel events `onboarding_started` /
  `onboarding_step_completed` / `onboarding_completed` / `onboarding_abandoned`). "Atrás" button
  between steps (DEFECT-FRESCO-296). Step 3 ends in a read-only **summary** (FRESCO-755, `step === 4`,
  not a data step — the indicator reads "Resumen", funnel `total_steps` stays 3): three blocks (Sobre
  ti / Alimentación / Tu hogar), each with an edit icon (`button-icon` + `Pencil`) that reopens its step
  and returns to the summary ("Ver resumen"); allergens always shown expanded with the `allergen` tag;
  the final `button-action` "Empezar" generates the menu. Built live-UI-first, no mockup.
- **Tokens.** `segmented-control` + `tag`/`tag-selected`/`tag-outline` for chips; `input` (pill);
  `dropdown` (`components/ui/dropdown.tsx`); `button` primary "continuar" / `button-action` on the
  summary's "Empezar" (FRESCO-755; was "Generar mi menú" on step 3); `card` per step; heading focus moves to step title on change
  (TECHDEBT-FRESCO-44).
- **Components.** `app/onboarding/page.tsx`, `components/onboarding/identity-step.tsx`,
  `planning-selection-grid.tsx`.
- **Checklist.** [ ] chips have `aria-pressed` (TECHDEBT-FRESCO-42) · [ ] vegano⇒vegetariano invariant
  · [ ] budget required · [ ] "ninguno" blocks submit · [ ] generation failure leaves a recoverable
  profile, not a half-state (DEFECT-FRESCO-166) · [ ] onboarding data does not leak between accounts
  (DEFECT-FRESCO-150) · [ ] page reload mid-wizard does not wipe progress (DEFECT-FRESCO-94) ·
  [ ] logo + spacing consistent with auth screens (DEFECT-FRESCO-255) · [ ] no focus ring stuck on
  step title (DEFECT-FRESCO-130) · [ ] dropdowns close on outside click (DEFECT-FRESCO-151).
- **Provenance.** Live UI as built. EPIC-FRESCO-4 + the TECHDEBT-FRESCO-131..137 redesign batch.
  No external mockup.

### 4.7 Home dashboard — `/menu`

- **Purpose.** Landing screen inside the app. Greets the user, surfaces today's meals,
  the learning-moat proof, and catalogue stats.
- **Layout.** Greeting by name (`h2`) →
  `card-insight` "Fresco aprendió …" when `explicacionAprendizaje` is non-null →
  `available-recipes-card` (catalogue count) → `savings-estimate-cards` → `latest-recipes-section`
  (horizontal scroll row of `recipe-card`) → `no-menu-empty-state` when no plan exists.
- **Tokens.** `card` + `card-insight` (accent-100/800 — the reserved learning token, real Pro data
  only, never the scaffold mock — see §5-D) + `recipe-card`; no calendar shortcut card (removed by
  FRESCO-1341: the calendar is reached from the navigation); `horizontal-scroll-row` arrows use `primary` at full strength
  (DEFECT-FRESCO-86/207/208); `icon` 2px.
- **Components.** `components/menu/*`, `components/recipe/recipe-card.tsx`.
- **Checklist.** [ ] insight card only renders on real learning data (FRESCO-21/22) · [ ] indicator
  cards (recipes / spend / savings) sized consistently (DEFECT-FRESCO-156) · [ ] heart + bell icons
  have visual hierarchy and adequate tap target (DEFECT-FRESCO-85/155/267/288) · [ ] savings numbers
  are real estimates, not invented (DEFECT-FRESCO-74/75) · [ ] "today" cards reuse `recipe-card`, no
  bespoke variant (DEFECT-FRESCO-78) · [ ] recipe cards on `/menu` open detail on tap (FRESCO-88).
- **Provenance.** Live UI as built. EPIC-FRESCO-54 (panel de inicio) + EPIC-FRESCO-14 (learning).
  No external mockup.

### 4.8 Weekly calendar — `/calendar`

- **Purpose.** View and edit the generated weekly plan (21 slots), navigate weeks, delete or
  regenerate a week.
- **Layout.** `week-navigation` (Monday–Sunday range label, e.g. "3–9 ago" — **not** a month label,
  the data model is strictly weekly — §5-C) with prev/next capped to a bounded window
  (DEFECT-FRESCO-158/209) → horizontal-scroll grid, one 256px column per day, meal rows
  (desayuno/comida/cena) with a sticky left label (DEFECT-FRESCO-170/271) → per-slot drag handle
  (6-dot), check/X status buttons, per-slot card → `delete-week-button` (with confirm dialog —
  DEFECT-FRESCO-105/175) → `generate-week-button` ("GENERAR" pill) → `no-menu-empty-state` when empty.
- **Tokens.** `recipe-card` treatment per slot; `card`; `button-action` reserved for "Generar mi
  menú"; amber "today" pill uses near-black text per the contrast rule; drag handle + status icons
  from the 2px `icon` set; scroll affordance arrows at full `primary`.
- **Components.** `components/calendar/calendar-grid.tsx`, `week-navigation.tsx`,
  `delete-week-button.tsx`, `generate-week-button.tsx`; `@dnd-kit/core` for drag.
- **Slot mark controls (FRESCO-1199, mockup ratified by the owner 2026-11-12, option C).** The
  "Cocinado" / "Descartar" buttons stop living in the card body. They become two icon buttons over the
  bottom-right of the slot photo (check and X), and once a slot is marked inside the current week the
  same place holds "Quitar marca" and the switch to the other mark. The marked state is a chip over the
  top-right of the photo, mirrored from the drag handle that sits at the top-left (`slot-drag-handle.tsx`); the mockup first drew them the other way round and was corrected after reading the code (the body badge goes away). A slot in a past week shows the chip and nothing to
  press. What the person sees is a 34 px circle with a 13 px glyph; the button box stays 44 x 44 because
  the e2e step `todos los elementos interactivos miden al menos 44 px` measures the element itself. On
  hover (pointer devices only) and on keyboard focus the circle opens into a pill with the word
  ("Cocinado", "Descartar", "Quitar", "Cambiar"), 250 ms `ease-smooth-out`, reduced motion keeps only the
  fade; a phone has no hover, so there the icons stay as they are. The accessible names do not change
  (FRESCO-1013: they start with the visible word and name the dish, the day and the slot). When a slot can
  be marked is NOT part of this change. Measured on the mockup with the real 4:3 photo: the card goes from
  359 to 251 px in a 190 px column and from 413 to 357 px at phone width. Open: on a phone the words are
  never visible; the owner will judge it on a real device before the story closes.
- **Checklist.** [ ] week label unambiguous across month boundaries (DEFECT-FRESCO-109) · [ ] delete
  needs confirmation · [ ] cannot plan past weeks (DEFECT-FRESCO-209) · [ ] no false "Pro feature"
  banner (DEFECT-FRESCO-103) · [ ] meal-row header does not detach on horizontal scroll
  (DEFECT-FRESCO-222/271) · [ ] LCP image `loading="eager"` (DEFECT-FRESCO-183) · [ ] cut-off day
  columns show a scroll indicator (DEFECT-FRESCO-184) · [ ] today's meals can be marked cooked
  (DEFECT-FRESCO-77).
- **Provenance.** A screenshot mockup (`< FEB 2026 >` + trash + "GENERAR") was supplied when seeding
  EPIC-FRESCO-60, treated as **inspiration only** per Rule 14. The 7-column fixed grid was redesigned
  to horizontal-scroll 256px columns during a live "sin personalidad" redesign (2026-08-02) — see
  §5-C. Build against the current live `/calendar`, not the mockup's visual style
  (`.context/dev-roadmap.md` §5 note for FRESCO-61/62/63).

### 4.9 Shopping list — `/shopping-list`

- **Purpose.** Show the consolidated ingredient list for the active week's plan, grouped by aisle,
  with per-item check-off.
- **Layout.** Summary card (estimated cost range + live pending count) → aisle sections, each with an
  icon header (10 real aisle names, `ChefHat` fallback) → item rows: circular checkbox + Title-Cased
  name + per-item estimated price + unit (correct pluralisation — DEFECT-FRESCO-180) → floating
  "Vaciar comprados" button, visible only when ≥1 item is checked (TECHDEBT-FRESCO-214/215). When no
  items remain (FRESCO-842, §5-X): `shopping-list-all-bought` replaces the aisles — check icon +
  "Has comprado todo lo de esta semana." + links to Menú, Recetas and Calendario.
- **Tokens.** `card` (summary — v2/FRESCO-439: `surface-raised` + hairline `border-border`, lighter
  than the page, not the v1 darker `surface`); circular checkbox = `components/ui/checkbox.tsx`; aisle icon tint
  = `accent-2-100` (pre-computed, no opacity modifier — DEFECT-FRESCO-169); currency format `2,80€`
  matching `recipe-card`.
- **Components.** `components/shopping-list/shopping-list-view.tsx`, `shopping-list-generator.tsx`,
  `components/ui/checkbox.tsx`.
- **Checklist.** [ ] linked from nav / menu (DEFECT-FRESCO-164) · [ ] summary text alignment
  (DEFECT-FRESCO-213) · [ ] no invented "Sugerencias para ti" carousel / "Nuevo" badges (§5-E) ·
  [ ] "Vaciar comprados" is a bulk un-check, reusing `toggleShoppingListItem` · [ ] item names
  capitalised.
- **Provenance.** Stitch mockup attached to TECHDEBT-FRESCO-191 (screenshot + exported HTML).
  Adapted to real data + tokens; several mockup elements deliberately dropped — see §5-E.

### 4.10 Recipe library — `/recipes`

- **Purpose.** Discover the full catalogue (~1000 recipes) and manage personal recipes. Search,
  meal-type tabs, faceted filters, "create your own".
- **Layout.** Search field (placeholder truncates gracefully on mobile — DEFECT-FRESCO-176) →
  meal-type tabs (Todo / Desayuno / Comida / Cena) on the same line and size as the filter control
  (TECHDEBT-FRESCO-211) → filter entry point opening `filter-drawer` (cuisine / diet / allergen as
  multi-selects, keyboard-navigable — DEFECT-FRESCO-160/181; mobile drawer FRESCO-273, desktop
  lateral drawer FRESCO-274) → results grid of `recipe-card` / `personal-recipe-card` →
  "Crear propia" opens `create-recipe-form` dialog (name required, `maxLength=100` —
  DEFECT-FRESCO-107/118/124; ≥1 ingredient — DEFECT-FRESCO-125/186; save feedback —
  DEFECT-FRESCO-185). When the catalog read fails, the page shows `recipe-library-load-error`
  (`empty-state` with "No hemos podido cargar el catálogo" and a "Reintentar" button that
  refreshes the page) instead of an empty catalogue — FRESCO-855, live UI as built, no mockup.
  Every catalogue `recipe-card` also carries a calendar icon (`CalendarPlus`, `icon` button, same
  36px footprint as the heart, placed to its left) that opens `add-to-menu-dialog`: a `dialog`
  with the open slots of the current week for that recipe's meal type (radio list, "Ahora: …"
  under each), an "Añadir al menú" primary action, an in-dialog confirmation with "Ver calendario",
  and a note when the week's shopping list was already generated — FRESCO-878, live UI as built,
  no mockup. Personal recipes carry no icon (same cut as §5-H).
- **Tokens.** `recipe-card`; `tag` variants for facet chips (2px size-stable on select —
  DEFECT-FRESCO-258/272); `segmented-control` for tabs; `input` for search; `dialog`
  (`components/ui/dialog.tsx`) for create; `filter-drawer` (`components/ui/filter-drawer.tsx`).
- **Components.** `components/recipes/recipe-library.tsx`, `filter-section.tsx`,
  `create-recipe-form.tsx`, `add-to-menu-dialog.tsx`, `personal-recipe-card.tsx`,
  `personal-recipe-actions.tsx`, `delete-recipe-button.tsx`; `components/recipe/recipe-card.tsx`.
- **Checklist.** [ ] "Tus recetas" tab respects the active search + filters (DEFECT-FRESCO-115) ·
  [ ] filter chips update the results and the URL (DEFECT-FRESCO-181) · [ ] no duplicate accessible
  name on "ver más recetas" (DEFECT-FRESCO-112) · [ ] recipe meta spacing (DEFECT-FRESCO-116) ·
  [ ] difficulty never blank (DEFECT-FRESCO-122) · [ ] list virtualised / paginated, not 625+ nodes
  at once (DEFECT-FRESCO-187) · [ ] every card opens detail on tap (FRESCO-88).
- **Provenance.** Screenshot mockup + 4-point brief when seeding EPIC-FRESCO-64 (2026-08-03).
  Interpreted as a full-catalogue discovery reframe (declared explicitly, not assumed). No formal
  round-trip. FRESCO-273/274 are the orphan filter-drawer stories.

### 4.11 Recipe detail — `/recipes/[id]`

- **Purpose.** Full recipe view: image, title, tags, meta, ingredients, steps. Favourite toggle.
- **Layout.** `ArrowLeft` + "Volver" link (shared pattern, not a circular icon-only button — §5-F)
  → image area (`rounded.image`) → title (`h3`, Figtree, line-clamp 2) → tag row → meta line
  ("50 min · fácil · 2,80€/persona") → ingredients list (catalog recipes: quantity in semibold
  before the name, "400 g gambas" / "4 dientes ajo" / "al gusto sal", countables as "2 ud.";
  no quantity on a substituted line or on personal recipes — FRESCO-863, live UI as built, no
  mockup) → numbered steps →
  `favorite-toggle-button`. Personal recipes render the same layout with **no** edit/delete/rate/
  menu-add/share (deliberate scope cut — feature-map gap 3).
- **Tokens.** `recipe-card` image treatment — `aspect-[4/3]` + `.recipe-photo` grade + `RecipePlaceholder`,
  identical to the cards (FRESCO-447, was `aspect-video` + bare icon — §5-S); `tag`/`tag-accent`/`tag-accent-2`
  (allergen flags on accent-2); `button-icon` circular heart; body copy at 15px base (never smaller for steps).
- **Components.** `components/recipes/recipe-detail.tsx`, `components/recipe/favorite-toggle-button.tsx`,
  `components/recipe/recipe-placeholder.tsx`.
- **Checklist.** [ ] favourite can be toggled from detail (DEFECT-FRESCO-108) · [ ] "1 ingrediente"
  singular (DEFECT-FRESCO-125) · [ ] enum values translated, never raw (DEFECT-FRESCO-117) ·
  [ ] ingredient names accented correctly (DEFECT-FRESCO-196).
- **Provenance.** Live UI as built (EPIC-FRESCO-64, STORY-FRESCO-69). No mockup.

### 4.12 Favorites — `/favorites`

- **Purpose.** Grid of the user's favourited recipes.
- **Layout.** Header + grid of `favorite-recipe-card`. `empty-state` when none. Removing a favourite
  updates the grid live (DEFECT-FRESCO-171).
- **Tokens.** `recipe-card` treatment; `button-icon` heart; `empty-state` shared component.
- **Components.** `components/recipe/favorites-grid.tsx`, `favorite-recipe-card.tsx`,
  `components/ui/empty-state.tsx`.
- **Checklist.** [ ] un-favourite removes the card immediately · [ ] card opens detail on tap
  (FRESCO-88) · [ ] shares the enter/exit list animation (FRESCO-246).
- **Provenance.** Mockup attached to TECHDEBT-FRESCO-71 (showed an outdated Despensa/Lista-Compra
  nav — rebuilt with the real 4-item nav, confirmed with the user) — see §5-F.

### 4.13 Profile & account — `/profile`

- **Purpose.** Account overview + preferences + help + subscription + danger zone.
- **Layout.** Identity header (avatar/initial + name + email + real plan `Tag`; no invented "savings €"
  counter — §5-G; email never blank, incl. invited accounts — DEFECT-FRESCO-111/178; name reflects
  live edits — DEFECT-FRESCO-179) → `nombre-form` (touched-gated, save disabled when unchanged/empty —
  DEFECT-FRESCO-113/217) → "Preferencias y ayuda" card (a `Preferencias` row with a one-line summary that opens
  `/profile/preferences`, then Configuración / FAQ — FRESCO-1070, §5-AA; FAQ copy must not claim
  "Gemini redacta" — DEFECT-FRESCO-121, feature-map gap 1) → "Legal" card (Privacidad / Términos /
  Cookies; privacy text legible — DEFECT-FRESCO-162) → subscription block (`upgrade-to-pro-button`, `manage-subscription-button`,
  `push-notifications-toggle`) → danger zone: exactly three stacked actions (DEFECT-FRESCO-220) —
  Salir (only below `md`; from `md` up the sidebar account menu has it — §5-Y), Descargar copia (CSV, not JSON — DEFECT-FRESCO-163), Borrar cuenta (`delete-account-dialog`,
  type-your-own-email gate; works for invited accounts — DEFECT-FRESCO-168/177; change-password moved
  into the confirm modal — DEFECT-FRESCO-161/167).
- **Tokens.** `card` per section; `tag` for plan; `card-pro` (2px `primary` border) for the Pro
  block; `input` (pill); `dialog` for delete + change-password; `button` primary / `button-secondary`
  / destructive uses `error` clay-red.
  The form itself, `preferences-form` (same diet chips as onboarding, update button disabled until
  dirty — DEFECT-FRESCO-216), lives on `/profile/preferences`: back button + title + one card.
- **Components.** `components/profile/*` (14 files), `app/(app)/profile/preferences/`, `components/layout/sidebar-account.tsx`.
- **Checklist.** [ ] three danger-zone items, stacked · [ ] backup is CSV · [ ] delete works for
  invited/anon accounts · [ ] no false-success on change-password · [ ] plan tag matches real
  subscription state (shared `lib/plan-labels.ts`) · [ ] FAQ copy matches the deterministic engine.
- **Provenance.** Two mockups (mobile + desktop) when the user asked "no parece página de perfil"
  (2026-08). Adapted to the real design system, **not** copied literally — fake diet categories
  (Kosher/Healthy/Indian/Fast) and an invented savings counter were rejected — see §5-G.

### 4.14 Notifications centre — `/notifications`

- **Purpose.** Passive in-app notices. No pantry / expiry feature exists — that framing from an early
  mockup was rejected.
- **Layout.** List of notice cards: welcome message on first entry (FRESCO-224), a "main routes of
  the platform" guide notice (FRESCO-225), recipe recommendations (FRESCO-226), payment-failed notice
  (FRESCO-232). `empty-state` only if genuinely none (was permanently empty pre-EPIC-FRESCO-223 —
  DEFECT-FRESCO-234).
- **Tokens.** `card`; `icon` 2px bell; `tag` where a notice needs a label; `empty-state`.
- **Components.** `components/notifications/routes-notice.tsx`, `recommended-recipes-notice.tsx`,
  `payment-failed-notice.tsx`.
- **Checklist.** [ ] centre is never permanently empty for a real account · [ ] no
  pantry/expiry-derived content (that data does not exist) · [ ] bell icon tap target ≥ 24px.
- **Provenance.** Mockup attached to TECHDEBT-FRESCO-72 showed "Productos por caducar, 13 items"
  (non-existent feature) and an outdated nav. Built as a placeholder first, then filled with real
  passive notices by EPIC-FRESCO-223 — see §5-F.

### 4.15 QA testability guide — `/qa`

- **Purpose.** Public "Guía de testeabilidad para QA" — architecture, demo users, DB/API/UI testing
  guidance. Owned by `/testability-guide`.
- **Layout.** `h2` title + sections (Arquitectura / Usuarios demo / Testing DB / Testing API /
  Testing UI), code blocks with copy buttons, one env-gated credentials link
  (`NEXT_PUBLIC_QA_CREDENTIALS_URL`).
- **Tokens.** `card` per section; `code-block` monospace with a visible scroll signal on mobile
  (DEFECT-FRESCO-268); `copy-button` with visual copied-feedback (DEFECT-FRESCO-188); `button`
  ghost/secondary; headings must not claim "IA" while the body says deterministic
  (DEFECT-FRESCO-127).
- **Components.** `app/qa/page.tsx`, `components/qa/code-block.tsx`, `copy-button.tsx`,
  `request-card.tsx`, `scroll-fade-wrapper.tsx`.
- **Checklist.** [ ] header + body do not contradict on "IA vs deterministic" · [ ] copy buttons
  give feedback · [ ] code blocks scrollable + signalled < 390px (DEFECT-FRESCO-293) · [ ] heading
  levels don't skip (TECHDEBT-FRESCO-39).
- **Provenance.** Generated + maintained by `/testability-guide` (EPIC-FRESCO-25). Snapshot-comment
  drift detection in the page itself. No design mockup.

### 4.16 Admin recipe management — `/admin/recipes`

- **Purpose.** Internal tool to search the catalogue and delete a bad/duplicate recipe. Gated by the
  server-only `ADMIN_USER_ID` env var (feature-map gap 2 — the missing catalogue DELETE path).
- **Layout.** `h2` "Catálogo de recetas (admin)" → search field → results with a
  `delete-catalog-recipe-button` per row.
- **Tokens.** `input`; `button` + destructive `error`; `card`/list rows. Not a customer-facing
  fidelity surface — internal-tool polish only.
- **Components.** `components/admin/admin-recipe-search.tsx`, `delete-catalog-recipe-button.tsx`.
- **Checklist.** [ ] route 404s / redirects for non-admins · [ ] delete is confirmed.
- **Provenance.** Live UI as built. No mockup, no story (added to resolve feature-map gap 2).

### 4.17 App shell / navigation — wraps `/(app)/*`

- **Purpose.** The persistent chrome around every authenticated screen. One destination set surfaced
  two ways.
- **Layout.** Desktop: `sidebar` on `primary` green background (`Logo negativo`), nav items with a
  pill highlight on the active item (`aria-current="page"` — TECHDEBT-FRESCO-40), `sidebar-account`
  block at the bottom (name + email + plan tag + logout; hierarchy per DEFECT-FRESCO-202;
  no blank email — DEFECT-FRESCO-111/178). Its popover menu lists `Mejorar plan` (Free only), `Perfil`,
  `Configuración`, `FAQ` and `Cerrar sesión` as left-aligned rows of one shape, each with a decorative
  icon, amber (`accent-2-700`) only on `Mejorar plan` (FRESCO-1339). **Collapsible to a `w-16` icon rail (FRESCO-485):** a
  `PanelLeft*` toggle at the top (aligned with the logo, 44px, `aria-expanded`) switches the aside
  between `w-64` and `w-16`; the preference is a cookie (`lib/layout/sidebar-preference.ts`) read
  server-side in `app/(app)/layout.tsx` so the rail width is correct on the first byte. Collapsed:
  `Logo mark` in place of the wordmark, nav labels hidden with `aria-label` + `title` kept, footer
  reduced to a vertical theme toggle + avatar + logout. Width animates (`transition-[width]`,
  dropped under `prefers-reduced-motion`). See §5-U. Mobile: `bottom-tab-bar`, `background`-coloured,
  `primary` icons. **Floating pill (FRESCO-870, §5-W):** detached from the screen edges (`inset-x-4`, `rounded-full`,
  `surface-raised` + hairline + `shadow-sm`); only the current destination expands into a `bg-primary/15` pill
  with its label, the other four are icon-only (names kept in the DOM). `app-shell` adds `pb-24` so the
  floating nav never overlaps content. `guest-logout-dialog` intercepts guest
  logout (guest data loss warning — DEFECT-FRESCO-90).
- **Tokens.** `nav-sidebar` (primary bg, background text) + `nav-bottom-tab` (background bg, primary
  icons); `icon` 2px stroke, unified glyph sizes (FRESCO-85/86/87/298); active pill = `rounded.full`.
- **Components.** `components/layout/app-shell.tsx`, `sidebar.tsx`, `bottom-tab-bar.tsx`,
  `sidebar-account.tsx`, `guest-logout-dialog.tsx`. `lib/layout/sidebar-preference.ts` +
  `public/brand/logo-mark-negativo.svg` (FRESCO-485).
- **Checklist.** [ ] `Logo negativo` on the green sidebar, never the base logo · [ ] active item has
  `aria-current` · [ ] mobile nav height constrained · [ ] plan tag from shared `lib/plan-labels.ts`
  · [ ] icons at 2px stroke (no global `stroke-width:3` override — DEFECT-FRESCO-298) · [ ] guest
  logout warns about data loss · [ ] unauthenticated `/(app)/*` redirects to `/login`
  (DEFECT-FRESCO-83) · [ ] collapse toggle 44px with `aria-expanded`, collapsed nav items keep an
  accessible name, width transition respects `prefers-reduced-motion` (FRESCO-485).
- **Provenance.** Sidebar colour = DEFECT-FRESCO-70 (moved onto `primary`, reconciled into
  `DESIGN.md`). User-block redesign = DEFECT-FRESCO-202. Collapsible rail = FRESCO-485 (§5-U). No
  external mockup.

### 4.18 Legal modal — cross-cutting overlay

- **Purpose.** Show Terms of Service / Privacy Policy / contact without leaving the current screen.
- **Layout.** Client-only modal, opened from signup terms links, profile → Privacidad, and the
  landing footer. Scrollable long-form content.
- **Tokens.** `dialog` (overlay — this is the one place `shadow.lg` is legitimate); body copy 15px;
  `button-ghost` close.
- **Components.** `components/legal/legal-modal.tsx`, `legal-links.tsx`.
- **Checklist.** [ ] reachable from all three entry points · [ ] focus trap + `Esc` close ·
  [ ] scroll contained in the dialog, page body does not scroll.
- **Provenance.** Live UI as built (EPIC-FRESCO-49, STORY-FRESCO-51). No mockup.

### 4.19 Motion & transitions layer — cross-cutting

- **Purpose.** The animation system layered over every screen (EPIC-FRESCO-244).
- **Scope.** Page-to-page transitions (FRESCO-245); list/card enter + exit, e.g. recipe grids,
  shopping-list rows, calendar slots (FRESCO-246); modal open/close for `dialog` (FRESCO-247);
  immediate micro-interaction feedback on buttons/toggles/checkbox (FRESCO-248);
  `prefers-reduced-motion` compliance that disables non-essential motion (FRESCO-249).
- **Tokens.** No new colour/space tokens — motion durations/curves live with the transitions
  implementation, not `DESIGN.md` (`DESIGN.md` §Layout note: no motion tokens defined). Uses the
  `transitions-dev` / `animate` skill conventions.
- **Checklist.** [x] every animation has a reduced-motion path — enforced globally by the
  `@media (prefers-reduced-motion: reduce)` guard in `app/globals.css` (FRESCO-249: universal
  `animation-duration`/`transition-duration` → `0.01ms`, `scroll-behavior: auto`, `.animate-spin`
  re-exempted; per-component blocks still win by specificity where they exist) · [ ] no layout shift
  from enter/exit · [ ] modal transitions do not trap focus mid-animation.
- **v2 additions (FRESCO-446, epic FRESCO-436).** Landing scroll reveals (`components/ui/reveal.tsx`
  + `[data-reveal]` in `globals.css`) and the `card-insight` entrance (`[data-insight-enter]`), both
  gated `prefers-reduced-motion: no-preference`, reusing the transitions-dev tokens — no new tokens,
  no spring. The scroll reveal is a bespoke `IntersectionObserver` primitive: the `transitions-dev`
  catalogue has no scroll-position-triggered pattern. See §5-R.
- **Provenance.** EPIC-FRESCO-244. No mockup — motion spec is behavioural, defined in the epic AC
  (and, for the v2 additions, `DESIGN.md` §Motion).

### 4.20 Error & not-found screens — `error.tsx` / `global-error.tsx` / `not-found.tsx`

- **Purpose.** Framework-level safety nets (TECHDEBT-FRESCO-46).
- **Layout.** Centred message + a primary action back to safety. `not-found.tsx` is branded, not the
  Next.js default (DEFECT-FRESCO-182).
- **Tokens.** `background` canvas; `h2` Fraunces; `button` primary; keep it minimal.
- **Components.** `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`.
- **Checklist.** [ ] `not-found` is styled · [ ] `global-error` renders without the app shell /
  providers · [ ] copy in Spanish, no raw stack trace.
- **Provenance.** Live UI as built. No mockup.

### 4.21 First-visit tour — overlay on `/(app)/*`, replay row in `/profile` Configuración (FRESCO-1197)

- **Purpose.** Right after the profile onboarding, a registered person gets a short guided walk that explains
  where things are and what to do. It can be replayed from Configuración.
- **Decisions (owner, 2026-11-12, recorded in the FRESCO-1197 comment).** Starts after the profile onboarding
  ends, registered accounts only (guests excluded). "Already seen" is stored on the account, so it follows the
  person across devices. No voice, no mascot. The tour can be replayed from the Configuración modal.
- **Layout.** A modal overlay over the real page: the zone the stop talks about is lifted (hairline ring), the
  rest is dimmed, and a step card sits next to the zone. Each stop **opens the page it explains** and the sidebar
  (desktop) or tab bar (mobile) marks that page as current. Five stops: `/menu` "Tu menú de hoy"; `/calendar`
  slots plus mark cooked or discarded plus change a dish; `/recipes` search and catalogue; `/shopping-list`
  summary and list; `/profile` plan (Pro explanation; on mobile there is no zone to lift, the card is centred over
  the dimmed page). Step card: title (h3), two or three sentences, progress dots with "n de 5", then one actions
  row: `Saltar` (ghost, left) · `Atrás` (outline, from the second stop) · `Siguiente` (primary). The last stop
  drops `Saltar` and `Siguiente` becomes `Empezar`. Close (44 px icon button) top right, always available.
  Replay row: a "Recorrido" block in the Configuración modal, after Contraseña, with one sentence ("no cambia
  ningún dato de tu cuenta") and a secondary `Ver el recorrido` button.
- **Tokens.** `surface-raised` card with hairline border and `rounded.card`; dim scrim from `text` at ~58 %; h3
  Figtree 22/600 (20 on mobile), body 15, caption 12 for the count; `button` primary pill, `button-secondary`
  outline, `button-ghost`; active dot is a 22 px pill in `primary`, inactive dots `accent-200`. No orange
  (`button-action` is not used). Motion: spotlight and card move with `ease-smooth-out` 150 to 250 ms, no
  overshoot; reduced motion keeps only a short opacity fade.
- **Components (to build).** A first-visit tour overlay in `components/onboarding/` plus the replay row in
  `components/profile/ayuda-section.tsx` (Configuración modal). Names are the implementer's call.
- **Checklist.** [ ] shows once per account after the profile onboarding, never for guests · [ ] stored on the
  account, not only in the browser · [ ] `Saltar` and close end it and it does not come back on its own ·
  [ ] `Atrás` returns one stop · [ ] each stop opens its page and highlights its zone · [ ] replay from
  Configuración works and does not change account data · [ ] dialog semantics: labelled title, focus moves in,
  held inside, returns to the origin on close · [ ] Escape closes, arrow keys move between stops · [ ] 44 px
  targets, visible focus, nothing below 12 px · [ ] reduced motion honoured · [ ] mobile: spotlight on the page
  zone, no horizontal scroll, card never covers the tab bar.
- **Provenance.** Mockup ratified by the owner 2026-11-12: `.context/designs/fresco/first-visit-tour/`
  (`first-visit-tour.html`, `settings-tour-row.html`, `BRIEF.md`, `preview-*.jpg`). Mode C (HTML generated through
  `frontend-design`, `ui-ux-pro-max`, `impeccable`, `emil-design-eng`). The mockup is inspiration: at build time
  the live UI plus `DESIGN.md` tokens are the fidelity reference (Critical Rule 14). Dish names, recipe photos and
  prices in the mockup are placeholders.

### 4.22 Transactional emails — typography (FRESCO-1198)

- **Purpose.** The eight transactional emails keep the brand typography of the web. Not an app screen: table
  layout with inline styles, so every value is a literal.
- **Scope.** `supabase/templates/confirmation.html`, `recovery.html`, `email_change.html` (Supabase Auth, applied
  to the three environments at once through the Management API, see that folder's README),
  `lib/email/templates/subscription-confirmation.ts`, `lib/email/templates/waitlist-confirmation.ts`, and since
  FRESCO-1393 `lib/email/templates/monday-plan-reminder.ts` (§5-AI), and since FRESCO-1394
  `lib/email/templates/inactive-user.ts` (§5-AJ), and since FRESCO-1397
  `lib/email/templates/shopping-reminder.ts` (§5-AK).
- **Typography contract (owner ratified 2026-11-12).** Titles: Young Serif 400, 26 px on a phone and 30 px on
  desktop, line height 1.15, tracking -0.015em, stack `'Young Serif', Georgia, 'Times New Roman', serif`. Everything
  else, buttons and the verification code included: Figtree, body 15 px / 1.55, button 600 at 16 px, code 600 at
  30 px with wide spacing, stack `Figtree, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial,
  sans-serif`. No display face on a button. A client that ignores web fonts draws Georgia and the system sans.
- **Layout.** Unchanged. The header band keeps the real negative logo (`Logo negativo.png`, 176 x 54, already
  embedded). The waitlist email stays plain (FRESCO-1008: no logo, no tracking); only its type changes.
- **Out of scope.** The orange button with white text has low contrast, and the waitlist email uses a green and
  radii that are not the brand's: separate tickets.
- **Checklist.** [ ] no `font-family` outside the contract in any of the eight (a test renders each template and
  fails on one) · [ ] Fraunces and Caprasimo gone · [ ] Young Serif and Figtree loaded the way the current
  templates load Figtree · [ ] Apple Mail and Gmail, light and dark, checked by the owner with real emails.
- **Provenance.** Mockup ratified by the owner 2026-11-12: `.context/designs/fresco/email-typography/`
  (`email-typography.html`, `BRIEF.md`, `logo-negativo.png`, `preview-*.jpg`). Mode C. The mockup is inspiration;
  the fidelity reference is `DESIGN.md` (Critical Rule 14).

### 4.23 Landing hero — clay illustrations (FRESCO-1141)

- **Purpose.** The hero stops using stock photos. Its right column shows 8 of the catalogue's own clay 3D icons,
  with a visible caption saying they are AI-generated illustrations.
- **Scope.** `components/landing/hero.tsx` only (right column). Copy column, buttons and the rest of the landing do
  not change.
- **Composition (owner ratified option A, 2026-11-12).** Two marquee columns, 54 % and 46 %, the second dropped
  `md:pt-12`, same edge fade and drift as FRESCO-459. Tiles are square (the icon's own shape), `rounded.sm`, no box,
  no border, no shadow: the icons sit straight on the page background. Gap 13.2 px, 17.6 px from `md`.
- **The 8 icons.** Espaguetis con tomate y albahaca, batido de cacao y plátano, ensalada de brócoli con almendras,
  huevos poché con espárragos, marmitako de bonito, torrijas caseras, tacos de pescado con repollo, sándwich de pollo
  y aguacate. Recipes already applied in production (clay set of 2026-11-12).
- **Caption.** Under the composition, outside the edge fade: "Ilustraciones de platos del catálogo, generadas con
  IA." 13 px, `tertiary` on `background`. Visible, not only in the FAQ.
- **Accessibility.** Images stay decorative (`alt=""`, `aria-hidden`); the caption carries the meaning. The marquee
  respects `prefers-reduced-motion` as it does today.
- **Open.** The clay style may still move toward an Airbnb-like 3D look (FRESCO-1200). If it does, the 8 icons are
  regenerated before this ships.
- **Checklist.** [ ] no Unsplash URL left in the hero · [ ] caption visible at 1440 and 390 px · [ ] LCP tile still
  preloaded · [ ] `next.config.mjs` `remotePatterns` serves the new images · [ ] visual pass at 1440 and 390 px · [ ]
  Anti Web Slop re-measured after, not promised.
- **Provenance.** Mockup ratified by the owner 2026-11-12: `.context/designs/fresco/hero-clay/` (`hero-clay.html`,
  `BRIEF.md`, `img/`, `preview-*.jpg`). Mode C. The mockup is inspiration; the fidelity reference is `DESIGN.md` and
  the live UI (Critical Rule 14).

### 4.24 Monthly summary — new screen plus a day-1 card in `/notifications` (FRESCO-1399)

- **Purpose.** On day 1 of each month, a person who planned at least one menu the month before gets a quiet recap of
  it: what they planned, cooked, discarded, saved and spent. Orientation and a small reward, never a score.
- **Decisions (owner, 2026-12-08, recorded in the FRESCO-1399 comment).** All six data blocks: menus and weeks
  planned, dishes cooked, dishes discarded, favorites added, estimated grocery spend, budget against spend. A block
  with too little data is left out entirely and never shown as "0"; the threshold per block is set at planning.
  The notice appears on day 1 and stays until the person opens the summary, with the last day of the month as the
  cap; opening it turns the bell dot off. No dismiss button. A month with no menus gives no notice. No email. The
  first summary goes out on the first day 1 after publishing; there is no retroactive November.
- **Notice card.** Built on the shipped notice card (FRESCO-1397 and FRESCO-1398): same icon slot (`CalendarCheck`),
  heading «Resumen de noviembre», text «Tu resumen de noviembre ya está listo.» and the one action to the summary.
  The mockup draws that action as a text link; the build keeps the shipped primary button of the other notices
  (Critical Rule 14: the live UI is the fidelity reference). No close button.
- **Screen layout.** One column, 720 px max, inside the app shell. A kicker «Resumen de noviembre», an h1 «Tu noviembre
  en Fresco» and one sentence. Then the month, week by week (h2 «Planificaste 4 semanas.»): one 7 x 3 grid per week
  (7 days by 3 meals, filled day by day), a caption with the week range and the cooked count, and a legend. Then a
  ledger, one hairline-separated row per block: label (h6) on the left, one sentence (h3) with a secondary line on
  the right. Favorites show up to three recipe names as hairline tags plus «+N más». Spend shows one bar per week
  against a dashed budget line; a bar that goes over the budget is hollow and its figure is written next to it.
  Footer: primary «Ver el menú de esta semana», ghost «Volver a avisos», and a note that spend is an estimate.
- **Marks in the week grid.** Filled dot is cooked, ring is planned and not marked, short bar is discarded, faint
  dot is no dish. Shape carries the meaning; color never does alone. A week without a menu shows only faint dots and
  the caption «Sin menú».
- **States.** Full month (all blocks). Sparse month (only the blocks with enough data; with no cooked count the grid
  shows rings only). Month without menus: no notice and no screen. Mobile at 390 px: one column, the ledger rows
  stack (label above sentence), the week grids wrap.
- **Tokens.** `surface-raised` card with hairline border and `rounded.card` for the notice; the screen sits on
  `background`. Young Serif on h1 and h2 only; everything else Figtree. Green for marks, bars and the primary button.
  No orange: the one action is green. Motion: one 250 ms rise on the blocks (`--ease-smooth-out`), transform and
  opacity only, off under `prefers-reduced-motion`.
- **Open at planning.** The route (`/resumen?mes=YYYY-MM` is a proposal). The threshold that decides when each block
  has enough data. How a past month is reached after the notice is gone (not decided). Estimated spend exists only
  for weeks whose `/menu` was opened, so past weeks can have gaps.
- **Checklist.** [ ] all six blocks render and each one disappears below its threshold · [ ] no «0» sentence anywhere ·
  [ ] the grid is readable without color · [ ] the hollow bar and its figure both say "over budget" · [ ] bell dot
  off after opening · [ ] light and dark · [ ] 1440 and 390 px · [ ] copy in Spain Spanish, informal "tú", no
  exclamation marks.
- **Provenance.** Mockup ratified by the owner 2026-12-08: `.context/designs/fresco/monthly-summary/`
  (`monthly-summary.html`, `BRIEF.md`, `preview-*.png`). Mode C, design set loaded (`frontend-design`,
  `ui-ux-pro-max`, `impeccable`, `emil-design-eng`). The mockup is inspiration; the fidelity reference is `DESIGN.md`
  and the live UI (Critical Rule 14).

---

## §5 — Divergence register

Deliberate, **ratified** departures from a screenshot mockup or from `DESIGN.md`, with reason. Every
entry here was decided in the open (stated in the story plan or the bitácora) under LIVE-UI-FIRST
(Rule 14). Anything not ratified here is a defect. Sourced from `.context/bitacora.md` and story
compliance notes.

| ID | Screen | Divergence | From | Reason (ratified) | Source |
|---|---|---|---|---|---|
| §5-A | Landing (`/`) | Rebuilt as token components using Caprasimo/Figtree + exact brand green/orange; the mock's own CSS (Satoshi font, blue-grey palette) was discarded. | `fresco_landing.html` standalone mock | The mock was approved for **content**, not styling — its typography/colour came from a different draft. `DESIGN.md` tokens win. | bitácora 2026-07-26 |
| §5-B | Landing (`/`) | "+200 familias ya planifican" social-proof number removed; replaced with two honest value props (time saved, less food wasted). | Early landing copy | The number was invented and presented as fact (unlike the obviously-illustrative menu preview). User agreed it should not ship. | bitácora (impact-stats note) |
| §5-C | Calendar (`/calendar`) | 7-column fixed grid (≈120px/day, broke recipe names) → horizontal-scroll row, 256px columns, amber "today" pill. Week label is a Mon–Sun date range ("3–9 ago"), **not** the mockup's month label ("FEB 2026"). | `/calendar` seeding screenshot (EPIC-FRESCO-60) | The fixed grid had "no personality" and truncated names; the data model is strictly weekly so a month label would misrepresent it. No `DESIGN.md` screen spec for `/calendar` existed — no new tokens invented. | bitácora 2026-08-02, 2026-08-03; dev-roadmap §5 |
| §5-D | Home (`/menu`) | The `card-insight` component renders **only** on real Pro learning data; the scaffold's placeholder insight card (from `/project-bootstrap`) was removed, not left wired to mock text. | `/project-bootstrap` scaffold mock | `card-insight` is a meaning-carrying, reserved token (the visible proof of the Pro moat) — it must never show fake content. | bitácora (FRESCO-21/22 notes) |
| §5-E | Shopping list (`/shopping-list`) | Dropped from the Stitch mockup: "Sugerencias para ti" carousel, "Nuevo" badges, mockup's Pantry/History bottom nav, pure-white cards. "Completar compra" CTA repurposed as "Vaciar comprados". | TECHDEBT-FRESCO-191 Stitch mockup | No backing data exists for suggestions/badges; the bottom nav is the global `AppShell` nav; cards use the real `surface`-over-`background` subtle lift per `DESIGN.md` (§Elevation) rather than the mockup's pure white; there is no "complete shopping" backend action. | bitácora 2026-08 (FRESCO-191 x3 passes) |
| §5-F | Favorites (`/favorites`), Notifications (`/notifications`) | Used the real 4-item nav (not the mockups' Despensa/Lista-Compra nav); used the shared `ArrowLeft` + "Volver" link (not a circular icon-only back button); Notifications shipped without any pantry/expiry content. | TECHDEBT-FRESCO-71 / -72 mockups | The mockups showed a nav and a pantry-expiry feature that do not exist in Fresco; confirmed with the user before building. | bitácora 2026-08 (FRESCO-71/72) |
| §5-G | Profile (`/profile`) | Rejected the mockups' fake diet categories (Kosher/Healthy/Indian/Fast) in favour of the real diet chips reused from onboarding; did not add the mockup's "savings €" counter; Ayuda sub-pages are inert "Próximamente" rows. | Profile redesign mockups (mobile + desktop) | The real schema has no such categories and no per-user savings figure; the sub-pages don't exist yet — same inert-CTA pattern as the Pro upsell on the same page. | bitácora 2026-08 (profile redesign) |
| §5-H | Recipe detail (`/recipes/[id]`) & personal recipes | Personal recipes render with **no** edit / delete / rate / add-to-menu / share affordance. | Implicit parity with catalogue recipes | Explicit MVP scope cut, documented in `recipe-detail.tsx`. Tracked as feature-map gap 3 / TECHDEBT-FRESCO-236, not a defect. | `components/recipes/recipe-detail.tsx`; feature-map §8 gap 3 |
| §5-I | Sidebar / plan tag (`/(app)/*`) | One text divergence in the sidebar subscription line, accepted during the FRESCO-84 adversarial review. | FRESCO-84 spec | Ratified by LIVE-UI-FIRST in the review; the live wording read better than the spec's. | bitácora (FRESCO-84 review, "1 divergencia de texto ratificada") |
| §5-J | Calendar (`/calendar`) — Learning bridge card | New surface: `components/calendar/learning-bridge-card.tsx`. Replaces `CalendarGrid`'s flat Free notice with a `card` (`pro` variant — **not** `insight`, which §5-D reserves for the real payoff) stating the real learning mechanism (no-repeat 2 wks, boost cooked, sink discarded) + a worked example + a `/profile` CTA for Free. Shown to Free always; to Pro only while no slot is marked yet (week-1 bridge). | No mockup — novel surface (A4-H12). | Built DESIGN.md-first per Critical Rule 14 approach A: existing `card` tokens + live copy patterns, no new tokens. The 3 mechanism bullets are verified against `generate-meal-plan/{index,menu-selector}.ts`, not invented. | bitácora 2026-09-01 (FRESCO-369) |
| §5-K | Motion layer (`/(app)/*`) — page transitions | Shipped as a **fade-in of the incoming view** (`components/layout/page-transition.tsx`, keyed by `usePathname()`), not the true outgoing+incoming cross-fade the FRESCO-245 AC scenario 1 describes. Reduced-motion and browser back/forward are covered. | FRESCO-245 AC ("la vista saliente y la entrante hacen un cross-fade") | The only SPA mechanism for a real cross-fade in Next 16 is `experimental.viewTransition`; enabling it raced the calendar drag-and-drop optimistic update and broke the reorder e2e (STORY-FRESCO-11). Fade-in delivers the "no hard cut" goal with zero risk to shipped flows. Revisit when the View Transitions API is stable in Next. | bitácora 2026-09-02 (FRESCO-245) |
| §5-L | Motion layer — list/card animation (FRESCO-246) | (a) **Exit animation** (AC scenario 2 — fade-out + collapse before DOM removal) not built: no in-place item-removal flow exists in the live UI (the shopping list toggles items to "comprado" and keeps them in the DOM; deleting a personal recipe happens on the detail page then `router.push('/recipes')`; the calendar has 21 fixed slots). (b) **Calendar slots excluded** from the enter/stagger animation: windowed grid remounts slots on day pagination (stagger would replay), no add flow, and a `transform` on the drag drop-target risks dnd-kit measurement (§5-K lesson). Enter + stagger + reduced-motion shipped for the shopping list and recipe library only. | FRESCO-246 AC (scenario 2; "platos del calendario" in scenario 1) | Building against the live UI per Rule 14 — the removal flows and a stable calendar list the AC assumes do not exist. Revisit (a) if an in-place delete ships; (b) is unlikely to be worth the drag risk. | bitácora 2026-09-02 (FRESCO-246) |
| §5-M | Recipe card (`/menu`, `/calendar`, `/recipes`, `/favorites`) | Photo area is **full-bleed** — flush to the card's top/left/right edges, rounding its own top corners to `rounded-card` (20px) — rather than an inset image area carrying its own `rounded-image` (16px). No-photo state is `RecipePlaceholder` (`components/recipe/recipe-placeholder.tsx`): a monochrome `neutral-*` gradient keyed to `categoria` (`lib/recipes/category-gradient.ts`) + the recipe's initial in Fraunces. The calendar `SlotCell` now consumes the same shared `RecipeCardMedia` instead of a hand-mirrored image block. | `DESIGN.md` §Components `recipe-card` ("full-width image area at the top, `rounded.image`") | Full-bleed reads more editorial ("de simplona a premium editorial" — the epic's thesis) and the 4px radius delta is imperceptible; the gradient stays in the neutral ramp to respect one-accent discipline (FRESCO-440). No new tokens. | FRESCO-441 story plan (2026-09-06) |
| §5-N | Form fields (`input`, `dropdown` trigger) — `/login`, `/signup`, `/onboarding`, `/profile`, `/forgot-password`, `/update-password` | Resting **border** is `{colors.neutral-600}` (1px), not DESIGN.md v2's `{colors.border}` (text @ 16%) hairline. Width stays 1px ("hairline" = 1px, per the FRESCO-443 scope bullet). | `DESIGN.md` §Components `input` ("`{colors.border}` outline at rest") | The 16%-opacity hairline measures ~1.2:1 on the cream page (`#FAF3E3`) — the FRESCO-443 AC ("cumple contraste AA … ≥3:1 UI") and WCAG 2.2 SC 1.4.11 require ≥3:1 for a UI-component boundary. `neutral-600` is the lightest neutral-ramp token that clears 3:1 on page (~4.2:1), card (~4.3:1) and the field's own `surface` fill (~3.6:1). `DESIGN.md` §Components `input` updated to match — this is now the contract. | FRESCO-443 story review (2026-09-06) |
| §5-O | Home (`/menu`) — value-indicator stat tiles (`available-recipes-card`, `savings-estimate-cards`) | Rendered as a **top-hairline `StatTile`** (`border-t border-border` + `pt-3`, number in `text-h2`, icon demoted to `text-tertiary`), not the `Card` surface (`surface-raised` fill + full hairline + `shadow-sm`) the components previously used. | `DESIGN.md` §Components `card` (generic content container) | "El dato manda" — the strip is orientative context, not four boxes competing with the day's meal cards; the hairline unit reads calmer and keeps the number dominant. One-accent discipline (FRESCO-440) demotes the tile icons off `text-primary`. `DESIGN.md` §Layout updated to state the stat-tile hairline contract. | FRESCO-444 story plan (2026-09-06) |
| §5-P | Auth / 404 / empty screens — `/login`, `/signup`, `/forgot-password`, `/update-password`, `/onboarding`, `/not-found` | Content is **top-anchored** (`justify-start` + `pt-16 md:pt-24 pb-12`), not vertically centered in the viewport (`justify-center` + `py-12`). | Live UI as built (auth screens shipped canvas-centered) | Tall viewports left the card floating with >200px of dead space above it (the FRESCO-444 AC "pantallas centradas ancladas"); a token-scale top anchor gives a predictable, editorial page-top rhythm and stays comfortable on mobile. | FRESCO-444 story plan (2026-09-06) |
| §5-Q | Landing (`/`) — hero visual + footer close | Hero right column is a curated composition of 4 real recipe photos (`components/landing/hero.tsx` `HERO_PHOTOS`), replacing the CSS `WeeklyMenuPreview` menu mockup that used 🥣🍲🥗 as product illustration. Footer closes on an oversized Fraunces wordmark (`text-6xl md:text-7xl`, weight 400, `text-accent-200` on `bg-primary`) in place of the small `logo-negativo.svg`. | Approved `fresco_landing.html` CSS mockup (§5-A) | Hero direction = Option B (photo composition), ratified with the founder over Option A (treated app screenshot): ~408 real Unsplash photos already exist in `recipes.foto_url`, a composition does not go stale, and it is closer to the Houseplant brand reference than a UI screenshot. Photos are a hardcoded curated set, not a live query — the landing is the acquisition funnel (zero runtime deps) and the ~70%-mismatch rate (FRESCO-192) makes random selection a quality risk. | FRESCO-445 story plan (2026-09-06) |
| §5-S | Recipe detail (`/recipes/[id]`) — media area | Catalog detail hero was `aspect-video` (16/9) + a bare `CategoryIcon` on `bg-neutral-200`; personal detail the same with `BookOpen`. Both moved to `aspect-[4/3]` (the card ratio, now the single recipe-photo ratio system-wide) + `RecipePlaceholder` for the no-photo state + the `.recipe-photo` grade on the real photo. | `DESIGN.md` §4.11 already said "recipe-card image treatment" for detail — it just wasn't wired that way. | FRESCO-447 unifies crop + grade across every recipe-photo surface; leaving detail at a different ratio and a different empty state was the inconsistency the epic exists to fix. Same block already being edited for the grade. No new tokens. | FRESCO-447 story plan (2026-09-06) |
| §5-R | Motion layer — landing scroll reveals (FRESCO-446) | Section reveals are a bespoke `components/ui/reveal.tsx` (`IntersectionObserver`, `data-reveal` applied post-mount so SSR / no-JS renders every section visible), not a `transitions-dev` catalogue snippet. The `[data-reveal]` CSS reuses `--duration-slow` / `--distance-medium` / `--ease-smooth-out`. The `card-insight` entrance is a one-shot `[data-insight-enter]` keyframe on the existing element. | `DESIGN.md` §Motion ("Usar el skill `transitions-dev` para los patrones") | The `transitions-dev` catalogue has 27 patterns, none scroll-position-triggered — its "texts reveal" is for hero copy on mount, not on-scroll sections. A ~40-line `IntersectionObserver` primitive is lighter than pulling a motion library, and it reuses the existing token scale so there is zero drift from the catalogue's timing vocabulary. No new tokens, no spring. | FRESCO-446 story plan (2026-09-06) |
| §5-T | Loading layer — `(app)/*` skeleton + auth transition (FRESCO-482) | New surfaces with no §8 screen row and no mockup: `components/layout/app-shell-skeleton.tsx` (shown by `app/(app)/loading.tsx`) is hand-built plain markup mirroring `AppShell`'s structure; `components/layout/auth-transition-overlay.tsx` covers `/login` + `/signup` after a successful auth call; `components/layout/top-progress-bar.tsx` sweeps on every committed client navigation. All CSS in `app/globals.css` reuses `--duration-fast` / `--duration-slow` / `--ease-smooth-out` / `--color-primary`; `prefers-reduced-motion` drops each animation the repo way. | No `DESIGN.md` screen spec or §8 row exists for a loading screen | These are the skeleton / transition states of screens that already exist, not new screens — built LIVE-UI-FIRST against `AppShell` and the auth cards. No new motion tokens (DESIGN.md §4.19). No animation dependency (repo is CSS-only for motion). | FRESCO-482 story plan (2026-09-10) |
| §5-U | App shell / navigation (`/(app)/*`) — collapsible desktop sidebar (FRESCO-485) | New capability, no mockup. `sidebar.tsx` gains a `w-64` ↔ `w-16` icon-rail toggle: a `PanelLeftClose` / `PanelLeftOpen` button at the top aligned with the logo (`size-11`, `aria-expanded`, `aria-label` "Contraer/Expandir menú"). Preference persisted in a `sidebar_collapsed` cookie (`lib/layout/sidebar-preference.ts`), read server-side in `app/(app)/layout.tsx` and passed as `initialCollapsed` so the first byte is already at the right width (identical pattern to the theme cookie). Collapsed: `logo-mark-negativo.svg` (new, the icon glyph extracted from `logo-negativo.svg`) replaces the wordmark, nav labels hidden but `aria-label` + `title` kept, `sidebar-account` reduced to avatar + logout, theme toggle stacked vertical (`flex-col`). Width animates `transition-[width] duration-200 ease-out`, `motion-reduce:transition-none`. Mobile unchanged (bottom tab bar still owns it). | No `DESIGN.md` screen spec beyond §4.17's "one destination set", no external mockup | Standard desktop-tool pattern; built LIVE-UI-FIRST on the existing `sidebar.tsx` tokens (`nav-sidebar`, active pill, `Logo negativo`). No new colour/spacing tokens — only the `logo-mark` asset and Tailwind width/transition utilities already in the system. The collapsed footer keeps the theme control (AC) as a vertical stack rather than dropping it. | FRESCO-485 story plan (2026-09-10) |
| §5-V | Home (`/menu`) — spend-vs-average line (FRESCO-841) | The "Tendencia de gasto semanal" chart card is removed; a single muted text line under the "Gasto semanal estimado" tile shows the % change vs the average of the previous ≤4 weeks. No mockup: built from DESIGN.md tokens (muted text, no accent, no new tokens). | Spend-trend chart card (FRESCO-535) | Founder decision 2026-10-04: a chart is unnecessary, a discreet line is finer. Mockup skipped on purpose (text-only change). | FRESCO-841 |
| §5-W | App shell / navigation (`/(app)/*`) — mobile bottom bar (FRESCO-870) | The mobile bar is a **floating pill** (detached from the edges, `rounded-full`, hairline + `shadow-sm`) and the active destination is an expanded `primary`-at-15% pill with icon + label instead of a dot under every item; inactive destinations are icon-only. The pill grows/shrinks with the `--tabs-*` motion tokens (250ms, `motion-reduce` drops it). No `+` action. No mockup: reference is a founder-supplied product video (x.com/marcodev04/status/2107061943638892587), adapted LIVE-UI-FIRST to Fresco tokens. | `nav-bottom-tab` dot-indicator, full-width bar with top rule (DESIGN.md, DEFECT-FRESCO-154) | Founder request 2026-10-07: the static bar felt lifeless. The dot indicator was chosen to keep mobile chrome light; the expanded pill keeps height at 52px and reads the current place faster. DESIGN.md `nav-bottom-tab` prose updated to match. | FRESCO-870 |
| §5-X | Shopping list (`/shopping-list`) — "todo comprado" state | New state with no mockup: when no items are left (after "Compra realizada" closes the ticket), `components/shopping-list/shopping-list-all-bought.tsx` shows `EmptyState` with a check icon, "Has comprado todo lo de esta semana." and three pill links (Ver mi menú primary, Ver las recetas / Ver el calendario secondary) to `/menu`, `/recipes`, `/calendar`. No suggested content. Export buttons stay as-is (disabled while the list is empty). | No mockup: Claude Design batch `spend-trend-and-shopping-done` was never returned; route (b) spec-only chosen by the founder 2026-10-08 | Closes the dead-end screen reported 2026-10-04; reuses live `EmptyState` + `buttonVariants` and frozen tokens only; navigation targets already exist; the §5-E ruling against a recommendations carousel stands. | FRESCO-842 |
| §5-Y | Profile (`/profile`) — "Cuenta" card, logout row (FRESCO-862) | From `md` up the logout row (`logout_button`) is hidden (`md:hidden`): the sidebar account menu already offers "Cerrar sesión" on desktop, so the card shows only "Backup CSV" there. Below `md` the row stays: there is no sidebar on mobile and the bottom tab bar has no logout, so `/profile` is the only way out. §4.13's "exactly three stacked actions" is therefore three on mobile (Salir, Backup CSV, Borrar cuenta) and two on desktop (Backup CSV, Borrar cuenta; Salir lives in the sidebar). | §4.13 / DEFECT-FRESCO-220: Salir + Descargar copia + Borrar cuenta always stacked in `/profile` | Audit-6 A6-L9: two identical "Cerrar sesión" on one desktop screen. Founder chose option A (hide on desktop, keep on mobile) 2026-10-09; removing it everywhere would have left mobile users with no logout. The guest data-loss warning (`guest-logout-dialog`) is a separate gap: the profile row calls `signOut()` directly. | FRESCO-862 |
| §5-Z | Home (`/menu`) — Free "what Pro would have changed" notice (FRESCO-1027) | New surface with no §8 row and no mockup: `components/menu/pro-would-have-excluded-notice.tsx`, a `Card variant="pro"` above the day's meals with the owner-approved text ("Con Pro, esta semana no habrías vuelto a ver N platos que marcaste en las últimas dos semanas"), the dish names and a "Ver Pro" link to `/profile`. Painted only for a Free user with at least one matching dish. | Reusing `card-insight` for the teaser | `card-insight` is reserved for real Pro learning data (§5-D); this is a Free-tier teaser built from the user's own marks, so it takes the `pro` variant the upsell card already uses. No new tokens. Built LIVE-UI-FIRST, no mockup (project override of Rule 14). | FRESCO-1027 story plan (2026-10-21) |
| §5-AA | Profile (`/profile`) — Preferencias moved to a subpage, help and legal rows in two cards (FRESCO-1070) | `/profile` no longer embeds the diet and allergen form. A "Preferencias y ayuda" card (a `Preferencias` row with a one-line summary that links to `/profile/preferences`, then Configuración and FAQ) and a "Legal" card (Privacidad, Términos de Servicio, Cookies) sit side by side from `md`. The form `preferences-form` lives on the new `/profile/preferences` page: icon-only back button, title and one card. | §4.13 layout: `preferences-form` inline, followed by one Ayuda section | The two-column grid left the right column almost empty next to a very tall form and squeezed the form to about 430 px. Owner decision 2026-10-30: a subpage rather than a modal, because the form is long and saves only on an explicit button (a modal loses unsaved changes on Escape or an outside click). Built LIVE-UI-FIRST, no mockup (project override of Rule 14); reuses `Card`, the FRESCO-451 back button and frozen tokens. | FRESCO-1070 |
| §5-AB | Landing (`/`) — no Lucide icon on the page (FRESCO-1138) | The 18 Lucide SVGs of the landing (`clock` and `leaf` in the hero, `menu` in the nav, `sun` and `moon` in the nav theme toggle, `check` in the waitlist checkbox, 11 `plus` in the FAQ and 1 in the video transcript) are drawn with CSS instead: the hero benefits are plain text under a hairline, the "+" is two bars, the menu is three bars that cross, the `binary` theme toggle is a ring (light) and a filled dot (dark) with its `aria-label`, and the checkbox tick is a rotated box with two borders (`components/ui/css-glyphs.tsx`, `components/ui/checkbox.tsx`). The in-app `segmented` theme toggle and every other Lucide icon keep their icons. | `DESIGN.md` `icon` token (24px, stroke 2) and the Lucide family as the icon set | Anti Web Slop flags "Íconos de Lucide por defecto" (they ship with shadcn and sit on every generated site) and the owner asked to remove them from the landing on 2026-11-06. Marks are decorative (`aria-hidden`), accessible names stay on the buttons and inputs. The shared `Checkbox` changes everywhere, but only its tick. No new tokens. Built LIVE-UI-FIRST, no mockup (project override of Rule 14). | FRESCO-1138 |
| §5-AC | Landing (`/`) — corner radius by role (FRESCO-1138) | Media (hero photos, walkthrough photo, video) use `rounded.sm` (6px) instead of `image` (16px) and `md` (12px); the `insight` callouts (step 4, Semana 8+ node) use `md` (12px) instead of `card` (20px); the plan cards keep `card` (20px); buttons and tags stay pills. `cn` now treats `rounded-card` and `rounded-image` as radii, so a later radius class replaces them (`lib/utils.ts`, `THEME_RADII`). | `DESIGN.md` Shapes: `image` 16px for photo areas, `card` 20px for every card-family component | Anti Web Slop flags "Las mismas esquinas redondeadas": the same radius on every box flattens the hierarchy. Owner asked for it on 2026-11-06. The three radii come from the existing scale, so there is no new token. The change is a separate commit so it can be reverted without losing the icons. Whether the signal clears is measured after promotion, not assumed. | FRESCO-1138 |
| §5-AD | Landing (`/`) — hero visual (FRESCO-1141) | The hero's right column is 8 catalogue clay icons (square, `rounded.sm`, no box, no shadow) with a visible caption "Ilustraciones de platos del catálogo, generadas con IA", instead of 8 Unsplash dish photos in `aspect-4/5` tiles with `shadow-md` (§5-Q). Same two-column asymmetry, edge fade and marquee drift. | §5-Q (the photo composition ratified in FRESCO-459) | Owner decision FRESCO-1137 (option A of D3, 2026-11-06): the stock photos count against the landing in Anti Web Slop; own illustrations replace them, in the clay style of FRESCO-1146. The caption is mandatory: the FLUX terms forbid presenting the output as real photographs. | Owner ratified mockup option A on 2026-11-12 (§4.23); `.context/designs/fresco/hero-clay/` |
| §5-AE | Preferences (`/profile/preferences`) — goal, level and cuisines block (FRESCO-1282) | A fourth section in the `preferences-form` card, after "Comidas a planificar": goal and cooking level as `OptionCardGroup` radio cards, favourite cuisines as the same toggle `Tag` chips the diet uses. With Pro it is editable and saved with the rest of the form. With Free the same section is read-only (`dl` of the saved values), one sentence saying only Pro uses them for the menu, and a single link to `/profile`; no banner, no lock icon. The block lives in `components/profile/preferences-soft-block.tsx`. | §4.13: `preferences-form` = diet chips + allergens + planning grid; goal, level and cuisines onboarding-only | New capability with no mockup. Built LIVE-UI-FIRST on the existing `OptionCardGroup`, `Tag` and `Card` and the frozen tokens, the route (b) of the design gate, as FRESCO-1070 (§5-AA). Owner decision 2026-11-24: Free sees the block locked instead of hidden (ADR-0071: the generator uses the three only with `isPro`, so the lock tells the truth; it follows the Free preview of FRESCO-1027). It is a screen rule only: Free writes these columns at onboarding, so the database does not restrict them. Design judgement without conversion data: review whether the locked block annoys on a settings screen. | FRESCO-1282 |
| §5-AF | First-visit tour (4.21) — install stop, and the "Instalar la app" row in Configuración (FRESCO-1388) | Where the browser can still install Fresco, a sixth and last stop, centred over the dimmed page with nothing lifted: a round outlined `Download` icon above the title "Añade Fresco a tu pantalla de inicio", the body "Ábrela al instante, como una app más de tu móvil.", and "Ahora no" (ghost, where "Saltar" sits) plus "Instalar" (primary, where "Empezar" sits). On an iPhone or iPad the body adds the Compartir gesture and the stop ends with "Empezar". In the Configuración modal, a row "Instalar la app" under "Recorrido", built like it: a secondary "Instalar Fresco" button (gone once its offer is used), or one sentence per state (iOS gesture, already installed, desktop Firefox). No row while the browser's ability is unknown (Chrome before its offer, Safari on a Mac). The tour row counts its stops ("cinco" or "seis"). | §4.21: five stops, the last one "Qué aporta Pro" | New capability with no mockup. Owner reference: an install card (icon, title, one line, "Install" / "Not now"), 2026-12-06. Owner chose route (b) of the design gate the same day: reuse the tour card and the Configuración row as they are, frozen tokens only. The reference's "even offline" claim is dropped: offline, Fresco only shows a notice page. | FRESCO-1388 |
| §5-AG | Profile (`/profile`) — "Avisos por correo" row, and the `/baja-avisos` page (FRESCO-1392) | In the "Notificaciones" card, under "Recordatorios semanales" and a hairline, a second row built like it: the label "Avisos por correo", one line of description (`NOTICE_EMAILS_TEXT`), a `Switch` off by default and an inline error under the row. The switch shows the state the server recorded, never an optimistic guess; when that state cannot be read, the switch is disabled and the line asks to reload. No row for guests, who have no email address. `/baja-avisos` is a public page with no session, shaped like `/lista-de-espera`: `SiteNav`, a `max-w-xl` column with the title "Avisos por correo", one sentence and a primary "Darme de baja" button, then `SiteFooter`; nothing changes until the button is pressed, and a bad link reads one sentence that points to the profile. | §4.13: the "Notificaciones" card holds only the push row; no screen in §4 for an unsubscribe page | New capability with no mockup. Owner chose route (b) of the design gate on 2026-12-06: reuse the "Recordatorios semanales" row and the waitlist confirmation page (FRESCO-1008) as they are, frozen tokens only. The two-step page is deliberate: a mail scanner that opens the link must not unsubscribe anyone. | FRESCO-1392 |
| §5-AH | Home dashboard (`/menu`) bell dot, and the Notifications centre recommendations (FRESCO-1395) | No new element. The existing unseen dot on the "Notificaciones" bell (`notificaciones_badge`, binary, no number) also lights when a recipe published after the person last opened the Centro de Avisos passes their diet and allergy filter. Opening `/notifications` turns it off until the next batch. The recommendations section of the centre is unchanged: the three newest recipes that fit, so a new batch shows there with no extra card or label. | §4.7: the dot answers only for the welcome notice, the routes notice and a failed payment; §4.14 has no state for new recipes | No mockup. Owner chose route (b) of the design gate on 2026-12-06: the screen already has the two pieces this story needs, so it reuses them as they are. A counter or a "Nuevas" label is out of scope by the story's own decision (the dot stays binary). | FRESCO-1395 |
| §5-AI | Transactional emails — the Monday notice email "Tu menú de la semana está sin hacer" (FRESCO-1393) | A sixth email built on the subscription confirmation's branded layout as it is: the header band with the negative logo, the title "Tu semana aún no tiene menú" in Young Serif, one paragraph in Figtree, one primary button "Planificar mi semana" to `/menu`, and a small footer that says why the person gets it ("Avisos por correo" switched on, at most one notice email a week) with the link "Darme de baja" to `/baja-avisos?token=…`. No image, no recipe, no tracking. | §4.22 lists five emails and none for a notice | New email with no mockup. Owner chose route (b) of the design gate on 2026-12-06: reuse the subscription confirmation layout and the §4.22 typography contract, frozen tokens only. Copy chosen by the owner on 2026-12-07. The typography test renders it with the other five (`lib/email/templates/email-typography.test.ts`). | FRESCO-1393 |
| §5-AJ | Transactional emails — the "days without visiting" notice email "Hace días que no pasas por Fresco" (FRESCO-1394) | A seventh email, the Monday notice email's layout as it is: the header band with the negative logo, the title "Tu menú te está esperando" in Young Serif, one paragraph in Figtree ("Hace unos días que no entras. Retoma tu planificación en un par de minutos y vuelve a tener claro qué cocinar y qué comprar."), one primary button "Abrir Fresco" to `/menu`, and the same footer that says why the person gets it ("Avisos por correo" switched on, at most one notice email a week) with the "Darme de baja" link to `/baja-avisos?token=…`. No image, no recipe, no tracking. | §4.22 lists five emails and §5-AI adds one; none is for someone who has simply stopped coming | New email with no mockup. Owner chose route (b) of the design gate on 2026-12-08, as for §5-AI: reuse the Monday email's layout and the §4.22 typography contract, frozen tokens only. Copy chosen by the owner on 2026-12-08 ("Directo y útil"). The typography test renders it with the others (`lib/email/templates/email-typography.test.ts`). | FRESCO-1394 |
| §5-AK | Notifications centre card «Hacer la compra» and the shopping notice email «Hora de hacer la compra» (FRESCO-1397) | Two pieces, both built from what exists. (1) A card in the Centro de Avisos with the routes notice's shape: a `ShoppingCart` icon, the title «Hacer la compra» as a heading, the text «Tu menú de la semana ya está. Tacha en la lista lo que vayas comprando.», a close button with a 36 px hit area, and one primary button «Ver mi lista» to `/shopping-list?semana=<week>`; it lasts until the menu's week ends, a ticked item or the person closing it (remembered per week). The bell dot of `/menu` also lights while the card is due. (2) An eighth email on the Monday email's layout: the title «Tu lista de la compra está lista» in Young Serif, one paragraph in Figtree («Ya tienes menú para esta semana. Abre tu lista, tacha lo que compres y ten claro qué te falta.»), the primary button «Ver mi lista» to the same list, and the same footer with the «Darme de baja» link. No image, no recipe, no tracking. | §4.14 has no state for a shopping notice and §4.7's dot answers for the welcome notice, the routes notice and a failed payment; §4.22 lists five emails and §5-AI and §5-AJ add two | No mockup. Owner chose route (b) of the design gate on 2026-12-08: reuse the routes notice card and the Monday email's layout, frozen tokens only. Texts approved by the owner on 2026-12-08. The card was checked in the browser on the local stack (same style as its neighbours); the typography test renders the email with the others (`lib/email/templates/email-typography.test.ts`). | FRESCO-1397 |
| §5-AL | Notifications centre card «Platos sin marcar» (FRESCO-1398) | A card in the Centro de Avisos with the shopping notice's shape: a `ClipboardCheck` icon, the title «Platos sin marcar» as a heading, the text «Tienes N platos de la semana pasada sin marcar.» (singular «Tienes 1 plato de la semana pasada sin marcar.»), a close button with a 36 px hit area, and one primary button «Ver la semana pasada» to `/calendar?semana=<previous week>`, where each dish is marked. It lasts through the whole current week, until no dish of last week is left unmarked, or the person closes it (remembered per week). The bell dot of `/menu` also lights while the card is due; the view of a week with no menu yet keeps the favorites and bell icons, as a right-aligned row above its empty state, so the dot can still lead to the card. | §4.14 has no state for an unmarked dishes notice and §4.7's dot answers for the welcome notice, the routes notice, the shopping notice, new recipes and a failed payment | No mockup. Owner chose route (b) of the design gate on 2026-12-08: reuse the shopping notice card, frozen tokens only. Texts approved by the owner on 2026-12-08. Checked in the browser by the e2e scenarios on the local stack, which mark the dishes from the calendar of last week and open `/menu` with and without a menu this week. The owner asked for the icons row on the no-menu view on 2026-12-08. | FRESCO-1398 |
| §5-AM | Landing (`/`) — hero headline size (FRESCO-1452) | A display size above the type scale, `display-xl` = `clamp(52px, 11vw, 112px)`, line height 0.98, letter spacing -0.03em, used by the hero h1 only. Young Serif stays, weight 400. | `DESIGN.md` `h1` is 44 px | Scale contrast is the cheapest cure for a flat page; the owner finds the landing "sosa" (2026-12-18). Hero only: every other h1 and h2 keeps the scale. | Mockup `landing-depth` ratified by the owner on 2026-12-18; FRESCO-1452 plan. |
| §5-AN | Landing (`/`) — seal over the headline (FRESCO-1452) | A round seal, `primary` fill, `background` text, 5 rem (6 rem from 768 px, 8 rem from 1024 px; the mockup drew 92 and 128 px), rotated -9 degrees, "Tu menú en / 30 / segundos" (the number in Young Serif). Decorative (`aria-hidden`); the same claim is in the hero paragraph. It replaces the small eyebrow that said the same. Enters once with a 400 ms settle (`--duration-slow`) (opacity and a rotation from -16 degrees). | No such element in `DESIGN.md` components; orange is never decoration, so it is green | It gives the first screen a shape and keeps the one claim already in the live copy. It touches the Componentes category of Anti Web Slop, hence the independent switch. | Mockup `landing-depth` ratified by the owner on 2026-12-18. |
| §5-AO | Landing (`/`) and every page with `site-footer` — footer wordmark (FRESCO-1452) | The brand wordmark (`logo-negativo.svg`, `currentColor`) is the background of `site-footer`, tone on tone (`accent-700` on `primary`), `aria-hidden`, bleeding off the bottom edge. The legal links and the copyright sit in front of it (links `accent-200`: 9.3:1 over the mark, 6.1:1 over `primary`). The small footer logo is removed. It rises into place once on entry, with the same `Reveal` as the rest of the landing (400 ms, 12 px: the mockup's 900 ms and 28 % are not motion tokens). | FRESCO-445 put a small wordmark beside the links; the old rule "no second logo near the footer" stays true because there is only one | One mark instead of two, and the footer loses its separate rows (about 290 px on desktop). Idea from the owner, 2026-12-18. | Mockup `landing-depth` ratified by the owner on 2026-12-18. |

> **Not divergences (reconciled into `DESIGN.md`):** FRESCO-283 amber-CTA contrast, FRESCO-285/299
> `text-tertiary` darkening, FRESCO-303 pricing check colour, FRESCO-70 sidebar-on-green, FRESCO-298
> icon stroke held at 2px. These changed the token spec itself, so they are the contract now, not
> departures from it (see §2).
>
> **v2 redesign contract (epic FRESCO-436, FRESCO-437 — `DESIGN.md` `version: beta`).** The first
> deliberate departure from the Claude-Design canvas, ratified with the founder: thesis added
> ("un ritual semanal, no una app"); display face Caprasimo → **Fraunces on `h1`/`h2` only**,
> Figtree everywhere else; **`surface-raised` (#FBF6EC)** card fill + mandatory hairline border
> (kills the v1 "beige on beige"); colour discipline tightened to one-accent-per-screen, tag fills
> removed except `tag-allergen`; radii dialled back (option A — `card` 32→20, `lg` 28→16, **pills
> kept** on buttons/tags); page-rhythm spacing `space-12/16/24` added; motion gets a calm *intent* over the existing transitions-dev tokens (no new numbers).
> This is the contract now. Downstream FRESCO-436 cards (438 typography apply, 439 components, 440
> colour sweep, 441 recipe card, 443 forms, 444 spacing, 446 motion, 447 photo grade) apply it to
> `app/**` + `components/**` and sweep the v1 token names still in §4 as they land.

---

## §8 — US→Screen map

One row per story that renders UI, across the 20 epics + the `_orphans` bucket. `Primary screen` is
the §4 spec to build against; `Also touches` lists secondary screens. Task-only epics (no user
stories) are listed at the end.

| Story | Title (short) | Epic | Primary screen (§4) | Also touches |
|---|---|---|---|---|
| FRESCO-5 | Onboarding: diet + cuisine + household setup | EPIC-FRESCO-4 Onboarding | 4.6 Onboarding | 4.17 App shell |
| FRESCO-755 | Onboarding: review summary + edit answers before starting | EPIC-FRESCO-4 Onboarding | 4.6 Onboarding (summary, `step === 4`) | — |
| FRESCO-7 | Generate a 21-meal weekly menu | EPIC-FRESCO-6 AI Menu Generation | 4.8 Calendar | 4.6 Onboarding (final step), 4.7 Home |
| FRESCO-9 | Guarantee: no allergen / disliked ingredient in the plan | EPIC-FRESCO-8 Food-Safety Guardrail | 4.8 Calendar (AlertBanner surface) | 4.7 Home — mostly backend/cross-cutting guardrail |
| FRESCO-11 | Calendar: reorder the generated menu by dragging | EPIC-FRESCO-10 Editable Calendar | 4.8 Calendar | — |
| FRESCO-13 | Shopping list: generate and check off items | EPIC-FRESCO-12 Shopping List | 4.9 Shopping list | 4.17 App shell (nav link) |
| FRESCO-15 | Learning: mark a menu dish as cooked | EPIC-FRESCO-14 Cooked/Discarded Learning | 4.8 Calendar | 4.7 Home |
| FRESCO-22 | Learning: show a visible explanation of what Fresco learned | EPIC-FRESCO-14 Cooked/Discarded Learning | 4.7 Home (`card-insight`) | 4.8 Calendar (AlertBanner) |
| FRESCO-17 | Guest mode: generate a menu without creating an account | EPIC-FRESCO-16 Guest Mode | 4.6 Onboarding (`IdentityStep`) | 4.7 Home, 4.17 App shell |
| FRESCO-19 | Progressive registration: prompt to register after the preview | EPIC-FRESCO-18 Progressive Registration | 4.6 Onboarding | 4.3 Signup |
| FRESCO-53 | Registration: accept Terms of Service and Privacy | EPIC-FRESCO-18 Progressive Registration | 4.3 Signup | 4.18 Legal modal, 4.6 Onboarding |
| FRESCO-51 | Legal: read Terms / Privacy / contact | EPIC-FRESCO-49 Legal & Contact | 4.18 Legal modal | 4.3 Signup, 4.13 Profile, 4.1 Landing (footer) |
| FRESCO-52 | Recover password: reset from the email link | EPIC-FRESCO-50 Password Recovery | 4.4 Forgot password | 4.5 Update password |
| FRESCO-55 | Home: greet the user by name | EPIC-FRESCO-54 Home Panel | 4.7 Home | 4.17 App shell |
| FRESCO-56 | Home: featured suggestion that opens the calendar | EPIC-FRESCO-54 Home Panel | 4.7 Home (removed by FRESCO-1341) | 4.8 Calendar |
| FRESCO-57 | Home: show the number of available recipes | EPIC-FRESCO-54 Home Panel | 4.7 Home (`available-recipes-card`) | — |
| FRESCO-58 | Home: show weekly savings estimates | EPIC-FRESCO-54 Home Panel | 4.7 Home (`savings-estimate-cards`) | — |
| FRESCO-59 | Home: show the latest added recipes | EPIC-FRESCO-54 Home Panel | 4.7 Home (`latest-recipes-section`) | 4.11 Recipe detail |
| FRESCO-61 | Calendar: navigate between menu weeks | EPIC-FRESCO-60 Weekly Menu Control | 4.8 Calendar (`week-navigation`) | — |
| FRESCO-62 | Calendar: delete the current week's menu | EPIC-FRESCO-60 Weekly Menu Control | 4.8 Calendar (`delete-week-button`) | — |
| FRESCO-63 | Calendar: generate a new menu for the week | EPIC-FRESCO-60 Weekly Menu Control | 4.8 Calendar (`generate-week-button`) | 4.7 Home |
| FRESCO-65 | Library: search recipes by name or ingredient | EPIC-FRESCO-64 Recipe Library | 4.10 Recipe library | — |
| FRESCO-66 | Library: filter recipes by meal type | EPIC-FRESCO-64 Recipe Library | 4.10 Recipe library (tabs) | — |
| FRESCO-67 | Library: filter by diet, allergens and cuisine | EPIC-FRESCO-64 Recipe Library | 4.10 Recipe library (`filter-drawer`) | — |
| FRESCO-68 | Library: create a personal recipe | EPIC-FRESCO-64 Recipe Library | 4.10 Recipe library (`create-recipe-form` dialog) | 4.11 Recipe detail |
| FRESCO-69 | Library: view full recipe detail | EPIC-FRESCO-64 Recipe Library | 4.11 Recipe detail | 4.10 Recipe library |
| FRESCO-88 | Recipes: open detail by tapping any card | EPIC-FRESCO-64 Recipe Library | 4.10 Recipe library | 4.7 Home, 4.12 Favorites, 4.11 Recipe detail |
| FRESCO-82 | Account: view account data and log out from the sidebar | EPIC-FRESCO-81 Account & Session | 4.17 App shell (`sidebar-account`) | 4.13 Profile |
| FRESCO-84 | Account: view the subscription plan in the sidebar | EPIC-FRESCO-81 Account & Session | 4.17 App shell (plan `Tag`) | 4.13 Profile |
| FRESCO-514 | Account: sidebar account menu as a popover (groups Perfil/Configuración/Ayuda) | EPIC-FRESCO-81 Account & Session | 4.17 App shell (`sidebar-account` popover) | 4.13 Profile (Ayuda anchors) |
| FRESCO-224 | Notices: welcome message on first entry | EPIC-FRESCO-223 Notices Centre | 4.14 Notifications | — |
| FRESCO-225 | Notices: main platform routes guide | EPIC-FRESCO-223 Notices Centre | 4.14 Notifications (`routes-notice`) | — |
| FRESCO-226 | Notices: recipe recommendations | EPIC-FRESCO-223 Notices Centre | 4.14 Notifications (`recommended-recipes-notice`) | 4.11 Recipe detail |
| FRESCO-228 | Subscription: upgrade to Pro from the profile | EPIC-FRESCO-227 Pro Subscription (Stripe) | 4.13 Profile (`upgrade-to-pro-button`) | Stripe hosted Checkout (external) |
| FRESCO-230 | Subscription: reflect the real subscription state | EPIC-FRESCO-227 Pro Subscription (Stripe) | 4.13 Profile | 4.17 App shell (plan tag) |
| FRESCO-231 | Subscription: manage or cancel my subscription | EPIC-FRESCO-227 Pro Subscription (Stripe) | 4.13 Profile (`manage-subscription-button`) | Stripe Billing Portal (external) |
| FRESCO-232 | Subscription: know if my payment failed | EPIC-FRESCO-227 Pro Subscription (Stripe) | 4.14 Notifications (`payment-failed-notice`) | 4.13 Profile |
| FRESCO-245 | Transitions: smoothly transition between pages | EPIC-FRESCO-244 Motion & Transitions | 4.19 Motion layer | all routes |
| FRESCO-246 | Lists/cards: animate card enter and exit | EPIC-FRESCO-244 Motion & Transitions | 4.19 Motion layer | 4.10, 4.12, 4.9, 4.8 |
| FRESCO-247 | Modals: transition open and close | EPIC-FRESCO-244 Motion & Transitions | 4.19 Motion layer | 4.13, 4.10, 4.18 (`dialog`) |
| FRESCO-248 | Micro-interactions: immediate visual feedback | EPIC-FRESCO-244 Motion & Transitions | 4.19 Motion layer | all interactive components |
| FRESCO-249 | Motion accessibility: respect `prefers-reduced-motion` | EPIC-FRESCO-244 Motion & Transitions | 4.19 Motion layer | all routes |
| FRESCO-273 | Filter: filter and sort in a new `/recipes` drawer (mobile) | `_orphans` (→ EPIC-FRESCO-64) | 4.10 Recipe library (`filter-drawer`) | — |
| FRESCO-274 | Filter: filter and sort in a lateral drawer (desktop) | `_orphans` (→ EPIC-FRESCO-64) | 4.10 Recipe library (`filter-drawer`) | — |
| FRESCO-275 | Lock allergens already implied by the selected diet | `_orphans` (→ EPIC-FRESCO-4 / -64) | 4.6 Onboarding | 4.13 Profile (`preferences-form`) |
| FRESCO-443 | Form & input states | EPIC-FRESCO-436 Visual redesign | 4.13 Profile | 4.3 Signup, 4.6 Onboarding, 4.4/4.5 Password |
| FRESCO-444 | Spatial rhythm & density | EPIC-FRESCO-436 Visual redesign | 4.8 Calendar | 4.3 Signup, 4.6 Onboarding, 4.9 Shopping list, 4.7 Home, 4.17 App shell |
| FRESCO-445 | Editorial signature: footer wordmark + landing hero | EPIC-FRESCO-436 Visual redesign | 4.1 Landing | — |
| FRESCO-446 | Motion layer: landing scroll reveals + insight-card entrance | EPIC-FRESCO-436 Visual redesign | 4.19 Motion layer | 4.1 Landing, 4.7 Home |
| FRESCO-447 | Photo treatment: unified crop ratio + grade | EPIC-FRESCO-436 Visual redesign | 4.11 Recipe detail | 4.7 Home, 4.8 Calendar, 4.10 Recipe library, 4.12 Favorites |
| FRESCO-340 | Coste estimado: mostrar el coste aproximado del menú semanal | EPIC-FRESCO-331 [DRAFT] Horizonte 2 | 4.7 Home (`savings-estimate-cards`, real value replaces the FRESCO-58 placeholder) | — |
| FRESCO-345 | Integración supermercado: exportar la lista (copiar / CSV / abrir app) | EPIC-FRESCO-332 [DRAFT] Horizonte 3 | 4.9 Shopping list (`export-actions` — nueva fila de acciones) | — |
| FRESCO-841 | Tendencia de gasto: ver cuánto cambia frente a mi media de 4 semanas | EPIC-FRESCO-484 Platform polish | 4.7 Home (`savings-estimate-cards`, spend-vs-average line) · spec-only build, §5-V | — |
| FRESCO-870 | Navegación móvil: barra flotante con píldora activa animada | EPIC-FRESCO-244 Motion y Transiciones | App shell / navigation, mobile `bottom-tab-bar` · spec-only build, §5-W | — |
| FRESCO-842 | Lista de la compra: ver qué hacer cuando ya no quedan pendientes | EPIC-FRESCO-484 Platform polish | 4.9 Shopping list (estado "todo comprado") · spec-only build, §5-X | 4.7 Home, 4.8 Calendar, 4.10 Recipe library (destinos de las acciones) |
| FRESCO-854 | Histórico de menús: poder volver a /calendar desde la lista de semanas | EPIC-FRESCO-484 Platform polish | `/historial` (lista) has no §4 spec yet · built LIVE-UI-FIRST on the FRESCO-451 icon-only circular back button already used by favorites, notifications and the `/historial?semana=` detail | 4.8 Calendar (destino del botón) |
| FRESCO-871 | Producto: mostrar el plan anual de Pro en la landing y en la tarjeta de /profile | EPIC-FRESCO-865 Pagos y suscripción Pro | 4.1 Landing (`pricing`, columna Pro: línea "o X€/año · ahorras Y€") y 4.13 Profile (`pro-upsell-card`) · built LIVE-UI-FIRST, sin mockup, tokens existentes | — |
| FRESCO-878 | Biblioteca: añadir una receta al menú semanal desde su tarjeta (icono de calendario y modal de día y comida) | EPIC-FRESCO-484 Platform polish | 4.10 Recipe library (`recipe-card` con icono de calendario + `add-to-menu-dialog`) · built LIVE-UI-FIRST, sin mockup, `dialog` y tokens existentes | 4.8 Calendar (destino del botón "Ver calendario") |
| FRESCO-1070 | UX: sacar Preferencias de /profile a una subpágina y repartir las filas en dos tarjetas (Preferencias y ayuda / Legal) | EPIC-FRESCO-869 Pulido de flujos de usuario | 4.13 Profile (`/profile`, tarjetas "Preferencias y ayuda" y "Legal") y `/profile/preferences` (no §4 spec of its own; §5-AA) · built LIVE-UI-FIRST, sin mockup, `Card`, botón de volver de FRESCO-451 y tokens existentes | 4.17 App shell (enlaces `/profile#ayuda` del sidebar) |
| FRESCO-1134 | Producto: Landing, revisar grillas y orden de secciones para bajar la nota de Anti Web Slop (48 %) | EPIC-FRESCO-884 Preparación del lanzamiento público | 4.1 Landing (reestructura: vídeo tras el hero, pasos verticales con foto, dolor en filas, línea de tiempo Pro, planes asimétricos, sin `impact-stats`) · mockup ratificado 2026-11-06 en `.context/designs/fresco/landing-restructure/`, construido en #912 (`70399963`, staging) | — |
| FRESCO-1197 | Onboarding: guía de primera visita (recorrido de 5 paradas) y opción de volver a verla en Configuración | EPIC-FRESCO-869 Pulido de flujos de usuario | 4.21 First-visit tour (overlay + fila "Ver el recorrido" en Configuración) · mockup ratificado 2026-11-12 en `.context/designs/fresco/first-visit-tour/`, construido en #986 a #989 y llevado a `staging` en #990 | 4.6 Onboarding (disparo al terminar), 4.7 Home, 4.8 Calendar, 4.10 Recipe library, 4.9 Shopping list, 4.13 Profile, 4.17 App shell |
| FRESCO-1199 | Menu: rediseñar los botones Cocinado y Descartar, que ocupan más que la propia receta | EPIC-FRESCO-869 Pulido de flujos de usuario | 4.8 Calendar (slot mark controls: iconos sobre la foto, chip de estado, palabra al pasar el ratón) · mockup ratificado 2026-11-12 en `.context/designs/fresco/slot-mark-controls/` (opción C), sin construir | 4.17 App shell |
| FRESCO-1198 | Correos: actualizar la tipografía de los correos para que mantengan la identidad de la marca | EPIC-FRESCO-869 Pulido de flujos de usuario | 4.22 Transactional emails (cinco plantillas: título en Young Serif, resto en Figtree, respaldo Georgia y sans del sistema) · mockup ratificado 2026-11-12 en `.context/designs/fresco/email-typography/`, sin construir | — |
| FRESCO-1141 | Landing: ilustraciones propias del catálogo en el hero, en lugar de las fotos de stock | EPIC-FRESCO-884 | 4.23 Landing hero, clay illustrations (8 iconos de arcilla sin caja, pie visible de ilustración generada con IA) · mockup ratificado 2026-11-12 en `.context/designs/fresco/hero-clay/` (opción A), sin construir | 4.1 Landing |
| FRESCO-1282 | Perfil: editar objetivo, nivel de experiencia y cocinas favoritas después del onboarding | EPIC-FRESCO-869 Pulido de flujos de usuario | 4.13 Profile (`/profile/preferences`, bloque "Objetivo, nivel y cocinas") · built LIVE-UI-FIRST, sin mockup (§5-AE) | 4.6 Onboarding (mismas opciones) |
| FRESCO-1388 | Instalar Fresco en la pantalla de inicio: última parada del recorrido y botón en Configuración | EPIC-FRESCO-1384 Aprendizajes de la competencia: onboarding y avisos | 4.21 First-visit tour (new last stop) · built LIVE-UI-FIRST, sin mockup (§5-AF) | 4.13 Profile (Configuración modal, next to the replay row) |
| FRESCO-1392 | Avisos por correo: interruptor en el perfil, apagado por defecto, y enlace de baja | EPIC-FRESCO-1389 Avisos por eventos: push, centro de avisos y correo | 4.13 Profile (tarjeta "Notificaciones", fila "Avisos por correo" junto a "Recordatorios semanales") · built LIVE-UI-FIRST, sin mockup (§5-AG) | `/baja-avisos`, página de baja sin sesión con la forma de `/lista-de-espera` (§5-AG) · 4.22 Transactional emails (pie "Darme de baja") |
| FRESCO-1393 | Correo del lunes si no abre Fresco 24 h después del push del domingo | EPIC-FRESCO-1389 Avisos por eventos: push, centro de avisos y correo | 4.22 Transactional emails (plantilla nueva "Tu menú de la semana está sin hacer") · built LIVE-UI-FIRST, sin mockup (§5-AI) | — |
| FRESCO-1394 | Correo al quinto día sin entrar en Fresco | EPIC-FRESCO-1389 Avisos por eventos: push, centro de avisos y correo | 4.22 Transactional emails (plantilla nueva "Hace días que no pasas por Fresco") · built LIVE-UI-FIRST, sin mockup (§5-AJ) | — |
| FRESCO-1395 | Punto en la campana cuando hay recetas nuevas que encajan con la dieta | EPIC-FRESCO-1389 Avisos por eventos: push, centro de avisos y correo | 4.7 Home dashboard (`/menu`, punto de la campana) · built LIVE-UI-FIRST, sin mockup (§5-AH) | 4.14 Notifications centre (sección de recomendaciones, sin cambios) (§5-AH) |
| FRESCO-1397 | Aviso «Hacer la compra» al día siguiente de crear el menú si no hay nada tachado | EPIC-FRESCO-1389 Avisos por eventos: push, centro de avisos y correo | 4.14 Notifications centre (aviso "Hacer la compra", enlace a la lista) · built LIVE-UI-FIRST, sin mockup (§5-AK) | 4.7 Home dashboard (punto de la campana) · 4.22 Transactional emails (plantilla nueva "Hora de hacer la compra") |
| FRESCO-1398 | Aviso «Platos sin marcar» el lunes si la semana anterior tiene platos sin marcar | EPIC-FRESCO-1389 Avisos por eventos: push, centro de avisos y correo | 4.14 Notifications centre (aviso «Platos sin marcar», enlace a la semana pasada del calendario) · built LIVE-UI-FIRST, sin mockup (§5-AL) | 4.7 Home dashboard (punto de la campana) |
| FRESCO-1398 | Aviso del lunes para marcar los platos de la semana anterior | EPIC-FRESCO-1389 Avisos por eventos: push, centro de avisos y correo | 4.14 Notifications centre (aviso "Tienes N platos de la semana pasada sin marcar") · 🔒 mockup-gated | 4.7 Home dashboard (punto de la campana) · 4.8 Calendar (semana anterior) |
| FRESCO-1399 | «Wrapped» mensual: resumen del mes en una pantalla nueva | EPIC-FRESCO-1389 Avisos por eventos: push, centro de avisos y correo | 4.24 Monthly summary (pantalla nueva del resumen mensual y aviso del día 1) · built, mockup ratified 2026-12-08 | 4.14 Notifications centre (aviso del día 1) · 4.7 Home dashboard (punto de la campana) |
| FRESCO-1452 | Landing: dar profundidad (titular grande con parallax, sello, bandas de color, wordmark en el footer, entradas tras el vídeo) | EPIC-FRESCO-884 Preparación del lanzamiento público | 4.1 Landing (Depth) · mockup ratificado 2026-12-18 en `.context/designs/fresco/landing-depth/`, sin construir | `site-footer` también en `/lista-de-espera`, `/sobre-nosotros`, `/baja-avisos` y las páginas de `/legal/*` |

**Epics with no user stories (task-driven — no §8 rows):**

| Epic | Nature | Screen impact |
|---|---|---|
| EPIC-FRESCO-138 Recipe migration (Food.com / Kaggle dataset) | Data pipeline (TECHDEBT-FRESCO-139..147) | None — populates the catalogue that 4.10 / 4.11 render |
| EPIC-FRESCO-25 QA testability credentials | Doc artifact + `/qa` page (`/testability-guide`) | 4.15 QA guide |
| EPIC-FRESCO-278 August-2026 technical re-audit remediation | Techdebt tasks (CI, foundation docs, Jira hygiene, this file — FRESCO-294) | Cross-cutting; no single screen |

**Count:** 51 stories enumerated · **51 mapped to at least one screen** · **0 omitted as non-UI** · **1 `🔒 mockup-gated`** (FRESCO-842; FRESCO-841 built spec-only, §5-V: the §4 spec and the mockup are produced by the screen phase of `/design-system` before any code)
(FRESCO-7 and FRESCO-9 are engine-heavy but still surface UI, so they are mapped, not omitted).
Defects (`DEFECT-FRESCO-*`) and techdebt items (`TECHDEBT-FRESCO-*`) are not stories and are not
rowed here — they are referenced inline in the relevant §4 checklists.

---

## §9 — Maintenance

- **Owner:** `/design-system` screen-mapping phase
  (`.claude/skills/design-system/references/screen-design-mapping.md`). Re-runs **UPSERT** — never
  wipe a §4 spec, a ratified §5 divergence, or the §1 scorecard.
- **When `/sprint-development` hits a UI story with no §8 row:** STOP (Rule 14). Run the just-in-time
  screen brief for that batch, capture the decision, UPSERT a §4 spec + a §8 row, then resume.
- **New screen shipped:** add its §1 row + §4 spec in the same PR that ships it.
- **New ratified divergence:** append a §5 row (never edit an existing one) with the bitácora / story
  source. A departure with no §5 row is a defect.
- **Token change reconciled into `DESIGN.md`:** move it out of §5 and note it under §2's
  "reconciled" list — it is the contract now, not a divergence.
- **Downstream consumers:** Critical Rule #14, `/sprint-development` (input #10 design-fidelity gate),
  `.context/dev-roadmap.md` §5 (mockup-gate registry — populate its table from §8 once this file
  exists), and ~9 skill files that reference `.context/design/master-design-plan.md`.
- **Cross-references:** `DESIGN.md` (root, token authority) · `.context/business/business-feature-map.md`
  §5 (UI component inventory) · `.context/dev-roadmap.md` §5 · `.context/PBI/epics/**`.
