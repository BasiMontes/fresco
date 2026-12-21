import { CONTACT_EMAIL, LEGAL_ENTITY } from '@/lib/legal/entity';

/**
 * FRESCO-428 — cookie names/durations confirmed against real code:
 * `fresco_cookie_consent` (`lib/consent/cookie-consent.ts`), Supabase's
 * `@supabase/ssr` default naming convention (`sb-<project-ref>-auth-token`,
 * no override configured in `lib/supabase/client.ts`), and PostHog's own
 * documented default persistence key (`ph_<project_api_key>_posthog`,
 * confirmed via Context7 against `/posthog/posthog.com`).
 */
interface CookieTableRow {
  name: string
  provider: string
  purpose: string
  duration: string
  type: 'Técnica' | 'Analítica'
}

export const COOKIE_TABLE: CookieTableRow[] = [
  {
    name: 'fresco_cookie_consent',
    provider: 'Fresco',
    purpose: 'Recordar tu decisión sobre cookies',
    duration: '1 año',
    type: 'Técnica',
  },
  {
    // FRESCO-1340: `lib/menu/budget-warning-preference.ts`.
    name: 'budget_warning_dismissed',
    provider: 'Fresco',
    purpose: 'Recordar en qué semanas cerraste el aviso de presupuesto',
    duration: '35 días',
    type: 'Técnica',
  },
  {
    // FRESCO-1393: `lib/api/user-profile/daily-visit.ts` (DAILY_VISIT_COOKIE), set by `proxy.ts`; httpOnly,
    // it expires at the end of the notice day (the next 18:00 UTC), so at most 24 hours. Classed as
    // technical (no consent) by owner decision on 2026-12-07: first party, no tracking or profiling, set
    // only with a session, and it is what keeps the visit from being written on every page and a notice
    // from going to someone who already came back. Asking consent for it was rejected: a refusal would
    // mean a database write per page or a Monday email to someone who already opened Fresco.
    name: 'fresco_visit',
    provider: 'Fresco',
    purpose: 'Anotar tu visita una sola vez al día',
    duration: 'Como mucho 24 horas',
    type: 'Técnica',
  },
  {
    name: 'sb-<ref>-auth-token',
    provider: 'Supabase',
    purpose: 'Mantener tu sesión iniciada',
    duration: 'Sesión / hasta expirar',
    type: 'Técnica',
  },
  {
    name: 'ph_<clave>_posthog',
    provider: 'PostHog',
    purpose: 'Analítica de uso — solo si aceptas',
    duration: '1 año',
    type: 'Analítica',
  },
  {
    name: '__ph_opt_in_out_<clave>',
    provider: 'PostHog',
    purpose: 'Recordar que rechazaste la analítica (localStorage)',
    duration: 'Hasta que cambies tu decisión',
    type: 'Técnica',
  },
  {
    // FRESCO-1008: the Sentry browser SDK keeps the id of the previous trace in sessionStorage
    // (`sentry_previous_trace`, linked traces). Verified in `@sentry/browser`; it holds no personal data.
    name: 'sentry_previous_trace (sessionStorage)',
    provider: 'Sentry',
    purpose: 'Enlazar los registros de un error técnico con la visita anterior para poder corregirlo. Solo se crea si aceptas las cookies. No contiene datos personales',
    duration: 'Hasta que cierres la pestaña',
    type: 'Técnica',
  },
  {
    // FRESCO-979: `public/sw.js` and its `fresco-offline-v1` cache. Only the offline
    // screen is stored, never a page of the app or any account data.
    name: 'sw.js (service worker) y caché fresco-offline-v1',
    provider: 'Fresco',
    purpose: 'Mostrar una pantalla de aviso cuando no hay conexión. Solo guarda esa pantalla, nunca tus datos ni páginas de la app',
    duration: 'Hasta que borres los datos del sitio',
    type: 'Técnica',
  },
];

// Re-exported: the values live in `lib/legal/entity.ts` (FRESCO-810: `lib/` must not import from `components/`).
export { CONTACT_EMAIL, LEGAL_ENTITY };

interface LegalSubsection {
  title: string
  body: string
}

