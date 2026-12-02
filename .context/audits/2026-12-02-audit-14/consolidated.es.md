# Auditoría 14 - pasada de madurez del proyecto (agentic-audit, subject=dev, lens=internal)

Fecha: 2026-12-02. Objetivo: este repositorio en `9cea0e6a` (`main`, `staging` y `dev` igualadas, comprobado con `git ls-remote` antes de medir; no entró ningún commit durante la pasada). Rúbrica: `agentic-audit v1`, `references/rubric-dev.md`, la misma copia local de la skill que en las auditorías 9 a 13 (fichero fechado el 2026-11-22). Modelo: `claude-opus-5-5`, esfuerzo `max`, ambos leídos del registro de esta sesión (todos los campos de modelo dicen `claude-opus-5-5`, 509 entradas; todos los de esfuerzo dicen `max`, 506 entradas); ejecutada en línea, sin subagentes. Reauditoría de la auditoría 13 (2026-12-01, `857a0f1f`, 4,25/5) y de la 11 (2026-11-24, `3809de78`, 4,47/5), tras la épica de remediación FRESCO-1343.

## 0. Qué es esta pasada y qué no es

El mismo alcance que las auditorías 9 a 13: madurez del proceso frente a la arquitectura agentic-dev, en seis ejes. No es una auditoría de seguridad, pagos, alérgenos ni privacidad, aunque se ha vuelto a leer el asesor de seguridad de Supabase alojado y sus consultas invariantes.

**Por qué existe esta pasada.** Las auditorías 12 y 13 encontraron los mismos problemas en `857a0f1f`. El dueño abrió la épica de remediación FRESCO-1343 con un objetivo de 4,73 y la ha cerrado hoy. Esta pasada mide el repositorio después de esa remediación, para que sus notas se puedan comparar con las de la auditoría 13 (mismo modelo, mismo esfuerzo) y la 11, y para juzgar cada uno de los doce hallazgos de las auditorías 12 y 13 como cerrado, abierto o empeorado (sección 3).

