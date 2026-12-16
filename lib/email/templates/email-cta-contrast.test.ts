import { describe, expect, test } from 'bun:test';
import { renderInactiveUserEmailHtml } from './inactive-user';
import { renderMondayPlanReminderEmailHtml } from './monday-plan-reminder';
import { renderShoppingReminderEmailHtml } from './shopping-reminder';
import { renderSubscriptionConfirmationEmailHtml } from './subscription-confirmation';

/**
 * FRESCO-1426: the amber button of the branded emails measured 2,65:1 with white text, below the 4,5:1 that
 * WCAG AA asks for 16 px text. DESIGN.md (amber contrast rule, FRESCO-283) pairs an amber fill with the near-black
 * text token, never white. This test reads the real button of each template and measures the pair it ships.
 */

const URL = 'https://fresco-pro.vercel.app/menu';
const UNSUBSCRIBE = 'https://fresco-pro.vercel.app/baja-avisos?token=t';

const emails: Record<string, string> = {
  'Suscripción': renderSubscriptionConfirmationEmailHtml({
    priceFormatted: '4,99 €',
    interval: 'month',
    nextRenewalDateFormatted: '7 de octubre de 2026',
    manageSubscriptionUrl: 'https://fresco-pro.vercel.app/profile',
  }),
  'Aviso de cinco días sin entrar': renderInactiveUserEmailHtml({ menuUrl: URL, unsubscribeUrl: UNSUBSCRIBE }),
  'Aviso de hacer la compra': renderShoppingReminderEmailHtml({ listUrl: 'https://fresco-pro.vercel.app/shopping-list?semana=2026-W51', unsubscribeUrl: UNSUBSCRIBE }),
  'Aviso del lunes': renderMondayPlanReminderEmailHtml({ menuUrl: URL, unsubscribeUrl: UNSUBSCRIBE }),
};

/** WCAG 2.x relative luminance of a `#RRGGBB` colour. */
function luminance(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(foreground: string, background: string): number {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

/** The inline `background-color` and `color` of the `cta-button` anchor. */
function buttonColors(html: string): { background: string, text: string } {
  const style = html.match(/<a\s[^>]*class="cta-button[^"]*"[^>]*style="([^"]*)"/)?.[1] ?? '';
  return {
    background: style.match(/background-color:\s*(#[0-9a-f]{6})/i)?.[1] ?? '',
    text: style.match(/(?:^|;)\s*color:\s*(#[0-9a-f]{6})/i)?.[1] ?? '',
  };
}

describe.each(Object.entries(emails))('%s', (_name, html) => {
  test('the button label reaches 4,5:1 against its fill', () => {
    const { background, text } = buttonColors(html);

    expect(background).not.toBe('');
    expect(text).not.toBe('');
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });

  test('the button keeps the brand amber as its fill', () => {
    expect(buttonColors(html).background.toUpperCase()).toBe('#DF8C26');
  });
});
