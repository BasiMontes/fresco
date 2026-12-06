import type { BeforeInstallPromptEvent } from '@/lib/store/install-store';
import { AuthApiError } from '@supabase/supabase-js';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';
import { CookieConsentProvider } from '@/components/legal/cookie-consent-context';
import * as authApi from '@/lib/client-api/auth';
import * as userProfileClient from '@/lib/client-api/user-profile';
import { useAccountModalStore } from '@/lib/store/account-modal-store';
import { useInstallStore } from '@/lib/store/install-store';
import { useTourStore } from '@/lib/store/tour-store';
import { act, fireEvent, renderWithProviders, screen, waitFor } from '@/tests/component-render';
import { AyudaSection } from './ayuda-section';

const FAKE_EMAIL = 'test-user@example.com';

let resetSpy: ReturnType<typeof spyOn<typeof authApi, 'sendPasswordReset'>>;

beforeEach(() => {
  resetSpy = spyOn(authApi, 'sendPasswordReset').mockResolvedValue({ data: {}, error: null });
});

afterEach(() => {
  resetSpy.mockRestore();
  useAccountModalStore.getState().clear();
});

function renderSection(props: Partial<React.ComponentProps<typeof AyudaSection>> = {}) {
  return renderWithProviders(
    <CookieConsentProvider initialDecision="rejected">
      <AyudaSection email={FAKE_EMAIL} planLabel="Plan Free" memberSince="3 de marzo de 2026" preferencesSummary="Vegano · 2 alérgenos" {...props} />
    </CookieConsentProvider>,
  );
}

