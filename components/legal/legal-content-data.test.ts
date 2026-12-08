import { describe, expect, test } from 'bun:test';
import { CONTACT_EMAIL, PRIVACY_SECTIONS, TERMS_SECTIONS } from './legal-content-data';

// FRESCO-790 (A6-P2): the shopping list shows supermarket prices, so the Terms
// must say they are indicative, where they come from and that the chain sets them.
describe('TERMS_SECTIONS — supermarket prices (FRESCO-790)', () => {
  const seccion = TERMS_SECTIONS.find(s => s.title === 'Precios y enlaces de supermercados');

  test('has a section on supermarket prices and links', () => {
    expect(seccion).toBeDefined();
  });

  test('says the prices are indicative, dated, and set by the chain', () => {
    expect(seccion!.body).toContain('a título orientativo');
    expect(seccion!.body).toContain('la fecha en que se observaron');
    expect(seccion!.body).toContain('la cadena es quien fija el precio');
  });

  test('names no specific chain, so switching one off needs no legal text change', () => {
    expect(seccion!.body).not.toMatch(/mercadona|consum/i);
  });
});

// FRESCO-1004 (A7-LAUNCH-05): the Terms grant the 14-day withdrawal; they must also say how to exercise it.
describe('TERMS_SECTIONS — how to withdraw (FRESCO-1004)', () => {
  const seccion = TERMS_SECTIONS.find(s => s.title === 'Cómo ejercer el derecho de desistimiento');

  test('has its own section, right after the subscription one', () => {
    const titles = TERMS_SECTIONS.map(s => s.title);

    expect(seccion).toBeDefined();
    expect(titles.indexOf(seccion!.title)).toBe(titles.indexOf('Suscripción, Renovación y Derecho de Desistimiento') + 1);
  });

  test('says the channel, the deadline, the refund and gives a model text', () => {
    expect(seccion!.body).toContain(CONTACT_EMAIL);
    expect(seccion!.body).toContain('14 días naturales');
    expect(seccion!.body).toContain('te devolvemos todo lo que pagaste');
    expect(seccion!.body).toContain('A la atención de Fresco');
  });

  test('says that cancelling from the profile is not the withdrawal notice', () => {
    expect(seccion!.body).toContain('no sustituye este aviso');
  });
});

// FRESCO-1008 (audit 7b A7-PRIV-03..06): the privacy policy has to say what the code does.
describe('PRIVACY_SECTIONS — waitlist, guests and religious belief (FRESCO-1008)', () => {
  const section = (title: string) => PRIVACY_SECTIONS.find(s => s.title === title)!;

  test('has a Lista de Espera section: purpose, consent base, confirmation, retention and how to leave', () => {
    const body = section('Lista de Espera').body;

    expect(body).toContain('solo para avisarte del lanzamiento');
    expect(body).toContain('Art. 6.1.a');
    expect(body).toContain('enlace de confirmación');
    expect(body).toContain('a los 7 días');
    expect(body).toContain('12 meses');
    expect(body).toContain('darte de baja');
  });

  test('says guests are deleted 3 days after creation, with their PostHog data', () => {
    const body = section('Plazo de Conservación').body;

    expect(body).toContain('a los 3 días de haberse creado la sesión');
    expect(body).toContain('PostHog');
    expect(body).not.toContain('período de inactividad');
  });

  test('names the religious belief a halal diet can reveal, as special-category data', () => {
    expect(section('Información que Recopilamos').body).toContain('creencia religiosa');
    expect(section('Base Legal para Datos de Alergias').body).toContain('halal');
  });
});

// FRESCO-1049 (AI-assisted legal analysis, ADR-0066): a liability cap on what a consumer paid can be an abusive clause,
// and the refund rule had to say when the money comes back in full and when only the unused part does.
describe('TERMS_SECTIONS — liability and refund wording (FRESCO-1049)', () => {
  const body = (title: string) => TERMS_SECTIONS.find(s => s.title === title)!.body;

  test('the liability clause has no cap tied to what the user paid', () => {
    const liability = body('Limitación de Responsabilidad');

    expect(liability).not.toContain('últimos 12 meses');
    expect(liability).not.toMatch(/se limita a lo que hayas pagado/);
  });

  test('the liability clause keeps the consumer-law and wilful-misconduct carve-outs', () => {
    const liability = body('Limitación de Responsabilidad');

    expect(liability).toContain('normativa de protección de consumidores');
    expect(liability).toContain('dolo o negligencia grave');
    expect(liability).toContain('daños personales');
  });

  test('the withdrawal clause says when the refund is full and when it is proportional', () => {
    const withdrawal = body('Suscripción, Renovación y Derecho de Desistimiento');

    expect(withdrawal).toContain('te devolvemos el importe íntegro');
    expect(withdrawal).toContain('abonas la parte del servicio ya prestada');
    expect(withdrawal).toContain('te devolvemos el resto');
  });
});

