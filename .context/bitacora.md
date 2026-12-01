# Bitácora — Fresco

Log append-only. Cada iteración relevante suma entrada abajo: qué hecho, por qué, qué sigue. IA lee esto primero para contexto rápido en sesión nueva — no re-derivar todo desde cero. Nunca reescribir entrada vieja, solo agregar.

Formato entrada: fecha — título corto. Qué / Por qué / Siguiente.

**Cuándo escribir** (Regla 15, `CLAUDE.md`): SOLO al cerrar una historia de Jira, resolver un bug crítico, o hacer un deploy. NUNCA por trabajo trivial, cambios de texto o sesiones exploratorias.

**Rotación**: al superar 50 entradas, archivar (`mv` a `bitacora-<rango>.md`) y arrancar este archivo de nuevo con el header + las últimas ~15 entradas.

Historia archivada:
- `.context/bitacora-2026-07-to-2026-08.md` — 383 entradas, 2026-07-25 → 2026-08-27.
- `.context/bitacora-2026-08-to-09.md` — 85 entradas, 2026-08-27 → 2026-09-02.
- `.context/bitacora-2026-09.md` — 66 entradas, 2026-09-01 → 2026-09-10.
- `.context/bitacora-2026-09-to-10.md` — 137 entradas, 2026-09-05 → 2026-10-08.
- `.context/bitacora-2026-10-06-to-10-13.md` — 44 entradas, 2026-10-06 → 2026-10-13.
- `.context/bitacora-2026-10-13-to-10-17.md` — 54 entradas, 2026-10-13 → 2026-10-17.
- `.context/bitacora-2026-10-16-to-10-30.md` — 51 entradas, 2026-10-16 → 2026-10-30.

---
- `.context/bitacora-2026-11-09-a-2026-11-25.md` — 51 entradas, 2026-11-09 → 2026-11-25.

