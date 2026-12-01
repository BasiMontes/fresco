import { beforeEach, describe, expect, test } from 'bun:test';
import { act } from 'react';
import { BUDGET_WARNING_DISMISSED_COOKIE } from '@/lib/menu/budget-warning-preference';
import { useBudgetWarningStore } from '@/lib/store/budget-warning-store';
import { fireEvent, renderWithProviders, screen, setupUser } from '@/tests/component-render';
import { BudgetWarningInfo, BudgetWarningNote } from './budget-warning';

const AVISO = 'El menú supera tu presupuesto semanal en aproximadamente 12.40€';
const OPEN_WEEK = { aviso: AVISO, semanaIso: '2026-W49', dismissedOnLoad: false };
const CLOSED_WEEK = { ...OPEN_WEEK, dismissedOnLoad: true };

function renderBoth(props = OPEN_WEEK) {
  return renderWithProviders(
    <>
      <BudgetWarningNote {...props} />
      <BudgetWarningInfo {...props} />
    </>,
  );
}

const info = () => screen.getByTestId('budget_warning_info');
const message = () => screen.queryByTestId('budget_warning_tooltip');

describe('budget warning (FRESCO-1340)', () => {
  beforeEach(() => {
    useBudgetWarningStore.setState({ closedWeeks: [] });
    document.cookie = `${BUDGET_WARNING_DISMISSED_COOKIE}=; max-age=0; path=/`;
  });

  test('shows the note and no icon while the week is open', () => {
    renderBoth();

    expect(screen.getByTestId('budget_warning_note')).toHaveTextContent(AVISO);
    expect(screen.queryByTestId('budget_warning_info')).toBeNull();
  });

  test('closing the note leaves the icon and remembers the week', async () => {
    renderBoth();
    await setupUser().click(screen.getByRole('button', { name: 'Cerrar aviso de presupuesto' }));

    expect(screen.queryByTestId('budget_warning_note')).toBeNull();
    expect(info()).toHaveAccessibleName('Aviso de presupuesto');
    expect(document.cookie).toContain(`${BUDGET_WARNING_DISMISSED_COOKIE}=2026-W49`);
  });

  test('paints neither note nor icon without an excess', () => {
    const { container } = renderBoth({ ...CLOSED_WEEK, aviso: null as unknown as string });

    expect(container.firstChild).toBeNull();
  });

  test('a week closed before shows only the icon, with the message hidden', () => {
    renderBoth(CLOSED_WEEK);

    expect(screen.queryByTestId('budget_warning_note')).toBeNull();
    expect(message()).toBeNull();
  });

  test('the mouse opens the message on hover and closes it on leave', () => {
    renderBoth(CLOSED_WEEK);
    const area = info().parentElement!;

    fireEvent.pointerEnter(area, { pointerType: 'mouse' });
    expect(message()).toHaveTextContent(AVISO);
    fireEvent.pointerLeave(area, { pointerType: 'mouse' });
    expect(message()).toBeNull();
  });

  test('keyboard focus opens the message, describes the button, and Escape closes it', () => {
    renderBoth(CLOSED_WEEK);

    act(() => info().focus());
    expect(info().getAttribute('aria-describedby')).toBe(message()!.id);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(message()).toBeNull();
  });

  test('one tap opens the message and a press outside closes it', () => {
    renderBoth(CLOSED_WEEK);

    fireEvent.pointerDown(info(), { pointerType: 'touch' });
    act(() => info().focus());
    fireEvent.click(info());
    expect(message()).toHaveTextContent(AVISO);

    fireEvent.pointerDown(document.body, { pointerType: 'touch' });
    expect(message()).toBeNull();
  });

  test('a second tap on the icon closes the message', () => {
    renderBoth(CLOSED_WEEK);
    const tap = () => { fireEvent.pointerDown(info(), { pointerType: 'touch' }); fireEvent.click(info()); };

    tap();
    expect(message()).not.toBeNull();
    tap();
    expect(message()).toBeNull();
  });
});
