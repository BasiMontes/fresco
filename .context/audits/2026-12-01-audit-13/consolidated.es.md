# Auditoría 13 - pasada de madurez del proyecto (agentic-audit, subject=dev, lens=internal)

Fecha: 2026-12-01. Objetivo: este repositorio en `857a0f1f` (`main`, `staging` y `dev` igualadas, comprobado con git antes de medir). Rúbrica: `agentic-audit v1`, `references/rubric-dev.md`, la misma copia local de la skill que en las auditorías 9 a 12 (fichero fechado el 2026-11-22). Modelo: `claude-opus-5-5`, esfuerzo `max`, ambos leídos de esta sesión (el identificador del modelo en la cabecera de la sesión y la salida de `/effort max`); ejecutada en línea, sin subagentes. Reauditoría de la auditoría 11 (2026-11-24, `3809de78`, 4,47/5) y segunda opinión sobre la auditoría 12 (mismo commit, 4,35/5).

## 0. Qué es esta pasada y qué no es

El mismo alcance que las auditorías 9 a 12: madurez del proceso frente a la arquitectura agentic-dev, en seis ejes. No es una auditoría de seguridad, pagos, alérgenos ni privacidad, aunque vuelve a leer el asesor de seguridad de Supabase alojado.

**Por qué existe esta pasada.** La auditoría 12 se ejecutó con `claude-sonnet-5-5` en `high`, no con el Opus que pedía su línea de arranque (lo dice su propio párrafo de comparabilidad); las auditorías 9 a 11 se ejecutaron con Opus 5.5. Esta pasada mide el mismo commit con Opus 5.5 en `max`, para que sus notas se puedan comparar con la auditoría 11 y los hallazgos de la auditoría 12 tengan una segunda opinión independiente.

