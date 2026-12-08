import { describe, expect, it } from 'bun:test';
import { renderShoppingReminderEmailHtml, SHOPPING_REMINDER_SUBJECT } from './shopping-reminder';

/** FRESCO-1397: subject, button and unsubscribe link come from the closing criterion; the body copy is the owner's. */
describe('renderShoppingReminderEmailHtml', () => {
  const html = renderShoppingReminderEmailHtml({
    listUrl: 'https://fresco-pro.vercel.app/shopping-list?semana=2026-W51',
    unsubscribeUrl: 'https://fresco-pro.vercel.app/baja-avisos?token=0b6f6c1e-1111-4222-8333-944445555666',
  });

  it('carries the subject the story fixes', () => {
    expect(SHOPPING_REMINDER_SUBJECT).toBe('Hora de hacer la compra');
    expect(html).toContain(`<title>${SHOPPING_REMINDER_SUBJECT}</title>`);
  });

  it('the "Ver mi lista" button opens the shopping list of the menu week', () => {
    expect(html).toMatch(/<a href="https:\/\/fresco-pro\.vercel\.app\/shopping-list\?semana=2026-W51"[^>]*class="cta-button[^>]*>\s*Ver mi lista\s*<\/a>/);
  });

  it('the "Darme de baja" link carries the person\'s token', () => {
    expect(html).toMatch(/<a href="https:\/\/fresco-pro\.vercel\.app\/baja-avisos\?token=0b6f6c1e-1111-4222-8333-944445555666"[^>]*>Darme de baja<\/a>/);
  });

  it('says why it arrives and how often', () => {
    expect(html).toContain('Tu lista de la compra está lista');
    expect(html).toContain('Ya tienes menú para esta semana. Abre tu lista, tacha lo que compres y ten claro qué te falta.');
    expect(html).toContain('Te escribimos porque activaste «Avisos por correo» en Fresco. Como mucho, un correo de avisos a la semana.');
  });

  it('escapes the links it is given', () => {
    const odd = renderShoppingReminderEmailHtml({ listUrl: 'https://x.test/shopping-list?a=1&b="2"', unsubscribeUrl: 'https://x.test/baja-avisos?token=<t>' });

    expect(odd).toContain('href="https://x.test/shopping-list?a=1&amp;b=&quot;2&quot;"');
    expect(odd).toContain('href="https://x.test/baja-avisos?token=&lt;t&gt;"');
  });
});
