# language: es
#
# Registro único de todos los escenarios de prueba de Fresco — manuales hoy,
# candidatos a automatizar con Playwright (playwright-bdd/cucumber-js) mañana.
# Complementa, no duplica, las AC de cada tarjeta de Jira (esas viven en
# .context/PBI/epics/.../stories/STORY-*/comments.md, una por historia). Este
# fichero cruza historias: el recorrido completo del usuario real.
#
# Convención de tags:
#   @verificado-manual-YYYY-MM-DD  → probado en vivo (Playwright CLI) esa fecha, pasó.
#                                    Caduca: una etiqueta de > 6 semanas ya no cuenta
#                                    como garantía vigente para el reporte de cobertura
#                                    — re-verificar antes de fiarse. Receta en README.md
#                                    (FRESCO-399 / A4-L15).
#   @pendiente                     → escrito, todavía no verificado ni automatizado.
#                                    Es un TODO real: cada @pendiente lleva una nota de
#                                    QUÉ falta para cerrarlo (automatizar / decidir).
#   @solo-manual                   → verificación manual DELIBERADA, no un TODO:
#                                    automatizar no compensa (setup desproporcionado,
#                                    lógica ya cubierta en unit tests, o falta infra de
#                                    test estructural — p.ej. lectura de inbox real).
#                                    Lleva la razón en un comentario. (FRESCO-399 / A4-L14)
#                                    Su garantía vigente es una de dos (FRESCO-1289): un
#                                    comentario `# Cubierto por: <ruta del test>` con un
#                                    fichero que existe, o una fecha @verificado-manual de
#                                    menos de 6 semanas. `bun run qa:manual-stale` lista los
#                                    que no tienen ninguna (README.md, receta de caducidad).
#   @edge-case                     → causística además del camino feliz
#   @smoke                         → subconjunto mínimo de happy paths ya
#                                    @automatizado que corre tras cada deploy de
#                                    producción, contra la URL del propio deploy
#                                    (.github/workflows/post-deploy-smoke.yml).
#                                    Solo escenarios rápidos, self-contained y
#                                    de baja flakiness: check de VIDA del deploy,
#                                    no de rendimiento ni de flujos con IA. Hoy:
#                                    @login, @qa, @suscripcion. FRESCO-322,
#                                    FRESCO-329 (se sacó @aprendizaje: la cadena
#                                    reseed + marca + render tardaba >20s contra
#                                    infra recién publicada, falló 2/2 en prod).
#
# Al automatizar un escenario, añadir @automatizado y el fichero de test que lo cubre.
#
# @mode:parallel (playwright-bdd, FRESCO-356 / ADR-0018): los escenarios
# @automatizado corren en paralelo. Todos los step files usan testUserFactory
# (FRESCO-308) — cada escenario provisiona su propio usuario throwaway y
# siembra SUS datos, así que no hay estado compartido entre escenarios. Al
# añadir un escenario nuevo, seguir ese patrón; nunca reutilizar una cuenta
# fija compartida (DEV_USER/PRO_USER) para un escenario que escribe.

