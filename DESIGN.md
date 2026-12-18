---
version: beta
name: Fresco
description: Menús semanales que aprenden de lo que realmente cocinas. Warm cream-and-clay editorial system pairing corporate green with corporate orange for Spain's household meal planners. v2 (FRESCO-436) — calm editorial direction, Young Serif display, one-accent discipline, hairline-first surfaces.
colors:
  primary: '#0F4E0E'
  secondary: '#DF8C26'
  tertiary: '#6F5F43' # FRESCO-299: darkened from #847456 for WCAG AA as text-tertiary body copy (~4,9:1 on surface, ~5,6:1 on background); the neutral-600 ramp step below keeps #847456
  neutral: '#A39372'
  background: '#FAF3E3'
  surface: '#F1E3C6'
  surface-raised: '#FBF6EC' # v2 (FRESCO-437): a near-white warm cream, one step LIGHTER than background — the card surface, so cards lift off the page instead of the old surface-on-background beige-on-beige (~4% contrast). Paired with a mandatory hairline border on every card (see §Elevation & Depth).
  text: '#201E1D'
  border: 'color-mix(in srgb, #201E1D 16%, transparent)'
  success: '#0F4E0E'
  warning: '#DF8C26'
  error: '#B03D2B' # FRESCO-293: darkened from #B8422E (4,29:1 on surface, below WCAG AA) to #B03D2B (~4,66:1 on surface, ~5,92:1 white-on-token)
  accent-100: '#E1E8E0'
  accent-200: '#BFCFBD'
  accent-300: '#8FAB8D'
  accent-400: '#547D51'
  accent-500: '#0F4E0E'
  accent-600: '#0A3E09'
  accent-700: '#052D05'
  accent-800: '#031F03'
  accent-900: '#011101'
  accent-2-100: '#FCF1E8'
  accent-2-200: '#F9E2CC'
  accent-2-300: '#F3CBA5'
  accent-2-400: '#EAAD70'
  accent-2-500: '#DF8C26'
  accent-2-600: '#B6721D'
  accent-2-700: '#8A5513'
  accent-2-800: '#653D0B'
  accent-2-900: '#422605'
  neutral-100: '#FBF6EC'
  neutral-200: '#F0E8D8'
  neutral-300: '#DED2B8'
  neutral-400: '#C2B393'
  neutral-500: '#A39372'
  neutral-600: '#847456'
  neutral-700: '#66593F'
  neutral-800: '#493F2C'
  neutral-900: '#2F281C'
typography:
  # v2 (FRESCO-437): display face is Young Serif (single weight 400), applied to h1/h2 ONLY.
  # h3–h6, card titles, and button labels are Figtree. See §Typography for the role rule.
  h1:
    fontFamily: Young Serif
    fontSize: 44px
    fontWeight: 400
    lineHeight: 1.04
    letterSpacing: -0.025em
  h2:
    fontFamily: Young Serif
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: -0.02em
  display-light:
    fontFamily: Young Serif
    fontSize: 28px
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: -0.015em
  h3:
    fontFamily: Figtree
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.01em
  h4:
    fontFamily: Figtree
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.005em
  h5:
    fontFamily: Figtree
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.3
  h6:
    fontFamily: Figtree
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.08em
  body-md:
    fontFamily: Figtree
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: Figtree
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: Figtree
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.2
  caption:
    fontFamily: Figtree
    fontSize: 12px # FRESCO-978: was 11px; FRESCO-967 sets 12px as the minimum text size
    fontWeight: 400
    lineHeight: 1.3
rounded:
  # v2 (FRESCO-437, option A): roundness dialled back from the v1 "very round" scale toward an
  # editorial read. Pills KEPT on buttons and tags (the system's strongest brand-shape signal).
  sm: 6px
  md: 12px
  lg: 16px
  image: 16px # v2: recipe/photo image areas
  card: 20px # v2: down from 32px
  full: 999px
spacing:
  1: 4.4px
  2: 8.8px
  3: 13.2px
  4: 17.6px
  6: 26.4px
  8: 35.2px
  12: 52.8px # v2 (FRESCO-437): page-level rhythm — gap between minor sections
  16: 70.4px # v2: gap between major content blocks
  24: 105.6px # v2: hero / page-top breathing room
motion:
  # v2 (FRESCO-437): motion values are NOT redefined here. The system already
  # has a full vocabulary in `app/globals.css` :root — `--duration-*`,
  # `--ease-*`, `--distance-*`, `--scale-*` plus per-interaction tokens —
  # installed by transitions-dev (FRESCO-247). DESIGN.md v2 sets the *intent*,
  # not new numbers. See prose §Motion. FRESCO-446 applies it.
  source: 'app/globals.css :root (transitions-dev / FRESCO-247)'
  intent: 'calm — prefer the shorter durations (--duration-quick 150ms / --duration-fast 250ms) and --ease-smooth-out; treat the --ease-bounce* curves as legacy (keep what ships, add no new overshoot)'
  reduced-motion: 'Honour prefers-reduced-motion: reduce — already wired app-wide (FRESCO-244); drop non-essential animation, keep short opacity fades'