**Cadencia.** Pasada adelantada por decisión expresa del dueño (2026-12-02), no la mensual ordinaria de `audit-process.md` §1. El §2 la permite porque la épica de remediación anterior está cerrada: FRESCO-1343 está en `Finalizada` (cerrada el 2026-12-02 a las 17:13 CET) y sus 19 hijas, de FRESCO-1347 a FRESCO-1365, están 19 de 19 en `Finalizada` (Jira, leído hoy). FRESCO-1344, la revisión de Consum con fecha 2026-12-23, nunca fue hija suya (su padre es FRESCO-332). Esta pasada no reinicia el reloj del §1: la siguiente pasada ordinaria sigue cayendo hacia el 2026-12-23. La ventana tiene 28 commits de primer padre, de `7fb28d08` (2026-12-01 22:37 CET) a `9cea0e6a` (2026-12-02 15:56 CET), y 18 PR fusionadas (de la #1149 a la #1166), todas en `staging`.

**Orden a ciegas.** Antes de puntuar, esta pasada había visto: las dos líneas del índice de memoria de la sesión sobre las auditorías 12 y 13 (4,35 y 4,25, los hallazgos de la licencia y del registro de revisión, la épica FRESCO-1343 y cuáles de sus hijas seguían abiertas la mañana del 2026-12-02); la vista previa de Engram que se inyecta al arrancar la sesión, que da las seis notas por eje de la auditoría 13 (línea 10 del registro de la sesión); el brief; y las 19 hijas de FRESCO-1343 con los artefactos que dejaron en el repositorio, cuyos títulos nombran el hallazgo que remedia cada una (por ejemplo `scripts/license-notice.test.ts` para FRESCO-1347, la cabecera de `pr-spec-compliance.yml` para FRESCO-1348, el historial aceptado de la ventana de F3 en `audit-process.md`). No se abrieron las carpetas de las auditorías 12 y 13 ni las observaciones completas de Engram. Las seis notas quedaron escritas en un fichero de trabajo a las 16:43:56 UTC (17:43 CET), antes de abrir el informe de la auditoría 13; la sección 8 nombra cada cambio posterior.

**Conflicto de interés.** El auditor es de la misma familia de agentes que escribió este repositorio, y la remediación que se mide la escribieron agentes. 27 de los 28 commits de primer padre de la ventana llevan los trailers `Worktree:` y `Session:` de sesiones de agente (la cadena `fresco-audit-12-handoff-01` a `-03`); el 28.º, `c0f6ebeb`, es el refresco semanal de Mercadona que abre un workflow (#1154). Ninguno se escribió en esta sesión. Hay que pesar los ejes 3 y 6 con eso en mente.

**Límites que fija el brief.** Solo lectura sobre el repositorio; los únicos ficheros escritos están en esta carpeta. Ningún inicio de sesión en un entorno desplegado; ni servidor de desarrollo local ni pila local de Supabase, así que el ejercicio de caos se juzga por su fila del registro; superficie en vivo solo en `fresco-pre`.

## 1. Notas

| # | Eje | Auditoría 14 | Auditoría 13 | Δ | Auditoría 11 | Δ | Por qué se movió |
|---|---|---|---|---|---|---|---|
| 1 | Fundamentos | **4,5** | 3,8 | +0,7 | 4,4 | +0,1 | El aviso del boilerplate ha vuelto a `LICENSE` con una prueba (A13-F1), el riesgo de Consum tiene una fecha de revisión que vigila `adr:check` (A13-F2), el glosario y el mapa de datos se han puesto al día con el producto (A13-F7) y `context:stale` da 0 avisos. En contra: los mapas en markdown sustituidos se siguen nombrando como vigentes, y una PR de funcionalidad escribió solo en uno de ellos (F4) |
| 2 | Backlog | **4,3** | 4,0 | +0,3 | 4,2 | +0,1 | Las dos consultas que deben dar 0 dan 0, y `jira:closure-evidence` ejecuta ya la del §5 y comprueba las causas raíz (A13-F4, A13-F8 en parte); los dos defectos conocidos tienen tarjeta y arreglo (A13-F6). En contra: 4 defectos de pantalla cerrados sin captura (F5); tres épicas terminadas que siguen abiertas y una tarjeta lista dentro de la épica aparcada (F3) |
| 3 | Trazabilidad | **4,8** | 4,6 | +0,2 | 4,7 | +0,1 | 28 de 28 commits de primer padre convencionales y con clave, 18 de 18 commits de código por PR, 8 de 8 pushes a `main` desde el 2026-12-01 con un SHA que tenía el `PR Check` de staging en verde, y un workflow comprueba ya cada push a `main` (A13-F9). Queda: un push a mano se detecta después, no se bloquea (divergencia aceptada) |
| 4 | Arquitectura | **4,6** | 4,5 | +0,1 | 4,5 | +0,1 | Los invariantes de los avisos aceptados vuelven a no devolver filas (A13-F5); 498 ficheros sin ciclos; `knip` limpio; 191 migraciones, con la misma última que el registro alojado. Pequeños descuentos: 114 valores arbitrarios de Tailwind y un hex en crudo dentro de un `color-mix` (`components/shopping-list/receipt-ticket.tsx:91`) |
| 5 | Verificación | **4,7** | 4,7 | 0 | 4,6 | +0,1 | 8058 pruebas, 0 fallos; cobertura por encima de sus tres suelos en CI; 12 de 12 commits `fix` y `feat` llevan su prueba; el juego de caos se ejecutó la misma semana (A13-F10). En contra: la exclusión del contenedor de correo no hace nada desde el 2026-08-31 y un comentario de prueba repite la creencia (F2); el presupuesto de LCP no se ejecuta desde el 2026-10-01 (F7); la última ejecución de e2e tardó 6m39s |
| 6 | Disciplina del agente | **4,3** | 3,9 | +0,4 | 4,4 | -0,1 | 12 de 12 PR `feat` y `fix` llevan el registro de revisión, y una comprobación obligatoria falla sin él (A13-F3); la bitácora nombra sus propios errores. En contra: 0 de 12 tuvieron un revisor independiente, y nada hace cumplir la regla de revisión en contexto limpio para pagos, migraciones y autenticación (F1); la nota de caos propone sospechosos que no explican la mitad de lo que midió (F6) |
| | **Global (media simple)** | **4,53** | 4,25 | +0,28 | 4,47 | +0,06 | 27,2 / 6 = 4,533, truncado. El objetivo de la épica, 4,73, pedía 28,4 puntos; esta pasada da 27,2 |

`README.md` sigue valiendo: la tendencia se mide por hallazgos cerrados, no por la nota. De los doce hallazgos de las auditorías 12 y 13, 10 están cerrados, 2 cerrados en parte (F8 y F12) y ninguno ha empeorado (sección 3).

## 2. Hallazgos, ordenados por retorno sobre el esfuerzo

La severidad mide el coste para el propio método del proyecto. No hay ningún BLOCKER ni ningún HIGH. «Nuevo» significa que no aparecía en las auditorías 12 y 13; «arrastrado» nombra el hallazgo de la auditoría 13 que continúa.

### F1. La revisión en contexto limpio para pagos, migraciones y autenticación es una regla que ninguna comprobación hace cumplir (Disciplina del agente, MEDIUM, problema real, nuevo; continúa A13-F3 en su forma)

`.agents/instructions/agent-project.md:51-53` (FRESCO-1353): una PR cuyo diff toca pagos (`lib/billing/`, `app/api/stripe/`, el job de conciliación), una migración (`supabase/migrations/`) o la autenticación (`app/auth/`, `app/api/auth/`, `lib/auth/`, `proxy.ts`) recibe una revisión en contexto limpio, con el veredicto en la línea `Review:` de `## Spec compliance`. La comprobación que FRESCO-1348 hizo obligatoria en `main`, `staging` y `dev`, `scripts/check-pr-spec-compliance.ts` (88 líneas), deja pasar cualquier PR `feat` o `fix` cuyo cuerpo tenga un encabezado `## Spec compliance` y una fila de matriz. No lee ni la línea `Review:` ni los ficheros de la PR.

| PR `feat` y `fix`, de la #1149 a la #1166 | Cuántas |
|---|---|
| Con `## Spec compliance` y línea `Review:` | 12 de 12 |
| `Review:` nombra un revisor independiente | 0 de 12 |
| «fresh-eyes pass in Solo mode», que permite `sprint-development/SKILL.md:482` | 7: las cinco que cambian la aplicación (#1159, #1160, #1161, #1164, #1165), más la #1155 y la #1156 |
| «no separate reviewer run» | 5: de la #1149 a la #1153 (la licencia, dos scripts del repositorio, un workflow y la propia comprobación) |
| Ficheros en una ruta de contexto limpio | 0 |

Así que el registro se sostuvo donde hay una comprobación, y todas las PR cumplen la S4 tal como está escrita (`SKILL.md:712` obliga a las PR «that touch production behavior»). Pero la regla nueva todavía no se ha encontrado con ninguna PR, y nada impediría que la primera PR de pagos o de migración se fusionara con una pasada dentro de la misma sesión. La historia dice qué le pasa aquí a una puerta que solo está escrita: el registro de la etapa 3 faltó en 19 PR seguidas (de la #1121 a la #1148) mientras era una regla sin comprobación, y se cumplió 12 de 12 en cuanto existió una. Con un solo mantenedor, `require_pr_reviews: 0` y una base de datos compartida por todos los entornos, esta regla es el último control sobre los diffs más arriesgados.

Arreglo (de 1 a 2 horas): en la misma comprobación, hacer fallar una PR `feat` o `fix` sin línea `Review:`; cuando los ficheros de la PR (API de GitHub) coincidan con las rutas de contexto limpio, exigir que la línea lleve una marca fija que nombre al revisor en contexto limpio. Probarlo con una PR de prueba que toque `supabase/migrations/`.

### F2. La exclusión de `inbucket` no hace nada desde el 2026-08-31, y un comentario de prueba repite la creencia (Verificación, LOW, problema real, nuevo)

`.github/workflows/pr-check.yml:185` y `:433` arrancan la pila local con `supabase start -x realtime,storage-api,imgproxy,studio,inbucket,logflare,vector`. `SUPABASE_CLI_VERSION` vale `2.109.1` desde `6913075a` (2026-08-31, FRESCO-357), y ese CLI llama `mailpit` al contenedor de correo. El log de la ejecución 46909047390 imprime, tanto en `test:db-integration` como en `test:e2e`, «WARNING: The following container names are not valid to exclude: inbucket» y da `mailpit` como nombre válido. El contenedor de correo lleva tres meses arrancando en cada ejecución de CI. `tests/db/guest-email-direct-auth.test.ts:42` explica su condición de registro con «its stack has no inbox (`-x inbucket`)»: no hace daño, porque la suite depende de `mailer_autoconfirm`, pero la premisa es falsa. `docs/workflows/chaos-experiments.md:18` y `:287` dan la misma opción, y la fila de caos del 2026-12-02 perdió su primer arranque de la pila junto a ese aviso. Las ejecuciones de CI responden en parte a la pregunta que la fila deja abierta: el aviso por sí solo no hace fallar un arranque, porque todos los jobs de CI arrancan con él.

Arreglo (15 minutos): cambiar el nombre a `mailpit` en los cuatro sitios y corregir el comentario de la prueba, o quitarlo. `audit-process.md` §4 congela la optimización de CI y excluir `mailpit` quita un contenedor, así que elegir entre las dos opciones le toca al dueño.

### F3. Tres épicas terminadas siguen abiertas, y una tarjeta lista está dentro de la épica aparcada (Backlog, LOW, problema real, nuevo)

FRESCO-244 no tiene ninguna hija abierta; FRESCO-469 tiene una, en `Rechazos`; FRESCO-484 tiene dos, las dos en `Rechazos`. Las tres épicas están en `Listo`. `Rechazos` es donde termina una decisión de no hacer algo (`definition-of-done.md`, fila «Decision / deferral»), así que las tres están terminadas. Dentro de la épica aparcada FRESCO-1261, siete de sus ocho hijas están en `Aplazada` o `Rechazos`; FRESCO-911 («Puerta de cobro: Vercel Pro, Supabase Pro, alta de autónomo y dictamen legal firmado») está en `Listo` mientras «is blocked by» FRESCO-1061 y espera un gasto que el dueño ha aplazado. El coste es pequeño y real: la lista de épicas abiertas exagera el trabajo pendiente, y un filtro por `Listo` ofrece una tarjeta que no se puede empezar.

Arreglo (5 minutos): cerrar las tres épicas; pasar FRESCO-911 a `Aplazada` como sus hermanas, o decir en la tarjeta por qué sigue en `Listo`.

### F4. Los mapas en markdown sustituidos se siguen nombrando como vigentes (Fundamentos, LOW, problema real, nuevo)

FRESCO-1274 (2026-11-24) retiró los mapas en markdown: `.context/business/business-feature-map.md:3` empieza con «SUPERSEDED (FRESCO-1274, audit 10)» y apunta al mapa HTML de la skill `business-feature-context`. Aun así, `.agents/instructions/agent-project.md:77` sigue titulando su disparador «Feature map sync: `business-feature-map.md`». El 2026-12-01, `f56972d2` (FRESCO-1333, #1137) escribió su actualización del mapa de funcionalidades solo en el fichero markdown; el HTML se puso al día un día después en `5a884822` (#1158). `60310180` (FRESCO-1341, #1145) escribió en los dos. `.context/business/domain-glossary.md` tiene 8 referencias a `business-data-map.md` §2, y su línea 95 dice que el catálogo de recetas tiene «**1000 rows**»; la tabla alojada tiene 1287 (639 activas), leído hoy. La regla 17 pide que la prosa versionada nombre la fuente de verdad y no su valor; esa línea hace las dos cosas, y el valor está desfasado.

Arreglo (30 minutos): que la sección de `agent-project.md` apunte al mapa HTML y al modo `features` de `/project-context`; cambiar las referencias del glosario y quitar la cifra. 22 ficheros versionados que no son pruebas siguen nombrando un mapa en markdown, algunos a propósito (`cli/lib/context-maps.ts`); el resto, cuando se toquen.

### F5. Cuatro defectos de pantalla se cerraron sin captura, y la definición de hecho pide una en todos los defectos (Backlog, LOW, problema real, arrastrado de A13-F8)

La mitad de A13-F8 que tocaba la causa raíz está cerrada: `jira:closure-evidence` lista los defectos cerrados sin ella (FRESCO-1354, `9aaa20b7`) y dio 0. La mitad de las capturas no. Desde el 2026-11-24 se crearon 35 tarjetas `Error`, las 35 están en `Finalizada` y 21 tienen un adjunto (auditoría 13: 17 de 33). De las 14 sin adjunto, 10 son defectos de datos, de contenido del catálogo, de seguridad o de integración cuyo campo de evidencia lleva la consulta o la reproducción (FRESCO-1304, 1305, 1306, 1317, 1323, 1326, 1330, 1331, 1334, 1335), y 4 son defectos de pantalla sin ninguna imagen en Jira: FRESCO-1318 (una foto), 1320 (un aviso de presupuesto que no sale), 1321 (un alérgeno que se queda marcado) y 1346 (la cifra del presupuesto). Las tarjetas de QA que citan, QAFRESCO-30, 36 y 37, tampoco tienen adjuntos. `.context/backlog/definition-of-done.md:36` pide «a screenshot in `evidence`» en todo defecto, cosa que encaja con los cuatro y no con los diez.

Arreglo (30 minutos): reescribir la fila (defecto de pantalla: una captura; defecto de datos: la consulta y su resultado; defecto de red: un HAR) y después adjuntar las cuatro capturas o aceptar en un comentario que no las hay.

### F6. La nota de caos sobre `abrir-lista` propone tres sospechosos que no explican `generar-menu` (Verificación, INFO, conocido por el dueño; el análisis es nuevo)

Juzgada por su seguimiento y por su contenido, como pide el brief. La fila del 2026-12-02 (`docs/workflows/chaos-experiments.md:130-145`) midió, frente al estado estable del 2026-11-24:

| Flujo | 2026-11-24 | 2026-12-02 | Pasa por el runtime de Edge |
|---|---|---|---|
| `login` | de 0,118 a 0,124 s | 0,119 s | no |
| `generar-menu` | de 0,064 a 0,072 s (0,25 s en la primera llamada en frío) | de 0,23 a 0,25 s, en las dos ejecuciones | sí |
| `abrir-lista` | de 0,044 a 0,050 s | 0,18 s | sí |
| `marcar-producto` | de 0,004 a 0,005 s | 0,005 s | no |

La nota solo señala `abrir-lista`, unas cuatro veces más lento, y da como candidatos FRESCO-1332, 1334 y 1358, todos ellos cambios de `generate-shopping-list`. `generar-menu` se volvió unas 3,5 veces más lento en las dos ejecuciones, así que no es un arranque en frío, y `generate-meal-plan` no tiene ningún commit desde el 2026-11-24. Tampoco cambiaron sus imports de `_shared` (cors, http, supabase-client, service-role-client, auth, logger, sentry): el único commit de `_shared` del periodo, `9065b54f`, añade `household-servings.ts`, que solo importa `generate-shopping-list`. Los dos flujos que pasan por el runtime de Edge se frenaron en una proporción parecida y los dos que no pasan se quedaron igual, así que la pista más sólida es el propio runtime. La fila cuenta que su contenedor había salido con el código 137 veintitrés horas antes y que la pila necesitó pararse y volver a arrancar.

Lo bueno: la nota dice «No se ha investigado y no se sabe la causa», no pierde de vista el límite de 2 s (sigue diez veces por debajo) y está escrita como observación, no como debilidad. Lo que falta: `generar-menu`, y un disparador con fecha para la siguiente medición.

Arreglo (10 minutos la nota, 30 la medición): añadir `generar-menu` a la observación; en la siguiente fila, medir `flows` con el runtime ya caliente y justo después de un arranque limpio de Docker, antes de buscar el commit culpable.

### F7. El presupuesto de LCP no se ejecuta desde el 2026-10-01 (Verificación, INFO, nuevo)

`.github/workflows/lcp-budget.yml` solo se lanza a mano; su última ejecución es del 2026-10-01 (correcta). Desde entonces la landing cambió su vídeo (FRESCO-1203, 2026-11-13) y su captura del menú (FRESCO-1322, 2026-11-27). La lectura en vivo de hoy está bien (LCP 468 ms, en caliente y sin limitar, sección 6), pero no es la medición del presupuesto.

Arreglo (5 minutos): ejecutarlo una vez ahora y añadirlo a las comprobaciones fijas de `audit-process.md`, o programarlo.

### F8. FRESCO-1219 está bien seguida, y su tasa está dentro del límite nuevo (Verificación, INFO, conocida por el dueño)

La tarjeta se cierra ahora por tasa (decisión del dueño del 2026-12-01, registrada el 2026-12-02): como mucho 1 relanzamiento por cada 50 ejecuciones del `PR Check` durante 14 días, con la causa de cada fallo en la tarjeta. Medido hoy sobre los últimos 14 días: 416 ejecuciones, 7 relanzadas (1 de cada 59), 16 fallidas y 1 cancelada. Los dos fallos intermitentes del 2026-12-02 están en la tarjeta con sus identificadores de ejecución (FRESCO-1365), y FRESCO-1366 sigue el de `sections.test.tsx` con su propio criterio de 14 días. Pregunta para el dueño: ¿los 14 días cuentan desde el 2026-12-01, cuando entró en vigor la regla, o son una ventana móvil? La tarjeta no lo dice.

### F9. Higiene (INFO)

- **Lint:** 0 errores y 4 avisos, el mismo número que en las auditorías 10 a 13: tres `no-explicit-any` en `cli/lib/updater-settings.test.ts` y un nombre sin usar (`EdgeErrorBody`) en `components/onboarding/use-generate-meal-plan.test.tsx`.
- **Documentación:** `docs:check` pasa con un aviso: `INSTALLER.md:270` nombra un script que no existe, `supabase:types`.
- **Tamaño de las instrucciones:** `AGENTS.md` ocupa 23531 bytes, por encima del objetivo de 16384 (techo 24576), igual que en la auditoría 13.
- **Incidencia de mapas desfasados:** la #1135, que abrió la ejecución del 2026-11-30, sigue abierta aunque `context:stale` da 0 avisos; por diseño se cierra con la ejecución del próximo lunes.
- **Duración de e2e:** la más reciente de las 12 ejecuciones verdes de staging tardó 6m39s, por encima del aviso temprano de 6m30s; la anterior tardó 5m19s. Una ejecución más por encima de 6m30s dispara el aviso del ADR-0018.

## 3. Hallazgos de las auditorías 12 y 13, revisados

Las auditorías 12 y 13 numeraron igual los mismos doce hallazgos; esta tabla usa esos números.

| Hallazgo | Estado | Tarjeta y commit en `main` | Comprobado hoy con |
|---|---|---|---|
| F1 aviso de la licencia | Cerrado | FRESCO-1347, `7fb28d08` (#1149) | `git show origin/main:LICENSE`: las líneas 3 y 4 llevan `Copyright (c) 2026 UPEX Galaxy` y `Copyright (c) 2026 Basilio Montes`; `scripts/license-notice.test.ts` comprueba las dos y corre con la suite unitaria |
| F2 revisión de Consum | Cerrado | FRESCO-1350, `d1326cf0` (#1150) | ADR-0037, actualización del 2026-12-01: revisión fechada el 2026-12-23 y seguida en FRESCO-1344 (vence el mismo día, con etiquetas de las dos auditorías); `scripts/check-adrs.ts` avisa cuando ha pasado la última fecha de revisión de un ADR aceptado. El refresco semanal que tocaba hoy a las 06:00 UTC no había empezado a las 16:45 UTC; GitHub ejecutó esta semana el resto de tareas programadas con 11 a 21 horas de retraso |
| F3 registro de la etapa 3 | Cerrado | FRESCO-1348 `5e7119e3` (#1153); FRESCO-1349 `52266e9c`; FRESCO-1353 `19aaf205` (#1157) | 12 de 12 PR `feat` y `fix` de la ventana llevan `## Spec compliance` con línea `Review:`; `git:checks verify` da `spec-compliance` como obligatoria en las tres ramas; `audit-process.md` registra las 19 PR del hueco (3 revisadas a posteriori, #1133, #1137 y #1141; 16 aceptadas). Lo que queda es F1 |
| F4 consulta del §5 | Cerrado | FRESCO-1351, `35bfe419` (#1152) | la consulta del §5 da 0; `jira:closure-evidence` imprime el recuento de esa misma consulta, 0 |
| F5 invariante del asesor | Cerrado | FRESCO-1356, `adf6a449` (#1151) | la consulta 2 de `supabase-advisor-accepted.md` excluye `recipes` y da el motivo; devuelve 0 filas, la de funciones definer no devuelve ninguna y el uso de `cron` es `false` para los dos roles de la API; `hosted-advisor-invariants.yml` lanza las consultas cada semana (por ahora una ejecución manual, correcta) |
| F6 defectos conocidos sin tarjeta | Cerrado | FRESCO-1345 `9f792769` (#1159), FRESCO-1346 `55958cf3` (#1160), FRESCO-1362 `77284941` (#1165) | `lib/menu/budget-warning.ts:27` formatea con `formatPrecio`; `bones/menu-page.bones.json` regenerado, con una prueba de estructura en `components/__fixtures__/page-shells.test.ts` |
| F7 glosario y mapa de datos | Cerrado | FRESCO-1352 `5a884822` (#1158), FRESCO-1361 `a26a372d`, FRESCO-1360 `7a90b104` (#1162) | el glosario acepta **menú de hoy** (línea 119) y tiene «Sin planificar», la lista desactualizada y la ración de un niño (0,7), cada una con su código dueño; `business-data-map.html:423` nombra `householdServings()`; la línea 96 dice que `user_profiles` está en uso; una prueba de paridad compara las dos copias de la ración. Residuo nuevo: F4 |
| F8 puerta de cierre de defectos | Cerrado en parte | FRESCO-1354, `9aaa20b7` (#1156) | causa raíz: `jira:closure-evidence` lista los defectos sin ella y da 0. Capturas: 21 de 35 (F5) |
| F9 edición web por fuera de las puertas | Cerrado | FRESCO-1355, `a22a26a5` (#1155) | `main-push-staging-gate.yml` falla, y abre una incidencia, cuando un SHA de `main` no tiene un `PR Check` de staging correcto; en verde en los tres pushes desde que existe (`765e3acd`, `c0f6ebeb`, `9cea0e6a`) |
| F10 juego de caos | Cerrado | FRESCO-1357: `c2f69e34`, `8716ea8d`, `9cea0e6a` | la fila del 2026-12-02 (semana 2026-W49) ejecutó `flows`, los cuatro fallos y `chaos:stripe-stall`; el §6 dice qué hace una pasada fuera de ciclo; la redacción sobre FRESCO-1285 está corregida. Su contenido: F6 |
| F11 criterio de FRESCO-1219 | Cerrado | decisión del dueño del 2026-12-01, escrita en la tarjeta el 2026-12-02 | la tarjeta se cierra por tasa; medida en F8 |
| F12 higiene | Cerrado en parte | FRESCO-1363 `95153842`, FRESCO-1353 `2dde08af` | mapas: 0 avisos; bitácora rotada (16 entradas, el archivo listado en su cabecera); la desviación del conjunto de diseño está escrita en `agent-project.md`. Siguen abiertos: los 4 avisos de lint y el tamaño de `AGENTS.md` |

También en la épica, sin un hallazgo de auditoría detrás: FRESCO-1358 (`264d5d63`, #1161) arregló una marca de lista desactualizada que un refresco podía perder, encontrada durante la remediación; FRESCO-1359 cerró la redacción de la pista del hogar; FRESCO-1364 formateó el registro de caos; FRESCO-1365 dejó constancia de dos fallos intermitentes.

### Comprobaciones fijas que el proceso pide repetir en cada pasada

| Comprobación | Resultado hoy | Tendencia |
|---|---|---|
| Consulta del §2 (tarjetas abiertas sin épica) | **0** | 0 en las auditorías 11 y 13 |
| Consulta del §5 (criterio de cierre, creadas desde el 11-24) | **0** | 8 en la auditoría 13, 0 en la 11 |
| `bun run ci:e2e-wallclock` (últimas 12 ejecuciones verdes de staging, todas del 12-02) | media **5m45s**, máximo **6m39s**; dos por encima de 6m30s, nunca dos seguidas, así que el ADR-0018 no ha saltado | auditoría 13: 5m48s y 6m38s; auditoría 11: 5m49s y 6m32s. Media plana, máximo 1 s más |
| `bun run jira:closure-evidence` | 77 cerradas en 7 días; 0 sin comentario, 0 defectos sin épica ni enlace, 0 defectos sin causa raíz, 0 tarjetas sin criterio de cierre | auditoría 13: 68, 0, 0; las dos últimas líneas son nuevas |
| Caos (§6) | fila del 2026-12-02, la misma semana: las hipótesis se cumplieron; `stripe-stall` se rinde a los 16,5 s | auditoría 13: solo `stripe-stall`. Contenido en F6 |
| `bun run qa:manual-stale` | 59 escenarios manuales: 55 protegidos por una prueba, 4 verificados en los últimos 42 días, 0 caducados, 0 sin fecha, 0 con la protección rota | sin cambios |
| `bun run qa:stripe-portal` | pasan todas las comprobaciones, solo en **modo de prueba** | sin cambios |
| `bun run context:stale` | 0 avisos; mapas fechados el 2026-12-02 | 4 en la auditoría 13 |
| `bun run test` | 8058 pruebas en 611 ficheros: **7288 pasan, 770 se saltan, 0 fallan**, 81,6 s | auditoría 13: 7979, 7209, 770, 0. Las que se saltan son la suite de integración con la base de datos, que corre su propio job de CI |
| `bun run types:check` | limpio | |
| `bun run lint:check` | 0 errores, 4 avisos | sin cambios |
| Cobertura (CI sobre `9cea0e6a`) | funciones 93,83 % (suelo 93,00), líneas 96,53 % (96,00), líneas honestas 94,12 % (92,50) | no se leyó en la auditoría 13 |
| `adr:check`, `cycles:check`, `knip:check` | 71 ADR, índice completo, ninguno Proposed caducado; 498 ficheros sin ciclos; limpio | 71; 498 |
| `git:checks verify`, `git:policy verify` | seis comprobaciones declaradas, obligatorias en `main`, `staging` y `dev`; 0 desviaciones; la protección clásica bloquea el force-push y el borrado; `enforce_admins` desactivado (divergencia aceptada) | cinco comprobaciones en la auditoría 13; se añadió `spec-compliance` |
| `PR Check`, últimos 14 días | 416 ejecuciones: 7 relanzadas, 16 fallidas, 1 cancelada | F8 |
| Pushes a `main` desde el 2026-12-01 | 8 de 8 desde un SHA con el `PR Check` de staging en verde; el workflow de la puerta en verde en los 3 últimos; último despliegue de producción `c0f6ebeb`, con el smoke posterior en verde; los tres SHA siguientes los omitió `scripts/vercel-ignore-build.sh` (solo pruebas y documentación) | auditoría 13: 19 de 20 despliegues |
| Asesor de seguridad alojado | 28 WARN y 17 INFO, todos dentro de las cuatro familias aceptadas; las consultas invariantes no devuelven filas | 28 y 17 en la auditoría 13, con una fila en un invariante (A13-F5) |
| Workflows programados, últimos 8 días | los diarios se ejecutaron 7 veces cada uno, con 18 a 21 horas de retraso; los de los lunes una vez, con 11 a 13 horas; el latido horario 18 veces y la sonda de disponibilidad de cada 5 minutos 20 veces | las cabeceras de los dos monitores dicen que las tareas programadas de GitHub van «a lo que se pueda» (FRESCO-951) y nombran un monitor externo como principal (punto ciego) |

## 4. Asuntos conocidos, juzgados por cómo se siguen

| Asunto | Seguimiento | Veredicto |
|---|---|---|
| PR #1127 y FRESCO-1327 | PR abierta y fusionable (6 comprobaciones en verde, 2 omitidas y 1 estado externo), última actualización el 2026-12-01; tarjeta en `WIP` bajo FRESCO-867; lo que espera (imágenes, una migración sin aplicar) está en la bitácora; la tarjeta no tiene enlace ni fecha para ello | Bien |
| FRESCO-1219 | `WIP`; criterio por tasa desde el 2026-12-01; cada repetición comentada con el identificador de ejecución y la causa, también las dos del 2026-12-02 | Bien; no está escrito cuándo empiezan los 14 días (F8) |
| FRESCO-1366 | `Merged`; arreglo `9a0fc918` (#1166) en `main`; se cierra tras 14 días sin otro fallo de `sections.test.tsx`; enlazada a FRESCO-1219 | Bien |
| FRESCO-1344 | `Listo`, vence el 2026-12-23, con etiquetas de las dos auditorías; el ADR-0037 la nombra; `adr:check` avisa si pasa la fecha | Bien |
| FRESCO-1245 | `Listo`; un comentario fechado por tanda, el último hoy (16 iconos aplicados); el comentario del 2026-11-30 dice qué queda y que depende de la cuota diaria de Cloudflare | Bien |
| `abrir-lista` cuatro veces más lento | una observación en la fila del 2026-12-02, sin tarjeta a propósito | Honesto e incompleto: se le escapan `generar-menu` y la pista del runtime (F6) |

## 5. Lo que respalda la evidencia

Medido o citado, no elogios generales.

- **La remediación cerró lo que dijo que cerraría, casi siempre con máquinas.** 19 de 19 hijas en `Finalizada`, y en la mayoría de los hallazgos ahora sostiene la línea una comprobación y no una promesa: una prueba para la licencia, un aviso de `adr:check` para las fechas de revisión, una comprobación de PR obligatoria para el registro de revisión, la consulta del §5 y las causas raíz dentro de `jira:closure-evidence`, un workflow semanal para los invariantes del asesor y un workflow en cada push a `main`.
- **Todo cambio es trazable.** 28 de 28 commits de primer padre convencionales y con clave; 27 de 28 con los dos trailers, y el 28.º lo hizo un workflow; 18 de 18 commits de código por una PR fusionada con squash; los 10 commits directos solo tocan rutas que permite la política de documentación. Ninguna línea de atribución a una IA en la historia, y ningún trailer `Claude-Session` desde el 2026-10-15.
- **Cada arreglo lleva su prueba.** 12 de 12 commits `fix` y `feat` de la ventana cambian un fichero de prueba en la misma PR. La línea `Review:` de la #1149 dice que su prueba «was proven to fail without the fix».
- **La bitácora reconoce sus errores.** La entrada de la entrega del 2026-12-02 tiene un párrafo titulado «Dos errores míos corregidos en el camino» (el fallo del `coalesce` y un enlace `Relates` que faltaba). La nota de caos escribe «No se ha investigado y no se sabe la causa» en vez de adivinar.
- **La puerta de entrega aguantó.** 8 de 8 pushes a `main` desde el 2026-12-01 salieron de un SHA con el `PR Check` de staging en verde; el workflow de la puerta confirmó los tres últimos; el despliegue de producción de `c0f6ebeb` tuvo el smoke en verde; tres commits posteriores que solo cambiaban pruebas y documentación ni siquiera se desplegaron.
- **Los defectos se cierran con su causa.** 35 de 35 defectos creados desde el 2026-11-24 se cerraron con causa raíz y comentario. FRESCO-1346 lleva pasos, resultado esperado y obtenido, evidencia, severidad, causa raíz y la prueba que lo detecta.
- **La seguridad alojada mantiene la forma aceptada.** 28 WARN y 17 INFO, todos en las cuatro familias que explica `supabase-advisor-accepted.md`; sus consultas no devuelven filas; `cron` es inalcanzable para los dos roles de la API.
- **Los secretos se quedan fuera.** Nunca se ha versionado un fichero `.env`; las únicas cadenas con forma de token en ficheros versionados son las claves públicas de demostración local de Supabase en `scripts/seed-e2e-users.ts`, comentadas como tales.

## 6. Superficie en vivo

Anónima y de solo lectura sobre `fresco-pre`, con una sesión de navegador lanzada desde el directorio de trabajo y cerrada al final. `fresco-pre` sirve la preview de staging de `c0f6ebeb` (despliegue creado el 2026-12-02 a las 14:55 CET); los tres commits posteriores solo cambian pruebas y documentación.

- **`/` a 390 y a 1440 px.** `lang="es"`, un `h1`, encabezados en orden, 20 de 20 imágenes con `alt`, sin desbordamiento horizontal en ninguno de los dos anchos. 3 de 33 objetivos táctiles miden menos de 44 px; los dos únicos por debajo de 24 px son el enlace para saltar al contenido (1×1 hasta que recibe el foco) y el enlace «Política de privacidad» dentro de la frase de consentimiento del formulario de la lista de espera (124×15), los dos exentos según WCAG 2.5.8. Consola: 0 errores y 0 avisos. TTFB 104 ms, DOM listo en 380 ms, carga en 902 ms, LCP de 468 ms sobre el `h1`, CLS 0 (en caliente y con Chrome sin limitar, no es una cifra de campo); 44,6 KB transferidos, 452 KB descomprimidos.
- **Tiempo de servidor, en frío y en caliente.** `curl` sobre `/`: 2,10 s hasta el primer byte en la primera petición y de 0,21 a 0,31 s después. `cache-control: private, no-store`, el precio documentado de la CSP con nonce (FRESCO-386).
- **Cabeceras.** CSP con un nonce por petición y `strict-dynamic`, `frame-ancestors 'none'`; HSTS con `preload`; `X-Frame-Options: DENY`; `nosniff`; políticas de referer y de permisos.
- **`/login` a 390 px.** Un `h1` («Inicia sesión»); correo y contraseña con etiqueta y con `autocomplete` en `email` y `current-password`; campos y botones de al menos 44 px. Los 4 errores de consola vienen del iframe de Cloudflare Turnstile.
- **Redirecciones, salud e indexación.** `/recipes` responde 307 hacia `/login?next=%2Frecipes`; `/menu` hacia `/login`, sin `next`, igual que en la auditoría 13. `/api/health` responde 200 en 1,13 s. Staging queda fuera de los buscadores: `robots.txt` lo prohíbe todo, `noindex, nofollow` y sitemap vacío.

## 7. Puntos ciegos

- **No se usó la aplicación con sesión iniciada:** sin login, por el brief. El editor del hogar, el aviso de lista desactualizada y los cambios de los esqueletos de esta ventana no se han medido en vivo.
- **El caos** se juzgó por su fila del registro; no se volvió a ejecutar nada.
- **Producción (`fresco-pro`)** no se midió, por el brief; su despliegue y su smoke se leyeron de GitHub.
- **El monitor externo de disponibilidad** que los dos workflows de monitorización llaman principal no estaba al alcance (cuenta del dueño), así que lo bien vigilada que está producción descansa en esas cabeceras y en las ejecuciones de GitHub.
- **La revisión dentro de una sesión** solo deja la línea `Review:`; no se abrieron las transcripciones de otras sesiones (F1).
- **Las capturas guardadas fuera de Jira** (el repositorio `fresco-qa`, ficheros locales) no se miraron (F5).
- **La calidad de las pruebas** se contó y se leyó su cobertura; no hubo pruebas de mutación, y `qa:manual-stale` comprueba que existe el fichero que protege un escenario, no que de verdad lo proteja.
- **Ajustes alojados:** se leyeron el asesor de seguridad y sus consultas, la protección de ramas, los ajustes de fusión del repositorio y los despliegues de Vercel; no el asesor de rendimiento, los ajustes de Auth ni los del proyecto en Vercel.
- **Los tiempos en vivo** son lecturas sueltas sin limitar.
- **La ceguera frente a las auditorías 12 y 13 fue parcial** (sección 0): sus notas por eje y la forma de sus hallazgos se veían antes de puntuar.

## 8. Conciliación con las auditorías 12 y 13

Las seis notas quedaron fijadas a las 16:43:56 UTC. Después se leyó entero el informe en inglés de la auditoría 13, y las partes de la 12 que difieren de ella (su nota de comparabilidad, F1, F7 y F11). Cada hallazgo de las dos se volvió a comprobar con los comandos de esta pasada (sección 3); ninguno se discute en los hechos y ninguno ha empeorado.

**Cambios de nota tras la lectura,** cada uno por algo que esta pasada verificó por su cuenta:

- Backlog de 4,4 a **4,3**: F5. Después de leer A13-F8, esta pasada contó los adjuntos por su cuenta: 21 de 35, con 4 defectos de pantalla sin captura ni en Jira ni en sus tarjetas de QA.
- Disciplina del agente de 4,2 a **4,3**: la nota a ciegas contaba en contra del eje las cinco PR con «no separate reviewer run». Leídas enteras, tocan la licencia, dos scripts del repositorio, un workflow y la propia comprobación; `SKILL.md:712` obliga a las PR que tocan el comportamiento de producción, y `SKILL.md:482` permite una pasada con ojos frescos en modo Solo. Las 12 cumplen la regla tal como está escrita; F1 recoge lo que no se sostiene.
- Fundamentos, Trazabilidad, Arquitectura y Verificación sin cambios. La media a ciegas también era 4,53 (27,2 / 6): los dos cambios se compensan.

| Eje | Auditoría 14 | Auditoría 13 | Δ | Qué explica la diferencia |
|---|---|---|---|---|
| Fundamentos | 4,5 | 3,8 | +0,7 | A13-F1 (unos -0,3 en la auditoría 13), A13-F2 y A13-F7 están cerrados, dos de ellos con una protección mecánica; F4 pesa menos que cualquiera de ellos |
| Backlog | 4,3 | 4,0 | +0,3 | A13-F4 y A13-F6 cerrados, A13-F8 a medias; F3 y F5 son higiene |
| Trazabilidad | 4,8 | 4,6 | +0,2 | A13-F9 cerrado por un workflow; ninguna edición web ni ningún commit sin clave en la ventana |
| Arquitectura | 4,6 | 4,5 | +0,1 | A13-F5 cerrado; era el descuento que la auditoría 13 mantenía frente al arreglo de Stripe. La auditoría 12 ya daba 4,6 |
| Verificación | 4,7 | 4,7 | 0 | A13-F10 cerrado, pero F2 y F7 son nuevos, y la última ejecución de e2e está por encima de la línea de aviso |
| Disciplina del agente | 4,3 | 3,9 | +0,4 | A13-F3 cerrado con una comprobación obligatoria, y la creencia que había detrás de A13-F1 corregida en la bitácora. Siguen 0 revisiones independientes (F1), una instrucción desfasada seguida al pie de la letra (F4) y un análisis incompleto (F6). La auditoría 11 podía citar una revisión independiente que cazó un fallo antes de fusionar (#1064), así que el eje se queda por debajo de su 4,4 |
| **Global** | **4,53** | **4,25** | **+0,28** | |

La auditoría 12 (Sonnet 5.5, `high`) pesaba la licencia en Disciplina del agente y daba 4,3 en Fundamentos y 4,6 en Arquitectura; su F11 preguntaba si la ventana de FRESCO-1219 era alcanzable y proponía la tasa que el dueño acabó eligiendo. Nada de eso cambia una nota aquí.

## 9. Orden de trabajo sugerido (no es un plan, no se crean tarjetas)

1. **F1:** hacer mecánica la regla de contexto limpio antes de que la primera PR de pagos o de migración se tope con ella.
2. **F2 y F3:** veinte minutos entre las dos; F2 necesita que el dueño se pronuncie sobre la congelación del §4.
3. **F4 y F5:** una sola pasada de documentación: las referencias a los mapas, la cifra del glosario y la fila de evidencia de los defectos.
4. **F6 y F7:** en la próxima fila de caos y antes de la próxima pasada ordinaria (hacia el 2026-12-23).
5. **F8:** una línea en FRESCO-1219 que diga cuándo empiezan sus 14 días.
