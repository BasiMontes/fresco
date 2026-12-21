# FRESCO-1448: can Fresco offer a home-screen widget with today's dishes?

Research report, 2026-12-21. Research only: no code, no spend. Done by a research subagent; the repo claims and the two key web claims (marked VERIFIED below) were re-checked by the main session. Labels: CONFIRMED = a primary source says it, INFERRED = reasoning from the named sources, UNVERIFIED = no usable source. Most Apple, Google and Microsoft pages show no date (footer "© 2026" only), so a date is given only where the page shows one.

**Recommendation: WAIT.** No cross-platform web route exists. The one that does (Windows 11) is Edge-only and has no standards path. A native widget means two extra apps for one list.

## Answer per platform

| Platform | Web-app widget? | Status and version | Native route |
|---|---|---|---|
| iPhone/iOS | No web route found | WidgetKit is native-only (INFERRED; the Apple page did not render, [S5]). iOS web apps get Web Push and badges from 16.4 [S12], no widgets | Xcode app + WidgetKit extension, Apple Developer Program 99 USD/yr [S6], App Store review, guideline 4.2 "beyond a repackaged website" [S8] |
| Android | No | No widget member in the Chrome/WebAPK sources found (UNVERIFIED, absence). Android widgets are built in a native app (RemoteViews/Glance) [S4] CONFIRMED | Kotlin app (a TWA/WebAPK wrapper adds no widget, INFERRED from [S4]), Play account 25 USD once [S7] |
| macOS | No | No source shows a widget route for web apps; Safari web apps get badging only (Safari 17) [S9]. UNVERIFIED (absence) | Native app with WidgetKit |
| Windows 11 | Yes, Edge only | `widgets` manifest member + Adaptive Card template + service worker. Added as experimental in Edge 108 (2022) [S2]; the how-to updated 2026-09-02 [S1] no longer calls it experimental. Stable status not stated: UNVERIFIED | None needed. Docs say delivery is via the Microsoft Store using PWABuilder [S1] |
| ChromeOS | No | No widget host documented. Badging works from Chrome 91 [S9] | Android app route |

## Findings

- **No standard.** The W3C breakout of 2025-11-13 says the explainer "is only launched in Edge" and that its templates are `ms-`prefixed [S3] (VERIFIED by the main session on the minutes). That source is 13 months old. The claim of the subagent that Apple, Google and Mozilla have "no stated plans" is NOT in the text re-read: treat it as UNVERIFIED. Do not plan on a second browser.
- **Windows widget cost.** It is a separate Adaptive Card UI, not the Fresco UI [S1]. Its data fetch would need the token described below. Windows 11 only, only for people who installed the PWA in Edge. Reach of the widget host: UNVERIFIED. How a widget would sign in: UNVERIFIED.
- **Substitutes that exist today.**
  - Notifications: Fresco already sends a weekly push through `public/sw.js`. A daily "Hoy toca: ..." push needs iOS 16.4+ and a Home Screen install [S12]. This is the cheapest idea for what the card wants and would be its own card.
  - App badge (`setAppBadge`): iOS 16.4 Home Screen web apps, Safari 17 macOS, Chrome/Edge 81 desktop; not Chrome for Android or Firefox [S9]. It shows a number, never dishes: useless here.
  - Manifest `shortcuts` (long-press menu): Chrome Android 84, Chrome desktop 96, Safari 17.4 macOS, not Safari iOS [S10]. They only open pages.
- **Native route.** Two extra codebases (Swift and Kotlin) plus a hosted token endpoint. iOS review rules (4.2, privacy policy, account deletion) [S8] would bind Fresco, which has accounts. Effort INFERRED at 15 to 30 days across both, plus upkeep.

## Repo facts (read-only)

- Auth today is a Supabase cookie session through `@supabase/ssr`, refreshed in `proxy.ts`. A widget or a Shortcut cannot use cookies.
- The only bearer pattern in `app/api` is the cron routes (`Authorization: Bearer <CRON_SECRET>` with `timingSafeEqual`); there is no per-person API token (VERIFIED by the main session).
- `app/manifest.ts` declares no `widgets` or `shortcuts` member (VERIFIED). `public/sw.js` has push and offline fallback only.
- "Today's meals" are one `meal_plans` row per ISO week with 21 `meal_plan_recipes` slots (`dia`, `tipo_plato`, `estado`, a recipe that may be `null`), read by `getMealPlanForWeek` in `lib/api/meal-plan.ts`.
- A migration named `..._client_write_quotas_and_rate_limit_allowlist.sql` exists; only its filename was seen, so whether it can rate-limit a read endpoint is UNVERIFIED.

