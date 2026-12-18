# Experimentos de caos

> **Idioma:** Español
> Cómo provocar un fallo controlado en la pila local, qué esperábamos que pasara y qué pasó de verdad (FRESCO-1248).

---

## La regla que no se negocia

**Los experimentos se hacen solo en la pila local de Supabase (Docker), nunca contra producción ni contra el proyecto alojado.** Local, staging y producción comparten un único proyecto Supabase (ADR-0020), así que un fallo provocado ahí sería un incidente real. El script `scripts/chaos/local.sh` se niega a funcionar si la URL de la API no es `127.0.0.1`.

Solo herramientas gratuitas: `docker pause`, `docker stop`, `docker restart` y `curl`.

---

## Cómo ejecutar uno

1. Arranca Docker y la pila como lo hace el CI: `supabase start -x realtime,storage-api,imgproxy,studio,mailpit,logflare,vector`.
2. Ejecuta el escenario: `scripts/chaos/local.sh <baseline|rest-pause|db-restart|edge-stop>`.
3. Lee la tabla que imprime: una fila por segundo con `<código HTTP>/<segundos>` de tres sondas. `000` es "no hubo respuesta antes del límite de la sonda".
4. Para la pila (`supabase stop`) cuando termines.

El script crea un usuario desechable, lo borra al salir y deshace el fallo al salir aunque se interrumpa. No hace `db reset`: los contenedores se paran y se reinician, los datos del volumen se conservan.

---

## Estado estable

Antes de romper nada, `baseline` mide lo que significa "todo va bien". El criterio de cada sonda:

| Sonda      | Qué hace                                                          | Estado estable                                                                                       |
| ---------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `rest`     | Lee una fila de `recipes` por PostgREST                           | 200, en milisegundos                                                                                 |
| `auth`     | Inicia sesión con correo y contraseña en GoTrue                   | 200, en décimas de segundo                                                                           |
| `function` | Llama a `get-shopping-list-suggestions` con una lista inexistente | 404 (la función llega a la base de datos y no encuentra la lista); cualquier otro código es el fallo |

---

## Estado estable de los flujos completos (FRESCO-1251, fase 2)

Las tres sondas de arriba miden la infraestructura. Un usuario no usa sondas: usa **flujos**. El escenario `flows` ejecuta de verdad los cuatro que importan, con una cuenta desechable, y comprueba el resultado **leyéndolo del destino**, no por el código de respuesta: un `200` dice que la petición estaba bien formada, no que ocurriera lo que se esperaba.

Son flujos **a nivel de API** contra la pila local. El tiempo que tarda la interfaz en pintar no entra, y la pantalla de acceso solo entra por su parte de servidor (la concesión por contraseña).

### Expectativa (escrita antes de medir, 2026-11-24)

| Flujo             | Qué hace                                                                                        | Qué espero que sea "todo va bien"                                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `login`           | Concesión por contraseña de Auth, lo que hace el formulario de acceso                           | `200` con un token de acceso, en menos de 1 s                                                                                              |
| `generar-menu`    | Llama a `generate-meal-plan` (el perfil se guarda antes, como hace el onboarding, y no se mide) | `200` con un `meal_plan_id` y 21 franjas en la base de datos, en menos de 5 s (ADR-0005: la selección es determinista y se observó ~2-3 s) |
| `abrir-lista`     | `generate-shopping-list` y la lectura que hace la página                                        | `200` y una lista con al menos un producto leída de la base de datos, en menos de 3 s                                                      |
| `marcar-producto` | `jsonb_set_comprado` sobre el primer producto                                                   | `204` y, al leerlo de vuelta, `comprado = true`, en menos de 1 s                                                                           |

### Criterio medible y medición (2026-11-24)

`scripts/chaos/local.sh flows`: una cuenta desechable, los cuatro flujos en orden y una línea por flujo con `OK`, `SLOW` (resultado correcto pero fuera de tiempo) o `FAIL` (resultado incorrecto). Sale con `0` si todo va bien y con `1` si algún flujo no. Medido tres veces seguidas en la pila local, en caliente:

| Flujo             | Criterio de "todo va bien"                                                                                            | Medido                                           |
| ----------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `login`           | `200` con un token de acceso, en 1 s o menos                                                                          | 0,118 a 0,124 s                                  |
| `generar-menu`    | `200`, un `meal_plan_id` y 21 franjas en la base de datos, en 3 s o menos                                             | 0,064 a 0,072 s (0,25 s la primera vez, en frío) |
| `abrir-lista`     | `generate-shopping-list` `200` y la lectura de la página `200` con al menos un producto, en 2 s o menos entre las dos | 0,044 a 0,050 s, con 39 a 43 productos           |
| `marcar-producto` | `204` y, al leerlo de vuelta, `comprado = true`, en 1 s o menos                                                       | 0,004 a 0,005 s                                  |

**Mi expectativa estaba equivocada por un orden de magnitud.** Esperaba 5 s para generar el menú y salen unos 0,07 s: los 2-3 s que cita la ADR-0005 eran el recorrido completo en el navegador, no la función.

**Los límites son holgados a propósito.** Entre 8 y 200 veces lo medido. Sirven para separar "todo va bien" de "algo falla", no son un presupuesto de rendimiento: un fallo de verdad, como un servidor que no contesta, aparece como `FAIL` con código `000` a los 15 s, que es el tiempo máximo de cada llamada del script. Si se quisiera vigilar la velocidad, habría que medir mucho más (en el CI, con máquinas más lentas y ruidosas) antes de apretarlos.

**Control negativo.** Con el runtime de Edge Functions congelado (`docker pause`), `login` sigue `OK` y `generar-menu` sale `FAIL` (`http 000`, 0 franjas en la base de datos, 15,0 s), el resto de flujos no se ejecutan y el script sale con `1`. Descongelado, vuelve a salir con `0`. El script borra su usuario al salir en los dos casos.

---

## Escenarios disponibles