**Cadencia.** Fuera de ciclo por decisión expresa del dueño (2026-12-01): la segunda pasada del día sobre el mismo commit, siete días después de la auditoría 11. La siguiente pasada ordinaria se sigue contando desde la auditoría 10 (hacia el 2026-12-23). **No hay ninguna épica de remediación abierta:** FRESCO-1287 está `Finalizada` y sus 8 hijas (FRESCO-1288 a 1295) están 8 de 8 en `Finalizada` (Jira, leído hoy). FRESCO-1261 está en `Listo`, pero es la épica aparcada para trabajo bloqueado, no una épica de remediación. Los hallazgos de la auditoría 12 aún no tienen épica. La ventana contiene 108 commits de primer padre (del 2026-11-24 23:36 al 2026-12-01 16:46) más un commit lateral, y 65 pull requests fusionadas (#1079 a #1148, todas hacia `staging`).

**Orden a ciegas.** Antes de puntuar, esta pasada había visto de la auditoría 12: la línea del índice de memoria de la sesión ("4.35 ... HIGH: UPEX copyright line is gone from LICENSE on main, review record stops after #1119"), el comienzo de su resumen de Engram y las líneas 3, 9, 11 y 13 de su informe (objetivo, modelo, cadencia, comparabilidad, conflicto de interés), leídas para responder a la pregunta del modelo. F1 y F3 vinieron sugeridos por esa línea de memoria; los dos se midieron con comandos propios de esta pasada antes de puntuar. Las seis notas se escribieron en un fichero temporal a las 20:14 CET, antes de abrir el informe; la sección 8 nombra cada cambio posterior.

**Conflicto de interés.** El auditor es de la misma familia de agentes que escribió buena parte de este repositorio. 107 de los 107 commits de primer padre que no son de bots llevan los trailers `Worktree:` y `Session:` de una sesión de agente; el único commit humano es la edición web `1cfac440` (F1, F9). Ninguno se escribió en esta sesión.

**Restricciones del encargo.** Solo lectura sobre el repositorio; los únicos ficheros escritos están en esta carpeta. Sin iniciar sesión en ningún entorno desplegado, sin servidor de desarrollo local y sin la pila local de Supabase.

## 1. Notas

| # | Eje | Auditoría 13 | Auditoría 11 | Δ | Auditoría 12 | Por qué se movió |
|---|---|---|---|---|---|---|
| 1 | Fundamentos | **3,8** | 4,4 | -0,6 | 4,3 | El mapa de datos está al día frente a las migraciones (A11-F6 cerrado); 71 ADR, índice completo. Pero el aviso MIT del boilerplate ha desaparecido de `LICENSE` en un repositorio público (F1), la aceptación del riesgo de Consum caducó mientras su refresco semanal sigue en marcha (F2), y el glosario y el mapa de datos van por detrás del producto (F7) |
| 2 | Backlog | **4,0** | 4,2 | -0,2 | 4,0 | 0 tarjetas abiertas sin épica; 33 defectos con tipo `Error`, 33 de 33 con severidad y tipo; criterios de historia comprobables (tres leídos). Pero la comprobación del §5 devuelve 8, cinco de ellas sin un criterio que la sincronización pueda leer (F4); causa raíz en 30 de 33 y adjuntos en 17 de 33 (F8); dos defectos conocidos sin tarjeta (F6) |
| 3 | Trazabilidad | **4,6** | 4,7 | -0,1 | 4,6 | 108 de 108 commits de primer padre convencionales, 52 de 52 commits de código con clave y PR, 107 de 107 commits no de bots con los dos trailers, 43 commits directos todos dentro de la política de docs, 19 de 20 despliegues a producción desde un SHA con staging en verde. El vigésimo es una edición web sobre `main` (F9) |
| 4 | Arquitectura | **4,5** | 4,5 | 0 | 4,6 | La espera de 241 s a Stripe ha desaparecido (16,5 s medidos hoy); 498 ficheros sin ciclos; ningún import de `lib/` hacia `components/` o `app/`; ningún color en crudo añadido. Contrapeso: un invariante de la lista de avisos aceptados devuelve ahora una fila (F5) |
| 5 | Verificación | **4,7** | 4,6 | +0,1 | 4,7 | 7979 pruebas, 0 fallos; tipos limpios; 59 de 59 escenarios manuales con garantía (A11-F5 cerrado); los fallos intermitentes se cuentan (A11-F2 cerrado); 39 de 39 commits `fix` traen su prueba; 20 de 20 humos de producción en verde. El juego de caos previo a la pasada no se ejecutó (F10) |
| 6 | Disciplina del agente | **3,9** | 4,4 | -0,5 | 3,9 | La bitácora dice lo que no se verificó y el registro de caos descartó una ejecución contaminada. Pero 0 de 19 PR `feat` y `fix` desde la #1120 llevan el registro de la etapa 3 que, según la regla S4, condiciona la fusión (F3), y la limpieza previa a la auditoría dio por protegida la línea de la licencia sin leer `main` (F1) |
| | **Global (media simple)** | **4,25** | 4,47 | -0,22 | 4,35 | 25,5 / 6 = 4,25 exacto. La auditoría 11 es 4,4667, publicada como 4,47 |

`README.md` sigue valiendo: la tendencia se mide por hallazgos cerrados, no por la nota. Con esa medida, los 9 hallazgos de la auditoría 11 están cerrados; F8 está cerrado en el texto y su ejecución es F10 (sección 3).

## 2. Hallazgos, ordenados por retorno sobre el esfuerzo

La severidad mide el coste para el propio método del proyecto. No hay ningún BLOCKER. "Nuevo" significa que no estaba, o no se informó, en la auditoría 11; cada hallazgo nombra también su equivalente en la auditoría 12.

### F1. El aviso de copyright del boilerplate ha desaparecido de `LICENSE` en el `main` público (Fundamentos, HIGH, problema real, nuevo; auditoría 12 F1)

`git show origin/main:LICENSE` lleva un solo aviso: `Copyright (c) 2026 Basilio Montes`. El repositorio nació como `62715337` ("initial commit from agentic-dev-boilerplate", 2026-07-24) con `Copyright (c) 2026 UPEX Galaxy`. La #1090 (`87ef03ea`, 2026-11-25) añadió la línea del dueño debajo, que es la forma correcta. El 2026-11-27, dos ediciones web idénticas de GitHub sobre el mismo padre `08dda5d6`, con 21 segundos de diferencia, borraron la línea de UPEX: `9c7c1fdc` (10:32:23, rama `BasiMontes-patch-1`) y `1cfac440` (10:32:44, directamente en `main`; su mensaje: "Updated copyright holder from 'UPEX Galaxy' to 'Basilio Montes'"). La #1113 fusionó `1cfac440` en `staging`; su descripción dice que la edición fue "confirmed by the owner on 2026-11-27".

El repositorio es público (`gh repo view`: `PUBLIC`) y sigue distribuyendo código del boilerplate (116 ficheros versionados solo en `cli/`, que `bun run up` mantiene al día). La única condición de la licencia: "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software."

La parte del agente, que pesa en Disciplina del agente: el relevo 08, línea 64 (ignorado por git), apunta que se borró `BasiMontes-patch-1` porque "it removed the `UPEX Galaxy` copyright line, which MIT requires keeping", y `.context/bitacora.md:262` registra el borrado. El mismo cambio llevaba cuatro días en `main`. No se leyó el destino (regla 16 de `AGENTS.md`).

Arreglo (10 minutos): una pull request que restaure la línea de UPEX Galaxy encima de la del dueño, y una entrada de bitácora que corrija la línea 262. Si UPEX Galaxy concedió otras condiciones por escrito, hay que dejar constancia de ese permiso en el repositorio. Pregunta para el dueño: ¿el borrado era intencionado y con qué base? Esto no es asesoramiento legal.

### F2. La aceptación del riesgo de Consum caducó hace 25 días y su refresco semanal sigue en marcha (Fundamentos, MEDIUM, problema real, nuevo; auditoría 12 F2)

`.context/ADR/ADR-0037-consum-catalog-risk-accepted.md:63`: "Review date. 2026-11-06". Línea 75: "passed without a recorded review. A new date is the founder's to set; it is not set here." Sigue sin fecha y ninguna tarjeta abierta lo recoge (una búsqueda en Jira de `ADR-0037` da cinco tarjetas, todas `Finalizada`). Mientras tanto, `.github/workflows/refresh-consum-catalog.yml:29` ejecuta `cron: '0 6 * * 3'`, cada miércoles, el próximo el 2026-12-02. La bitácora lo vio dos veces el 2026-11-30 ("pasó sin revisión", "sin fecha") y no se programó nada. El riesgo aceptado son datos de catálogo de un tercero sin consentimiento por escrito.

Arreglo (15 minutos): el fundador fija una fecha nueva o revoca; una actualización fechada en el ADR; una tarjeta bajo una épica abierta.

### F3. Ninguna PR `feat` o `fix` desde la #1120 lleva el registro de revisión de la etapa 3 (Disciplina del agente, HIGH, problema real, nuevo; auditoría 12 F3)

`.agents/skills/sprint-development/SKILL.md:693`, regla S4: "NEVER bypass code review on a PR that touches production behavior. Review checklist + Spec Compliance Matrix gate the merge." La línea 473 llama a la matriz "required output of Stage 3".

| PR `feat` y `fix` | Con sección de revisión o matriz (descripción o comentario) |
|---|---|
| #1079 a #1119 | 23 de 28 (el encabezado en la descripción es `## Spec compliance`) |
| #1120 a #1148 | **0 de 19** |

Las 19: #1121, 1123, 1124, 1125, 1126, 1128, 1129, 1130, 1132, 1133, 1136, 1137, 1141, 1142, 1144, 1145, 1146, 1147, 1148. No aparece otro sitio duradero: ningún fichero de matriz bajo `.context/`, ninguna plantilla de PR, 0 revisiones en GitHub, el único comentario en las PR es el bot de Vercel, ninguna palabra de revisión en los comentarios de Jira de seis de sus tarjetas (FRESCO-1303, 1333, 1335, 1338, 1340, 1342), y el fichero de sesión archivado de FRESCO-1335 se queda en su entrada de la etapa 1 (`progress.md`, 13 líneas). El conjunto incluye el reintento del webhook de Stripe (#1141), el editor del hogar con una migración en la base compartida (#1137) y la regla de raciones de los niños (#1133).

Esto prueba que no existe un registro duradero, no que nadie revisara dentro de una sesión. Con un solo mantenedor, `require_pr_reviews: 0` y sesiones de agente que fusionan su propio trabajo, ese registro es la única prueba de que la puerta funcionó. La auditoría 11 podía citar una revisión independiente que encontró un fallo real antes de fusionar (#1064); esta ventana no tiene nada comparable después de la #1119.

Arreglo (de 1 a 2 horas): recuperar el registro y añadir una comprobación de PR que falle si una PR `feat` o `fix` no trae sección de revisión, o escribir una decisión fechada del dueño que retire o aligere S4 (por ejemplo, por el modo Solo y el coste en tokens) y actualizar con ella la skill y `definition-of-done.md`. Pregunta para el dueño: ¿intencionado o perdido?

### F4. La comprobación del criterio de cierre que debe dar 0 da 8, y cinco de esas tarjetas no tienen un criterio que la sincronización pueda leer (Backlog, MEDIUM, problema real, nuevo; auditoría 12 F4)

Consulta del §5 de `audit-process.md`, ejecutada hoy con `acli`: **8** (auditoría 11: 0). Las 8 están `Finalizada` y se crearon el 2026-11-30 o el 12-01. Leídas una a una:

| Tarjetas | Encabezado en la descripción | Lo lee `sync-jira-issues.ts` |
|---|---|---|
| FRESCO-1328, 1329, 1330 | ninguno; solo la plantilla de defecto (Resumen, Pasos, Resultado esperado) | no |
| FRESCO-1333, 1334 | `Criterios de aceptación (propuesta)` | no |
| FRESCO-1332, 1336, 1337 | `Criterios de aceptación` o `Criterio de aceptación` | sí, como sinónimo |

`scripts/sync-jira-issues.ts:1417` (`CLOSING_CRITERIA_HEADING`) acepta el sinónimo solo si el encabezado termina ahí, así que "(propuesta)" lo rompe. Cinco de ocho tarjetas se cerraron sin un criterio que lea el propio analizador del proyecto, dos de ellas con criterios todavía marcados como propuesta. `jira:closure-evidence` dio 0 y 0 porque no ejecuta el §5.

Arreglo (1 hora): añadir la sección a las cinco tarjetas; hacer que `jira:closure-evidence` ejecute la consulta del §5 y salga con 1, para que no sea una auditoría la primera en verlo.

### F5. Un invariante de la lista de avisos aceptados devuelve una fila (Arquitectura, LOW, problema real, nuevo; auditoría 12 F5)

`docs/workflows/supabase-advisor-accepted.md:8`: una familia solo se acepta mientras su consulta no devuelva filas, y una fila es una regresión. La consulta 2 (líneas 31 a 36), ejecutada hoy en solo lectura, devuelve `recipes.Recetas públicas para lectura` (`{authenticated}`, `SELECT`, `using (true)`). Causa: la migración `20261126210000_recipes_anon_reads_active_only.sql` (FRESCO-1315, #1102) dio a `anon` una política solo de recetas activas y mantuvo el catálogo entero para quien tiene sesión porque "menus already generated point at recipes retired since". La decisión es intencionada, está documentada en la migración y la tabla no guarda datos personales; ni la razón de la página (línea 27) ni su consulta se actualizaron, así que el invariante lleva cinco días fallando. Asesor hoy: 28 WARN (auditoría 11: 27) y 17 INFO, todos dentro de las cuatro familias; las consultas de funciones `SECURITY DEFINER` y de tablas sin política no devuelven filas, y la comprobación de `cron` da `false` para los dos roles de la API.

Arreglo (10 minutos): excluir `recipes` en la consulta 2 y añadir la razón en la línea 27.

### F6. Dos defectos conocidos viven solo en la bitácora y en un relevo (Backlog, LOW, conocidos por el dueño; auditoría 12 F6)

Se juzga solo cómo se siguen, como pide el encargo. El esqueleto de carga desfasado de `/menu`: `bones/menu-page.bones.json` se versionó por última vez el 2026-09-08 (`05c6645a`), antes de que la #1145 quitara una tarjeta y la #1148 cambiara el espaciado; es una línea "Siguiente" de la bitácora. El mensaje de presupuesto: `lib/menu/budget-warning.ts:25` construye `${exceso.toFixed(2)}€`, así que escribe punto donde el formateador común `formatPrecio` (`lib/utils.ts:60`, FRESCO-819) escribe coma; solo está en el relevo 08, ignorado por git. La regla permanente del dueño es que el trabajo real lleva tarjeta.

Arreglo (10 minutos): una tarjeta para cada uno bajo una épica abierta.

### F7. El glosario y el mapa de datos van por detrás del producto (Fundamentos, LOW, problema real, nuevo; la auditoría 12 F7 cubre la regla de raciones)

La prueba más afilada de la rúbrica falla en un punto: `.context/business/domain-glossary.md:112` dice que las comidas de un solo día "is not given its own term" y pide no inventar "daily menu", mientras la cabecera de inicio dice "Tu menú de hoy, listo." (`components/menu/menu-header.tsx:17`) y las tarjetas y el recorrido guiado usan "Tu menú de hoy". La línea 96 sigue llamando a `user_profiles` "Designed, not yet live". El glosario (último commit, 2026-11-23) no tiene entrada para los tres conceptos que añadió esta ventana: "Sin planificar" (FRESCO-1312), la lista de la compra desactualizada (FRESCO-1333, 1337) y la ración de un niño, 0,7 de la de un adulto (FRESCO-1332). `business-data-map.html:423` sigue diciendo que la consolidación "scales by household size over `meta.raciones`". `context:stale` da por actual el mapa de datos porque sigue las migraciones, y este desfase llegó sin ninguna.

Arreglo (30 minutos): entradas de glosario para los tres conceptos; aceptar "menú de hoy" como término o cambiar el texto; la frase del mapa de datos.

### F8. La puerta de cierre de los defectos se cumple en parte (Backlog, LOW, problema real, nuevo; auditoría 12 F8)

33 tarjetas `Error` creadas desde el 2026-11-24, todas `Finalizada`. Severidad 33 de 33, tipo de error 33 de 33, campo de evidencia 33 de 33, causa raíz **30 de 33** (falta en FRESCO-1300, 1302 y 1337), algún adjunto **17 de 33**. En los defectos de pantalla, el campo de evidencia nombra ficheros PNG del "repo fresco-qa, local" (FRESCO-1328, 1337) y no hay nada adjunto. `definition-of-done.md:36` pide la causa raíz al cerrar y una captura en la evidencia. `scripts/check-closure-evidence.ts:109` solo pide resumen, tipo, comentarios, padre y enlaces. Lo que se sostiene: 39 de 39 commits `fix` de la ventana cambian un fichero de pruebas en la misma PR, como pide esa misma fila de la definición de hecho.

Arreglo (1 hora): poner las tres causas raíz, adjuntar las capturas y añadir la causa raíz a `jira:closure-evidence`.

### F9. Una edición web llegó a `main` y a producción por fuera de todas las puertas (Trazabilidad, LOW, problema real, nuevo; auditoría 12 F9)

`1cfac440` no tiene asunto convencional, ni clave, ni PR, ni trailers. Su despliegue a producción se creó el 2026-11-27 a las 09:34Z y no existe ningún `PR Check` de staging para ese SHA; los otros 19 despliegues a producción de la ventana tenían uno en verde, y los 20 pasaron el humo posterior al despliegue. Además rompió el espejo por avance rápido, así que la #1113 (`ca738662`, padres `c4a63878` y `1cfac440`) es un commit de fusión en un repositorio que solo permite fusiones squash (`mergeCommitAllowed: false` hoy); su descripción explica por qué. `accepted_divergences` en `.agents/project.yaml` ya dice que "a hand-typed `git push origin main` is not blocked"; una edición web es el mismo agujero. El contenido era una línea de licencia, así que no llegó a nadie código sin probar.

Arreglo (1 hora): un workflow en cada push a `main` que falle, y abra una incidencia, cuando el SHA no tenga un `PR Check` de staging correcto.

### F10. El juego de caos previo a la pasada no se ejecutó esta semana (Verificación, LOW, arrastrado en su forma desde A11-F8; auditoría 12 F10)

`docs/workflows/chaos-experiments.md:349-356` pide, antes de cada pasada, `flows` con salida 0, los cuatro fallos de infraestructura, `chaos:stripe-stall` y una fila nueva fechada. Las filas del 2026-12-01 cubren el Stripe falso de FRESCO-1286 (S1e a S1h, S2a y S2b, la repetición de `webhook-db-drop`), con la hipótesis escrita antes: buen trabajo, pero no es ese juego. La última fila de `flows` es del 2026-11-24 y las de fallos, del 2026-11-22 y del 11-24. §6 de `audit-process.md`: una fila más antigua o ausente es un hallazgo. Esta pasada ejecutó la parte que no necesita la pila: `chaos:stripe-stall` se rindió a los **16,5 s** con 2 conexiones (registro 16,6 s, auditoría 11 241,0 s). La línea 355 sigue hablando del límite como uno que "acuerde FRESCO-1285", aunque FRESCO-1285 ya lo fijó (8 s, 1 reintento).

Arreglo (de 30 a 60 minutos): ejecutar el juego antes de la próxima pasada ordinaria, o escribir en el §6 que una pasada fuera de ciclo se lo salta; corregir la redacción de la línea 355.

### F11. FRESCO-1219 está bien seguida y su fecha de cierre más temprana se ha movido (Verificación, INFO, conocida por el dueño; auditoría 12 F11)

Las tres repeticiones de la ventana tienen comentario con el identificador de la ejecución y la causa leída en los registros: 11-30 `f307a52c` (fallo, sin relanzar), 11-30 `24f65996` (relanzada; Kong respondió 502 a `jsonb_set_comprado`) y 12-01 `faa08d1f` (relanzada; `Bus error` al arrancar Supabase local). `PR Check` en los push a staging: 100 ejecuciones, 96 de 99 terminadas en verde al primer intento, 1 fallo, 1 cancelada. El criterio pide 14 días sin relanzar, así que el relanzamiento del 12-01 mueve el cierre más temprano al 2026-12-15; la tarjeta no lo dice. La auditoría 12 preguntó si esa ventana es alcanzable a este ritmo; la pregunta sigue en pie.

### F12. Higiene (INFO)

- **Lint:** 0 errores, 4 avisos, los mismos cuatro que en las auditorías 10 a 12.
- **Mapas de negocio:** `context:stale` da 4 avisos: el mapa de funcionalidades (2026-11-25) tiene después 10 commits en `app/` y 2 en Edge Functions; el de la API (2026-11-23), 2 y 2.
- **Tamaño de las instrucciones:** `instructions:check` pasa con `AGENTS.md` en 23531 bytes, por encima del objetivo de 16384 (techo de 24576).
- **Conjunto de diseño:** el relevo 08, línea 66, apunta que las tarjetas de interfaz del 2026-12-01 cargaron solo `frontend-design`, no el conjunto de diseño que pide la regla 14 de `AGENTS.md`, "a gap against the project rule". Solo consta en ese fichero ignorado por git.
- **Rotación de la bitácora:** `.context/bitacora.md` tiene 48 entradas; toca rotar al pasar de 50.

## 3. Hallazgos de la auditoría 11, revisados

| Auditoría 11 | Estado | Comprobado hoy con |
|---|---|---|
| F1 defectos de caos como `Tarea` | Cerrado | FRESCO-1283 y 1284 son `Error`; los pasos 4 y 5 de "Cómo añadir un experimento" exigen el tipo y la repetición; fila de E1 repetido el 11-25; la siguiente debilidad de caos, FRESCO-1335, se tipificó `Error` y se cerró con una fila de repetición el 12-01 |
| F2 los intermitentes cuentan relanzamientos | Cerrado | FRESCO-1219 recoge un fallo que no se relanzó (`f307a52c`) |
| F3 portal y enlaces | Cerrado | 1283, 1284 y 1285 enlazan con FRESCO-1251; el botón del portal corta a los 20 s (`components/profile/manage-subscription-button.tsx:31`) |
| F4 rastro del forzado | Cerrado, sin estrenar | `scripts/git-promote.ts` escribe etiquetas `promote-override/*`; ninguna en `origin`, así que no hubo forzado en la ventana |
| F5 escenarios manuales | Cerrado | `qa:manual-stale`: 55 protegidos por una prueba, 4 verificados hace menos de 42 días, 0 caducados |
| F6 mapa de datos | Cerrado frente a las migraciones | el desfase de contenido es F7 |
| F7 comprobación de PostHog | Cerrado, criterio reescrito | FRESCO-1289, 2026-11-25: PostHog EU respondió 200 a `captureServerEvent` con `posthog-node` 6; la reescritura tiene el visto bueno del dueño y da su motivo |
| F8 caos y pasadas de solo lectura | Respondido en el texto | §6 reescrito; no ejecutado esta semana (F10) |
| F9 cadencia | Cerrado | fila de la auditoría 11 en `README.md` |

### Comprobaciones fijas que el proceso pide repetir en cada pasada

| Comprobación | Resultado hoy | Tendencia |
|---|---|---|
| Consulta del §2 (tarjetas abiertas sin épica) | **0** | 0 en la auditoría 11 |
| Consulta del §5 (criterio de cierre, creadas desde el 11-24) | **8** | 0 en la auditoría 11 (F4) |
| `bun run ci:e2e-wallclock` (últimas 12 ejecuciones verdes de staging, todas del 12-01) | media **5m48s**, máximo **6m38s**; una ejecución por encima de 6m30s, nunca dos seguidas, así que el disparador de la ADR-0018 no ha saltado | auditoría 11: 5m49s y 6m32s. Media plana, máximo 6 s más |
| `bun run jira:closure-evidence` | 68 cerradas en 7 días, 0 sin comentario, 0 defectos sin épica ni enlace | 61, 0, 0; no mira la causa raíz ni el §5 (F4, F8) |
| Caos (§6) | solo `stripe-stall`: 16,5 s, 2 conexiones | 241,0 s en la auditoría 11 (F10) |
| `bun run qa:manual-stale` | 59 de 59 con garantía, 0 caducados, 0 sin fecha, 0 guardas rotas | 1 de 59 vigente en la auditoría 11 |
| `bun run qa:stripe-portal` | 3 de 3 comprobaciones bien, solo **modo de pruebas** | |
| `bun run context:stale` | 4 avisos (F12) | |
| `bun run test` | 7979 pruebas en 605 ficheros: **7209 pasan, 770 omitidas, 0 fallan**, 84 s | 7563, 6819 pasan, 744 omitidas. Las omitidas son la suite de integración con base de datos, que ejecuta su propio job de CI |
| `bun run types:check` | limpio | |
| `bun run lint:check` | 0 errores, 4 avisos | sin cambios |
| `adr:check`, `cycles:check` | 71 ADR, índice completo; 498 ficheros, sin ciclos | 71; 485 |
| `git:checks verify`, `git:policy verify` | los cinco checks declarados son obligatorios en `main`, `staging` y `dev`; 0 deriva; force-push y borrado bloqueados por la protección clásica | sin cambios |
| `PR Check` en los push a staging desde la auditoría 11 | 100 ejecuciones: 98 en verde (2 tras relanzar), 1 en rojo, 1 cancelada | F11 |
| Despliegues a producción desde la auditoría 11 | 20: 19 desde un SHA con `PR Check` de staging en verde, 20 con humo posterior en verde, 0 forzados | F9 |

## 4. Asuntos conocidos, juzgados por cómo se siguen

| Asunto | Seguimiento | Veredicto |
|---|---|---|
| PR #1127 y FRESCO-1327 | PR abierta y fusionable (6 checks en verde, 2 omitidos, 1 pendiente); tarjeta en `WIP`; la bitácora nombra la imagen que espera y su migración sin aplicar | Bien |
| FRESCO-1219 | `WIP`; cada repetición comentada con su ejecución y su causa | Bien; la fecha de cierre más temprana está desfasada (F11) |
| Esqueleto desfasado de `/menu` | una línea de bitácora | Sin tarjeta (F6) |
| Céntimos del mensaje de presupuesto | solo en un relevo ignorado por git | Sin tarjeta (F6) |

## 5. Lo que respalda la evidencia

Medido o citado, sin elogios genéricos.

- **Todo cambio es trazable.** 108 de 108 commits de primer padre convencionales; 52 de 52 commits `feat`, `fix`, `refactor`, `perf` y `test` llevan una clave `FRESCO-` y un `(#PR)`; 107 de 107 commits no de bots llevan los dos trailers; sin atribución a la IA; los 43 commits sin PR solo tocan rutas que permite la política de docs; mediana de 2 ficheros por commit, máximo 25.
- **Cada arreglo trae su prueba.** 39 de 39 commits `fix` de la ventana cambian un fichero de pruebas en la misma PR.
- **La puerta de publicación aguantó para el código.** 19 de 20 despliegues a producción salieron de un SHA cuyo `PR Check` de staging pasó, 20 de 20 pasaron el humo posterior y no se forzó ninguna promoción.
- **El caos encontró un fallo de pagos y se cerró el mismo día.** S2b, con la hipótesis escrita antes, mostró el webhook respondiendo `200` con la base de datos parándose; FRESCO-1335 se tipificó `Error`, se arregló en la #1141 con una prueba y se repitió en una fila fechada. El registro además tira una ejecución contaminada y dice por qué: "**Pasada descartada:** la primera ejecución de S2a no vale. El Stripe falso firmaba con el `STRIPE_WEBHOOK_SECRET_DEV` que exportaba la terminal".
- **La bitácora dice lo que no se vio.** FRESCO-1333: "el retest no fue independiente. Sin probar: conservar productos añadidos desde sugerencias". El último comentario de FRESCO-1337 corrige el anterior: "La pantalla se verificó en fresco-pre con el mismo commit; en producción no se miró."
- **Los criterios de historia son comprobables.** FRESCO-1342: "En una ventana de 1280 × 687, con menú, se ve entero el título «Últimas recetas añadidas» sin hacer scroll." Se puede escribir una prueba que falle sin hacer ninguna pregunta; lo mismo vale para FRESCO-1339 y 1340.
- **La forma se mantiene.** Ningún import de `lib/` hacia `components/` o `app/`, ninguno de `components/` hacia `app/`, ningún color en crudo añadido; el único valor arbitrario añadido es un área táctil de 44 px. Stripe se rinde ahora a los 16,5 s en lugar de a los 241 s.
- **Higiene de credenciales.** `.env` nunca se versionó; 0 cadenas con forma de token en los 260 ficheros cambiados desde la auditoría 11; un escaneo que solo cuenta, sobre los 35 ficheros de `.playwright/`, encuentra 0 de las seis contraseñas de prueba de los entornos desplegados.

## 6. Superficie en vivo

Anónima y de solo lectura sobre `fresco-pre`, una sesión de navegador lanzada desde el directorio temporal y cerrada al final. `fresco-pre` sirve `668ffbfa`: `vercel inspect` la resuelve al despliegue de preview creado el 2026-12-01 a las 16:23 CET, que GitHub registra para ese SHA; `857a0f1f` solo añade una entrada de bitácora.

- **`/` a 390 y 1440 px.** `lang="es"`, un `h1`, 15 encabezados sin saltos, 20 de 20 imágenes con `alt`, sin desbordamiento horizontal en ninguna de las dos anchuras. Los únicos objetivos de menos de 24 px son el enlace para saltar al contenido (1x1 hasta que recibe el foco) y el enlace en línea "Política de privacidad" (124x15), los dos exentos según WCAG 2.5.8. En una carga repetida: TTFB 28 ms, DOM listo 349 ms, carga 587 ms, LCP 384 ms, CLS 0 (caché caliente, Chrome de escritorio sin limitar, no es una cifra de campo).
- **Consola.** 0 errores, 0 avisos.
- **`/legal/cookies`.** La fila `budget_warning_dismissed` de la #1147 está publicada; un `h1`, sin desbordamiento.
- **Redirecciones anónimas y salud.** `/menu` responde 307 a `/login`; `/calendar`, `/shopping-list`, `/profile`, `/profile/preferences` y `/admin/recipes` responden 307 a `/login?next=…`. `/api/health` responde `{"status":"ok","checks":{"app":"ok","supabase":"ok"}}` en 1,3 s. El `robots.txt` de staging lo prohíbe todo.

## 7. Puntos ciegos

- **No se ejerció la aplicación con sesión:** sin login y sin pila local, por encargo. El editor del hogar de FRESCO-1333 y los cambios de menú del 12-01 no se midieron en vivo.
- **La revisión dentro de una sesión** no deja rastro que esta pasada pueda leer; no se abrieron las transcripciones de otras sesiones (F3).
- **Caos §6:** solo se ejecutó `stripe-stall`.
- **No se abrió `.env.ci`**, así que las contraseñas de prueba de la pila local no entraron en el escaneo que solo cuenta.
- **Las capturas del repositorio `fresco-qa`** no se miraron (F8).
- **Licencia:** se desconoce si UPEX Galaxy permitió el borrado (F1).
- **La calidad de las pruebas** se contó, no se muestreó; sin cobertura ni mutación. `qa:manual-stale` comprueba que existe el fichero de guarda nombrado, no que proteja el escenario.
- **Ajustes alojados:** solo se leyeron el asesor de seguridad, sus cuatro consultas, las políticas de `recipes`, la protección de ramas y el portal de Stripe en modo de pruebas; no el asesor de rendimiento, los ajustes de Vercel ni los de Auth.
- **Los tiempos en vivo** son de una carga repetida.
- **La fidelidad de diseño** solo se comprobó por el diff del plan de pantallas y el escaneo de colores en crudo.
- **La ceguera frente a la auditoría 12 fue parcial** (sección 0).

## 8. Conciliación con la auditoría 12

La auditoría 12 midió el mismo commit horas antes. Su informe en inglés se leyó entero después de fijar las seis notas.

| Auditoría 12 | Veredicto | Evidencia en esta pasada |
|---|---|---|
| F1 línea de la licencia | Confirmado | medido de forma independiente (sección 2, F1). Colocado de otra forma: la auditoría 12 lo pesa en Disciplina del agente; esta pasada pesa el estado de la licencia en Fundamentos y la creencia sin verificar de la limpieza en Disciplina del agente. Su cita `bitacora.md:264` es hoy la línea 262 |
| F2 revisión de Consum | Confirmado | líneas del ADR y búsqueda en Jira; el cron semanal se verificó después de leerla |
| F3 registro de la etapa 3 | Confirmado | recuento propio: 23 de 28 antes de la #1120, 0 de 19 después; las mismas 19 PR |
| F4 el §5 da 8 | Confirmado | las 8 tarjetas leídas una a una; el regex del analizador se verificó después de leerla |
| F5 fila del asesor | Confirmado | misma consulta, misma fila, misma causa |
| F6 trabajo conocido sin tarjeta | Confirmado | la fecha del fichero del esqueleto se verificó después de leerla |
| F7 regla de raciones de los niños | Confirmado | `business-data-map.html:423` verificado después de leerla; esta pasada añade la contradicción del glosario y dos conceptos que faltan |
| F8 puerta de los defectos | Confirmado | causa raíz 30 de 33 hallado antes de leerla; adjuntos 17 de 33 y los ficheros de evidencia locales verificados después |
| F9 edición web en `main` | Confirmado | datos propios de despliegues y ejecuciones |
| F10 juego de caos | Confirmado | `stripe-stall` reproducido en 16,5 s |
| F11 FRESCO-1219 | Confirmado | añade la fecha de cierre más temprana desfasada |
| F12 higiene | Confirmado | tamaño de las instrucciones y nota del conjunto de diseño verificados después de leerla |

Ningún hallazgo de la auditoría 12 se discute en los hechos y ninguno dejó de reproducirse. Esta pasada añade lo que la auditoría 12 no tenía: la contradicción del glosario (F7), el commit que sirve `fresco-pre` y el escaneo de contraseñas que solo cuenta (dos puntos ciegos de la auditoría 12), los 39 de 39 arreglos con prueba y los tres criterios de historia leídos.

**Cambios de nota después de leer la auditoría 12,** cada uno por un hallazgo que esta pasada verificó por sí misma:

- Fundamentos de 3,9 a **3,8**: F2 sube de LOW a MEDIUM tras verificar el cron semanal en `refresh-consum-catalog.yml:29`.
- Backlog de 4,1 a **4,0**: F4 sube de LOW a MEDIUM tras verificar que `CLOSING_CRITERIA_HEADING` no lee ninguno de los criterios de cinco de las ocho tarjetas.
- Disciplina del agente de 4,1 a **3,9**: F3 sube de MEDIUM a HIGH tras verificar la regla S4 en `SKILL.md:693`; y la creencia de la limpieza en F1, verificada en el relevo 08, línea 64.
- Trazabilidad, Arquitectura y Verificación sin cambios. La media a ciegas fue 4,31 (25,9 / 6 = 4,316, truncada).

| Eje | Auditoría 13 | Auditoría 12 | Δ | Por qué difieren |
|---|---|---|---|---|
| Fundamentos | 3,8 | 4,3 | -0,5 | el estado de la licencia pesa aquí (unos -0,3), más la contradicción del glosario que la auditoría 12 no informó |
| Backlog | 4,0 | 4,0 | 0 | |
| Trazabilidad | 4,6 | 4,6 | 0 | |
| Arquitectura | 4,5 | 4,6 | -0,1 | esta pasada mantiene la regresión del asesor como contrapeso del arreglo de Stripe; la auditoría 12 deja que el arreglo mueva el eje |
| Verificación | 4,7 | 4,7 | 0 | |
| Disciplina del agente | 3,9 | 3,9 | 0 | mismo nivel, distinto contenido: la auditoría 12 pone aquí la licencia y el registro de revisión; esta pasada, el registro de revisión y la creencia de la limpieza |
| **Global** | **4,25** | **4,35** | **-0,10** | con la licencia pesada como en la auditoría 12, esta pasada quedaría cerca de 4,30; los 0,05 restantes son Fundamentos (F2, F7) y Arquitectura |

El cambio de modelo movió la nota menos que la colocación de un solo hallazgo. Las dos pasadas encontraron los mismos problemas.

## 9. Orden de trabajo sugerido (no es un plan, no se crean tarjetas)

Las auditorías 12 y 13 midieron el mismo commit y sus hallazgos se solapan casi por completo, así que el §2 de `audit-process.md` apunta a una sola épica de remediación para las dos.

1. **F1:** restaurar el aviso o dejar constancia del permiso.
2. **F2:** fijar o revocar el riesgo de Consum antes del refresco del próximo miércoles.
3. **F3 y F4:** decidir qué es la puerta de revisión y luego hacerla mecánica, junto con el §5.
4. **F5, F6 y F7:** menos de una hora entre los tres.
5. **F8, F9 y F10:** una tarjeta de higiene por eje.
6. **F11:** una decisión del dueño sobre el criterio de FRESCO-1219.