## Token design for any non-browser client (INFERRED)

Shared with FRESCO-1449.

- Do not reuse Supabase tokens: refresh tokens do not expire, are single-use, and reuse outside a 10-second window ends the whole session, so a widget holding one would log the person out of the real app [S13] CONFIRMED.
- Mint a separate "today token": 32+ random bytes, shown once, stored as a hash, tied to one person.
- Scope it to reading today's dish names only. Give it an expiry (for example 90 days), a revoke button in the profile and a `last_used_at` field.
- Send it in an `Authorization` header compared in constant time, like the cron routes. A token in the URL ends up in logs and history.
- Rate-limit per token (for example 30 requests per hour) and answer 401 with no detail.
- The endpoint must never return: allergies, intolerances, `advertencias`, household members or names, e-mail, `estado`, shopping lists, prices, plan tier, ids. Return dish names by meal type and a fixed Spanish "no hay menú hoy" when there is none.

## Claude's widget skills

The `iphone-widget-builder` and `android-widget-builder` skills were read, not run. They build a `widget.js` view tree plus `widget.json`, published as a private artifact that the Claude app on the owner's own phone renders (iOS 26.4+, Android 12+) [S14]. They are not a standalone WidgetKit or Glance widget, cannot be distributed to Fresco users, and cannot hold a Fresco login (the skills forbid writing a login token). At most they could prototype a look with public data on the owner's phone. They produce no Next.js or PWA code.

## Privacy

Meals on a home or lock screen are visible to anyone holding the phone and reveal who eats at home and when; a dish name can hint at a diet or an allergy. Treat the token as a credential; a revoked or expired token must fail quietly. Show dish names only. The Claude skill has a flag that hides a node on a locked iPhone [S14]; the native WidgetKit equivalent was not verified. **Risk: medium.**

## Recommendation

**WAIT.** Revisit if a second browser ships PWA widgets or if usage shows people open the menu every day. Cheapest step if the owner wants something now: a daily "Hoy toca: ..." push reusing the existing push stack, as its own card.

- Effort: Windows web widget about 4 to 6 days (INFERRED); native iOS + Android 15 to 30 days; substitute push 1 to 2 days.
- Money: zero for Windows via the web; 99 USD/yr (Apple) + 25 USD once (Google) for native.
- Privacy risk: medium.

## Could not verify

Apple WidgetKit and App Intents pages did not render. Edge widgets in stable, and how a widget authenticates. Microsoft Store fee. Google Play personal-account testing rules. Reach of the Windows widget host. Native WidgetKit lock-screen privacy flag.

## Sources

1. https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/widgets (Microsoft Learn, updated 2026-09-02)
2. https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/whats-new/pwa (Microsoft Learn, updated 2026-11-18; its Edge 108 entry dates from 2022)
3. https://www.w3.org/2025/11/13-pwa-widgets-minutes.html (W3C breakout minutes, 2025-11-13; older than 12 months soon)
4. https://developer.android.com/develop/ui/views/appwidgets/overview (Android Developers, undated)
5. https://developer.apple.com/documentation/widgetkit (Apple; only the title was fetched, claims from it UNVERIFIED)
6. https://developer.apple.com/programs/whats-included/ (Apple, undated: 99 USD per year)
7. https://support.google.com/googleplay/android-developer/answer/6112435 (Google Play Console Help, undated: 25 USD one-time)
8. https://developer.apple.com/app-store/review/guidelines/ (Apple, undated; first ~100k of 114k characters read)
9. https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Navigator.json (MDN browser-compat-data, main, fetched 2026-12-21)
10. https://raw.githubusercontent.com/mdn/browser-compat-data/main/manifests/webapp/shortcuts.json (same project and date)
11. https://developer.mozilla.org/en-US/docs/Web/API/Badging_API (MDN, undated)
12. https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ (WebKit, 2023-02-16; older than 12 months)
13. https://supabase.com/docs/guides/auth/sessions (Supabase, undated)
14. Local skill text of `iphone-widget-builder` and `android-widget-builder` (Anthropic, undated)
15. https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/shortcuts (MDN, undated)