describe('AyudaSection rows', () => {
  test('lists the two help entries and opens no modal by default', () => {
    renderSection();

    for (const key of ['configuracion', 'faq']) {
      expect(screen.getByTestId(`ayuda_row_${key}`)).toBeInTheDocument();
    }
    expect(screen.queryByTestId('settings_modal')).toBeNull();
    expect(screen.queryByTestId('faq_modal')).toBeNull();
  });

  // FRESCO-1070: the diet and allergen form moved to its own page; this row is the way in.
  test('the Preferencias row links to the preferences page and shows what is saved', () => {
    renderSection({ preferencesSummary: 'Vegetariano · 3 alérgenos' });

    const row = screen.getByTestId('profile_row_preferencias');

    expect(row.tagName).toBe('A');
    expect(row).toHaveAttribute('href', '/profile/preferences');
    expect(row).toHaveTextContent('Preferencias');
    expect(row).toHaveTextContent('Vegetariano · 3 alérgenos');
  });

  test('the Preferencias row comes first, above Configuración and FAQ', () => {
    renderSection();

    const rows = ['profile_row_preferencias', 'ayuda_row_configuracion', 'ayuda_row_faq'].map(id => screen.getByTestId(id));

    expect(rows[0].compareDocumentPosition(rows[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(rows[1].compareDocumentPosition(rows[2]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // FRESCO-1070: the legal rows live in the "Legal" card now, not in this list.
  test('does not list the legal rows any more', () => {
    renderSection();

    for (const key of ['privacidad', 'terminos', 'cookies']) {
      expect(screen.queryByTestId(`ayuda_row_${key}`)).toBeNull();
    }
  });

  test('FAQ opens the frequently asked questions', () => {
    renderSection();

    fireEvent.click(screen.getByTestId('ayuda_row_faq'));

    expect(screen.getByTestId('faq_modal')).toBeInTheDocument();
    expect(screen.getByText('¿Puedo borrar mis datos?')).toBeInTheDocument();
  });
});

// regression.feature, "El FAQ de Ayuda describe correctamente cómo se genera el menú": Gemini was removed in 2026-08
// and the menu is built by a deterministic algorithm, so the answer must say so and must not name Gemini.
describe('AyudaSection FAQ menu-generation answer', () => {
  test('describes a deterministic process and never names Gemini or claims an AI picks the recipes', () => {
    renderSection();

    fireEvent.click(screen.getByTestId('ayuda_row_faq'));

    const answer = screen.getByText('¿Cómo genera Fresco mi menú semanal?').parentElement?.textContent ?? '';
    expect(answer).toContain('determinista');
    expect(answer).not.toMatch(/gemini/i);
    // The only AI mentions left are negations: "No es una IA ..." and "sin llamadas a ningún modelo de IA".
    expect(answer).toContain('No es una IA');
    expect(answer).toContain('sin llamadas a ningún modelo de IA');
    expect(answer).not.toMatch(/con IA|asistid[ao] por IA|impulsad[ao] por IA|inteligencia artificial/i);
  });
});

describe('AyudaSection settings modal', () => {
  test('shows email, plan and member-since date', () => {
    renderSection();

    fireEvent.click(screen.getByTestId('ayuda_row_configuracion'));

    const modal = screen.getByTestId('settings_modal');
    expect(modal).toHaveTextContent(FAKE_EMAIL);
    expect(modal).toHaveTextContent('Plan Free');
    expect(modal).toHaveTextContent('Miembro desde');
    expect(modal).toHaveTextContent('3 de marzo de 2026');
  });

  test('falls back to Invitada for a guest with an empty email and hides a missing date', () => {
    renderSection({ email: '', memberSince: null });

    fireEvent.click(screen.getByTestId('ayuda_row_configuracion'));

    const modal = screen.getByTestId('settings_modal');
    expect(modal).toHaveTextContent('Invitada');
    expect(modal).not.toHaveTextContent('Miembro desde');
  });

  test('sends the password reset link and confirms it', async () => {
    renderSection();
    fireEvent.click(screen.getByTestId('ayuda_row_configuracion'));

    fireEvent.click(screen.getByTestId('cambiar_contrasena_button'));

    expect(await screen.findByTestId('password_reset_sent_message')).toHaveTextContent(FAKE_EMAIL);
    expect(resetSpy).toHaveBeenCalledWith({ email: FAKE_EMAIL, captchaToken: null });
    expect(screen.queryByTestId('cambiar_contrasena_button')).toBeNull();
  });

  test('tells her when the link could not be sent and lets her retry', async () => {
    resetSpy.mockResolvedValueOnce({ data: null, error: new AuthApiError('rate limited', 429, 'over_email_send_rate_limit') });
    renderSection();
    fireEvent.click(screen.getByTestId('ayuda_row_configuracion'));

    fireEvent.click(screen.getByTestId('cambiar_contrasena_button'));

    expect(await screen.findByTestId('password_reset_error_message')).toBeInTheDocument();
    expect(screen.queryByTestId('password_reset_sent_message')).toBeNull();
    await waitFor(() => expect(screen.getByTestId('cambiar_contrasena_button')).not.toBeDisabled());
  });
});

// FRESCO-1197: the first-visit tour can be replayed from the settings modal. Registered accounts only,
// and replaying changes nothing on the account.
describe('AyudaSection first-visit tour replay', () => {
  afterEach(() => {
    useTourStore.getState().clear();
  });

  test('offers the tour in the settings modal to a registered account', () => {
    renderSection();

    fireEvent.click(screen.getByTestId('ayuda_row_configuracion'));

    const modal = screen.getByTestId('settings_modal');
    expect(modal).toHaveTextContent('Recorrido');
    expect(modal).toHaveTextContent('No cambia ningún dato de tu cuenta.');
    expect(screen.getByTestId('ver_recorrido_button')).toHaveTextContent('Ver el recorrido');
  });

  test('does not offer it to a guest, who never gets the tour', () => {
    renderSection({ email: '' });

    fireEvent.click(screen.getByTestId('ayuda_row_configuracion'));

    expect(screen.queryByTestId('ver_recorrido_button')).toBeNull();
  });

  test('closes the modal and asks for the tour, without touching the account', async () => {
    const markSpy = spyOn(userProfileClient, 'markTourSeen').mockResolvedValue(undefined);
    renderSection();
    fireEvent.click(screen.getByTestId('ayuda_row_configuracion'));

    fireEvent.click(screen.getByTestId('ver_recorrido_button'));

    expect(useTourStore.getState().replayRequested).toBe(true);
    // The dialog stays mounted through its close transition; waiting for it to unmount spins on
    // happy-dom's timers (FRESCO-419), so the test asserts it is closing.
    expect(screen.getByTestId('settings_modal').className).toContain('is-closing');
    expect(markSpy).not.toHaveBeenCalled();
    markSpy.mockRestore();
  });
});

// FRESCO-1074: the account menu's "Configuración" and "FAQ" open their modal straight away.
describe('AyudaSection account menu requests', () => {
  test('opens the settings modal when it was requested before the page mounted', () => {
    useAccountModalStore.getState().request('configuracion');

    renderSection();

    expect(screen.getByTestId('settings_modal')).toBeInTheDocument();
    expect(screen.queryByTestId('faq_modal')).toBeNull();
  });

  test('opens the FAQ modal when it was requested before the page mounted', () => {
    useAccountModalStore.getState().request('faq');

    renderSection();

    expect(screen.getByTestId('faq_modal')).toBeInTheDocument();
    expect(screen.queryByTestId('settings_modal')).toBeNull();
  });

  // Already on /profile nothing remounts: the request arrives while the section is on screen.
  test('opens the modal when it is requested while the page is already open', () => {
    renderSection();
    expect(screen.queryByTestId('faq_modal')).toBeNull();

    act(() => useAccountModalStore.getState().request('faq'));

    expect(screen.getByTestId('faq_modal')).toBeInTheDocument();
  });

  test('opens nothing when nothing was requested', () => {
    renderSection();

    expect(screen.queryByTestId('settings_modal')).toBeNull();
    expect(screen.queryByTestId('faq_modal')).toBeNull();
  });

  // A request is used up: closing the modal must not bring it back, and asking again must work.
  test('consumes the request, so the same entry works again after the modal is closed', () => {
    useAccountModalStore.getState().request('configuracion');
    renderSection();
    expect(useAccountModalStore.getState().requested).toBeNull();

    fireEvent.click(screen.getByTestId('settings_modal_close_button'));
    expect(screen.getByTestId('settings_modal')).toHaveClass('is-closing');

    act(() => useAccountModalStore.getState().request('configuracion'));

    expect(screen.getByTestId('settings_modal')).not.toHaveClass('is-closing');
  });
});

// FRESCO-1388: Configuración offers adding Fresco to the home screen without going through the tour.
describe('AyudaSection install row', () => {
  // bun runs every test file in one process: put happy-dom's own matchMedia back for the files that follow.
  let originalMatchMedia: PropertyDescriptor | undefined;
  beforeAll(() => { originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia'); });
  afterAll(() => {
    if (originalMatchMedia) { Object.defineProperty(window, 'matchMedia', originalMatchMedia); }
    else { delete (window as { matchMedia?: unknown }).matchMedia; }
  });

  function setUserAgent(userAgent: string) {
    Object.defineProperty(window.navigator, 'userAgent', { configurable: true, value: userAgent });
  }

  function setStandalone(matches: boolean) {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (query: string) => ({ matches: matches && query === '(display-mode: standalone)', media: query, addEventListener: () => {}, removeEventListener: () => {} }),
    });
  }

  function offerInstall() {
    const prompt = mock(async () => {});
    useInstallStore.getState().receiveOffer({ prompt } as unknown as BeforeInstallPromptEvent);
    return prompt;
  }

  function openSettings() {
    renderSection();
    fireEvent.click(screen.getByTestId('ayuda_row_configuracion'));
  }

  beforeEach(() => {
    useInstallStore.getState().clear();
    setStandalone(false);
  });

  afterEach(() => {
    // The section may still be mounted here: clearing the store re-renders it.
    act(() => { useInstallStore.getState().clear(); });
    delete (window.navigator as { userAgent?: string }).userAgent;
  });

  test('with the browser offering installation, Instalar Fresco opens its dialog directly', () => {
    const prompt = offerInstall();
    openSettings();

    expect(screen.getByTestId('settings_modal')).toHaveTextContent('Instalar la app');
    fireEvent.click(screen.getByTestId('instalar_fresco_button'));

    expect(prompt).toHaveBeenCalledTimes(1);
  });

  test('once its offer is used, the button goes away instead of doing nothing', () => {
    offerInstall();
    openSettings();

    fireEvent.click(screen.getByTestId('instalar_fresco_button'));

    expect(screen.queryByTestId('instalar_fresco_button')).toBeNull();
  });

  test('the tour is then announced with six stops', () => {
    offerInstall();
    openSettings();

    expect(screen.getByTestId('recorrido_description')).toHaveTextContent('Repasa en seis paradas cómo funciona Fresco.');
  });

  test('on an iPhone it explains the gesture instead of a button', () => {
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile/15E148 Safari/604.1');
    openSettings();

    expect(screen.getByTestId('install_status_message')).toHaveTextContent('Pulsa Compartir y luego «Añadir a la pantalla de inicio».');
    expect(screen.queryByTestId('instalar_fresco_button')).toBeNull();
  });

  test('opened from the home screen icon, it says Fresco is already there and the tour has five stops', () => {
    setStandalone(true);
    openSettings();

    expect(screen.getByTestId('install_status_message')).toHaveTextContent('Ya tienes Fresco en tu pantalla de inicio.');
    expect(screen.queryByTestId('instalar_fresco_button')).toBeNull();
    expect(screen.getByTestId('recorrido_description')).toHaveTextContent('Repasa en cinco paradas cómo funciona Fresco.');
  });

  test('Firefox on a desktop, which cannot install it, points to one that can', () => {
    setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0');
    openSettings();

    expect(screen.getByTestId('install_status_message')).toHaveTextContent('Tu navegador no permite instalar Fresco. Ábrela en Chrome, Edge o Safari.');
    expect(screen.queryByTestId('instalar_fresco_button')).toBeNull();
  });

  // Chrome before its offer, or with Fresco installed but open in a tab, and Safari on a Mac: nothing to promise or deny.
  test('a browser whose ability is not known yet gets no install row and a five-stop tour', () => {
    setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0 Safari/537.36');
    openSettings();

    expect(screen.queryByTestId('install_row')).toBeNull();
    expect(screen.getByTestId('recorrido_description')).toHaveTextContent('Repasa en cinco paradas cómo funciona Fresco.');
  });
});
