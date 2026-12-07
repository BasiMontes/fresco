import { describe, expect, it } from 'bun:test';
import { MONDAY_PLAN_REMINDER_SUBJECT, renderMondayPlanReminderEmailHtml } from './monday-plan-reminder';

/** FRESCO-1393: subject, button and unsubscribe link come from the closing criterion; the body copy is the owner's. */
describe('renderMondayPlanReminderEmailHtml', () => {
  const html = renderMondayPlanReminderEmailHtml({
    menuUrl: 'https://fresco-pro.vercel.app/menu',
    unsubscribeUrl: 'https://fresco-pro.vercel.app/baja-avisos?token=0b6f6c1e-1111-4222-8333-944445555666',
  });

  it('carries the subject the story fixes', () => {
    expect(MONDAY_PLAN_REMINDER_SUBJECT).toBe('Tu menú de la semana está sin hacer');
    expect(html).toContain(`<title>${MONDAY_PLAN_REMINDER_SUBJECT}</title>`);
  });

  it('the "Planificar mi semana" button opens /menu', () => {
    expect(html).toMatch(/<a href="https:\/\/fresco-pro\.vercel\.app\/menu"[^>]*class="cta-button[^>]*>\s*Planificar mi semana\s*<\/a>/);
  });

  it('the "Darme de baja" link carries the person\'s token', () => {
    expect(html).toMatch(/<a href="https:\/\/fresco-pro\.vercel\.app\/baja-avisos\?token=0b6f6c1e-1111-4222-8333-944445555666"[^>]*>Darme de baja<\/a>/);
  });

  it('says why it arrives and how often', () => {
    expect(html).toContain('Tu semana aún no tiene menú');
    expect(html).toContain('Todavía no has planificado el menú de esta semana. En un par de minutos lo tienes listo y sabrás qué comprar.');
    expect(html).toContain('Te escribimos porque activaste «Avisos por correo» en Fresco. Como mucho, un correo de avisos a la semana.');
  });

  it('escapes the links it is given', () => {
    const odd = renderMondayPlanReminderEmailHtml({ menuUrl: 'https://x.test/menu?a=1&b="2"', unsubscribeUrl: 'https://x.test/baja-avisos?token=<t>' });

    expect(odd).toContain('href="https://x.test/menu?a=1&amp;b=&quot;2&quot;"');
    expect(odd).toContain('href="https://x.test/baja-avisos?token=&lt;t&gt;"');
  });
});
