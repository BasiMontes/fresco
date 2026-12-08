import { describe, expect, it } from 'bun:test';
import { INACTIVE_USER_SUBJECT, renderInactiveUserEmailHtml } from './inactive-user';

/** FRESCO-1394: subject, button and unsubscribe link come from the closing criterion; the body copy is the owner's. */
describe('renderInactiveUserEmailHtml', () => {
  const html = renderInactiveUserEmailHtml({
    menuUrl: 'https://fresco-pro.vercel.app/menu',
    unsubscribeUrl: 'https://fresco-pro.vercel.app/baja-avisos?token=0b6f6c1e-1111-4222-8333-944445555666',
  });

  it('carries the subject the story fixes', () => {
    expect(INACTIVE_USER_SUBJECT).toBe('Hace días que no pasas por Fresco');
    expect(html).toContain(`<title>${INACTIVE_USER_SUBJECT}</title>`);
  });

  it('the "Abrir Fresco" button opens /menu', () => {
    expect(html).toMatch(/<a href="https:\/\/fresco-pro\.vercel\.app\/menu"[^>]*class="cta-button[^>]*>\s*Abrir Fresco\s*<\/a>/);
  });

  it('the "Darme de baja" link carries the person\'s token', () => {
    expect(html).toMatch(/<a href="https:\/\/fresco-pro\.vercel\.app\/baja-avisos\?token=0b6f6c1e-1111-4222-8333-944445555666"[^>]*>Darme de baja<\/a>/);
  });

  it('says why it arrives and how often', () => {
    expect(html).toContain('Tu menú te está esperando');
    expect(html).toContain('Hace unos días que no entras. Retoma tu planificación en un par de minutos y vuelve a tener claro qué cocinar y qué comprar.');
    expect(html).toContain('Te escribimos porque activaste «Avisos por correo» en Fresco. Como mucho, un correo de avisos a la semana.');
  });

  it('escapes the links it is given', () => {
    const odd = renderInactiveUserEmailHtml({ menuUrl: 'https://x.test/menu?a=1&b="2"', unsubscribeUrl: 'https://x.test/baja-avisos?token=<t>' });

    expect(odd).toContain('href="https://x.test/menu?a=1&amp;b=&quot;2&quot;"');
    expect(odd).toContain('href="https://x.test/baja-avisos?token=&lt;t&gt;"');
  });
});