/**
 * Adapted from an earlier iteration's legal copy (a private prior repo,
 * `frescoapp`, found while researching real text to replace the original
 * one-paragraph placeholder). Not verbatim — corrected against this app's
 * actual current scope before reuse:
 * - Dropped the fictional office address and "Fresco App Inc." — no such
 *   entity or office exists; a fabricated one would be worse than none.
 * - Dropped "integraciones con supermercados" and meal-reminder
 *   notifications — neither exists, and supermarket integrations are
 *   explicitly on `business-model.md`'s Out-of-Scope Blacklist.
 * - Contact is the real Gmail address, not the fabricated `@fresco.app` one
 *   the source repo used.
 * Still explicitly placeholder pending real legal review (DoD) — adapting
 * draft copy is not the same as having counsel review it.
 *
 * 2026-08-08 pass (non-lawyer content review, still a draft — see banner):
 * added the material gaps a real review would flag first — special-
 * category health data (alergias, GDPR Art. 9) had zero consent language;
 * no governing-law/jurisdiction clause existed at all; user-generated
 * content (`recetas_propias`, shipped since the original draft) had no
 * ownership/license clause; GDPR rights list was incomplete (missing
 * portability, objection, restriction, AEPD complaint right); no data
 * retention period was stated; no liability cap/warranty disclaimer
 * existed.
 *
 * FRESCO-430: the legal-entity gap from the original comment above is now
 * closed — see `LEGAL_ENTITY` above. The draft banner is gone.
 *
 * FRESCO-365 (non-lawyer technical review, course-project context — see
 * Jira comment for full scope note): closed the four gaps a real review
 * would flag first on a subscription service — withdrawal right (Ley
 * 3/2014 / TRLGDCU Art. 102-103, mandatory 14-day window + explicit
 * loss-of-right acknowledgment for digital services), auto-renewal /
 * cancellation disclosure for the Stripe Pro subscription (transparency
 * duty for recurring billing), a liability-cap carve-out for the mandatory
 * consumer-protection floor (Art. 86 TRLGDCU — a cap cannot shield willful
 * misconduct, gross negligence, or personal injury), and a fixed deletion
 * SLA + terms-change notice clause. DPO designation remains out of scope
 * (not mandatory at this processing scale).
 */