@mode:parallel
Característica: Flujo completo de usuario en Fresco
  Como equipo de producto, queremos un registro único de todos los escenarios
  de prueba y sus posibles causísticas, para tener trazabilidad end-to-end del
  producto más allá de las AC sueltas de cada tarjeta.

  # ==========================================================================
  # Autenticación
  # ==========================================================================

  @login @verificado-manual-2026-07-29 @automatizado @smoke
  # Automatizado: tests/steps/login.steps.ts (playwright-bdd)
  # @smoke: canario post-deploy — auth + conectividad con Supabase.
  Escenario: Inicio de sesión correcto con credenciales válidas
    Dado que existe un usuario registrado con email y contraseña válidos
    Cuando introduce esas credenciales en /login y confirma el formulario
    Entonces el sistema le redirige a /menu
    Y la sesión queda activa

  @login @edge-case @automatizado
  # Automatizado: tests/steps/login.steps.ts (FRESCO-1014, A7-UI-16)
  # No toca ninguna cuenta ni escribe nada: solo abre una ruta protegida sin sesión.
  Escenario: Un enlace a una página protegida sin sesión recuerda el destino
    Dado que un visitante sin sesión abre /shopping-list
    Entonces es redirigido a /login conservando /shopping-list como destino

  @login @edge-case @verificado-manual-2026-07-31 @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/login.steps.ts (FRESCO-463)
  Escenario: Inicio de sesión falla con credenciales incorrectas
    Dado que un usuario introduce un email o contraseña incorrectos
    Cuando confirma el formulario de /login
    Entonces ve un mensaje de error claro
    Y permanece en /login sin sesión activa
    # Bug real encontrado en barrido QA 2026-08-06 (FRESCO-106): el mensaje
    # se mostraba literal en inglés (`error.message` de Supabase sin
    # traducir — "Invalid login credentials"), en una app 100% en español.
    # Mismo patrón replicado en /signup. Corregido: lib/auth-errors.ts
    # traduce por error.code (no por .message), con fallback genérico en
    # español para cualquier error no mapeado (red, CORS, rate-limit).
    # Re-verificado en vivo tras el fix: mensaje "Email o contraseña
    # incorrectos." en español.

  @login @edge-case @verificado-manual-2026-08-07 @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/login.steps.ts (FRESCO-463)
  Escenario: Doble-click rápido en "Iniciar sesión" no dispara dos intentos de autenticación
    Dado que un usuario completa email y contraseña válidos en /login
    Cuando hace dos clicks sincrónicos sobre "Iniciar sesión" sin esperar entre ambos
    Entonces solo se dispara una llamada de autenticación
    # FRESCO-114 (arreglado 2026-08-07): guard síncrono (useRef) agregado en
    # los 4 formularios con el mismo patrón (login, signup, forgot-password,
    # update-password) — `disabled={isSubmitting}` solo actúa tras
    # re-render, no alcanza a bloquear el mismo tick. Verificado en vivo: 3
    # clicks sincrónicos ahora producen 1 solo POST.

  @login @edge-case @automatizado
  # Automatizado: tests/steps/login.steps.ts (FRESCO-944)
  Escenario: Enviar /login con los campos vacíos explica qué falta en lugar de dejar el botón deshabilitado
    Dado que un usuario abre /login sin rellenar nada
    Cuando confirma el formulario de /login
    Entonces ve un mensaje junto a cada campo vacío
    Y el botón "Iniciar sesión" sigue disponible
    # FRESCO-944 (UX-01/UX-02): el botón se quedaba deshabilitado en silencio
    # mientras el captcha no estaba resuelto. Ahora queda siempre disponible
    # salvo mientras envía, y cada requisito que falta (campo vacío, correo mal
    # formado, verificación sin terminar) se nombra en línea. Con captcha, el
    # área de Turnstile ocupa su sitio desde el primer render (65 px) y dice en
    # texto si la verificación está en curso, tarda, caducó o falló, con
    # "Reintentar". El captcha no existe en el stack local de CI, así que este
    # escenario cubre los campos; el layout del widget se validó en navegador
    # con las claves de prueba de Cloudflare.

  @login @landing @verificado-manual-2026-09-10 @solo-manual
  # FRESCO-486 (epic FRESCO-484): la nav de la landing mostraba los CTA de
  # invitado a todo el mundo. NO @automatizado: el estado logueado depende de
  # `getSession()` en cliente + la cookie `fresco_nombre` que escribe
  # IdentityCookieSync tras una consulta async — el mismo tipo de cadena
  # sesión-real + timing que ya se verifica a mano en el resto de flujos de
  # /login. Verificado en vivo con playwright-cli (cuenta dev): invitado sin
  # cambios, "Ir a mi menú" con sesión sin nombre, "Hola, {nombre}" cuando la
  # cookie aterriza (sin recargar, vía evento), el sheet móvil replica el
  # estado, 0 errores de consola.
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/landing/site-nav.test.tsx
# Tests: "swaps the guest calls to action for a link to the app"; "greets the user by the name kept in the identity cookie"; "picks up the name when the cookie is written after the first paint"; "the mobile sheet mirrors the signed-in state and closes on navigation"
  Escenario: La nav de la landing refleja el estado logueado
    Dado que un visitante con sesión activa y nombre en su perfil abre la landing
    Cuando la nav termina de resolver la sesión en cliente
    Entonces ve "Hola, {nombre}" y un enlace "Ir a mi menú" en lugar de "Ya tengo cuenta" y "Empezar gratis"
    Y el menú móvil desplegable muestra el mismo estado

  @login @landing @edge-case @verificado-manual-2026-09-10 @solo-manual
  # FRESCO-486: rama sin nombre disponible (perfil sin `nombre`, o cookie aún
  # no escrita en la primera visita tras iniciar sesión).
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/landing/site-nav.test.tsx (no se comprueba el salto de layout porque es cosmético)
# Tests: "swaps the guest calls to action for a link to the app"; "the mobile sheet omits the greeting when no name is known"; "a visitor whose cookie holds no live session stays on the guest nav"
  Escenario: La nav de la landing con sesión pero sin nombre muestra solo el enlace a la app
    Dado que un visitante con sesión activa y sin nombre en su perfil abre la landing
    Cuando la nav termina de resolver la sesión en cliente
    Entonces ve el enlace "Ir a mi menú" sin saludo y sin salto de layout
    Y un visitante sin sesión sigue viendo la landing exactamente igual que antes

  @registro @verificado-manual-2026-07-29 @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/signup.steps.ts (playwright-bdd, mock de red — ver comentario en el step file)
  Escenario: Alta de nuevo usuario desde /signup
    Dado que un visitante sin cuenta rellena email y contraseña en /signup
    Cuando confirma el formulario
    Entonces se crea la cuenta en Supabase Auth
    Y el sistema le redirige a /onboarding

  @registro @edge-case @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/signup.steps.ts (route-mock de api.pwnedpasswords.com
  # + guard que falla si se llega a signUp). FRESCO-32.
  Escenario: El alta rechaza una contraseña que aparece en filtraciones conocidas
    Dado que un visitante introduce una contraseña filtrada conocida en /signup
    Cuando confirma el formulario
    Entonces ve un aviso de que esa contraseña apareció en filtraciones y la cuenta no se crea
    # Supabase capa esta protección al plan Pro; la org está en Free, así que
    # se hace client-side contra la API pública de Pwned Passwords (k-anonymity,
    # solo salen 5 chars del hash SHA-1). Fail-open: si HIBP no responde, no
    # bloquea el alta.

  @registro @edge-case @verificado-manual-2026-07-31 @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/signup.steps.ts (FRESCO-463, route-mock: 200 + identities:[])
  Escenario: Alta falla porque el email ya está registrado
    Dado que un visitante intenta darse de alta con un email ya existente
    Cuando confirma el formulario de /signup
    Entonces ve el mensaje de error que devuelve Supabase Auth
    Y no se crea una cuenta duplicada
    # Bug real encontrado y corregido en esta pasada: Supabase's signUp()
    # devuelve 200 sin error para un email ya registrado (comportamiento
    # anti-enumeración, `identities: []`) — el código lo trataba como éxito
    # y mandaba a /onboarding SIN sesión (dead-end silencioso, 401 después).
    # Fix: app/signup/page.tsx ahora detecta `identities.length === 0` y
    # muestra el error real.

  @login @recuperar-password @verificado-manual-2026-08-19 @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/recuperar-password.steps.ts (FRESCO-352)
  Escenario: Solicitar el enlace de recuperación de contraseña
    Dado que un usuario visita /forgot-password
    Cuando introduce su email registrado y confirma el formulario
    Entonces ve un mensaje genérico confirmando que si la cuenta existe, recibirá un enlace

  @login @recuperar-password @edge-case @verificado-manual-2026-08-19 @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/recuperar-password.steps.ts (FRESCO-463)
  Escenario: El mensaje de recuperación de contraseña no revela si el email existe (anti-enumeración)
    Dado que un visitante introduce un email que no está registrado en /forgot-password
    Cuando confirma el formulario de recuperación
    Entonces ve exactamente el mismo mensaje genérico que con un email real
    # Mismo patrón anti-enumeración que signUp() (ver escenario "Alta falla
    # porque el email ya está registrado"), aplicado también aquí por diseño
    # de Supabase Auth. Verificado en vivo comparando ambos mensajes carácter
    # a carácter.

  @login @recuperar-password @edge-case @verificado-manual-2026-08-19 @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/recuperar-password.steps.ts (FRESCO-463)
  Escenario: El campo de email en /forgot-password exige un formato válido antes de enviar
    Dado que un usuario deja vacío el campo de email en /forgot-password
    Cuando intenta confirmar el formulario de recuperación
    Entonces el navegador bloquea el envío con la validación nativa del campo (required + type=email), sin llamar al backend

  @login @recuperar-password @edge-case @verificado-manual-2026-08-19 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: app/update-password/page.test.tsx
# Tests: "a confirmation that differs from the new password shows the mismatch message and sends nothing"
  Escenario: Confirmar la nueva contraseña detecta que no coincide con la anterior
    Dado que un usuario está en /update-password
    Cuando escribe una contraseña y una confirmación distintas y confirma
    Entonces ve el mensaje "Las contraseñas no coinciden."

  @login @recuperar-password @edge-case @verificado-manual-2026-08-19 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: app/update-password/page.test.tsx
# Tests: "correcting the confirmation clears the mismatch message, and a too-short password then shows the length message instead"
  Escenario: Un mensaje de error obsoleto desaparece al corregir y deja ver el problema real de la contraseña
    Dado que un usuario en /update-password ya vio "Las contraseñas no coinciden." por un intento anterior
    Cuando corrige la confirmación para que ambas coincidan, pero deja una contraseña de menos de 10 caracteres, y reenvía
    Entonces el mensaje "Las contraseñas no coinciden." desaparece en cuanto corrige el campo
    Y el envío se bloquea con el mensaje de longitud mínima "La contraseña debe tener al menos 10 caracteres.", sin llamar al backend
    # Reescrito 2026-11-25 (FRESCO-1289): FRESCO-448 quitó el minLength nativo del input; la longitud se comprueba en JS y cada campo limpia el error al cambiar, así que el bug descrito debajo ya no existe (el bloque de abajo es el historial del hallazgo original).
    # Bug real encontrado en vivo (barrido QA 2026-08-19), sin ticket todavía:
    # el segundo intento nunca llega al handler de JS que limpia/actualiza el
    # mensaje de error, porque el atributo minLength=10 del input bloquea el
    # submit de forma silenciosa (sin popup visible en este navegador/CLI)
    # antes de que se revalide el mismatch. El usuario se queda viendo un
    # error que ya no describe la causa real del bloqueo (contraseña corta,
    # no contraseñas distintas). Severidad: menor (edge-case de doble error,
    # no bloquea el flujo feliz — el usuario puede seguir corrigiendo).

  @login @recuperar-password @verificado-manual-2026-11-25 @solo-manual
  # @solo-manual (FRESCO-399 / A4-L14): sin fixture de lectura de inbox real
  # en tests/ (mismo bloqueo que los OTP de registro progresivo) y la acción
  # es irreversible sobre la cuenta QA compartida. El formulario en sí
  # (render + validación cliente) sí está cubierto — ver comentario abajo.
  Escenario: Completar la recuperación de contraseña de punta a punta con el enlace real del correo
    Dado que un usuario solicitó recuperar su contraseña y recibió el email real
    Cuando sigue el enlace, cae en /update-password con una sesión de recuperación válida, y confirma una contraseña nueva válida
    Entonces su contraseña queda actualizada y puede volver a loguearse con la nueva
    # No ejecutado de punta a punta -- requiere leer un inbox real (mismo
    # bloqueo que los escenarios de OTP de registro progresivo, sin fixture
    # de inbox en tests/) y es una acción irreversible sobre la cuenta QA
    # compartida (cambiaría su contraseña real). Verificado en cambio: el
    # formulario de /update-password renderiza y valida coincidencia +
    # longitud mínima correctamente sin llegar a enviar nada al backend.
    # Verificado en local el 2026-11-25 (FRESCO-1289, excepción autorizada por el
    # dueño): sobre un usuario desechable de la pila local se generó con la API de
    # administración el mismo enlace que construye la plantilla del correo
    # (/auth/confirm?token_hash=...&type=recovery&next=/update-password). Cayó en
    # /update-password con el formulario visible; al confirmar una contraseña nueva
    # redirigió a /login?password_reset=1; la contraseña vieja ya no entra
    # ("Email o contraseña incorrectos.") y la nueva lleva a /menu. NO se probó la
    # entrega del correo real, ni la petición desde /forgot-password, ni el modo
    # alojado (Turnstile). Usuarios y credenciales se borraron al terminar.

  # ==========================================================================
  # Onboarding y generación de menú (EPIC-FRESCO-4 / EPIC-FRESCO-6)
  # ==========================================================================

  @onboarding @generacion-menu @verificado-manual-2026-07-29 @automatizado
  # Automatizado: tests/steps/onboarding.steps.ts (FRESCO-352). Reutiliza el
  # step "pulsa \"Ver resumen\" y luego \"Empezar\"" de generacion-determinista.steps.ts.
  Escenario: Un usuario logueado completa el onboarding y genera su menú semanal
    Dado que el usuario tiene sesión iniciada
    Y no tiene todavía un menú generado para la semana actual
    Cuando completa los 3 pasos del onboarding (dieta/alérgenos, cocinas favoritas, hogar)
    Y pulsa "Ver resumen" y luego "Empezar"
    Entonces la IA genera un menú de 21 huecos (7 días x desayuno/comida/cena)
    Y el menú queda persistido en base de datos
    Y es redirigido a /menu, donde ve el menú completo

  @onboarding @generacion-menu @automatizado
  # Automatizado: tests/steps/onboarding.steps.ts (FRESCO-371)
  Escenario: El onboarding tiene 3 pasos y el presupuesto semanal es opcional
    Dado que el usuario tiene sesión iniciada
    Y no tiene todavía un menú generado para la semana actual
    Entonces el indicador de pasos del onboarding dice "Paso 1 de 3"
    Cuando llega al último paso sin rellenar el presupuesto y pulsa "Ver resumen" y "Empezar"
    Entonces la IA genera un menú de 21 huecos (7 días x desayuno/comida/cena)
    Y es redirigido a /menu, donde ve el menú completo
    # FRESCO-371 (A4-H14): el PRD exige 3 pasos y el motor apenas usa el
    # presupuesto (solo un aviso blando post-generación en menu-selector.ts,
    # nunca filtra). Cocinas favoritas se pliega dentro del paso de dieta.

  @onboarding @automatizado
  # Automatizado: tests/steps/onboarding.steps.ts (FRESCO-755)
  Escenario: El resumen del onboarding permite revisar y editar antes de empezar
    Dado que el usuario tiene sesión iniciada
    Y no tiene todavía un menú generado para la semana actual
    Cuando llega al resumen del onboarding
    Entonces ve sus respuestas agrupadas por bloque, con los alérgenos visibles y el botón "Empezar"
    Cuando pulsa el icono de editar de "Alimentación" y marca un alérgeno
    Entonces el paso ofrece "Ver resumen" en lugar de "Siguiente"
    Y al pulsar "Ver resumen" vuelve al resumen con el alérgeno reflejado

  @onboarding @seguridad @automatizado
  # Automatizado: tests/steps/onboarding.steps.ts (FRESCO-806, A6-L5). Antes el asistente arrancaba vacío
  # para quien ya tenía perfil y "Empezar" guardaba ese vacío encima de su dieta y sus alérgenos.
  Escenario: Un usuario con perfil guardado ve sus preferencias en el onboarding y "Empezar" no las pisa
    Dado que el usuario tiene sesión iniciada
    Y tiene un perfil guardado con dieta halal, alérgeno huevo y un nombre
    Y no tiene todavía un menú generado para la semana actual
    Cuando llega al resumen del onboarding con su perfil guardado
    Entonces el resumen muestra su perfil guardado y no uno vacío
    Cuando pulsa "Empezar" con su perfil guardado
    Entonces su perfil guardado sigue igual

  @onboarding @seguridad @automatizado
  # Automatizado: tests/steps/onboarding.steps.ts (FRESCO-794). Los alérgenos y la dieta son datos de
  # salud (art. 9 RGPD): sin consentimiento explícito no se avanza. Texto PROVISIONAL (borrador FRESCO-365).
  Escenario: Marcar alergias o dieta exige el consentimiento explícito de datos de salud
    Dado que el usuario tiene sesión iniciada
    Cuando llega al paso de dieta del onboarding y marca un alérgeno
    Entonces ve la casilla de consentimiento de datos de salud sin marcar y no puede avanzar
    Y al marcar la casilla puede avanzar al paso 3

  @onboarding @generacion-menu @automatizado
  # Automatizado: tests/steps/onboarding.steps.ts (FRESCO-759). Reutiliza los pasos de generación del
  # primer escenario; el segundo "Empezar" recibe el conflicto real de generate-meal-plan.
  Escenario: Con el menú de la semana ya generado, el resumen ofrece "Ver mi menú" en lugar de "Empezar"
    Dado que el usuario tiene sesión iniciada
    Y no tiene todavía un menú generado para la semana actual
    Cuando completa los 3 pasos del onboarding (dieta/alérgenos, cocinas favoritas, hogar)
    Y pulsa "Ver resumen" y luego "Empezar"
    Entonces la IA genera un menú de 21 huecos (7 días x desayuno/comida/cena)
    Cuando vuelve al onboarding y llega al resumen
    Y pulsa "Empezar" con el menú de la semana ya generado
    Entonces ve el aviso "Ya existe un menú para esta semana." y "Ver mi menú" en lugar de "Empezar"
    Cuando pulsa "Ver mi menú"
    Entonces llega a /menu y la semana sigue teniendo un único menú

  @generacion-menu @edge-case @solo-manual
  # @solo-manual (FRESCO-1262): cubierto por pruebas, sin e2e. Selección: `supabase/functions/generate-meal-plan/menu-selector.test.ts`
  # (un tipo de plato sin recetas compatibles recibe el centinela y un aviso, A4-M3). Persistencia y respuesta:
  # `supabase/functions/generate-meal-plan/index.test.ts`, bloque "a tipo with no safe recipe". Automatizarlo como e2e no compensa:
  # el job test:e2e va cerca de su aviso de presupuesto (ADR-0018).
  # REESCRITO el 2026-11-24 (FRESCO-1262): la versión anterior decía que "la IA rellena esos huecos con recetas de tipo comida" y que
  # salía un aviso "Antes de continuar…". Eso era del diseño con Gemini (ADR-0005): hoy no se sustituye nada, en línea con AC-4 y FR-8.2
  # ("nunca inventada ni forzada"), y ese aviso no existe en el menú.
# Cubierto por: supabase/functions/generate-meal-plan/index.test.ts, supabase/functions/generate-meal-plan/menu-selector.test.ts
# Tests: "the dinners are stored with no recipe, the other 14 slots are delivered and the plan does not fail"; "the gap is said once, naming the tipo, in what is stored and in what the caller gets"; "no slot is filled with a recipe of another tipo"; "zero safe recipes for a whole tipo -> that slot is the sentinel everywhere + ONE advertencia naming the franja"
  Escenario: Un tipo de plato sin ninguna receta segura deja esas franjas sin receta y lo avisa
    Dado que las restricciones del usuario dejan sin ninguna receta compatible a un tipo de plato (por ejemplo, la cena)
    Y que el catálogo filtrado conserva al menos 21 recetas de los otros tipos
    Cuando se genera el menú
    Entonces las franjas de ese tipo se guardan sin receta, sin sustituirlas por recetas de otro tipo
    Y el plan lleva un aviso que nombra el tipo ("No hay ninguna receta de cena compatible con tus alergias y tu dieta")
    Y el resto de franjas se entrega con normalidad

  @generacion-menu @edge-case @verificado-manual-2026-08-01 @solo-manual
  # @solo-manual (FRESCO-1262): cubierto por pruebas, sin e2e. Backend: `supabase/functions/generate-meal-plan/index.test.ts` (422 con el
  # catálogo recortado a 20 recetas y con el RPC del filtro caído, sin escribir nada). Mensaje amable:
  # `components/onboarding/use-generate-meal-plan.test.tsx` y `components/calendar/generate-week-button.test.tsx`. Un e2e depende de una
  # intersección de restricciones que el catálogo puede dejar de reproducir (ver el comentario de abajo) y el job test:e2e va cerca de su
  # aviso de presupuesto (ADR-0018).
# Cubierto por: supabase/functions/generate-meal-plan/index.test.ts, components/onboarding/use-generate-meal-plan.test.tsx, components/calendar/generate-week-button.test.tsx
# Tests: "422 when fewer than 21 safe recipes survive the filter, and nothing is written"; "422 when the filter RPC errors (never plans from an unfiltered catalogue)"; "a catalogue too small for her restrictions (422) says to widen her preferences"; "a 422 tells the user to widen their preferences"
  Escenario: El catálogo filtrado no llega al mínimo de 21 recetas para el perfil declarado (ADR-0005)
    Dado que las restricciones combinadas del usuario dejan menos de 21 recetas disponibles tras el filtro SQL
    Cuando intenta generar el menú
    Entonces el sistema responde 422 "Catálogo insuficiente" antes de intentar seleccionar ninguna franja
    Y el frontend muestra el mismo mensaje amigable de restricciones demasiado estrictas
    # Reemplaza el escenario "la IA no devuelve un menú válido tras los
    # reintentos": ese loop de reintentos ya no existe (ADR-0005, selección
    # determinista — index.ts nunca vuelve a llamar a Gemini para elegir
    # franjas, no puede fallar así). Este es el único 422 de generación que
    # sigue siendo real hoy. Encontrado en vivo, no hipotético: un perfil
    # real vegano + sin gluten + alérgico a pescado dejó el catálogo en 20
    # recetas (uno menos del mínimo) el 2026-08-01, antes de ampliar el
    # catálogo a 314 recetas con margen por restricción individual. No
    # automatizado por combinatoria frágil (depende de una intersección
    # exacta que el catálogo puede dejar de reproducir según crezca) — se
    # verificó directamente contra `get_filtered_recipes()` vía SQL con el
    # perfil real que lo disparó.

  @generacion-menu @verificado-manual-2026-08-01 @automatizado @retries:0
  # Automatizado: tests/steps/generacion-determinista.steps.ts
  # NO es @smoke (FRESCO-322): el umbral <10s es un guard de REGRESIÓN DE
  # RENDIMIENTO de ADR-0005, no un check de vida. Contra la infra fría de un
  # deploy recién publicado (serverless de Vercel + Edge Function en frío) el
  # cold-start lo revienta sin que nada esté roto. Corre en test:e2e (build
  # prod local, caliente), que es donde el guard de perf tiene sentido.
  # @retries:0 (FRESCO-399 / A4-L17): playwright.config.ts da retries:1 en CI.
  # Para un assert de RENDIMIENTO eso es una trampa — una corrida lenta (11s)
  # falla, reintenta, pasa a 8s, y la regresión de latencia intermitente
  # queda enmascarada. Este escenario mide una sola vez y esa medición manda.
  Escenario: La generación de menú es rápida y no depende de una llamada de IA por franja (ADR-0005)
    Dado que un usuario Pro con historial real completa el onboarding
    Cuando pulsa "Ver resumen" y luego "Empezar"
    Entonces el menú completo queda listo en menos de 10 segundos
    # Antes de ADR-0005 (selección vía Gemini para las 21 franjas), la
    # generación tardaba entre 20 y 110 segundos de forma variable — el
    # modelo de razonamiento gastaba cientos de tokens "pensando" antes de
    # devolver nada, sin importar el tamaño del catálogo. El umbral de 10s
    # deja margen real sobre los ~2-3s observados en vivo (incluyendo, para
    # un usuario Pro, la llamada real a Gemini para la explicación de
    # aprendizaje — la única IA que queda en el flujo).

  @generacion-menu @edge-case @verificado-manual-2026-07-31 @automatizado
  # Automatizado: tests/steps/generacion-menu-edge.steps.ts (FRESCO-463, API-only)
  Escenario: Ya existe un plan para la semana solicitada
    Dado que el usuario ya generó un menú para la semana actual
    Cuando intenta generar de nuevo sin eliminar el plan existente
    Entonces el sistema responde 409 y no crea un plan duplicado

  @onboarding @edge-case @verificado-manual-2026-08-06 @solo-manual
  # @solo-manual (FRESCO-1262): cubierto por pruebas, sin e2e. El 409 se distingue en `components/onboarding/use-generate-meal-plan.test.tsx`, el
  # mensaje informativo en `components/onboarding/onboarding-generate-status.test.tsx` y la salida ("Ver mi menú" en lugar de "Empezar") en
  # `components/onboarding/onboarding-footer.test.tsx`. Llegar al 409 por la interfaz exige repetir el onboarding completo sobre una semana ya generada.
# Cubierto por: components/onboarding/use-generate-meal-plan.test.tsx, components/onboarding/onboarding-generate-status.test.tsx, components/onboarding/onboarding-footer.test.tsx
# Tests: "a week that already has a menu (409) is flagged so the page can offer the way out"; "when a menu already exists the same text is only informational"; "with an existing menu, offers Ver mi menú instead of Empezar"
  Escenario: El 409 de "ya existe un menú" muestra un mensaje accionable en /onboarding
    Dado que el usuario ya generó un menú para la semana actual
    Cuando repite el flujo de onboarding completo para la misma semana
    Entonces ve un mensaje específico ("ya tienes un menú esta semana") con una salida clara a /menu o /calendar
    # FRESCO-104 (arreglado): `components/onboarding/use-generate-meal-plan.ts` distingue el 409, `onboarding-generate-status.tsx` lo
    # dice sin tono de error y `onboarding-footer.tsx` ofrece "Ver mi menú". Antes caía en el mensaje genérico "No pudimos guardar tu
    # perfil... Intenta de nuevo.", engañoso (reintentar nunca funciona) y sin salida.

  @onboarding @edge-case @verificado-manual-2026-08-07 @automatizado
  # Automatizado: tests/steps/onboarding.steps.ts (FRESCO-463)
  Escenario: Recargar la página a mitad del onboarding no borra el progreso ya completado
    Dado que el usuario completó el paso 1 o 2 del onboarding
    Cuando recarga la página antes de llegar al paso 3
    Entonces sus respuestas ya dadas siguen ahí, no vuelve al paso 1 en blanco
    # FRESCO-94 (arreglado 2026-08-07): lib/store/onboarding-store.ts ahora
    # persiste a sessionStorage vía zustand persist; verificado en vivo con
    # Playwright — tras F5 los chips de dieta/alérgenos siguen `pressed`.
    # El store se resetea al generar el menú con éxito para no filtrar
    # respuestas viejas a una futura visita en la misma pestaña.

  @onboarding @edge-case @verificado-manual-2026-08-07 @automatizado
  # Automatizado: tests/steps/onboarding.steps.ts (FRESCO-463)
  Escenario: El campo "Adultos" del hogar respeta un tope superior razonable
    Dado que el usuario está en el paso 3 del onboarding (hogar)
    Cuando escribe un valor muy grande (ej. 999) en "Adultos"
    Entonces el sistema lo rechaza o lo acota a un máximo razonable antes de permitir generar el menú
    # FRESCO-110 (arreglado 2026-08-07): validateHousehold() ahora valida
    # contra HOUSEHOLD_FIELD_MAX=10 (adultos y niños), igual al max=10
    # visual de ambos inputs.

  @onboarding @automatizado
  # Automatizado: tests/steps/onboarding.steps.ts (FRESCO-1225)
  Escenario: El onboarding muestra el objetivo y el nivel como tarjetas y el hogar con botones más y menos
    Dado que el usuario tiene sesión iniciada
    Y no tiene todavía un menú generado para la semana actual
    Cuando elige un objetivo y un nivel de experiencia en las tarjetas del paso 1
    Y sube y baja los adultos y los niños con los botones del paso 3
    Entonces las tarjetas elegidas figuran en el resumen y los botones respetan el mínimo y el máximo del hogar

  @generacion-menu @edge-case @verificado-manual-2026-07-31 @solo-manual
  # @solo-manual (FRESCO-1262): cubierto por `supabase/functions/generate-meal-plan/index.test.ts` ("404 when the profile does not exist"). No es un
  # recorrido de usuario: el onboarding guarda el perfil antes de generar, así que solo se llega a este 404 llamando a la función a mano.
# Cubierto por: supabase/functions/generate-meal-plan/index.test.ts (se comprueba el estado 404 pero no el texto del mensaje)
# Tests: "404 when the profile does not exist"
  Escenario: El perfil de usuario no existe todavía
    Dado que un usuario autenticado nunca completó el onboarding
    Cuando se intenta generar un menú para él
    Entonces el sistema responde 404 "Perfil de usuario no encontrado"

  @generacion-menu @edge-case @verificado-manual-2026-07-31 @solo-manual
  # @solo-manual (FRESCO-1262): cubierto por pruebas, sin e2e. Selección: `supabase/functions/generate-meal-plan/menu-selector.test.ts`.
  # Persistencia, resto de franjas y respuesta sin fallo: `supabase/functions/generate-meal-plan/index.test.ts`, bloque "a tipo with no safe recipe"
  # (recipe_id nulo, las otras 14 franjas con receta de su tipo, un solo aviso). La parte del frontend es el escenario @automatizado
  # "El frontend muestra la franja sin receta".
# Cubierto por: supabase/functions/generate-meal-plan/index.test.ts, supabase/functions/generate-meal-plan/menu-selector.test.ts
# Tests: "the dinners are stored with no recipe, the other 14 slots are delivered and the plan does not fail"; "zero safe recipes for a whole tipo -> that slot is the sentinel everywhere + ONE advertencia naming the franja"
  Escenario: Ninguna receta del catálogo es segura para una franja concreta (AC-4, FR-8.2)
    Dado que ningún ítem del catálogo filtrado cumple una regla absoluta para un día/tipo concreto
    Cuando se genera el menú
    Entonces esa franja se persiste sin receta (recipe_id null), nunca inventada ni forzada
    Y el resto de las 20 franjas se entrega con normalidad
    Y el sistema NUNCA falla la generación completa por esta causa
    # Verificado dos veces: (1) fixture real de DB con recipe_id null + join
    # exacto que usa el frontend; (2) ocurrió naturalmente en una generación
    # real con Gemini durante la verificación del escenario 409 (misma
    # sesión) — el modelo devolvió el sentinel + advertencia sin que se le
    # pidiera a propósito.

  @generacion-menu @edge-case @verificado-manual-2026-07-31 @automatizado
  # Automatizado: tests/steps/entrega-parcial.steps.ts (playwright-bdd,
  # cuenta de test dedicada PRO_USER_EMAIL — fixture sembrado por REST,
  # sin mock; ver el archivo para por qué no usa la cuenta compartida)
  Escenario: El frontend muestra la franja sin receta
    Dado que un menú persistido tiene una franja con recipe_id null
    Cuando el usuario visita /menu o /calendar
    Entonces ve esa franja marcada como "Sin receta", sin crashear
    Y no puede arrastrarla ni marcarla como cocinada/descartada
    # FRESCO-361 (A4-M3): la etiqueta de la franja es neutral ("Sin receta");
    # el motivo (sin receta compatible con tus alergias, o sin variedad
    # suficiente sin repetir plato) lo explica el banner de advertencias.

  # ==========================================================================
  # Seguridad alimentaria — red de tests del filtro de alérgenos (A4-B2)
  # ==========================================================================
  # FRESCO-361: `get_filtered_recipes()` es el ÚNICO punto de enforcement
  # estructural de seguridad alimentaria (ADR-0001, NFR-SEC-3). Estos
  # escenarios trazan un alérgeno declarado desde el perfil hasta el plato y
  # asertan su ausencia. Gateados en CI vía `bun run test:e2e`.

  @seguridad @seguridad-alimentaria @automatizado
  # Automatizado: tests/steps/seguridad-alimentaria.steps.ts
  Escenario: Una receta con un alérgeno declarado nunca llega al menú generado
    Dado que un perfil declara alergia a "gluten" y "lactosa"
    Cuando se genera su menú semanal completo
    Entonces ninguna de las 21 recetas del menú contiene "gluten" ni "lactosa"

  @seguridad @seguridad-alimentaria @automatizado
  # Automatizado: tests/steps/seguridad-alimentaria.steps.ts
  Escenario: Un alérgeno en mayúsculas no puede entrar en el perfil
    Dado que un perfil intenta declarar su alergia como "GLUTEN" en mayúsculas
    Entonces la base de datos lo rechaza porque solo admite el vocabulario en minúsculas

  @seguridad @seguridad-alimentaria @automatizado
  # Automatizado: tests/steps/seguridad-alimentaria.steps.ts
  Escenario: Cada uno de los alérgenos declarables filtra recetas de verdad
    Dado que el catálogo etiqueta recetas con cada alérgeno declarable
    Cuando un perfil declara alergia a cada uno de ellos por separado
    Entonces el catálogo filtrado excluye toda receta que contenga ese alérgeno

  # FRESCO-362 (audit-4 A4-H1 + A4-H2): las otras dos rutas por las que una
  # receta podía entrar en el plan sin pasar por get_filtered_recipes — la
  # sustitución de un plato y la reasignación del menú de una invitada.

  @seguridad @seguridad-alimentaria @automatizado
  # Automatizado: tests/steps/seguridad-alimentaria.steps.ts (FRESCO-362)
  Escenario: La sustitución de un plato rechaza una receta con un alérgeno del perfil
    Dado que un perfil declara alergia a "gluten" y tiene un menú sembrado
    Cuando intenta sustituir un plato por una receta que contiene "gluten"
    Entonces la petición se rechaza con 422 y el plato no cambia

  @seguridad @seguridad-alimentaria @automatizado
  # Automatizado: tests/steps/seguridad-alimentaria.steps.ts (FRESCO-362)
  Escenario: update-recipe-status solo acepta estados de la whitelist
    Dado que un usuario autenticado sin menú
    Cuando envía un estado que no es "cocinada", "descartada" ni "sustituida"
    Entonces la petición se rechaza con 400

  @seguridad @seguridad-alimentaria @automatizado
  # Automatizado: tests/steps/seguridad-alimentaria.steps.ts (FRESCO-362, FRESCO-1157)
  Escenario: Reasignar los datos de una invitada re-filtra el menú contra el perfil destino
    Dado que la cuenta destino declara alergia a "gluten"
    Y una invitada tiene un menú con una receta que contiene "gluten" y otra que no
    Cuando se reasignan los datos de la invitada a la cuenta destino
    Entonces el plato con "gluten" queda quitado dejando un hueco abierto con aviso y el plato sin alérgeno se conserva

  @seguridad @seguridad-alimentaria @onboarding @automatizado
  # Automatizado: tests/steps/aviso-alergenos.steps.ts (FRESCO-1000)
  Escenario: El onboarding avisa de que las cajas de texto libre no filtran recetas
    Dado que el usuario tiene sesión iniciada
    Cuando llega al paso de dieta y alérgenos del onboarding
    Entonces ve el aviso de alérgenos junto a las opciones y la nota de que las cajas de texto libre no filtran
    # A7-LOGIC-08: "celiaca" o "sin cerdo" escritos en esas cajas se guardan pero no filtran; el filtro
    # lo hacen las opciones de arriba. La nota lo dice junto al campo.

  @seguridad @seguridad-alimentaria @automatizado
  # Automatizado: tests/steps/aviso-alergenos.steps.ts (FRESCO-1000)
  Escenario: Inicio recuerda revisar ingredientes y etiquetas si hay una alergia
    Dado que Laura abre Inicio
    Entonces ve el recordatorio de alérgenos en Inicio
    # A7-LAUNCH-03: la promesa es "excluimos lo que cada receta declara", nunca "esto es seguro".

  @seguridad @seguridad-alimentaria @automatizado
  # Automatizado: tests/steps/aviso-alergenos.steps.ts (FRESCO-1000)
  Escenario: La ficha de cada receta recuerda revisar ingredientes y etiquetas
    Dado que Laura está en la Biblioteca de recetas
    Cuando abre una receta del catálogo
    Entonces ve el recordatorio de alérgenos en la ficha de la receta

  # ==========================================================================
  # Modo Invitado y Registro Progresivo (EPIC-FRESCO-16 / EPIC-FRESCO-18)
  # ==========================================================================

  @invitado @verificado-manual-2026-07-31 @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/invitado.steps.ts (FRESCO-353)
  Escenario: Una visitante nueva genera un menú sin crear cuenta
    Dado que una visitante sin cuenta ni sesión visita la landing
    Cuando completa el onboarding de 3 pasos y genera su menú
    Entonces se crea una sesión anónima real (ADR-0003) sin que ella lo note
    Y ve su menú completo de 21 comidas en /menu, sin ningún prompt de registro
    # Confirmado en vivo: JWT decodificado con is_anonymous: true.

  @invitado @seguridad @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/invitado.steps.ts (FRESCO-794). Los textos de las
  # casillas son PROVISIONALES (borrador FRESCO-365, sin validar por el abogado).
  Escenario: Una visitante no puede empezar sin confirmar su edad ni aceptar los términos
    Dado que una visitante sin cuenta ni sesión abre el onboarding
    Cuando pulsa "Probar sin cuenta" sin marcar la edad ni los términos
    Entonces ve el aviso de que debe confirmar su edad y el de que debe aceptar los términos
    Y no se crea ninguna sesión y sigue en la elección de identidad
    Y al marcar las dos casillas puede continuar como invitada

  @invitado @seguridad @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/invitado.steps.ts (FRESCO-1007, A7-API-02). Las
  # filas las escribe `POST /api/consents` (`record_consents`, solo service
  # role, ADR-0040) y el test las lee de la base con el service role. Cubre el
  # camino de invitada, no el alta con correo: ese necesita un buzón real
  # (FRESCO-353) y lo que registra al confirmar es la misma `record_consents`.
  Escenario: Al empezar como invitada quedan registrados su edad, los términos y la privacidad
    Dado que una visitante sin cuenta ni sesión abre el onboarding
    Cuando marca que tiene 14 años o más y acepta los términos y la privacidad, y sigue como invitada
    Entonces quedan registrados sus consentimientos de edad, términos y privacidad en la versión vigente

  @invitado @notificaciones @solo-manual
  # @solo-manual (FRESCO-1265): cubierto por pruebas, sin e2e. `components/menu/push-prompt-banner.test.tsx` (se muestra a una usuaria registrada y
  # nunca a una invitada, promete como mucho un aviso a la semana el domingo (FRESCO-1386), se registra una sola vez, "Ahora no" lo oculta sin suscribir, "Activar" suscribe y registra la concesión, una denegación
  # nativa lo oculta sin ruido, no sale si el navegador ya respondió ni si no acaba de generarse el primer menú) y `lib/push/first-menu-signal.test.ts`
  # (la señal se consume una sola vez, así que recargar no lo resucita). Un e2e no es posible: Chromium headless reporta el permiso en "denied".
  # REESCRITO el 2026-11-24 (FRESCO-1265): la versión anterior decía que lo veía "una visitante sin cuenta ni sesión". Desde FRESCO-779 una sesión
  # anónima no puede guardar una suscripción push y el aviso no se le ofrece nunca; lo ve una usuaria registrada, una sola vez.
# Cubierto por: components/menu/push-prompt-banner.test.tsx, lib/push/first-menu-signal.test.ts
# Tests: "a registered user sees the nudge right after the first menu"; "the nudge promises at most one notice a week, on Sunday, only when next week is not planned"; "a guest never sees it"; ""Ahora no" hides it and subscribes to nothing"; ""Activar" subscribes, records the grant and hides the banner"; "it stays hidden when no first menu was just generated"; "markFirstMenuGenerated then consumeFirstMenuSignal returns true exactly once"
  Escenario: Tras generar su primer menú, a una usuaria registrada se le pide permiso de notificaciones push en un momento de valor
    Dado que una usuaria registrada completa el onboarding y genera su primer menú
    Cuando llega a /menu
    Entonces ve una sola vez el aviso "Te avisamos como mucho una vez a la semana, el domingo por la tarde, si aún no has planificado tu menú de la semana siguiente."
    Y "Activar" lanza el permiso nativo del navegador; "Ahora no" lo descarta sin que vuelva a aparecer
    Y una invitada con sesión anónima nunca lo ve, porque no puede guardar una suscripción push
    # FRESCO-372 (A4-H15): el único opt-in vivía enterrado en /profile (0
    # suscripciones a la fecha). NO @automatizado: el aviso está gateado por
    # `Notification.permission === 'default'`, y Chromium headless (CI)
    # reporta 'denied' por defecto — igual que el PushNotificationsToggle de
    # /profile (FRESCO-241), que tampoco se automatiza. Verificado en vivo
    # con playwright-cli headed: aparece tras la 1ª generación, "Ahora no" lo
    # cierra, un reload no lo resucita (señal sessionStorage one-shot).

  @registro-progresivo @verificado-manual-2026-07-31 @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/registro-progresivo-edge.steps.ts
  Escenario: La invitada ve una invitación a guardar su menú
    Dado que una invitada con sesión anónima tiene un menú ya generado
    Cuando permanece en /menu
    Entonces ve un banner "Crea una cuenta para no perder este menú"
    Y un enlace a /signup

  @registro-progresivo @verificado-manual-2026-11-25 @solo-manual
  # FRESCO-353: NO automatizado — la conversión es un flujo de 2 pasos con
  # verificación de código OTP de 6 dígitos (FRESCO-89); el camino feliz
  # completo necesita un inbox real. Queda manual.
  # FRESCO-89 (arreglado 2026-08-07): la conversión ahora es un flujo de dos
  # pasos — updateUser({ email }) primero, luego (tras verificar el código de
  # 6 dígitos enviado al correo) verifyOtp() + updateUser({ password }). Es
  # el patrón que los docs oficiales de Supabase documentan para "Convert an
  # anonymous user to a permanent user"; el proyecto tiene secure email
  # change activado, así que el password no puede aplicarse hasta que el
  # email quede verificado. Verificado en vivo con Playwright contra el
  # proyecto real de Supabase: la pantalla "Revisa tu correo" aparece tras el
  # paso 1, un código erróneo muestra el error traducido correctamente. El
  # último tramo del camino feliz (código real → password seteado → login
  # sobrevive a perder la sesión anónima) no se pudo verificar de punta a
  # punta en esta sesión por falta de acceso a un inbox real — pendiente de
  # una pasada de QA manual con una cuenta de correo real.
  # @solo-manual (FRESCO-1260): la conversión exige el código OTP de 6 dígitos real y no hay fixture de bandeja de correo en tests/ (mismo bloqueo que los escenarios de conversión de abajo).
  Escenario: La invitada convierte su sesión anónima en una cuenta real
    Dado que una invitada con sesión anónima y un email nuevo rellena email y contraseña en /signup
    Cuando confirma el formulario y verifica el código de 6 dígitos enviado a su correo
    Entonces su sesión anónima se actualiza a una cuenta real (mismo user_id)
    Y conserva el menú que ya había generado como invitada
    # Verificado en local el 2026-11-25 (FRESCO-1289, excepción autorizada por el
    # dueño). Pila local con tres ajustes temporales de supabase/config.toml, ya
    # revertidos: correo local encendido, confirmaciones de email exigidas (sin ellas
    # el cambio se aplica al instante y no reproduce producción) y la plantilla
    # supabase/templates/email_change.html, que es la que lleva el código. Recorrido
    # real de invitada: onboarding como invitada, menú generado, banner, /signup,
    # correo recibido en la bandeja local con el código de 6 dígitos y código
    # verificado. Resultado: aterriza en /menu, el mismo user_id pasa de
    # is_anonymous true a false con el email puesto y sin cambio pendiente, y
    # conserva su menú (1 plan). NO se probó la entrega por el SMTP del proyecto
    # alojado ni Turnstile.

  @registro-progresivo @edge-case @verificado-manual-2026-11-25 @solo-manual
  # @solo-manual (FRESCO-1260): es el mismo flujo de conversión (594): necesita el código OTP real y no hay fixture de bandeja de correo en tests/.
  Escenario: La conversión de invitada a cuenta real no sobrevive a perder la sesión anónima original
    Dado que una invitada generó un menú y "creó su cuenta" en /signup con un email nuevo
    Cuando limpia cookies/localStorage (simula cerrar el navegador o cambiar de dispositivo) e intenta loguearse con esas mismas credenciales
    Entonces el login debería funcionar siempre, porque "crear cuenta" implica que quedó guardada de verdad
    # Verificado en local el 2026-11-25 (FRESCO-1289, mismas condiciones que el
    # escenario de arriba): tras la conversión se borraron cookies, localStorage y
    # sessionStorage; /login se quedó sin sesión y, con el mismo email y la misma
    # contraseña, entró a /menu con su menú (sin estado vacío y ya no como
    # invitada). El mismo usuario ganó una sesión nueva en auth.sessions.
    # FRESCO-89 (arreglado 2026-08-07): root cause era `client.auth.
    # updateUser({email, password})` en una sola llamada — con secure email
    # change activado, Supabase solo encola el cambio (doble opt-in) y nunca
    # lo aplica sin verificación. Fix: `app/signup/page.tsx` ahora separa
    # `updateUser({ email })` del `updateUser({ password })`, con una
    # pantalla intermedia de verificación por OTP (`handleVerifyOtp`) entre
    # ambos. Ver el escenario de arriba para el detalle de lo verificado en
    # vivo y lo pendiente de QA manual.

  @registro-progresivo @edge-case @verificado-manual-2026-08-08 @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/registro-progresivo-edge.steps.ts (FRESCO-463)
  Escenario: Una password débil se rechaza antes de gastar el roundtrip de OTP
    Dado que una invitada rellena /signup con un email nuevo y una password demasiado corta
    Cuando confirma el formulario
    Entonces se rechaza de inmediato, sin llegar a la pantalla de OTP
    # FRESCO-123 (arreglado 2026-08-08): app/signup/page.tsx no validaba la
    # password client-side — una invitada gastaba todo el roundtrip real de
    # email (esperar código, copiarlo) para recién ahí enterarse de que su
    # password de 3 caracteres se rechazaba. Fix: minLength=6 en el input +
    # chequeo JS con el mismo mensaje que usa weak_password de Supabase.
    # Verificado en vivo: password "123" nunca llega a "Revisa tu correo";
    # password válida sigue llegando normalmente (sin regresión).

  @registro-progresivo @edge-case @verificado-manual-2026-08-08 @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/registro-progresivo-edge.steps.ts (FRESCO-463,
  # route-mock del PATCH /auth/v1/user para llegar a la pantalla OTP sin email real)
  Escenario: El botón de confirmar código OTP solo se habilita con los 6 dígitos completos
    Dado que la invitada está en la pantalla de OTP
    Cuando escribe menos de 6 dígitos
    Entonces el botón "Confirmar código" permanece deshabilitado
    Y al completar los 6 dígitos el botón se habilita
    # FRESCO-126 (arreglado 2026-08-08): el gate solo chequeaba !otpCode
    # (truthy), dejaba enviar con 2 dígitos — el servidor siempre rechaza
    # pero era una request desperdiciada (el error ya se mostraba bien
    # traducido, sin fuga de error crudo). Fix: gate por
    # otpCode.length === 6 + maxLength/pattern en el input.

  @registro-progresivo @edge-case @solo-manual
  # @solo-manual (FRESCO-399 / A4-L14): NO automatizable con la infra de test
  # actual — no hay fixture que lea un inbox real para el OTP. Verificado en
  # vivo (dos veces, con PRE_USER_EMAIL y con la llamada updateUser({email,
  # password}) original combinada) que Supabase encola el cambio con 200 sin
  # error — incluso cuando el email de destino ya pertenece a otra cuenta
  # confirmada — el mismo comportamiento anti-enumeración que este archivo ya
  # documenta para el signUp() normal. El conflicto real (`email_exists`)
  # solo puede surgir en `handleVerifyOtp` (verifyOtp() o el updateUser({
  # password }) posterior), que ahora lo captura y muestra esta misma
  # pantalla — pero confirmarlo de punta a punta requiere el código de 6
  # dígitos real, y no hay ningún fixture en `tests/` que lea un inbox real
  # (ni siquiera para PRO_USER_EMAIL). Pendiente de QA manual con
  # inbox real.
# Cubierto por: components/signup/use-signup-otp.test.tsx, components/signup/use-signup-submit.test.tsx, components/signup/signup-email-conflict.test.tsx
# Tests: "an email that belongs to another account is a conflict, not a code error"; "an email conflict surfacing when the password is set is also flagged as a conflict"; "flags an email that belongs to another account"; "explains the conflict and offers the manual login"; "the button is enabled with a password and a ready captcha"
  Escenario: El email de conversión ya pertenece a una cuenta real distinta
    Dado que una invitada intenta convertir su sesión con un email ya registrado
    Cuando confirma el formulario de /signup y verifica el código de 6 dígitos
    Entonces ve un mensaje claro explicando el conflicto
    Y se le ofrece continuar con la cuenta existente ingresando su contraseña

  @registro-progresivo @edge-case @solo-manual
  # @solo-manual (FRESCO-399 / A4-L14). Depende de alcanzar la pantalla de
  # conflicto de arriba — mismo bloqueo (OTP real, sin fixture de inbox):
  # requiere el código de 6 dígitos real de PRO_USER_EMAIL, sin fixture
  # de lectura de inbox en tests/. El mecanismo de reasignación en sí
  # (`handleReassign`, `reassign_guest_data()`) no se tocó en FRESCO-89 y
  # sigue siendo el mismo verificado de punta a punta el 2026-07-31 — lo que
  # cambió es solo cómo se llega a esta pantalla.
# Cubierto por: components/signup/use-signup-reassign.test.tsx, supabase/functions/reassign-guest-data/index.test.ts, tests/db/reassign-guest-data-filters.test.ts (que la cuenta real conserve su plan se cumple por construcción y ningún test lo afirma)
# Tests: "proves ownership, moves the guest data, adopts the real session and returns her to the menu"; "200 { reassigned: true, slots_quitados: 0 } and cleans up the orphaned guest identity"; "slots failing the target diet, dislikes, activity or allergens are neutralized; a safe one is kept"
  Escenario: La invitada resuelve el conflicto con la contraseña correcta de la cuenta existente
    Dado que la invitada ve el conflicto de email y conoce la contraseña de esa cuenta
    Cuando la ingresa y confirma
    Entonces sus datos de invitada (menú, perfil) se reasignan a la cuenta real
    Y su sesión anónima y perfil huérfano se eliminan
    Y la cuenta real conserva exactamente su plan original, sin duplicarse
    Y es redirigida a /menu como la cuenta real
    # Verificado de punta a punta con casos reales el 2026-07-31, cuando
    # todavía se llegaba a esta pantalla sin pasar por OTP (ver nota arriba).

  @registro-progresivo @edge-case @solo-manual
  # @solo-manual (FRESCO-399 / A4-L14): mismo bloqueo que los dos escenarios
  # anteriores (OTP real, sin fixture de inbox).
# Cubierto por: components/signup/use-signup-reassign.test.tsx
# Tests: "a wrong password shows the translated error and moves nothing"
  Escenario: La invitada ingresa una contraseña incorrecta al intentar reasignar
    Dado que la invitada ve el conflicto de email
    Cuando ingresa una contraseña incorrecta para esa cuenta
    Entonces ve un error claro
    Y no se mueve ni se modifica ningún dato

  @invitado @edge-case @verificado-manual-2026-08-07 @solo-manual
  # @solo-manual (FRESCO-1265): cubierto por pruebas, sin e2e. Que la invitada pasa por el diálogo y que no se cierra sesión hasta confirmar, mientras
  # que una cuenta registrada sale directa: `components/layout/sidebar-account.test.tsx` (y `components/profile/danger-zone.test.tsx` desde /profile).
  # Lo que el diálogo DICE (que se pierde el menú generado, sin forma de recuperarlo, y que hay que crear una cuenta para conservarlo):
  # `components/layout/guest-logout-dialog.test.tsx`, nuevo en esta card. Crear una invitada con perfil exige una generación real de menú, y el job
  # test:e2e va cerca de su aviso de presupuesto (ADR-0018).
# Cubierto por: components/layout/sidebar-account.test.tsx, components/layout/guest-logout-dialog.test.tsx
# Tests: "a guest is routed through the confirmation dialog instead of logging out immediately"; "a non-guest calls the logout flow directly"; "says the generated menu is lost, with no way to get it back"; "names the guest case, not a plain logout"
  Escenario: Cerrar sesión como invitada advierte antes de borrar el menú generado
    Dado que una invitada generó un menú y tiene sesión anónima activa
    Cuando toca "Cerrar sesión" en el sidebar
    Entonces se le advierte específicamente que va a perder el menú generado, distinto del logout normal de una cuenta real
    # FRESCO-90 (arreglado 2026-08-07): nuevo guest-logout-dialog.tsx,
    # gateado por user.is_anonymous threaded desde app/(app)/layout.tsx.
    # Verificado en vivo: invitada con menú → click logout → diálogo, no
    # redirige hasta confirmar; cuenta real → logout directo sin diálogo,
    # comportamiento preexistente intacto.

  @invitado @edge-case @solo-manual
  # Solo manual (FRESCO-882): crear una invitada con perfil exige una generación real de
  # menú (hasta 200 s) y el job test:e2e ya está en su early-warning (ADR-0018). La lógica
  # (invitada ve el aviso, cuenta registrada sale directa, confirmar cierra sesión) está
  # cubierta por components/profile/danger-zone.test.tsx. Re-comprobar si el setup de una
  # invitada con perfil deja de depender de Gemini.
# Cubierto por: components/profile/danger-zone.test.tsx
# Tests: "a guest sees the data-loss warning first and nothing is signed out yet"; "a guest who confirms the warning is then signed out"; "a registered account signs out directly, without the guest warning"; "is not hidden below md, where it is the only way out"
  Escenario: Cerrar sesión como invitada desde /profile en móvil advierte antes de borrar el menú generado
    Dado que una invitada generó un menú y tiene sesión anónima activa
    Cuando pulsa "Salir" en /profile a 360 px
    Entonces se le advierte que va a perder el menú generado y sigue en /profile hasta que confirma

  # ==========================================================================
  # Panel de Inicio — saludo personalizado (EPIC-FRESCO-54 / STORY-FRESCO-55)
  # ==========================================================================

  @panel-inicio @verificado-manual-2026-08-02 @automatizado
  # Automatizado: tests/steps/panel-inicio.steps.ts (FRESCO-355)
  Escenario: El saludo de Inicio muestra el nombre real cuando el perfil lo tiene guardado
    Dado que el usuario guardó su nombre en /profile
    Cuando abre /menu (Inicio)
    Entonces ve el saludo con su nombre real ("¡Hola, <nombre>!")

  @panel-inicio @edge-case @verificado-manual-2026-08-02 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/menu/menu-header.test.tsx
# Tests: "without a name, links to the "Tu nombre" field on /profile"
  Escenario: El saludo de Inicio cae a un mensaje genérico cuando el nombre no está cargado
    Dado que el usuario no tiene un nombre guardado en su perfil
    Cuando abre /menu (Inicio)
    Entonces ve un saludo genérico ("¡Hola!"), sin espacio en blanco ni error
    # Verificado en vivo por la vía de sesión invitada/anónima (ADR-0003):
    # sin nombre guardado, /menu renderiza el saludo genérico sin fallo.

  @panel-inicio @verificado-manual-2026-08-06 @automatizado
  # Automatizado: tests/steps/panel-inicio.steps.ts (FRESCO-355)
  Escenario: Los iconos de favoritos y notificaciones de Inicio navegan a sus pantallas reales
    Dado que el usuario está en /menu (Inicio)
    Cuando toca el icono de favoritos o el de notificaciones de la cabecera
    Entonces es llevado a /favorites o /notifications respectivamente
    # ACTUALIZADO 2026-08-06: este escenario decía "son solo decorativos" —
    # ya no es cierto, ambos son `<Link>` reales (app/(app)/menu/page.tsx).
    # Mismos iconos también corregidos de tamaño/grosor esta sesión
    # (FRESCO-85/86/87: 22px + stroke-width 3, antes 17.6px/20px con trazo
    # de 2px que leía "pálido" — el fix real necesitó un `safelist` en
    # tailwind.config.ts porque Tailwind purgaba la clase `lucide`, inyectada
    # en runtime por la librería, invisible al escaneo estático de content).

  @panel-inicio @edge-case @verificado-manual-2026-08-07 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/layout/sidebar-account.test.tsx
# Tests: "a guest without email gets no email line, only name and plan"
  Escenario: El sidebar no deja una línea en blanco ni muestra "Invitada" para una invitada sin email
    Dado que una invitada con sesión anónima genera un menú
    Cuando mira el pie de la barra lateral (desktop)
    Entonces ve su nombre y su plan, sin línea de email vacía y sin el texto "Invitada" bajo el nombre
    # Reescrito 2026-11-25 (FRESCO-1289): FRESCO-849 rehízo el pie del sidebar y la línea de email desaparece cuando no hay email (ya no hay placeholder "Invitada" de FRESCO-111).
    # FRESCO-111 (arreglado 2026-08-07): sidebar-account.tsx ahora usa
    # {email || 'Invitada'}, mismo fallback que profile/page.tsx.
    # Verificado en vivo: "Invitada" visible en el sidebar de una invitada.

  @panel-inicio @edge-case @verificado-manual-2026-08-07 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/menu/horizontal-scroll-row.test.tsx (el botón cargar más ya no existe en Inicio y las flechas se comprueban por su etiqueta)
# Tests: "at the start only the forward arrow shows"; "scrolling into the middle shows both arrows"
  Escenario: "Ver más recetas" del scroll horizontal y "cargar más" de la lista tienen nombres accesibles distintos
    Dado que Laura está en la sección "Últimas recetas añadidas" de Inicio
    Cuando un lector de pantalla anuncia la flecha de scroll y el botón de cargar más
    Entonces cada control anuncia una acción distinta y reconocible
    # FRESCO-112 (arreglado 2026-08-07): re-investigado en vivo — el "botón
    # de cargar más" descrito no existe en el código actual (única fuente:
    # el link "Ver todas", que ya tenía nombre distinto). El único control
    # real con "Ver más recetas" era la flecha derecha del carrusel
    # (horizontal-scroll-row.tsx), renombrada a "Ver recetas siguientes"
    # por claridad/simetría con "Ver recetas anteriores".

  @panel-inicio @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/panel-inicio.steps.ts (FRESCO-355)
  Escenario: Desde Inicio se llega al plan semanal por la navegación, sin tarjeta de sugerencia
    Dado que el usuario está en /menu (Inicio)
    Cuando toca "Calendario" en la navegación
    Entonces es llevado directamente a /calendar
    # Reescrito 2026-12-01 (FRESCO-1341): se retira la tarjeta "Ver mi plan semanal" (FRESCO-56).

  @panel-inicio @edge-case @verificado-manual-2026-08-03 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/menu/menu-no-plan-view.test.tsx
# Tests: "leads with the empty state and the generate button"
  Escenario: Sin menú generado, Inicio muestra el estado vacío con su botón de generar
    Dado que el usuario no tiene un menú generado para esta semana
    Cuando abre /menu (Inicio)
    Entonces ve el estado vacío con su botón de generar
    # Reescrito 2026-12-01 (FRESCO-1341): la tarjeta de sugerencia ya no existe en ningún estado.
    # Reescrito 2026-11-25 (FRESCO-1289): FRESCO-297 invirtió el comportamiento; sin menú el banner implica un plan que retomar, así que solo se muestra en Inicio con plan.

  @panel-inicio @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/panel-inicio.steps.ts (FRESCO-355)
  Escenario: Inicio muestra el número real de recetas disponibles para el perfil del usuario
    Dado que el usuario tiene alérgenos e ingredientes marcados en su perfil
    Cuando abre /menu (Inicio)
    Entonces ve el número de recetas disponibles que respetan esas restricciones

  @panel-inicio @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/panel-inicio.steps.ts (FRESCO-355)
  Escenario: Tocar la card de recetas disponibles lleva al catálogo
    Dado que el usuario ve la card de recetas disponibles en Inicio
    Cuando toca la card
    Entonces es llevado a la pantalla de Recetas

  @panel-inicio @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/panel-inicio.steps.ts (FRESCO-355)
  Escenario: Inicio muestra una única estimación de gasto semanal, sin cifras fijas
    Dado que Laura abre Inicio
    Cuando mira las cards de estimación
    Entonces ve una única estimación de gasto semanal, calculada a partir de su menú, y ninguna cifra fija de ahorro ni de tiempo
    # FRESCO-792 (audit-6 A6-P5): las tarjetas "Ahorro orientativo" (~15€) y
    # "Tiempo recuperado" (~3h) eran placeholders sin fuente iguales para todos
    # los usuarios y se retiraron. Sin menú no se muestra ninguna cifra.

  @panel-inicio @automatizado
  # Automatizado: tests/steps/panel-inicio.steps.ts (FRESCO-1340)
  Escenario: El aviso de presupuesto se puede cerrar y queda en un icono de información
    Dado que el usuario tiene un menú que supera su presupuesto semanal
    Cuando cierra el aviso de presupuesto en Inicio y recarga
    Entonces no vuelve el aviso y un icono de información junto al gasto enseña el mensaje

  @panel-inicio @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/panel-inicio.steps.ts (FRESCO-355)
  Escenario: Inicio muestra las últimas recetas añadidas al catálogo, dentro del perfil del usuario
    Dado que Laura abre Inicio
    Cuando mira la sección de últimas recetas
    Entonces ve las recetas agregadas más recientemente al catálogo, dentro de las que puede comer según su perfil

  @panel-inicio @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/panel-inicio.steps.ts (FRESCO-355)
  Escenario: Tocar "Ver todas" en últimas recetas lleva al catálogo
    Dado que Laura ve la sección de últimas recetas en Inicio
    Cuando toca "Ver todas"
    Entonces es llevada a la pantalla de Recetas

  # ==========================================================================
  # Control del Menú Semanal (EPIC-FRESCO-60 / STORY-FRESCO-61/62/63)
  # ==========================================================================

  @calendario @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/calendario-semana.steps.ts (FRESCO-352)
  Escenario: Ver la semana siguiente desde el Calendario
    Dado que el usuario está en /calendar viendo la semana actual
    Cuando toca el control de semana siguiente
    Entonces ve el menú de la semana siguiente si existe, o el estado vacío si todavía no se generó ninguno

  @calendario @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/calendario-semana.steps.ts (FRESCO-352)
  Escenario: Ver la semana anterior desde el Calendario
    Dado que el usuario está en /calendar viendo la semana actual
    Cuando toca el control de semana anterior
    Entonces ve el menú de la semana anterior si existe, o el estado vacío si nunca se generó uno para esa semana

  @calendario @edge-case @verificado-manual-2026-08-07 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: lib/date/iso-week.test.ts
# Tests: "a week crossing a month boundary shows both months (FRESCO-109)"; "a week crossing a year boundary shows both months"
  Escenario: La etiqueta de semana distingue los meses cuando la semana cruza de mes
    Dado que el usuario navega a una semana que empieza en un mes y termina en el siguiente (ej. 27 jul – 2 ago)
    Cuando mira la etiqueta de semana
    Entonces queda claro a qué mes pertenece cada extremo
    # FRESCO-109 (arreglado 2026-08-07): nueva formatWeekRangeLabel() en
    # lib/date/iso-week.ts muestra ambos meses cuando difieren. Verificado
    # en vivo: semana 2026-W31 muestra "27 jul – 2 ago".

  @calendario @edge-case @verificado-manual-2026-08-06 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: tests/steps/calendario.steps.ts (el paso del escenario e2e "El calendario no desborda horizontalmente" comprueba el botón a 360 y 768 px)
# Tests: "el botón de eliminar semana queda dentro de la pantalla"
  Escenario: El botón de eliminar semana es alcanzable en mobile
    Dado que el usuario tiene un menú generado, viewport 375px
    Cuando busca el botón de eliminar semana en el header de /calendar
    Entonces está visible y alcanzable sin scroll horizontal accidental
    # FRESCO-105 (MAJOR, sin fix todavía): el botón de papelera queda casi
    # totalmente fuera del viewport (x: 374.6 sobre 375px de ancho), y
    # document.body.scrollWidth (411px) supera window.innerWidth (375px) —
    # la página gana 36px de scroll horizontal no deseado. En la práctica,
    # "eliminar semana" es inalcanzable en mobile sin ese scroll accidental.

  @calendario @edge-case @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/calendario-semana.steps.ts (FRESCO-463)
  Escenario: Un parámetro de semana inválido en la URL cae a la semana actual
    Dado que el usuario visita /calendar con un valor de semana mal formado en la URL
    Cuando /calendar termina de cargar
    Entonces ve la semana actual, sin ningún error

  @calendario @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/calendario-semana.steps.ts (FRESCO-352)
  Escenario: El usuario elimina el menú de la semana que está viendo
    Dado que el usuario ve un menú generado para la semana actual
    Cuando toca el botón de eliminar
    Entonces el menú completo de esa semana desaparece y ve el mismo estado vacío que si nunca hubiera generado uno

  @calendario @edge-case @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/calendario-semana.steps.ts (FRESCO-463)
  Escenario: No hay opción de eliminar cuando no hay menú generado
    Dado que el usuario está viendo una semana sin menú generado todavía
    Cuando mira los controles disponibles
    Entonces no se le ofrece la opción de eliminar

  @calendario @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/calendario-semana.steps.ts (FRESCO-352)
  Escenario: Generar un menú nuevo directamente desde el Calendario
    Dado que el usuario está viendo una semana sin menú generado todavía
    Cuando toca "Generar mi menú"
    Entonces recibe un menú semanal completo para esa semana sin salir de /calendar

  @calendario @edge-case @automatizado
  # Automatizado: tests/steps/calendario-semana.steps.ts (FRESCO-321 ratchet,
  # último escenario @pendiente del proyecto). seedFullWeekMenu → /calendar →
  # generate_week_button count 0 + delete_week_button visible. Verificado
  # estructuralmente en app/(app)/calendar/page.tsx: GenerateWeekButton solo
  # se monta en la rama !plan.
  Escenario: No se puede generar sobre una semana que ya tiene menú
    Dado que el usuario está viendo una semana que ya tiene un menú generado
    Cuando mira los controles disponibles
    Entonces no puede generar uno nuevo directamente — primero tiene que eliminar el existente

  # ==========================================================================
  # Calendario editable (EPIC-FRESCO-10 / STORY-FRESCO-11)
  # ==========================================================================

  @calendario @verificado-manual-2026-07-29 @automatizado
  # Automatizado: tests/steps/calendario-reordenar.steps.ts (FRESCO-352)
  Escenario: El usuario reordena su menú arrastrando un plato a otro hueco
    Dado que el usuario tiene un menú generado con los 21 huecos llenos
    Cuando arrastra el plato de un día/tipo a otro hueco distinto
    Entonces ambos huecos intercambian su receta inmediatamente en pantalla
    Y el cambio queda persistido en base de datos sin acción adicional

  @calendario @verificado-manual-2026-07-29 @automatizado
  # Automatizado: tests/steps/calendario-reordenar.steps.ts (FRESCO-352)
  Escenario: El orden reordenado sobrevive a recargar la página
    Dado que el usuario reordenó su menú previamente
    Cuando recarga /calendar
    Entonces ve el menú en el orden que dejó, no el orden original generado

  @calendario @edge-case @verificado-manual-2026-07-31 @solo-manual
  # @solo-manual (FRESCO-1263): cubierto por pruebas, sin e2e. `components/calendar/use-calendar-drag-drop.test.tsx` cubre las dos ramas del
  # fallo: el rechazo del RPC (`MealPlanError`, "el menú cambió mientras tanto") y el error de red. En las dos la rejilla vuelve a su posición,
  # los huecos dejan de estar pendientes y sale un mensaje de que el nuevo orden no se guardó. Un e2e exigiría romper la red a mitad de un
  # arrastre, y el job test:e2e va cerca de su aviso de presupuesto (ADR-0018).
# Cubierto por: components/calendar/use-calendar-drag-drop.test.tsx
# Tests: "a rejected save puts the grid back and says the menu changed under the user"; "a network failure puts the grid back and asks the user to check the connection"
  Escenario: El intercambio falla por error de red o de base de datos
    Dado que el usuario arrastra un plato a otro hueco
    Cuando el guardado del nuevo orden falla
    Entonces el plato vuelve visualmente a su posición original
    Y ve un mensaje claro de que el cambio no se guardó

  @calendario @edge-case @verificado-manual-2026-07-29 @solo-manual
  # @solo-manual (FRESCO-1263): cubierto por `tests/db/own-menu-readable.test.ts`, contra la base real: un usuario normal, con su propio JWT, lee su
  # plan con las recetas embebidas con el mismo select que usa el calendario (`lib/api/meal-plan.ts`). Comprobado que falla si la policy de
  # `recipes` vuelve a dejar entrar solo al rol anon. No es un recorrido de Playwright, y el job test:e2e va cerca de su aviso de presupuesto (ADR-0018).
# Cubierto por: tests/db/own-menu-readable.test.ts
# Tests: "the menu comes back with its slots and the recipe behind each one, as the calendar reads it"; "the recipes themselves are readable with the user token, without any join"
  Escenario: Un usuario autenticado puede leer de vuelta su propio menú generado
    Dado que un usuario generó un menú y tiene su propia sesión (no admin)
    Cuando visita /menu o /calendar
    Entonces puede leer sus propias recetas asociadas sin error de permisos
    # Regresión real: la policy RLS de "recipes" solo permitía rol anon;
    # corregida 2026-07-29 (migración allow_authenticated_read_recipes).

  @calendario @edge-case @verificado-manual-2026-08-01 @automatizado
  # Automatizado: tests/steps/calendario.steps.ts
  Escenario: El sistema rechaza un intercambio entre franjas de tipo distinto
    Dado que el usuario tiene un menú semanal generado con los 21 huecos llenos
    Cuando arrastra el plato de una comida sobre el hueco de una cena
    Entonces el intercambio no se realiza
    Y ambos huecos conservan su receta y su franja originales
    # Bug real encontrado por el usuario en vivo (screenshot, 2026-08-01):
    # arrastrar un desayuno a la franja de cena lo dejaba ahí, relabeled
    # "cena", sin ningún chequeo de tipo_plato ni en el cliente ni en
    # swap_meal_plan_slots() (SQL). Corregido en ambas capas: la función SQL
    # ahora rechaza (`raise exception`) un swap entre tipos distintos
    # (migración 20260801000000), y el cliente deshabilita como drop target
    # cualquier franja de tipo distinto — el drag inválido ni siquiera
    # arranca.
    # Fuente cambiada de desayuno a comida (2026-08-14): FRESCO-159 quitó el
    # handle de arrastre de desayuno por completo (ya no es un origen de
    # drag posible en absoluto), así que ya no sirve para probar el rechazo
    # de tipo distinto — comida→cena preserva el mismo chequeo real
    # (tipo_plato distinto), con un origen que sigue siendo arrastrable.

  @calendario @verificado-manual-2026-08-26 @automatizado
  # Automatizado: tests/steps/calendario.steps.ts
  Escenario: El grid del calendario pagina día a día con flechas, no con scroll horizontal
    Dado que el usuario tiene un menú semanal generado con los 21 huecos llenos
    Cuando pulsa la flecha de día siguiente
    Entonces el grid muestra días más allá del lunes
    # FRESCO-271 — reemplaza el escenario de scroll táctil (FRESCO-170/
    # FRESCO-222): tercera vez que se reportaba el mismo síntoma (la columna
    # DESAYUNO/COMIDA/CENA "se movía" durante el scroll) porque cada fix
    # anterior solo resincronizaba la etiqueta contra un scrollLeft que
    # seguía cambiando. FRESCO-271 quita el scroll horizontal del todo — el
    # grid pagina de a un día por click de flecha, la etiqueta nunca vive
    # dentro de nada que se mueva. Ya no hace falta touch real ni contexto
    # mobile-emulado para probarlo.

  @calendario @mobile @tablet @automatizado
  # Automatizado: tests/steps/calendario.steps.ts
  Escenario: El calendario no desborda horizontalmente en móvil ni en tableta
    Dado que el usuario tiene un menú semanal generado con los 21 huecos llenos
    Entonces la página no tiene scroll horizontal
    Y el botón de eliminar semana queda dentro de la pantalla
    # FRESCO-786 — a 768 px la barra lateral deja ~442 px de contenido y el
    # grid pedía 2 columnas de 15rem (593 px): la página crecía a 884 px y la
    # flecha de día siguiente pisaba la cabecera. El número de días visibles
    # ahora sale del ancho del contenedor, no del de la ventana.

  @calendario @edge-case @verificado-manual-2026-07-31 @solo-manual
  # @solo-manual (FRESCO-1263): cubierto por `components/calendar/use-calendar-drag-drop.test.tsx`: "a slot that is already being saved cannot be
  # dragged again" (no hay segunda llamada) y "marks both slots as pending while the save is in flight". La guarda es el conjunto de huecos
  # pendientes del hook. Un e2e exigiría retrasar el RPC en el servidor, y el job test:e2e va cerca de su aviso de presupuesto (ADR-0018).
# Cubierto por: components/calendar/use-calendar-drag-drop.test.tsx
# Tests: "a slot that is already being saved cannot be dragged again"; "marks both slots as pending while the save is in flight"
  Escenario: Dos arrastres simultáneos sobre huecos que se solapan
    Dado que un primer intercambio todavía no ha terminado de guardarse
    Cuando el usuario arrastra de nuevo uno de esos dos huecos
    Entonces el segundo arrastre se bloquea hasta que el primero resuelve
    # Verificado con RPC mockeada con delay artificial + dos arrastres
    # solapados: solo 1 llamada de red disparada, el segundo arrastre nunca
    # llegó a la red (bloqueado por pendingSlots antes del fetch).

  # ==========================================================================
  # Aprendizaje Cocinado/Descartado (EPIC-FRESCO-14 / STORY-FRESCO-15)
  # ==========================================================================

  @aprendizaje @verificado-manual-2026-07-31 @automatizado
  # Automatizado: tests/steps/aprendizaje.steps.ts (playwright-bdd, backend real)
  # FRESCO-329: sacado de @smoke. La cadena que ejecuta este escenario (reseed
  # del plan de la semana + login + navegación a /calendar + marca + escritura
  # update-recipe-status + render del badge) tarda >20s o falla en silencio
  # contra infra recién publicada — falló 2/2 en las primeras corridas reales
  # post-deploy. Sigue en @automatizado (corre en test:e2e contra infra caliente).
  Escenario: Marcar un plato como cocinado
    Dado que el usuario tiene un menú semanal generado con un plato en estado pendiente
    Cuando marca ese plato como cocinado
    Entonces el plato se muestra como cocinado
    Y no puede volver a cambiar el estado de ese mismo plato

  @aprendizaje @verificado-manual-2026-07-31 @automatizado
  # Automatizado: tests/steps/aprendizaje.steps.ts (playwright-bdd, backend real)
  Escenario: Marcar un plato como descartado
    Dado que el usuario tiene un menú semanal generado con un plato en estado pendiente
    Cuando marca ese plato como descartado
    Entonces el plato se muestra como descartado
    Y no puede volver a cambiar el estado de ese mismo plato

  @aprendizaje @edge-case @verificado-manual-2026-07-31 @automatizado
  # Automatizado: tests/steps/aprendizaje.steps.ts (playwright-bdd, backend real)
  Escenario: Intentar cambiar el estado de un plato ya marcado
    Dado que el usuario ya marcó un plato como cocinado o descartado
    Cuando recarga la página y observa ese mismo plato
    Entonces no ve ningún control para volver a marcarlo
    Y el plato queda fijado en su estado actual

  @aprendizaje @verificado-manual-2026-09-01 @automatizado
  # Automatizado: tests/steps/aprendizaje.steps.ts (playwright-bdd, backend real)
  # FRESCO-373 (A4-M27): la marca es la única interacción de la que depende
  # el tier de pago. Ahora tiene ventana de deshacer de 5s (snackbar) antes
  # de escribir en el backend, y el objetivo táctil pasa a >= 44px.
  Escenario: Deshacer un marcado dentro de la ventana de 5 segundos
    Dado que el usuario tiene un menú semanal generado con un plato en estado pendiente
    Cuando marca ese plato como cocinado y pulsa "Deshacer" en el snackbar
    Entonces el plato vuelve a estado pendiente con sus controles de marcado
    Y al recargar la página el plato sigue pendiente

  @aprendizaje @verificado-manual-2026-09-01 @automatizado
  # Automatizado: tests/steps/aprendizaje.steps.ts (playwright-bdd, backend real)
  # FRESCO-369 (A4-H12): el aviso plano de Free se convierte en el "puente del
  # moat" — una tarjeta con el mecanismo real (no repetir 2 semanas, subir lo
  # cocinado, bajar lo descartado), un ejemplo trabajado, y para Free un CTA a
  # Pro. La usuaria ve la propuesta diferencial ANTES del payoff de la semana 2.
  # FRESCO-103 (2026-08-07): el aviso ya no miente — el marcado siempre
  # persiste igual en Free, solo que no se aplica a sus menús.
  Escenario: Usuaria de nivel gratuito ve el puente del moat en /calendar
    Dado que el usuario es de nivel gratuito (Free)
    Cuando visita /calendar
    Entonces ve la propuesta del aprendizaje con el mecanismo explicado
    Y ve que en Free las marcas no cambian sus menús, con un CTA a Pro

  @aprendizaje @verificado-manual-2026-08-08 @automatizado
  # Automatizado: tests/steps/aprendizaje-generacion.steps.ts (FRESCO-353)
  Escenario: La generación pesa el historial real de un usuario Pro y produce una explicación (FR-5.4/5.5)
    Dado que un usuario Pro tiene al menos 2 semanas de historial cocinado/descartado real
    Cuando se genera su menú de la semana siguiente
    Entonces el algoritmo determinista evita repetir recetas marcadas cocinada o descartada, sin tocar las pendientes
    Y el historial personal de esa receta cuenta como señal de preferencia y no queda excluida por recencia
    Y genera una explicación cálida en "explicacion_aprendizaje", separada de "advertencias", que menciona cocinadas y descartadas por separado
    Y queda persistida en su propio campo, no mezclada con las advertencias de seguridad
    # FRESCO-387 (A4-M15): antes solo se comprobaba la exclusión de
    # DESCARTADAS — la mitad "cocinada" del historial nunca se comparaba.
    # Ahora el step asserta ambas exclusiones, y que una receta cocinada
    # varias veces fuera de la ventana de recencia cuenta como señal de
    # preferencia (get_user_recipe_engagement = 5, +5.0 en scoreRecipe /
    # ADR-0008) sin quedar excluida por recencia — el mecanismo del boost,
    # de forma determinista (no el resultado estocástico de si gana un hueco).
    # FRESCO-120 (arreglado 2026-08-08, ADR-0006): root cause encontrado en
    # el QA sweep del 2026-08-08 — get_recent_recipe_ids() excluía TODO lo
    # reciente sin mirar estado, así que un Pro que nunca marcaba nada
    # recibía la misma exclusión que uno que marcaba todo; la explicación
    # además decía "ya cocinaste" sobre recetas descartadas; y "destacadas"
    # leía columnas globales (recipes.veces_cocinada/rating_promedio,
    # compartidas entre TODOS los usuarios), no historial personal. Fix:
    # nueva get_recent_recipe_marks() (devuelve estado, solo cocinada+
    # descartada excluyen) + get_user_cooked_recipe_ids() (historial
    # personal para destacadas) + buildLearningExplanation() ahora reporta
    # cocinadasEvitadas/descartadasEvitadas por separado. Verificado en
    # vivo contra PRO_USER_EMAIL: 1 slot marcado cocinada + 1
    # descartada + 19 pendientes → semana siguiente excluye exactamente
    # esos 2, el resto sigue disponible, texto separa "ya cocinaste"(1) de
    # "descartaste"(1). "la IA" ya no aplica — sigue siendo 100%
    # determinista desde ADR-0005, esta ficha solo estaba desactualizada.

  @aprendizaje @verificado-manual-2026-07-31 @automatizado
  # Automatizado: tests/steps/aprendizaje-pro.steps.ts (playwright-bdd,
  # backend real, sin mock; el motor de generación es determinista desde
  # ADR-0005, no hay llamada a Gemini)
  Escenario: El usuario Pro ve la tarjeta de explicación en /menu
    Dado que un usuario Pro tiene explicacion_aprendizaje no nula en su menú
    Cuando visita /menu
    Entonces ve una tarjeta "card-insight" con esa explicación
    Y nunca se mezcla visualmente con el banner de advertencias

  @aprendizaje @edge-case @automatizado
  # Automatizado: tests/steps/aprendizaje-pro.steps.ts (FRESCO-774, backend real)
  # FRESCO-333 (PR #443): el guard de historial en generate-meal-plan/index.ts
  # hacía inalcanzable el texto de respaldo de buildLearningExplanation, así
  # que un Pro sin historial reciente no recibía tarjeta. Solo lo cubría el
  # test unitario; este escenario falla si se reintroduce el guard.
  Escenario: Un usuario Pro sin historial ve el mensaje de respaldo de aprendizaje
    Dado que un usuario Pro no tiene recetas cocinadas ni descartadas en las últimas 2 semanas
    Cuando genera el menú de la semana actual
    Entonces ve la tarjeta de aprendizaje con el mensaje de variedad y equilibrio nutricional, sin referencias a un historial inexistente

  # ==========================================================================
  # Lista de la compra (EPIC-FRESCO-12 / STORY-FRESCO-13)
  # ==========================================================================

  @lista-compra @verificado-manual-2026-09-01 @automatizado
  # Automatizado: tests/steps/shopping-list.steps.ts (playwright-bdd, backend real, sin mock)
  # FRESCO-367 (A4-H10): la lista ya no se genera con un botón manual — al
  # abrir /shopping-list sin lista, ShoppingListGenerator arranca la
  # generación solo (autoGenerate, on-mount). generate-shopping-list es
  # determinista (sin Gemini: consolidación + mapa estático de pasillos),
  # pero sigue sin ser @smoke (FRESCO-322) por la escritura one-time contra
  # infra fría.
  Escenario: La lista de la compra se genera automáticamente al abrir /shopping-list
    Dado que el usuario tiene un menú semanal generado
    Cuando abre la lista de la compra
    Entonces el sistema consolida los ingredientes y los clasifica por pasillo
    Y ve un resumen con el total de productos y el coste estimado
    # AC FRESCO-367: todo plan nuevo tiene lista sin acción manual; los planes
    # antiguos sin lista hacen backfill perezoso en el mismo path.

  @lista-compra @verificado-manual-2026-07-31 @automatizado
  # Automatizado: tests/steps/shopping-list.steps.ts (playwright-bdd, backend real, sin mock)
  Escenario: Marcar un producto de la lista como comprado
    Dado que el usuario tiene una lista de la compra generada
    Cuando marca un producto como comprado
    Entonces el producto se muestra visualmente como comprado
    Y el estado se conserva la próxima vez que abre la lista

  @lista-compra @automatizado
  # Automatizado: tests/steps/shopping-list.steps.ts (playwright-bdd, backend real, sin mock)
  # FRESCO-1014 (A7-UI-10): en un súper sin cobertura la marca no se deshace sola.
  Escenario: Marcar un producto sin conexión lo mantiene marcado y se guarda al volver la señal
    Dado que el usuario tiene una lista de la compra generada
    Cuando se queda sin conexión y marca un producto como comprado
    Entonces el producto sigue marcado y ve un aviso visible de que se guardará al volver la señal
    Y al recuperar la conexión el aviso desaparece

  @lista-compra @verificado-manual-2026-08-14 @automatizado
  # Automatizado: tests/steps/shopping-list.steps.ts (playwright-bdd, backend real, sin mock)
  Escenario: Cada producto de la lista muestra su precio estimado
    Dado que el usuario tiene una lista de la compra generada
    Entonces cada producto muestra su cantidad, unidad y precio estimado
    Y el precio se conserva la próxima vez que abre la lista
    # FRESCO-191 (segunda vuelta): aisle-pricing.ts ya calculaba un precio
    # real por ingrediente para armar el total — precio_estimado lo expone
    # por producto en vez de perderlo en la suma.

  @lista-compra @verificado-manual-2026-09-05 @automatizado
  # Automatizado: tests/steps/shopping-list.steps.ts (playwright-bdd, backend real, sin mock)
  Escenario: "Compra realizada" retira de la lista los productos ya comprados
    Dado que el usuario tiene una lista de la compra generada con un producto marcado como comprado
    Cuando pulsa "Compra realizada" y cierra el recibo
    Entonces los productos comprados desaparecen de la lista
    Y el botón "Compra realizada" desaparece
    # FRESCO-191 (QA rework): repurpose real del CTA "Completar compra" del
    # mockup — al principio desmarcaba en bloque (única RPC que existía).
    # FRESCO-215: copy renombrada de "Vaciar comprados" a "Compra realizada".
    # db2899c / FRESCO-450: el comportamiento cambió — "Compra realizada" abre
    # un recibo (ReceiptTicket) y, al cerrarlo, ELIMINA los items comprados
    # vía `jsonb_clear_comprados` en vez de desmarcarlos ("volvían como
    # pendientes" leía como que no pasaba nada).

  @lista-compra @automatizado
  # Automatizado: tests/steps/shopping-list.steps.ts (playwright-bdd, backend real, sin mock)
  Escenario: Con todo comprado la lista ofrece los siguientes pasos
    Dado que el usuario tiene una lista de la compra generada
    Cuando marca todos los productos como comprados y cierra el recibo
    Entonces ve que ha comprado todo lo de la semana
    Y puede ir a su menú, a las recetas y al calendario
    # FRESCO-842: antes quedaba solo la tarjeta Resumen y la pantalla vacía.
    # Spec-only (sin mockup), divergencia §5-X de master-design-plan.md.

  @lista-compra @verificado-manual-2026-08-14 @automatizado
  # Automatizado: tests/steps/shopping-list.steps.ts (playwright-bdd, backend real, sin mock)
  Escenario: Sugerencias basadas en favoritos permiten añadir un producto a la lista
    Dado que el usuario tiene una lista de la compra generada y una receta favorita con un ingrediente que no está en la lista
    Cuando pulsa "Añadir" en esa sugerencia
    Entonces el producto aparece en la lista, en su pasillo correspondiente
    Y la sugerencia desaparece del carrusel
    Y el producto se conserva la próxima vez que abre la lista
    # FRESCO-194: única fuente de datos real disponible para "sugerencias"
    # (favoritos → ingredientes no presentes en la lista actual). "Nuevo"
    # queda fuera — sin tracking de recencia en shopping_lists.

  @lista-compra @edge-case @verificado-manual-2026-07-31 @solo-manual
  # @solo-manual (FRESCO-1264): cubierto por pruebas, sin e2e. Backend: `supabase/functions/generate-shopping-list/index.test.ts` (409 cuando el plan
  # ya tiene lista, sin escribir nada, y 409 y no 500 cuando una petición concurrente gana la carrera de `unique_plan_lista`). Frontend:
  # `components/shopping-list/shopping-list-generator.test.tsx` (ante un 409 relee la página y no muestra error) y
  # `app/(app)/shopping-list/page.test.tsx` (con lista, la página muestra la lista y no el generador). El job test:e2e va cerca de su aviso de
  # presupuesto (ADR-0018).
# Cubierto por: supabase/functions/generate-shopping-list/index.test.ts, components/shopping-list/shopping-list-generator.test.tsx, app/(app)/shopping-list/page.test.tsx
# Tests: "409 when the plan already has a list, and nothing is written"; "409 (not 500) when a concurrent request wins the unique_plan_lista race"; "a 409 means the list already exists: it re-reads the page and shows no error"
  Escenario: Ya existe una lista de la compra para ese menú
    Dado que el usuario ya generó una lista de la compra para su menú semanal actual
    Cuando intenta generar la lista de nuevo
    Entonces ve la lista ya existente en lugar de una segunda lista duplicada
    # FRESCO-367: la página solo monta ShoppingListGenerator (y su
    # auto-generación) cuando NO hay lista, así que nunca regenera una
    # existente. El backstop de backend sigue vigente: segunda llamada
    # directa a la API → 409, tratado como "ya existe → re-lee".

  @lista-compra @edge-case @verificado-manual-2026-07-31 @solo-manual
  # @solo-manual (FRESCO-1264): cubierto por pruebas, sin e2e. Backend: `supabase/functions/generate-shopping-list/index.test.ts` (responde 422 y no escribe
  # ninguna lista). Frontend: `components/shopping-list/shopping-list-generator.test.tsx` (el 422 dice que el menú no se puede convertir en lista y
  # deja el botón). El job test:e2e va cerca de su aviso de presupuesto (ADR-0018).
# Cubierto por: supabase/functions/generate-shopping-list/index.test.ts, components/shopping-list/shopping-list-generator.test.tsx
# Tests: "422 when slots carry no recipe or no ingredients, and no list is written"; "a 422 says the menu cannot be turned into a list, and the button stays"
  Escenario: La consolidación de ingredientes no produce ningún resultado
    Dado que el menú semanal del usuario no tiene ingredientes que se puedan consolidar
    Cuando solicita la lista de la compra
    Entonces ve un mensaje claro de que la lista no se pudo generar, nunca una lista vacía presentada como válida

  @lista-compra @edge-case @solo-manual
  # @solo-manual (FRESCO-399 / A4-L14). FRESCO-194 (2ª pasada): montar dos
  # semanas de historial de menú + lista para un usuario factory es
  # desproporcionado para un badge cosmético — la lógica de diff
  # (diffNombresNuevos) está cubierta por lib/api/shopping-list.test.ts.
# Cubierto por: components/shopping-list/shopping-list-view.test.tsx
# Tests: "the badge shows next to the items missing from last week and not next to the ones that were there"; "a new item that is already bought drops its badge"
  Escenario: El badge "Nuevo" marca solo los ingredientes que no estaban la semana pasada
    Dado que el usuario tuvo una lista de la compra la semana anterior con "tomate" y "arroz"
    Y su lista de esta semana tiene "tomate", "lentejas" y "pan"
    Cuando abre /shopping-list
    Entonces ve el badge "Nuevo" junto a "lentejas" y "pan"
    Y no ve el badge junto a "tomate"

  @lista-compra @edge-case @solo-manual
  # @solo-manual (FRESCO-399 / A4-L14): pareja del anterior, misma razón.
# Cubierto por: lib/api/shopping-list.test.ts, components/shopping-list/shopping-list-view.test.tsx
# Tests: "returns an empty set when there is no prior list (never flags everything)"; "the badge shows next to the items missing from last week and not next to the ones that were there"
  Escenario: Sin lista la semana anterior, ningún ingrediente se marca como nuevo
    Dado que el usuario nunca generó una lista de la compra antes de esta semana
    Cuando abre /shopping-list con su primera lista generada
    Entonces no ve el badge "Nuevo" en ningún ingrediente

  @lista-compra @solo-manual
  # @solo-manual (FRESCO-1222, ADR-0018): la lógica (solo básicos, factor 1,0, precio oculto
  # por antigüedad, etiqueta siempre visible) está cubierta por tests unitarios y de componente
  # (lib/grocery/estimacion-cadenas.test.ts, components/shopping-list/shopping-list-comparison.test.tsx).
  # Un escenario e2e exigiría sembrar una lista con leche/arroz con precio de Mercadona vigente
  # (el catálogo caduca a los 30 días) y sumaría tiempo al job test:e2e sin cubrir riesgo nuevo.
# Cubierto por: components/shopping-list/shopping-list-comparison.test.tsx
# Tests: "every estimated figure sits in a row that carries the visible label"; "the estimate is its own block: names the staples and the coverage, and says it is not comparable with the totals"; "a list with staples shows the card, with every chain figure labelled"
  Escenario: La tarjeta "Comparar tu compra" etiqueta como estimado todo lo que no son datos de la cadena
    Dado que el usuario tiene en su lista de la compra leche y arroz con precio de Mercadona vigente
    Cuando abre /shopping-list
    Entonces ve la tarjeta "Comparar tu compra" con Mercadona en el bloque "Con precios de la cadena" y su cobertura, por ejemplo "4 de 5 productos"
    Y ve un bloque aparte "Estimación de básicos" que nombra los básicos incluidos y su cobertura, por ejemplo "leche y arroz, 2 de 5 productos"
    Y ese bloque dice "Es una estimación solo de esos básicos de marca propia, y no es comparable con los totales de arriba."
    Y ve Dia, Carrefour, Eroski, Alcampo y Ahorramás con la etiqueta "Estimado, basado en Mercadona" junto a cada cifra
    Y no ve ninguna cifra de esas cadenas presentada como su precio

  # ==========================================================================
  # Guía de testeabilidad para QA (/qa)
  # ==========================================================================

  @qa @verificado-manual-2026-08-01 @automatizado @smoke
  # Automatizado: tests/steps/qa-page.steps.ts
  # @smoke: canario post-deploy — página pública sin auth ni fixtures,
  # detecta un deploy totalmente roto (SSR/routing) antes que nada más.
  Escenario: La guía de testeabilidad en /qa es pública y muestra las 4 Edge Functions reales
    Dado que un visitante sin sesión visita /qa
    Entonces ve la arquitectura, los usuarios demo y las secciones de testing DB/API/UI
    Y ve una tarjeta por cada una de las 4 Edge Functions reales con su método y ruta
    Y no ve ningún valor real de credencial, solo nombres de variables de entorno

  # ==========================================================================
  # Seguridad — aislamiento de datos entre usuarios
  # ==========================================================================

  @seguridad @edge-case @verificado-manual-2026-08-01 @automatizado
  # Automatizado: tests/steps/aislamiento-datos.steps.ts
  # Cubre el fix de FRESCO-27: get_filtered_recipes/get_recent_recipe_marks son
  # SECURITY DEFINER (bypassan RLS) — antes del fix confiaban ciegamente en
  # p_user_id, dejando leer perfil/historial de cualquier otra cuenta real.
  # get_recent_recipe_ids (nombre original de este escenario) fue reemplazada
  # por get_recent_recipe_marks en FRESCO-120 (20260808010000) — mismo check
  # de ownership, misma cobertura de seguridad, nombre actualizado.
  Escenario: Un usuario no puede leer el historial ni el perfil de otro pasando su UUID
    Dado que dos cuentas reales y distintas existen, cada una con su propio perfil e historial de comidas
    Cuando una de las cuentas llama a get_recent_recipe_marks con el UUID de la otra
    Entonces no recibe el historial real de la otra cuenta
    Cuando la misma cuenta llama a get_filtered_recipes con el UUID de la otra
    Entonces la llamada es rechazada, no se filtra el catálogo con el perfil ajeno

  @seguridad @edge-case @verificado-manual-2026-08-01 @automatizado
  # Automatizado: tests/steps/aislamiento-datos.steps.ts
  Escenario: Un usuario no puede intercambiar franjas del menú de otra cuenta
    Dado que otra cuenta real tiene un menú con dos franjas propias
    Cuando intento intercambiar esas dos franjas ajenas desde mi propia sesión
    Entonces la llamada es rechazada por no ser el dueño del plan

  @seguridad @edge-case @verificado-manual-2026-08-01 @automatizado
  # Automatizado: tests/steps/aislamiento-datos.steps.ts
  Escenario: Un usuario no puede marcar como comprado un ítem de la lista de la compra de otra cuenta
    Dado que otra cuenta real tiene una lista de la compra con un ítem sin comprar
    Cuando intento marcar ese ítem ajeno como comprado desde mi propia sesión
    Entonces la llamada no da error pero el ítem de la otra cuenta sigue sin comprar

  # --- FRESCO-360 (auditoría-4, A4-B1): bypass de pago por el camino INSERT ---

  @seguridad @edge-case @automatizado
  # Automatizado: tests/steps/suscripcion-seguridad.steps.ts
  # Antes del fix, el trigger protect_subscription_columns era solo BEFORE
  # UPDATE: una cuenta anónima podía autoconcederse Pro permanente con un
  # único INSERT en user_profiles, sin pasar por Stripe (ADR-0007).
  Escenario: Un cliente no puede autoconcederse Pro con un INSERT directo en su perfil
    Dado que una cuenta recién creada todavía no tiene fila de perfil
    Cuando intenta crear su perfil con plan Pro y sin suscripción de Stripe
    Entonces la base de datos rechaza el INSERT
    Y su perfil sigue sin conceder Pro

  @seguridad @edge-case @solo-manual
  # La segunda red de seguridad (el cron de reconciliación degrada cualquier
  # fila Pro/Family sin stripe_subscription_id) está cubierta por el test
  # unitario `sweepOrphanPaidPlans` en app/api/cron/stripe-reconcile/route.test.ts,
  # gateado por `bun test` en CI. No se automatiza como e2e a propósito:
  # llamar al endpoint real dispara el bucle global de reconciliación contra
  # todas las filas de user_profiles y podría degradar el fixture Pro de otro
  # escenario e2e en paralelo.
# Cubierto por: tests/db/stripe-reconcile-orphan-sweep.test.ts, app/api/cron/stripe-reconcile/route.test.ts (el test de base de datos corre solo con RUN_DB_INTEGRATION y en el job test:db-integration)
# Tests: "downgrades the pro and family rows with no subscription and leaves everyone else alone"; "downgrades every pro/family row that has no stripe_subscription_id"
  Escenario: El cron de reconciliación degrada perfiles Pro huérfanos sin suscripción
    Dado que existe una fila de perfil con plan Pro y sin suscripción de Stripe
    Cuando se ejecuta el job de reconciliación de suscripciones
    Entonces esa fila queda degradada a plan Free

  @seguridad @edge-case @verificado-manual-2026-11-24 @solo-manual
  # FRESCO-840: el `notFound()` de la página corría bajo el Suspense de
  # `app/(app)/loading.tsx`, con la respuesta ya en streaming, así que el estado
  # quedaba en 200 (reproducido en local y en staging con la cuenta no admin).
  # La decisión se toma ahora en `proxy.ts`, antes del render: un usuario con sesión
  # que no es admin se reescribe a `/__admin-not-found`, una ruta que no existe a propósito.
  # @solo-manual (FRESCO-1267): cubierto por `proxy.test.ts` (gateado por `bun test` en CI): 404 para un no admin en `/admin/recipes`, con la cabecera
  # CSP y una sola llamada a `getUser`; reescritura a `/__admin-not-found` (y que esa ruta no exista); el admin pasa sin tocar; sin sesión cae al layout,
  # que redirige a /login; y ni una llamada a GoTrue fuera de /admin. Lo que se ve es `app/not-found.tsx`, cubierto por `app/not-found.test.tsx`.
  # Comprobado en vivo el 2026-11-24 en la pila local, con la cuenta de automatización (no admin) y el código actual: `/admin/recipes` responde 404, la
  # URL se mantiene y se ve "Página no encontrada" con "Volver al inicio"; una ruta de control (`/menu`) responde 200. Sin comprobar en vivo: la rama
  # admin, porque la cuenta de automatización no lo es (la cubre `proxy.test.ts`). Un e2e no compensa: el job test:e2e va cerca de su aviso de
  # presupuesto (ADR-0018) y el contrato ya está fijado en el proxy.
  Escenario: Un usuario sin rol admin recibe un 404 real en el catálogo de administración
    Dado que un usuario con sesión no figura en la lista de administradores
    Cuando abre la ruta /admin/recipes
    Entonces la respuesta tiene estado 404
    Y ve la página de "no encontrada"

  # ==========================================================================
  # Biblioteca de Recetas (EPIC-FRESCO-64 / STORY-FRESCO-65)
  # ==========================================================================

  @biblioteca @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-353)
  Escenario: Buscar una receta por nombre en la Biblioteca
    Dado que Laura está en la Biblioteca de recetas
    Cuando escribe el nombre de una receta en el buscador
    Entonces ve solo las recetas del catálogo que coinciden con ese nombre

  @biblioteca @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-353)
  Escenario: Buscar una receta por ingrediente en la Biblioteca
    Dado que Laura está en la Biblioteca de recetas
    Cuando escribe un ingrediente en el buscador
    Entonces ve las recetas del catálogo que contienen ese ingrediente
    # Nota real verificada en vivo: la coincidencia es por subcadena simple,
    # sin límite de palabra — buscar "pollo" también trae "Repollo
    # salteado..." porque "pollo" es subcadena literal de "repollo". No es
    # un bug contra el AC tal como está escrito, pero es una causística real
    # a tener en cuenta.

  @biblioteca @edge-case @verificado-manual-2026-08-03 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/recipes/recipe-library.test.tsx
