# Design brief — Fresco / monthly-summary
Tool session: none (Mode C: the AI wrote the HTML through the loaded design skills; no external tool, no Open Design MCP)
Date: 2026-12-08 · Stories: FRESCO-1399 (monthly summary, epic FRESCO-1389) · Method: Mode C. Design set loaded before the first line of HTML: `frontend-design`, `ui-ux-pro-max`, `impeccable`, `emil-design-eng`. `impeccable context` reported no PRODUCT.md; the project's design authority is `DESIGN.md` (Critical Rule #14), so no init was run and no visual decision was taken outside it. The owner ratifies this mockup before it enters the map.

## Mission
Design the monthly summary for Fresco, a weekly meal-planning web app: a notice card in the notifications centre (day 1 of the month) and the summary screen it opens. Everything stays inside the frozen contract in `DESIGN.md`; no new tokens.

## Decisions already taken (do not reopen), from the owner's deck of 2026-12-08
- Data, all six: menus created and weeks planned, dishes cooked, dishes discarded, favorites added, estimated grocery spend, budget against spend.
- A block with too little data is left out entirely, never shown as "0 cooked". The threshold per block is a planning detail.
- The notice appears on day 1 and stays until the person opens the summary (or the last day of the month); opening it turns the bell dot off. No dismiss button. A month with no menus gives no notice.
- No email, no retroactive November summary: the first one goes out on the first day 1 after publishing.

## Facts the screen must be honest about (November 2026, aggregate counts)
6 people with a menu, 61 planned dishes, 2 cooked, 6 discarded; estimated cost exists for 4 of 6 plans; 5 favorites added; 5 people with a weekly budget. So a real summary is often sparse: the sparse state is a first-class design, not an afterthought.

## Frozen design contract
Tokens come from `DESIGN.md` and the `light-dark()` pairs in `app/globals.css`: green `#0F4E0E` structural (dark `#63B85E`), orange `#DF8C26` reserved for one action (not used here), background `#FAF3E3` (dark `#011101`), card `#FBF6EC` (dark `#0C2712`) with hairline, text `#201E1D` (dark `#F2E8D2`), tertiary `#6F5F43` (dark `#A99A7C`). Young Serif on h1 and h2 only; Figtree for everything else. Pills for buttons and tags, card radius 20px. Voice: Spain Spanish, informal "tú", calm, no exclamation marks, no emoji.

## Screens
### 1. notifications-notice — card in `/notifications`
Same card family as the shopping and unmarked-dishes notices. Title, one sentence, one link. No dismiss.
### 2. summary-full — `/resumen?mes=2026-11` (route proposed, ratify at planning), month with data in every block
### 3. summary-sparse — same route, a month where only menus and favorites have enough data
Viewports: desktop (content area of 1440) and mobile 390; light and dark.

## Signature
The month as a printed planner: one small 7x3 grid per week (7 days x 3 meals), each slot a mark. Filled dot = cooked, ring = planned and not marked, short bar = discarded, faint dot = no dish. Shape carries the meaning, color never does alone.

## Not in the mockup
App shell (sidebar and bottom nav) wraps the screen as on every `/(app)/*` route and is omitted. The bell dot already exists.

## Export & return
Files: `monthly-summary.html` (all states, theme toggle). Previews are generated from it.
