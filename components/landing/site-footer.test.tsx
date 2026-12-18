import { describe, expect, test } from 'bun:test';
import { CookieConsentProvider } from '@/components/legal/cookie-consent-context';
import { renderWithProviders, screen } from '@/tests/component-render';
import { SiteFooter } from './site-footer';
import '@/tests/mocks/next-navigation';

// The copyright line computes the year, so it never goes stale (it once said 2025 in 2026).
describe('SiteFooter', () => {
  test('the copyright line shows the current year', () => {
    renderWithProviders(<CookieConsentProvider initialDecision="rejected"><SiteFooter /></CookieConsentProvider>);

    const line = screen.getByRole('contentinfo').querySelector('p');
    expect(line?.textContent).toContain(`© ${new Date().getFullYear()} Fresco`);
  });

  test('FRESCO-1452: the wordmark is decoration behind the links, and every link keeps its test id', () => {
    renderWithProviders(<CookieConsentProvider initialDecision="rejected"><SiteFooter /></CookieConsentProvider>);

    const footer = screen.getByRole('contentinfo');
    const wordmark = footer.querySelector('.footer-wordmark');
    expect(wordmark).not.toBeNull();
    expect(wordmark?.getAttribute('aria-hidden')).toBe('true');
    // the links sit in a layer above it
    expect(footer.querySelector('.z-10 [data-testid="site_footer_cookie_settings_link"]')).not.toBeNull();
    // the small logo it replaces is gone: the brand name lives in the copyright line
    expect(footer.querySelector('img')).toBeNull();

    for (const id of [
      'site_footer_legal_privacidad_link',
      'site_footer_legal_terminos_link',
      'site_footer_legal_cookies_link',
      'site_footer_legal_contacto_link',
      'site_footer_sobre-nosotros_link',
      'site_footer_cookie_settings_link',
    ]) {
      expect(footer.querySelector(`[data-testid="${id}"]`)).not.toBeNull();
    }
  });
});