# Tests: "shows the no-results message when a search returns nothing"
  Escenario: El buscador de la Biblioteca no encuentra resultados
    Dado que Laura busca algo que ninguna receta contiene
    Cuando mira los resultados
    Entonces ve un estado vacío claro y distinto al de "sin recetas en el catálogo"

  @biblioteca @edge-case @solo-manual
  # @solo-manual (FRESCO-399 / A4-L14): requeriría un perfil artificialmente
  # restrictivo; es la misma rama `length === 0` que el resto de estados
  # vacíos de esta familia de páginas, ya cubiertos.
# Cubierto por: components/recipes/recipe-library.test.tsx
# Tests: "shows the catalog-empty message when nothing narrows the list"
  Escenario: El catálogo de la Biblioteca está vacío para el perfil de Laura
    Dado que el perfil de Laura excluye todas las recetas del catálogo
    Cuando abre la Biblioteca
    Entonces ve un estado vacío que la orienta a revisar su perfil, no su búsqueda

  @biblioteca @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-353)
  Escenario: Filtrar la Biblioteca por tipo de comida
    Dado que Laura está en la Biblioteca
    Cuando toca la pestaña "Cena"
    Entonces ve solo recetas de cena del catálogo

  @biblioteca @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-353)
  Escenario: Volver a ver todo el catálogo en la Biblioteca
    Dado que Laura tiene una pestaña de tipo de comida activa
    Cuando toca "Todo"
    Entonces vuelve a ver el catálogo completo

  @biblioteca @edge-case @verificado-manual-2026-08-07 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/recipes/recipe-library.test.tsx