| Comando           | Fallo que provoca                                                                | Hipótesis escrita antes de ejecutar                                                                                           |
| ----------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `rest-pause`      | Congela PostgREST ~14 s                                                          | Las lecturas y la función fallan rápido y todo vuelve solo en 2 s o menos                                                     |
| `db-restart`      | Reinicia el contenedor de la base de datos                                       | PostgREST y las funciones se reconectan solas en menos de 15 s                                                                |
| `edge-stop`       | Para el runtime de Edge Functions ~19 s                                          | Las funciones fallan rápido con un 5xx y vuelven en menos de 5 s                                                              |
| `flows`           | Ninguno: mide los cuatro flujos completos                                        | Los cuatro terminan bien y dentro de su criterio (véase arriba)                                                               |
| `edge-pause`      | Congela el runtime de Edge Functions ~18 s (`docker pause`)                      | La sonda de la función no recibe respuesta (`000`) mientras dure el corte, y la primera sonda tras reanudar ya responde `404` |
| `webhook-db-down` | Para la base de datos antes de que llegue el webhook de Stripe                   | `500`, y el reenvío con la base de vuelta concede Pro (véase S2)                                                              |
| `webhook-db-drop` | Para la base de datos mientras se trata el webhook (tarda algo más de 5 minutos) | `500`, `409` durante 5 minutos y después Pro (véase S2)                                                                       |

Los dos escenarios `webhook-*` necesitan además el Stripe falso y la aplicación en marcha (véase "Stripe falso").

---

## Registro de experimentos

Cada fila es una ejecución fechada. Los resultados son de esa fecha y de esa máquina, no una promesa de rendimiento.

### 2026-11-22: primeros tres experimentos

| Escenario    | ¿Se cumplió la hipótesis? | Qué pasó                                                                                                                                                                   |
| ------------ | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rest-pause` | A medias                  | Se recupera sola y de inmediato al reanudar. Pero **no falla rápido**: lectura y función se quedan sin respuesta hasta que el cliente se rinde. El login no se ve afectado |
| `db-restart` | Sí                        | Todo vuelve solo a la primera sonda tras el reinicio. Durante el corte, los códigos engañan: lectura `400`, login `500` y la función `401`                                 |
| `edge-stop`  | A medias                  | Vuelve solo a la primera sonda. Pero **no falla rápido**: la llamada a la función se queda sin respuesta (la pasarela no devuelve un 5xx)                                  |

#### Hallazgos

1. **Las llamadas a Edge Functions del cliente no tienen límite de tiempo.** `callEdgeFunction` en `lib/api/edge-functions.ts` hace `fetch` sin `AbortSignal`, así que con un backend congelado la pantalla queda esperando lo que decida el navegador. Solo la baja de PostHog usa `AbortSignal.timeout`. Card: FRESCO-1249.
2. **Un fallo transitorio de Auth o de la base se convertía en un `401` y el cliente lo trata como sesión caducada.** En `supabase/functions/_shared/auth.ts`, cualquier `error` de `supabase.auth.getUser()` lanzaba `HttpError('No autorizado', 401)`, y `callEdgeFunction` redirige a `/login?session_expired=1` ante un 401, así que un corte de la base de datos de unos segundos podía cerrar la sesión de quien estuviera usando la app. Corregido en FRESCO-1250 (ver la repetición más abajo).

El estado de cada card vive en Jira, no aquí.

### 2026-11-22: `db-restart` repetido tras corregir FRESCO-1250

| Escenario    | ¿Se cumplió la hipótesis? | Qué pasó                                                                                                                                                                                                                                         |
| ------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `db-restart` | Sí                        | Hipótesis: durante el corte la función ya no responde `401` sino `503`, y se recupera igual. Resultado: `503` durante el corte, `404` al volver la base. Lectura `400` y login `500` no cambian: son de PostgREST y GoTrue, no de nuestro código |

El helper es `sessionCheckFailure` en `supabase/functions/_shared/auth.ts`: solo un error de red de Auth o una respuesta 5xx cuenta como transitorio; cualquier otro, y cualquier error ambiguo, sigue siendo `401`. Lo usan `requireAuthenticatedUser`, `reassign-guest-data` y `delete-account`.

### 2026-11-24: la llamada a una función que no responde, tras FRESCO-1249

Las dos primeras filas se ejecutaron a mano en el navegador sobre la pila local: se pulsa "Generar mi menú" con el runtime de Edge Functions averiado y se mide cuánto tarda en salir un mensaje.

| Escenario                  | ¿Se cumplió la hipótesis? | Qué pasó                                                                                                                                                                                                                                                                                                                                                                     |
| -------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docker stop` del runtime  | Matiz sobre el hallazgo 1 | Hipótesis: la llamada se queda colgada. Resultado: la pasarela acaba respondiendo `502 Bad Gateway` a los ~25 s y la pantalla muestra el aviso genérico con la opción de reintentar. El `edge-stop` del script parecía no fallar nunca porque su sonda se rinde a los 8 s                                                                                                    |
| `docker pause` del runtime | Sí                        | Hipótesis: con el límite de FRESCO-1249 la pantalla ya no espera sin fin. Resultado: la pasarela no responde, y a los 30 s sale "Está tardando más de lo normal. Puede que ya se haya generado: recarga la página." con el botón activo. Al `docker unpause` y reintentar, el menú se genera (0 planes antes, 1 después) y la pantalla pasa a `/calendar`                    |
| `edge-pause` (script)      | Sí                        | Hipótesis: la sonda de la función no recibe respuesta mientras dure el corte y la primera tras reanudar ya responde `404`. Resultado: durante el corte las dos sondas de la función dieron `000/8.0` s (sin respuesta antes de su límite), `rest` y `auth` no se enteraron (`200`), y a la primera sonda tras `docker unpause` la función volvió a responder `404` en 0,04 s |

Lo que esta ejecución **no** cubre: el caso en que la generación termina en el servidor después de un corte **por tiempo** y el reintento recibe `409`. Aquí el primer intento, abortado por el cliente, no llegó a generar nada, así que ese camino lo cubren solo las pruebas unitarias de `generate-week-button` y de `use-generate-meal-plan`. Con un error de red sí se ejecutó, en E1 más abajo, y ahí la recuperación no existe (FRESCO-1283).

Para reproducir un servidor que no contesta usa `docker pause`, no `docker stop`: con un contenedor parado la pasarela acaba rindiéndose sola.

### 2026-12-02: el ejercicio antes de la pasada de auditoría (FRESCO-1357)

Ejecutado el 2026-12-02 (semana 2026-W49), justo antes de lanzar la pasada, con la pila local arrancada como en "Cómo ejecutar uno". Las hipótesis son las de las filas anteriores: ninguna cambió.