export const TERMS_SECTIONS: LegalSubsection[] = [
  {
    title: 'Aceptación de los Términos',
    body: `Al acceder y usar Fresco ("el Servicio"), operado por ${LEGAL_ENTITY}, aceptas estar sujeto/a a estos Términos de Servicio. Si no estás de acuerdo con alguna parte, no debes usar el Servicio.`,
  },
  {
    title: 'Descripción del Servicio',
    body: 'Fresco genera menús semanales personalizados a partir de tu dieta, alergias e ingredientes que no te gustan, produce una lista de la compra organizada por pasillo a partir de ese menú, y (Plan Pro) aprende de lo que realmente cocinas y descartas para ajustar futuros menús.',
  },
  {
    title: 'Precios y enlaces de supermercados',
    body: 'La lista de la compra muestra precios y enlaces a productos de supermercados a título orientativo. Los precios proceden de los catálogos públicos de cada cadena, se muestran con la fecha en que se observaron y pueden haber cambiado o no coincidir con los de tienda: la cadena es quien fija el precio, la disponibilidad y las condiciones de venta. Fresco no vende esos productos ni tiene relación comercial con esas cadenas, y, en la medida permitida por la ley, no responde de la exactitud de sus precios. Los nombres y marcas de las cadenas pertenecen a sus titulares.',
  },
  {
    title: 'Cuentas de Usuario',
    body: 'Eres responsable de mantener la confidencialidad de tu cuenta. Al registrarte, aceptas usar el Servicio solo para fines personales y legales, y no intentar interferir con su funcionamiento. El Servicio no está dirigido a menores de 14 años.',
  },
  {
    title: 'Tu Contenido (Recetas Propias)',
    body: 'Las recetas que creas y guardas en tu biblioteca personal siguen siendo tuyas. Al crearlas, nos das una licencia limitada para almacenarlas y mostrártelas a ti dentro del Servicio — nunca las usamos para generar menús de otras personas ni las hacemos públicas.',
  },
  {
    title: 'Propiedad Intelectual de Fresco',
    body: 'El diseño, código y catálogo de recetas propio de Fresco son propiedad de Fresco (o de quien corresponda según la sección anterior, en el caso de tu contenido). No está permitida la ingeniería inversa ni la redistribución no autorizada del Servicio.',
  },
  {
    title: 'Limitación de Responsabilidad',
    body: 'El Servicio se ofrece "tal cual". Los menús y recetas son sugerencias, no un consejo médico o nutricional profesional. Aunque Fresco excluye estructuralmente los alérgenos e ingredientes que declaras, sigues siendo responsable de verificar que cada receta es segura para tu hogar antes de cocinarla. Nada de lo anterior limita los derechos que la normativa de protección de consumidores te reconoce, ni la responsabilidad de Fresco por daños causados con dolo o negligencia grave, ni por daños personales.',
  },
  {
    title: 'Suscripción, Renovación y Derecho de Desistimiento',
    body: 'El Plan Pro es una suscripción de pago recurrente gestionada por Stripe que se renueva automáticamente al final de cada periodo salvo que la canceles antes desde tu perfil; al cancelar, mantienes el acceso hasta el final del periodo ya pagado y no se te cobrará de nuevo. Si contratas el Plan Pro como consumidor en España o la UE, dispones de 14 días naturales desde la contratación para desistir sin justificar el motivo. Si no nos has pedido empezar a prestarte el servicio dentro de ese plazo, te devolvemos el importe íntegro. Si nos pides expresamente empezar antes de que termine y desistes dentro del plazo, abonas la parte del servicio ya prestada hasta el momento en que nos comunicas tu decisión y te devolvemos el resto; pierdes el derecho de desistimiento en el momento en que el servicio se haya ejecutado por completo.',
  },
  // FRESCO-1004: how to exercise the right the section above grants (draft FRESCO-365, clauses 7.2 and 7.3).
  // PROVISIONAL like every legal text here: the lawyer has not validated it (FRESCO-434).
  {
    title: 'Cómo ejercer el derecho de desistimiento',
    body: `Para desistir, díselo a Fresco antes de que pasen 14 días naturales desde que se activó tu suscripción de pago: basta una declaración clara de que quieres desistir, enviada a ${CONTACT_EMAIL}. Puedes usar este modelo, aunque no es obligatorio: «A la atención de Fresco: te comunico que desisto de mi contrato de suscripción al Plan Pro. Contratado el [fecha]. Nombre: [tu nombre]. Correo de tu cuenta de Fresco: [tu correo]. Fecha: [fecha].» Cancelar desde tu perfil, en «Gestionar mi suscripción», detiene las renovaciones, pero no sustituye este aviso: si quieres que conste como desistimiento, escríbenos también. Si desistes en plazo, te devolvemos todo lo que pagaste por esa suscripción, sin demora indebida y como máximo en 14 días naturales desde que conozcamos tu decisión, con el mismo medio de pago que usaste.`,
  },
  {
    title: 'Terminación',
    body: 'Puedes dejar de usar Fresco en cualquier momento y borrar tu cuenta desde tu perfil, lo que elimina tus datos según se describe en la Política de Privacidad. Nos reservamos el derecho de suspender cuentas que violen estos Términos.',
  },
  {
    title: 'Modificaciones de estos Términos',
    body: 'Podemos actualizar estos Términos ocasionalmente. Si el cambio es material, te avisaremos dentro de la aplicación o por correo electrónico con al menos 15 días de antelación a su entrada en vigor. Si sigues usando el Servicio después de esa fecha, se entiende que aceptas los nuevos Términos.',
  },
  {
    title: 'Ley Aplicable y Jurisdicción',
    body: 'Estos Términos se rigen por la legislación española. Para cualquier controversia, ambas partes se someten a los juzgados y tribunales de España, sin perjuicio de los derechos que la normativa de protección de consumidores te reconozca en tu lugar de residencia.',
  },
  {
    title: 'Contacto',
    body: `Si tienes preguntas sobre estos Términos, escríbenos a ${CONTACT_EMAIL}.`,
  },
];

