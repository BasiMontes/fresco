# Auditoría 12 - pasada de madurez del proyecto (agentic-audit, subject=dev, lens=internal)

Versión en español de `consolidated.md`. Si difieren, manda el original en inglés.

Fecha: 2026-12-01. Objetivo: este repositorio en `857a0f1f` (`main`, `staging` y `dev` niveladas). Rúbrica: `agentic-audit v1`, `references/rubric-dev.md`, la misma copia local de la skill que usaron las auditorías 9 a 11. Modelo: `claude-sonnet-5-5`, esfuerzo `high`, leídos los dos en el registro de esta sesión; ejecutada en línea, sin subagentes. Re-auditoría de la auditoría 11 (2026-11-24, `3809de78`, 4,47/5).

## 0. Qué es esta pasada y qué no es

El mismo alcance que las auditorías 9 a 11: madurez del proceso frente a la arquitectura agentic-dev, en seis ejes. No es una auditoría de seguridad, pagos, alérgenos ni privacidad, aunque volvió a leer el asesor de seguridad de Supabase alojado.

**Cadencia.** Fuera de ciclo por decisión explícita del dueño (2026-12-01), siete días después de la auditoría 11. La próxima regular sigue contando desde la auditoría 10 (hacia el 2026-12-23). **No hay ninguna épica de remediación abierta:** FRESCO-1287 está en `Finalizada` y sus 8 hijas (FRESCO-1288 a 1295) están 8 de 8 en `Finalizada` (Jira, leído hoy). FRESCO-1261 está en `Listo` y lleva etiquetas de auditoría, pero es la épica de trabajo aparcado, no una épica de remediación. El delta son 108 commits de primer padre y 65 PR fusionadas (FRESCO-1296 a 1342).

**Comparabilidad.** Las auditorías 9 a 11 corrieron con Opus 5.5. Esta ha corrido con `claude-sonnet-5-5` en `high`, aunque la línea de lanzamiento incluida en la petición pide `--model opus --effort high`. Misma rúbrica, auditor distinto: lee las diferencias de nota teniéndolo en cuenta. Los hallazgos llevan su propia evidencia y no dependen del modelo.

**Conflicto de intereses.** Quien audita es la misma familia de agente que escribió buena parte de este repositorio. 106 de 107 commits de la ventana que no son automáticos ni de fusión llevan el trailer `Session:` de un agente; ninguno se escribió en esta sesión.

**Límites del encargo.** Solo lectura sobre el repositorio; los únicos ficheros escritos están en esta carpeta. Sin iniciar sesión en ningún entorno desplegado, sin servidor local y sin pila local de Supabase.

## 1. Notas

| # | Eje | Auditoría 12 | Auditoría 11 | Δ | Por qué se mueve |
|---|---|---|---|---|---|
| 1 | Fundamentos | **4,3** | 4,4 | -0,1 | El residuo del mapa de datos está cerrado. Nuevo: la revisión del riesgo de Consum lleva 25 días vencida sin card (F2); una regla de producto de esta semana no está en ningún documento de negocio y el mapa de datos dice otra cosa (F7) |
| 2 | Backlog | **4,0** | 4,2 | -0,2 | 0 cards abiertas sin épica, 68 de 68 cierres con comentario. Pero la consulta del criterio de cierre, que debe dar 0, da 8 (F4), la puerta de cierre de defectos se cumple a medias (F8) y hay trabajo conocido sin card (F6) |
| 3 | Trazabilidad | **4,6** | 4,7 | -0,1 | 108 de 109 commits convencionales, 52 de 52 commits de código con clave y PR, 19 de 20 despliegues de producción desde un SHA de staging en verde. El vigésimo es una edición web directa en `main` (F9) |
| 4 | Arquitectura | **4,6** | 4,5 | +0,1 | La espera de 241 s de Stripe ha desaparecido (16,5 s medidos hoy); 498 ficheros sin ciclos, ningún color crudo nuevo, ninguna supresión de lint nueva. Una comprobación de invariante de base de datos devuelve ahora una fila (F5) |
| 5 | Verificación | **4,7** | 4,6 | +0,1 | 59 de 59 escenarios manuales con garantía vigente (1 de 59 en la auditoría 11); 7209 tests en verde; 20 de 20 despliegues con smoke en verde. La tanda de caos previa a la pasada no se ejecutó (F10) |
| 6 | Disciplina del agente | **3,9** | 4,4 | -0,5 | Los comentarios de cierre siguen diciendo qué no se vio. Pero la línea de copyright del proyecto de origen ya no está en `main` mientras la bitácora se lee como si se hubiera protegido (F1), y el registro de la revisión de la fase 3 se corta después de la #1119 (F3) |
| | **Total (media simple)** | **4,35** | 4,47 | -0,12 | Dos decimales, sin redondear hacia arriba |