# Tests: "shows the no-results message when a search returns nothing"; "lists the user own recipes in their own section, even with an empty catalog"; "a search with no catalog hits says it does not apply to own recipes, which stay visible above it"
  Escenario: El mensaje de "No encontramos nada" deja claro que solo aplica al catálogo
    Dado que Laura tiene una receta propia guardada y busca algo que ninguna receta del catálogo contiene
    Cuando mira la sección "Tus recetas" y el mensaje de "No encontramos nada"
    Entonces el mensaje aclara que la búsqueda/filtros no aplican a "Tus recetas", que sigue visible arriba
    # FRESCO-115 (arreglado 2026-08-07, decisión del user): RecetaPropia no
    # tiene clasificacion/dieta/alergenos, no puede filtrar como el
    # catálogo — en vez de inventar lógica no soportada por el modelo de
    # datos, se aclaró el copy del EmptyState ("No encontramos nada en el
    # catálogo para tu búsqueda... tus recetas propias no se filtran
    # aquí"). "Tus recetas" sigue sin filtrarse, por diseño.

  @biblioteca @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-353)
  Escenario: Buscador y pestaña de tipo de comida combinados en la Biblioteca
    Dado que Laura tiene la pestaña "Cena" activa
    Cuando escribe algo en el buscador
    Entonces los resultados respetan ambos filtros a la vez

  @biblioteca @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-353)
  Escenario: Filtrar la Biblioteca por cocina
    Dado que Laura está en la Biblioteca
    Cuando selecciona un filtro de cocina, por ejemplo "Italiana"
    Entonces ve solo recetas de esa cocina

  @biblioteca @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-353)
  Escenario: Filtrar la Biblioteca por dieta
    Dado que Laura está en la Biblioteca
    Cuando selecciona un filtro de dieta, por ejemplo "Vegano"
    Entonces ve solo recetas que cumplen esa restricción

  @biblioteca @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-353)
  Escenario: Filtrar la Biblioteca por un alérgeno puntual
    Dado que Laura quiere evitar un ingrediente puntual que no tiene declarado en su perfil
    Cuando activa ese filtro de alérgeno en la Biblioteca
    Entonces no ve ninguna receta que lo contenga, sin que cambie su perfil permanente

  @biblioteca @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-353)
  Escenario: Crear una receta propia
    Dado que Laura está en la Biblioteca
    Cuando completa el formulario "Crear propia" con nombre, ingredientes y pasos, y confirma
    Entonces su receta aparece en la sección "Tus recetas", distinguible del catálogo

  @biblioteca @edge-case @verificado-manual-2026-08-07 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/recipes/personal-recipe-card.test.tsx, components/recipes/create-recipe-form.test.tsx (la alineación visual no se prueba en happy-dom y se comprueban los dos mecanismos maxLength y line-clamp)