components:
  button:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.background}'
    typography: '{typography.label}'
    rounded: '{rounded.full}'
    padding: '{spacing.2}'
  button-action:
    backgroundColor: '{colors.secondary}'
    textColor: '{colors.background}'
    typography: '{typography.label}'
    rounded: '{rounded.full}'
    padding: '{spacing.2}'
  button-secondary:
    textColor: '{colors.text}'
    typography: '{typography.label}'
    rounded: '{rounded.full}'
    padding: '{spacing.2}'
  button-ghost:
    textColor: '{colors.primary}'
    typography: '{typography.label}'
    rounded: '{rounded.full}'
    padding: '{spacing.2}'
  button-icon:
    backgroundColor: '{colors.surface}'
    rounded: '{rounded.full}'
    size: 36px
  input:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    typography: '{typography.body-md}'
    rounded: '{rounded.full}'
    height: 36px
    padding: '{spacing.3}'
  segmented-control:
    backgroundColor: '{colors.surface}'
    rounded: '{rounded.md}'
  card:
    backgroundColor: '{colors.surface-raised}' # v2: lighter than background, not darker
    borderColor: '{colors.border}' # v2: hairline on every card, always
    rounded: '{rounded.card}'
    padding: '{spacing.3}'
  card-insight:
    backgroundColor: '{colors.accent-100}'
    textColor: '{colors.accent-800}'
    rounded: '{rounded.card}'
    padding: '{spacing.3}'
  card-pro:
    backgroundColor: '{colors.surface-raised}' # v2
    rounded: '{rounded.card}'
    padding: '{spacing.3}'
  recipe-card:
    backgroundColor: '{colors.surface-raised}' # v2
    borderColor: '{colors.border}' # v2
    typography: '{typography.h5}'
    rounded: '{rounded.card}'
    padding: '{spacing.3}'
  tag:
    # v2 (FRESCO-437): default tag is hairline, no colour fill. Colour returns only for the
    # allergen-safety flag (tag-allergen) — see §Components + §Do's and Don'ts.
    typography: '{typography.body-sm}' # FRESCO-978: tags are 13px (the useful-content size of FRESCO-967), no longer caption
    textColor: '{colors.tertiary}'
    borderColor: '{colors.border}'
    rounded: '{rounded.full}'
    paddingX: '{spacing.2}'
    paddingY: '{spacing.1}'
  tag-selected:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.background}'
    rounded: '{rounded.full}'
  tag-outline:
    textColor: '{colors.primary}'
    borderColor: '{colors.primary}'
    rounded: '{rounded.full}'
  tag-allergen:
    # v2: the ONE tag that keeps a colour fill — allergen / dietary-restriction flags must
    # stand out for food-safety reasons. Warm amber tint, dark text (WCAG AA).
    backgroundColor: '{colors.accent-2-100}'
    textColor: '{colors.accent-2-800}'
    rounded: '{rounded.full}'
  alert:
    # FRESCO-1233: the Aviso (`components/ui/alert-banner.tsx`). A card-family surface in the
    # allergen amber tint — same fill/text pair as tag-allergen, hairline in accent-2-600. No side stripe.
    backgroundColor: '{colors.accent-2-100}'
    textColor: '{colors.accent-2-800}'
    borderColor: '{colors.accent-2-600}'
    typography: '{typography.body-md}'
    rounded: '{rounded.card}'
    padding: '{spacing.4}'
  alert-title:
    textColor: '{colors.accent-2-800}'
    typography: '{typography.h6}'
  nav-sidebar:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.background}'
  nav-bottom-tab:
    backgroundColor: '{colors.surface-raised}'
    textColor: '{colors.primary}'
    rounded: '{rounded.full}'
  icon:
    textColor: '{colors.primary}'
    size: 24px
    strokeWidth: 2
---

## Tesis

> **Fresco es un ritual semanal, no una app. Decides una vez y te olvidas — y cada semana acierta más porque aprende de lo que cocinas de verdad.**

This one sentence governs every visual decision in the system (FRESCO-436 redesign). Read it before choosing a size, a weight, a motion curve, or a word of UI copy.

What it means in practice:

- **Calm over busy.** Large but *light* headlines (Young Serif at weight 400, never bold), generous whitespace, few visible controls per screen. The posture of a printed weekly planner, not a dashboard.
- **The photo leads.** The interface stays close to monochrome — warm cream, structural green, one accent — so the food supplies the colour. A recipe grid should read as photography with captions, not as chrome with thumbnails.
- **Restraint is the premium signal.** Authority comes from the calm of a 400-weight headline at 44px and a hairline rule, not from heavier weights, coloured fills, or drop shadows bolted on.
- **Unhurried motion.** Nothing bounces. Transitions are short, eased, and quiet (see §Motion).
- **The learning is the payoff.** The one place the system raises its voice is the `card-insight` — "I adjusted this for you." That scarcity is the point.

The north-star references for this direction are two editorial product sites (Houseplant, Sweetgreen): cream canvas, near-monochrome UI, photography-forward, hairline-first, big calm type. Fresco keeps its own palette (green + orange) and its own thesis; it borrows the *posture*, not the look.

## Voice

Four rules, derived directly from the Tesis above (FRESCO-449). They govern every UI string — headers, empty states, error messages, notifications, tooltips.

1. **Calm, not hype.** No exclamation-point marketing, no filler emoji. State it the way a printed planner would.
   - ✅ "No hay recetas guardadas todavía."
   - ❌ "¡Ups! Parece que aún no tienes recetas guardadas 😅"

2. **Confidence, not padding.** Say the thing directly — no "puede que", no stacked courtesy clauses. The same vice that produced the recipe-name filler this story cleaned up.
   - ✅ "No pudimos generar tu menú. Intenta de nuevo."
   - ❌ "Lo sentimos mucho, parece que hubo un pequeño problema al intentar generar tu menú, por favor intenta de nuevo más tarde."

3. **Concrete, not generic.** Name the real thing — the recipe, the day, the ingredient — never an empty placeholder.
   - ✅ "Añade tu primera receta desde Biblioteca."
   - ❌ "No hay contenido para mostrar."

4. **The exclamation is earned.** Consistent with Tesis point 5 ("the learning is the payoff... that scarcity is the point"): the only place tone rises is the learning insight (`card-insight`). Everywhere else stays declarative, no exclamation marks.
   - ✅ (only in `card-insight`): "Ajusté esto para ti."
   - ❌ (anywhere else): "¡Tu lista de la compra está lista!" → correct: "Tu lista de la compra está lista."

## Overview

Fresco is a Spain-focused weekly meal-planning app for **Laura, the exhausted planner** — a 30–40-year-old who cooks five-plus days a week and hits the same recurring wall every Sunday afternoon: "what do I cook this week?" (`.context/business/business-model.md`, `.context/PRD/user-personas.md`). The product's entire pitch is that it gets easier the more you use it, because it learns from what your household actually cooks, not from a preference form you filled out once. A design system for that promise cannot look like a cold utility tool — it has to feel like the difference between a spreadsheet and a kitchen counter.

The visual theme, in the founder's own words from the brand canvas, is direct: **"Cálido, redondeado, verde + naranja"** — warm, rounded, green + orange (`design/handoff/fresco/brand-guide.dc.html`). The brand tagline frames the product identity end to end: *"Menús semanales que aprenden de lo que realmente cocinas"* (Weekly menus with AI that learns from what you actually cook). Every token in this system exists to make that tagline felt on first paint, not just claimed in copy.

Concretely: a warm cream background (`#FAF3E3`) instead of clinical white, a hand-picked corporate green (`#0F4E0E`) for trust and primary action, and a corporate orange (`#DF8C26`) reserved for the single highest-intent moment on a screen. Corners are soft but not bouncy — **v2 (FRESCO-436)** dialled the card/panel radii back toward an editorial read while keeping buttons and tags as full pills (the brand-shape signal); see §Shapes. This system was originally authored in Claude Design (`claude.ai/design`) and exported as a brand-guide canvas; **v1** of this file wrapped those tokens verbatim. **v2** is the first deliberate departure — a calm editorial direction (Young Serif display, one-accent discipline, hairline-first surfaces, an unhurried motion intent over the existing transitions-dev tokens) ratified screen-by-screen under epic FRESCO-436. Where a value now differs from the `design/handoff/fresco/brand-guide.dc.html` canvas, the change is annotated inline with its ticket.