| Escenario            | ¿Se cumplió la hipótesis?                   | Qué pasó                                                                                                                                                                                |
| -------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `flows`              | Sí                                          | Sale con `0` y los cuatro `OK`, dos veces seguidas: `login` 0,119 s, `generar-menu` 0,23 a 0,25 s con 21 franjas, `abrir-lista` 0,18 s con 36 a 37 productos, `marcar-producto` 0,005 s |
| `rest-pause`         | A medias, igual que el 2026-11-22           | Se recupera sola en la primera sonda tras reanudar. No falla rápido: lectura (`000/5,0` s) y función (`000/8,0` s) esperan hasta que la sonda se rinde. El login no se entera (`200`)   |
| `db-restart`         | Sí, igual que el 2026-11-22                 | Durante el corte, lectura `400`, login `500` y función `503`; a las 11 s vuelve todo (`200`, `200`, `404`) en la primera sonda tras el reinicio                                         |
| `edge-stop`          | A medias, igual que el 2026-11-22           | La función no responde (`000/8,0` s) mientras dura el corte, `rest` y `auth` no se enteran. Al arrancar el runtime, la primera sonda ya responde `404` (0,19 s, en frío)                |
| `edge-pause`         | Sí, igual que el 2026-11-24                 | La función da `000/8,0` s mientras dura el corte, `rest` y `auth` no se enteran, y la primera sonda tras `docker unpause` responde `404` en 0,03 s                                      |
| `chaos:stripe-stall` | Sí, dentro del límite de `stripe-limits.ts` | Con la configuración real (8 s por intento, 1 reintento) se rinde a los 16,5 s con `StripeConnectionError` y 2 conexiones; el 2026-11-27 fueron 16,6 s                                  |

Nuevas debilidades: ninguna, no hay tarjetas. Dos observaciones, que no son hallazgos:

- `abrir-lista` tarda 0,18 s frente a los 0,044 a 0,050 s del 2026-11-24, unas cuatro veces más, y sigue unas diez veces por debajo de su límite de 2 s. No se ha investigado y no se sabe la causa. Desde esa fila cambiaron tres cosas de `generate-shopping-list` o de lo que comparte: FRESCO-1332 (un niño cuenta 0,7 de adulto), FRESCO-1334 (todo ingrediente del catálogo tiene pasillo) y FRESCO-1358 (cuándo se limpia la marca de lista desactualizada). Que la lista tuviera menos productos (36 a 37 frente a 39 a 43) iría en sentido contrario. Para separarlas habría que medir `flows` en el commit anterior a cada cambio. No es `SLOW`; si la próxima fila sigue en 0,18 s, se mira.
- Arranque: el primer `supabase start`, con `inbucket` en `-x`, avisó de que ese nombre no es válido para excluir (con el CLI 2.109.1 es `mailpit`), dijo `supabase start is already running` y `supabase_db_fresco container is not ready: starting`, y salió con 1. La pila quedó a medias, con el runtime de Edge Functions parado (su contenedor había salido con 137 hacía 23 horas). Un segundo `supabase start`, ya con `mailpit`, devolvió el estado sin arrancarlo, y hizo falta `supabase stop` y volver a arrancar. No se probó por separado si el fallo vino de `inbucket` o de la base de datos todavía no lista.

#### 2026-12-02, por la noche: seguimiento de la lentitud de los flujos (FRESCO-1373)

La fila anterior solo señalaba `abrir-lista`. Mirando los números, `generar-menu` también pasó de 0,064 a 0,072 s a 0,23 a 0,25 s (unas 3,5 veces, en las dos ejecuciones, así que no era un arranque en frío de esa sola llamada), y `generate-meal-plan` no tiene ningún commit desde el 2026-11-24 ni cambió ninguno de sus imports de `_shared`. Los dos flujos que pasan por el runtime de Edge Functions se frenaron en proporción parecida y los dos que no pasan (`login`, `marcar-producto`) se quedaron igual, así que la pista más sólida no era ningún commit de `generate-shopping-list` sino el propio runtime, que esa mañana había salido con 137 y se había reiniciado.

Para comprobarlo se paró la pila y se arrancó de cero (`supabase start -x realtime,storage-api,imgproxy,studio,mailpit,logflare,vector`, 24 s, sin avisos), y se ejecutó `scripts/chaos/local.sh flows` cuatro veces seguidas, la primera justo después del arranque:

| Flujo             | 1.ª, justo tras el arranque | 2.ª a 4.ª, con el runtime caliente  | 2026-11-24      | 2026-12-02 (fila anterior) |
| ----------------- | --------------------------- | ----------------------------------- | --------------- | -------------------------- |
| `login`           | 0,116 s                     | 0,119 a 0,121 s                     | 0,118 a 0,124 s | 0,119 s                    |
| `generar-menu`    | **0,448 s**                 | 0,062 a 0,066 s                     | 0,064 a 0,072 s | 0,23 a 0,25 s              |
| `abrir-lista`     | **0,204 s**                 | 0,042 a 0,053 s (36 a 37 productos) | 0,044 a 0,050 s | 0,18 s                     |
| `marcar-producto` | 0,005 s                     | 0,005 s                             | 0,004 a 0,005 s | 0,005 s                    |

Con el mismo código que el 2026-12-02, el runtime caliente vuelve a los números del 2026-11-24, y lo lento es la primera ejecución tras un arranque limpio. Eso apunta al estado del runtime y no a FRESCO-1332, 1334 ni 1358 (la lista de ahora trae 36 a 37 productos y tarda lo mismo que antes con 39 a 43). Es una conclusión por una medición, en una máquina, sin repetir el reinicio con el código anterior: no está probada con un cambio de código en un sentido ni en otro. No hace falta tarjeta.

**Cómo leer desde ahora el estado estable de `flows`:** la primera ejecución después de arrancar la pila es una medida en frío (unas 7 veces más lenta en `generar-menu` y unas 4 en `abrir-lista`) y no se compara con el estado estable; se compara la segunda en adelante. Los dos números se anotan.

**Siguiente medición:** en la fila de la pasada ordinaria de auditoría (hacia el 2026-12-23), con la pila recién arrancada: una ejecución en frío y tres en caliente. Si en caliente `generar-menu` o `abrir-lista` siguen por encima de unas 3 veces el estado estable del 2026-11-24, entonces sí se busca un commit; hasta entonces no.

### 2026-12-18: la medición en frío y en caliente que prometió FRESCO-1373 (FRESCO-1441)