El `README.md` dice que la tendencia se mide por hallazgos cerrados. Con esa medida, los 9 hallazgos de la auditoría 11 están cerrados, uno de ellos solo en el texto (sección 3).

## 2. Hallazgos, ordenados por retorno sobre el esfuerzo

La gravedad mide el coste para el método del propio proyecto. "Arrastrado" significa que continúa uno anterior; "nuevo", que no existía o no se había reportado.

### F1. La línea de copyright del proyecto de origen ya no está en `LICENSE` de `main`, y la limpieza creyó haberlo impedido (Disciplina del agente, ALTA, problema real, nuevo)

`origin/main:LICENSE:3` lleva un solo aviso, `Copyright (c) 2026 Basilio Montes`. El repositorio nació como `62715337` "initial commit from agentic-dev-boilerplate" con `Copyright (c) 2026 UPEX Galaxy`, y sigue distribuyendo código de ese origen (116 ficheros versionados solo en `cli/`). El texto de la licencia dice que el aviso "shall be included in all copies or substantial portions of the Software", y el repositorio es público (API de GitHub, `visibility: public`). Una búsqueda en los ficheros versionados no encuentra otro aviso de copyright de UPEX fuera de `.context/`.

El 2026-11-27 se hicieron dos ediciones web idénticas, con 21 segundos de diferencia y sobre el mismo padre `08dda5d6`: `9c7c1fdc` en la rama `BasiMontes-patch-1` y `1cfac440` directamente en `main`. La segunda se fusionó en `staging` con la #1113. El 2026-12-01 la limpieza previa a la auditoría borró la rama, y el relevo 08 (ignorado por git) apunta el motivo: "it removed the `UPEX Galaxy` copyright line, which MIT requires keeping". `.context/bitacora.md:264` lo repite. El cambio idéntico llevaba cuatro días en `main`. Es la regla 16 de `AGENTS.md`: no se leyó el destino.

Arreglo (10 minutos): devolver la línea de UPEX Galaxy encima de la del dueño con una PR, y añadir una entrada de bitácora que corrija la línea 264. Si UPEX Galaxy autorizó quitarla, dejar ese permiso escrito en el repositorio. Pregunta para el dueño: ¿existe ese permiso? Esta pasada no es asesoramiento legal.

### F2. La revisión del riesgo de Consum lleva 25 días vencida y ninguna card la sostiene (Fundamentos, MEDIA, problema real, nuevo en las auditorías)

`.context/ADR/ADR-0037-consum-catalog-risk-accepted.md:63` fija "Review date. 2026-11-06". La línea 75, escrita el 2026-11-11, dice que esa fecha pasó sin revisión registrada y que la nueva la pone el fundador. Sigue sin ponerse. Una búsqueda en Jira por `ADR-0037` no muestra ninguna card abierta sobre la revisión (el seguimiento de consentimientos FRESCO-764 y el conector en vivo FRESCO-772 están en `Aplazada`). Mientras, `refresh-consum-catalog.yml` corre cada miércoles (`cron: '0 6 * * 3'`), el próximo el 2026-12-02. El riesgo aceptado es usar datos de un tercero sin consentimiento por escrito.

Arreglo (15 minutos): el fundador pone fecha o revoca; actualización fechada en la ADR; una card bajo una épica abierta.

### F3. El registro de la revisión de la fase 3 se corta después de la #1119 (Disciplina del agente, ALTA, problema real, nuevo)