This system was designed to counter one specific risk named in the Constitution: that Free-tier users won't perceive the Pro-tier learning moat unless it's made *visible* (`.context/business/market-context.md` — Risks). The "insight card" component (§Components) exists directly to solve that — it is the one place in the UI where the system says out loud, in the primary accent color, "I adjusted for you."

**Logo lockups** (canonical, do not redraw):

- `design/handoff/fresco/assets/Logo base.svg` — primary mark, for light/cream backgrounds.
- `design/handoff/fresco/assets/Logo negativo.svg` — negative mark, for dark/accent-green backgrounds (e.g. the sidebar nav).
- `design/handoff/fresco/assets/Logo naranja.svg` — orange variant, secondary use only (do not use as the default mark).

## Colors

The palette is two hand-picked corporate hues — "verde corporativo" and "naranja corporativo" — set against warm, cream-toned neutrals rather than a gray scale. Nothing here is a stock Tailwind or shadcn default; every hex was chosen on the brand canvas and is preserved verbatim. The frontmatter `colors` block is the **light** palette; the **dark** palette (FRESCO-448) is a role-token + ramp swap defined in `app/globals.css`, not here — see §Dark mode.

- **Primary — `#0F4E0E` ("verde corporativo"):** the trust color. Drives primary buttons, active nav states, form focus, links, and every icon in the shared icon set. It is the color of "the plan is ready" — not decorative, structural.
- **Secondary — `#DF8C26` ("naranja corporativo"):** the single-highest-intent color. Reserved for one CTA at a time (see the `button-action` variant and the "Cocinar ya" / "Cook now" example below) and for warning-adjacent tags (allergen flags like "Frutos secos"). It is loud on purpose — its rarity is what makes it work.
- **Background — `#FAF3E3` (crema):** the page canvas. A warm cream instead of white or off-white gray — the deliberate antidote to the "cold utility app" feel the brand explicitly avoids. This is the color a Sunday-afternoon planning session should feel like: a kitchen counter, not a dashboard.
- **Surface — `#F1E3C6` (crema superficie):** one step *darker* than background. v1 used this for cards; v2 keeps it only for **inputs, segmented controls, and inset panels** (recessed elements that should read as "pressed into" the page).
- **Surface-raised — `#FBF6EC` (crema clara):** v2 (FRESCO-437). One step *lighter* than background — a near-white warm cream. This is the **card surface**. Cards now lift *up* off the cream page instead of sitting one shade down into it, which is what made the v1 UI read as "beige on beige" (background→surface was only ~4% contrast). Always paired with a hairline border (see §Elevation & Depth).
- **Text — `#201E1D`:** near-black, warm-toned rather than pure `#000`, kept soft in the same family as the rest of the palette.
- **Border/Divider:** `color-mix(in srgb, #201E1D 16%, transparent)` — text color at 16% opacity rather than a separate hardcoded gray. Guarantees dividers always sit in visual harmony with body text regardless of future text-color tuning.
- **Success — `#0F4E0E`:** reuses primary. The brand canvas defines no separate success color, and inventing one would fragment a two-hue system; "success" and "trust" are the same signal in this product (a generated menu succeeding *is* the primary action).
- **Warning — `#DF8C26`:** reuses secondary/accent-2. Dietary-flag tags (e.g. "Sin gluten") use accent-2 tinted backgrounds — warmth as attention, not alarm.
- **Error — `#B03D2B`:** the one token in this file with no direct source in the brand canvas (the canvas defines no destructive/error color). Chosen as a warm clay-red in the same desaturated family as the rest of the palette rather than a stock saturated red, so a validation error never looks like it belongs to a different app. Flagged here per the spec's conflict-resolution discipline (§8 `llm-authored.md`) — this is the one extension beyond the bundle, not a silent override. FRESCO-293: darkened from the original `#B8422E`, which measured 4,29:1 as error text on the `#F1E3C6` cream surface — below the WCAG AA 4,5:1 threshold for normal text. `#B03D2B` measures ≈4,66:1 on cream and ≈5,92:1 for white text on the token itself (destructive buttons), clearing WCAG AA 4,5:1 for both uses while staying in the same warm-clay family. Darkened as the single global token — there is one error red for the whole system, no local overrides.
- **Neutral scale (100–900):** warm/cream-toned, *not* pure gray (`#FBF6EC` → `#2F281C`). Backs the tag-neutral component and any chrome that needs to recede without going cold.
- **Accent / Accent-2 100–900 ramps:** in the source canvas these are authored as CSS `color-mix(in oklch, white/black N%, <base> N%)` expressions around the 500 base (100–400 mixed toward white, 600–900 toward black). The DESIGN.md spec's `Color` type is hex-sRGB only (§3 of the spec card), so the frontmatter above stores each step as the exact flattened hex the browser would compute from that same `color-mix()` formula (OKLCH-space interpolation, matching CSS Color 4 semantics) — same color, valid token type, zero drift from the canvas. `design/handoff/fresco/brand-guide.dc.html` remains the reference if the live `color-mix()` expressions are ever needed for a CSS export target. Ramp usage: tinted surfaces (100), the insight-card treatment (100 background / 800 text), and the allergen tag.

### Color discipline (v2 — one accent, one job)

The palette does not change. What changes is how tightly it is applied. Per the thesis, the UI stays close to monochrome so the **food photography supplies the colour**.

- **Green is structural.** Text, nav, active states, focus, icons, primary buttons. It is not decoration.
- **Orange is a spotlight, one per screen.** The single highest-intent CTA (`button-action` — "Generar mi menú"), the allergen tag, the calendar "today" pill. Nothing else. Its rarity is the whole effect.
- **No decorative accent.** v2 retires every ornamental use of orange the v1 UI accumulated: doodles, section flourishes, underlines, tinted-for-variety icons. If an orange element is not the primary CTA or a safety flag, it goes.
- **Tags lose their fills.** v1 had `tag-accent` / `tag-accent-2` / `tag-neutral` — three coloured tint variants competing on every card. v2 collapses them to one hairline `tag` (no fill). The lone exception is `tag-allergen` (amber tint), which keeps colour for food-safety visibility.
- **Photography is the colour budget.** Terracotta, olive, ceramic, char — those come from the dish, on a near-neutral UI. The unified crop + grade that keeps ~600 stock photos reading as one brand is specified in §Photography.

## Typography

Two families, strictly paired — one display, one body. **v2 (FRESCO-437)** replaced the v1 display face (Caprasimo, a rounded novelty slab that was applied to every heading level, every card title, and every button label — which flattened hierarchy and cheapened the system) with a calm editorial serif used only where it earns its place.

