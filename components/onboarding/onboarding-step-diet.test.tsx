import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { useOnboardingStore } from '@/lib/store/onboarding-store';
import { renderWithProviders, screen, setupUser, waitFor } from '@/tests/component-render';
import { OnboardingStepDiet } from './onboarding-step-diet';

/**
 * FRESCO-794 (ADR-0040) — allergies and diet are health data (GDPR art. 9), so
 * the diet step asks for explicit consent once the user picks any of them. The
 * wording is provisional. Only `fetch` is stubbed (`/api/consents`).
 */

const realFetch = globalThis.fetch;
let consentCalls: unknown[] = [];
let consentStatus = 200;

beforeEach(() => {
  useOnboardingStore.getState().reset();
  consentCalls = [];
  consentStatus = 200;
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    consentCalls.push(JSON.parse(init.body as string));
    return new Response(null, { status: consentStatus });
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

function render() {
  return renderWithProviders(<OnboardingStepDiet headingRef={{ current: null }} />);
}

describe('OnboardingStepDiet — health data consent', () => {
  test('no consent block while nothing health-related is selected', () => {
    render();

    expect(screen.queryByTestId('health_consent_block')).toBeNull();
  });

  test('picking an allergen shows the block, unticked, with the hint', async () => {
    const user = setupUser();
    render();

    await user.click(screen.getAllByTestId('alergeno_option')[0]);

    expect(screen.getByTestId('health_consent_block')).toBeTruthy();
    expect(screen.getByTestId<HTMLInputElement>('health_consent_checkbox').checked).toBe(false);
    expect(screen.getByTestId('health_consent_required_hint')).toBeTruthy();
  });

  test('picking a diet chip also shows it (a diet implies allergens, and implied ones are never removed)', async () => {
    const user = setupUser();
    render();

    await user.click(screen.getAllByTestId('dieta_option')[0]);

    expect(screen.getByTestId('health_consent_block')).toBeTruthy();
  });

  test('free text in the diet field shows it too', async () => {
    const user = setupUser();
    render();

    await user.type(screen.getByTestId('dieta_texto_libre_input'), 'celíaca');

    expect(screen.getByTestId('health_consent_block')).toBeTruthy();
  });

  test('ticking records health_data and unlocks the wizard (store flag)', async () => {
    const user = setupUser();
    render();
    await user.click(screen.getAllByTestId('alergeno_option')[0]);

    await user.click(screen.getByTestId('health_consent_checkbox'));

    await waitFor(() => expect(useOnboardingStore.getState().healthDataConsent).toBe(true));
    expect(consentCalls).toEqual([{ kinds: ['health_data'] }]);
    expect(screen.queryByTestId('health_consent_required_hint')).toBeNull();
  });

  test('a failed write shows an error and leaves the consent unticked', async () => {
    consentStatus = 500;
    const user = setupUser();
    render();
    await user.click(screen.getAllByTestId('alergeno_option')[0]);

    await user.click(screen.getByTestId('health_consent_checkbox'));

    await waitFor(() => expect(screen.getByTestId('health_consent_error_message')).toBeTruthy());
    expect(useOnboardingStore.getState().healthDataConsent).toBe(false);
    expect(screen.getByTestId<HTMLInputElement>('health_consent_checkbox').checked).toBe(false);
  });

  test('unticking blocks going on again, without writing anything', async () => {
    useOnboardingStore.setState({ healthDataConsent: true, alergenos: ['gluten'] });
    const user = setupUser();
    render();

    await user.click(screen.getByTestId('health_consent_checkbox'));

    expect(useOnboardingStore.getState().healthDataConsent).toBe(false);
    expect(consentCalls).toHaveLength(0);
  });
});

/**
 * FRESCO-978 — the selectable chips are a `Tag` inside a bare `button`, so the
 * button was only as tall as the chip. Tags went from 16px to 13px text; the
 * button keeps a 44px tap area (WCAG 2.5.5, same as `preferences-form`).
 */
describe('OnboardingStepDiet — chip tap area', () => {
  test('every selectable chip button keeps a 44px minimum height', () => {
    render();

    for (const id of ['dieta_option', 'alergeno_option', 'ingrediente_odiado_option', 'cocina_option']) {
      const buttons = screen.getAllByTestId(id);

      expect(buttons.length).toBeGreaterThan(0);
      for (const button of buttons) {
        expect(button).toHaveClass('min-h-11');
      }
    }
  });
});

describe('OnboardingStepDiet — free-text boxes (FRESCO-1000, audit 7b A7-LOGIC-08)', () => {
  test.each([
    ['dieta_texto_libre_input', 'dieta_texto_libre_aviso'],
    ['ingredientes_odiados_texto_libre_input', 'ingredientes_odiados_texto_libre_aviso'],
  ])('the box %s says next to it that it does not filter, and is described by that note', (input, note) => {
    render();

    expect(screen.getByTestId(note)).toHaveTextContent('no se usa para filtrar');
    expect(screen.getByTestId(input)).toHaveAttribute('aria-describedby', note);
  });

  test('the allergen notice stays next to the allergen chips', () => {
    render();

    expect(screen.getByTestId('alergenos_aviso')).toHaveTextContent('revisa siempre las etiquetas');
  });
});

describe('OnboardingStepDiet — favourite cuisines notice (FRESCO-1232)', () => {
  test('the notice is exactly one element and precedes the first cuisine chip', () => {
    render();

    expect(screen.getAllByTestId('cocinas_pro_aviso')).toHaveLength(1);
    const heading = screen.getByRole('heading', { name: '¿Cuáles son tus cocinas favoritas?' });
    const notice = screen.getByTestId('cocinas_pro_aviso');
    const firstChip = screen.getAllByTestId('cocina_option')[0];

    expect(heading.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(notice.compareDocumentPosition(firstChip) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('it says the personalization is Pro-only and never claims the cuisines change the menu for everyone', () => {
    render();

    const notice = screen.getByTestId('cocinas_pro_aviso');

    expect(notice).toHaveTextContent('Las cocinas favoritas personalizan el menú solo en Pro');
    expect(notice).toHaveTextContent('sin descartar el resto');
    expect(notice.textContent).not.toMatch(/Esto cambia tu lista y tu gasto/);
  });

  test('the free-text cuisines box is not linked to the notice and sits outside it', () => {
    render();

    const input = screen.getByTestId('cocinas_texto_libre_input');
    const notice = screen.getByTestId('cocinas_pro_aviso');

    expect(input).not.toHaveAttribute('aria-describedby');
    expect(notice.contains(input)).toBe(false);
    expect(input.contains(notice)).toBe(false);
    expect(notice.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