# Tests: "clamps a 1000-character name to two lines so the grid row stays aligned"; "caps the name at 100 characters so a pasted 1000-character name cannot reach the grid (maxLength)"
  Escenario: Un nombre de receta propia extremadamente largo no rompe el layout de la grilla
    Dado que Laura pega un nombre de ~1000 caracteres en el formulario "Crear propia"
    Cuando guarda la receta
    Entonces la tarjeta se trunca visualmente, sin desalinear el resto de la grilla "Tus recetas"
    # FRESCO-107 (arreglado 2026-08-07): maxLength={100} en el input
    # (create-recipe-form.tsx) + line-clamp-2 en personal-recipe-card.tsx
    # como defensa independiente. Verificado en vivo: card clamped a 2
    # líneas, grilla sin distorsión.

  @biblioteca @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-355 mini-batch)
  Escenario: Campos obligatorios al crear una receta propia
    Dado que Laura abre el formulario de "Crear propia" sin completar el nombre
    Cuando intenta guardar
    Entonces ve un mensaje claro pidiéndole completar el nombre antes de guardar

  @biblioteca @edge-case @verificado-manual-2026-08-07 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-463)
  Escenario: El botón "Guardar receta" se deshabilita mientras el nombre esté vacío
    Dado que Laura abre "Crear propia" y deja el nombre vacío o solo con espacios
    Cuando mira el botón "Guardar receta"
    Entonces está deshabilitado, no solo mostrando un error tras el click
    # FRESCO-118 (arreglado 2026-08-07): disabled={!isValid || isSaving},
    # igual que components/profile/nombre-form.tsx. Verificado en vivo con
    # Playwright: deshabilitado con nombre vacío/solo espacios, habilitado
    # al escribir un nombre real.

  @biblioteca @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-355 mini-batch)
  Escenario: Receta propia no participa en la generación de menú
    Dado que Laura tiene una receta propia guardada
    Cuando genera un menú semanal nuevo
    Entonces esa receta propia nunca aparece en el menú generado por la IA
    # No verificado con un ciclo de generación real -- garantía estructural
    # confirmada por code review (get_filtered_recipes()/generate-meal-plan
    # nunca referencian recetas_propias), no por prueba en vivo.

  @biblioteca @verificado-manual-2026-08-07 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-353)
  Escenario: Ver detalle de una receta del catálogo
    Dado que Laura está en la Biblioteca
    Cuando abre una receta del catálogo
    Entonces ve su nombre, ingredientes, pasos, tiempo, dificultad y tags de dieta/alérgeno/cocina
    # Corrección 2026-08-07: los tags de dieta NUNCA se mostraban aquí desde
    # que se escribió este escenario (2026-08-03) — DIETA_LABELS vivía en un
    # módulo 'use client', invisible para este Server Component (ver nota en
    # el escenario "dificultad y coste estimado" más abajo). No detectado en
    # su momento porque la verificación manual no separó "tags de dieta" de
    # "tags de alérgeno/cocina" en la evidencia. Arreglado junto con
    # FRESCO-117 — ahora sí muestra todos los flags de dieta activos.

  @biblioteca @edge-case @verificado-manual-2026-08-07 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/recipes/recipe-detail.test.tsx, components/recipe/recipe-card.test.tsx
# Tests: "shows the name, category, description, time, difficulty and cost"; "shows "muy fácil" and "muy bajo", never the raw muy_facil / muy_bajo enum values"; "shows the cost as "muy bajo", never the raw muy_bajo enum value"
  Escenario: El texto de dificultad y coste estimado se muestra humanizado, no en snake_case crudo
    Dado que Laura ve una receta cuya dificultad es "muy_facil" o cuyo coste es "muy_bajo"
    Cuando mira la tarjeta o el detalle de esa receta
    Entonces ve un texto humanizado ("muy fácil"), no el valor crudo del enum con guion bajo
    # FRESCO-117 (arreglado 2026-08-07): nuevo lib/recipes/labels.ts
    # (COSTE_ESTIMADO_LABELS/DIFICULTAD_LABELS, junto a DIETA_LABELS movido
    # ahí también) consumido por recipe-card.tsx y recipe-detail.tsx.
    # Bug de arrastre encontrado en vivo: los maps vivían en recipe-card.tsx
    # ('use client') — un Server Component (recipe-detail.tsx) importando un
    # export de datos plano desde un módulo 'use client' recibe un stub de
    # client-reference, no el objeto real (confirmado con un dump de debug:
    # {} en runtime, sin error de build/tipos). Esto ya afectaba a
    # DIETA_LABELS — los tags de dieta nunca aparecían en el detalle de
    # receta de catálogo; ahora sí. FRESCO-116 (espacio faltante en el meta
    # de la tarjeta, "30 min ·alto") arreglado por separado el mismo día
    # (2026-08-07): faltaba un {' '} explícito entre "min ·" y el valor de
    # coste_estimado en recipe-card.tsx. Verificado en vivo: "30 min · alto"
    # con espacio correcto.
    # FRESCO-122 (arreglado 2026-08-08): 228/1000 recetas (22.8%) tenían
    # meta.dificultad = "alta" en el dato real — valor que nunca fue parte
    # del enum DificultadReceta (muy_facil|facil|media|avanzada). Como meta
    # es jsonb no tipado en Postgres, el mismatch era invisible a TS y
    # renderizaba "30 min ·  · muy bajo" (doble punto, dificultad en
    # blanco). Fix: migración de datos normalizando "alta"→"avanzada" —
    # cero cambio de código, el tipo y el label map ya estaban bien.
    # Verificado en vivo: "30 min · avanzada · muy bajo".

  @biblioteca @edge-case @verificado-manual-2026-08-08 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/recipes/personal-recipe-card.test.tsx
# Tests: "a recipe with one ingredient reads "1 ingrediente", not "1 ingredientes""; "a recipe with two ingredients reads "2 ingredientes""
  Escenario: Receta propia con 1 solo ingrediente usa singular "1 ingrediente"
    Dado que Laura tiene una receta propia con exactamente 1 ingrediente
    Cuando ve su tarjeta en Recetas
    Entonces lee "1 ingrediente", no "1 ingredientes"
    # FRESCO-125 (arreglado 2026-08-08): pluralización naive en
    # personal-recipe-card.tsx, siempre añadía "s". Verificado en vivo.

  @biblioteca @edge-case @verificado-manual-2026-08-08 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: tests/db/client-write-quotas.test.ts (corre solo con RUN_DB_INTEGRATION contra la base local y en el job test:db-integration)
# Tests: "a blank nombre (only spaces) is rejected"
  Escenario: Receta propia con nombre vacío — investigado, constraint server-side ya existía
    Dado que se intenta insertar una receta propia con nombre vacío o solo espacios
    Cuando la escritura llega a Postgres
    Entonces se rechaza por un CHECK constraint
    # FRESCO-124: el QA sweep del 2026-08-08 encontró una fila real con
    # nombre vacío en producción — investigado, el CHECK
    # (char_length(trim(nombre)) > 0) YA EXISTÍA desde la creación de la
    # tabla (20260803000000_create_recetas_propias_table.sql), verificado
    # en vivo que rechaza un INSERT directo con nombre en blanco. La fila
    # reportada era debris transitorio de un test concurrente (varios
    # agentes de QA corriendo en paralelo contra la misma DB), no un gap
    # real — eliminada como limpieza. Ticket cerrado como no-reproducible.
    # Nota aparte, fuera de este ticket: el límite de 100 caracteres
    # (FRESCO-107) sí sigue siendo solo client-side, sin backstop en DB.

  @biblioteca @edge-case @verificado-manual-2026-08-07 @solo-manual
  # @solo-manual (FRESCO-1266): cubierto por `components/recipes/recipe-detail.test.tsx`: el botón añade la receta a favoritos (llama a `addFavorite` con
  # el id y pasa a "Quitar de favoritos"), quita un favorito existente y revierte el botón si guardar falla. El job test:e2e va cerca de su aviso de
  # presupuesto (ADR-0018).
# Cubierto por: components/recipes/recipe-detail.test.tsx
# Tests: "the favorite button adds the recipe to favorites"; "the favorite button removes an existing favorite"; "reverts the favorite button when saving fails"
  Escenario: Se puede marcar/desmarcar favorito desde el detalle de una receta del catálogo
    Dado que Laura abre el detalle de una receta de catálogo
    Cuando busca el control de favorito en esa pantalla
    Entonces puede alternar el favorito ahí mismo, sin volver a la Biblioteca o Favoritos
    # FRESCO-108 (arreglado 2026-08-07): nuevo favorite-toggle-button.tsx
    # montado sobre la imagen en CatalogRecipeDetail, mismo patrón
    # optimista que FavoriteRecipeCard. Verificado en vivo: toggle funciona
    # y persiste tras reload.

  @a11y @edge-case @solo-manual
  # @solo-manual (FRESCO-1266): cubierto por `components/ui/segmented-control.test.tsx`: marca la opción elegida con aria-checked, las flechas mueven la
  # selección y dan la vuelta en los extremos, y hay un único punto de Tab con tabindex itinerante. El job test:e2e va cerca de su aviso de presupuesto
  # (ADR-0018).
  # REESCRITO el 2026-11-24 (FRESCO-1266): la versión anterior hablaba del filtro "Filtrar por tipo de comida" de la Biblioteca. FRESCO-273 lo reemplazó
  # por el cajón "Filtrar y ordenar", con casillas de verificación y selección múltiple, así que ese radiogroup ya no existe allí. El control segmentado
  # sigue vivo en un único sitio, el selector "Plan de facturación" del resumen de Pro (`components/profile/pro-checkout-summary.tsx`), con el mismo
  # contrato de teclado.