- **Display — Young Serif** (single weight 400; FRESCO-1142 replaced Fraunces): a warm, rounded display serif that keeps the editorial feel without the cream-and-serif default look the Anti Web Slop score flags. Used at weight **400** for `h1`/`h2`; it has no lighter weight, so `display-light` also renders at 400. Never bold — per the thesis, authority comes from calm, not weight. Tracking is negative and tightens with size (`-0.025em` at `h1`, `-0.02em` at `h2`). Fallback stack: `"Young Serif", Georgia, "Times New Roman", serif`.
- **Body — Figtree** (weights 400/600): the workhorse. Everything that is read quickly and often — recipe steps, shopping-list items, form labels, meta lines — **plus** `h3`–`h6`, card titles, and every button label. Fallback stack: `Figtree, -apple-system, BlinkMacSystemFont, sans-serif`.

**The role rule (v2):** Young Serif appears on `h1` and `h2` ONLY. `h3`–`h6` are Figtree 600. Card titles are Figtree and clamped so a title never competes with the photo: the catalogue recipe card caps at 6 lines (`line-clamp-6`, FRESCO-981, measured on the 1,173 catalogue titles so every title shows in full on a 320px phone), and the personal recipe card caps at 2. Button labels are Figtree 600. If a heading is not a page-level or section-level headline, it is Figtree. **One sanctioned exception (FRESCO-445):** the landing footer closes on an oversized Young Serif wordmark ("Fresco", ≥60px, weight 400) used as a *graphic element*, not a heading — the editorial signature. The landing hero uses real recipe photography for its product imagery, never illustrative emoji.

- **Scale:** `h1` 44px / `h2` 32px (Young Serif) → `h3` 22px … `h6` 12px (Figtree; `h6` is uppercase, `0.08em` tracking — a kicker/label, e.g. "Fresco aprendió", not a headline).
- **Body:** 15px base, line-height `1.55` — generous enough for recipe instructions read at arm's length in a kitchen. Never below 15px for anything read while cooking.

## Layout

Base spacing unit is **4.4px**, not a round 4px or 8px — preserved exactly as authored on the canvas rather than rounded to a "cleaner" number, because the scale was tuned as a system (`space-1` through `space-8` all derive from the same 4.4px unit: 4.4 / 8.8 / 13.2 / 17.6 / 26.4 / 35.2). Treat this as a fixed multiplier, not six independent values — if a new step is needed (e.g. `space-5`), derive it as `4.4px × n`, don't interpolate visually.

Spacing usage convention observed in the canvas: `space-2` for tight internal gaps (card content stacking), `space-3` for card padding and button horizontal padding, `space-4` for section dividers (`.hr` margin).

**Page-level rhythm (v2 — FRESCO-437).** v1 topped out at `space-8` (≈35px), which left every page feeling evenly-packed with no breathing room between major blocks — part of why the UI read as "flat" and cramped. v2 adds three larger steps on the same 4.4px multiplier, reserved for page structure, not component internals:

- `space-12` (≈53px) — gap between minor sections within a page.
- `space-16` (≈70px) — gap between major content blocks (e.g. the stat row and the meal grid on `/menu`).
- `space-24` (≈106px) — page-top / hero breathing room, and the gap before a page-closing block.

**Value-indicator stat tiles (v2 — FRESCO-444).** A stat tile (the `/menu` "recetas disponibles" / savings strip) is a **top `{colors.border}` hairline + `{spacing.3}` padding**, not the `Card` surface — no fill, no shadow, no rounding, no full border. The number (`text.h2`) is the dominant element; the icon is demoted to `{colors.tertiary}` (one-accent discipline). The strip reads as one unit divided by hairlines, not a row of boxes.

No container max-width or grid-column convention is defined in the source bundle — inherit standard responsive breakpoints from the frontend framework rather than inventing one here.

## Elevation & Depth

**Hairline first (v2 — FRESCO-437).** Separation between a card and the page comes primarily from a **1px hairline border** (`{colors.border}` — text at 16% opacity) plus the lighter `surface-raised` fill, *then* a soft shadow. This is the editorial read from the north-star references: flat surfaces with hairline rules, one quiet shadow, never a heavy drop-shadow. Every card carries the hairline unconditionally — it is not optional, and it is what guarantees a card is always visibly distinct from the cream page even where the shadow is imperceptible.

Three shadow levels, all computed against the same warm dark base (`#2F281C`, the darkest neutral) rather than pure black — shadows stay in the same warm family as everything else.

- **sm** — `0 1px 2px` at 14% opacity of `#2F281C`. Default resting elevation for standard cards, on top of the hairline.
- **md** — `0 3px 10px` at 16% opacity of `#2F281C`. Cards that claim attention without being modal-level — the insight card and the Pro-plan card.
- **lg** — `0 12px 32px` at 22% opacity of `#2F281C`. True overlays only (modals, sheets).

Z-index layer convention (not sourced from the canvas, standard default): base `0`, dropdown `100`, modal `1000`, toast `10000`.

## Shapes

**v2 (FRESCO-437, option A) — roundness dialled back.** v1 was very round (card ≈32px, `lg` 28px), which read as "bouncy" against the calm editorial direction. v2 tightens the card/panel radii toward an editorial read **while keeping pills on buttons and tags** — the pill is the system's strongest brand-shape signal and "redondeado" is in the founder's brief, so it stays. This is a deliberate brand-vs-trend call, ratified with the founder (option A over the more aggressive "kill the pills" option B).

- **sm — 6px:** small chip-like elements, checkboxes, swatch previews.
- **md — 12px:** segmented controls, form-field groupings, inset panels.
- **lg — 16px:** general containers, dropdown menus.
- **image — 16px:** recipe / photo image areas (inside recipe cards, recipe detail hero).
- **card — 20px:** full card components (base card, insight card, Pro card, recipe card). Down from ≈32px. Still soft, no longer "a soft object on a counter" — an editorial card.
- **full — 999px:** true pills. **Every button and every tag stays fully pill-shaped, no exceptions** — the one roundness signal v2 preserves intact (see Do's and Don'ts).

## Photography

**v2 (FRESCO-447) — one crop, one grade.** The recipe catalogue is ~600 photos sourced from ~600 places (Unsplash, Pexels, Pixabay — FRESCO-31). Making them read as one brand is the main compensator for not buying original photography. Two rules, both applied as shared code, never per screen:

- **One crop ratio.** Every recipe photo area is `aspect-[4/3]` with `object-fit: cover` — `/menu`, `/calendar`, `/recipes`, `/favorites` (all via `components/recipe/recipe-card-media.tsx`) and the `/recipes/[id]` detail hero. No surface uses a different ratio. `cover` never stretches; a focal point would be honoured if the pipeline produced one (it does not today — centred crop).
- **One unifying grade.** The `.recipe-photo` utility in `app/globals.css` is the single filter: a light warm grade (`saturate(0.92) contrast(1.04) sepia(0.08) brightness(1.01)`) so photos shot under different light land on a shared tone. It is applied to the real `<img>` only — never to the `RecipePlaceholder` (a designed per-category gradient) and never re-declared in a component's own CSS.
- **Recipes without a stock photo: matte clay 3D icons.** FRESCO-1146 (owner decision, 2026-11-09): a recipe with no usable stock photo gets a generated icon, not a generated photograph. The style is plasticine-like, rounded and chunky, smooth satin finish, natural food colours, one object centred and filling most of the frame, soft diffused light and a gentle shadow, on a soft cream ground with a faint warm green glow. The prompt suffix is `CLAY_SUFFIX` in `scripts/photo-prompt-en.ts`. A small set of AI-generated realistic images still exists and is replaced by clay icons as the pipeline runs; the owner reviews every batch.
- **Placeholder fallback.** `components/recipe/recipe-placeholder.tsx` — the category gradient + typographic initial — only shows when a recipe has no image at all or the image fails to load (FRESCO-1419). Same on cards and on the detail view (FRESCO-441 + FRESCO-447); never a bare line-icon on beige.
- **Out of scope here.** The landing hero composition (`components/landing/hero.tsx`) is a hand-curated set ratified under FRESCO-445 and is not run through `.recipe-photo`.

## Motion

**v2 (FRESCO-437) — intent, not new tokens.** The system already has a complete motion vocabulary: `app/globals.css` `:root` defines `--duration-*` (`stagger` 40ms … `very-slow` 500ms), `--ease-*` (`smooth-out`, `in-out`, `out`, `linear`, `bounce`, `bounce-strong`), `--distance-*`, `--scale-*`, `--blur-*`, plus dozens of per-interaction tokens — all installed by transitions-dev (FRESCO-247) and consumed across the app. `prefers-reduced-motion` is already wired app-wide (FRESCO-244). v2 does **not** redefine any of this; it sets how the thesis ("unhurried") picks from it.

- **Prefer the calm end of the scale.** Default to `--duration-quick` (150ms) and `--duration-fast` (250ms); reserve `--duration-slow`/`--duration-very-slow` for genuine page- or panel-level moments. `--ease-smooth-out` is the house curve.
- **The `--ease-bounce` / `--ease-bounce-strong` curves are legacy.** They ship on the like-button burst, the notification-badge pop and the avatar-group hover — keep those. Add **no new** overshoot or spring: a new transition uses `--ease-smooth-out`, `--ease-in-out`, or `--ease-out`.
- **Reduced motion.** Already honoured everywhere via FRESCO-244 — drop non-essential animation (reveals, slides, parallax), keep short opacity fades. New motion must respect the same guard.
- **What gets motion (v2 additions, FRESCO-446 — shipped).** Landing: gentle section reveals on scroll — `components/ui/reveal.tsx` (`IntersectionObserver`, wraps every `<main>` section except the above-the-fold hero), driven by the `[data-reveal]` rule in `app/globals.css` (`--duration-slow` / `--distance-medium` / `--ease-smooth-out`). FRESCO-1450: `Reveal stagger` lets a list enter in order (the weekly pain points, the three steps, the two plans) with `--duration-stagger` x 3 between items; the menu capture and the closing section settle once; the FAQ answer rises in when it opens. Stagger only where the order means something, and never a uniform fade on every section (FRESCO-1134). App: the existing hover/press, dropdown/sheet, tab and page transitions stay unchanged; the `card-insight` (`learning_explanation_card`, `/menu`) gets a one-shot `[data-insight-enter]` fade-rise on render. Both gated by `@media (prefers-reduced-motion: no-preference)` so the content is plain-visible under reduced motion with no JS dependency. No new tokens, no spring. Not: decorative loops, attention pulses, or anything on the path of reading a recipe.

## Dark mode

**v2 (FRESCO-448) — an EXTENSION of the committed light look, not a second design.** v1/v2 were authored as a single light "warm cream editorial" world. Dark mode keeps every part of the thesis — *contención*, hairline-first surfaces, one accent = CTA, calm typography, the green+orange brand — and only re-grounds the paper: from warm cream onto a deep green-black anchored on the `accent` (green) ramp's dark end. It is not a redesign and it does not get its own component rules; a component that follows the token discipline below is already correct in both themes.

**Mechanism.** `<html data-theme="light|dark">` is stamped **server-side** in `app/layout.tsx` from a `theme` cookie (`light` | `dark` | `system`) — `dynamic = 'force-dynamic'` already gives every render a request context, so the right palette paints on the first byte with no flash and no inline script. `system` (and first visit, no cookie) emits **no** attribute and falls through to `@media (prefers-color-scheme: dark)`. The preference control is `components/theme/theme-toggle.tsx` (a three-segment radio: claro / automático / oscuro), placed in the desktop sidebar footer and — because the sidebar does not exist on mobile — as an "Apariencia" row on `/profile`. It writes the cookie and mirrors `data-theme` onto `<html>` for an instant swap; `lib/theme/theme.ts` owns that contract.

**Token strategy — swap roles + ramps, never per-component `dark:`.** Every themed token in `app/globals.css` is defined **once** as `light-dark(<light>, <dark>)` on `:root`. Two rules flip `:root`'s `color-scheme` — which is what `light-dark()` reads: `dark` under `:root[data-theme='dark']` (the toggle) or `@media (prefers-color-scheme: dark)` when not forced back to light. No duplicated dark block to keep in sync. (The `[data-brand-ground]` sidebar subtree re-declares the handful of role tokens with static light values — `light-dark()` resolves against `:root`'s color-scheme, not a subtree's, so a nested `color-scheme` alone would not pin it.) Two moves:

- **Role tokens** are re-pointed: `background #011101` (accent-900), `surface #04180a` (recessed), `surface-raised #0c2712` (cards), `text #f2e8d2` (warm cream), `border` = cream at **45%** (FRESCO-481: was 15% — a `surface-raised` card measured only 1,22:1 against the near-black page, so the border has to carry that ~3:1 separation; it first went to 30% and `app/globals.css` now ships 45%; light side stays at 16%), `primary #63b85e` (FRESCO-481: `#1c6b1a` measured 2,93:1 as `text-primary` on the ground and as the button fill vs the page — below AA; raised to the inverted `accent-700` step, 7,9:1 on background / 6,5:1 on `surface-raised`, and it lifts every `text-primary` chip on `bg-accent-100/200` too), `on-brand #04180a` (FRESCO-481: near-black, since the primary fill is now a LIGHT green — cream on it was ~2:1; light theme keeps cream), `error #e06a56` / `success #4fae4b` (lifted for legibility). `secondary` (`#DF8C26`) and its text pairing (`{colors.text}`) are **unchanged** — orange already pops on dark; the one exception is a saturated-fill *badge* on amber (e.g. pricing "Popular"), which pairs with `on-warning` near-black, not `text`.
- **The three ramps (`accent`, `accent-2`, `neutral`) are inverted end-for-end.** Step `-100` still means "the subtlest tint" and `-900` "the strongest" — they just now resolve to dark values. This is what lets every existing `bg-x-100 / text-x-800` pair keep working untouched: both sides of the pair flip together. `neutral-600` (the FRESCO-443 input-border / switch-OFF-track step) still clears 3:1 on its adjacent surface in dark.
- **Shadows** deepen toward true black (`--shadow-*` tokens, consumed by the `@theme` block in `app/globals.css`) — a warm-neutral shadow is invisible on a near-black ground; the hairline still does the primary separation work.
- **`color-scheme`** is pinned (`light` on `:root`, `dark` in the dark blocks) so native affordances — autofill, scrollbars, number spinners, unstyled `<textarea>` — match the theme.

