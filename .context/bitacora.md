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
- `.context/bitacora-2026-10-26-a-2026-11-11.md` — 50 entradas, 2026-10-26 → 2026-11-11.

---
- `.context/bitacora-2026-11-09-a-2026-11-25.md` — 51 entradas, 2026-11-09 → 2026-11-25.
- `.context/bitacora-2026-11-23-a-2026-12-02.md` — 51 entradas, 2026-11-23 → 2026-12-02.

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

## 2026-12-02 - Disciplina del agente, causa raíz medida y vigilancia de main (FRESCO-1353, 1354, 1355)

- Qué: tres PR fusionadas en `staging`, sin promocionar. #1155: el workflow `main-push-staging-gate.yml` falla y abre una incidencia por SHA cuando un push a `main` no tiene un `PR Check` de `staging` terminado y en verde (la regla vive en `scripts/lib/staging-run.ts`, compartida con `git:promote`). #1156: `jira:closure-evidence` lista los `Error` cerrados sin causa raíz; FRESCO-1300, 1302 y 1337 reciben la suya y 1328, 1329 y 1337 sus capturas adjuntas en Jira. #1157: tres reglas de disciplina en `agent-project.md` (leer el destino antes de decir que algo está protegido, copiar al log o a la PR las desviaciones anotadas en un relevo, revisión de contexto limpio en PR de pagos, migraciones y autenticación). Desviación registrada: las tarjetas de interfaz del 2026-12-01 cargaron solo `frontend-design` en lugar del conjunto de diseño de la regla 14 (`skill-composition-strategy.md` §3.5), por presupuesto de contexto, y la sesión se lo dijo al dueño.
- Por qué: remediación de las auditorías 12 y 13 decidida por el dueño (EPIC FRESCO-1343, objetivo 4,73 en la próxima auditoría regular).
- Siguiente: promocionar el lote a `main` con `git:promote`; después cerrar 1353, 1354 y 1355 con su comentario de cierre (en 1355, comprobar que el workflow nuevo da verde en ese primer push) y seguir con 1352, 1349, 1357, 1345 y 1346.

## 2026-12-02 - Lote de la remediación de las auditorías 12 y 13 en producción (FRESCO-1345, 1346, 1349, 1352 a 1355, 1358, 1360)

- Qué: promoción a `main` y `dev` de 765e3acd (12 commits, gate de `git:promote` en verde, 191 migraciones ya aplicadas, producción en success, workflow nuevo `main-push-staging-gate.yml` en success en su primer push). Nueve tarjetas a Finalizada con su comentario de cierre: el vigilante de pushes a `main` sin PR Check de staging (1355), `jira:closure-evidence` con la causa raíz (1354), las reglas de disciplina del agente (1353), glosario y mapas al día con `context:stale` en 0 (1352), la revisión independiente de #1141, #1137 y #1133 con el registro de las otras 16 PR (1349), el esqueleto de `/menu` (1345), la coma del aviso de presupuesto (1346), el refresco de la lista que ya no borra un cambio concurrente, con su función Edge desplegada (1358), y el test que ata las dos copias de `householdServings` (1360). `jira:closure-evidence` en 0.
- Por qué: remediación decidida por el dueño (EPIC FRESCO-1343, objetivo 4,73 en la próxima auditoría regular). Dos errores míos corregidos en el camino: el ejemplo de criterio de la 1358 no detectaba la carrera por el `coalesce` de los disparadores, y 1345 y 1346 se cerraron sin enlace `Relates` y se enlazaron al saltar `jira:closure-evidence`.
- Siguiente: FRESCO-1359 espera la decisión del dueño sobre el texto del aviso del hogar («menú» o «lista y gasto»); FRESCO-1357 necesita la fila de caos de la semana de la auditoría ordinaria (~2026-12-23) con la pila local arrancada; FRESCO-1344, revisión de Consum el 2026-12-23. La épica 1343 se cierra cuando esas tres lo hagan.

## 2026-12-02 - Épica FRESCO-1367 de la auditoría 14 y FRESCO-1368 Finalizada: la regla de revisión en contexto limpio ya tiene comprobación