## 2026-11-23 - Auditoría 9 resuelta entera y promovida a main (FRESCO-1252 a 1260, FRESCO-986)
- Qué: las 9 cards de la auditoría 9 en `Finalizada`. Los criterios de aceptación viven en la descripción bajo `## Criterio de cierre` y el sync los extrae (#1054, #1055, también la etiqueta en línea de las cards antiguas); `Rechazos` es terminal y las `Aplazada` y FRESCO-911 pasan a la épica FRESCO-1261; las 7 cards abiertas sin padre tienen épica; glosario sin cifra de ADRs; historia con `Claude-Session:` y autor `test` anotada como aceptada; `revalidate = 3600` de la landing eliminado por inerte (#1056); sello de política renovado (#1057); los 213 escenarios de `regression.feature` clasificados (154 automatizados, 44 manuales a propósito, 15 `@pendiente` en FRESCO-1262 a 1267). FRESCO-986 cerrada. `main`, `staging` y `dev` niveladas en `d86b8717` y producción comprobada.
- Por qué: el informe contó mal tres cifras (230 y no 340 commits con el trailer, 154 y no 161 automatizados, 59 y no 52 sin automatizar) y se corrigió en el propio informe. El campo de criterios de Jira tiene tope de 255 caracteres, por eso gana la descripción.
- Siguiente: las 6 cards de tests (FRESCO-1262 a 1267), decidir si se re-mide la auditoría 9 o se espera a la regular de diciembre, y las dos PRs de Dependabot con `repo:check` y `test:unit` en rojo.

## 2026-11-23 - Un solo cálculo de presupuesto para el aviso y la tarjeta de gasto (FRESCO-1269)
- Qué: el aviso de presupuesto semanal sale ahora de `costeSemanalEstimado`, la misma cifra de la tarjeta "Gasto semanal estimado" (PR #1060, `47850727`). Se elimina el cálculo por cubo de coste de `generate-meal-plan/menu-selector.ts` (los menús no cambian), un aviso guardado en un plan antiguo se sustituye al cargar la página, y los dos golden de `generate-meal-plan` pasan a `advertencias: []`.
- Por qué: había dos cálculos con cifras distintas (por cubo en la Edge Function, por ingrediente en la página) y la tarjeta podía marcar 97,32 € sobre 90 € sin aviso (QAFRESCO-2).
- Siguiente: comprobar que el gate de drift desplegó `generate-meal-plan`; FRESCO-1269 pasa a `Finalizada` cuando `main` lo contenga.

## 2026-11-23 - Auditoría 10 (4,3/5), épica de remediación FRESCO-1270 y tres decisiones ejecutadas (FRESCO-1271 a 1281)
- Qué: pasada regular de `agentic-audit` adelantada por el dueño, un día después de la 9 (Opus 5.5, `xhigh`): 4,3/5, once hallazgos y ningún BLOCKER; los nueve de la 9 cerrados o aceptados. Informe en inglés y en español, con vista HTML, en `.context/audits/2026-11-23-audit-10/`. Épica FRESCO-1270 con las cards FRESCO-1271 a 1281. Decididas y hechas FRESCO-1272 (ADR-0071: las preferencias blandas Pro enmiendan la ADR-0001), FRESCO-1275 (la documentación del Turnstile; las pantallas autenticadas se comprueban en el stack local) y FRESCO-1278 (roadmap y plan maestro retirados). Promocionado a `main` en `3f1aab21`.
- Por qué: el login de la UI en vivo dejó la contraseña de una cuenta de prueba en `.playwright/output/` durante tres minutos (borrada y verificada con un recuento, F1); un Turnstile interactivo impide a los agentes entrar en `fresco-pre`, así que la mitad autenticada quedó sin medir por segunda auditoría seguida; y FRESCO-1269 se cerró sin `root_cause` ni reproducción repetida (F6). La promoción de `ebc08055` (toca `.agents/project.yaml`, sin PR) la rechazó `git:promote` y salió con `--override-reason` autorizado por el dueño.
- Siguiente: FRESCO-1271 (procedimiento de login sin snapshot con credenciales), FRESCO-1273/1274/1277 (documentos de fundación y avisos de Supabase), FRESCO-1276 (causa raíz de FRESCO-1269), medición local de Free y Pro para cerrar FRESCO-1275 y las cuatro cards de higiene; un pre-push falló una vez sin salida capturada y pasó al repetir.

## 2026-11-24 - Auditoría 10: siete cards más cerradas y los mapas de negocio regenerados en una PR (FRESCO-1271 a 1278)
- Qué: cerradas FRESCO-1271 (el login de la UI en vivo se envía con `run-code` y se comprueba con un recuento que debe dar 0), 1272 (ADR-0071), 1273 (rol de admin en el glosario y el SRS), 1275 (la medición local de Free y Pro se hizo: el aviso de presupuesto coincide con la tarjeta), 1276, 1277 (`docs/workflows/supabase-advisor-accepted.md`) y 1278 (roadmap y plan maestro retirados). FRESCO-1274 va en la PR #1063: mapa de API creado, 19 secciones del de features actualizadas (FEAT-140 a 147) y los tres `.md` heredados marcados como sustituidos; pendiente de CI y merge. Quedan FRESCO-1279, 1280 y 1281 (higiene).
- Por qué: `--raw` no impide que `click`, `press` y `fill --submit` escriban la contraseña en un snapshot de `.playwright/output/` (se comprobó con un valor ficticio); el stack local solo está libre de captcha si el servidor arranca con `NEXT_PUBLIC_TURNSTILE_SITE_KEY` vacía, como hace el CI; las cifras del asesor de Supabase del informe estaban mal (27 avisos WARN y 15 políticas anónimas, no 29 y 16) y se corrigieron; y `git:promote` rechaza un commit sin PR que toque `.agents/`, así que lo de skills va por PR.
- Siguiente: mergear la PR #1063 con el CI en verde y promocionar; las tres cards de higiene; sin card todavía: no hay pantalla para editar objetivo, nivel ni cocinas favoritas después del onboarding (trabajo nuevo para Pro); el stack local de Supabase y OrbStack siguen encendidos (`supabase stop` los apaga).

## 2026-11-24 - FRESCO-1274 mergeada y promocionada: mapas de API y de features al día
- Qué: PR #1063 mergeada (squash, `c8f77e96`) y promocionada con `bun run git:promote --yes`; `main`, `dev` y `staging` quedan en `c8f77e96`. El mapa de API pasa de placeholder a mapa real y el de features suma FEAT-140 a FEAT-147; los tres `.md` heredados quedan marcados como sustituidos.
- Por qué: cerrar el hallazgo de la auditoría 10 sobre los documentos de fundación desfasados. El gate de promoción esperó al `pr-check.yml` del push a `staging` y pasó con las 180 migraciones ya aplicadas.
- Siguiente: FRESCO-1279, 1280 y 1281 (higiene); sin card todavía: no hay pantalla para editar objetivo, nivel ni cocinas favoritas después del onboarding (trabajo nuevo para Pro).

## 2026-11-24 - Auditoría 10 cerrada: FRESCO-1279 a 1282 en main y la épica FRESCO-1270 en Finalizada
- Qué: promocionadas a `main` (y `dev`) las cuatro PRs en `50fc23da`, con el despliegue de producción en `success`. FRESCO-1282 (#1064): un usuario Pro edita objetivo, nivel y cocinas favoritas en `/profile/preferences` y un Free los ve bloqueados en solo lectura con un enlace a Pro; sin migración. FRESCO-1281 (#1065): comentario junto a `branch_prefixes.precedence` que explica por qué `ci` y `perf` no se incluyen. FRESCO-1280 (#1066): `bun run ci:e2e-wallclock` mide el disparador de la ADR-0018. FRESCO-1279 (#1067): una prueba fija que `Verificación` no se lee como criterio y `audit-process.md` §5 trae la consulta JQL. Las 11 hijas de FRESCO-1270 y la épica quedan en `Finalizada`.
- Por qué: cerrar los hallazgos de higiene F9 a F11 de la auditoría 10 y el hueco que destapó el mapa de features (no había pantalla para editar esas tres preferencias). `jira:closure-evidence` destapó dos cierres sin comentario, FRESCO-1274 (mío) y FRESCO-1240, y se arreglaron. La revisión independiente de la #1064 halló un fallo real (un guardado reenviaba objetivo y nivel y podía pisar un valor más nuevo), corregido antes de mergear. La card de FRESCO-1282 también pedía mal bloquear a Free en la base de datos: el onboarding de Free escribe esas columnas, así que el bloqueo es solo de pantalla.
- Siguiente: la próxima auditoría vuelve a ejecutar la consulta de `audit-process.md` §5 (debe dar 0) y `bun run ci:e2e-wallclock` (hoy máximo 6m27s, a 3 s del umbral). Sin explicar: `.env.core.schema` apareció desfasado en un pre-commit (se arregla con `bun run vars:schema`); si vuelve a pasar al cambiar de rama, merece una card.

## 2026-11-24 - Chaos de FRESCO-1251 en tres fases, FRESCO-1249 y las pruebas de la auditoría 9 en staging, sin promocionar
- Qué: en `staging` (`d14b437e`, 13 commits por delante de `main`, que sigue en `50fc23da`): FRESCO-1249 (límite de tiempo a las llamadas a Edge Functions), la PR de Dependabot #1059, FRESCO-1262 a 1267 (los seis escenarios de la auditoría 9 clasificados y verificados), FRESCO-1251 en tres fases (#1075 escrituras con la red cortada, #1076 estado estable de los flujos, #1077 Stripe sin responder y decisión sobre el CI) y FRESCO-1283 (#1078: un 409 tras un corte de conexión lleva al menú recién generado). El gate de `git:promote` pasa para `dev` y `main` con las 180 migraciones aplicadas; la promoción queda en pausa por decisión del dueño.
- Por qué: la auditoría 9 pedía clasificar los escenarios pendientes y la 1251 seguir midiendo resiliencia. Decisión del dueño: el chaos se ejecuta a mano en cada auditoría, no entra en el CI. La 1283 se arregló antes de promocionar porque era la debilidad de más peso que destapó el chaos.
- Siguiente: promocionar con `bun run git:promote --yes` (tras confirmar) y pasar a Finalizada 1249, 1262 a 1267, 1251 y 1283 con su comentario de cierre. Abiertas: FRESCO-1284 (la pantalla revierte una marca que sí se guardó), 1285 (límite de tiempo a las llamadas a Stripe, hoy 241 s) y 1286 (un Stripe falso en la pila local, que cierra el hueco de S2). Sin verificar: la 1283 no se repitió en vivo desde la pantalla. Cloudflare: prompts reescritos de 18 recetas listos en `.session/clay-2026-11-25/`; quedan 225 por sustituir. Pendiente: Dependabot #1053.

## 2026-11-24 - Cierre de resiliencia y escenarios sin cobertura, promoción a main
- Qué: Finalizadas FRESCO-1249 (límite de tiempo en llamadas a Edge Functions), FRESCO-1251 (chaos fases 1 a 3), FRESCO-1283 (409 tras conexión perdida al generar menú) y FRESCO-1262 a 1267 (escenarios de regression.feature clasificados). Mergeada la #1053 de Dependabot (posthog-node 6, jest-dom 8) y promovido staging a dev y main en 0d784262 con bun run git:promote. Deploy de producción en success.
- Por qué: dejar main con todo el código de la tanda antes de cerrar las cards, con evidencia en cada comentario (commit en main y deploy). La #1053 se revisó antes: la API de posthog-node que usamos no cambia, el endpoint de captura pasa a la ruta v1.
- Siguiente: confirmar con el primer pago con consentimiento que el evento llega a PostHog por la ruta nueva; es lo único no verificado de la #1053.

## 2026-11-24 - Auditoría 11 (4,47/5), decisiones del dueño y épica de remediación FRESCO-1287
- Qué: auditoría 11 con `agentic-audit` (Opus, esfuerzo máximo), fuera de ciclo por decisión del dueño: 4,47/5, nueve hallazgos, ningún BLOCKER ni ALTO. El dueño decidió los nueve en un deck mkd, todos con la opción recomendada. Épica FRESCO-1287 con FRESCO-1288 a 1293; cerradas FRESCO-1290 (portal en FRESCO-1285 y enlaces con FRESCO-1251) y FRESCO-1293 (informe corregido y commiteado, fila en el índice, `.playwright/output` vaciada tras un recuento de 0). FRESCO-1283 y 1284 pasan a `Error` (movimiento en bloque de Jira) y la 1283 vuelve a Control de calidad; el criterio de FRESCO-1219 cuenta fallos y su ventana empieza de nuevo el 2026-11-24. DoD, guía de chaos y `audit-process.md` §6 al día: `0028b314`, `d6ccec6b` y `b6988cfe` en `staging`, sin promocionar.
- Por qué: dos debilidades de chaos que el usuario ve se apuntaron como `Tarea`, y la 1283 se cerró con un despliegue en verde y sin repetir E1 (la cerré yo ese mismo día). El informe traía mal las cifras de la F5: son 43 escenarios manuales con fecha (42 caducadas) y 16 sin ella. Al preparar el deck salió un hueco nuevo: `git:promote` da por documentación cualquier `.md` de `.agents/`, así que skills e instrucciones pueden llegar a producción sin PR.
- Siguiente: FRESCO-1291 por PR (etiqueta en git al forzar una promoción, el forzado deja de saltar la falta de PR y el guardia sigue a `docs_changes`); repetir E1 en la pila local y cerrar FRESCO-1283 con `root_cause`; F5 (58 escenarios) y F7 (PostHog tras el Stripe semanal) en FRESCO-1289; mapa de datos y aviso de desfase en FRESCO-1292. Promocionar en el próximo lote: `staging` va por delante de `dev` y `main` solo con documentación.

## 2026-11-25 - FRESCO-1291 y FRESCO-1288 cerradas, E1 repetido en vivo
- Qué: FRESCO-1291 (#1080): git:promote deja una etiqueta anotada promote-override/<fecha>-<sha8> en cada forzado, el forzado ya no salta la falta de (#PR) y DOCS_PATTERNS sigue a docs_changes (solo .agents/*.md de primer nivel). FRESCO-1288: E1 repetido en la pila local tras FRESCO-1283 (respuesta perdida, reintento 409, la pantalla enseña el menú), fila fechada en el registro de chaos, 1283 Finalizada con capturas y root_cause, 1283 y 1284 son Error.
- Por qué: auditoría 11 (A11-F1 y A11-F4): un recibo de despliegue no prueba que el defecto desapareció, y el control que compensa enforce_admins apagado no dejaba rastro.
- Siguiente: 1291 queda en Merged hasta promocionar a main (comprobar el primer forzado real con git tag -l 'promote-override/*'); FRESCO-1289 (F5 y F7) y FRESCO-1292 (mapa de datos). Gotcha: un corte puesto con page.route se quita con page.unroute, no con el unroute del CLI.

## 2026-11-25 - FRESCO-1292 cerrada: mapa de datos al día y aviso semanal de desfase
- Qué: PR #1081. El mapa de datos se actualizó con /project-context data UPDATE (26 secciones regeneradas, 3 nuevas, 20 sin tocar; ya describe analytics_consent_at, analytics_consent_version y recorrido_visto). Nuevo bun run context:stale y workflow semanal map-staleness.yml: un issue único con etiqueta map-staleness mientras un mapa vaya por detrás del código, cerrado solo al volver a verde. No está en repo:check (su checkout es superficial). Probado en GitHub con una rama desechable (ya borrada) en sus tres caminos.
- Por qué: auditoría 11 (A11-F6): el mapa de datos iba 24 migraciones por detrás y nada lo decía. La prueba real encontró un defecto: picocolors coloreaba la salida en un pipe dentro de CI y el issue salía con códigos de escape.
- Siguiente: 1292 queda en Merged hasta promocionar a main; los mapas de API y de funcionalidades también van por detrás y abrirán el issue el primer lunes. Sin ticket: recipe_mark_history fuera del export de perfil, bun run db:types, 17 secciones con deriva solo de código. Gotcha: workflow_dispatch no existe hasta que el fichero está en main.

## 2026-11-25 - Promoción a main de 13 commits, 1291 y 1292 Finalizadas y F5 al 55 de 59
- Qué: bun run git:promote --yes llevó staging a dev y main (70b9aafd), fast-forward, despliegue de producción en success y fresco-pro respondiendo 200. FRESCO-1291 y FRESCO-1292 pasan a Finalizada. FRESCO-1289: el script bun run qa:manual-stale (#1083) cuenta 55 de 59 escenarios manuales con un test o una comprobación que los guarda (antes 0), 1 verificado hace menos de 6 semanas y 3 sin garantía; llegaron los 12 tests nuevos (#1084), la reescritura de 7 escenarios obsoletos, el test del cron huérfano contra la base real, un paso en el e2e móvil y bun run qa:stripe-portal (#1085). F7 verificado: posthog-node 6.0.5 entrega a PostHog por captureServerEvent. El primer workflow_dispatch de map-staleness.yml desde main abrió el issue #1086.
- Por qué: auditoría 11 (F5, F6 y A11-F4). Un escenario manual sin test ni fecha vigente no garantiza nada, y un aviso de desfase que nadie ve no sirve.
- Siguiente: FRESCO-1289 queda abierta hasta que el dueño verifique a mano en fresco-pre los escenarios 631, 639 y 235 y se actualicen sus fechas. El chequeo de mapas cuenta como cambios los ficheros de test de app/ y supabase/functions/ (falso positivo del issue #1086), y los mapas de API y de funcionalidades siguen por detrás. Gotchas: workflow_dispatch no existe hasta que el fichero está en main; picocolors colorea un pipe en CI; el portal de Stripe solo se vouchea en el modo de la clave cargada (hoy test).

## 2026-11-25 - F5 al 59 de 59, chequeo de mapas sin ficheros de test y mapa de funcionalidades al día
- Qué: bun run qa:manual-stale da los 59 escenarios manuales con garantía vigente (55 por un test o una comprobación, 4 verificados hace menos de 6 semanas). El dueño autorizó usar en local la API de administración y un buzón de pruebas: se verificaron la recuperación de contraseña (235) y la conversión de invitada a cuenta real con la vuelta a entrar (631 y 639), con capturas en FRESCO-1289 y con lo que no se probó escrito en cada escenario. FRESCO-1294 (#1087): el chequeo de desfase ya no cuenta ficheros de test como cambios (el aviso de API desaparece y el de funcionalidades baja de 3 commits a 1). FRESCO-1295 (#1088): mapa de funcionalidades actualizado, 18 secciones regeneradas, 1 nueva y 12 sin tocar, de 147 a 153 funcionalidades; bun run context:stale da los tres mapas al día.
- Por qué: auditoría 11 (F5 y F6). Un escenario sin test ni fecha vigente no garantiza nada, y un mapa por detrás del código desorienta a quien planifica.
- Siguiente: FRESCO-1294, 1295 y 1289 en Merged, a Finalizada con la próxima promoción a main (el issue #1086 de map-staleness se cierra solo en el siguiente run semanal). Decisión del dueño pendiente sobre F7: el criterio pedía eventos del webhook en PostHog tras el run semanal de stripe-e2e, pero el servidor solo emite con consentimiento de analítica y esos usuarios no consienten; se verificó la entrega de posthog-node 6.0.5 por captureServerEvent. Gotchas de Supabase local: con enable_confirmations = false el cambio de email de una invitada se aplica al instante y no reproduce producción; hace falta [local_smtp] enabled = true, enable_confirmations = true y la plantilla supabase/templates/email_change.html (la por defecto no lleva el código de 6 dígitos); se cambió config.toml solo en local y se restauró.

## 2026-11-25 - Promoción de 87ef03ea a main, iconos de arcilla y catálogos de supermercado
- Qué: `bun run git:promote --yes` llevó staging a main y dev (87ef03ea, fast-forward, 7 commits), despliegue de producción en success y fresco-pro `/login` en 200. La sesión fresco-qa-84 parece haber promocionado a la vez desde este mismo checkout, así que el push de `dev` de esta sesión salió rechazado porque ya estaba en el SHA nuevo. FRESCO-1289 Finalizada, con el criterio de F7 reescrito. Catálogo de Mercadona fusionado (#1079), el de Consum cerrado sin fusionar (#1089) y su rama borrada. 57 iconos de arcilla aplicados (490 con icono, 167 con foto de stock).
- Por qué: auditoría 11 y migración de fotos realistas a arcilla. El refresco de Consum volvía a cambiar productos por otros que no son el ingrediente.
- Siguiente: FRESCO-1294 y 1295 ya en Finalizada, con el issue #1086 cerrado por un lanzamiento manual de map-staleness.yml desde main (run 45691674641). FRESCO-1244 antes del 2026-12-11, cuando caducan los precios de Consum. Revisar el plan de Cloudflare antes de la próxima tanda; quedan 14 recetas para repetir.

## 2026-11-25 - FRESCO-1244 en producción: el refresco de Consum conserva el producto elegido
- Qué: PR #1091 fusionada y promocionada a main (decc007a), despliegue de producción en success y fresco-pro `/login` en 200. FRESCO-1244 Finalizada y la épica FRESCO-1287 de la auditoría 11 cerrada. El generador toma primero el producto fijado, después el publicado mientras Consum lo venda (preguntando por código si sale de la búsqueda) y solo entonces la heurística. Fijados fideos, espinacas y vino blanco. Creadas FRESCO-1296 a 1302 con lo que quedaba sin ticket.
- Por qué: el desempate por nombre más corto y envase menor dejaba que un producto recién listado desbancara al elegido, y los precios de Consum caducaban hacia el 2026-12-11.
- Siguiente: revisar la PR del refresco del miércoles 2026-12-02, la primera con la regla nueva. FRESCO-1219 hacia el 2026-12-08. Revisar el plan de Cloudflare antes de la próxima tanda de iconos.

## 2026-11-26 - FRESCO-1304 en producción: PostHog deja de recibir la sesión
- Qué: PR #1092 fusionada y promocionada a main (008de9cc), despliegue de producción en success, `/login` 200 y `/ingest` atendido por el código nuevo en fresco-pro. El reenvío a PostHog pasa de un rewrite de next.config.mjs a proxy.ts, que quita Cookie y Authorization. Hallado al portar piezas de Fresco a la plantilla personal.
- Por qué: desde FRESCO-366 (2026-09-01) el rewrite reenviaba todas las cabeceras, así que quien tuviera sesión y hubiera aceptado la analítica enviaba a PostHog la cookie de sesión de Supabase. Reproducido en local; qué hizo PostHog con ella no se ha comprobado.
- Siguiente: decidir si se cierran las sesiones abiertas (único criterio pendiente de FRESCO-1304). Sin tarjeta: Sentry 11 ignora beforeSendTransaction (visto en consola de fresco-pre) y proxy.ts puede pasar la cookie antigua al renovar la sesión.

## 2026-11-26 - FRESCO-1300 y FRESCO-1302 fusionadas en staging
- Qué: PR #1093 (58a567cd), Consum pone precio a pechuga de pollo, pechuga de pavo y pavo con bandejas frescas y ya no con fiambre cocido; CI y despliegue de staging en verde. PR #1094 (95a2987e), la descarga de datos del perfil incluye recipe_mark_history. Ambas en Merged. Además: tarjeta FRESCO-1307 (Search for Agents) y plantilla personal publicada en BasiMontes/project_template.
- Por qué: el precio y el enlace de la lista eran de otro producto, y la exportación entregaba menos datos personales de los guardados.
- Siguiente: promocionar staging a main y comprobar en pantalla las dos antes de Finalizada. Lote de imágenes sin generar (cuota de Cloudflare gastada), preparado en ~/fresco-clay-batches/2026-11-26/. Después FRESCO-1305, 1306 y 1297.

## 2026-11-26 - Los cinco defectos de QA corregidos en staging (FRESCO-1308 a 1312)
- Qué: vegano y vegetariano ya no marcan `sulfitos` (#1095, 809a75b6); el hogar se limita a 10 personas en total (#1096, df823930); las recetas veganas muestran "Vegano" (#1097, 7d357f90); el resumen del onboarding lista las comidas por día cuando difieren (#1098, f8b42092); las casillas excluidas dicen "Sin planificar" (#1099, d1c23586). CI de staging en verde, `fresco-pre` sirve d1c23586, las cinco tarjetas en Merged. Prueba en navegador superada contra el stack local con los cinco juntos.
- Por qué: QAFRESCO-29, 34, 6, 4 y 5. Para QAFRESCO-5 el dueño eligió una etiqueta neutra en vez de guardar el motivo (sin migración ni deploy de función).
- Siguiente: promocionar a main y pasar a Finalizada. Decidir si se limpian los `sulfitos` ya guardados (2 perfiles veganos). Regenerar los mapas de negocio, que aún citan "Excluida por ti". Las tarjetas QAFRESCO no se han tocado. `knip:check` no corre en pre-push: pasar `bun run repo:check` antes de subir.

## 2026-11-26 - FRESCO-1308 a 1312 en producción, con FRESCO-1300 y 1302
- Qué: `bun run git:promote --yes` llevó staging a main y dev (04ee5c6d, fast-forward, 10 commits; las 180 migraciones ya aplicadas). Despliegue de producción en success y fresco-pro `/login` en 200. El push de `dev` pasó saltando la regla de PR, divergencia ya aceptada en project.yaml.
- Por qué: el dueño pidió los arreglos de QA cuanto antes para probarlos.
- Siguiente: tras la prueba del dueño, pasar FRESCO-1308 a 1312 a Finalizada. FRESCO-1300 y 1302 están en producción con la comprobación en pantalla pendiente. Esta entrada queda en un commit local sin subir.

## 2026-11-26 - Segunda tanda de QA en producción (FRESCO-1313 a 1318) y tanda de iconos de arcilla
- Qué: el Pro concedido sin cobro dura hasta su fecha (#1100); la FAQ y los precios ya no prometen regenerar un plato (#1101); sin sesión solo se leen recetas activas (#1102, migración 20261126210000); revisión de altramuces documentada (#1103); ningún nombre repetido entre recetas activas (#1104, migración 20261126213000: 4 desactivadas, 10 renombradas). Las dos migraciones aplicadas y comprobadas, main y dev en 096f47b2, producción en success y fresco-pro /login 200. Aparte, 51 iconos de arcilla aplicados (541 con icono, 116 con foto de stock), incluida la ensalada de kale que mostraba huevo.
- Por qué: QAFRESCO-7, 33, 31, 32, 3 y 30.
- Siguiente: retest de QA y pasar FRESCO-1308 a 1318 a Finalizada. Revisar las etiquetas de sulfitos de la fabada y el cocido sencillos. Borrar el worktree fresco-app-qa2 y las ramas fix/FRESCO-13xx locales. Mapas de negocio por regenerar. Esta entrada y la anterior de producción están en commits locales sin subir.

## 2026-11-26 - FRESCO-1319 en producción: sulfitos obligatorios en preparados cárnicos frescos
- Qué: una receta que nombre salchicha, longaniza o butifarra frescas, breakfast sausages o burger meat exige la etiqueta `sulfitos` (#1105, 8575a2d9, migración 20261126230000 aplicada). Ninguna receta cambió. main y dev en 8575a2d9, producción en success y fresco-pro /login 200.
- Por qué: en carne, la UE solo autoriza sulfitos como aditivo en preparados frescos; la primera redacción de la tarjeta daba por supuesto lo contrario y se corrigió antes de tocar datos.
- Siguiente: FRESCO-1319 a Finalizada con el visto bueno. No cubre "salchicha" o "longaniza" sin "fresca" ni el arrastre por otro ingrediente (docs/workflows/sulphite-meat-review.md).

## 2026-11-27 - Tercera tanda de QA en producción (FRESCO-1317, 1318, 1320 y 1321)
- Qué: ningún nombre activo difiere solo por una tilde (#1106, migración 20261126233000 aplicada y comprobada); el aviso de presupuesto sale en la semana en pantalla, en menú y calendario (#1107); la semilla usa las fotos revisadas de dos recetas (#1108); quitar una dieta desmarca el alérgeno que añadió en esa edición (#1109). main y dev en 08dda5d6, despliegue de producción en success y fresco-pro /login 200. Las cuatro tarjetas en Merged.
- Por qué: QAFRESCO-3, 30, 36 y 37.
- Siguiente: retest de QA y, con el visto bueno, pasar las tarjetas a Finalizada. El primer intento de test:db-integration de #1107 falló al arrancar la base en el runner (red de Docker) y pasó al relanzarlo. Los commits de bitácora siguen en local.

## 2026-11-27 - Tanda 1 de pendientes en producción (FRESCO-1297, 1305 y 1306)
- Qué: los buñuelos salados ya no llevan azúcar ni canela en el prompt de imagen (#1110); el proxy reenvía a la página la cookie renovada (#1111); `token` y `token_hash` se ocultan en Sentry en navegador, servidor y edge (#1112). Retest de QA superado y FRESCO-1317, 1318, 1320 y 1321 en Finalizada. main, dev y staging en ca738662, despliegue de producción listo y fresco-pro /login 200. Creadas FRESCO-1322 y 1323.
- Por qué: pendientes en Listo; el token de recuperación de contraseña podía llegar a Sentry.
- Siguiente: la promoción falló dos veces antes de salir: una porque el dueño editó LICENSE en main desde la web (integrado con merge en #1113) y otra por dos timeouts del hook con el equipo cargado. FRESCO-1323 en local sin subir y migración sin aplicar. FRESCO-1322: capturar con la comida 5 (merluza) y la cena 11 (ensalada César). Este commit está sin subir.

## 2026-11-27 - FRESCO-1322 y 1323 en producción
- Qué: la landing muestra una captura de `/menu` con iconos de arcilla (#1115, `menu-example-clay.webp`); la crema de calabacín con queso fresco deja de decir "con especias" (#1114, migración 20261127100000 aplicada). main, dev y staging en 0d295110, despliegue de producción listo, fresco-pro /login 200 y la landing sirviendo la imagen nueva.
- Por qué: pedido por el dueño al ver la landing; la descripción la detectó QA en el retest.
- Siguiente: pasar 1322 y 1323 a Finalizada con el visto bueno, igual que 1297, 1305 y 1306. La promoción cayó una vez por un timeout de PushPromptBanner en el hook local (verde en CI y solo): si se repite, tarjeta. Captura en local: aceptar el diálogo de términos con "Aceptar y continuar", no con un patrón que incluya "cerrar" (cierra la sesión). Commits de bitácora sin subir.

## 2026-11-27 - Tandas 2 y 3 en producción (FRESCO-1284, 1285, 1298 y 1301)
- Qué: una cuenta Pro caducada ve bloqueadas las preferencias Pro (#1116); tipos de la base regenerados (#1117); Stripe se abandona a los 8 s por intento, rutas a 30 s y botones a 20 s (#1118, 16,6 s medidos frente a 241); una marca que falla se resuelve con lo que guarda la base (#1119, E2 y E4 repetidos). main, dev y staging en 9ee58eb8, 7004 pruebas locales en verde, despliegue listo, /login y / en 200, /api/health ok.
- Por qué: pendientes en Listo; el pago podía quedarse colgado cuatro minutos y la pantalla negaba marcas guardadas.
- Siguiente: pasar las cuatro a Finalizada con el visto bueno. Creada FRESCO-1324 (pruebas que fallan por 5 s con el equipo cargado). Quedan en Listo 1245, 1296, 1307, 1286, 1303 y 1299, más las que piden dinero o al dueño. Commits de bitácora sin subir.

## 2026-11-28 - FRESCO-1324 cerrada y 75 iconos de arcilla en producción
- Qué: el hook de push ejecuta bun test --timeout 15000 (PR #1120, c9bd6606, en staging); lote de iconos aplicado, quedan 41 recetas con foto de stock.
- Por qué: con el equipo cargado el límite de 5 s paraba pushes y promociones; diez pasadas con carga forzada sin fallos.
- Siguiente: promocionar a main en el próximo lote; iconos restantes con una sonda previa de cuota en Cloudflare (plan gratuito, el corte 4006 llega con retraso).

## 2026-11-28 - Diez tarjetas de QA cerradas (FRESCO-1308 a 1316 y 1319)
- Qué: revisado el criterio de cierre de las doce tarjetas en Merged; diez pasan a Finalizada con desarrollo en main y evidencia adjunta (capturas o resultados de pruebas); 423 pruebas unitarias locales en verde.
- Por qué: estaban en producción desde el 2026-11-26 a la espera de retest o visto bueno; nueve con retest de QA aprobado en pila local.
- Siguiente: FRESCO-1300 y 1302 siguen en Merged a la espera de la comprobación en pantalla.

## 2026-11-28 - FRESCO-1300 cerrada (precios de Consum en pechuga de pollo y pavo)
- Qué: Finalizada con evidencia adjunta; las tres claves apuntan a bandejas fileteadas y el test lo protege.
- Por qué: criterio cumplido en main; la comprobación en pantalla anotada no era posible porque esas claves usan el catálogo de Mercadona.
- Siguiente: FRESCO-1302, descarga de la exportación del perfil.

## 2026-11-28 - FRESCO-1302 cerrada (exportación del perfil con las marcas archivadas)
- Qué: Finalizada con evidencia adjunta; no queda ninguna tarjeta en Merged.
- Por qué: criterio cubierto por pruebas de base de datos y unitarias en verde; sin comprobación en pantalla porque la tabla estaba vacía y la sección se omite.
- Siguiente: promocionar staging a main en el próximo lote; revisar FRESCO-1219 y 1220 en WIP y las tarjetas en Listo.

## 2026-11-28 - FRESCO-1220 cerrada y dos fallos intermitentes de CI arreglados (FRESCO-1219)
- Qué: 1220 Finalizada con evidencia (tanda del 19-11: 4 de 57 rechazos y 6 de 53 descartes frente a 6 de 50 y 7 de 44). PR #1121 en staging (a0bf4321): reintento de la siembra del historial y reserva de los puertos de Supabase en CI, PR Check en verde al primer intento.
- Por qué: dos relanzamientos tenían arreglo a mano; la comparación de 1220 estaba sin escribir.
- Siguiente: FRESCO-1219 sigue en WIP (cierre más temprano 2026-12-11; Bus error del edge runtime sin causa). Promocionar staging a main en el próximo lote.

## 2026-11-30 - Producción en 4219b775: fotos de arcilla, textos corregidos y 15 recetas repetidas fuera
- Qué: `main`, `dev` y `staging` en 4219b775 con `bun run git:promote --yes` (13 commits); despliegue de producción en `success`, `/` y `/login` 200. Entran las dependencias (#1122), el reemplazo de fotos realistas propias (FRESCO-1325, #1123), textos sin tilde y especias inexistentes (FRESCO-1326, #1124), el filtro de recetas duplicadas y la retirada de 15 repetidas (FRESCO-1327, #1125 y #1126). Ya en la base compartida: migraciones 20261130100000 y 20261130120000 aplicadas (639 recetas activas) y 68 imágenes de arcilla nuevas (quedan 3 realistas de IA, 3 de stock y 1 receta sin imagen).
- Por qué: el fundador pidió un catálogo en un solo estilo y poder ampliarlo sin repetir platos.
- Siguiente: mergear #1127 (18 desayunos) y aplicar su migración 20261130150000 junto con sus iconos cuando vuelva la cuota; retest de QAFRESCO-38; FRESCO-1325 y 1326 en Merged sin cerrar; quedan 8 parejas repetidas conocidas (pisto sin decidir).

## 2026-11-30 - FRESCO-1296 cerrada: un producto retirado de Consum responde 404
- Qué: consulta de solo lectura de 39 códigos que estuvieron publicados y 11 actuales; dos retirados (7192735, 7424070) dan 404, que el generador ya trata como desaparecidos; los 37 restantes con 200 siguen en el buscador. Sin cambio de código. Finalizada con la prueba en su comentario.
- Por qué: se temía conservar el precio de un producto retirado con fecha del día. No se ha observado ningún retirado con 200 y `availability` no ha mostrado otro valor, así que sigue sin usarse.
- Siguiente: el segundo arreglo de QAFRESCO-38 (cinco descripciones) está sin aplicar en la base hosted.

## 2026-11-30 - FRESCO-1326, segunda pasada: cinco descripciones sin especias ni hierbas inexistentes
- Qué: PR #1128 en staging (d0c87af6) con todos los checks en verde; migración 20261130140000 aplicada en hosted y verificada: las cinco filas con el texto nuevo, el resto de campos idéntico y solo 4 recetas activas mencionan especias o hierbas.
- Por qué: el retest de QAFRESCO-38 falló porque el segundo brief no se había ejecutado.
- Siguiente: promocionar a main, retest de QAFRESCO-38 y cerrar FRESCO-1326. La migración 20261130150000 de #1127 sigue sin aplicar y su fecha queda después, así que entra en orden.

## 2026-11-30 - Producción en a9d7ca7d con la segunda pasada de FRESCO-1326
- Qué: `main`, `dev` y `staging` en a9d7ca7d con `git:promote --yes` lanzado por el dueño (3 commits); despliegue de producción 8170092804 en `success`, `/` y `/login` 200.
- Por qué: llevar a main el fichero de migración, la semilla y las pruebas de las cinco descripciones ya aplicadas en hosted.
- Siguiente: retest de QAFRESCO-38 y cierre de FRESCO-1326; FRESCO-1325 en Merged sin cerrar; #1127 y sus imágenes esperan cuota.

## 2026-11-30 - FRESCO-1326 Finalizada tras el retest superado de QAFRESCO-38
- Qué: cada criterio de cierre quedó con su evidencia en la tarjeta (retest en base hosted, PR #1124 y #1128 en main); enlazada con FRESCO-861, que había reescrito parte de esas descripciones.
- Por qué: QAFRESCO-38 está Finalizada y el dueño aprobó el cierre.
- Siguiente: FRESCO-1325 en Merged sin cerrar; 10 defectos cerrados (1308 a 1316 y 1319) sin enlace; #1127 y sus imágenes esperan cuota.

## 2026-11-30 - FRESCO-1331 Finalizada y QAFRESCO-39 cerrada
- Qué: diez descripciones de curry dejaron de decir «apta vegana, sin gluten» contra sus etiquetas (PR #1130, 246a22d8); migración 20261130145000 aplicada en hosted y verificada; test nuevo sobre el seed para las afirmaciones de dieta.
- Por qué: las etiquetas se habían retirado en FRESCO-1092 y FRESCO-1118 y el texto seguía afirmándolas; el dueño pidió que la sesión de QA hiciera el arreglo.
- Siguiente: 246a22d8 sin promover a main (la base es compartida, los textos ya cambiaron en producción); #1127 puede aplicarse después; FRESCO-1330 abierta.

## 2026-11-30 - FRESCO-1299 Finalizada: el mapa de datos vuelve a coincidir con el código
- Qué: 17 secciones del mapa de datos actualizadas, nueve figuras redibujadas (las cuatro de la tarjeta y cinco cuyos hechos cambiaron) y `discovery-gaps` sin lo resuelto (PR #1131, f307a52c en staging).
- Por qué: el mapa describía comportamiento ya cambiado; entre otras cosas, los precios de supermercado que ve la persona usuaria salen de los catálogos del repo, no de la base.
- Siguiente: f307a52c sin promover a main (falta mirar en pantalla FRESCO-1328 y 1329); la fecha de revisión del riesgo de Consum (ADR-0037, 2026-11-06) pasó sin revisión; #1127 sigue abierto.

## 2026-11-30 - FRESCO-1328, 1329 y 1330 Finalizadas
- Qué: categoría separada del título y con tilde (PR #1129, bad00782), retest en stack local y captura en staging; cuatro descripciones de boles de coco corregidas (PR #1132, ffeefa2d), migración 20261130146000 aplicada y verificada en hosted.
- Por qué: el dueño pidió retestar la 1328 y la 1329 y arreglar la 1330 desde la sesión de QA, y aprobó los cierres.
- Siguiente: bad00782 y ffeefa2d sin promover a main: producción conserva los defectos de pantalla de 1328 y 1329; #1127 puede aplicar su migración después.

## 2026-11-30 - Release cf858604 en producción
- Qué: main y dev promovidos de a9d7ca7d a cf858604 (despliegue de producción 8173145255 correcto, /login y /api/health 200, PR Check de main verde). Entran FRESCO-1328, 1329, 1330, 1331 y 1299.
- Por qué: staging estaba en verde y el dueño lanzó la promoción.
- Siguiente: FRESCO-1325 en Merged sin cerrar; #1127 y sus imágenes esperan cuota; revisión del riesgo de Consum (ADR-0037) sin fecha.

## 2026-11-30 - FRESCO-1325 Finalizada: 30 fotos realistas sustituidas por arcilla
- Qué: comprobado en la base alojada que las 30 recetas usan su imagen de arcilla (URL 200), las 30 originales siguen en el bucket y no se tocaron desde antes del 2026-11-06. Son 30 de las 32 porque dos recetas están desactivadas.
- Por qué: criterio de cierre cumplido y el dueño aprobó el cierre.
- Siguiente: Bizcocho de yogur, Bocadillo de calamares y Champiñones portobello a la plancha con jengibre siguen con foto realista; #1127 y sus imágenes esperan cuota.

## 2026-11-30 - FRESCO-1332 Finalizada y en producción
- Qué: cada niño menor de 12 cuenta como 0,7 raciones en la lista de la compra y el coste (PR #1133, 9065b54f), promovido con git:promote; función desplegada y despliegue de producción correcto.
- Por qué: QAFRESCO-35; el dueño fijó la regla y aprobó merge, promoción y cierre.
- Siguiente: sin ver una lista generada en hosted por una cuenta real; #1127 sigue abierta.

## 2026-11-30 - FRESCO-1303 Finalizada: Fresco en Bun 1.4.4
- Qué: .bun-version y los workflows en 1.4.4 y los tests que se contaminaban aislados (PR #1134, eb75e33b en staging). La causa principal era restaurar un módulo simulado desde su propio namespace, que volvía a poner el falso.
- Por qué: la plantilla de proyectos nuevos exige 1.4.4 y la suite completa fallaba con esa versión.
- Siguiente: sin promover a main (los workflows programados estrenan 1.4.4 al llegar allí). Vercel sigue instalando con 1.3.14: no regenerar bun.lock desde cero; lo vigila scripts/bun-version.test.ts.

## 2026-11-30 - FRESCO-1334 Finalizada y en producción
- Qué: 86 ingredientes de recetas activas salían en «Otros»; ya tienen pasillo y dos pruebas lo vigilan (PR #1136, 24f65996). Función desplegada y promoción a main con git:promote, que subió también FRESCO-1303 (Bun 1.4.4). Retest en hosted superado.
- Por qué: el mapa de pasillos busca el nombre exacto y no había crecido con el catálogo; el dueño aprobó merge, promoción y cierre.
- Siguiente: la e2e «Con todo comprado la lista ofrece los siguientes pasos» falló una vez en staging y pasó al repetir; FRESCO-1333 sin empezar; con Bun 1.4.4 ya en main, mirar la próxima corrida de los workflows programados.

## 2026-12-01 - FRESCO-1333 Finalizada y en producción
- Qué: el hogar (adultos y niños) se edita desde /profile/preferences y cambiarlo marca como desactualizadas las listas de la semana en curso y siguientes (PR #1137, f56972d2). Migración 20261130160000 aplicada a mano antes de promover; promoción con git:promote a a0400378, que subió también las dos PRs de FRESCO-1286. Retest en fresco-pre superado.
- Por qué: el hogar solo se podía fijar en el onboarding y una lista ya generada quedaba escalada para el hogar anterior; el dueño aprobó merge, migración, promoción y cierre.
- Siguiente: el retest no fue independiente. Sin probar: conservar productos añadidos desde sugerencias y las listas de semanas pasadas en hosted. El aviso promete conservar lo marcado como comprado, pero desmarca si la cantidad crece (diseño de FRESCO-1010); sin ticket.

## 2026-12-01 - FRESCO-1286 Finalizada: Stripe falso y experimentos S1 y S2
- Qué: Stripe falso local, arrancador de la app sin claves reales y escenarios del webhook con la base caída (PRs #1138, #1139 y #1140, df294523). S1 cumplió sus 4 hipótesis y S2a la suya; S2b no: el webhook contesta 200 si la base cae a mitad del tratamiento (FRESCO-1335). #1138 y #1139 ya están en main; #1140 solo en staging.
- Por qué: el pago desde la pantalla y el webhook con la base caída no se podían ejecutar de punta a punta sin un Stripe propio.
- Siguiente: arreglar FRESCO-1335 y repetir webhook-db-drop; decidir si algún experimento entra en el CI. La terminal del dueño exporta STRIPE_WEBHOOK_SECRET_DEV: las herramientas locales no deben leerlo.

## 2026-12-01 - FRESCO-1335: el webhook ya no da por definitivo un error de base vacío

- Qué: PR #1141 fusionada en `staging` (`181b1038`). Un error de base sin mensaje cuenta como pasajero y el webhook contesta `500`; experimento `webhook-db-drop` repetido y anotado.
- Por qué: PostgREST puede contestar `400` con todos los campos vacíos mientras la base se para; el webhook contestaba `200`, Stripe no reintentaba y quien pagaba se quedaba en Free.
- Siguiente: promocionar `staging` a `main` y cerrar la ficha.

## 2026-12-01 - Despliegue 2cca1d18 a producción: FRESCO-1335 y FRESCO-1338 cerradas

- Qué: promoción de 8 commits a `main` y `dev` (despliegue `8194994343`, `/` y `/login` 200). Incluye el webhook de Stripe ante un error de base vacío (1335), `/menu` solo con las comidas del día (1338) y los PR #1143 y #1144 de la otra terminal. Publicadas además 4 imágenes de arcilla.
- Por qué: un pago podía quedarse sin reintento y `/menu` enseñaba una tarjeta vacía.
- Siguiente: imágenes 4, 7 y 13 con cupo nuevo; fusionar #1127, aplicar la migración `20261130150000` y las imágenes de los desayunos.

## 2026-12-01 - Menú más limpio en producción (FRESCO-1339 a 1342)

- Qué: producción en `668ffbfa`. Menú de cuenta alineado y con iconos (#1146); aviso de presupuesto cerrable con icono de información, con una cookie técnica nueva en la política de cookies (#1147); fuera la tarjeta «Ver mi plan semanal» (#1145); menos espacio en `/menu` para que asomen las últimas recetas (#1148). Las cuatro en Finalizada. Un relanzamiento de e2e en `faa08d1f` (Supabase local del runner, anotado en FRESCO-1219). Limpieza: worktrees y ramas fusionadas borrados, y `BasiMontes-patch-1` (quitaba el copyright de UPEX Galaxy de `LICENSE`).
- Por qué: peticiones del owner sobre las pantallas, y dejar el repo ordenado antes de una auditoría.
- Siguiente: auditoría. Quedan abiertos #1127 (18 desayunos, migración `20261201121957` sin aplicar, espera la imagen 13), las imágenes 4, 7 y 13, el enlace que le falta a FRESCO-1330 y el esqueleto de carga de `/menu` sin recapturar.

## 2026-12-01 - Corrección: el aviso de UPEX Galaxy ya estaba fuera de main (FRESCO-1347)

- Qué: la entrada del 2026-12-01 (línea 262) decía que `BasiMontes-patch-1` quitaba el copyright de UPEX Galaxy de `LICENSE`, como si borrar la rama conservara la línea. No era así: el cambio ya estaba en `main` (commit `1cfac440`, edición web directa) cuando se borró la rama. Se restaura la línea 3 de `LICENSE` y un test (`scripts/license-notice.test.ts`) falla si desaparece.
- Por qué: la limpieza no miró `main` antes de borrar. La licencia MIT exige conservar el aviso y el repositorio, público, distribuye código del boilerplate (`cli/`). Hallazgo F1 de las auditorías 12 y 13.
- Siguiente: fusionar el PR a `staging` y promover a `main` en el siguiente lote; la tarjeta pasa a Finalizada cuando `origin/main` lleve las dos líneas.

## 2026-12-01 - Lote de la auditoría 12 y 13 en producción (FRESCO-1347, 1348, 1350, 1351, 1356)

- Qué: aviso de UPEX Galaxy restaurado en `LICENSE` con su test (#1149); `adr:check` avisa de revisiones de ADR vencidas y ADR-0037 con nueva fecha, 2026-12-23 (#1150); las invariantes del asesor de Supabase se comprueban cada semana (#1151); `jira:closure-evidence` ejecuta la consulta del §5 y las ocho tarjetas sin criterio ya lo tienen (#1152); check `spec-compliance` que exige el registro en las PR `feat` y `fix` (#1153). Informes de las auditorías 12 y 13 subidos al repo.
- Por qué: remediación decidida por el owner de las auditorías 12 y 13 (EPIC FRESCO-1343, objetivo 4,73 en la próxima auditoría regular).
- Siguiente: aplicar `spec-compliance` como check obligatorio (`bun run git:checks apply --yes`, con confirmación), lanzar a mano `hosted-advisor-invariants.yml` ya en main y, después, FRESCO-1355, 1354, 1353, 1352, 1349 y 1357; el 2026-12-23, la revisión de Consum (FRESCO-1344).