Ejecutado el 2026-12-18 (semana 2026-W51), en la semana de la pasada de auditoría 15, que es la ordinaria adelantada seis días y no una fuera de ciclo (`.context/audits/README.md`). Pila parada y arrancada de cero con `supabase start -x realtime,storage-api,imgproxy,studio,mailpit,logflare,vector` (CLI 2.109.1, 25 s, solo el aviso de versiones de servicio distintas al proyecto enlazado, sin el fallo de arranque del 2026-12-02). Después, `scripts/chaos/local.sh flows` cuatro veces seguidas, la primera justo tras el arranque, y una quinta para leer el código de salida, que fue `0`. Las cuatro salieron con los cuatro flujos en `OK`.

| Flujo             | 1.ª, en frío        | 2.ª a 4.ª, en caliente              | Caliente del 2026-12-02 (noche) | 2026-11-24      |
| ----------------- | ------------------- | ----------------------------------- | ------------------------------- | --------------- |
| `login`           | 0,067 s             | 0,064 a 0,065 s                     | 0,119 a 0,121 s                 | 0,118 a 0,124 s |
| `generar-menu`    | **0,642 s**         | 0,037 a 0,041 s (21 franjas)        | 0,062 a 0,066 s                 | 0,064 a 0,072 s |
| `abrir-lista`     | **0,117 s**         | 0,028 a 0,030 s (26 a 31 productos) | 0,042 a 0,053 s                 | 0,044 a 0,050 s |
| `marcar-producto` | 0,007 s             | 0,003 a 0,004 s                     | 0,005 s                         | 0,004 a 0,005 s |

Qué dice:

- **La hipótesis de FRESCO-1373 se mantiene.** La primera ejecución tras un arranque limpio es la lenta (`generar-menu` unas 16 veces su caliente, `abrir-lista` unas 4) y en caliente vuelve a su sitio, esta vez por debajo del estado estable del 2026-11-24. El umbral que dejó escrito la fila anterior (3 veces ese estado estable, unos 0,2 s en `generar-menu` y unos 0,14 s en `abrir-lista`) no se supera en caliente en ningún flujo, así que no se busca ningún commit y no hay tarjeta. El frío de `generar-menu` es el más alto de las dos mediciones en frío (0,448 s el 2026-12-02) y sigue unas 4,7 veces por debajo de su límite de 3 s.
- **Todo es más rápido que el 2026-12-02, también `login` y `marcar-producto`**, que no pasan por lo que cambió entonces. Lo más probable es la máquina (carga, térmica, qué más estaba abierto) y no el código; no se midió. Es una razón más para comparar siempre contra la misma sesión y no contra un número de otro día.
- **El número de productos de `abrir-lista` baja en cada ejecución** (33, 31, 29, 26), con una cuenta desechable nueva cada vez. No se sabe por qué: puede ser la generación del menú, que no es determinista, o un efecto del volumen. No toca ningún límite ni pone nada en `FAIL`, y no se ha investigado. Si la próxima fila repite una bajada así de ordenada, se mira.

Escenarios no ejecutados: `rest-pause`, `db-restart`, `edge-stop`, `edge-pause` y `chaos:stripe-stall`. La tarjeta pedía solo la medición de `flows`, y su última fila (2026-12-02) los repitió sin cambios.

Nuevas debilidades: ninguna, no hay tarjetas de tipo `Error`.

**Siguiente medición:** en la fila de la próxima pasada ordinaria de auditoría (hacia el 2027-01-17), con la pila recién arrancada: una ejecución en frío y tres en caliente, y se anota el recuento de productos de `abrir-lista` de cada una.

---

## Escrituras con la red cortada (FRESCO-1251, fase 1)

Hasta aquí los experimentos rompían el servidor. Estos rompen el camino entre el navegador y el servidor **a mitad de una escritura**, que es lo que pasa en una tienda sin cobertura o en un túnel. Se ejecutan a mano en el navegador, sobre la pila local y con una cuenta de prueba sembrada, con Playwright.

Hay dos formas de corte y no son lo mismo:

- **Sin conexión antes de enviar** (`context.setOffline(true)`): la petición no sale. El servidor no se entera.
- **Respuesta perdida**: la petición **llega y se ejecuta**, y la respuesta no vuelve (`route.fetch()` y después `route.abort('connectionreset')`). El navegador ve un error de red, igual que en el caso anterior, pero el servidor ya cambió. Es la clásica, y la que puede dejar la pantalla y la base de datos en estados distintos.

### Hipótesis (escritas antes de ejecutar, 2026-11-24)

Leídas del código, no medidas:

| #   | Escritura                                                | Corte                        | Hipótesis                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --- | -------------------------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | Generar un menú (`GenerateWeekButton`)                   | Respuesta perdida            | La pantalla dice "No pudimos generar tu menú. Intenta de nuevo." aunque el menú ya existe en la base de datos. Al reintentar, el servidor responde `409` y la pantalla dice "Ya existe un menú para esta semana. Elimínalo antes de generar uno nuevo.", en vez de enseñarlo. Es el mismo problema que FRESCO-1249 arregló para los cortes **por tiempo**, sin arreglar para un error de red, porque aquella recuperación solo se activa tras un `EdgeFunctionTimeoutError` |
| E2  | Marcar una franja como cocinada (`update-recipe-status`) | Respuesta perdida            | La marca optimista se revierte y sale "No se pudo guardar el estado del plato. Vuelve a intentarlo.", pero la base de datos ya la tiene como cocinada. Al reintentar sale el `409` "Este plato ya fue marcado. Actualiza la página para ver su estado actual." Recuperable, pero la pantalla mintió un momento                                                                                                                                                              |
| E3  | Marcar un producto de la lista (`jsonb_set_comprado`)    | Sin conexión antes de enviar | El producto se queda marcado, aparece el aviso de falta de conexión, y al volver la conexión se envía una sola vez; el servidor lo tiene como comprado y nada se duplica (cola de FRESCO-1014)                                                                                                                                                                                                                                                                              |
| E4  | Marcar un producto de la lista (`jsonb_set_comprado`)    | Respuesta perdida            | La cola solo se usa si `navigator.onLine` es falso. Con la conexión "viva" el código entra en la rama de error del servidor: desmarca el producto y dice "No se pudo guardar el cambio. Vuelve a intentarlo.", pero la base de datos ya lo tiene comprado. Reintentar lo corrige y no duplica nada, porque la operación fija un valor explícito                                                                                                                             |

### Resultados (ejecutados el 2026-11-24)