`sprint-development/SKILL.md:693` (S4): "NEVER bypass code review on a PR that touches production behavior. Review checklist + Spec Compliance Matrix gate the merge." La línea 485: no se fusiona con una fila sin cubrir. `spec-compliance-matrix.md:18` sitúa la copia duradera en el cuerpo de la PR o en un comentario.

| PR `feat` y `fix` de la ventana | Con veredicto de revisión o matriz |
|---|---|
| #1080 a #1118 (27) | 22 (21 en el cuerpo, la #1091 en un comentario) |
| #1119 a #1148 (20) | 1 (la #1119) |

Las 19 sin registro: #1121, 1123, 1124, 1125, 1126, 1128, 1129, 1130, 1132, 1133, 1136, 1137, 1141, 1142, 1144, 1145, 1146, 1147, 1148. Comprobado: sus cuerpos, todos los comentarios de PR de la ventana, las revisiones de GitHub (0 en cada una de las 19), los comentarios de sus 17 cards de Jira (una búsqueda de texto por vocabulario de revisión y etiquetas de veredicto no encontró ningún registro) y `.session/` (ningún `review.md` posterior al 2026-11-25). El conjunto incluye el reintento del webhook de Stripe (#1141), un trigger de base de datos en el proyecto compartido (#1137) y un cambio en las cantidades de la compra y el coste semanal (#1133). Las #1129, #1133, #1137 y #1144 dicen en su propio cuerpo que la pantalla no se había visto, contra la regla de `SKILL.md` de que una historia con interfaz no se aprueba sin pasada en navegador; sus cards registran que las pantallas se miraron después.

Esto demuestra que no existe registro duradero, no que nadie revisara dentro de una sesión. Con un solo mantenedor, 0 aprobaciones obligatorias y el agente fusionando su propio trabajo, ese registro es la única prueba de que la puerta se ejecutó. Una razón estructural de que pasara desapercibido: no se ha creado ninguna card `Historia` desde el 2026-11-25, las funcionalidades van como `Tarea`, y la fila "Feature story" de `definition-of-done.md:38` no se aplica nunca.

Arreglo (1 a 2 horas): o una comprobación de PR que tumbe un `feat` o `fix` cuyo cuerpo no tenga sección de revisión y matriz, o una decisión fechada que retire S4 y actualice la skill y la definición de terminado. Hoy la regla dice una cosa y el historial otra.

### F4. La consulta del criterio de cierre, que debe dar 0, da 8 (Backlog, MEDIA, problema real, nuevo; en la auditoría 11 daba 0)

Consulta de la §5 de `audit-process.md`, ejecutada hoy: **8** de 59 cards que no son épicas. Leídas una a una, las 8 están en `Finalizada` y se crearon el 2026-11-30 o el 12-01:

| Cards | Qué tiene la descripción | ¿Lo lee `sync-jira-issues.ts`? |
|---|---|---|
| FRESCO-1328, 1329, 1330 | ninguna sección de criterios, solo "Resultado esperado" | no |
| FRESCO-1333, 1334 | `## Criterios de aceptación (propuesta)` | no: el patrón de la línea 1417 exige que el encabezado termine ahí |
| FRESCO-1332, 1336, 1337 | `## Criterios de aceptación` o `## Criterio de aceptación` | sí, como sinónimo |

Cinco cards cerradas sin ningún criterio que el propio lector del proyecto sepa leer, dos de ellas todavía rotuladas "propuesta". `jira:closure-evidence` imprimió 0 y 0 porque no lo mira.

Arreglo (1 hora): añadir la sección a las cinco cards y hacer que `scripts/check-closure-evidence.ts` ejecute la consulta de la §5 y salga con 1, para que no sea una auditoría la primera en verlo.

### F5. Una comprobación de avisos aceptados devuelve ahora una fila (Arquitectura, BAJA, problema real, nuevo)

