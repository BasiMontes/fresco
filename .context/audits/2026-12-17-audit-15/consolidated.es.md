# Auditoría 15 - pasada de madurez del proyecto (agentic-audit, subject=dev, lens=internal)

Fecha: 2026-12-17. Objetivo: este repositorio en `aa07e115`, la punta de `staging`; `main` y `dev` están en `c620067b`, tres commits por detrás (FRESCO-1434, FRESCO-1435, FRESCO-1436), a la espera de la próxima promoción por lotes. Rúbrica: `agentic-audit v1`, `references/rubric-dev.md`, la misma copia local de la skill que en las auditorías 9 a 14. Modelo: `claude-opus-5-5` con esfuerzo `max`. Modo: `subject=dev · lens=internal`. Ventana: `9cea0e6a..aa07e115`, 109 commits de primer padre entre el 2026-12-02 y el 2026-12-17 (74 PR fusionados con squash, #1127 y de #1167 a #1244, más 35 commits directos de documentación).

## 0. Qué es esta pasada y qué no es

- **Cadencia.** El §1 de `audit-process.md` fija una pasada mensual, y la auditoría 14 situó la siguiente ordinaria hacia el 2026-12-23. El dueño pidió esta el 2026-12-17, seis días antes. Se trata como la pasada ordinaria adelantada, igual que la auditoría 10, no como una pasada fuera de ciclo. Por eso aplica el §6 (una fila de caos de la misma semana), y su ausencia es F4. Si el dueño ejecuta el ejercicio de caos esta semana con la pila recién arrancada, F4 se cierra al releer el registro; este informe no lo espera.
- **Requisito del §2.** La épica de remediación de la auditoría 14, FRESCO-1367, sigue en `Listo` aunque sus 16 hijas están `Finalizada` (la última, FRESCO-1381, el 2026-12-15). La pasada se hizo igualmente a petición del dueño. Queda anotado aquí con los recuentos, como pide el §2, y la épica abierta es F3.
- **No es ciega respecto a la auditoría 14.** Su informe se leyó entero antes de puntuar, para revisar sus nueve hallazgos. Las notas de la sección 1 se escribieron en un archivo temporal a las 2026-12-17T15:59Z, antes de volver a abrir su tabla de notas, y no se cambiaron después. La sección 8 las concilia.
- **Conflicto de interés.** El auditor es de la misma familia de modelos que las sesiones que escribieron la mayor parte del código, las tarjetas y los registros de la ventana. La mitigación es la de las auditorías 13 y 14: cada afirmación apunta a un archivo, un comando, una consulta o un id de ejecución, y el dueño puede repetir cada una.
- **Restricciones.** Solo lectura sobre el repositorio: los únicos archivos escritos son los cuatro de este informe. Sin inicio de sesión en ningún entorno desplegado; la superficie en vivo es anónima y solo en `fresco-pre`. No se arrancó la pila local de Supabase ni se ejecutó ningún experimento de caos (decisión del dueño, 2026-11-24). La base de datos alojada se leyó solo con el MCP de solo lectura.

## 1. Notas

| # | Eje | Auditoría 15 | Auditoría 14 | Δ | Auditoría 11 | Δ | Por qué se movió |
|---|---|---|---|---|---|---|---|
| 1 | Fundamentos | **4.4** | 4.5 | -0.1 | 4.4 | 0 | Los ADR, el plan de diseño, los mapas de negocio y `DESIGN.md` siguieron el ritmo de una épica grande, y casi todo A14-F4 está corregido. En contra: el glosario sigue definiendo el push y los avisos como si no hubiera correo ni push de eventos, dos semanas después de que ambos salieran (F1). |
| 2 | Backlog | **4.2** | 4.3 | -0.1 | 4.2 | 0 | Las dos consultas que deben dar 0 dan 0, y `jira:closure-evidence` sale limpio. En contra: tres huecos que las comprobaciones no ven: la épica de remediación sin cerrar (F3), defectos tipados como `Tarea` (F5) y un defecto de pantalla cerrado sin su captura (F6). Dos son reincidencias. |
| 3 | Trazabilidad | **4.8** | 4.8 | 0 | 4.7 | +0.1 | 109 de 109 commits convencionales, todos los commits humanos con sus trailers forenses, 0 atribuciones, 20 de 20 pushes a `main` por la puerta de staging, 0 deriva de política, 202 de 202 migraciones en el registro alojado. |
| 4 | Arquitectura | **4.7** | 4.6 | +0.1 | 4.5 | +0.2 | Los avisos de lint pasaron de 4 a 0, ciclos y código muerto siguen en 0, el advisor sigue dentro de las familias aceptadas, y las revisiones de las rutas de riesgo cazaron bloqueantes reales antes de fusionar. La suposición sobre el framework que hay detrás de F2 cuenta en Verificación, donde cayó su coste. |
| 5 | Verificación | **4.5** | 4.7 | -0.2 | 4.6 | -0.1 | La batería creció y sigue con 0 fallos, la cobertura subió y el tiempo de e2e bajó. En contra: un contrato ya publicado del que dependen dos correos salientes escapó a todas las comprobaciones automáticas (F2), y la fila de caos no es de esta semana (F4). |
| 6 | Disciplina del agente | **4.7** | 4.3 | +0.4 | 4.4 | +0.3 | A14-F1, el único hueco con nombre del eje, está cerrado con una puerta que hace fallar PR, y las revisiones que obliga encontraron problemas reales. La bitácora anota las desviaciones y lo no verificado. |
| | **Global** | **4.55** | **4.53** | **+0.02** | **4.47** | **+0.08** | |

`README.md` sigue vigente: la tendencia se mide por hallazgos cerrados, no por la nota. De los nueve hallazgos de la auditoría 14, siete están cerrados y dos cerrados en parte (F4 y F9). Dos de los cerrados volvieron con un caso nuevo: la forma de F3 con FRESCO-1367, y F5 una vez con FRESCO-1424 (sección 3).

## 2. Hallazgos, ordenados por rendimiento del esfuerzo

La severidad mide el coste para el propio método del proyecto. No hay BLOCKER ni HIGH: dos MEDIUM, cuatro LOW y tres INFO. «Nuevo» significa que la auditoría 14 no lo recogió; «heredado» nombra el hallazgo de la auditoría 14 que continúa.

### F1. El glosario sigue diciendo que el producto no envía correos ni push de eventos, dos semanas después de que salieran ambos (Fundamentos, MEDIUM, problema real, nuevo)

`.context/business/domain-glossary.md:83` define el push como «used only by the weekly re-engagement reminder (`FRESCO-241`) … a single weekly opt-in reminder». La línea 85 define el aviso como «**Explicitly not push, not email, not native notifications** — those are out of MVP scope».

Entre el 2026-12-06 y el 2026-12-17, la épica FRESCO-1389 publicó el interruptor «Avisos por correo» y tres correos de aviso (FRESCO-1392, 1393, 1394, 1397), los avisos de la compra y de platos sin marcar (1397, 1398), el resumen del mes con su aviso del día 1 (1399) y el punto de la campana para recetas nuevas (1395). El texto legal (`components/legal/legal-content-data.ts:205` y `:221`), las plantillas de correo, los mapas de negocio (el módulo del mapa de funcionalidades «Notice centre, web push and notice emails», y `notice_deliveries` y `notice_email_tokens` en el mapa de datos) y el plan de diseño (§4.24, de §5-AG a §5-AK) los describen. El glosario es la única fuente que no se movió.

Por qué importa: el glosario es la fuente de lenguaje del dominio que cargan los agentes para nombrar y acotar. Un agente al que se le pida ampliar los avisos lee «not email … out of MVP scope» y, o se resiste a un trabajo válido, o nombra las cosas en contra del código. La regla que debía haberlo cazado existe: `docs-follow-through.md:22` pide revisar el glosario «when the change introduces or changes a DOMAIN term», y las historias de la épica introdujeron al menos tres. Es otra vez la forma de A14-F4: una regla de documentación sin comprobación mecánica.

Arreglo: reescribir las dos entradas (el push ahora también lleva push de eventos, dentro del límite semanal de FRESCO-1386; el aviso ahora incluye el canal de correo detrás del consentimiento de FRESCO-1392) y añadir `aviso por correo`, `resumen del mes` y `visita diaria` (`ultima_visita_at`). Veinte minutos. Una guarda mecánica es opcional: `docs:check` podría marcar una entrada del glosario que llame «out of MVP scope» a algo que el mapa de funcionalidades da por implementado.

### F2. Un contrato ya publicado del que dependen dos correos salientes no tenía ninguna prueba que ejecutara el runtime real, y el arreglo no añade ninguna (Verificación, MEDIUM, problema real, nuevo)

FRESCO-1393 (el correo del lunes) y FRESCO-1394 (el del quinto día) deciden a quién escribir a partir de `user_profiles.ultima_visita_at`, que `record_visit()` escribe con la primera página de cada día de aviso. El proxy reconocía una visita a página en parte por la cabecera `rsc`. Next 16.5 borra las cabeceras del App Router antes de que corra `proxy.ts` (el PR #1244 cita `node_modules/next/dist/server/web/adapter.js`, líneas 147-160), así que esa rama no se ejecutó nunca. Las pruebas unitarias falseaban la cabecera y pasaban; el PR #1244 dice «the tests that faked the header now assert what the proxy really sees». Las cargas completas desde un navegador normal sí contaban (`sec-fetch-dest: document`), las navegaciones del lado del cliente nunca, de modo que un día pasado solo dentro de una pestaña abierta mucho tiempo o de la app instalada cuenta como día sin visita.

La rama muerta llegó a producción con la promoción del 2026-12-08 y sigue allí: el arreglo (#1244, `aa07e115`) está solo en `staging`. Lo encontró una comprobación real en `fresco-pre` (FRESCO-1436, 2026-12-17), porque el dueño mantiene FRESCO-1393, 1394 y 1397 en `Merged` hasta ver un correo real. Ninguna comprobación automática lo encontró.

El arreglo trae solo pruebas unitarias: `app/api/visit/route.test.ts`, `components/layout/visit-beacon.test.tsx`, `lib/api/user-profile/daily-visit.test.ts` y `proxy.test.ts`. Buscar en `tests/` `record_visit`, `ultima_visita`, `api/visit` y `fresco_visit` solo encuentra las pruebas de integración con la base de datos de la selección de destinatarios (`tests/db/inactive-user-email.test.ts`, `tests/db/monday-plan-email.test.ts`), que siembran la columna directamente.

Alcance hoy: una cuenta tiene el consentimiento `notice_emails` en el proyecto alojado (consulta de solo lectura, 2026-12-17), y la bitácora del 2026-12-16 anota que `notice_deliveries` no tiene filas desde el 2026-12-07. Bajo ahora, y crece con cada alta.

Por qué importa más allá de este fallo: `AGENTS.md` empieza con «This is NOT the Next.js you know». Una prueba que falsea un contrato del framework demuestra el código contra la idea que el autor tiene de Next, no contra Next, y el caso se repetirá allí donde el proxy lea una propiedad de la petición.

Arreglo: un escenario e2e que inicie sesión, navegue del lado del cliente a una segunda página y compruebe que `/api/visit` respondió (o que lea `ultima_visita_at` con el helper de service role que la batería ya usa para sembrar datos). Que entre antes de la promoción de `aa07e115` o con ella, para que el arreglo llegue a producción con su red. Media jornada.

### F3. La épica de remediación de la auditoría 14 sigue abierta con todas sus hijas terminadas (Backlog, LOW, problema real, heredado en la forma de A14-F3)

FRESCO-1367 está en `Listo`, actualizada por última vez el 2026-12-02, con 0 comentarios, y sus 16 hijas (de FRESCO-1368 a FRESCO-1383) están todas `Finalizada`, la última el 2026-12-15. El §2 de `audit-process.md` exige `Finalizada` antes de la siguiente pasada. FRESCO-1384 (épica de la competencia) también tiene 4 de 4 hijas `Finalizada`; la memoria dice que las ideas del deslizamiento y del contador están aparcadas, pero ninguna hija `Aplazada` lo recoge, así que, vista solo en Jira, la épica parece terminada.

Por qué importa: el §2 es la regla de una épica cada vez, y una épica que no se cierra la vuelve imposible de comprobar. Es la segunda pasada seguida que encuentra esta forma (auditoría 14: FRESCO-244, 469 y 484).

Arreglo: cerrar FRESCO-1367 con un comentario que cite sus 16 hijas, y decidir FRESCO-1384 (cerrarla o añadir las ideas aparcadas como hijas `Aplazada`). Lo duradero es una línea en `jira:closure-evidence` que liste las épicas abiertas cuyas hijas están todas en un estado terminal. Diez minutos más la comprobación.

### F4. No hay fila de caos esta semana, y la medición que prometía la última fila está pendiente (Verificación, LOW, problema real, nuevo)

La última fila fechada de `docs/workflows/chaos-experiments.md` es del 2026-12-02 (W49). Su seguimiento de FRESCO-1373 termina así: «Siguiente medición: en la fila de la pasada ordinaria de auditoría (hacia el 2026-12-23), con la pila recién arrancada: una ejecución en frío y tres en caliente.» Ningún commit ha tocado el archivo desde entonces. El §6 cuenta una fila de la misma semana, y una más antigua es un hallazgo en una pasada ordinaria.

Por qué importa: poco por sí solo. La medición en frío frente a en caliente es lo que decide si el coste de la primera ejecución descrito en FRESCO-1373 es una fuente de inestabilidad.

Arreglo: ejecutar el ejercicio con la pila recién arrancada antes del 2026-12-23 y añadir la fila con una ejecución en frío y tres en caliente. Si el dueño prefiere contar esta pasada como fuera de ciclo, que lo diga en la fila del README y F4 desaparece.

### F5. La mayoría de los defectos visibles de la ventana se tiparon como `Tarea`, así que las comprobaciones de defectos ven una parte (Backlog, LOW, pregunta para el dueño, nuevo)

Detrás de los 24 commits `fix(...)` de la ventana hay 3 tarjetas de tipo `Error` (FRESCO-1391, 1424, 1436) y 21 de tipo `Tarea`. Al menos ocho de estas describen un defecto que ve un usuario: FRESCO-1414 (el campo de adultos acepta 1,5 y guardar no hace nada; lo encontró una sesión de QA de contexto limpio), 1416 (un aviso promete algo falso), 1419 (una foto rota y un nombre cortado), 1420 (zonas táctiles de menos de 44 px), 1426 (contraste del botón del correo 2,65:1), 1387 (push semanales acumulados en un móvil que estuvo sin conexión), 1434 y 1435 (Consum empareja una lata o una conserva con un ingrediente fresco). Sus arreglos están bien documentados y probados; el hueco es el tipo.

`definition-of-done.md:101-111` convierte en `Error` los hallazgos de caos que ve un usuario; ninguna regla escrita convierte en `Tarea` los defectos encontrados antes del uso público. `jira:closure-evidence` comprueba la causa raíz y los enlaces solo en `Error`, y la fila de captura de la definición de hecho (`definition-of-done.md:36`) se aplica a defectos. Así que los recuentos de defectos, la cobertura de causa raíz y la regla de la captura cubren 3 de 11.

Pregunta para el dueño: ¿es deliberado usar `Tarea` para estos? Si lo es, una frase en la definición de hecho cierra este hallazgo. Si no, retipar los ocho (la API de movimiento masivo de Jira es el camino que funciona, según la nota de memoria) y añadir el tipo al paso de triaje.

### F6. Un defecto de pantalla se cerró sin la captura que pide su fila de la definición de hecho (Backlog, LOW, problema real, heredado en parte de A14-F5)

FRESCO-1424 (`Error`, `error_type` visual, severidad mayor, causa raíz `code_error`) pasó a `Finalizada` el 2026-12-15 con 0 adjuntos. Su campo de evidencia nombra «Captura mn-mobile-snackbar-orig-position.png», pero no hay nada adjunto. `definition-of-done.md:36`, refinada por FRESCO-1372 después de A14-F5, pide la captura en la tarjeta para un defecto de pantalla. `jira:closure-evidence` no mira los adjuntos.

Arreglo: adjuntar la captura, o la del estado corregido con el comentario que permite la definición de hecho. Añadir a `jira:closure-evidence` una comprobación de adjuntos para `error_type = visual`, en el mismo cambio que la línea de épicas abiertas de F3. Lo duradero es la comprobación: A14-F5 se arregló a mano y volvió en dos semanas.

### F7. La decisión de enviar los correos de aviso con la cuenta de Gmail vive en la épica, no en el ADR que gobierna el SMTP de Gmail (Fundamentos, INFO, nuevo)

ADR-0021 («Keep the Gmail-SMTP email OTP for progressive signup through the early cohort») no ha cambiado desde el 2026-10-19, y sus disparadores de revisión (`:109-111`) cuentan altas, no volumen de avisos. La descripción de la épica FRESCO-1389 anota la ampliación: «Remitente: la cuenta Gmail de Fresco (unos 500 envíos al día, según Google) hasta que se compre el dominio (FRESCO-886)». `lib/email/gmail-smtp.ts` confirma que los códigos de Auth, las confirmaciones de suscripción y los tres correos de aviso comparten la cuenta. `lib/email/notice-email-pass.ts` limita cada destinatario por semana (`claim_notice_email`) y se detiene cuando Gmail lo rechaza todo, pero no tiene un techo diario que reserve una parte para Auth.

Por qué es INFO: hay una sola cuenta dada de alta, así que el límite compartido queda lejos, y la decisión está escrita. Pasa a LOW cuando las altas se acerquen al punto en que una pasada semanal pueda desplazar los códigos de registro.

Arreglo: una actualización fechada en ADR-0021 que nombre los correos de aviso y añada un disparador de revisión por su volumen, o un techo diario en la pasada.

### F8. La mediana del presupuesto de LCP esconde la primera visita (Verificación, INFO, nuevo)

Ejecución 50088354381 de `lcp-budget.yml` (esta pasada, `fresco-pre`): mediana de 760 ms frente a un presupuesto de 2500 ms, con ejecuciones de 2076, 832, 652, 760 y 688 ms. La del 2026-12-02: 2448, 768, 720, 744, 776. La del 2026-10-01: 1992, 764, 1080, 712, 816. La primera ejecución está siempre entre 2,0 y 2,45 s, entre el 80 y el 98 % del presupuesto, y `curl` mostró la misma forma en el HTML (TTFB de 1,90 s en frío, luego 0,35 y 0,33 s).

Por qué es INFO: el arranque en frío de un despliegue de vista previa no es el de producción, y el presupuesto se cumple. Pero es la cifra que paga quien entra por primera vez, y una mediana está hecha para ignorarla.

Arreglo: mostrar la primera ejecución junto a la mediana en el resumen del workflow. Decidir un presupuesto en frío aparte solo si producción muestra la misma forma.

### F9. Higiene (INFO)

- `bun run context:stale`: 4 avisos. El mapa de funcionalidades va por detrás de 4 commits de `app/` y 1 Edge Function desde el 2026-12-14; el mapa de API, de 1 ruta de API y 1 Edge Function.
- `AGENTS.md` ocupa 17929 bytes en el repositorio, frente al objetivo de 16384 de `instructions:check`. El dueño cerró FRESCO-1376 con ese tamaño y «revisar el objetivo», y el objetivo no se ha revisado, así que la comprobación avisa en cada ejecución.
- La copia principal tiene un bloque de 8 líneas sin commitear en `AGENTS.md` que escribió `next dev` (el recordatorio `nextjs-agent-upgrade`). No lo escribió esta pasada; la nota de memoria dice que se restaure al parar el servidor de desarrollo.
- `domain-glossary.md:33` y `:122` siguen citando como fuente los mapas markdown sustituidos; el resto de A14-F4 está corregido.
- Valores arbitrarios de Tailwind en TSX de app y componentes: 114 en `9cea0e6a`, 131 ahora (+17, con 15 archivos más). Los nuevos son listas de propiedades de transición, bordes de 1,5 px, rejillas pequeñas del calendario y anchos en `ch`. Una nota de patrón, no un defecto.
- `git_strategy.meta.policy_verified` sigue diciendo 2026-11-23. `git:policy verify` da 0 deriva hoy, así que `--stamp` lo dejaría anotado.

## 3. Hallazgos de la auditoría 14, revisados

| A14 | Severidad entonces | Ahora | Evidencia |
|---|---|---|---|
| F1 revisión de contexto limpio sin comprobación | MEDIUM | Cerrado | FRESCO-1368: `CLEAN_CONTEXT_PATHS` en `scripts/check-pr-spec-compliance.ts`, 24 pruebas. La comprobación `spec-compliance` falló 4 de 131 ejecuciones en la ventana, entre ellas la sonda de FRESCO-1368. 13 de 13 PR que tocaron esas rutas llevan `Review: clean-context (<revisor independiente>)` con los hallazgos resueltos y los commits de arreglo nombrados. |
| F2 la exclusión de `inbucket` no hacía nada | LOW | Cerrado | `pr-check.yml:189` y `:437` excluyen `mailpit`; `SUPABASE_CLI_VERSION: '2.119.0'`; los últimos registros de db-integration y e2e tienen 0 líneas «not valid to exclude». |
| F3 épicas terminadas abiertas, tarjeta lista en una épica aparcada | LOW | Cerrado; la forma volvió | FRESCO-244, 469 y 484 `Finalizada`; FRESCO-911 `Aplazada`. FRESCO-1367 muestra ahora la misma forma (F3). |
| F4 mapas sustituidos nombrados como vigentes | LOW | Cerrado en parte | `agent-project.md` nombra los mapas HTML; el recuento de filas del glosario está corregido. `domain-glossary.md:33` y `:122` siguen citando los mapas markdown (F9). |
| F5 defectos de pantalla cerrados sin captura | LOW | Cerrado; volvió una vez | Se refinó la fila de la definición de hecho (FRESCO-1372) y se adjuntaron las capturas. FRESCO-1424 se cerró sin ella (F6). |
| F6 la nota de caos no explica `generar-menu` | INFO | Cerrado | Seguimiento de FRESCO-1373, `chaos-experiments.md:148-165`. |
| F7 presupuesto de LCP parado desde el 2026-10-01 | INFO | Cerrado | Se ejecutó el 2026-12-02 y en esta pasada (ejecución 50088354381). |
| F8 inicio de la ventana de FRESCO-1219 | INFO | Cerrado | FRESCO-1219 `Finalizada` el 2026-12-15, cerrada por tasa; FRESCO-1366 cerrada el 2026-12-16 tras 14 días sin repetirse. |
| F9 higiene | INFO | Cerrado en parte | Avisos de lint de 4 a 0; el aviso de `INSTALLER.md:270` ya no sale en `docs:check`; la incidencia #1135 se cerró el 2026-12-14; máximo de e2e 6m33s. `AGENTS.md` ocupa 17929 bytes y el objetivo sigue sin revisar (F9). |

### Comprobaciones fijas de `audit-process.md`

| § | Comprobación | Resultado |
|---|---|---|
| §1 | Cadencia mensual | 15 días después de la auditoría 14; la pasada ordinaria adelantada seis días. |
| §2 | Una épica de remediación, `Finalizada` antes de la siguiente pasada | FRESCO-1367 en `Listo` con 16 de 16 hijas `Finalizada` (F3). Tarjetas abiertas sin épica: 0. |
| §3 | Definición de hecho, `bun run jira:closure-evidence` | 43 tarjetas cerradas en 7 días: 0 sin comentario, 0 defectos sin épica o enlace, 0 sin causa raíz, 0 sin «Criterio de cierre». Fuera de su alcance: F5, F6. |
| §4 | Congelación de CI, `bun run ci:e2e-wallclock` | Últimas 12 ejecuciones verdes de staging: media de 5m37s, máximo de 6m33s, nunca dos seguidas por encima de 6m30s (ADR-0018). Auditoría 14: 5m45s y 6m39s. |
| §5 | Consulta del criterio de cierre | 0. |
| §6 | Fila de caos de la misma semana | Última fila del 2026-12-02 (F4). |
| §7 | `bun run context:stale` | 4 avisos (F9). |
| §8 | `bun run qa:manual-stale`, `bun run qa:stripe-portal` | 65 escenarios manuales: 61 cubiertos por una prueba, 4 verificados en los últimos 42 días, 0 caducados, sin fecha o rotos. Portal: 3 de 3 comprobaciones bien, solo en modo de prueba. |
| §9 | `lcp-budget.yml` en `staging` | Ejecución 50088354381: mediana de 760 ms (F8). |

### Otras comprobaciones de esta pasada

| Comprobación | Resultado |
|---|---|
| `bun run test` | 8818 pruebas en 658 archivos: 7873 pasan, 945 se saltan, 0 fallan (67,6 s). Auditoría 14: 8058 pruebas, 7288 pasan. |
| `types:check`, `lint:check`, `format:check` | Limpios; lint con 0 errores y 0 avisos (auditoría 14: 4 avisos). |
| `adr:check`, `cycles:check`, `knip:check`, `docs:check` | 72 ADR, índice completo, ningún Proposed caducado; 541 archivos, sin ciclos; limpio; 612 archivos, ningún hallazgo bloqueante. |
| `instructions:check` | Pasa; evaluación del router con recall del 100 %, binding del 100 % y precisión del 93,3 % sobre 60 prompts. |
| `git:checks verify`, `git:policy verify` | Seis comprobaciones obligatorias en `main`, `staging` y `dev`; 0 deriva. |
| Cobertura (CI sobre `aa07e115`) | Funciones 94,15 % (mínimo 93,00), líneas 96,65 % (96,00), líneas honestas 94,39 % (92,50). Auditoría 14: 94,12 en honestas, 96,53 en líneas, 93,83 en funciones. |
| Ejecuciones de PR Check desde el 2026-12-03 | 199: 188 correctas, 11 fallidas, 2 relanzadas (1 de cada 100 aproximadamente; límite, 1 de cada 50). Cada id de ejecución fallida está citado en FRESCO-1219, FRESCO-1417 o FRESCO-1433. |
| Promoción y despliegues | 20 de 20 pushes a `main` pasaron `main-push-staging-gate`; 12 de 12 despliegues de producción en `success`, con `post-deploy-smoke` en verde en todos. |
| Workflows automáticos desde el 2026-12-09 | Todos en verde salvo una ejecución cancelada y dos rechazos correctos: `edge-functions-drift` no desplegó sobre un PR Check en rojo (ejecución 50020645767), y `refresh-consum-catalog` se detuvo mientras había un PR de refresco abierto (incidencia #1238, cerrada el 2026-12-17). |
| Advisor alojado (solo lectura) | WARN 28, INFO 19 (auditoría 14: 17 INFO), todos dentro de las cuatro familias aceptadas de `supabase-advisor-accepted.md`; las cuatro consultas invariantes no devuelven filas. |
| Migraciones | 202 en el repositorio y 202 en el registro alojado, con la misma última versión `20261208190000`; 11 añadidas en la ventana, ninguna modificada. |
| Commits de la ventana | 109 convencionales; 99 con clave (los 10 sin ella: 3 de Dependabot, 6 entradas de bitácora, 1 enlace del README); 104 con `Worktree:` y `Session:` (los 5 sin ellos son commits de bots); 0 atribuciones. 67 de 74 ramas de PR siguen `{prefix}/FRESCO-N-slug`; las otras 7 son ramas de bots. |
| Incidencias de GitHub | 0 abiertas; #1238, #1190 y #1135 cerradas en la ventana. |

## 4. Asuntos conocidos, juzgados por cómo se siguen

- **FRESCO-1393, 1394 y 1397** están en `Merged` desde el 2026-12-06 y el 2026-12-08, abiertas hasta ver un correo real, con el motivo en cada tarjeta. Esa espera es la que encontró FRESCO-1436.
- **FRESCO-1436** está en `Merged`: el arreglo está en `staging`, y producción sigue con el registro solo desde el proxy (F2). La promoción está pendiente según la política de lotes.
- **FRESCO-1417** está en `Listo` y se cierra tras 14 días sin `Bus error`; la bitácora fija el nuevo barrido para el 2026-12-29.
- **FRESCO-1396**: el correo de Stripe de tarjeta a punto de caducar está activo solo en modo de prueba, por decisión del dueño, y espera el correo real.
- **FRESCO-1425** está cerrada y **FRESCO-1432** guarda la próxima revisión de Consum (2027-03-16). El dictamen del abogado sigue pendiente y es obligatorio antes de un lanzamiento público (bitácora, 2026-12-17).
- **FRESCO-1376 y FRESCO-1381** se cerraron con decisiones escritas del dueño: `AGENTS.md` se queda en 17929 bytes y el recall del router se acepta en el 88,7 %.
- **`staging` tres commits por delante de `main`**: es la política de promoción por lotes, no deriva.
- **`db-restore-drill`**: trimestral; último éxito el 2026-10-08, próxima ejecución el 2027-01-01.
- **Dominio sin comprar** (FRESCO-886, `Aplazada`): el motivo de que el remitente sea Gmail (F7).

## 5. Lo que sostiene la evidencia

Se listan porque estos hechos sostienen las notas, no como elogio.

- **La regla de contexto limpio es ya una puerta que muerde.** Los 13 PR de rutas de riesgo tuvieron revisión independiente, y esas revisiones encontraron problemas reales. En el PR #1187 el revisor encontró un BLOCKER: cualquier petición con la cookie de sesión contaba como visita, incluido el icono de la notificación que el service worker pide con credenciales, así que todo el que recibiera el push del domingo parecería haber vuelto y nadie recibiría el correo; arreglado en `9f5ab23a`. En el PR #1244 el revisor encontró un MAJOR: la baliza solo informaba al montarse y en `visibilitychange`; arreglado en `2c6c89c5`. De los 50 PR `feat` y `fix`, 22 tuvieron revisor independiente (auditoría 14: 0 de 12); los otros 28 usaron la pasada con ojos frescos del autor, que la regla permite fuera de las rutas de riesgo.
- **El cierre en destino funciona como se diseñó.** FRESCO-1436 existe porque el dueño se negó a cerrar las historias de correo con un `200` de la ruta del cron: «Los correos de 1394 y 1397 se cierran con un envío real, no con un `200` de la ruta» (bitácora, 2026-12-08).
- **Cada fallo de CI de la ventana está en una tarjeta**, y la tasa de relanzamientos (2 de 199) es la mitad del límite.
- **La cadena de promoción aguantó**: 20 de 20 pushes a `main` por la puerta, 12 de 12 despliegues de producción con el smoke en verde.
- **Las decisiones están escritas donde se van a leer**: FRESCO-1411 rechazada; 1412, 1413 y 1416 mantenidas con los avisos reescritos; 1422 decidida (opción a); 1425 mantenida con una actualización de ADR-0037 y una tarjeta de revisión nueva.
- **La bitácora es honesta.** 26 entradas en la ventana. Recogen «Desviaciones» (trabajo en línea sin subagentes, Engram no disponible, un `pkill` de más que pudo afectar a otro `next-server`) y listas de lo que no se verificó.
- **Las pruebas siguen al producto**: 7873 en verde (+585 desde la auditoría 14), 676 archivos de pruebas unitarias (+47), 107 pruebas de base de datos (+8), 182 etiquetas `@automatizado` (+18). 48 de 50 PR `feat` y `fix` cambian una prueba; los dos que no son una subida de dependencias y una de versión en CI.
- **El canal de correo nuevo cuida bien la privacidad.** La página de baja nunca actúa con un GET («a mail scanner that fetches the link unsubscribes nobody», `app/baja-avisos/page.tsx:15`), el token se limpia de la analítica y de los errores (`lib/observability/scrub-url-token.ts`), la página es `noindex`, y desactivar los avisos nunca tiene límite (RGPD art. 7.3, `supabase/migrations/20261206140000_notice_emails_consent.sql:48`).

## 6. Superficie en vivo

Anónima, en `fresco-pre`, que sirve `aa07e115` (despliegue de GitHub 8632325959, Preview, `success` a las 12:47Z). Lecturas únicas desde una sola red; nada de esto es un hallazgo.

- `curl /`: 200. TTFB de 1,90 s en frío, luego 0,35 s y 0,33 s. Cabeceras: CSP (`default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; …`, con un endpoint de informes de Sentry), HSTS de dos años con `preload`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` con cámara, micrófono y geolocalización desactivados, `Cache-Control: private, no-store`. Producción devuelve las mismas cabeceras de HSTS, marcos y sniffing.
- `/` a 390 × 844: `lang="es"`, un solo `h1`, orden de encabezados sin saltos, 20 imágenes y 0 sin `alt`, 34 objetivos visibles. Dos miden menos de 44 px: el enlace de salto (1 × 1 hasta recibir el foco, por diseño) y un enlace de texto «Política de privacidad» (124 × 15). Sin desbordamiento horizontal. Consola: 0 errores, 0 avisos.
- `/` a 1440 × 1000, recarga en caliente: TTFB de 28 ms, DOMContentLoaded en 391 ms, load en 798 ms, LCP de 512 ms, CLS 0, unos 52 KB transferidos.
- `/login` a 390: `h1` «Inicia sesión»; los campos de correo y contraseña tienen etiqueta, `autocomplete` `email` y `current-password`, y 44 px de alto; el botón de mostrar la contraseña mide 44 × 44 con `aria-label` «Mostrar contraseña» y `aria-pressed`. Consola: 0 errores y 1 aviso, del iframe de Turnstile.
- `/baja-avisos` sin token: `h1` «Avisos por correo», el mensaje «Este enlace no es válido. Puedes desactivar los avisos desde tu perfil.», `noindex, nofollow`.
- `/recipes`, `/notifications` y `/resumen` responden 307 a `/login?next=…`; `/menu` responde 307 a `/login`; `/api/health` responde 200.
- La indexación sigue al entorno: `fresco-pre` sirve `Disallow: /` y un sitemap vacío; producción permite `/`, prohíbe `/api` y lista 6 URL.

## 7. Puntos ciegos

- La app con sesión iniciada no se probó en ningún entorno desplegado: allí Turnstile bloquea el inicio de sesión sin cabeza, y el auditor no inicia sesión. Las pantallas se juzgan por el código, las pruebas, el plan de diseño y la evidencia de las tarjetas.
- No se ejecutó el ejercicio de caos (F4); la resiliencia se juzga por la fila del 2026-12-02.
- Producción no se midió en navegador; solo sus cabeceras y su indexación.
- El panel del monitor externo de disponibilidad no estaba accesible; las 17 ejecuciones en verde de `uptime-monitor.yml` desde el 2026-12-09 lo sustituyen.
- No se abrieron las transcripciones de otras sesiones; la bitácora y las tarjetas son el registro.
- No se leyó el repositorio `fresco-qa`, donde vive la sesión de QA de contexto limpio que encontró FRESCO-1414.
- No se leyeron el advisor de rendimiento alojado, los ajustes de Auth ni los ajustes del proyecto en Vercel.
- El volumen de envíos y los rechazos de Gmail no se pueden observar desde aquí.

## 8. Conciliación con la auditoría 14

| Eje | Auditoría 15 (a ciegas) | Auditoría 14 | Δ | Qué explica la diferencia |
|---|---|---|---|---|
| Fundamentos | 4.4 | 4.5 | -0.1 | A14-F4 está casi cerrado, y los mapas, el plan de diseño, `DESIGN.md` y los ADR siguieron el ritmo de una épica grande. La contradicción del glosario (F1) es un hueco mayor que el recuento de filas caducado al que sustituye. |
| Backlog | 4.2 | 4.3 | -0.1 | Las consultas están a 0 y la comprobación de cierre sale limpia, pero quedan tres huecos pequeños donde las comprobaciones no ven (F3, F5, F6), y dos son reincidencias. |
| Trazabilidad | 4.8 | 4.8 | 0 | Sin cambios y limpia; nada que restar. |
| Arquitectura | 4.7 | 4.6 | +0.1 | Avisos de lint a 0, comprobaciones estructurales limpias y revisiones de rutas de riesgo que cazan bloqueantes antes de fusionar. |
| Verificación | 4.5 | 4.7 | -0.2 | La batería creció y sigue en verde, pero un contrato ya publicado escapó a todas las comprobaciones automáticas (F2), y la fila de caos está caducada (F4). |
| Disciplina del agente | 4.7 | 4.3 | +0.4 | A14-F1 era el único hueco con nombre del eje, y se cerró con una puerta que hace fallar PR y revisiones que encontraron problemas reales. |
| **Global** | **4.55** | **4.53** | **+0.02** | |

Las notas a ciegas no se cambiaron al volver a abrir la tabla de la auditoría 14. La nota global se movió poco porque lo ganado (un hueco de cumplimiento cerrado para siempre) y lo perdido (un hueco de realismo en las pruebas y dos reincidencias de documentación e higiene) pesan parecido.

## 9. Orden de trabajo sugerido (no es un plan; no se crearon tarjetas)

1. **F2:** un escenario e2e para la visita diaria, antes de la promoción de `aa07e115` o con ella, para que el arreglo llegue a producción con su red.
2. **F1:** las dos entradas del glosario y los tres términos nuevos, en la misma sentada que los punteros a los mapas de F9 (`:33`, `:122`).
3. **F3 y F6:** cerrar FRESCO-1367 y decidir FRESCO-1384, adjuntar la captura de FRESCO-1424; después, un solo cambio en `jira:closure-evidence` con las dos comprobaciones (épicas abiertas con todas las hijas terminadas, defectos visuales sin adjunto).
4. **F5:** la respuesta del dueño sobre el tipado de defectos, y después una frase en la definición de hecho o un retipado.
5. **F4:** el ejercicio de caos antes del 2026-12-23, con la medición en frío y en caliente.
6. **F7 y F8:** cuando convenga; F7 solo importa si crecen las altas.
7. **F9:** `git:policy verify --stamp`, una decisión sobre el objetivo de `AGENTS.md` y el bloque sin commitear de la copia principal.

Esta pasada no editó `.context/audits/README.md`; añadir la fila de la auditoría 15 le corresponde al dueño.