Pila local, cuenta Free sembrada, navegador con Playwright. Las cuatro hipótesis se cumplieron; en E1, E2 y E4 lo que se cumplió es la debilidad que se sospechaba.

| #   | ¿Se cumplió? | Qué pasó                                                                                                                                                                                                                                                                                                                                                                                                    |
| --- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | Sí           | La pantalla dijo "No pudimos generar tu menú. Intenta de nuevo." y la base de datos ya tenía el plan (0 antes, 1 después). Al reintentar, la pantalla dijo "Ya existe un menú para esta semana. Elimínalo antes de generar uno nuevo." Debilidad: FRESCO-1283                                                                                                                                               |
| E2  | Sí           | Tras la respuesta perdida la pantalla volvió a ofrecer "Cocinado" y dijo "No se pudo guardar el estado del plato. Vuelve a intentarlo.", con la base de datos ya en `cocinada`. Al reintentar salió "Este plato ya fue marcado. Actualiza la página para ver su estado actual." y tras recargar salió "Cocinado". Debilidad menor: FRESCO-1284                                                              |
| E3  | Sí           | Sin conexión, el producto quedó marcado y salió el aviso "Sin conexión. Hemos dejado marcado el producto y lo guardaremos cuando vuelva la señal. Mantén esta pantalla abierta." La base de datos seguía en `false`. Al volver la señal el aviso desapareció y quedó `true`. Salieron exactamente dos peticiones: una fallida (`ERR_INTERNET_DISCONNECTED`, no llegó al servidor) y una `204` al reconectar |
| E4  | Sí           | La pantalla desmarcó el producto y dijo "No se pudo guardar el cambio. Vuelve a intentarlo.", con la base de datos ya en `true`. Al volver a marcarlo quedó coherente y sin duplicados, porque `jsonb_set_comprado` fija un valor explícito. Debilidad menor: FRESCO-1284                                                                                                                                   |

**Lo que aguanta:** la cola sin conexión de la lista de la compra (E3) hace lo que promete: ni pierde la marca ni la envía dos veces.

**Debilidades nuevas, una card cada una:**

- **FRESCO-1283** (E1): FRESCO-1249 arregló el reintento tras un corte **por tiempo**, pero un error de red, que es la causa más habitual de perder una respuesta, sigue diciendo que el menú ya existe y que hay que eliminarlo. Es el menú que la persona quería.
- **FRESCO-1284** (E2 y E4): ante una respuesta perdida la pantalla revierte una marca que sí llegó. No pierde ni duplica datos y se corrige al reintentar o recargar, pero el mensaje "Vuelve a intentarlo" es falso.

Cómo se reproduce el corte de respuesta perdida: en una sesión de Playwright, `page.route('**/functions/v1/<función>', async route => { await route.fetch(); await route.abort('connectionreset'); })` (para una RPC de PostgREST, `'**/rest/v1/rpc/<nombre>'`), y `page.unroute(...)` para quitarlo. El estado de la base de datos se lee con `supabase db query --local`. Un corte puesto con `page.route` dentro de `run-code` se quita con `page.unroute` en otro `run-code`: el `unroute` del CLI no lo toca y el "reintento" sigue cortado (pasó en la primera pasada del 2026-11-25).

### 2026-11-25: E1 repetido tras FRESCO-1283 (FRESCO-1288)

Misma pila y misma forma de corte que el 2026-11-24, con el código de `staging` que ya lleva #1078. Cuenta Free sembrada, `/menu`, Playwright; sin Turnstile (`NEXT_PUBLIC_TURNSTILE_SITE_KEY` vacío).

| Paso                              | Qué pasó                                                                                                                                                                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Antes                             | La pantalla dijo "Todavía no tienes un menú para esta semana" y la base tenía 0 planes del usuario                                                                                                                                          |
| Primer intento, respuesta perdida | La petición a `generate-meal-plan` llegó y el navegador vio `ERR_CONNECTION_RESET`. La pantalla dijo "No pudimos generar tu menú. Intenta de nuevo." y la base ya tenía 1 plan                                                              |
| Reintento con el corte quitado    | El servidor respondió `409 Conflict`. La pantalla pasó a `/calendar` ("Calendario semanal") y enseñó el menú. No salió "Ya existe un menú para esta semana. Elimínalo antes de generar uno nuevo." y la base siguió en 1 plan, sin duplicar |

**Resultado:** la debilidad de E1 ya no se reproduce. El primer mensaje ("Intenta de nuevo") sigue saliendo, y es cierto: el cliente no sabe si el menú llegó. Lo que cambió es el reintento, que ya no pide eliminar el menú que la persona quería. Capturas en FRESCO-1283.

**Las otras dos ramas del criterio de FRESCO-1283, vistas en vivo el mismo día** (misma pila; la cuenta de prueba se dejó sin plan o sin perfil con SQL local antes de cada una):

| Rama                               | Qué pasó                                                                                                                                                                                                                                                                                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Onboarding, respuesta perdida      | En el resumen, "Empezar" con el corte puesto: la base pasó de 0 a 1 plan y la pantalla dijo "No pudimos conectar con el servidor. Revisa tu conexión a internet e inténtalo de nuevo." Con el corte quitado, el reintento recibió `409` y el asistente siguió a `/menu` con el menú ("¡Hola!"), sin mensaje de eliminarlo y con la base en 1 plan |
| Calendario, `409` sin fallo previo | Con el botón visible y sin ninguna petición fallida antes, el navegador recibió un `409 Conflict` del servidor y la pantalla dijo "Ya existe un menú para esta semana. Elimínalo antes de generar uno nuevo." El mensaje se conserva                                                                                                              |

Para ver el `409` limpio sin una segunda pestaña (que se refresca sola al recuperar el foco y pierde el botón viejo), `page.route` llama dos veces a `route.fetch()` y entrega la segunda respuesta con `route.fulfill({ response })`: la primera crea el plan y la segunda es el `409` real.

### 2026-11-27: E2 y E4 repetidos tras FRESCO-1284

Pila local recién sembrada, cuenta Free, misma forma de corte (la petición llega y el navegador pierde la respuesta), `next dev` en el puerto 3100 porque otro proyecto ocupaba el 3000, y sin Turnstile.

| #   | Respuesta del servidor | Qué se vio                                         | Base de datos     |
| --- | ---------------------- | -------------------------------------------------- | ----------------- |
| E2  | `200`, descartada      | La franja se quedó en "Cocinado", sin ningún aviso | `cocinada`        |
| E4  | `204`, descartada      | El producto se quedó marcado, sin ningún aviso     | `comprado = true` |

