import { describe, expect, test } from 'bun:test';
import { renderWithProviders, screen, setupUser } from '@/tests/component-render';
import { Faq } from './faq';
import { FAQS } from './faq-data';

/**
 * FRESCO-409 — the landing FAQ is a single-open accordion: opening one
 * question closes any other, and clicking an open question closes it. Tests
 * pin that exclusivity and the `aria-expanded` wiring.
 */

describe('Faq', () => {
  test('renders every question collapsed', () => {
    renderWithProviders(<Faq />);

    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThanOrEqual(10);
    buttons.forEach(button => expect(button).toHaveAttribute('aria-expanded', 'false'));
    expect(screen.queryByText(/El plan Free es gratis para siempre/)).toBeNull();
  });

  test('FRESCO-891: answers the price, privacy, comparison and missing-feature questions', () => {
    renderWithProviders(<Faq />);

    for (const name of [/Cuánto cuesta Fresco/, /datos personales y de salud/, /chat de IA/, /Qué no hace Fresco todavía/]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
  });

  test('opens a question on click and marks it expanded', async () => {
    const user = setupUser();
    renderWithProviders(<Faq />);

    await user.click(screen.getByRole('button', { name: /Necesito tarjeta para el plan Free/ }));

    expect(screen.getByText(/El plan Free es gratis para siempre/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Necesito tarjeta/ })).toHaveAttribute('aria-expanded', 'true');
  });

  test('opening a second question closes the first', async () => {
    const user = setupUser();
    renderWithProviders(<Faq />);

    await user.click(screen.getByRole('button', { name: /Necesito tarjeta/ }));
    await user.click(screen.getByRole('button', { name: /Qué pasa con mis alergias/ }));

    expect(screen.queryByText(/El plan Free es gratis para siempre/)).toBeNull();
    expect(screen.getByText(/Excluimos de tus menús las recetas que contienen los alérgenos que declares/)).toBeInTheDocument();
  });

  test('clicking an open question closes it', async () => {
    const user = setupUser();
    renderWithProviders(<Faq />);
    const button = screen.getByRole('button', { name: /Necesito tarjeta/ });

    await user.click(button);
    await user.click(button);

    expect(screen.queryByText(/El plan Free es gratis para siempre/)).toBeNull();
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  test('FRESCO-1452: two independent columns that keep the reading order', () => {
    renderWithProviders(<Faq />);

    // DOM order is focus order: reading the buttons top to bottom, left column then right column, gives the
    // questions as they are written, so a keyboard user never jumps between columns.
    const buttons = screen.getAllByRole('button');
    expect(buttons.map(button => button.textContent)).toEqual(FAQS.map(faq => faq.question));

    expect(document.querySelectorAll('#faq [data-reveal-stagger]')).toHaveLength(2);
  });

  test('FRESCO-1452: opening an answer keeps ids and aria-controls paired across columns', async () => {
    const user = setupUser();
    renderWithProviders(<Faq />);
    const lastQuestion = FAQS[FAQS.length - 1].question;
    const button = screen.getByRole('button', { name: lastQuestion });

    await user.click(button);

    const id = button.getAttribute('aria-controls');
    expect(id).toBe(`faq-answer-${FAQS.length - 1}`);
    expect(document.getElementById(id!)).toBeInTheDocument();
  });
});
