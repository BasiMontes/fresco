# FRESCO-1449: can the person ask Siri "¿qué tenemos hoy de comer?" and hear today's dishes?

Research report, 2026-12-21. Research only: no code, no spend. Done by a research subagent; the key claims marked VERIFIED were re-checked by the main session. Labels: CONFIRMED = a primary source says it, INFERRED = reasoning from the named sources, UNVERIFIED = no usable source. The token design, the list of fields the endpoint must never return and the shared privacy risk are in the "Token design" section of `FRESCO-1448-widgets-research.md`; they are referenced here, not repeated. Source numbers continue from that report (S1 to S15).

**Recommendation: DO IT, small and opt-in.** It is the only route that works without a native app and costs no money. Three points stay UNVERIFIED and one test on the owner's iPhone settles them.

## Answer per route

| Route | Works without a native app? | Verdict |
|---|---|---|
| (a) Apple Shortcuts: Get Contents of URL, then Speak Text, run by a spoken name | Yes | Viable |
| (b) App Intents / App Shortcuts | No (native Swift app) | Out of scope. The Apple page did not render [S20], so "needs a native app" is INFERRED/UNVERIFIED |
| (c) A PWA or web page straight to Siri | None found | No route. No primary source describes one (UNVERIFIED absence) |
| (d) Google Assistant / Gemini | Not for a web app | Conversational Actions shut down 2023-06-13 [S21] (seen as a search summary). App Actions need an Android app |
| (d) Alexa | Needs a custom skill | Account linking by OAuth authorization code grant [S22] (search summary). es-ES availability and fees UNVERIFIED. Heaviest option |

## Route (a): Shortcuts, in detail

**Findings.**
- **Trigger.** Siri runs a shortcut when the person says its name and reports the result [S17] CONFIRMED. A name that matches a built-in command runs that command instead [S17].
- **Request action.** "Get Contents of URL" supports GET, POST, PUT, PATCH and DELETE [S18] CONFIRMED and VERIFIED on the page. That page does not mention request headers: a custom `Authorization` header is UNVERIFIED by Apple (widely used in practice, but test it before relying on it). Fallback: token in the URL, which is less safe.
- **Locked phone.** Apple says Siri asks to unlock only when the shortcut opens an app [S17]. Forum reports describe Speak Text quirks on a locked device and a cut-off on iOS 18.4 [S19]; anecdotal, not primary, UNVERIFIED. Test on the owner's iOS version. The minimum iOS for the action was not confirmed.

**Fresco side (INFERRED).** A read-only `GET` endpoint (name illustrative: `/api/today`):
- Authorization: the "today token" of the other report, in a header.
- Response: plain JSON such as `{ "texto": "Hoy toca: desayuno, tostadas con tomate; comida, lentejas; cena, tortilla." }`. Keep it short because the text is spoken.
- Limits: per-token rate limit, tiny payload, no cache shared across people.
- Never returns the forbidden fields listed in the other report. With no plan today it says so in Spanish.

**What the person does (Spain Spanish).**
1. In Fresco, "Perfil > Asistente de voz > Crear acceso" shows the token once, with a button "Añadir a Atajos".
2. In Atajos, "Añadir atajo". If an import question asks for the key, they paste it. Apple lists "Add import questions to shared shortcuts" as a topic [S23] but the page was not readable: the exact flow, the iCloud share link and any "untrusted shortcut" setting are UNVERIFIED.
3. They give the shortcut a spoken name, for example "comida de hoy".
4. They say: "Oye Siri, comida de hoy". Siri answers aloud: "Hoy toca: ...". Whether a long, question-style name such as "¿Qué tenemos hoy de comer?" works as a trigger is UNVERIFIED; a short name is safer.
5. To stop it: "Perfil > Revocar acceso" in Fresco, then delete the shortcut.

**Said and shown.** Siri speaks the Speak Text sentence; a "Mostrar resultado" action can show the same text on screen. A forum report says Speak Text through Siri adds a "Shortcut says" prefix [S19]; anecdotal, UNVERIFIED.

## Privacy

- **Shared room.** A spoken reply is heard by everyone nearby. Dish names are low-sensitivity but reveal routines and diets. Offer "show on screen only".
- **Token in a shortcut.** It is long-lived and lives in the shortcut's action: anyone who can unlock the phone and edit shortcuts can read it. Sharing the shortcut by link would share the token, so the share flow must not include it (use import questions or paste).
- **Mitigations.** Revocable, expiring, read-only, one person, rate-limited: the damage is limited to "someone hears today's dishes".
- **Risk: medium.**

## Recommendation

**DO IT**, as an opt-in extra. Cheapest next step: build the token endpoint and test one shortcut on the owner's iPhone, in Spanish, on a locked phone, with the `Authorization` header and with the token-in-URL fallback. That test settles the three UNVERIFIED points (headers, locked phone, name phrase).

- Effort: about 3 to 4 days (token table, revoke UI, endpoint, tests, a how-to page). INFERRED.
- Money: zero.
- Privacy risk: medium.

## Could not verify

Apple App Intents page (did not render). Apple "Share shortcuts" page (landing page only). Custom headers in Get Contents of URL. Locked-phone behaviour. Whether a question-style name triggers Siri. The Google and Alexa pages and the forum threads were seen only as search summaries.

## Sources

17. https://support.apple.com/guide/shortcuts/apd07c25bb38/ios (Apple Shortcuts User Guide, undated, "Run shortcuts with Siri")
18. https://support.apple.com/guide/shortcuts/apd58d46713f/ios (Apple, undated, "Request your first API in Shortcuts")
19. https://discussions.apple.com/thread/256072200 and https://origin-discussions2-us-dr-prz.apple.com/thread/256030381 (Apple Community, user reports, not primary, dates unknown, seen only as search summaries)
20. https://developer.apple.com/documentation/appintents/app-shortcuts (Apple; only the title was fetched)
21. https://developers.google.com/assistant/ca-sunset (Google, 2023, search summary only)
22. https://developer.amazon.com/docs/account-linking/account-linking-for-custom-skills.html (Amazon, undated, search summary only)
23. https://support.apple.com/guide/shortcuts/share-shortcuts-apd0e5fa4d2a/ios (Apple; returned the guide's landing page, details not read)