# Cubierto por: components/ui/segmented-control.test.tsx
# Tests: "arrow keys move selection and wrap at the ends"; "keeps a single Tab stop via roving tabindex"; "marks the selected option with aria-checked"
  Escenario: El control segmentado se maneja con el teclado como un radiogroup
    Dado que una persona tabula hasta el selector "Plan de facturación" del resumen de la suscripción a Pro
    Cuando usa las flechas izquierda y derecha
    Entonces la selección se mueve entre las opciones, dando la vuelta en los extremos, con Tab deteniéndose solo en la opción activa
    # FRESCO-119 (arreglado 2026-08-07): components/ui/segmented-control.tsx
    # ahora implementa roving tabindex + flechas izquierda/derecha (con
    # wrap). Verificado en vivo con Playwright sobre /recipes: solo la
    # opción marcada tiene tabindex="0", ArrowRight/ArrowLeft mueven foco y
    # selección, wrap correcto en ambos extremos.

  @biblioteca @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-355 mini-batch)
  Escenario: Ver detalle de una receta propia
    Dado que Laura tiene una receta propia en su Biblioteca
    Cuando la abre
    Entonces ve su nombre, ingredientes y pasos, distinguible como receta propia

  @biblioteca @verificado-manual-2026-08-03 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-355 mini-batch)
  Escenario: Volver a la Biblioteca desde el detalle
    Dado que Laura está viendo el detalle de una receta
    Cuando elige volver
    Entonces regresa a la Biblioteca

  @biblioteca @verificado-manual-2026-09-02 @automatizado
  # Automatizado: tests/steps/biblioteca.steps.ts (FRESCO-463)
  Escenario: El estado de la Biblioteca (búsqueda, filtros, página) vive en la URL
    Dado que Laura busca y aplica filtros en la Biblioteca
    Cuando comparte o recarga la URL resultante
    Entonces la Biblioteca vuelve exactamente al mismo estado de búsqueda, filtros y páginas cargadas
    # FRESCO-384 (audit-4 A4-M7): search/filtros/facetas/paginación pasaron a
    # server-side (RPC get_catalog). /recipes es URL-driven — ?q, ?page,
    # ?meal, ?cocina, ?dieta, ?alergeno. Payload inicial ~26 KB (antes ~1,1
    # MB: mandaba las ~1000 filas del catálogo). Facetas calculadas en el
    # servidor para el estado APLICADO; al togglear filtros en el cajón se
    # refrescan al pulsar "Aplicar", no por click. "Ver más" pide ?page=N y
    # anexa (limit acumulativo N*30). Verificado en vivo 2026-09-02: grid 30
    # → 60 al "Ver más", search "pollo" → 78, filtro Cena → 330, badge, URL
    # actualizada, estado vacío de búsqueda distinto del de catálogo vacío.


  @biblioteca @automatizado
  # Automatizado: tests/steps/biblioteca-anadir-menu.steps.ts (FRESCO-878)
  Escenario: Añadir una receta de la Biblioteca al menú
    Dado que Laura tiene un menú semanal con huecos pendientes
    Cuando pulsa el icono de calendario de una receta de comida y elige un hueco de comida
    Y acepta
    Entonces ese hueco pasa a mostrar la receta elegida
    Y ve una confirmación de que la comida se ha sustituido

  @biblioteca @automatizado
  # Automatizado: tests/steps/biblioteca-anadir-menu.steps.ts (FRESCO-878)
  Escenario: Solo se ofrecen huecos del mismo tipo de plato
    Dado una receta de tipo cena en la Biblioteca
    Cuando abre el modal de añadir al menú
    Entonces solo puede elegir huecos de cena

  # ==========================================================================
  # Perfil
  # ==========================================================================

  @perfil @edge-case @verificado-manual-2026-08-07 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/profile/nombre-form.test.tsx
# Tests: "the name input has no error border on first render, and gets one once emptied after typing"
  Escenario: El input "Tu nombre" no muestra borde de error en el primer render
    Dado que Laura entra a /profile con una cuenta que todavía no tiene nombre guardado
    Cuando la página carga por primera vez, sin que ella haya tocado el campo
    Entonces el input "Tu nombre" se ve neutral, sin borde de error
    # FRESCO-113 (arreglado 2026-08-07): className ahora gateado por
    # touched && !isValid, igual que el mensaje. Verificado en vivo: sin
    # borde rojo en primer render, rojo tras touch+vacío.

  @perfil @edge-case @verificado-manual-2026-08-08 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/profile/ayuda-section.test.tsx (el FAQ nombra IA solo en negaciones y el test lo comprueba)
# Tests: "describes a deterministic process and never names Gemini or claims an AI picks the recipes"
  Escenario: El FAQ de Ayuda describe correctamente cómo se genera el menú, sin mencionar Gemini
    Dado que Laura abre /profile → Preferencias y ayuda → FAQ
    Cuando lee "¿Cómo genera Fresco mi menú semanal?"
    Entonces el texto describe un proceso 100% determinista, sin ninguna mención a Gemini ni IA
    # FRESCO-121 (arreglado 2026-08-08): el FAQ decía "Gemini solo entra en
    # juego en Plan Pro, para redactar la explicación" — falso desde el
    # 2026-08-01 (ADR-0005 + commit ae3b560), confirmado independientemente
    # por los 3 agentes del QA sweep del 2026-08-08. Reescrito. Verificado
    # en vivo: cero menciones a "gemini" en el texto renderizado.

  @perfil @verificado-manual-2026-08-04 @automatizado
  # Automatizado: tests/steps/perfil.steps.ts (FRESCO-355)
  Escenario: Editar preferencias de dieta y alérgenos desde el perfil
    Dado que Laura está en /profile
    Cuando abre "Preferencias" desde su perfil
    Y activa un chip de dieta y confirma "Actualizar Preferencias"
    Entonces la preferencia queda guardada y sigue activa tras recargar la página

  @perfil @automatizado
  # Automatizado: tests/steps/perfil.steps.ts (FRESCO-1282)
  # Solo Pro edita el objetivo, el nivel y las cocinas favoritas: un Free los ve bloqueados (pruebas de componente).
  Escenario: Un usuario Pro cambia su objetivo y sus cocinas favoritas desde el perfil
    Dado que Laura, con plan Pro, está en /profile
    Cuando abre "Preferencias" desde su perfil
    Y cambia su objetivo a "Ahorrar dinero", añade la cocina "Italiana" y confirma "Actualizar Preferencias"
    Entonces su objetivo y su cocina siguen elegidos tras recargar la página

  @perfil @verificado-manual-2026-08-04 @automatizado
  # Automatizado: tests/steps/perfil.steps.ts (FRESCO-355)
  # FRESCO-1189: el fichero es un CSV (FRESCO-163), no un JSON, y el paso final no comprobaba nada del contenido:
  # ahora lee el fichero descargado (nombre, secciones mínimas, su email) y exige que no lleve ningún token.
  Escenario: Descargar un backup de los propios datos en CSV
    Dado que Laura está en /profile
    Cuando pulsa "Descargar" en Backup CSV
    Entonces recibe un CSV con su cuenta y su perfil y sin ningún token de sesión

  @perfil @mobile @verificado-manual-2026-08-04 @automatizado
  # Automatizado: tests/steps/perfil.steps.ts (FRESCO-355)
  # FRESCO-862: a 360 px no hay sidebar, así que /profile es la única salida y el
  # escenario corre en el proyecto móvil.
  # FRESCO-972: a 360 px /profile muestra un único "Cerrar sesión" (antes etiqueta + botón)
  # y la navegación por secciones lleva a Cuenta.
  Escenario: Cerrar sesión desde el perfil
    Dado que Laura está en /profile con sesión activa
    Y /profile muestra un único "Cerrar sesión"
    Y la navegación del perfil lleva a la sección Cuenta
    Cuando pulsa "Salir"
    Entonces la cookie de sesión se elimina y vuelve a /login

  @perfil @automatizado
  # Automatizado: tests/steps/perfil.steps.ts (FRESCO-862)
  Escenario: En escritorio /profile no repite "Cerrar sesión", queda el del menú de cuenta
    Dado que Laura está en /profile con sesión activa
    Entonces /profile no muestra su propio botón "Salir" y el menú de cuenta del sidebar sí

  @perfil @edge-case @verificado-manual-2026-08-04 @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/perfil.steps.ts (FRESCO-463, nunca confirma el borrado)
  Escenario: Borrar cuenta exige escribir el email exacto y la contraseña para habilitarse
    Dado que Laura abre el diálogo "Borrar cuenta definitivamente"
    Cuando escribe un email distinto al suyo
    Entonces el botón de confirmación sigue deshabilitado
    Cuando escribe su propio email exacto pero deja la contraseña vacía
    Entonces el botón de confirmación sigue deshabilitado
    Cuando escribe también su contraseña
    Entonces el botón de confirmación se habilita

  @perfil @automatizado @requiere-captcha-off
  # Automatizado: tests/steps/perfil.steps.ts (FRESCO-355 mini-batch, FRESCO-397)
  Escenario: Borrar cuenta definitivamente elimina la cuenta y todos sus datos
    Dado que Laura confirma el borrado con su email exacto y su contraseña
    Cuando el sistema ejecuta la Edge Function delete-account
    Entonces su auth.users se elimina y el cascade de FK limpia user_profiles/meal_plans/shopping_lists/recetas_propias
    Y la sesión se cierra y es redirigida a /login con un mensaje de despedida
    # No verificado con una ejecución real de punta a punta -- destructivo e
    # irreversible, no ejecutado contra ninguna cuenta sin confirmación
    # explícita separada. Verificado sí: el gating del diálogo (ver escenario
    # anterior), que la Edge Function está deployada y ACTIVE, la
    # re-autenticación server-side (FRESCO-397 / A4-L11), y que el cascade de
    # FK (user_profiles/meal_plans/shopping_lists/recetas_propias -> auth.users,
    # todos ON DELETE CASCADE) está confirmado por migración.

  @perfil @edge-case @solo-manual
  # FRESCO-397 (A4-L11): re-autenticación server-side. Candidato a @automatizado
  # cuando haya un flujo e2e no destructivo (mock del admin.deleteUser).
  # @solo-manual (FRESCO-1260): la re-autenticación server-side está cubierta por supabase/functions/delete-account/index.test.ts; un e2e exigiría borrar una cuenta o mockear admin.deleteUser.
# Cubierto por: supabase/functions/delete-account/index.test.ts
# Tests: "401 when a registered caller sends no reauthToken"; "401 when the reauthToken is stale"; "401 when the reauthToken belongs to a different user"
  Escenario: delete-account rechaza una petición sin re-autenticación reciente
    Dado que Laura tiene una sesión válida pero no ha vuelto a introducir su contraseña
    Cuando llama directamente a la Edge Function delete-account sin reauthToken
    Entonces responde 401 y la cuenta no se elimina

  # ==========================================================================
  # QA y herramientas de desarrollo
  # ==========================================================================

  @qa @edge-case @verificado-manual-2026-08-08 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: app/qa/page.test.ts
# Tests: "the header and the Arquitectura paragraph both say the menu generation is 100% deterministic"; "neither the header nor the Arquitectura paragraph claims an AI-assisted generation"
  Escenario: La página /qa no se autocontradice sobre la arquitectura de generación
    Dado que un evaluador externo abre /qa
    Cuando lee la cabecera y la sección "Arquitectura"
    Entonces ambas describen el mismo mecanismo, sin mencionar "IA" en una y "100% determinista, sin IA" en la otra
    # FRESCO-127 (arreglado 2026-08-08): la cabecera decía "generación
    # asistida por IA", la sección Arquitectura dos párrafos después decía
    # "100% deterministas — sin llamadas a modelos de IA en producción".
    # Se corrigió la cabecera para que coincida.

  @app-shell @edge-case @verificado-manual-2026-08-08 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: app/layout.test.tsx
# Tests: "the global title does not claim AI as the product mechanism"
  Escenario: El title tag global no reclama un mecanismo de "IA" que ya no existe
    Dado que cualquier página de la app carga
    Cuando se inspecciona el <title> del documento
    Entonces no menciona "IA" como el mecanismo del producto
    # FRESCO-128 (arreglado 2026-08-08): "Fresco — Menús semanales con IA
    # que aprende de lo que realmente cocinas" → "Fresco — Menús semanales
    # que aprenden de lo que realmente cocinas". Mismo tema que
    # FRESCO-121/127, visible en cada pestaña/resultado de búsqueda/preview
    # de link compartido.

  # ==========================================================================
  # Suscripción Pro / Stripe — EPIC-FRESCO-227 / STORY-FRESCO-228/230/231/232
  # ==========================================================================

  # --- STORY-FRESCO-228: actualizar a Pro desde el perfil ---

  @suscripcion @automatizado
  # Automatizado: tests/steps/suscripcion.steps.ts (FRESCO-822). No llama a Stripe: la tarjeta se
  # renderiza en servidor desde el perfil (`getUserTrialAvailable`).
  Escenario: Quien aún tiene la prueba gratuita la ve ofrecida en su perfil
    Dado que Laura está en su perfil con plan Free
    Entonces ve la prueba gratis de 7 días y el botón "Empezar prueba gratis"

  @suscripcion @automatizado
  # Automatizado: tests/steps/suscripcion.steps.ts (FRESCO-822). Quien ya pasó por un checkout (tiene
  # cliente o suscripción de Stripe en su perfil) vuelve a Pro sin prueba y con cobro desde el primer
  # día (FRESCO-778), así que la UI no puede prometer la prueba.
  Escenario: Quien ya usó la prueba gratuita no la ve ofrecida en su perfil
    Dado que Laura ya usó su prueba gratuita de Pro y está en su perfil con plan Free
    Entonces no ve ninguna promesa de prueba gratis y el botón dice "Volver a Pro"

  @suscripcion @seguridad @automatizado @requiere-stripe-real
  # Automatizado: tests/steps/suscripcion.steps.ts (FRESCO-794). Corre en la suite de Stripe real
  # porque el precio sale de la API de Stripe (`GET /api/stripe/pro-price`). Los textos son
  # PROVISIONALES (borrador FRESCO-365, sin validar por el abogado).
  Escenario: El resumen precontractual precede al pago y exige solicitar la ejecución inmediata
    Dado que Laura está en su perfil con plan Free
    Cuando toca el botón de actualizar a Pro
    Entonces ve el resumen con el precio, la prueba, la renovación mensual y el desistimiento
    Y no puede continuar al pago hasta marcar la solicitud de ejecución inmediata

  @suscripcion @verificado-manual-2026-08-19 @automatizado @requiere-stripe-real
  Escenario: Iniciar checkout desde el perfil
    Dado que Laura está en su perfil con plan Free
    Cuando toca el botón de actualizar a Pro
    Y confirma el resumen de la suscripción pidiendo la ejecución inmediata
    Entonces es llevada a completar el pago de la suscripción Pro en Stripe Checkout real
    # FRESCO-228. Verificado en producción real (fresco-pro.vercel.app),
    # no simulado. Confirmado junto con el resto de la épica el
    # 2026-08-19 tras encontrar y arreglar 2 bugs de infra que dejaban el
    # webhook fallando en silencio desde que se shippeó (ver nota de
    # infraestructura al final de este fichero).
    # Grupo B automatizado (FRESCO-277): click real en /profile, assert del
    # redirect real a checkout.stripe.com -- sin llenar el formulario
    # hospedado.

  @suscripcion @verificado-manual-2026-08-19 @automatizado @requiere-stripe-real
  Escenario: Trial sin tarjeta
    Dado que Laura empieza el proceso de actualizar a Pro
    Cuando llega a la pantalla de pago de Stripe Checkout
    Entonces se le ofrece un periodo de prueba de 7 días sin necesidad de tarjeta
    # FRESCO-228. Verificado en producción real: Checkout Session con
    # trial_period_days: 7 y payment_method_collection: 'if_required'.
    # Grupo C automatizado (FRESCO-277): llamada real a POST
    # /api/stripe/checkout (autenticada vía cookies de sesión, no la UI
    # entera), luego se lee la Checkout Session creada vía la API real de
    # Stripe -- sin llenar el formulario hospedado.
    # GAP conocido: `payment_method_collection: 'if_required'` sí se
    # verifica (confirma "sin necesidad de tarjeta"), pero
    # `trial_period_days: 7` NO -- confirmado empíricamente que Stripe no
    # devuelve ese campo al leer una Checkout Session (solo existe como
    # input en `SessionCreateParams`, nunca se refleja en la respuesta; la
    # Subscription real tampoco existe todavía en este punto -- `session.
    # subscription` es `null` hasta que el cliente completa el checkout
    # hospedado). Verificar los 7 días exigiría completar el checkout real
    # en el DOM de Stripe, fuera del límite que se puso Grupo B ("sin
    # llenar el formulario hospedado") -- decisión consciente de dejarlo
    # sin cobertura e2e antes que acoplar el test al DOM hospedado de
    # Stripe.

  @suscripcion @automatizado @requiere-stripe-real
  # Automatizado: tests/steps/suscripcion.steps.ts (FRESCO-844). Mismo enfoque que "Trial sin
  # tarjeta": POST /api/stripe/checkout con `{ interval: 'year' }` y lectura de la Checkout
  # Session real vía la API de Stripe, sin llenar el formulario hospedado. El criterio "webhook
  # y reconcile la tratan como Pro" lo cubren los tests unitarios de `lib/stripe.ts`.
  Escenario: Checkout anual crea una suscripción de Pro con cobro anual
    Dado que Laura empieza el proceso de actualizar a Pro
    Cuando elige el plan anual y llega a la pantalla de pago de Stripe Checkout
    Entonces el pago es una suscripción con el precio anual de Pro, que se cobra cada año

  @suscripcion @automatizado @requiere-stripe-real
  # Automatizado: tests/steps/suscripcion.steps.ts (FRESCO-871). Corre en la suite de Stripe real
  # porque los importes salen de la API de Stripe (`getProPrices`), no de texto escrito en la UI.
  # La landing (`/`) lee los mismos precios; su estado con y sin precio anual lo cubre
  # `components/landing/pricing.test.tsx`.
  Escenario: La tarjeta de Pro del perfil ofrece el plan anual con los precios de Stripe
    Dado que Laura está en su perfil con plan Free
    Entonces la tarjeta de Pro le muestra el precio mensual y el anual que cobra Stripe

  @suscripcion @automatizado @requiere-stripe-real
  # FRESCO-813 (audit-6 A6-P10). El checkout fija `trial_settings.end_behavior.
  # missing_payment_method: 'cancel'`; sin tarjeta, al acabar la prueba Stripe cancela y el
  # webhook (`customer.subscription.deleted`) la devuelve a Free. Se verifica con un reloj de
  # pruebas de Stripe (sin esperar 7 días reales) sobre la misma `subscription_data` que
  # envía la ruta (`PRO_TRIAL_SUBSCRIPTION_DATA`).
  Escenario: Fin de la prueba sin tarjeta cancela la suscripción
    Dado que Laura empezó su prueba de Pro sin tarjeta
    Cuando pasan los 7 días de prueba sin que añada tarjeta
    Entonces su suscripción queda cancelada y no se le cobra nada

  @suscripcion @automatizado @requiere-stripe-real
  Escenario: Quien ya usó su prueba gratuita no recibe otra
    Dado que Laura ya usó su prueba gratuita de Pro
    Cuando llega a la pantalla de pago de Stripe Checkout
    Entonces Stripe le pide la tarjeta desde el primer día y reutiliza su cliente
    # FRESCO-778 (audit-6 A6-S3). Antes, POST /api/stripe/checkout abría
    # una prueba sin tarjeta nueva en cada llamada (sin customer, sin mirar
    # el historial, sin excluir invitados), así que una misma cuenta podía
    # encadenar pruebas gratis. Ahora el perfil con `stripe_customer_id` o
    # `stripe_subscription_id` (el webhook los escribe en el primer checkout
    # completado y nada los borra) ya usó la prueba: se le pide tarjeta
    # (`payment_method_collection: 'always'`) y se reutiliza su cliente de
    # Stripe. Se verifica leyendo la Checkout Session real, igual que
    # "Trial sin tarjeta". Cubierto también por los tests unitarios de la
    # ruta (invitados 403, ya Pro 409, límite 429).

  @suscripcion @verificado-manual-2026-08-19 @automatizado @requiere-stripe-real
  Escenario: Pago completado activa Pro
    Dado que Laura completó el pago de la suscripción Pro
    Cuando vuelve a la app
    Entonces su perfil muestra el plan Pro activo
    # FRESCO-228. Verificado en producción real vía checkout.session.completed.

  # --- STORY-FRESCO-230: reflejar el estado real de la suscripción ---

  @suscripcion @verificado-manual-2026-08-19 @automatizado @requiere-stripe-real
  Escenario: Pago exitoso activa Pro automáticamente
    Dado que Laura completó el pago de su suscripción
    Cuando el pago se confirma
    Entonces su cuenta pasa a plan Pro sin que tenga que hacer nada más
    # FRESCO-230. Mismo evento (checkout.session.completed) que el
    # escenario "Pago completado activa Pro" de FRESCO-228 -- ya
    # cubierto por ese handler, sin código nuevo. Verificado en el
    # mismo pase en vivo del 2026-08-19.

  @suscripcion @edge-case @verificado-manual-2026-08-19 @automatizado
  Escenario: Renovación mensual mantiene Pro
    Dado que Laura tiene una suscripción Pro activa
    Cuando se renueva el cobro mensual
    Entonces sigue teniendo plan Pro sin interrupción
    # FRESCO-230. Confirmado indirecto: no se pudo forzar un ciclo de
    # renovación real vía Stripe MCP (sin operación expuesta para
    # invoice pay/retry), pero el mismo code path (customer.subscription.updated
    # con status=active) se ejercitó de verdad al probar la cancelación
    # de FRESCO-231 y al recuperar la suscripción tras el pago fallido
    # de FRESCO-232. Cubierto también por tests unitarios del webhook.

  @suscripcion @verificado-manual-2026-08-19 @automatizado @requiere-stripe-real
  Escenario: Cancelación revierte a Free al fin del periodo pagado
    Dado que Laura canceló su suscripción Pro
    Cuando termina el periodo que ya pagó (customer.subscription.deleted)
    Entonces su cuenta pasa a plan Free
    # FRESCO-230. Verificado con evento real de Stripe en producción.
    # FRESCO-1002: el webhook relee la suscripción en Stripe antes de actuar,
    # así que el Given crea y cancela una suscripción REAL en modo test
    # (@requiere-stripe-real: corre en stripe-e2e.yml, no en la puerta de PR).

  # --- STORY-FRESCO-231: gestionar o cancelar la suscripción ---

  @suscripcion @verificado-manual-2026-08-19 @automatizado @smoke @requiere-stripe-real
  # @smoke: canario post-deploy — /profile renderiza y POST /api/stripe/portal
  # llega a la API real de Stripe (valida el wiring de claves Stripe del deploy).
  # @requiere-stripe-real: crea un Stripe customer real + POST /api/stripe/portal
  # contra la API real — excluido de `bun run test:e2e` (creds Stripe dummy en
  # .env.ci), pero `--tags @smoke` lo sigue incluyendo contra el deploy real.
  Escenario: Acceder a gestión de suscripción
    Dado que Laura tiene una suscripción Pro activa
    Y su cliente de Stripe existe realmente
    Cuando entra a su perfil y pulsa "Gestionar suscripción"
    Entonces puede abrir la gestión de su suscripción en el Billing Portal real de Stripe
    # FRESCO-231. Verificado en producción real, portal hospedado por
    # Stripe (ADR-0007: superficie hospedada de Stripe en vez de UI
    # custom).
    # Grupo B automatizado (FRESCO-277): click real en /profile, assert del
    # redirect real a billing.stripe.com. El paso extra "su cliente de
    # Stripe existe realmente" sustituye el customer id sintético de
    # `seedProBaseline` por uno real -- POST /api/stripe/portal llama a
    # `stripe.billingPortal.sessions.create({ customer: ... })` contra la
    # API real de Stripe, que rechaza un id inventado. Los demás escenarios
    # que comparten el Given "que Laura tiene una suscripción Pro activa"
    # (Renovación, Ver mi próximo cobro) no llaman a la API de Stripe, así
    # que su customer id sintético no se toca.

  @suscripcion @verificado-manual-2026-08-19 @solo-manual
  # @solo-manual (FRESCO-1260): ocurre dentro de la interfaz alojada de Stripe (Billing Portal), fuera de nuestra app; solo se observa con Stripe real y ya hay `@requiere-stripe-real` para la entrada al portal.
# Cubierto por: scripts/qa/stripe-portal-config.ts (script de solo lectura que cada auditoría ejecuta con bun run qa:stripe-portal y comprueba el modo de la clave cargada: test o live)
# Tests: "cancel-at-period-end"
  Escenario: Cancelar la suscripción
    Dado que Laura está en la gestión de su suscripción (Billing Portal)
    Cuando elige cancelarla
    Entonces ve confirmado que seguirá teniendo Pro hasta el fin del periodo ya pagado
    # FRESCO-231. Verificado en producción real: configuración de
    # cancelación del portal en modo at_period_end.

  @suscripcion @verificado-manual-2026-08-19 @solo-manual
  # @solo-manual (FRESCO-1260): ocurre dentro de la interfaz alojada de Stripe (Billing Portal), fuera de nuestra app; solo se observa con Stripe real.