- Qué: la auditoría 14 (4,53/5) abrió la épica FRESCO-1367 con una tarjeta por hallazgo (FRESCO-1368 a 1379). FRESCO-1368 fusionada en `staging` (#1167, `8624b3ad`): `spec-compliance` exige `Review: clean-context (<revisor>): <veredicto>` a cualquier PR que toque pagos, migraciones o autenticación (lista `CLEAN_CONTEXT_PATHS` en `scripts/check-pr-spec-compliance.ts`, ampliada con 9 ficheros respecto a los ejemplos de la regla), y una línea `Review:` a todo `feat` y `fix`. Probado con la PR #1168 sobre `supabase/migrations/` (cerrada sin fusionar): falló sin la marca y pasó con ella. FRESCO-1379, la sesión de navegador `rep` que dejó la auditoría 13 abierta, cerrada tras comprobar que `playwright-cli` liga cada sesión a la carpeta donde se abre.
- Por qué: hallazgo F1 (MEDIUM) de la auditoría 14. Una regla sin comprobación se incumple: el registro de la etapa 3 faltó en 19 PR seguidas y se cumplió 12 de 12 al existir una. Revisión independiente con subagente: 13 hallazgos, 10 adoptados y 3 descartados con motivo, en la descripción de la PR.
- Siguiente: la primera ejecución del check sobre #1168 falló sin mensaje en el listado de ficheros y pasó al relanzar; sin causa raíz, ahora reintenta 3 veces y escribe el error en el log (si reaparece, mirar ese log). Abiertas: FRESCO-1369 (decisión del dueño sobre `mailpit`), 1370 a 1378. Sin promocionar a `main`.

## 2026-12-02 - Lotes 2 y 3 de la remediación de la auditoría 14 (FRESCO-1369, 1370, 1371, 1373, 1374, 1375, 1377)

- Qué: en `staging`, sin promocionar. #1169 (FRESCO-1375): lint a 0 avisos, `INSTALLER.md` con `db:types` y `cli/lib/updater-settings.test.ts` en `updater.protected_paths`. #1170 (FRESCO-1369, opción A del dueño): CI excluye `mailpit`, el nombre real del contenedor de correo (con `inbucket` no excluía nada desde el CLI 2.109.1); el aviso `not valid to exclude` ya no sale en los logs. Documentación directa: mapas HTML en el glosario y en `agent-project.md` (FRESCO-1371), el LCP como comprobación fija de cada auditoría con una primera medición de 768 ms de mediana (FRESCO-1374), y la nota de caos con `generar-menu` (FRESCO-1373). Solo Jira: tres épicas cerradas, FRESCO-911 a `Aplazada` (FRESCO-1370) y la ventana de FRESCO-1219 fijada del 2026-12-01 al 2026-12-15 (FRESCO-1377).
- Por qué: remediación de la auditoría 14 (épica FRESCO-1367, una tarjeta por hallazgo). Con la pila local arrancada de cero, la lentitud de `flows` del 2026-12-02 resultó ser el estado del runtime de Edge, no los commits de `generate-shopping-list` que sospechaba la nota. Un fallo mío de script movió tres épicas antes de publicar sus comentarios; quedó corregido y escrito en la tarjeta.
- Siguiente: promocionar `staging` a `main` con `git:promote` (cierra FRESCO-1371, 1373, 1374 y 1378); FRESCO-1376 (`AGENTS.md` 23,5 KB, recortar `§2` y `§3`, pendiente de confirmar con el dueño); FRESCO-1372 (fila de evidencia de defectos y 4 capturas); el 2026-12-15 medir la tasa de relanzamientos de FRESCO-1219; la próxima fila de caos, con una ejecución en frío y tres en caliente, hacia el 2026-12-23.

## 2026-12-03 - Auditoría 14: lote promocionado a main y excepción de la puerta
- Qué: `staging` promocionado a `dev` y `main` al SHA `4c58a32a` con `bun run git:promote --yes`; el lote cierra FRESCO-1371, 1373, 1374, 1376 y 1378 (Finalizada) y lleva el check de revisión de contexto limpio (FRESCO-1368). FRESCO-1376 recorta `AGENTS.md` de 23531 a 17929 bytes y el dueño decide por escrito revisar el objetivo de 16384. FRESCO-1380 añade `ACCEPTED_WITHOUT_PR` a la puerta (PR #1174) y la retira en el PR #1175.
- Por qué: la puerta rechazó `58c2fdc7` (FRESCO-1371): sin `(#PR)` y editaba `.agents/instructions/agent-project.md`, que no cuenta como docs. Era un desvío de la regla del PR para secciones de instrucciones, empujado directo a `staging` por la política `docs_changes`; no se podía dar PR sin reescribir historia empujada, así que el dueño aceptó ese SHA por nombre.
- Siguiente: fusionar #1175 y promocionarlo en el próximo lote; el siguiente cambio a una sección de `.agents/instructions/` o a un `SKILL.md` va por PR, no directo a `staging`; FRESCO-1380 pasa a Finalizada con esa promoción y cierra la épica FRESCO-1367.

## 2026-12-03 - FRESCO-1385: tiempo máximo de cocina en el onboarding y en el perfil
- Qué: el onboarding (paso 3) pregunta cuánto tiempo se quiere cocinar un día entre semana (15, 30, 45 min o sin límite, por defecto 30) y `/profile/preferences` lo edita para Free y Pro. Mergeada en `staging` con la PR #1178 (`4c0c3e61`). Validada en local con `playwright-cli` (360 px, teclado, recarga, guardado en base) y con CI en verde. Épica nueva FRESCO-1384 (aprendizajes de la competencia), con FRESCO-1386 (texto del banner de avisos) aún sin hacer.
- Por qué: el generador ya filtraba recetas por `tiempo_total_min` contra `tiempo_max_semana_min` y `tiempo_max_finde_min`, pero nadie podía cambiarlos; todos tenían 30 y 60. Sale del análisis de capturas de Measy, Nom, Herbi y Cherrypick anotadas en FRESCO-1117.
- Siguiente: hacer FRESCO-1386; promoción de `staging` a `main` en lote con `bun run git:promote`; reintentar el lote de imágenes de Cloudflare cuando vuelva la cuota (la prueba de hoy dio 429 / 4006).

## 2026-12-06 - Iconos de arcilla completos y 18 desayunos publicados (FRESCO-1245, FRESCO-1327)
- Qué: con la cuota de Cloudflare, icono de arcilla aplicado y comprobado en destino (URL en la base, 200 y sha1 idéntico) a buñuelos de manzana, berenjenas asadas con sésamo y limón (era la última foto de Unsplash), galletas de avena y plátano y arepa de huevo (la única receta activa sin foto). FRESCO-1245 a Finalizada. PR #1127 (FRESCO-1327) puesta al día con `staging`, con la sección `## Spec compliance` y una revisión de contexto limpio por una sesión que no escribió el diff, y mergeada (`5d3d7323`). Migración `20261201121957` aplicada a mano con `supabase db push --linked` y los 18 iconos de desayuno aplicados y comprobados. Base tras aplicar: 657 activas, 0 sin foto y 0 con foto externa.
- Por qué: terminar el paso del catálogo al estilo arcilla y publicar la primera tanda de desayunos veganos sin gluten, el perfil con menos desayunos, en una sola pasada como decidió el dueño el 2026-12-01. La PR fallaba `spec-compliance` porque se abrió antes de que esa comprobación fuera obligatoria.
- Siguiente: promocionar `staging` a `main` con `bun run git:promote` (la migración ya consta como aplicada en la base y no se repetirá); decidir el cierre de FRESCO-1327, cuyos tres criterios de cierre se cumplen; las arepas salen redondeadas por el estilo arcilla y pedirlas "más planas" no funcionó.

## 2026-12-06 - FRESCO-1386: el banner de avisos dice que llega como mucho uno a la semana
- Qué: el banner de permiso de `/menu` dice ahora "Te avisamos como mucho una vez a la semana, el domingo por la tarde, si aún no has planificado tu menú de la semana siguiente." (texto elegido por el dueño). Mergeada en `staging` con la PR #1179 (`a5d13087`), CI en verde y función redesplegada por la puerta de deriva. Validada en navegador sobre la pila local. La revisión independiente aprobó y abrió FRESCO-1387 (TTL, `topic` y `tag` para que un dispositivo sin conexión no reciba avisos acumulados).
- Por qué: quien duda antes de conceder el permiso necesita saber cuántos avisos llegan. El texto sale del comportamiento real: el único emisor es `send-weekly-reengagement-push` (cron `0 18 * * 0`, comprobado en vivo en `cron.job`), que solo avisa a quien no tiene menú para la semana ISO siguiente.
- Siguiente: promocionar a `main` en lote con `bun run git:promote` (lleva también #1127 y su bitácora); FRESCO-1387 en el backlog de la épica FRESCO-1384; el texto del perfil sigue siendo más vago y alinearlo es decisión del dueño.

## 2026-12-06 - FRESCO-1388: Fresco propone instalarse al final del recorrido y desde Configuración
- Qué: una sexta parada del recorrido ("Añade Fresco a tu pantalla de inicio", con "Instalar" y "Ahora no") y una fila "Instalar la app" en el modal Configuración de `/profile`. Hay cinco estados: con oferta del navegador, iPhone (explica el gesto de Compartir), ya instalada, Firefox de escritorio ("no permite instalar") y desconocido, que no muestra fila ni parada. La oferta se captura en cualquier página desde el layout raíz. Mergeada en `staging` con la PR #1180 (`36aca8a1`), CI en verde y validada en navegador sobre la pila local. Sin mockup, por decisión del dueño (§5-AF). Ver más abajo lo que corrigió la revisión independiente.
- Por qué: Fresco ya era instalable, pero nunca lo proponía, y Safari de iPhone no lo propone por su cuenta. La revisión independiente encontró que Chrome solo ofrece instalar tras un rato de uso: antes de eso, Configuración le decía que su navegador no podía instalar, lo cual era falso. También encontró que la oferta se perdía si llegaba en el login o el onboarding, y que el botón se quedaba muerto tras usarlo. Las tres cosas están corregidas en la misma PR.
- Siguiente: QA del dueño en un Chrome Android y un Safari iPhone reales tras la promoción, porque Playwright headless no puede llegar a la parada; FRESCO-1391 (el recorrido automático se queda sin tarjeta visible si la cuenta no tiene menú); FRESCO-1390 (evaluar el flujo de skills de aiforui.dev/polish); promoción en lote a `main`.

## 2026-12-06 - FRESCO-1392: avisos por correo con interruptor en el perfil y baja sin sesión
- Qué: fila "Avisos por correo" en la tarjeta Notificaciones de `/profile`, apagada por defecto, que guarda en el servidor el consentimiento con fecha y versión del texto (`user_consents`), más la página pública `/baja-avisos` que da de baja con un token y sin iniciar sesión (dos pasos, para que los escáneres de correo no den de baja solos). Entregada en tres PR apiladas a `staging`: #1181 base de datos (`8dbca52b`, ya en `main`), #1182 rutas (`de295ef4`) y #1183 pantallas (`846e8f38`). La migración se aplicó a mano en la base compartida antes de promocionar, con el OK del dueño. CI, despliegue y funciones edge de staging en verde. Jira en Merged con el comentario de cierre.
- Por qué: las historias de FRESCO-1389 que envíen correos necesitan antes un consentimiento explícito y una baja sin fricción. La revisión con contexto limpio encontró un bloqueante: `/baja-avisos` importaba un texto de un módulo `'use client'`, y en servidor eso llega como referencia y no como el texto. Se arregló moviéndolo a `lib/legal/notice-emails.ts`. De paso se arreglaron dos tests inestables de la lista de la compra (FRESCO-1219); uno de ellos marcaba como favorita una receta inactiva del seed.
- Siguiente: promocionar #1182 y #1183 a `main` en lote con `bun run git:promote`; revisión legal del texto nuevo de privacidad antes de publicarlo; añadir el proveedor de envío a la lista de proveedores de la política en las historias de FRESCO-1389 que envíen correos.

## 2026-12-07 - FRESCO-1395: punto de la campana para recetas nuevas que encajan con la dieta
- Qué: la campana de `/menu` enciende su punto cuando se ha publicado una receta que encaja con la dieta y las alergias de la persona desde la última vez que abrió el Centro de Avisos, y abrir `/notifications` lo apaga hasta el siguiente lote. Sin push, sin correo y sin contador. Columna `user_profiles.aviso_recetas_visto_at` y función `has_unseen_new_recipes()` (SECURITY INVOKER, filtra con `get_filtered_recipes`, ADR-0001). PR #1184, squash `2046417e` en `staging`. Migración aplicada a mano en la base compartida con el OK del dueño y comprobada en destino. CI, Drift checks y funciones edge de staging en verde. Jira en Merged con el comentario de cierre.
- Por qué: es la parte de "recetas nuevas" del epic FRESCO-1389, la única sin coste de envío. La revisión con contexto limpio no encontró bloqueantes; se arreglaron tres de sus siete hallazgos (no marcar la visita si falla la lectura de recomendaciones, tests negativos independientes del lote y tests de base de datos sin orden). El primer Drift check de staging falló porque arrancó antes de aplicar la migración; relanzado, en verde.
- Siguiente: promoción en lote a `main` con `bun run git:promote`; FRESCO-1393 (correo del lunes), con el PR 1 de base de datos corregido tras su revisión y pendiente de abrir.

## 2026-12-07 - FRESCO-1393 correo del lunes si no abres Fresco tras el push (Merged)
- Qué: cuatro PRs apilados contra staging (#1186 registro de visitas y avisos, #1187 proxy y función del domingo, #1188 plantilla, envío y ruta, #1189 programación del lunes 18:00/18:20/18:40 UTC, monitor, privacidad, exportación y diseño). Migración 20261207161126 aplicada en la base compartida y verificada en cron.job.
- Por qué: que quien no abre Fresco tras el push del domingo reciba un correo (como mucho uno a la semana) sin escribir a nadie dos veces ni sin permiso. Dos revisiones independientes: cambios en 2b (ECONNECTION no es rechazo seguro, timeouts SMTP, un solo aviso a Sentry, solo producción) y 10 menores en 3 (limpieza en la propia programación, exportación del registro, texto de privacidad en el sitio correcto).
- Siguiente: promocionar a main antes del lunes 14 18:00 UTC (si no, mover JOB_MONITORED_SINCE de monday-plan-email); comprobar filas push de 2026-W51 tras el domingo 13 y el heartbeat tras el lunes 14; mapas de negocio desactualizados (context:stale); Finalizada tras producción.

## 2026-12-08 - FRESCO-1394 correo al quinto día sin entrar en Fresco (Merged)
- Qué: cuatro PRs apilados contra staging (#1191 base de datos: aviso `inactive_5d` y `get_inactive_user_email_recipients()`; #1192 pase de envío compartido con el correo del lunes, sin cambio de comportamiento; #1193 plantilla, envoltorio y ruta `/api/cron/inactive-user-email`; #1194 cron diario 19:00/19:20/19:40 UTC, monitor de latido, frase de privacidad, observabilidad y diseño §5-AJ). Migraciones 20261208104002 y 20261208112808 aplicadas en la base compartida y verificadas en destino (registro, restricción, permisos de la función y `cron.job`).
- Por qué: que quien lleva cinco días sin abrir Fresco y tiene los avisos por correo activos reciba un correo, una vez por ausencia, dentro del mismo tope de un correo de avisos a la semana y sin escribir a nadie sin permiso. «Un correo por ausencia» no necesita cláusula propia: la ventana (días 5 a 11) dura lo mismo que el tope, y una mutación demostró que la cláusula explícita era código muerto. Dos revisiones de contexto limpio (PR 1 y PR 4, ambas aprobadas): el test de invitado escribía el perfil con un rol sin permiso y pasaba por otra razón, el comentario del tope semanal prometía más de lo que cumple, y la condición de correo confirmado no se puede aislar en local. Desviación de proceso: usé la CLI de supabase antes de cargar la skill /supabase; las pruebas de BD locales corrieron con un bunfig sin precarga por el conflicto happy-dom/Bun 1.4.4.
- Siguiente: promoción en lote a `main` con `bun run git:promote` (si cae después del 14-12 20:00 UTC, mover `JOB_MONITORED_SINCE` de `inactive-user-email`); comprobar el heartbeat tras el primer envío; probar el correo real con una cuenta propia con avisos activos; Finalizada tras producción. Pendientes heredados: comprobar el push del domingo 13 y el primer correo del lunes 14 y cerrar FRESCO-1393/1392/1395; mapas de negocio desactualizados (`context:stale`) como ticket aparte; este commit y el anterior de la bitácora van con el siguiente push.

## 2026-12-08 - FRESCO-1397 aviso «Hacer la compra» al día siguiente de crear el menú (Merged)
- Qué: cuatro PRs apilados contra staging (#1195 base de datos: `get_shopping_notice()`, `get_shopping_reminder_email_recipients()`, `primer_tachado_at` con disparador y `aviso_compra_descartado_semana`; #1196 tarjeta «Hacer la compra» en el centro de avisos, punto de la campana, cierre por semana y `/shopping-list?semana=`; #1197 plantilla, envoltorio y ruta `/api/cron/shopping-list-email`, con `buttonPath` en el pase compartido para que el botón abra la lista y no `/menu`; #1198 cron diario 20:00/20:20/20:40 UTC, monitor, frase de privacidad, observabilidad y diseño §5-AK). Migraciones 20261208134500 y 20261208150000 aplicadas en la base compartida y verificadas en destino (`cron.job` incluido).
- Por qué: que quien creó su menú ayer y no ha tachado nada vea el aviso en la app y, con avisos por correo activos, reciba un correo dentro del mismo tope semanal. «Nada tachado» no se podía leer de la lista, porque «Compra realizada» borra lo tachado: de ahí la fecha del primer tachado fijada por disparador, que la revisión de PR 1 obligó a hacer sensible también a `old.items`. La revisión de PR 4 detectó que la frase de privacidad ataba esos datos a tener el correo activo cuando se guardan en todas las cuentas; el dueño aprobó la versión corregida. El primer Drift check de staging falló por arrancar antes de aplicar la migración; relanzado, en verde. Gotcha: `supabase db push` imprime un error SSL de pg-delta y aun así aplica; se verificó en destino y no por el recibo.
- Siguiente: promoción en lote a `main` con `bun run git:promote` (si cae después del 14-12 20:00 UTC, mover `JOB_MONITORED_SINCE` de `shopping-list-email`); comprobar el heartbeat y probar el correo real con una cuenta propia con avisos activos; Finalizada tras producción. Quedan de la épica FRESCO-1398, 1399 y 1396.

## 2026-12-08 - FRESCO-1398 aviso «Platos sin marcar» de la semana anterior (Merged)
- Qué: tres PRs apilados contra staging (#1199 base de datos: `get_unmarked_dishes_notice()` y `user_profiles.aviso_platos_descartado_semana`, aplicados a la base compartida; #1200 la tarjeta «Platos sin marcar» en el Centro de Avisos con enlace a `/calendar?semana=`, el punto de la campana y cuatro escenarios e2e; #1201 la campana también en `/menu` sin menú esta semana). El aviso cuenta los platos de la semana anterior (hora de Madrid) con receta que no están cocinados ni descartados (`pendiente` o `sustituida`), se ve toda la semana en curso y se cierra por semana.
- Por qué: el 64 % de los platos de semanas pasadas estaba sin marcar y marcar es lo que alimenta el aprendizaje de los menús. Marcar en una semana ya terminada ya se podía (solo se bloquea cambiar una marca hecha), lo confirma un escenario e2e que marca desde el calendario de la semana pasada. Al probarlo salió que `/menu` sin menú esta semana no tenía campana, justo el lunes en que el aviso importa: el dueño pidió añadirla (#1201). Una marca se confirma a los 5 s (ventana de deshacer), así que la tarjeta desaparece unos segundos después del último clic.
- Siguiente: promoción en lote a `main` con `bun run git:promote`; el aviso se ve ya con la base de datos compartida, sin tareas programadas ni correo. Quedan FRESCO-1399 y FRESCO-1396 del epic FRESCO-1389.

## 2026-12-08 - FRESCO-1399 resumen mensual «Wrapped» y su aviso del día 1 (Merged)
- Qué: tres PRs apilados contra staging (#1202 base de datos: `get_monthly_summary()`, `get_monthly_summary_notice()` y `user_profiles.resumen_mensual_abierto_mes`, aplicada a la base compartida; #1204 la pantalla `/resumen?mes=YYYY-MM` con los seis bloques de datos, los bloques sin datos suficientes ocultos y el marcador de «abierto» desde el cliente; #1205 la tarjeta «Resumen de noviembre» en el Centro de Avisos sin botón de cerrar, el punto de la campana, la variable `MONTHLY_SUMMARY_FROM` y tres escenarios e2e `@resumen-mensual`). Una semana cuenta para el mes de su lunes; un plato planificado es un hueco con receta y estado distinto de `excluida`; el gasto sale solo de `meal_plans.coste_estimado`.
- Por qué: dar a cada persona una mirada al mes que acaba, sin inventar cifras: un bloque sin datos se oculta y nunca muestra «0». El aviso sale el día 1 y dura hasta que se abre el resumen. No hay resumen retroactivo: el primero es el de diciembre, anunciado desde 2027-01-01 (suelo `2026-12`, que `.env.ci` baja a `2000-01` para el e2e). La revisión de #1204 destapó que `get_monthly_summary` devuelve una semana por cada `meal_plans` aunque no tenga platos: la pantalla cuenta semanas por platos planificados y un mes sin ninguno da 404. Caso raro aceptado con el dueño: un mes con menús vacíos puede dar aviso y luego 404; apretar la función pide migración y revisión de contexto limpio. Trampa de fechas: el escenario viejo de 1398 («Laura cierra el aviso de platos sin marcar») falló en CI porque «la semana pasada» caía en el mes anterior (lunes 30-11) y, con el suelo bajado, el aviso del resumen encendía la campana; el sembrado marca ahora abierto el resumen del mes pasado.
- Siguiente: promoción en lote a `main` con `bun run git:promote` junto a 1394/1397/1398 (si cae después del 14-12 20:00 UTC, mover `JOB_MONITORED_SINCE`); si la publicación se pasa del 2027-01-01, subir el suelo por defecto antes de promover; el primer aviso real sale el 2027-01-01; Finalizada tras producción. Quedan de la épica FRESCO-1389 solo FRESCO-1396 (Stripe, prueba) y verificar el push del domingo 13 y los correos del lunes 14 para cerrar 1393/1392/1395.

## 2026-12-08 - Promoción a producción de 1394/1397/1398/1399 y cierre de 1398 y 1399 (Deployed)
- Qué: `bun run git:promote --yes` llevó `76882f70` a `dev` y `main` (19 commits, 202 migraciones ya aplicadas en la base compartida); Vercel muestra el despliegue de `Production` en `Ready` y GitHub en `success`. FRESCO-1398 y FRESCO-1399 pasan a Finalizada (esta con 16 escenarios nuevos del contenido del resumen en su criterio de cierre, mapeados a tests en un comentario). FRESCO-1394 y 1397 quedan abiertas: el cron `inactive-user-email` corrió a las 19:00 y a las 19:20 UTC y el servidor respondió `200` con `recipients: 0, sent: 0`, o sea, la ruta funciona de extremo a extremo pero nadie cumplía la condición, así que no hay un envío real que ver. FRESCO-1396: el ajuste de Stripe está activado en modo de prueba, sin precio visible (no es prueba de que sea gratis), y el dueño creó un cliente de prueba con su correo y una tarjeta que caduca en 01/27; no hay forma documentada de forzar el correo.
- Por qué: cerrar solo lo que la evidencia sostiene: el cierre de 1398/1399 se apoya en e2e y tests unitarios en verde más el despliegue verificado, sin prueba a mano con una cuenta real en producción (queda dicho en los comentarios de Jira). Los correos de 1394 y 1397 se cierran con un envío real, no con un `200` de la ruta. Gotcha de la sesión: «succeeded» en `cron.job_run_details` solo dice que la petición salió; el resultado está en `net._http_response`. El inicio de sesión de Stripe por correo nunca llegó al navegador que abrí; el dueño usó el suyo y yo solo guié, sin conectarme a su navegador personal.
- Siguiente: comprobar con la misma consulta el cron de `shopping-list-email` (20:00 UTC) y los de mañana; leer el correo de Stripe (asunto, idioma, remitente) y comentarlo en 1396, que no se cierra sin activarlo también en real (decisión del dueño); verificar el push del domingo 13 y los correos del lunes 14 para cerrar 1392, 1393 y 1395; el commit de la bitácora `c9f220d1` ya está en `staging`, entrará en `main` con la próxima promoción. Mapas de negocio desactualizados: ticket aparte.

## 2026-12-14 - FRESCO-1402: mapas de negocio al día y promoción a main
- Qué: los tres mapas (datos, funcionalidades, API) se refrescaron por secciones con diff aprobado, el README enlaza la guía de marca y el vídeo, y #1212 se promocionó a `main` (`f76a05fd`). Con #1206 ya en `main`, `dependency-audit` volvió a verde y cerró #1190; `map-staleness` cerró #1135.
- Por qué: los dos avisos semanales llevaban rojos desde el 7 dic. El audit estaba arreglado en `staging` pero no en `main`, y los mapas iban por detrás de `app/` y `supabase/functions/`.
- Siguiente: redibujar las figuras SVG de los mapas con `diagram-design`, y aplicar las propuestas pendientes para `references/gotchas.md` y `## Rules` de cada mapa (están en el resumen de diferencias de la sesión).

## 2026-12-14 - Figuras de los mapas de negocio, español de las figuras y seguimientos de QA
- Qué: FRESCO-1403 redibujó las figuras desfasadas de los tres mapas (funcionalidades, API y datos) y dibujó las dos nuevas de los avisos por correo. FRESCO-1407 añadió un interruptor EN/ES que traduce solo las figuras, con la salida de `context:map` idéntica byte a byte. FRESCO-1408 anotó gotchas y reglas medidos en los skills de funcionalidades y de API. FRESCO-1400 se cerró con la auditoría de dependencias limpia sobre `main`. FRESCO-1404 (alérgenos) se reprodujo en local y se cerró como falso positivo (`working_as_designed`). En `fresco-qa`, QAFRESCO-40 añadió el aviso del nocturno y QAFRESCO-41 el caso UI-TC-17-4, ambos con evidencia de CI.
- Por qué: el refresco de los mapas (FRESCO-1402) dejó las figuras sin tocar y afirmaciones del mapa que ya no eran ciertas. El informe de QA se diagnosticó contra una premisa inventada por el generador (alérgenos escritos a mano en el test), no contra el producto. El español de las figuras ayuda a quien mira el mapa sin leerlo entero; traducir la prosa se descartó por el coste de mantenerla.
- Siguiente: FRESCO-1405 y FRESCO-1406 (generador que lee los alérgenos del perfil y diagnóstico que verifica premisas, en Agentic-QA-System). Revisar el interruptor en tema oscuro, impresión, Firefox y Safari, que no se probaron. Primera auditoría de dependencias programada tras el arreglo: lunes 2026-12-21. PRs de Dependabot 1209, 1210 (un check fallando) y 1211 sin mergear.

## 2026-12-14 - Promotion d1aae5ce to main; stripe 23.3.0 and the Merged cards closed
- Qué: staging promoted to main and dev as d1aae5ce (4 commits: stripe 23.3.0 #1216, Dependabot group of 14 #1217, map EN/ES toggle #1215, log). Finalizada: FRESCO-1409, 1407, 1392, 1395, 1385, 1386, 1388 (the last one from a local browser run of the 6 install scenarios).
- Por qué: batch promotion once PR Check and the Edge functions deploy were green on the staging SHA; closure criteria read and checked at the destination before each card moved.
- Siguiente: FRESCO-1366 (14 quiet days, due 2026-12-16), 1382/1383 (owner decision on the instructions audit), 1393/1394/1397 (real notice email), 1401 (first Dependabot postcss bump) stay in Merged.
