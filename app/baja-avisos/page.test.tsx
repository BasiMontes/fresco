import { describe, expect, test } from 'bun:test';
import { CookieConsentProvider } from '@/components/legal/cookie-consent-context';
import { renderWithProviders, screen } from '@/tests/component-render';
import NoticeEmailsUnsubscribePage, { metadata } from './page';
import '@/tests/mocks/next-navigation';

// FRESCO-1392 — the page the "Darme de baja" link of a notice email opens. The token is a uuid; anything
// else is an invalid link shown without touching the database. The unsubscribe is a button, never done
// on load, so a mail scanner that fetches the link changes nothing.

const TOKEN = '3f1c2b9a-6d4e-4f8a-9b7c-1a2b3c4d5e6f';

const renderPage = async (searchParams: { token?: string }) => {
  renderWithProviders(<CookieConsentProvider initialDecision="rejected">{await NoticeEmailsUnsubscribePage({ searchParams: Promise.resolve(searchParams) })}</CookieConsentProvider>);
};

describe('NoticeEmailsUnsubscribePage', () => {
  test('is kept out of search engines', () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  test('a well-formed token offers the "Darme de baja" button', async () => {
    await renderPage({ token: TOKEN });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Avisos por correo');
    expect(screen.getByTestId('notice_emails_unsubscribe_button')).toHaveTextContent('Darme de baja');
    expect(screen.queryByTestId('notice_emails_link_invalid')).toBeNull();
  });

  test('a missing token is an invalid link that points to the profile', async () => {
    await renderPage({});
    expect(screen.getByTestId('notice_emails_link_invalid')).toHaveTextContent('Este enlace no es válido. Puedes desactivar los avisos desde tu perfil.');
    expect(screen.queryByTestId('notice_emails_unsubscribe_button')).toBeNull();
  });

  test('a malformed token is an invalid link', async () => {
    await renderPage({ token: `${TOKEN}x` });
    expect(screen.getByTestId('notice_emails_link_invalid')).toBeInTheDocument();
  });
});