**Resultado:** las debilidades de E2 y E4 ya no se reproducen. El caso en que tampoco se puede leer la base solo está cubierto por pruebas. Capturas en FRESCO-1284.

---

## Stripe sin responder (FRESCO-1251, fase 3)

Dos preguntas distintas, porque Stripe habla con nosotros en dos direcciones:

- **Nosotros llamamos a Stripe** (`/api/stripe/checkout` crea la sesión de pago) y Stripe no contesta. La pregunta es qué ve quien paga.
- **Stripe nos llama a nosotros** (`/api/stripe/webhook`) y no llega, o llega mientras algo falla. La pregunta es si el estado de la suscripción queda coherente al volver.

### S1: la llamada a Stripe no contesta (hipótesis escritas antes de ejecutar, 2026-11-24)

Leídas del código, no medidas. Hechos de partida: el cliente de Stripe se crea solo con `apiVersion` (`lib/stripe.ts`), sin `timeout` ni `maxNetworkRetries` propios; el SDK instalado (23.2.0) trae un `timeout` por defecto de 80 s; la ruta hace varias llamadas a Stripe en serie; y antes de la primera solo lee (el perfil y el registro de consentimientos), no escribe.

| #   | Hipótesis                                                                                                                                                                                                                                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1a | Con la configuración real, una llamada a Stripe que no contesta tarda **más de 80 s** en rendirse, más con los reintentos por defecto del SDK. Es mucho más de lo que espera quien paga                                                             |
| S1b | Mientras tanto la pantalla se queda en estado "pendiente" sin ningún límite en el cliente: `fetch('/api/stripe/checkout')` en `use-pro-checkout.ts` no lleva `AbortSignal`                                                                          |
| S1c | Cuando Stripe por fin falla, la ruta contesta `500` "No se pudo iniciar el pago." y la pantalla dice "No se pudo iniciar el pago. Inténtalo de nuevo.". No cambia el plan ni deja una suscripción a medias, porque antes de Stripe no escribió nada |
| S1d | Reintentar dentro de la ventana de idempotencia no crea una segunda sesión de pago                                                                                                                                                                  |

### Resultados de S1 (2026-11-24)

`bun run chaos:stripe-stall` construye un cliente de Stripe con **las mismas opciones que la aplicación** (solo `apiVersion`) y lo apunta a un socket local que acepta la conexión y no escribe nada, que es el Stripe mudo. Hace una llamada y mide.

| #   | ¿Se cumplió?                                               | Qué pasó                                                                                                                                                                                                                                                                                                                           |
| --- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1a | Sí, y más de lo que decía                                  | La llamada tardó **241,0 s** en rendirse: `StripeConnectionError: Request aborted due to timeout being reached (80000ms)`. Abrió 3 conexiones, una más los 2 reintentos que el SDK trae por defecto en Node, de 80 s cada una. Son cuatro minutos esperando en una llamada, y la ruta hace varias en serie. Debilidad: FRESCO-1285 |
| S1b | Sí (leído en el código, no ejecutado)                      | `use-pro-checkout.ts` hace `fetch('/api/stripe/checkout')` sin `AbortSignal` y deja `isRedirecting` en `true` hasta que vuelve. Quien paga ve el botón en espera sin ninguna salida propia. Mismo hallazgo: FRESCO-1285                                                                                                            |
| S1c | Sí (leído en el código y en `route.test.ts`, no ejecutado) | Cuando Stripe por fin falla, la ruta contesta `500` "No se pudo iniciar el pago." y la pantalla dice "No se pudo iniciar el pago. Inténtalo de nuevo.". Antes de llamar a Stripe la ruta solo lee, así que el plan no cambia y no queda nada a medias                                                                              |
| S1d | Matiz                                                      | La ventana de idempotencia es de **un minuto** (`BUCKET_SECONDS = 60` en `checkout-guard.ts`). Tras una espera de cuatro minutos un reintento ya usa otra clave, así que la coherencia no la da la idempotencia sino `expireOtherOpenCheckoutSessions`, que deja una sola sesión de pago abierta. Leído en el código, no ejecutado |

**Lo que no se midió:** qué corta primero, el SDK o el límite de duración de la función en Vercel. Esta medición es del SDK, solo; el límite de la plataforma depende del plan y no se ha comprobado.

**Lo que no se ejecutó ese día** (ejecutado el 2026-12-01, véase "S1 desde la pantalla"): el recorrido completo desde la pantalla. Exigiría que la aplicación hablara con un Stripe que no contesta. El cliente se construye en `lib/stripe.ts` sin ninguna opción de entorno para el host y la pila local no trae un Stripe de mentira, así que no se puede redirigir. Véase S2.

#### Repetición tras el arreglo (FRESCO-1285, 2026-11-27)

| #   | Resultado                                                                                                                                                                                                               |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1a | `bun run chaos:stripe-stall` con la configuración real (8 s por intento, 1 reintento, `lib/billing/stripe-limits.ts`): se rinde a los **16,6 s** con `StripeConnectionError` y 2 conexiones                             |
| S1b | Los botones de pago y de gestión de la suscripción cortan a los 20 s con "Está tardando más de lo normal. Inténtalo de nuevo.". Las rutas fijan `maxDuration = 30`. Cubierto por pruebas, no ejecutado de punta a punta |

Los 8, 20 y 30 s son topes aprobados por el dueño. La latencia real de Stripe no se ha medido.

### S2: el webhook no llega, o llega con la base de datos caída

**El 2026-11-24 no se podía ejecutar de punta a punta en la pila local.** El tratamiento de `checkout.session.completed` llama a `stripe.subscriptions.retrieve` (`lib/billing/grant-pro.ts`), y la pila local solo tiene credenciales de Stripe de relleno (`.env.ci`), así que el webhook no llegaría a conceder Pro aunque llegara la firma bien formada.

Lo que sí hay, y es mucho:

- `app/api/stripe/webhook/route.test.ts` fija, con simulaciones: una caída de Stripe al consultar el cargo contesta `500` y devuelve la reclamación para que Stripe reintente; si no se puede registrar la reclamación contesta `500` y no procesa nada; un fallo no transitorio (un error, una restricción) se queda en un `200` registrado porque reintentar repetiría el error; una entrega ya procesada no vuelve a disparar el evento de embudo; y la toma de una reclamación caducada se avisa a Sentry.
- Los escenarios `@requiere-stripe-real` corren cada semana contra `staging` con el modo de pruebas de Stripe (`stripe-e2e.yml`).