export const PRIVACY_SECTIONS: LegalSubsection[] = [
  {
    title: 'Información que Recopilamos',
    body: 'Correo electrónico; tu dieta y restricciones (alergias, ingredientes que no te gustan — datos de categoría especial bajo el RGPD por su relación con la salud — y, si eliges una dieta halal, un dato que puede revelar tu creencia religiosa, también de categoría especial); cocinas favoritas; tamaño de tu hogar; presupuesto semanal; límites de tiempo de cocina; tu experiencia de cocina y objetivo; qué comidas del día quieres planificar; los menús y listas de la compra que generas; tus recetas propias y tus favoritos. También guardamos el día de tu última visita a Fresco, sin más detalle. Si marcas una receta como cocinada o descartada, registramos esa señal en todos los planes (más abajo, en "Cómo Usamos tu Información"). Si contratas el Plan Pro, también tratamos tus identificadores de cliente y de suscripción de Stripe. Con tu consentimiento, recogemos eventos de uso con fines de analítica y, si activas las notificaciones, tu suscripción push del navegador. Si creas un acceso de voz para un atajo, guardamos una huella de su clave (nunca la clave) junto con sus fechas de creación, caducidad y último uso; quien tenga el atajo puede oír los nombres de los platos de tu menú de hoy, y puedes revocarlo cuando quieras desde tu perfil. Si ocurre un error técnico, registramos su traza para poder solucionarlo.',
  },
  {
    title: 'Base Legal para Datos de Alergias',
    body: 'Tratamos tu información de alergias, ingredientes a evitar y dietas únicamente con tu consentimiento explícito, otorgado al introducirlos en tu perfil — es un dato de categoría especial (Art. 9 RGPD) que usamos exclusivamente para excluir estructuralmente las recetas no seguras o no adecuadas de tus menús. Esto incluye la dieta halal: elegirla puede revelar tu creencia religiosa, y solo la usamos con ese fin. Puedes retirar tu consentimiento borrando esos datos desde tu perfil en cualquier momento.',
  },
  {
    title: 'Cómo Usamos tu Información',
    body: 'Para generar tus menús semanales y tu lista de la compra, como parte del servicio que contratas (Art. 6.1.b RGPD). Registramos si marcas una receta como cocinada o descartada en todos los planes, no solo en Pro: en el Plan Free por nuestro interés legítimo en mejorar el catálogo (Art. 6.1.f, con derecho de oposición) y, además, en el Plan Pro para ajustar tus propios menús futuros como parte del servicio contratado (Art. 6.1.b). Con tu consentimiento (Art. 6.1.a) usamos también analítica de producto, notificaciones push y, si los activas, avisos por correo. Usamos el día de tu última visita para no avisarte de algo que ya has visto: si abres Fresco después de la notificación del domingo, no te enviamos el correo del lunes. Y si activaste los avisos por correo y llevas cinco días sin abrir Fresco, te escribimos un correo para que vuelvas; lo hacemos solo una vez por cada ausencia y cuenta para el mismo límite de un correo a la semana. Lo hacemos por nuestro interés legítimo en no mandarte avisos innecesarios (Art. 6.1.f, con derecho de oposición). Y si activaste los avisos por correo, al día siguiente de crear tu menú de la semana te escribimos para que hagas la compra, solo si aún no has tachado nada en tu lista y no has cerrado ese aviso en la app. Para saberlo, en todas las cuentas guardamos la fecha en que tachas por primera vez un elemento de tu lista y la semana del aviso que cierras; esos dos datos también sirven para mostrarte el aviso «Hacer la compra» en la app, y los tratamos por nuestro interés legítimo en no avisarte de algo que ya has hecho (Art. 6.1.f, con derecho de oposición). Este correo va con tu consentimiento y también cuenta para el mismo límite de un correo a la semana. Guardamos qué avisos te enviamos cada semana, por notificación o por correo, para saber si ya te llegó la notificación del domingo antes de mandarte el correo del lunes y para no escribirte más de un correo de avisos a la semana. Borramos ese registro a las 8 semanas. Si activas el aviso diario de tus platos, guardamos solo el día en que te lo enviamos, durante tres días, para no enviártelo dos veces. Para gestionar tu suscripción y facturación tratamos tus datos por ejecución del contrato y por obligación legal (Art. 6.1.b y 6.1.c). Por esa misma base registramos, ligados a tu cuenta, los eventos de facturación (alta, pago fallido o baja de Pro) y los avisos push que te enviamos, porque son necesarios para cobrarte y avisarte; no dependen de la analítica que aceptas o rechazas.',
  },
  {
    title: 'Encargados del Tratamiento y Transferencias Internacionales',
    body: 'Para prestar el Servicio recurrimos, bajo contrato, a los siguientes proveedores tecnológicos (encargados del tratamiento): Supabase (base de datos y autenticación, alojado en la Unión Europea — Irlanda, con soporte desde EE. UU. amparado en cláusulas contractuales tipo); Stripe (procesamiento de pagos, en Irlanda y EE. UU., amparado en el Data Privacy Framework UE-EE. UU. y cláusulas contractuales tipo); PostHog (analítica de producto, alojado en la UE con acceso de soporte desde EE. UU., amparado en cláusulas contractuales tipo); Sentry (registro de errores técnicos; en tu navegador solo se activa si aceptas las cookies y, en nuestros servidores, registra fallos del Servicio; empresa con sede en EE. UU., amparado en el Data Privacy Framework y/o cláusulas contractuales tipo); Vercel (alojamiento del frontend, en EE. UU., amparado en el Data Privacy Framework); Cloudflare Turnstile (verificación anti-bots al iniciar sesión o registrarte, empresa con sede en EE. UU., amparado en el Data Privacy Framework y cláusulas contractuales tipo); Google (servicio de correo SMTP de Gmail con el que enviamos los correos de acceso, de recuperación de contraseña, de confirmación de tu suscripción, de confirmación de la lista de espera y los avisos por correo, empresa con sede en EE. UU., amparado en el Data Privacy Framework y cláusulas contractuales tipo); y, si activas las notificaciones, el proveedor de mensajería push de tu navegador (p. ej. Google/FCM, Mozilla o Apple), que solo recibe el endpoint cifrado necesario para entregarlas. No vendemos ni alquilamos tus datos personales, ni los compartimos con nadie más allá de estos proveedores necesarios para operar el Servicio.',
  },
  {
    title: 'Plazo de Conservación',
    body: 'Conservamos tus datos mientras tu cuenta esté activa. Si eres invitada (sesión anónima) y no conviertes tu sesión en una cuenta real, tus datos se eliminan automáticamente a los 3 días de haberse creado la sesión, y pedimos también el borrado de la analítica asociada que tengamos en PostHog (en un plazo de unos días). Cuando borras tu cuenta, eliminamos tus datos personales de nuestros sistemas en un plazo máximo de 30 días, salvo la información de facturación que debamos conservar por obligación legal (normativa fiscal y contable española).',
  },
  {
    title: 'Lista de Espera',
    body: 'Si nos dejas tu correo en la lista de espera, lo usamos solo para avisarte del lanzamiento de Fresco, con tu consentimiento (Art. 6.1.a RGPD). Para asegurarnos de que el correo es tuyo, te enviamos un mensaje con un enlace de confirmación: hasta que lo confirmes no te escribimos nada, y si no lo confirmas lo borramos a los 7 días. Una vez confirmado, lo conservamos hasta el lanzamiento y como máximo 12 meses. Puedes darte de baja en cualquier momento con el enlace que lleva ese mismo mensaje, o escribiéndonos, y retirar tu consentimiento no afecta a lo ya hecho. Guardamos junto al correo la fecha y la versión del texto que aceptaste.',
  },
  {
    title: 'Avisos por Correo',
    body: 'Si activas «Avisos por correo» en tu perfil, te escribimos como mucho una vez a la semana cuando haya algo pendiente en Fresco, con tu consentimiento (Art. 6.1.a RGPD). Están desactivados hasta que los activas, y una cuenta de invitada no puede activarlos porque no tiene correo. Cada uno de esos correos lleva un enlace «Darme de baja» que los desactiva sin iniciar sesión, y también puedes desactivarlos cuando quieras desde tu perfil; retirar tu consentimiento no afecta a lo ya hecho. Para poder demostrar tu consentimiento guardamos la fecha y la versión del texto que aceptaste cada vez que los activas, y la fecha cada vez que los desactivas. Lo conservamos mientras tu cuenta exista y lo borramos con ella.',
  },
  {
    title: 'Tus Derechos',
    body: 'Puedes acceder, corregir, eliminar, exportar (portabilidad) o limitar el uso de tu información en cualquier momento desde tu perfil, o escribiéndonos directamente. También puedes oponerte a un tratamiento concreto y, si consideras que no hemos resuelto tu solicitud correctamente, presentar una reclamación ante la Agencia Española de Protección de Datos (AEPD).',
  },
  {
    title: 'Contacto',
    body: `Si tienes preguntas sobre esta Política de Privacidad o quieres ejercer tus derechos, escríbenos a ${CONTACT_EMAIL}.`,
  },
];
