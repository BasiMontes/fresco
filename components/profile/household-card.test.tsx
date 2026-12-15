import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import * as clientApi from '@/lib/client-api/user-profile';
import { renderWithProviders, screen, setupUser, waitFor } from '@/tests/component-render';
import { routerMock } from '@/tests/mocks/next-navigation';
import { HouseholdCard } from './household-card';

let update: ReturnType<typeof spyOn<typeof clientApi, 'updateHousehold'>>;
let consoleError: ReturnType<typeof spyOn<typeof console, 'error'>>;

beforeEach(() => {
  routerMock.refresh.mockClear();
  update = spyOn(clientApi, 'updateHousehold').mockResolvedValue(undefined);
  consoleError = spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  update.mockRestore();
  consoleError.mockRestore();
});

const renderCard = () => renderWithProviders(<HouseholdCard initialAdultos={2} initialNinos={0} />);
const field = (id: string) => screen.getByTestId<HTMLInputElement>(id);
const saveButton = () => screen.getByTestId<HTMLButtonElement>('guardar_hogar_button');

describe('HouseholdCard (FRESCO-1333)', () => {
  test('shows the saved household with nothing to save', () => {
    renderCard();

    expect(field('hogar_adultos_input').value).toBe('2');
    expect(field('hogar_ninos_input').value).toBe('0');
    expect(saveButton().disabled).toBe(true);
    expect(screen.getByTestId('hogar_effect_hint')).toHaveTextContent('se calculan para 2 personas');
  });

  test('titles the card with a second-level heading, right under the page title', () => {
    renderCard();

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Hogar');
  });

  test('explains the child weight once there is a child', async () => {
    const user = setupUser();
    renderCard();

    await user.click(screen.getByTestId('hogar_ninos_input_increment'));

    expect(screen.getByTestId('hogar_effect_hint')).toHaveTextContent('cada niño como 0,7 raciones de adulto');
  });

  test('saves the change, confirms it and refreshes the page data', async () => {
    const user = setupUser();
    renderCard();

    await user.click(screen.getByTestId('hogar_ninos_input_increment'));
    await user.click(saveButton());

    await waitFor(() => expect(screen.getByTestId('hogar_saved_message')).toHaveTextContent('Hogar guardado.'));
    expect(update).toHaveBeenCalledWith({ adultos: 2, ninos: 1 });
    expect(routerMock.refresh).toHaveBeenCalledTimes(1);
    expect(saveButton().disabled).toBe(true);
  });

  test('going back to the saved values leaves nothing to save', async () => {
    const user = setupUser();
    renderCard();

    await user.click(screen.getByTestId('hogar_adultos_input_increment'));
    await user.click(screen.getByTestId('hogar_adultos_input_decrement'));

    expect(saveButton().disabled).toBe(true);
  });

  test('blocks a household over the limit and says why', async () => {
    const user = setupUser();
    renderCard();

    await user.clear(field('hogar_adultos_input'));
    await user.type(field('hogar_adultos_input'), '11');

    expect(screen.getByTestId('hogar_validation_message')).toHaveTextContent('no puede superar 10');
    expect(saveButton().disabled).toBe(true);
  });

  // FRESCO-1414: a typed 1,5 used to leave the button active and the browser's own tooltip as the only message.
  test.each([
    ['hogar_adultos_input', '1.5'],
    ['hogar_ninos_input', '1.5'],
  ])('blocks a decimal in %s with a message on the page', async (id, typed) => {
    const user = setupUser();
    renderCard();

    await user.clear(field(id));
    await user.type(field(id), typed);

    expect(screen.getByTestId('hogar_validation_message')).toHaveTextContent('El hogar se cuenta en personas enteras.');
    expect(saveButton().disabled).toBe(true);
    expect(update).not.toHaveBeenCalled();
  });

  test('keeps the change and shows an error when the save fails', async () => {
    update.mockRejectedValue(new Error('offline'));
    const user = setupUser();
    renderCard();

    await user.click(screen.getByTestId('hogar_adultos_input_increment'));
    await user.click(saveButton());

    await waitFor(() => expect(screen.getByTestId('hogar_save_error_message')).toHaveTextContent('No se pudo guardar tu hogar'));
    expect(field('hogar_adultos_input').value).toBe('3');
    expect(saveButton().disabled).toBe(false);
    expect(routerMock.refresh).not.toHaveBeenCalled();
  });
});