# Cubierto por: scripts/qa/stripe-portal-config.ts (script de solo lectura que cada auditoría ejecuta con bun run qa:stripe-portal y comprueba el modo de la clave cargada: test o live)
# Tests: "invoice-history"
  Escenario: Ver mi próximo cobro
    Dado que Laura tiene una suscripción Pro activa
    Cuando abre la gestión de su suscripción
    Entonces ve la fecha y el monto de su próximo cobro
    # FRESCO-231. Verificado en producción real, UI nativa del Billing
    # Portal (invoice_history habilitado en la configuración del portal).

  # --- STORY-FRESCO-232: saber si mi pago falló ---

  @suscripcion @edge-case @verificado-manual-2026-08-19 @solo-manual
  # @solo-manual (FRESCO-1002): el webhook relee la suscripción en Stripe y solo
  # escribe si está de verdad en past_due. Stripe en modo test no permite forzar
  # ese estado sin una tarjeta que falle y un test clock, así que ya no se puede
  # automatizar con un evento firmado. La rama past_due la cubren los tests de
  # ruta del webhook (app/api/stripe/webhook/route.test.ts). Reabrir si se monta
  # la infraestructura de test clocks.
# Cubierto por: app/api/stripe/webhook/route.test.ts, components/profile/profile-plan-cards.test.tsx
# Tests: "past_due sets payment_failed_at and leaves plan untouched"; "a Pro user whose payment failed also sees the notice"
  Escenario: Pago fallido me avisa
    Dado que la suscripción Pro de Laura intenta renovarse
    Cuando el cobro falla (customer.subscription.updated con status past_due)
    Entonces ve un aviso en su perfil explicando que el pago falló
    # FRESCO-232. Verificado con tarjeta de prueba real de Stripe
    # 4000000000000341 (se adjunta con éxito, decline en cada intento de
    # cobro) vía el iframe real del Billing Portal, forzando
    # trial_end=now para disparar el intento de cobro inmediato. Cierra
    # el hueco que había quedado de la sesión de QA de la épica (antes
    # solo sembrado en DB, no con tarjeta real).

  @suscripcion @edge-case @verificado-manual-2026-08-19 @automatizado
  Escenario: Reintento exitoso restaura Pro sin fricción
    Dado que Laura tuvo un pago fallido (payment_failed_at con valor)
    Cuando actualiza su método de pago y el reintento funciona (status vuelve a active)
    Entonces su cuenta sigue en plan Pro sin interrupción visible
    Y el aviso de pago fallido desaparece de su perfil
    # FRESCO-232. Verificado en producción real: tarjeta reemplazada por
    # una válida (4242424242424242) y la factura fallida se marcó
    # incobrable vía PostInvoicesInvoiceMarkUncollectible, lo que forzó
    # la transición real a active y disparó la rama "recuperado" del
    # webhook.

  @suscripcion @edge-case @solo-manual
  # @solo-manual (FRESCO-1002): mismo motivo que "Pago fallido me avisa". Además
  # `unpaid` depende de cómo esté configurado el dunning de la cuenta de Stripe.
  # La rama unpaid la cubren los tests de ruta del webhook.
# Cubierto por: app/api/stripe/webhook/route.test.ts
# Tests: "unpaid downgrades to Free"
  Escenario: Pago sigue fallando revierte a Free
    Dado que el pago de Laura falló y no se resolvió
    Cuando Stripe agota los reintentos y emite customer.subscription.updated con status unpaid
    Entonces su cuenta pasa a plan Free
    # FRESCO-232. Implementado en el webhook (rama `unpaid` -> downgrade
    # directo a free, sin esperar customer.subscription.deleted que
    # puede no llegar a disparar nunca en ese caso). La sesión de QA del
    # 2026-08-19 solo llegó hasta past_due y su recuperación (los dos
    # escenarios anteriores), sin agotar los reintentos hasta unpaid --
    # cubierto entonces solo por tests unitarios del webhook. Entre
    # FRESCO-277 y FRESCO-1002 lo ejercitó un evento unpaid firmado; desde
    # que el webhook relee la suscripción en Stripe vuelve a estar cubierto
    # solo por los tests de ruta.

  # ==========================================================================
  # Favoritos (/favorites)
  # ==========================================================================

  @favoritos @verificado-manual-2026-08-19 @automatizado
  # Automatizado: tests/steps/favoritos.steps.ts (FRESCO-355)
  Escenario: Ver la lista de recetas favoritas guardadas
    Dado que Laura tiene al menos una receta marcada como favorita
    Cuando abre /favorites
    Entonces ve una tarjeta por cada receta favorita, con imagen, nombre, categoría y tiempo/coste

  @favoritos @edge-case @verificado-manual-2026-08-19 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/recipe/favorites-grid.test.tsx
# Tests: "with no recipes it shows the empty state"; "removing the last favorite leaves the empty state"
  Escenario: La lista de favoritos vacía muestra un estado vacío claro
    Dado que Laura no tiene ninguna receta marcada como favorita
    Cuando abre /favorites
    Entonces ve un estado vacío ("Lista vacía... Guarda recetas para verlas aquí"), no una lista en blanco ni un error

  @favoritos @verificado-manual-2026-08-19 @automatizado
  # Automatizado: tests/steps/favoritos.steps.ts (FRESCO-355)
  Escenario: Quitar una receta de favoritos desde la propia pantalla de Favoritos
    Dado que Laura está en /favorites con al menos una receta guardada
    Cuando pulsa "Quitar de favoritos" en una de las tarjetas
    Entonces la tarjeta desaparece inmediatamente de la lista
    Y el cambio persiste tras recargar la página

  @favoritos @verificado-manual-2026-08-19 @automatizado
  # Automatizado: tests/steps/favoritos.steps.ts (FRESCO-355)
  Escenario: Marcar/desmarcar favorito se refleja en cualquier pantalla donde aparezca la misma receta
    Dado que Laura marca una receta como favorita desde /menu o /notifications
    Cuando visita /favorites, o el detalle de esa misma receta, o vuelve a la pantalla de origen
    Entonces el estado de favorito (marcado o no) es el mismo en todas ellas
    # Verificado en vivo cruzando /menu -> /favorites -> detalle de receta ->
    # /notifications: el toggle optimista se refleja de inmediato y persiste
    # tras recargar en las 4 pantallas.

  @favoritos @verificado-manual-2026-08-19 @automatizado
  # Automatizado: tests/steps/favoritos.steps.ts (FRESCO-355)
  Escenario: Abrir el detalle de una receta desde Favoritos
    Dado que Laura está en /favorites
    Cuando toca una tarjeta de receta favorita
    Entonces ve el detalle completo de esa receta, con el botón de favorito ya marcado

  @favoritos @edge-case @verificado-manual-2026-08-19 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/recipes/recipe-detail.test.tsx
# Tests: "links back to the library by default and to the menu when opened from it"
  Escenario: El enlace "Volver a la Biblioteca" del detalle de receta no vuelve a Favoritos aunque se haya llegado desde ahí
    Dado que Laura abre el detalle de una receta navegando desde /favorites
    Cuando pulsa "Volver a la Biblioteca"
    Entonces vuelve a /recipes (la Biblioteca), no a /favorites
    # Causística real, no necesariamente un bug -- la pantalla de detalle es
    # la misma para Biblioteca y Favoritos, y el enlace de vuelta siempre
    # apunta a /recipes independientemente de la pantalla de origen.

  # ==========================================================================
  # Centro de Avisos (/notifications)
  # ==========================================================================

  @notificaciones @edge-case @verificado-manual-2026-08-19 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: app/(app)/notifications/page.test.tsx (cada aviso se prueba por separado y no hay un caso con todos a la vez)
# Tests: "recommended recipes show and replace the empty state, asking for at most 3"; "the welcome card shows once and is marked as seen for this user"; "the routes notice shows when it is due"; "a Pro user with a failed payment sees the payment alert"; "a free user never sees the payment alert, even with a failed date on record"
  Escenario: El "Centro de Avisos" muestra recomendaciones de recetas y los avisos reales que aplican a su estado
    Dado que Laura abre /notifications
    Entonces ve una sección "Recetas que te pueden gustar" con tarjetas de receta
    Y ve además los avisos que le corresponden por su estado: bienvenida (una sola vez), rutas principales y pago fallido (solo con plan Pro)
    Y si no le corresponde ninguno ni hay recomendaciones, ve "Sin notificaciones"
    # Reescrito 2026-11-25 (FRESCO-1289): la pantalla ya no es solo recomendaciones; app/(app)/notifications/page.tsx pinta bienvenida (FRESCO-224) rutas (FRESCO-225) y el aviso de pago fallido (FRESCO-234) además de las recetas (FRESCO-226).
    # Causística real encontrada en el barrido QA 2026-08-19, sin ticket
    # todavía: la pantalla se titula "Centro de Avisos" / "Tus notificaciones"
    # pero el único contenido real es un carrusel de recomendaciones de
    # recetas -- el mismo tipo de tarjeta que "Últimas recetas añadidas" de
    # Inicio. No hay ningún aviso real (pago fallido, menú sin generar, etc.)
    # enrutado aquí pese a que ya existen esos eventos en el sistema (ver
    # aviso de pago fallido en /profile, FRESCO-232). Gap de producto, no
    # bug de código -- documentado para decisión de negocio.
    # ACTUALIZADO 2026-08-20 (FRESCO-234): el aviso de pago fallido ya está
    # enrutado aquí -- ver el nuevo escenario "El aviso de pago fallido
    # aparece..." más abajo. El resto de la afirmación sigue siendo cierta
    # (menú sin generar y otros eventos reales todavía no tienen un tipo de
    # aviso propio en /notifications).

  @notificaciones @edge-case @verificado-manual-2026-08-19 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/menu/menu-header.test.tsx (cuándo hay avisos sin ver se decide en la página de Inicio y no se prueba aquí)
# Tests: "with unseen notifications it shows a red dot with no number"; "with nothing unseen the bell has no badge at all"
  Escenario: El icono de Notificaciones muestra un punto rojo sin número cuando hay avisos sin ver
    Dado que Laura está en /menu
    Cuando mira el icono de Notificaciones en la cabecera
    Entonces ve un punto rojo si hay avisos sin ver, y nada si no los hay
    Y en ningún caso ve un contador numérico
    # Reescrito 2026-11-25 (FRESCO-1289): FRESCO-234 añadió el punto rojo binario (notificaciones_badge); la ausencia de número es intencional.
    # Consistente con el hallazgo anterior -- no existe concepto de
    # "leído/no leído" en esta pantalla todavía.
    # ACTUALIZADO 2026-08-20 (FRESCO-234): ya existe un badge -- un punto rojo
    # binario, deliberadamente sin contador numérico -- ver los nuevos
    # escenarios de badge más abajo. La ausencia de contador numérico sigue
    # siendo intencional, no un gap.

  @notificaciones @pago-fallido @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-399 / A4-L14).
  # FRESCO-234: reutiliza el dato ya persistido por el webhook de Stripe
  # (FRESCO-232, ya mostrado en /profile) -- ninguna columna ni tabla nueva.
  # El fixture siembra payment_failed_at con service-role (columna protegida
  # por el trigger de ADR-0007); no toca la API real de Stripe.
  Escenario: El aviso de pago fallido aparece en el Centro de Avisos para una cuenta Pro con un cobro fallido
    Dado que Laura tiene plan Pro y su último cobro de suscripción falló
    Cuando abre /notifications
    Entonces ve el aviso "Tu último pago falló" en primer lugar, antes que el resto de secciones
    Y ve el botón "Gestionar mi suscripción" para ir al Billing Portal de Stripe

  @notificaciones @pago-fallido @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-399 / A4-L14).
  # FRESCO-234: getHasUnseenNotifications() hace un OR de las 3 condiciones
  # booleanas que ya gatean cada sección de /notifications.
  Escenario: El badge del icono de Notificaciones aparece cuando hay avisos pendientes
    Dado que Laura tiene un aviso de bienvenida sin ver y su menú de la semana generado
    Cuando abre /menu
    Entonces ve un punto rojo sobre el icono de Notificaciones de la cabecera, sin ningún número

  @notificaciones @pago-fallido @edge-case @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-399 / A4-L14).
  Escenario: El badge del icono de Notificaciones no aparece cuando no hay nada pendiente
    Dado que Laura ya vio la bienvenida, ya descartó las rutas y no tiene pagos fallidos, con su menú de la semana generado
    Cuando abre /menu
    Entonces el icono de Notificaciones se ve sin ningún punto rojo

  @notificaciones @recetas-nuevas @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1395).
  # Un lote es el conjunto de recetas que publica una migración: su created_at
  # es la hora de publicación. El paso no crea recetas: mueve hacia atrás
  # aviso_recetas_visto_at de la usuaria de prueba, justo antes de la receta
  # compatible más nueva del catálogo.
  Escenario: Un lote con recetas para Laura enciende el punto
    Dado que Laura ya abrió su centro de avisos
    Cuando se publica un lote con al menos una receta que encaja con su dieta y sus alergias
    Entonces la campana de /menu muestra el punto de avisos sin ver
    Y la sección de recomendaciones del centro de avisos incluye esa receta

  @notificaciones @recetas-nuevas @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1395).
  Escenario: Abrir el centro de avisos apaga el punto
    Dado que la campana muestra el punto por recetas nuevas
    Cuando Laura abre el centro de avisos
    Entonces al volver a /menu la campana ya no muestra el punto

  @notificaciones @recetas-nuevas @edge-case @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1395).
  # El paso elige en el momento una dieta cuya receta más nueva es anterior al
  # último lote del catálogo y pone ahí la última visita de Laura: todo lo
  # publicado después es incompatible con su perfil.
  Escenario: Un lote sin recetas para Laura no enciende nada
    Dado que Laura ya abrió su centro de avisos
    Cuando se publica un lote sin ninguna receta compatible con su dieta o sus alergias
    Entonces la campana de /menu no muestra el punto

  @notificaciones @aviso-compra @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1397).
  # El paso siembra el menú de la semana con created_at de hace 25 horas y una lista con
  # nada tachado. Los avisos de bienvenida y rutas ya están vistos y no hay recetas nuevas,
  # así que el único motivo posible del punto es el aviso de la compra.
  Escenario: Laura no ha tachado nada al día siguiente de crear el menú
    Dado que Laura creó ayer su menú de la semana y su lista de la compra no tiene ningún elemento tachado
    Cuando abre Fresco
    Entonces la campana de /menu ya muestra el punto de avisos sin ver
    Y el centro de avisos muestra "Hacer la compra" con un enlace a su lista de la compra

  @notificaciones @aviso-compra @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1397).
  Escenario: Laura ya tachó algo
    Dado que Laura creó ayer su menú y ya tachó un elemento de la lista
    Cuando abre el centro de avisos
    Entonces no ve el aviso "Hacer la compra"

  @notificaciones @aviso-compra @edge-case @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1397).
  # Cerrar el aviso se recuerda por semana: no vuelve al recargar ni enciende la campana.
  Escenario: Laura cierra el aviso y no vuelve
    Dado que Laura creó ayer su menú de la semana y su lista de la compra no tiene ningún elemento tachado
    Cuando abre el centro de avisos y cierra el aviso "Hacer la compra"
    Entonces al recargar el centro de avisos el aviso ya no está
    Y la campana de /menu no muestra el punto

  @notificaciones @platos-sin-marcar @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1398).
  # El paso siembra el menú de la semana pasada con 5 platos pendientes y el resto cocinados, y un menú recién
  # creado esta semana (sin él /menu no muestra la campana). Los avisos de bienvenida y rutas ya están vistos y
  # no hay recetas nuevas, así que el único motivo posible del punto es el aviso de platos sin marcar.
  Escenario: La semana anterior tiene platos sin marcar
    Dado que la semana pasada Laura tenía menú y dejó 5 platos sin marcar
    Cuando abre Fresco
    Entonces la campana de /menu ya muestra el punto de avisos sin ver
    Y el centro de avisos muestra "Tienes 5 platos de la semana pasada sin marcar" con un enlace a esa semana del calendario

  @notificaciones @platos-sin-marcar @edge-case @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1398).
  # El lunes lo normal es no haber hecho aún el menú de la semana: /menu muestra entonces el estado vacío, y la
  # campana (con su punto) tiene que estar igualmente.
  Escenario: Laura abre Fresco el lunes sin haber hecho el menú de esta semana
    Dado que Laura aún no ha hecho el menú de esta semana y la semana pasada dejó 5 platos sin marcar
    Cuando abre Fresco
    Entonces la campana de /menu ya muestra el punto de avisos sin ver
    Y el centro de avisos muestra "Tienes 5 platos de la semana pasada sin marcar" con un enlace a esa semana del calendario

  @notificaciones @platos-sin-marcar @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1398).
  # Marca desde el calendario de la semana pasada, como lo haría Laura: confirma que marcar en una semana
  # terminada ya se puede (solo se bloquea cambiar una marca ya hecha).
  Escenario: Laura marca todos los platos
    Dado que el centro de avisos muestra el aviso de platos sin marcar
    Cuando Laura marca todos los platos de la semana pasada como cocinados o descartados
    Entonces el aviso desaparece del centro de avisos

  @notificaciones @platos-sin-marcar @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1398).
  # "Sin menú esa semana" lo prueba tests/db/unmarked-dishes-notice.test.ts (nadie que no tenga plan ve el aviso).
  Escenario: La semana anterior está toda marcada
    Dado que Laura marcó todos los platos de la semana pasada
    Cuando abre el centro de avisos
    Entonces no ve el aviso "Platos sin marcar"

  @notificaciones @platos-sin-marcar @edge-case @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1398).
  # Cerrar el aviso se recuerda por semana: no vuelve al recargar ni enciende la campana.
  Escenario: Laura cierra el aviso de platos sin marcar y no vuelve
    Dado que la semana pasada Laura tenía menú y dejó 5 platos sin marcar
    Cuando abre el centro de avisos y cierra el aviso "Platos sin marcar"
    Entonces al recargar el centro de avisos el aviso de platos sin marcar ya no está
    Y la campana de /menu no muestra el punto

  # FRESCO-1397 (sin escenario automatizado): los dos escenarios del correo ("Hora de hacer la compra") no se pueden
  # automatizar en e2e (el envío sale por Gmail SMTP). Quién lo recibe y el tope semanal
  # los prueban tests/db/shopping-list-notice.test.ts y, en el siguiente PR de la historia,
  # los tests de la plantilla y la ruta. Ver docs/workflows/observability.md.

  @notificaciones @resumen-mensual @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1399).
  # Depende de la fecha: "el mes pasado" se calcula con el día de la ejecución, y el suelo del aviso
  # (MONTHLY_SUMMARY_FROM) lo baja .env.ci; contra un despliegue con el valor por defecto (2026-12) no aplica.
  # El paso siembra un menú completo del mes pasado con todos los platos marcados y deja vistos los demás avisos.
  Escenario: El resumen del mes que acaba de terminar aparece en el centro de avisos
    Dado que Laura planificó el mes pasado y aún no ha abierto su resumen
    Cuando abre Fresco
    Entonces la campana de /menu ya muestra el punto de avisos sin ver
    Y el centro de avisos muestra el aviso del resumen del mes pasado con un enlace a su resumen

  @notificaciones @resumen-mensual @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1399).
  # Abrir el resumen es lo que apaga el aviso (no tiene botón de cerrar) y el punto de la campana.
  Escenario: Laura abre su resumen y el aviso se apaga
    Dado que Laura planificó el mes pasado y aún no ha abierto su resumen
    Cuando abre el centro de avisos y entra en su resumen del mes pasado
    Entonces el resumen cuenta 12 platos cocinados y 9 descartados
    Y el aviso del resumen mensual ya no está en el centro de avisos
    Y la campana de /menu no muestra el punto

  @notificaciones @resumen-mensual @edge-case @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-1399).
  # Quien no planificó ningún menú el mes pasado no recibe aviso (la regla la prueba también
  # tests/db/monthly-summary.test.ts).
  Escenario: Laura no planificó nada el mes pasado
    Dado que Laura no planificó ningún menú el mes pasado
    Cuando abre el centro de avisos
    Entonces no ve el aviso del resumen mensual

  @notificaciones @verificado-manual-2026-08-19 @automatizado
  # Automatizado: tests/steps/notificaciones.steps.ts (FRESCO-355 mini-batch)
  Escenario: Se puede marcar como favorita una receta recomendada directamente desde Notificaciones
    Dado que Laura ve una receta recomendada en /notifications
    Cuando pulsa "Guardar en favoritos" en esa tarjeta
    Entonces la receta se añade a sus favoritos, visible en /favorites
    # Mismo componente de tarjeta de receta reutilizado que en
    # Inicio/Biblioteca -- el toggle de favorito funciona igual aquí.

  @notificaciones @edge-case @solo-manual
  # Decisión de producto FRESCO-405 (2026-09-03): Opción A — las
  # recomendaciones NO excluyen favoritas. Es un feed de recencia (las
  # recetas más nuevas filtradas por seguridad alimentaria), no un motor
  # de recomendación personalizado; /menu "Últimas recetas añadidas" se
  # comporta igual (mismo componente FavoriteRecipeCard, misma fuente
  # getLatestAvailableRecipes). El corazón de la tarjeta ya pinta
  # initialIsFavorite, así que la usuaria ve que ya la tiene guardada.
  # @solo-manual: aserción no determinista ("puede seguir apareciendo"),
  # comportamiento esperado y ratificado — no un gap de automatización.
# Cubierto por: app/(app)/notifications/page.test.tsx
# Tests: "a favorited recipe still shows among the recommendations, with its heart filled"
  Escenario: Las recomendaciones de Notificaciones no excluyen recetas ya marcadas como favoritas
    Dado que Laura ya tiene una receta marcada como favorita
    Cuando abre /notifications
    Entonces esa misma receta puede seguir apareciendo en "Recetas que te pueden gustar"
    # Observado en vivo: tras marcar "Arroz con verduras..." como favorita,
    # siguió apareciendo en la misma lista de recomendaciones al recargar.

  # ==========================================================================
  # Landing pública (/)
  # ==========================================================================

  @landing @verificado-manual-2026-08-19 @automatizado
  # Automatizado: tests/steps/landing.steps.ts (FRESCO-355)
  Escenario: La landing pública muestra el value proposition, precios y FAQ sin necesidad de sesión
    Dado que un visitante sin cuenta ni sesión visita /
    Entonces ve la propuesta de valor, cómo funciona en 3 pasos, precios (Free y Pro) y FAQ
    Y ambos CTA principales ("Generar mi primer menú", "Empezar gratis") llevan a /onboarding

  @landing @verificado-manual-2026-08-19 @automatizado
  # Automatizado: tests/steps/landing.steps.ts (FRESCO-355)
  Escenario: El acordeón de FAQ de la landing expande y colapsa cada pregunta de forma independiente
    Dado que un visitante está en la sección FAQ de /
    Cuando toca una pregunta
    Entonces se expande mostrando su respuesta, sin afectar al resto de preguntas

  @landing @automatizado
  # Automatizado: tests/steps/landing.steps.ts (FRESCO-370)
  Escenario: La landing no reclama "IA" ni se compara con ChatGPT como mecanismo del producto
    Dado que un visitante sin cuenta ni sesión visita /
    Entonces el texto de la página no dice "con IA" ni menciona "ChatGPT"
    # FRESCO-370 (A4-H13): el motor es 100% determinista. La landing decía
    # "Menú semanal con IA" y "a diferencia de ChatGPT" — publicidad engañosa.
    # Mismo criterio que los escenarios FRESCO-128 de /profile más arriba.

  @landing @edge-case @verificado-manual-2026-08-19 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: app/page.test.tsx, proxy.test.ts (la página y la config no tienen ningún redirect y el proxy deja pasar / sin redirigir; no se prueba el recorrido completo con una sesión real)
