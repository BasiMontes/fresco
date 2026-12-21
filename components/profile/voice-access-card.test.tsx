import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import * as voiceApi from '@/lib/client-api/voice-token';
import { renderWithProviders, screen, setupUser, waitFor } from '@/tests/component-render';
import { VoiceAccessCard } from './voice-access-card';

/**
 * FRESCO-1449 — the "Asistente de voz" card of `/profile`. The key is shown once after it is made and then
 * gone, the card says whether an access is active, replaces or revokes it, and keeps its state when a call
 * fails. Only the client calls are replaced.
 */

describe('VoiceAccessCard', () => {
  let statusSpy: ReturnType<typeof spyOn<typeof voiceApi, 'getVoiceAccessStatus'>>;
  let createSpy: ReturnType<typeof spyOn<typeof voiceApi, 'createVoiceAccess'>>;
  let revokeSpy: ReturnType<typeof spyOn<typeof voiceApi, 'revokeVoiceAccess'>>;

  beforeEach(() => {
    statusSpy = spyOn(voiceApi, 'getVoiceAccessStatus').mockResolvedValue({ ok: true, value: { active: false, expiresAt: null, lastUsedAt: null } });
    createSpy = spyOn(voiceApi, 'createVoiceAccess');
    revokeSpy = spyOn(voiceApi, 'revokeVoiceAccess');
  });

  afterEach(() => {
    statusSpy.mockRestore();
    createSpy.mockRestore();
    revokeSpy.mockRestore();
  });

  test('with no access it offers to create one and says what the shortcut will hear', async () => {
    renderWithProviders(<VoiceAccessCard />);

    expect(await screen.findByTestId('voice_access_create_button')).toBeEnabled();
    expect(screen.getByTestId('voice_access_description')).toHaveTextContent('no lo compartas');
    expect(screen.queryByTestId('voice_access_token')).toBeNull();
  });

  test('creating shows the key once, then closing the box drops it and the card keeps the access active', async () => {
    createSpy.mockResolvedValue({ ok: true, value: { token: 'k'.repeat(43), expiresAt: '2027-03-21T10:00:00.000Z' } });
    const user = setupUser();
    renderWithProviders(<VoiceAccessCard />);

    await user.click(await screen.findByTestId('voice_access_create_button'));

    expect(await screen.findByTestId('voice_access_token')).toHaveTextContent('k'.repeat(43));
    expect(screen.getByTestId('voice_access_status')).toHaveTextContent('Acceso activo hasta el 21 de marzo de 2027');
    expect(screen.getByTestId('voice_access_last_used')).toHaveTextContent('Aún no se ha usado');

    await user.click(screen.getByTestId('voice_access_done_button'));

    expect(screen.queryByTestId('voice_access_token')).toBeNull();
    expect(screen.getByTestId('voice_access_status')).toBeInTheDocument();
  });

  test('an access made earlier shows its end and last use but never a key', async () => {
    statusSpy.mockResolvedValue({ ok: true, value: { active: true, expiresAt: '2027-03-21T10:00:00.000Z', lastUsedAt: '2026-12-20T09:00:00.000Z' } });
    renderWithProviders(<VoiceAccessCard />);

    expect(await screen.findByTestId('voice_access_status')).toHaveTextContent('21 de marzo de 2027');
    expect(screen.getByTestId('voice_access_last_used')).toHaveTextContent('Último uso: 20 de diciembre de 2026');
    expect(screen.queryByTestId('voice_access_token')).toBeNull();
    expect(screen.queryByTestId('voice_access_create_button')).toBeNull();
  });

  test('replacing makes a new key through the same call', async () => {
    statusSpy.mockResolvedValue({ ok: true, value: { active: true, expiresAt: '2027-03-21T10:00:00.000Z', lastUsedAt: null } });
    createSpy.mockResolvedValue({ ok: true, value: { token: 'n'.repeat(43), expiresAt: '2027-04-01T10:00:00.000Z' } });
    const user = setupUser();
    renderWithProviders(<VoiceAccessCard />);

    await user.click(await screen.findByTestId('voice_access_replace_button'));

    expect(await screen.findByTestId('voice_access_token')).toHaveTextContent('n'.repeat(43));
    expect(createSpy).toHaveBeenCalledTimes(1);
  });

  test('revoking goes back to no access and forgets any key on screen', async () => {
    statusSpy.mockResolvedValue({ ok: true, value: { active: true, expiresAt: '2027-03-21T10:00:00.000Z', lastUsedAt: null } });
    revokeSpy.mockResolvedValue({ ok: true, value: null });
    const user = setupUser();
    renderWithProviders(<VoiceAccessCard />);

    await user.click(await screen.findByTestId('voice_access_revoke_button'));

    await waitFor(() => expect(screen.getByTestId('voice_access_create_button')).toBeInTheDocument());
    expect(screen.queryByTestId('voice_access_status')).toBeNull();
  });

  test('a failed creation says why and does not pretend there is an access', async () => {
    createSpy.mockResolvedValue({ ok: false, error: 'Has creado muchos accesos seguidos. Inténtalo más tarde.' });
    const user = setupUser();
    renderWithProviders(<VoiceAccessCard />);

    await user.click(await screen.findByTestId('voice_access_create_button'));

    expect(await screen.findByTestId('voice_access_error_message')).toHaveTextContent('muchos accesos seguidos');
    expect(screen.queryByTestId('voice_access_status')).toBeNull();
    expect(screen.getByTestId('voice_access_create_button')).toBeInTheDocument();
  });

  test('a failed revoke keeps the access active and says so', async () => {
    statusSpy.mockResolvedValue({ ok: true, value: { active: true, expiresAt: '2027-03-21T10:00:00.000Z', lastUsedAt: null } });
    revokeSpy.mockResolvedValue({ ok: false, error: 'No se pudo revocar el acceso. Inténtalo de nuevo.' });
    const user = setupUser();
    renderWithProviders(<VoiceAccessCard />);

    await user.click(await screen.findByTestId('voice_access_revoke_button'));

    expect(await screen.findByTestId('voice_access_error_message')).toHaveTextContent('No se pudo revocar');
    expect(screen.getByTestId('voice_access_status')).toBeInTheDocument();
  });

  test('a state that could not be read is not guessed', async () => {
    statusSpy.mockResolvedValue({ ok: false, error: 'x' });
    renderWithProviders(<VoiceAccessCard />);

    expect(await screen.findByTestId('voice_access_unknown')).toHaveTextContent('No hemos podido cargar');
    expect(screen.queryByTestId('voice_access_create_button')).toBeNull();
  });

  test('the how-to names the Authorization header and the address of /api/today', async () => {
    renderWithProviders(<VoiceAccessCard />);

    await screen.findByTestId('voice_access_create_button');
    expect(screen.getByTestId('voice_access_steps')).toHaveTextContent('Authorization');
    expect(screen.getByTestId('voice_access_url')).toHaveTextContent('/api/today');
  });

  test('revoking right after making a key also drops the key from the screen', async () => {
    createSpy.mockResolvedValue({ ok: true, value: { token: 'r'.repeat(43), expiresAt: '2027-03-21T10:00:00.000Z' } });
    revokeSpy.mockResolvedValue({ ok: true, value: null });
    const user = setupUser();
    renderWithProviders(<VoiceAccessCard />);

    await user.click(await screen.findByTestId('voice_access_create_button'));
    expect(await screen.findByTestId('voice_access_token')).toBeInTheDocument();
    await user.click(screen.getByTestId('voice_access_revoke_button'));

    await waitFor(() => expect(screen.getByTestId('voice_access_create_button')).toBeInTheDocument());
    expect(screen.queryByTestId('voice_access_token')).toBeNull();
  });

  test('copying puts the key on the clipboard and says it was copied; a refused copy says so and clears on the next try', async () => {
    createSpy.mockResolvedValue({ ok: true, value: { token: 'c'.repeat(43), expiresAt: '2027-03-21T10:00:00.000Z' } });
    const user = setupUser();
    const writeText = spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('denied')).mockResolvedValue(undefined);
    renderWithProviders(<VoiceAccessCard />);

    await user.click(await screen.findByTestId('voice_access_create_button'));
    await user.click(await screen.findByTestId('voice_access_copy_button'));
    expect(await screen.findByTestId('voice_access_error_message')).toHaveTextContent('No se pudo copiar');

    await user.click(screen.getByTestId('voice_access_copy_button'));
    await waitFor(() => expect(screen.getByTestId('voice_access_copy_button')).toHaveTextContent('Copiada'));
    expect(screen.queryByTestId('voice_access_error_message')).toBeNull();
    expect(writeText).toHaveBeenLastCalledWith('c'.repeat(43));
    writeText.mockRestore();
  });

  test('a second click while the first is still running makes only one key', async () => {
    let resolveCreate: (value: Awaited<ReturnType<typeof voiceApi.createVoiceAccess>>) => void = () => {};
    createSpy.mockReturnValue(new Promise((resolve) => { resolveCreate = resolve; }));
    const user = setupUser();
    renderWithProviders(<VoiceAccessCard />);

    const button = await screen.findByTestId('voice_access_create_button');
    await user.click(button);
    await user.click(button);

    expect(createSpy).toHaveBeenCalledTimes(1);
    resolveCreate({ ok: true, value: { token: 'd'.repeat(43), expiresAt: '2027-03-21T10:00:00.000Z' } });
    expect(await screen.findByTestId('voice_access_token')).toBeInTheDocument();
  });

  test('warns that a new key replaces the one in the shortcut', async () => {
    statusSpy.mockResolvedValue({ ok: true, value: { active: true, expiresAt: '2027-03-21T10:00:00.000Z', lastUsedAt: null } });
    renderWithProviders(<VoiceAccessCard />);

    expect(await screen.findByTestId('voice_access_replace_hint')).toHaveTextContent('la anterior deja de funcionar');
  });
});