**Rule.** New UI uses the semantic tokens (`bg-background`, `bg-surface-raised`, `text-text`, `border-border`, `text-tertiary`, `shadow-sm`) or a ramp step — never a hardcoded hex, never a raw `dark:` colour. If a placement genuinely needs a theme-specific value (rare — e.g. the sidebar's cream-on-green overrides), it must satisfy **both** `@media (prefers-color-scheme: dark)` and `[data-theme="dark"]` (the `darkMode` variant in `tailwind.config.ts` is wired for exactly this).

## Components

**Buttons** — Figtree 600 label (v2: was the display face), always pill-shaped (`rounded.full`):
- `button` (primary): filled `{colors.primary}`, `{colors.background}`-colored text. Default action.
- `button-action`: filled `{colors.secondary}` (orange), `{colors.text}` (near-black) label — dark text on the light-ish amber is the accessible pairing (~6,3:1; FRESCO-283 replaced the original cream-on-amber, which measured ~2,4:1). Hover lightens to `accent-2-400` rather than darkening, so the dark label keeps its contrast on hover. Reserved for the single highest-intent CTA on a screen — observed usage: "Generar mi menú" (Generate my menu), a lightning-bolt-flagged action distinct from every other button on the same screen.
- `button-secondary`: outlined, 1px `{colors.neutral-600}` border (FRESCO-448: the `{colors.border}` hairline is ~1.2:1 on the cream page and the border is the whole affordance of a transparent fill, so it uses the same step as the input border), transparent fill. `components/ui/button.tsx` is the source.
- `button-ghost`: text-only, `{colors.primary}` text, no border or fill.
- `button-icon`: 36×36 circular, used for compact actions (e.g. the favorite/heart toggle on a recipe card).

**Tags/pills** — small pill badges, `rounded.full`, 11px text. **v2 (FRESCO-437): hairline by default, colour only for safety.**
- `tag` (default): hairline `{colors.border}`, `{colors.tertiary}` text, no fill. Every dietary/attribute flag ("Sin gluten", "Vegano", "Healthy") uses this.
- `tag-selected`: filled `{colors.primary}`, background-colored text — the "this one is chosen" state (e.g. a selected filter chip).
- `tag-outline`: `{colors.primary}` border and text — the unselected counterpart of `tag-selected`.
- `tag-allergen`: the ONE tag that keeps a colour fill — `{colors.accent-2-100}` amber tint, `{colors.accent-2-800}` text. Allergen and hard-restriction flags ("Frutos secos", "Contiene lactosa") must stand out for food-safety reasons; this is a meaning-carrying exception, not a decorative option. v1's `tag-accent` / `tag-accent-2` / `tag-neutral` tint variants are retired — do not reintroduce coloured tags for visual variety.

**Form fields (v2 — FRESCO-443 owns the full pass; contract here):**
- `input`: pill-shaped (`rounded.full`), `{colors.surface}` background, a **1px `{colors.neutral-600}` border at rest** (FRESCO-443: was the `{colors.border}` text-at-16% hairline, which measures ~1.2:1 on the cream page — below WCAG 2.2 SC 1.4.11's 3:1 for a UI-component boundary; `neutral-600` keeps the 1px width and clears 3:1 on page, card, and the field's own `surface` fill — see master-design-plan §5-N), and a visible **focus ring** in `{colors.primary}` + `ring-offset-2` on focus (v1 had no designed focus state). Placeholder text at `{colors.tertiary}`, not lighter — it must read as an active field, never disabled. Text fields never sit directly on page background. `dropdown` (the custom listbox trigger) uses the same border + focus-ring contract.
- `segmented-control`: a radio-style pill group (`rounded.md`, not full). Checked option → filled `{colors.primary}` background; unchecked stay transparent in the shared outlined container.
- Ghost/secondary buttons on a form (e.g. "Guardar") never render as `surface`-on-`surface` — that reads as disabled. Use `button` (primary green) for the real action and `button-ghost` for the escape hatch.

**Switch (v2 — FRESCO-443):** the toggle primitive (`components/ui/switch.tsx`), for a binary on/off setting — not a form value to submit (e.g. "Recordatorios semanales" on `/profile`). No dedicated token in the source canvas; it composes existing ones.
- ON track: filled `{colors.primary}` (~9:1 on the `surface-raised` card).
- OFF track: `{colors.neutral-600}` fill **plus** a `{colors.border}` hairline. WCAG 2.2 SC 1.4.11 requires **each** track state to clear 3:1 against the adjacent surface *independently* — the ON↔OFF luminance delta does not substitute for it. `neutral-600` measures ~4.3:1 on the `surface-raised` card; `neutral-300` (an earlier draft) was only ~1.4:1 and failed. Never a translucent `{colors.tertiary}` wash (the opacity modifier collapses to transparent on the hex-valued token, leaving no track at all).
- Knob: `{colors.surface-raised}` (the card-surface token) with `shadow.sm`, sliding between the two ends.
- Focus ring: `ring-2` `{colors.primary}` + `ring-offset-2`, identical to `button`. Space/Enter activate it (native `<button>`).
- `neutral-600` is a warm mid-khaki, not green — the OFF state still reads unmistakably as "off", distinct from the primary-green ON fill and the knob position.

**Cards** — all use `rounded.card` (20px, v2), `surface-raised` fill, and an unconditional `{colors.border}` hairline:
- `card` (base): `surface-raised` background, hairline border, `shadow.sm`. Generic content container. The hairline is what keeps it distinct from the cream page.
- `card-insight`: `{colors.accent-100}` tinted background, `{colors.accent-800}` text, `shadow.md`. The behavioural-learning-moat callout — "Fresco aprendió — menos pimentón picante". Its accent tint is what makes the learning feel like a celebrated event, and it is the one place in v2 the near-monochrome UI deliberately raises its voice. Unchanged from v1 — this token is reserved and meaning-carrying.
- `card-pro`: `surface-raised` background with a 2px `{colors.primary}` border, `shadow.md`.
- `recipe-card`: **v2 direction (FRESCO-441 owns the redesign; contract here):** the photo leads — a full-width image area at the top (`rounded.image`, `aspect-[4/3]` + `object-fit: cover` + the `.recipe-photo` grade — see §Photography), title below in Figtree clamped at 6 lines (`line-clamp-6`, FRESCO-981; the personal recipe card keeps 2), meta and a single tag as secondary info, favourite `button-icon` top-right over the photo. The no-photo state is a designed placeholder (subtle monochrome gradient keyed to meal category, or a typographic initial) — never a lone line-icon on beige. Same component and element order on `/menu`, `/calendar`, `/recipes`.

**Alert / Aviso (FRESCO-1233)** — `components/ui/alert-banner.tsx`, documented at `/design-system/components/alert-banner`. The surface that tells the user something about their menu did not go the way they asked: an allergen or disliked-ingredient filter that left a slot empty, a variety rule that had to bend, a budget that was exceeded, a history that could not be read. The most serious of those is food safety, so the Aviso is built to be read, never to be skipped, and never to shout. It is "calidez como atención, no como alarma" (§Colors, Warning) made into a component.

- **Purpose and scope.** One Aviso per page region, holding every warning that applies, in the order the server returned them. It is not for form validation (that is `error`), not for a payment failure (`card variant="danger"`), not for a "Fresco learned" moment (`card-insight`), and not for success or marketing messages.
- **Shape.** A card-family container: `{rounded.card}` (20px), a **1px `{colors.accent-2-600}` hairline** on all four sides, **no shadow** (the tint and the hairline separate it; the `card` elevation is not borrowed). **There is no side stripe** (`border-l-4` and any single-edge accent are banned): a coloured edge on one side is the stock "alert box" look this component replaced.
- **Fill and text, light and dark.** Fill `{colors.accent-2-100}`, every piece of text and the icon in `{colors.accent-2-800}` — the exact tag-allergen pair, which follows the amber contrast rule of FRESCO-283 (dark text on a tint, never amber as text on the page canvas). The tokens are the ramp roles in `app/globals.css`, so the dark theme is automatic and inverted end for end (`accent-2-100` `#3A2408` fill, `accent-2-800` `#F9E2CC` text, `accent-2-600` `#EAAD70` hairline): no per-component `dark:` colour and no hex in the component.
- **Contrast** (computed from the `globals.css` token values; pinned by `components/ui/alert-banner.test.tsx`):

  | Pair | Light | Dark | Requirement |
  |---|---|---|---|
  | text and icon (`accent-2-800`) on fill (`accent-2-100`) | 8,49:1 | 11,69:1 | 4,5:1 text, 3:1 icon (AA) |
  | hairline (`accent-2-600`) on fill | 3,49:1 | 7,46:1 | 3:1 component boundary (SC 1.4.11) |
  | hairline on the page (`background`) | 3,51:1 | 9,90:1 | 3:1 component boundary |

  The fill against the light page is ~1,01:1, which is why the hairline is `accent-2-600` and not the 16% text hairline of a `card`: the boundary has to clear 3:1 on its own, exactly as in `tag-allergen`.
- **Spacing.** `{spacing.4}` (17,6px) padding on all sides; `{spacing.3}` between the title row and the list; each warning inside a list gets `{spacing.2}` above and below its divider. Full width of its column, never a fixed width.
- **Icon.** A single `CircleAlert` (lucide, from the project's 2px line set, `strokeWidth` 2, 20px), `{colors.accent-2-800}`, `aria-hidden`. It is a recognisable warning cue that is round like the pills and the rest of the set (no sharp triangle), and it is never the only cue: the title and the text carry the message, so nothing depends on colour or on the glyph. No icon chip, no tinted disc, no second icon per warning. It sits on the title row, not beside the list.
- **Title.** A prop (`title`), never fixed in the component. Default **"A tener en cuenta"**; a caller passes a title that names what the warnings are about ("Sobre tu menú de esta semana"). Set as the system kicker: the `h6` style (Figtree 600, 12px, uppercase, `0.08em` tracking), in `accent-2-800`. **Not Young Serif** (display is `h1`/`h2` only), not a heading element (it labels a live region, it does not open a section), no exclamation, no emoji (§Voice).
- **A list of warnings.** The warnings are `{typography.body-md}` (15px / 1.55, the system's minimum for anything read while cooking), `{colors.accent-2-800}`. One warning reads as a plain paragraph. Several read as a real list (`ul`/`li`, no browser bullets) separated by a **1px divider at `{colors.accent-2-600}` 30%** between items (not above the first or below the last), so each warning is a distinct statement that can be scanned. Warnings are never truncated, clamped or collapsed: the user must be able to read all of them without an interaction.
- **Behaviour (binding).** `role="alert"` and `aria-live="assertive"`, so a screen reader announces it as soon as it appears. **Never dismissible**: no close button, no "got it", no timeout, no toast variant, no auto-hide. Always visible while the warnings exist, because the most serious case is a food-safety filter that could not be honoured. Renders nothing at all (not an empty box) when there are no warnings. A caller must not hide it by a state of its own either; only the data decides. No entrance animation beyond the system's own page transitions (§Motion).
- **States.** There is one: shown. No hover, no focus ring (it contains nothing interactive), no disabled.

**Budget warning** (`components/menu/budget-warning.tsx`, FRESCO-1340). The weekly-budget message is **not** part of the Aviso: it is about money, so the person may close it. The Aviso keeps its "never dismissible" rule for everything else, food safety first.

- **Note.** Same amber pair and hairline as the Aviso (`accent-2-100` fill, `accent-2-800` text, `accent-2-600` border), `role="status"`, an `Info` icon, the message and a 44px close button.
- **Closed.** An amber (`accent-2-700`) `Info` button next to the figure it is about: the spend tile on `/menu`, the title on `/calendar`. The message opens on hover and keyboard focus, and on a tap on touch screens; `Escape` or a press outside closes it.
- **Memory.** Closed per ISO week, in a cookie on the device. A new week over budget shows the note again; with no excess there is neither note nor icon.

**Icons** — a minimal 2px-stroke line set, always `{colors.primary}`: home, calendar, recipes (open book), shopping list, profile, save/heart, add (calendar+plus), notifications (bell), "cook now" (lightning bolt), and a 6-dot drag handle. Single stroke weight and single color across the entire set — no per-icon color exceptions, matching the canvas original. FRESCO-85/86/87 unified icon-button glyph *size* (24px / 22px variants), not stroke width — this file previously misattributed a 3px stroke bump to those tickets; the shipped nav/UI icon set (`components/layout/sidebar.tsx`, `bottom-tab-bar.tsx`, etc.) stays at 2px, carried explicitly by the `components.icon.strokeWidth` token (FRESCO-298 removed a stray global `svg.lucide { stroke-width: 3 }` CSS rule that had been overriding it app-wide). A separate, narrower 3px stroke is used only for small (≤16px) checkmarks (`components/ui/checkbox.tsx`, success ticks) where a thicker relative stroke is needed for legibility at that size — that is a distinct, size-driven exception, not a system-wide icon weight.

**Navigation** — one destination set (Home/Menu, Calendar, Recipes, Profile) surfaced two ways:
- `nav-sidebar` (desktop): `{colors.primary}` background, active item highlighted with a pill (`rounded.full`) in white/cream — FRESCO-70 moved this off the dark `accent-900` end of the ramp onto the primary brand green itself, the one surface in the system where `primary` becomes a background rather than just a text/icon/border color. Use the `Logo negativo` lockup here, never the base logo — still clears WCAG AA (~9.9:1) against `#0F4E0E`.
- `nav-bottom-tab` (mobile): a floating pill (`{colors.surface-raised}`, hairline, `shadow.sm`, `rounded.full`) detached from the screen edges, `{colors.primary}` icons. The current destination expands into a `{colors.primary}`-at-15% pill (a tint: the `accent-100` step collapses into the bar colour in dark theme) with its label; the other destinations are icon-only. The pill moves with the `--tabs-*` motion tokens and drops the animation under `prefers-reduced-motion` (FRESCO-870).

## Do's and Don'ts

**Amber (`{colors.secondary}` / `accent-2`) contrast rule (FRESCO-283):** the source canvas authored amber CTAs as cream-on-amber (`color:#fff` on `background:var(--color-accent-2)`), which measures ~2,4:1 — below WCAG AA. That "documented bypass" was retired. The rule now:

- **Amber as a fill** (buttons, badges, the "Popular" pill, the calendar "today" pill, step-number circles): pair with `{colors.text}` (near-black), never cream/white. `{colors.text}` on `{colors.secondary}` ≈ 6,3:1. The `{colors.secondary}` hex is unchanged — only the text on top flips.
- **Amber as text or an icon on the cream/surface canvas** (the `<h1>` accent "súper.", the "MENÚ SEMANAL CON IA" eyebrow, the impact-stats "." accent): use `accent-2-700` (`#8A5513`), not `{colors.secondary}` — `accent-2-500` as a foreground on cream is only ~2,4:1; `accent-2-700` is ~5,6:1.
- Decorative-only amber (aria-hidden icons, the hero device-mockup illustration, tinted `accent-2-100` backgrounds behind dark text) is exempt.

The vibrant `#DF8C26` stays the brand color everywhere it is a surface; it just never carries light text and is never itself small body text on the page canvas.

**Do (v2 — FRESCO-437):**
- Do use **Young Serif on `h1`/`h2` only.** Every other heading, every card title, every button label is Figtree. A card title in the display face pisa the photo and flattens hierarchy — that was the v1 mistake.
- Do give **every card a hairline border** (`{colors.border}`), unconditionally, on top of `surface-raised`. The hairline is the guarantee a card never disappears into the cream page.
- Do keep headlines at **weight 400**. Never bold a Young Serif headline — authority comes from calm and scale, not weight.
- Do pull motion values from the existing `--duration-*` / `--ease-*` tokens in `globals.css` (transitions-dev / FRESCO-247), preferring the calm end. No hardcoded `300ms ease-in-out`; add no new spring/overshoot curve.
- Do use the page-rhythm steps (`space-12/16/24`) between major blocks — the v1 scale stopped at `space-8` and everything felt packed.

**Do:**
- Do reserve `button-action` (orange) for exactly one CTA per screen — the "Generar mi menú" pattern. Its whole effect depends on scarcity; treat it as a spotlight, not a secondary brand color.
- Do use the `card-insight` (accent-100/800) treatment only for genuine "Fresco learned something" moments — this is the visible proof of the Pro-tier moat named in the Constitution, and diluting it into general-purpose highlight styling erodes the one signal that's supposed to justify the €4.99/month upgrade.
- Do keep every button and tag fully pill-shaped (`rounded.full`). This is the most consistent shape signal in the system — a single square-cornered button or tag will visibly break the "cálido, redondeado" identity.
- Do use the card-radius multiplier (`lg × 1.15`) for all card-family components, not the raw `rounded.lg` token — cards are meant to read rounder than buttons and inputs, not the same.
- Do pull dividers from `{colors.border}` (text at 16% opacity) rather than a separate hardcoded gray, so dividers automatically stay in harmony if text color is ever retuned.
- Do use `Logo negativo` on any accent-green or otherwise dark surface (e.g. the sidebar), and reserve `Logo naranja` for secondary/celebratory contexts, not as the default mark.

**Don't (v2 — FRESCO-437):**
- Don't use orange for decoration — no doodles, section flourishes, underlines, or tinted-for-variety icons. Orange is the primary CTA, the allergen tag, and the calendar "today" pill. Nothing else.
- Don't reintroduce coloured tag fills (`tag-accent` / `tag-neutral` are gone). Tags are hairline; `tag-allergen` is the only coloured one.
- Don't put a card on the darker `surface` — that is for recessed elements (inputs, segmented controls). Cards go on the lighter `surface-raised`.
- Don't render a form's real action button as `surface`-on-`surface` (the v1 "Guardar" bug) — it reads as disabled.
- Don't animate longer than `duration-slow` (400ms), and don't use bounce/spring easing anywhere.
- Don't square-corner a button or a tag — pills are the one roundness signal v2 keeps (option A).
- Don't put a coloured side stripe (`border-l-4`) on an alert or any card, and don't make the Aviso dismissible, timed or collapsible (FRESCO-1233, §Components → Alert).

**Don't:**
- Don't introduce a second "high-intent orange" button anywhere on the same screen as an existing `button-action` — if two actions both feel like they need orange, that's a hierarchy problem to resolve, not a case for two orange buttons.
- Don't apply the insight-card accent tint to ordinary content cards for visual variety — it is a meaning-carrying color, not a decorative option in the palette.
- Don't use a pure gray for neutral chrome — always pull from the warm `neutral-100`–`900` ramp. A cool gray next to `#FAF3E3` cream will look like a mistake, not a design choice.
- Don't hardcode a hex value for a component color that already has a token (e.g. `background: '#0F4E0E'` on a button) — reference `{colors.primary}` instead, per the spec's component-token discipline, so a future palette shift stays mechanical.
- Don't drop body copy below the 15px base for anything a user reads while cooking (recipe steps, shopping-list items) — the target user is planning and cooking at the same time, often glancing at a phone from across a counter; shrinking body text for density trades away the product's actual use context.
- Don't use `shadow.lg` outside true overlays (modals/sheets) — it's calibrated for content that needs to visually separate from the whole page, and using it on a resting card overstates that card's importance.