`docs/workflows/supabase-advisor-accepted.md:8` dice que una familia está aceptada solo mientras su consulta no devuelva filas, y que una fila es una regresión. La consulta de accesos anónimos, ejecutada hoy en solo lectura, devuelve `recipes.Recetas públicas para lectura`. Causa: la migración `20261126210000` (FRESCO-1315) pasó esa política a `authenticated` con `using (true)` y dio a `anon` una política de solo activas. El cambio es una decisión del dueño y la tabla es el catálogo compartido, así que esta pasada no encontró exposición; la invariante de la línea 36 no se actualizó y lleva cinco días fallando. Las otras tres consultas no devuelven filas. Asesor hoy: 28 WARN y 17 INFO, todos dentro de las cuatro familias.

Arreglo (10 minutos): excluir `recipes` en la consulta y explicar el porqué en la página.

### F6. Trabajo abierto conocido sin card (Backlog, BAJA, arrastrado: el dueño ya lo conoce)

El relevo 08, §8 D, apunta "No card: stale `/menu` loading skeleton; cents format of the budget message". El formato es real: `lib/menu/budget-warning.ts:25` usa `toFixed(2)` con `€`, un punto donde, según el relevo, la tarjeta de gasto usa coma. `bones/menu-page.bones.json` se commiteó por última vez el 2026-09-08, antes de quitar la tarjeta (#1145) y de cambiar el espaciado (#1148); el relevo 08 dice que todavía contiene la tarjeta eliminada. El esqueleto está en la bitácora (línea 264); el formato de los céntimos, solo en un relevo ignorado por git. La §8 E lista además dos recetas con tiempos de cocina contradictorios (no comprobado aquí). Un relevo es desechable por diseño, y la norma del proyecto es que un hallazgo sin tarea se olvida.

Arreglo (10 minutos): una card para cada uno bajo una épica abierta.

### F7. La regla de las raciones infantiles no está en ningún documento de negocio, y el mapa de datos dice otra cosa (Fundamentos, BAJA, problema real, nuevo)

FRESCO-1332 (decisión del dueño, 2026-11-30): un niño menor de 12 cuenta 0,7 raciones de adulto, para cantidades y coste semanal. Una búsqueda en el glosario, el modelo de negocio, los tres mapas, la SRS y el PRD no encuentra nada; la regla vive en `lib/grocery/household-servings.ts`, su gemelo en Edge, el texto de la interfaz y la card. `business-data-map.html:423` dice que la consolidación "scales by household size over `meta.raciones`". El mapa lleva fecha del 2026-11-30 y `context:stale` lo da por vigente, porque su comprobación sigue las migraciones y este cambio no tuvo ninguna. `SRS/api-contracts.md:138` (`num_personas / raciones`) también está antiguo, pero su nota de vigencia remite a los mapas.

Arreglo (20 minutos): entrada de glosario para ración de adulto y niño, y la sección del mapa de datos.

### F8. La puerta de cierre de defectos se cumple a medias (Backlog, BAJA, problema real, nuevo)

33 cards `Error` resueltas desde el 2026-11-25. `severity` y `error_type`: 33 de 33. `root_cause`: 30 de 33 (falta en FRESCO-1300, 1302 y 1337). Algún adjunto: 17 de 33. `definition-of-done.md:36` pide una captura; en los defectos de pantalla FRESCO-1328, 1329 y 1337 el campo de evidencia nombra ficheros `.png` de un segundo repositorio en el disco local ("repo fresco-qa, local") y no hay nada adjunto. Varios de los otros 13 son defectos de datos o de cabeceras donde una captura aportaría poco. Por lo demás, los comentarios de cierre son detallados.

Arreglo (1 hora): adjuntar las capturas de pantalla, poner las tres causas raíz y hacer que `jira:closure-evidence` compruebe `root_cause`.

### F9. Una edición web llegó a `main` y a producción fuera de todas las puertas (Trazabilidad, BAJA, problema real, nuevo)

`1cfac440` es el único commit de la ventana sin asunto convencional, sin clave, sin PR antes de entrar y sin los trailers `Worktree:` y `Session:`. Se subió a las 09:32:44Z del 2026-11-27; el despliegue de producción se creó a las 09:34:26Z; `test:db-integration` de ese push terminó a las 09:37:25Z y `test:e2e` se omitió. Además rompió el espejo por fast-forward, así que `ca738662` es un commit de fusión en un repositorio solo de squash. `project.yaml:121` acepta que el administrador salte las comprobaciones al promocionar y nombra `git:promote` como control compensatorio; una edición web nunca pasa por él. El contenido era una línea de la licencia (F1), así que a los usuarios no llegó código sin probar.

Arreglo (1 hora): un workflow en push a `main` que falle, y abra una issue, cuando el SHA no tenga un `PR Check` de staging correcto.

### F10. No se ejecutó la tanda de caos que toca antes de esta pasada (Verificación, BAJA, problema real, arrastrado en su forma desde A11-F8)

`chaos-experiments.md:349-356` pide, antes de cada pasada, `flows` con salida 0, los cuatro fallos de infraestructura, `chaos:stripe-stall` y una fila fechada nueva. Las filas de esta semana cubren el trabajo con el Stripe falso (S1, S2, `webhook-db-drop`), que fue buen trabajo pero no es esa tanda. La última medición de `flows` es del 2026-11-24 y la última fila de `stripe-stall`, del 11-27. La §6 de `audit-process.md`: una fila anterior o ausente es un hallazgo. Esta pasada solo ejecutó la parte que no necesita pila: `stripe-stall` se rindió a los **16,5 s** con 2 conexiones (registro: 16,6 s). El relevo 08 anota que el socket de Docker no respondía. El paso 3 del documento sigue redactando el límite como algo que FRESCO-1285 "acordará".

Arreglo (30 a 60 minutos): ejecutar la tanda y añadir la fila, o dejar escrito que una pasada fuera de ciclo la omite.

### F11. FRESCO-1219 está bien seguida y su criterio de cierre puede ser inalcanzable (Verificación, INFO, pregunta)

La corrección de la auditoría 11 se aplicó: cuentan los fallos, no solo los relanzamientos, y los comentarios recogen el 11-26, 11-27, 11-30 y 12-01 con evidencia de causa sacada de los logs. Desde el 2026-11-24 22:00Z: `PR Check` en push a staging, 100 runs (98 en verde, 1 fallida en e2e, 1 cancelada, 2 superadas al relanzar); en pull requests, 76 runs (3 relanzadas). El criterio pide 14 días sin ningún relanzamiento. Con unas 25 runs al día y este ritmo (inferencia a partir de una semana), es poco probable cerrar esa ventana sin eliminar las causas. Pregunta: ¿mantener el criterio y pagar las causas, o cambiarlo por una tasa?

### F12. Higiene (INFO)

- **Lint:** 0 errores, 4 avisos, los mismos cuatro que en las auditorías 10 y 11.
- **Mapas de negocio:** `context:stale` da 4 avisos. Mapa de funcionalidades (2026-11-25): 10 commits en `app/` y 2 en Edge Functions. Mapa de API (11-23): 2 y 2.
- **Conjunto de diseño:** el relevo 08, §3, apunta que las cuatro cards de interfaz del 12-01 cargaron solo `frontend-design`, un hueco frente a la regla 14 de `AGENTS.md`. Se le dijo al dueño; solo consta en un fichero ignorado por git.
- **Tamaño de las instrucciones:** `instructions:check` pasa con `AGENTS.md` en 23531 bytes sobre un objetivo de 16384 (techo 24576).

## 3. Hallazgos de la auditoría 11, comprobados de nuevo

| Auditoría 11 | Estado | Comprobado hoy con |
|---|---|---|
| F1 defectos de caos como `Tarea` | Cerrado | FRESCO-1283 y 1284 son `Error` con los campos de QA; fila de repetición de E1 del 11-25; el paso 5 de "Cómo añadir un experimento" exige repetir |
| F2 el flake cuenta relanzamientos | Cerrado, ver F11 | el criterio de FRESCO-1219 cuenta fallos |
| F3 portal y enlaces | Cerrado | el portal está en la descripción de FRESCO-1285; 1283, 1284 y 1285 enlazadas a 1251 |
| F4 motivo del forzado | Cerrado, nunca usado | `git-promote.ts` escribe etiquetas `promote-override/*`; no hay ninguna en `origin` |
| F5 escenarios manuales | Cerrado | `qa:manual-stale`: 59 de 59 con garantía |
| F6 mapa de datos atrasado | Cerrado, hueco nuevo | al día con las migraciones; hueco de contenido en F7 |
| F7 comprobación de PostHog | Cerrado | `bitacora.md` del 11-25, con el criterio reescrito |
| F8 caos y pasadas de solo lectura | Cerrado en el texto, sin ejecutar | §6 reescrita; F10 |
| F9 cadencia | Cerrado | fila en `README.md` |

### Comprobaciones fijas que el proceso pide repetir en cada pasada

| Comprobación | Resultado hoy | Tendencia |
|---|---|---|
| Consulta §2 (cards abiertas sin épica) | **0** | 0 en la auditoría 11 |
| Consulta §5 (criterio de cierre desde el 11-24) | **8** | 0 en la auditoría 11 (F4) |
| `ci:e2e-wallclock` (últimas 12 runs verdes de staging, todas del 12-01) | media **5m48s**, máximo **6m38s**; una por encima de 6m30s, nunca dos seguidas, ADR-0018 sin disparar | auditoría 10: 365 s y 393 s; auditoría 11: 5m49s y 6m32s. Media plana, máximo 6 s más |
| `jira:closure-evidence` | 68 cerradas en 7 días, 0 sin comentario, 0 defectos sin épica o enlace | 61, 0, 0 |
| Caos (§6) | solo `stripe-stall`: 16,5 s | 241,0 s en la auditoría 11 |
| `qa:manual-stale` | 55 guardados por un test, 4 verificados hace menos de 42 días, 0 caducados | 1 de 59 vigente en la auditoría 11 |
| `qa:stripe-portal` | 3 de 3 comprobaciones correctas, solo **modo test** | primera vez en una auditoría |
| `context:stale` | 4 avisos (F12) | |
| `bun run test` | 7979 tests en 605 ficheros: **7209 pasan, 770 omitidos, 0 fallan**, 82 s | 7563 y 6819 en verde |
| `types:check` | salida 0 | limpio |
| `lint:check` | salida 0, 0 errores, 4 avisos | sin cambios |
| Comprobaciones estáticas | `adr` (71), `cycles` (498 ficheros), `knip`, `format`, `vars`, `vars:env`, `skills` (5 avisos), `skills:registry`, `agents:compat`, `docs` (1), `instructions` (1): todas con salida 0 | |
| `git:checks verify`, `git:policy verify` | 5 comprobaciones obligatorias en `main`, `staging` y `dev`; 0 desviaciones | sin cambios |

## 4. Asuntos conocidos, juzgados por cómo se siguen

| Asunto | Seguimiento | Veredicto |
|---|---|---|
| PR #1127 y FRESCO-1327 | `WIP`, comentarios fechados, migración refechada y apuntada, checks en verde, `CLEAN`, 5 commits por detrás de `staging` | Bueno |
| FRESCO-1219 | `WIP`, criterio revisado, cada aparición comentada | Bueno; ver F11 |
| Esqueleto atrasado de `/menu` | línea de bitácora y relevo ignorado por git | Sin card (F6) |
| Céntimos del aviso de presupuesto | solo en un relevo ignorado por git | Sin card (F6) |

## 5. Lo que la evidencia sostiene

- **El camino de publicación aguantó para el código.** 19 de 20 despliegues de producción salieron de un SHA cuyo `PR Check` de staging había pasado antes del despliegue; 20 de 20 tuvieron smoke posterior en verde; ninguna promoción forzada.
- **La puerta de migraciones está en el script.** `git:promote` rechaza un SHA con una migración sin aplicar en el proyecto alojado, y falla cerrado. 12 runs de deriva en `staging` salieron en rojo; de las cuatro cuyo log daba un motivo, tres eran una migración todavía sin aplicar (la ventana de aplicar tras fusionar) y una un 502 de Supabase. Las otras ocho no se leyeron.
- **El caos encontró un fallo de pagos y se cerró el mismo día.** La ejecución S2, con la hipótesis escrita antes, mostró el webhook contestando `200` con la base caída. El registro dice también "la primera ejecución de S2a no vale" y por qué. FRESCO-1335 salió con un test que fallaba primero y una fila fechada de repetición.
- **Los comentarios de cierre dicen lo que no se vio.** FRESCO-1337: "Retest no independiente: lo hizo la misma sesión que escribió el cambio", seguido de una corrección de su propio comentario anterior sobre producción.
- **La trazabilidad es rutina.** 64 de 64 ramas de PR humanas siguen la convención; 106 de 107 commits no automáticos ni de fusión llevan los dos trailers; ninguna atribución a la IA; mediana de 2 ficheros por commit, máximo 25.
- **La forma se mantiene.** Ningún import de `lib/` a `components/` o `app/`, ninguno de `components/` a `app/`, ningún color crudo nuevo y ninguna supresión nueva de lint o de tipos en el diff.
- **Higiene de credenciales.** `.env` nunca commiteado; 0 líneas con forma de token añadidas desde la auditoría 11.

## 6. Superficie en vivo

Anónimo y en solo lectura sobre `fresco-pre`, una sesión de navegador lanzada desde el directorio temporal y cerrada.

- **`/` al ancho por defecto de 1280 px:** `lang="es"`, un `h1`, 15 encabezados sin saltos, 20 de 20 imágenes con `alt`, ninguna rota, CLS 0, TTFB 95 ms y LCP 1324 ms en la primera carga (escritorio sin limitar, no es un dato de campo).
- **Anchos:** sin desbordamiento horizontal en `/`, `/login` y `/legal/cookies` a 390 px, ni en `/` a 1440 px. El único objetivo visible por debajo de 24 px es un enlace dentro de una frase ("Política de privacidad", 124x15), que WCAG 2.5.8 exime. Consola: 0 errores, 0 avisos.
- **Política de cookies:** la fila nueva `budget_warning_dismissed` de la #1147 está publicada; su tabla se desplaza dentro de su propio contenedor a 390 px.
- **Rutas:** `/menu`, `/calendar`, `/shopping-list`, `/profile`, `/recipes` y `/admin/recipes` contestan 307 a `/login`; una ruta desconocida, 404; `/api/health` está `ok`; el `robots.txt` de staging lo prohíbe todo; el sitemap de producción lista seis URL públicas. CSP, HSTS, `X-Frame-Options: DENY` y `Permissions-Policy` presentes.

## 7. Puntos ciegos

- **La aplicación autenticada no se ejercitó:** sin iniciar sesión y sin pila local. Esta pasada no vio los cuatro cambios del menú del 12-01.
- **Una revisión dentro de una sesión** no deja rastro que esta pasada pudiera leer; no se abrieron las transcripciones de otras sesiones (F3).
- **Caos §6:** solo `stripe-stall`.
- **`.env.ci` y `.playwright/`** no se abrieron (36 ficheros en `.playwright/`); no se repitió el recuento de contraseñas de pasadas anteriores.
- **Las capturas del repositorio `fresco-qa`** no se miraron (F8).
- **Licencia:** no se sabe si UPEX Galaxy permitió quitar la línea (F1).
- **La calidad de los tests** se contó, no se muestreó; no se ejecutaron `test:coverage` ni mutaciones.
- **Ajustes alojados:** solo se leyeron el asesor de seguridad, sus consultas, las políticas de `recipes`, la protección de ramas y el portal de Stripe en modo test.
- **No se confirmó qué commit sirve `fresco-pre`.**
- **La fidelidad de diseño** solo se miró con el diff de `DESIGN.md`, el plan de pantallas y la búsqueda de colores crudos.
- **Los tiempos de e2e** son de un solo día.
- **El `README.md`** de la carpeta superior no tiene fila para esta pasada: escribir fuera de la carpeta del informe quedaba fuera del alcance.

## 8. Orden de trabajo sugerido (no es un plan, no se ha creado ninguna card)

1. **F1:** devolver el aviso, o dejar escrito el permiso.
2. **F2:** poner fecha o revocar el riesgo de Consum.
3. **F3 y F4:** decidir cuál es la puerta de revisión y hacer mecánicas las dos puertas.
4. **F5, F6 y F7:** menos de una hora entre las tres.
5. **F8, F9 y F10:** una card de higiene por eje, bajo una sola épica de remediación, como describe la §2 de `audit-process.md`.
6. **F11:** decisión del dueño sobre el criterio.