# Tests: "the page and the Next config hold no redirect, so a signed-in visitor is never sent to /menu"; "lets a signed-in request to / through, with no redirect and no rewrite"
  Escenario: Un usuario con sesión activa que visita / sigue viendo la landing pública sin ser redirigido a /menu
    Dado que Laura tiene sesión iniciada y un menú ya generado
    Cuando visita / directamente
    Entonces ve la landing de marketing y no es redirigida a /menu
    # Reescrito 2026-11-25 (FRESCO-1289): FRESCO-486 cambió los botones de la cabecera para una sesión activa ("Ir a mi menu" en vez de "Ya tengo cuenta"/"Empezar gratis"), ya cubierto en otro escenario; aquí solo queda lo que sigue siendo cierto, que no hay redirección.
    # Causística real, no necesariamente un bug -- puede ser intencional (la
    # landing sirve también de página de marketing pública para SEO/compartir),
    # pero es una decisión de producto no documentada hasta ahora. Los CTA de
    # esa pantalla ("Empezar gratis", "Generar mi primer menú") siguen
    # apuntando a /onboarding incluso con sesión activa -- si Laura los pulsa
    # con un menú ya generado, cae en el 409 ya cubierto por el escenario "Ya
    # existe un plan para la semana solicitada".

  @landing @edge-case @verificado-manual-2026-08-19 @solo-manual
  # @solo-manual (FRESCO-1260): verificación visual puntual de copia, maquetación o estado vacío, sin lógica propia; automatizarla no compensa el tiempo del job test:e2e (ADR-0018). Re-comprobar a mano cuando se toque esa pantalla.
# Cubierto por: components/landing/site-footer.test.tsx
# Tests: "the copyright line shows the current year"
  Escenario: El copyright del footer muestra el año actual
    Dado que cualquier visitante llega al final de /
    Cuando lee el texto del footer
    Entonces ve "© " seguido del año en curso y "Fresco...", calculado al pintar la página
    # Reescrito 2026-11-25 (FRESCO-1289): el año ya no está escrito a mano en site-footer.tsx, se calcula con new Date().getFullYear(); el bug del año desactualizado descrito debajo está resuelto.
    # Bug cosmético real, menor severidad, sin ticket todavía -- el footer usa
    # un año hardcodeado en vez de calcularlo dinámicamente.

  # ==========================================================================
  # Verificación: accesibilidad automatizada (axe-core)
  # ==========================================================================
  # FRESCO-466. Reutiliza los `Given` de navegación ya existentes en cada
  # dominio; solo añade dos `Given` nuevos para visitar /login y /signup sin
  # rellenar su formulario. Allowlist de reglas conocidas-rotas (ninguna por
  # ahora) en `tests/steps/support/a11y.ts` — cada entrada futura debe citar
  # su propio ticket de seguimiento.

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-466)
  Escenario: La pantalla de login no tiene violaciones de accesibilidad serias
    Dado que un visitante sin cuenta ni sesión visita /login
    Entonces la pantalla no tiene violaciones de accesibilidad serias

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-466)
  Escenario: La pantalla de registro no tiene violaciones de accesibilidad serias
    Dado que un visitante sin cuenta ni sesión visita /signup
    Entonces la pantalla no tiene violaciones de accesibilidad serias

  @a11y @onboarding @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-466)
  Escenario: El asistente de onboarding no tiene violaciones de accesibilidad serias en ninguno de sus 3 pasos
    Dado que el usuario tiene sesión iniciada
    Cuando visita /onboarding
    Entonces la pantalla no tiene violaciones de accesibilidad serias
    Cuando avanza al siguiente paso del onboarding
    Entonces la pantalla no tiene violaciones de accesibilidad serias
    Cuando avanza al siguiente paso del onboarding
    Entonces la pantalla no tiene violaciones de accesibilidad serias

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-466)
  Escenario: /menu no tiene violaciones de accesibilidad serias
    Dado que el usuario está en /menu (Inicio)
    Entonces la pantalla no tiene violaciones de accesibilidad serias

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-466)
  Escenario: /calendar no tiene violaciones de accesibilidad serias
    Dado que el usuario tiene un menú semanal generado con los 21 huecos llenos
    Entonces la pantalla no tiene violaciones de accesibilidad serias

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-466)
  Escenario: La Biblioteca de recetas no tiene violaciones de accesibilidad serias
    Dado que Laura está en la Biblioteca de recetas
    Entonces la pantalla no tiene violaciones de accesibilidad serias

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-466)
  Escenario: El detalle de una receta no tiene violaciones de accesibilidad serias
    Dado que Laura está viendo el detalle de una receta
    Entonces la pantalla no tiene violaciones de accesibilidad serias

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-466)
  Escenario: La lista de la compra no tiene violaciones de accesibilidad serias
    Dado que el usuario tiene una lista de la compra generada
    Entonces la pantalla no tiene violaciones de accesibilidad serias

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-466)
  Escenario: /profile no tiene violaciones de accesibilidad serias
    Dado que Laura está en /profile
    Entonces la pantalla no tiene violaciones de accesibilidad serias

  # FRESCO-1176 (revisión integral, eje 5). /profile/preferences tenía h4 justo bajo el h1 (heading-order,
  # moderada: el filtro por impacto no la bloquea) y ni esa pantalla ni la portada tenían axe.
  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-1176)
  Escenario: /profile/preferences no tiene violaciones serias y sus encabezados no saltan niveles
    Dado que Laura está en /profile
    Cuando abre "Preferencias" desde su perfil
    Entonces la pantalla no tiene violaciones de accesibilidad serias
    Y los encabezados de la página no saltan ningún nivel

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-1176)
  Escenario: La portada no tiene violaciones de accesibilidad serias
    Dado que un visitante sin cuenta ni sesión visita /
    Entonces la pantalla no tiene violaciones de accesibilidad serias

  # FRESCO-1013 (auditoría 7b, A7-UI-01..05 y A7-UI-08). Reglas de axe que el filtro por
  # impacto no bloquea (o que axe deja apagadas) y que aquí no deben informar nada.
  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-1013)
  Escenario: /calendar nombra cada control con su texto visible
    Dado que el usuario tiene un menú semanal generado con los 21 huecos llenos
    Entonces ningún control tiene un nombre accesible que no incluya su texto visible

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-1013)
  Escenario: /profile nombra cada control con su texto visible
    Dado que Laura está en /profile
    Entonces ningún control tiene un nombre accesible que no incluya su texto visible

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-1013)
  Escenario: La Biblioteca de recetas nombra cada control con su texto visible
    Dado que Laura está en la Biblioteca de recetas
    Entonces ningún control tiene un nombre accesible que no incluya su texto visible

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-1013)
  Escenario: Una página que no existe tiene landmark principal y un salto al contenido válido
    Dado que un visitante sin cuenta ni sesión abre una página que no existe
    Entonces la página tiene un salto al contenido válido, un landmark principal, regiones desplazables enfocables y encabezados en orden

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-1013)
  Escenario: La política de cookies a 360 px es navegable con teclado y tiene los encabezados en orden
    Dado que un visitante sin cuenta ni sesión lee /legal/cookies en un móvil de 360 px
    Entonces la página tiene un salto al contenido válido, un landmark principal, regiones desplazables enfocables y encabezados en orden

  @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-1013)
  Escenario: La política de privacidad tiene los encabezados en orden
    Dado que un visitante sin cuenta ni sesión lee /legal/privacidad
    Entonces la página tiene un salto al contenido válido, un landmark principal, regiones desplazables enfocables y encabezados en orden

  # --------------------------------------------------------------------------
  # Viewport móvil (360x740) y tableta (768x1024) — FRESCO-787 (A6-T6).
  # Playwright corre estos escenarios SOLO en los proyectos `mobile` y
  # `tablet` (ver playwright.config.ts), no en el de escritorio. Cada uno
  # asserta que la página no gana scroll horizontal: un cambio de padding o de
  # ancho mínimo que reintroduzca el desborde (A6-L2, A6-L4) rompe el e2e.
  # --------------------------------------------------------------------------

  @mobile @tablet @onboarding @automatizado
  # Automatizado: tests/steps/a11y.steps.ts + tests/steps/calendario.steps.ts (FRESCO-787, FRESCO-805)
  Escenario: El asistente de onboarding no desborda horizontalmente en ninguno de sus 3 pasos
    Dado que el usuario tiene sesión iniciada
    Cuando visita /onboarding
    Entonces la página no tiene scroll horizontal
    Cuando avanza al siguiente paso del onboarding
    Entonces la página no tiene scroll horizontal
    Cuando avanza al siguiente paso del onboarding
    Entonces la página no tiene scroll horizontal
    # FRESCO-805 (A6-L4): la rejilla es overflow-x-auto, así que su desborde no
    # ensancha la página; se mide la rejilla en sí (7 días sin scroll propio).
    Y la rejilla de comidas y días cabe sin scroll propio

  @mobile @tablet @automatizado
  # Automatizado: tests/steps/a11y.steps.ts + tests/steps/calendario.steps.ts (FRESCO-787)
  Escenario: /menu no desborda horizontalmente en móvil ni en tableta
    Dado que el usuario está en /menu (Inicio)
    Entonces la página no tiene scroll horizontal

  @mobile @tablet @automatizado
  # Automatizado: tests/steps/a11y.steps.ts + tests/steps/calendario.steps.ts (FRESCO-787)
  Escenario: La lista de la compra no desborda horizontalmente en móvil ni en tableta
    Dado que el usuario tiene una lista de la compra generada
    Entonces la página no tiene scroll horizontal

  @mobile @automatizado
  # Automatizado: tests/steps/calendario.steps.ts (FRESCO-787)
  Escenario: La barra de navegación inferior tiene objetivos táctiles de al menos 44 px en móvil
    Dado que el usuario está en /menu (Inicio)
    Entonces cada pestaña de la barra de navegación inferior mide al menos 44 px
    # Alcance deliberadamente estrecho: es el único control principal que hoy
    # cumple 44 px. Los iconos de 36 px, las casillas de 26 px y las flechas de
    # 35 px siguen por debajo (medido a 360 px en /menu, /calendar,
    # /shopping-list y /onboarding) y se subirán cuando se corrijan.

  @mobile @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-819, A6-L10)
  Escenario: La lista de la compra tiene objetivos táctiles de al menos 44 px en móvil
    Dado que el usuario tiene una lista de la compra generada
    Entonces la pantalla no tiene violaciones de accesibilidad serias
    Y todos los elementos interactivos miden al menos 44 px

  @mobile @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-819, A6-L10)
  Escenario: /profile tiene objetivos táctiles de al menos 44 px en móvil
    Dado que Laura está en /profile
    Entonces la pantalla no tiene violaciones de accesibilidad serias
    Y todos los elementos interactivos miden al menos 44 px

  @mobile @tablet @a11y @automatizado
  # Automatizado: tests/steps/a11y.steps.ts (FRESCO-985)
  # A 768 px /profile va a dos columnas y la tarjeta mide unos 248 px: siete casillas de
  # 44 px a pasos de 36 px se solapaban. La rejilla sigue ahora el ancho de su tarjeta.
  Escenario: La rejilla de comidas de /profile no solapa sus zonas táctiles en móvil ni en tableta
    Dado que Laura está en /profile
    Entonces las zonas táctiles de la rejilla de comidas no se solapan

  # ==========================================================================
  # Recorrido de primera visita (FRESCO-1197)
  # ==========================================================================

  @recorrido @automatizado
  # Automatizado: tests/steps/recorrido.steps.ts (FRESCO-1197)
  # La cuenta se crea con el recorrido sin ver (withTour): la fábrica de usuarios lo deja visto por defecto
  # para que su overlay no tape el resto de escenarios.
  Escenario: Una cuenta nueva ve el recorrido en su primera visita y no vuelve a verlo tras saltarlo
    Dado que Marta es una cuenta nueva que acaba de entrar
    Entonces ve el recorrido en la parada "Tu menú de hoy"
    Cuando pulsa "Saltar" en el recorrido
    Entonces el recorrido se cierra
    Y al recargar la página no vuelve a salir

  @recorrido @automatizado
  # Automatizado: tests/steps/recorrido.steps.ts (FRESCO-1197)
  Escenario: Se puede volver a ver el recorrido desde Configuración
    Dado que Laura está en /profile
    Cuando abre Configuración y pulsa "Ver el recorrido"
    Entonces ve el recorrido en la parada "Tu menú de hoy"
    Cuando pulsa "Siguiente" en el recorrido
    Entonces ve el recorrido en la parada "Calendario: la semana entera"

  # Instalar Fresco en la pantalla de inicio (FRESCO-1388)
  @recorrido @solo-manual
  # @solo-manual (FRESCO-1388): Chromium headless no lanza `beforeinstallprompt` ni se hace pasar por Safari de
  # iPhone, así que Playwright no puede llegar a esta parada. La lógica (estado de instalación, parada condicional,
  # botones y textos) está en tests unitarios. Re-comprobar a mano en Chrome de Android y en Safari de iPhone
  # cuando se toque el recorrido o la fila de Configuración.
# Cubierto por: components/onboarding/first-visit-tour/first-visit-tour.test.tsx
# Tests: "a browser that offers installation walks six stops and ends on the offer, with Instalar and Ahora no"; "Instalar opens the browser dialog and ends the tour"
  Escenario: En un navegador que permite instalar, la última parada del recorrido lo propone
    Dado que Laura entra por primera vez desde Chrome en Android y Fresco no está instalada
    Cuando llega a la última parada del recorrido
    Entonces ve "Añade Fresco a tu pantalla de inicio" con los botones "Instalar" y "Ahora no"
    Y al pulsar "Instalar" se abre el diálogo de instalación del navegador

  @recorrido @solo-manual
  # @solo-manual (FRESCO-1388): misma razón que el escenario anterior.
# Cubierto por: components/onboarding/first-visit-tour/first-visit-tour.test.tsx
# Tests: "Ahora no ends the tour without opening the browser dialog"
  Escenario: "Ahora no" cierra el recorrido sin instalar
    Dado que Laura está en la parada de instalación
    Cuando pulsa "Ahora no"
    Entonces el recorrido se cierra
    Y Fresco no vuelve a proponer la instalación fuera del recorrido y de Configuración

  @recorrido @solo-manual
  # @solo-manual (FRESCO-1388): misma razón que el escenario anterior.
# Cubierto por: components/profile/ayuda-section.test.tsx
# Tests: "on an iPhone it explains the gesture instead of a button" (y en components/onboarding/first-visit-tour/first-visit-tour.test.tsx: "on an iPhone the stop explains the gesture and the tour ends with Empezar")
  Escenario: En Safari de iPhone se explica cómo instalar
    Dado que Laura usa Safari en iPhone y Fresco no está instalada
    Cuando llega a la parada de instalación o abre Configuración
    Entonces ve "Pulsa Compartir y luego «Añadir a la pantalla de inicio»." en lugar del botón "Instalar"

  @recorrido @solo-manual
  # @solo-manual (FRESCO-1388): misma razón que el escenario anterior.
# Cubierto por: components/profile/ayuda-section.test.tsx
# Tests: "with the browser offering installation, Instalar Fresco opens its dialog directly"; "the tour is then announced with six stops"
  Escenario: Instalar directamente desde Configuración
    Dado que Laura usa Chrome y Fresco no está instalada
    Cuando abre Configuración en /profile y pulsa "Instalar Fresco"
    Entonces se abre el diálogo de instalación del navegador sin pasar por el recorrido

  @recorrido @solo-manual
  # @solo-manual (FRESCO-1388): Playwright no abre Fresco como app instalada.
# Cubierto por: components/profile/ayuda-section.test.tsx
# Tests: "opened from the home screen icon, it says Fresco is already there and the tour has five stops" (y en components/onboarding/first-visit-tour/first-visit-tour.test.tsx: "with Fresco already installed the tour keeps five stops and none proposes installing")
  Escenario: Con Fresco ya instalada no se propone instalar
    Dado que Laura abre Fresco desde el icono de su pantalla de inicio
    Cuando repasa el recorrido desde Configuración
    Entonces el recorrido tiene cinco paradas y ninguna propone instalar
    Y Configuración muestra "Ya tienes Fresco en tu pantalla de inicio." sin botón de instalar

  @recorrido @solo-manual
  # @solo-manual (FRESCO-1388): Playwright no lanza Firefox en esta suite; el texto lo fijan los tests unitarios.
  # Chrome antes de su oferta, Chrome con Fresco ya instalada pero abierta en una pestaña y Safari en Mac no ven
  # esta frase ni la fila: no se sabe si pueden instalar ("a browser whose ability is not known yet gets no install row and a five-stop tour").
# Cubierto por: components/profile/ayuda-section.test.tsx
# Tests: "Firefox on a desktop, which cannot install it, points to one that can" (y en lib/tour/tour-stops.test.ts: "with Fresco already installed, or a browser that cannot install it, the tour keeps its five stops")
  Escenario: Navegador que no permite instalar
    Dado que Laura usa un navegador sin instalación de webapps, por ejemplo Firefox de escritorio
    Cuando termina el recorrido o abre Configuración
    Entonces el recorrido acaba en la parada anterior, sin parada de instalación
    Y Configuración muestra "Tu navegador no permite instalar Fresco. Ábrela en Chrome, Edge o Safari."

  # Avisos por correo (FRESCO-1392)
  # Automatizado: tests/steps/avisos-correo.steps.ts (FRESCO-1392)
  @perfil @avisos-correo @automatizado
  Escenario: El correo de avisos empieza apagado
    Dado que Laura está en /profile
    Entonces ve el interruptor "Avisos por correo" apagado

  @perfil @avisos-correo @automatizado
  Escenario: Laura activa los avisos por correo
    Dado que Laura está en /profile
    Cuando enciende el interruptor "Avisos por correo"
    Entonces el interruptor "Avisos por correo" sigue encendido al recargar la página

  @perfil @avisos-correo @automatizado
  Escenario: Laura se da de baja desde un correo
    Dado que Laura activó los avisos por correo y recibió un correo de avisos
    Cuando abre el enlace "Darme de baja" del correo, sin haber iniciado sesión
    Y pulsa el botón "Darme de baja" de la página
    Entonces ve "Ya no te enviaremos avisos por correo."
    Y al abrir su perfil el interruptor "Avisos por correo" está apagado

  @avisos-correo @edge-case @seguridad @automatizado
  Escenario: Un enlace de baja manipulado
    Dado un enlace de baja que no corresponde a ninguna cuenta
    Cuando alguien lo abre, sin haber iniciado sesión
    Y pulsa el botón "Darme de baja" de la página
    Entonces ve "Este enlace no es válido. Puedes desactivar los avisos desde tu perfil."

  # Visita diaria (FRESCO-1439): la fecha que deciden los correos del lunes y del quinto día
  # Automatizado: tests/steps/visita-diaria.steps.ts (FRESCO-1439)
  # Corre contra el runtime real de Next: el Chrome de Playwright manda `sec-fetch-dest: empty` incluso en cargas
  # completas, así que el proxy no la cuenta y solo la baliza del cliente puede escribirla.
  @avisos-correo @visita-diaria @automatizado
  Escenario: La primera visita del día queda registrada aunque Laura solo navegue dentro de la app
    Dado que Laura inicia sesión y aún no tiene ninguna visita registrada
    Cuando pasa a otra página desde la navegación sin recargar
    Entonces su visita del día queda registrada

  # ==========================================================================
  # Notas de infraestructura (no son Gherkin ejecutable, pero son causística
  # real encontrada en pruebas en vivo — checklist para no repetir)
  # ==========================================================================
  #
  # - Toda migración nueva en supabase/migrations/ debe aplicarse contra la
  #   DB real (list_migrations vía MCP) — el repo puede tener .sql sin aplicar.
  # - Toda Edge Function nueva debe deployarse (list_edge_functions vía MCP)
  #   — el código puede existir sin estar nunca desplegado.
  # - Toda tabla nueva con RLS necesita, además de las policies, el GRANT de
  #   tabla para el rol `authenticated` (y `anon` si aplica) — RLS sin GRANT
  #   bloquea todo; GRANT sin política de rol correcto también bloquea todo.
  # - El modelo de Gemini pineado en supabase/functions/_shared/gemini.ts
  #   puede quedar deprecado por Google sin aviso — verificar contra
  #   ListModels si un 404/"no longer available" aparece en vivo.
  # - Un componente con handler de evento (onClick) SIN 'use client', renderizado
  #   directo desde una página Server Component, crashea toda la página
  #   ("Event handlers cannot be passed to Client Component props") -- no
  #   basta con que compile/typecheck limpio, solo se ve en vivo en el
  #   navegador. Encontrado en RecipeCard (bug real desde FRESCO-69,
  #   2026-08-03, sin detectar hasta esta sesión de pruebas en vivo).
  # - 2026-08-08, reporte real de producción (iPhone, wifi): "No pudimos
  #   guardar tu perfil o generar tu menú" en el paso 3 del onboarding con
  #   TODAS las opciones marcadas (7 dietas + 6 alérgenos + 14 ingredientes
  #   en el paso 1). Investigado a fondo: la combinatoria exacta reportada
  #   deja 128 recetas seguras en el catálogo (muy por encima del mínimo de
  #   21), y el mismo flujo reproducido vía Playwright contra producción
  #   real dio 200 limpio — no se pudo reproducir de forma determinista. La
  #   causa real queda sin confirmar (sospecha: primera carga real contra el
  #   `production` recién creado ese mismo día). Lo que SÍ se confirmó y
  #   arregló: el catch de app/onboarding/page.tsx colapsaba todo fallo
  #   (red, sesión expirada, error de servidor, catálogo insuficiente) en un
  #   único mensaje genérico, sin dar ninguna pista real. Ahora diferencia
  #   4 casos reales (TypeError de red, UserProfileError, EdgeFunctionError
  #   422, EdgeFunctionError otro status) — si vuelve a pasar, el mensaje va
  #   a decir qué fue de verdad.
  # - Variables de entorno añadidas a Vercel vía CLI/dashboard DESPUÉS de un
  #   build no se aplican a deploys ya corriendo — hace falta un redeploy
  #   explícito. Encontrado en 2026-08-19: STRIPE_WEBHOOK_SECRET y
  #   SUPABASE_SERVICE_ROLE_KEY se añadieron a prod y staging pero el
  #   webhook de Stripe siguió fallando hasta redesplegar ambos entornos.
  # - El rol service_role de Postgres NO tiene privilegios de tabla por
  #   defecto — necesita su propio GRANT (además de cualquier policy RLS),
  #   igual que `authenticated`/`anon`. Encontrado en 2026-08-19:
  #   service_role nunca tuvo GRANT SELECT/UPDATE sobre user_profiles, así
  #   que el webhook de Stripe devolvía 200 a Stripe pero el UPDATE a
  #   Supabase fallaba en silencio — la épica EPIC-FRESCO-227 entera nunca
  #   funcionó de punta a punta en producción hasta arreglar esto
  #   (migración 20260819124500_grant_service_role_user_profiles_privileges.sql).
  # - `stripe_api_search` (Stripe MCP) no encuentra operaciones poco
  #   comunes (attach de payment method, pay/retry de invoice, mark
  #   uncollectible) — hay que adivinar el operation id y llamar
  #   `stripe_api_details`/`stripe_api_write` directo. El formulario de
  #   tarjeta hospedado por Stripe (Checkout y Billing Portal) es un
  #   iframe anidado, accesible con refs normales de playwright-cli sin
  #   tratamiento especial.
  # - Checkbox del design system y objetivo táctil (FRESCO-491, cerró un
  #   hallazgo de la auditoría Playwright): `components/ui/checkbox.tsx`
  #   medía 20px (size-5). Los usos envueltos en <label> (signup
  #   `accept_terms_checkbox`, filtros de recetas) tenían zona activable
  #   grande vía el label — nunca fueron violación. Los usos sueltos sin
  #   label (rejilla de planificación del onboarding en celda de tabla,
  #   lista de la compra) sí estaban por debajo del mínimo de 24px de WCAG
  #   2.5.8. Resuelto subiendo el componente compartido a size-6 (24px);
  #   el icono Check pasó a size-4. Verificado en vivo en los 4
  #   consumidores sin rotura de layout.
