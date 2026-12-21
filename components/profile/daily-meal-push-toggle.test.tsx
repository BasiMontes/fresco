import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import * as profileApi from '@/lib/client-api/user-profile';
import { renderWithProviders, screen, setupUser, waitFor } from '@/tests/component-render';
import { DailyMealPushToggle } from './daily-meal-push-toggle';

/**
 * FRESCO-1210 — the "Aviso diario del plato de hoy" switch of `/profile`. It is off unless the person turned it
 * on, it only works while push notifications are on in this browser, it flips only on a confirmed save, keeps its
 * state and says why on a failure, and refuses to guess when the state could not be read. Only the client call
 * is replaced.
 */

describe('DailyMealPushToggle', () => {
  let saveSpy: ReturnType<typeof spyOn<typeof profileApi, 'setDailyMealPushEnabled'>>;
  let errorSpy: ReturnType<typeof spyOn<typeof console, 'error'>>;

  beforeEach(() => {
    saveSpy = spyOn(profileApi, 'setDailyMealPushEnabled');
    errorSpy = spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    saveSpy.mockRestore();
    errorSpy.mockRestore();
  });

  test('starts off for a person who never switched it on and says what it does and that it is apart from Sunday', () => {
    renderWithProviders(<DailyMealPushToggle initialEnabled={false} pushOn />);

    expect(screen.getByText('Aviso diario del plato de hoy')).toBeInTheDocument();
    expect(screen.getByTestId('daily_meal_push_switch')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByTestId('daily_meal_push_switch')).toBeEnabled();
    expect(screen.getByTestId('daily_meal_push_description')).toHaveTextContent('Cada mañana');
    expect(screen.getByTestId('daily_meal_push_description')).toHaveTextContent('independiente del recordatorio de los domingos');
  });

  test('switching on saves it and shows the state the database recorded', async () => {
    saveSpy.mockResolvedValue(true);
    const user = setupUser();
    renderWithProviders(<DailyMealPushToggle initialEnabled={false} pushOn />);

    await user.click(screen.getByTestId('daily_meal_push_switch'));

    await waitFor(() => expect(screen.getByTestId('daily_meal_push_switch')).toHaveAttribute('aria-checked', 'true'));
    expect(saveSpy).toHaveBeenCalledWith(true);
  });

  test('switching off saves the opt-out', async () => {
    saveSpy.mockResolvedValue(false);
    const user = setupUser();
    renderWithProviders(<DailyMealPushToggle initialEnabled pushOn />);

    await user.click(screen.getByTestId('daily_meal_push_switch'));

    await waitFor(() => expect(screen.getByTestId('daily_meal_push_switch')).toHaveAttribute('aria-checked', 'false'));
    expect(saveSpy).toHaveBeenCalledWith(false);
  });

  test('a failed save keeps the switch where it was and says so', async () => {
    saveSpy.mockRejectedValue(new Error('network'));
    const user = setupUser();
    renderWithProviders(<DailyMealPushToggle initialEnabled={false} pushOn />);

    await user.click(screen.getByTestId('daily_meal_push_switch'));

    expect(await screen.findByTestId('daily_meal_push_error_message')).toHaveTextContent('No se pudo guardar tu elección');
    expect(screen.getByTestId('daily_meal_push_switch')).toHaveAttribute('aria-checked', 'false');
  });

  test('without push notifications in this browser the switch is disabled and says what to do first', async () => {
    const user = setupUser();
    renderWithProviders(<DailyMealPushToggle initialEnabled={false} pushOn={false} />);

    expect(screen.getByTestId('daily_meal_push_switch')).toBeDisabled();
    expect(screen.getByTestId('daily_meal_push_description')).toHaveTextContent('Activa antes los recordatorios semanales');
    await user.click(screen.getByTestId('daily_meal_push_switch'));
    expect(saveSpy).not.toHaveBeenCalled();
  });

  test('a state that could not be read is not guessed: the switch is disabled and says to reload', () => {
    renderWithProviders(<DailyMealPushToggle initialEnabled={null} pushOn />);

    expect(screen.getByTestId('daily_meal_push_switch')).toBeDisabled();
    expect(screen.getByTestId('daily_meal_push_description')).toHaveTextContent('No hemos podido cargar esta opción');
  });
});