Lo que **no** había, y esto era el hueco: ninguna ejecución con la base de datos realmente caída mientras llega un webhook firmado. FRESCO-1286 añadió el Stripe falso y lo ejecutó el 2026-12-01 (véase más abajo).

---

## Stripe falso (FRESCO-1286)

Un Stripe de mentira en la propia máquina para ejecutar de punta a punta el pago y el webhook. No usa ninguna clave real y la aplicación no llama a Stripe ni a ningún otro tercero con clave (`next dev` sí puede descargar las fuentes de Google).

### Cómo arrancarlo

Desde una copia del repositorio **sin** `.env`, `.env.local` ni `.env.development*` (un worktree nuevo vale), en tres terminales:

1. `supabase start -x realtime,storage-api,imgproxy,studio,mailpit,logflare,vector` (en una base recién creada, `supabase db reset`).
2. `bun run chaos:fake-stripe`: escucha en `127.0.0.1:12111`.
3. `scripts/chaos/stripe-app.sh`: la aplicación en el puerto 3100. Se niega a arrancar si hay un fichero `.env` que Next cargaría y solo le pasa las variables que lista al final.

Para entrar en la aplicación se usan las cuentas sembradas de la pila local (`sh -c 'set -a; . ./.env.ci; set +a; bun scripts/seed-e2e-users.ts'`). La primera entrada de una cuenta sembrada enseña los términos, el aviso de cookies y un recorrido guiado que lleva a `/menu` hasta que se cierra (`Escape`). Al terminar, para los dos procesos y, si `next dev` ha cambiado `AGENTS.md`, descarta ese cambio.

El Stripe falso firma los webhooks con su propio secreto fijo (`whsec_fake_local`) y no lee ninguno de la terminal.

El Stripe falso se maneja con `POST /_control/fault` (`{"mode": "ok" | "silent" | "slow", "delayMs": 6000, "match": "GET /v1/subscriptions/"}`), `GET /_control/requests`, `POST /_control/sessions/<id>/complete` y `POST /_control/events/<id>/deliver`. No reenvía solo: cada reenvío es otra llamada a `deliver`. No sirve reembolsos, disputas ni la lectura de cliente del cron de conciliación.

### S1 desde la pantalla: hipótesis escritas antes de ejecutar (2026-12-01)

Cuenta Free, `/profile`, resumen previo al pago abierto con el Stripe falso respondiendo; el fallo se activa antes de pulsar el botón de pago.

| #   | Stripe falso           | Hipótesis                                                                                                                                                                              |
| --- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1e | responde               | El botón lleva a la página de pago del Stripe falso y el plan sigue en Free (aún no ha llegado el webhook)                                                                             |
| S1f | mudo                   | A unos 17 s sale "No se pudo iniciar el pago. Inténtalo de nuevo.", el botón vuelve a funcionar y el plan sigue en Free                                                                |
| S1g | lento, 6 s por llamada | A los 20 s sale "Está tardando más de lo normal. Inténtalo de nuevo.". El servidor sigue trabajando después y puede crear la sesión de pago que ya nadie espera. El plan sigue en Free |
| S1h | responde otra vez      | El reintento llega a la página de pago y queda una sola sesión de pago abierta                                                                                                         |

### Resultados de S1 desde la pantalla (ejecutados el 2026-12-01)

Pila local, cuenta Free sembrada, `next dev` en el puerto 3100 con `scripts/chaos/stripe-app.sh`, Playwright. Las cuatro hipótesis se cumplieron.

| #   | ¿Se cumplió? | Qué pasó                                                                                                                                                                                                                                                                   |
| --- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1e | Sí           | Precios y resumen servidos por el Stripe falso; el botón llegó a la página de pago falsa en 0,9 s y el plan siguió en Free                                                                                                                                                 |
| S1f | Sí           | A los 17,2 s salió "No se pudo iniciar el pago. Inténtalo de nuevo." con el botón activo. El falso recibió 2 intentos de `customers/search` (8 s cada uno) y la ruta contestó `500`                                                                                        |
| S1g | Sí           | A los 20,9 s salió "Está tardando más de lo normal. Inténtalo de nuevo.". El servidor siguió: creó la sesión de pago unos 3 s antes de que la pantalla se rindiera y mandó la llamada que expira la anterior unos 3 s después. Son 5 llamadas en serie, unos 30 s en total |
| S1h | Sí           | El reintento llegó a la página de pago. En el falso quedaron 2 sesiones expiradas y 1 abierta; en la base, `plan = free` y sin suscripción                                                                                                                                 |

**Sin llamadas a terceros:** con la aplicación en marcha, las conexiones TCP establecidas de su grupo de procesos, miradas dos veces, iban solo a `127.0.0.1`.

**Observación, sin comprobar en Vercel:** en S1g el recorrido completo dura unos 30 s, lo mismo que el `maxDuration` de la ruta, que `next dev` no aplica. La línea de registro de Next para esa petición (`200 in 20.0s`) no refleja ese tiempo.

### S2 con la base de datos caída: hipótesis escritas antes de ejecutar (2026-12-01)

Leídas del código, no medidas. El webhook comprueba el modo de Stripe (lee la base) antes de reclamar el evento.

| #   | Corte                                                                          | Hipótesis                                                                                                                                                                                                                                                                                                                                                                         |
| --- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S2a | Base parada antes de que llegue el evento                                      | `500`, sin llamadas a Stripe y sin reclamación guardada. Con la base de vuelta, el reenvío contesta `200` y la cuenta pasa a Pro                                                                                                                                                                                                                                                  |
| S2b | Base parada mientras se trata (Stripe falso lento en `subscriptions.retrieve`) | `500`. La reclamación no se puede devolver, así que un reenvío en los 5 minutos siguientes recibe `409` y, pasado ese plazo, `200` y Pro. Riesgo: si el error de la base no se reconoce como pasajero (`lib/billing/db-errors.ts`; el 2026-11-22 una base reiniciándose contestó `400` en lecturas), el webhook contesta `200`, Stripe no reintenta y quien pagó se queda en Free |

### Resultados de S2 (ejecutados el 2026-12-01)