// FRESCO-1104 (A8-LAUNCH-01): the processors named must be the ones that really send mail.
// Every non-Auth confirmation goes through Gmail SMTP while GMAIL_SMTP_APP_PASSWORD is set (lib/email/resend.ts).
describe('PRIVACY_SECTIONS — mail processor (FRESCO-1104)', () => {
  const body = PRIVACY_SECTIONS.find(s => s.body.includes('encargados del tratamiento'))!.body;

  test('names Google/Gmail for the subscription and waitlist confirmation emails', () => {
    expect(body).toContain('Google (servicio de correo SMTP de Gmail');
    expect(body).toContain('confirmación de tu suscripción');
    expect(body).toContain('confirmación de la lista de espera');
  });

  test('does not name Resend, which receives no personal data in production', () => {
    expect(body).not.toContain('Resend');
  });
});

// FRESCO-1392: the notice emails need their own consent (LSSI-CE art. 21, GDPR art. 6.1.a and 7).
describe('PRIVACY_SECTIONS — notice emails (FRESCO-1392)', () => {
  const section = (title: string) => PRIVACY_SECTIONS.find(s => s.title === title)!;

  test('has an Avisos por Correo section: what, the consent base, off by default, how to leave and what is kept', () => {
    const body = section('Avisos por Correo').body;

    expect(body).toContain('como mucho una vez a la semana');
    expect(body).toContain('Art. 6.1.a');
    expect(body).toContain('desactivados hasta que los activas');
    expect(body).toContain('«Darme de baja»');
    expect(body).toContain('sin iniciar sesión');
    expect(body).toContain('desde tu perfil');
    expect(body).toContain('la fecha y la versión del texto que aceptaste');
  });

  test('names the notice emails among the uses based on consent', () => {
    expect(section('Cómo Usamos tu Información').body).toContain('avisos por correo');
  });

  test('FRESCO-1393: says the last visit is kept, why and on what basis, and how long the notice log lives', () => {
    expect(section('Información que Recopilamos').body).toContain('el día de tu última visita');
    expect(section('Cómo Usamos tu Información').body).toContain('no te enviamos el correo del lunes');
    expect(section('Cómo Usamos tu Información').body).toContain('Art. 6.1.f, con derecho de oposición');
    expect(section('Cómo Usamos tu Información').body).toContain('si ya te llegó la notificación del domingo antes de mandarte el correo del lunes');
    expect(section('Cómo Usamos tu Información').body).toContain('Borramos ese registro a las 8 semanas');
  });

  test('FRESCO-1394: says the email after five days without visiting exists, comes once per absence and shares the weekly limit', () => {
    const body = section('Cómo Usamos tu Información').body;

    expect(body).toContain('llevas cinco días sin abrir Fresco, te escribimos un correo para que vuelvas');
    expect(body).toContain('solo una vez por cada ausencia');
    expect(body).toContain('cuenta para el mismo límite de un correo a la semana');
  });

  test('FRESCO-1397: says the shopping email exists, that the two values it needs are kept for every account, and that the email is consent-based and shares the weekly limit', () => {
    const body = section('Cómo Usamos tu Información').body;

    expect(body).toContain('al día siguiente de crear tu menú de la semana te escribimos para que hagas la compra');
    expect(body).toContain('la fecha en que tachas por primera vez un elemento de tu lista y la semana del aviso que cierras');
    expect(body).toContain('en todas las cuentas guardamos la fecha en que tachas por primera vez');
    expect(body).toContain('Este correo va con tu consentimiento y también cuenta para el mismo límite de un correo a la semana');
  });

  test('FRESCO-1393: names Google as the sender of the notice emails', () => {
    expect(section('Encargados del Tratamiento y Transferencias Internacionales').body).toContain('de confirmación de la lista de espera y los avisos por correo');
  });
});