Pila local, `scripts/chaos/local.sh webhook-db-down` y `webhook-db-drop`, con una cuenta desechable; el plan y la reclamación se leen de la base.

| #   | ¿Se cumplió?             | Qué pasó                                                                                                                                                                                                                                        |
| --- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S2a | Sí                       | `500` "No se pudo comprobar el modo de Stripe.", 0 llamadas a Stripe y sin reclamación. Con la base de vuelta, el reenvío contestó `200`, la cuenta pasó a Pro y la reclamación quedó completada                                                |
| S2b | No: se cumplió el riesgo | La primera entrega contestó `200`, con `plan = free` y la reclamación abierta (`completed_at` vacío). El reenvío inmediato recibió `409` y el de los 314 s, `200` y Pro. Los reenvíos los hace el script: tras un `200`, Stripe no reintentaría |

**Debilidad: FRESCO-1335.** El error de la base llegó con `code` y `message` vacíos y `isTransientDatabaseError` lo tomó por definitivo. Devolver la reclamación también falló, esta vez con `PGRST001`. Leído en el código, no ejecutado: el barrido diario de `stripe-reconcile` (ventana de 48 h) concedería Pro más tarde.

**Pasada descartada:** la primera ejecución de S2a no vale. El Stripe falso firmaba con el `STRIPE_WEBHOOK_SECRET_DEV` que exportaba la terminal (la aplicación contestó `400` "Firma inválida.") y la cuenta de prueba no llegó a tener perfil. Las dos cosas se corrigieron antes de las ejecuciones de la tabla.

### 2026-12-01: `webhook-db-drop` repetido tras corregir FRESCO-1335

| Escenario               | ¿Se cumplió la hipótesis? | Qué pasó                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S2b (`webhook-db-drop`) | Sí                        | Hipótesis: la base se para mientras se trata el evento y la primera entrega ya contesta `500`. Resultado: `500` "Servicio no disponible, se reintentará.", el reenvío inmediato `409` y el de los 314 s `200`, con `plan = pro` y la reclamación completada. La aplicación registró el mismo error vacío que en la ejecución anterior (`code` y `message` vacíos), y devolver la reclamación volvió a fallar con `PGRST001` |

**Causa:** con una pareja desechable de Postgres y PostgREST (las imágenes de la pila local), ese objeto vacío llegó con estado `400` mientras la base se paraba, en 2 de 5 pasadas y solo en escrituras. En esta pila apareció unos segundos después de la parada; por qué ahí no sale al instante no está explicado. `isTransientDatabaseError` (`lib/billing/db-errors.ts`) trata ahora como pasajero un error de base sin mensaje.

---

## Decisión sobre el CI (FRESCO-1251, 2026-11-24)

**Ningún experimento entra en el CI. Se ejecutan a mano justo antes de cada pasada de auditoría.** Decisión del dueño.

Por qué:

- **El presupuesto del job `test:e2e` es estrecho** y se vigila con `bun run ci:e2e-wallclock` (ADR-0018). Un paso más dentro de ese job lo gasta, y el margen se lee con ese comando, no aquí.
- **Los flujos ya se ejercitan en cada PR.** Iniciar sesión, generar un menú, abrir la lista y marcar un producto son escenarios `@automatizado` del e2e. `flows` sin un fallo inyectado casi no añade señal; su valor está en compararlo con lo que sale cuando se rompe algo.
- **Los experimentos con fallo no son de aprobado o suspenso.** Cuestan entre 30 y 60 s cada uno y su salida es una tabla que lee una persona y compara con una hipótesis.

Un workflow semanal aparte que arrancara su propia pila (la opción que se descartó) seguiría siendo posible; no se descartó por imposible, sino porque la señal que daría ya la dan el e2e y la lectura manual.

### Qué se ejecuta antes de cada pasada de auditoría

Lo ejecuta la sesión de trabajo justo antes de la auditoría, con la pila local arrancada (véase "Cómo ejecutar uno"). El auditor trabaja en solo lectura: no arranca la pila, solo lee la fila fechada del registro y la da por buena si es de esa misma semana (decisión del dueño del 2026-11-24, auditoría 11).

1. `scripts/chaos/local.sh flows` debe salir con `0`, con los cuatro flujos en `OK`. Si uno sale `SLOW` o `FAIL`, es un hallazgo.
2. `edge-pause`, `rest-pause`, `db-restart` y `edge-stop`: se leen las tablas y se comparan con la fila del registro de la última vez. Un comportamiento distinto es un hallazgo.
3. `bun run chaos:stripe-stall`, con la configuración real: debe rendirse dentro del límite que fija `lib/billing/stripe-limits.ts`, ya acordado (FRESCO-1285, aprobado por el dueño el 2026-11-27), no en 241 s.
4. Se apunta una fila nueva en el registro con la fecha, y una card por cada debilidad nueva.

### Cuándo reabrir esta decisión

- Si `flows` falla en una pasada, porque entonces un paso automático habría avisado antes.
- Cuando FRESCO-1286 (un Stripe falso) permita ejecutar el pago y el webhook de punta a punta: habrá más experimentos y puede compensar automatizar alguno.

---

## Cómo añadir un experimento

1. Escribe la hipótesis **antes** de ejecutar: "si falla X, el usuario ve Y y se recupera en Z".
2. Añade el escenario a `scripts/chaos/local.sh` (un fallo, una forma de deshacerlo).
3. Ejecútalo y apunta una fila nueva en el registro con la fecha, lo que pasó y si la hipótesis se cumplió.
4. Por cada debilidad, abre una card o escribe un test de regresión; un hallazgo sin tarea se olvida. Si el usuario la ve (un mensaje falso, una marca que se revierte, una pantalla que no cuadra con la base de datos), la card es un `Error`, no una `Tarea`: así le aplican la fila de defecto de `.context/backlog/definition-of-done.md` y `bun run jira:closure-evidence` (decisión del dueño del 2026-11-24, auditoría 11).
5. Después del arreglo, repite el experimento y apunta una fila fechada nueva en el registro antes de cerrar la card: esa fila es la prueba de que ya no se reproduce. Un despliegue en verde no lo es.

Hipótesis pendientes de ejecutar: ninguna de las escritas en este documento.

---

**Ver También:**

- [environments.md](./environments.md): por qué los tres ambientes comparten un proyecto Supabase
- [e2e-flaky-triage.md](./e2e-flaky-triage.md): cómo se sigue un fallo intermitente en el CI
