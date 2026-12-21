import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { createVoiceAccess, getVoiceAccessStatus, revokeVoiceAccess } from './voice-token';

// FRESCO-1449 — the browser side of the voice token routes: the route's own message when it sent one, a fixed
// one otherwise, and never a thrown error. Only `fetch` is replaced.

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('voice token client', () => {
  let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, 'fetch'>>;

  afterEach(() => fetchSpy.mockRestore());

  test('reads the status of the access', async () => {
    fetchSpy = spyOn(globalThis, 'fetch').mockResolvedValue(json({ active: true, expiresAt: '2027-03-21T10:00:00.000Z', lastUsedAt: null }));

    expect(await getVoiceAccessStatus()).toEqual({ ok: true, value: { active: true, expiresAt: '2027-03-21T10:00:00.000Z', lastUsedAt: null } });
  });

  test('creating answers the token and its end, with a POST', async () => {
    fetchSpy = spyOn(globalThis, 'fetch').mockResolvedValue(json({ token: 't', expiresAt: '2027-03-21T10:00:00.000Z' }));

    expect(await createVoiceAccess()).toEqual({ ok: true, value: { token: 't', expiresAt: '2027-03-21T10:00:00.000Z' } });
    expect(fetchSpy.mock.calls[0]).toEqual(['/api/profile/voice-token', { method: 'POST' }]);
  });

  test('an answer without a token is a failure, not a success', async () => {
    fetchSpy = spyOn(globalThis, 'fetch').mockResolvedValue(json({ expiresAt: 'x' }));

    expect((await createVoiceAccess()).ok).toBe(false);
  });

  test('uses the message of the route when it sent one', async () => {
    fetchSpy = spyOn(globalThis, 'fetch').mockResolvedValue(json({ error: 'Has creado muchos accesos seguidos.' }, 429));

    expect(await createVoiceAccess()).toEqual({ ok: false, error: 'Has creado muchos accesos seguidos.' });
  });

  test('a network failure is a result, never a throw', async () => {
    fetchSpy = spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));

    expect((await getVoiceAccessStatus()).ok).toBe(false);
    expect((await createVoiceAccess()).ok).toBe(false);
    expect((await revokeVoiceAccess()).ok).toBe(false);
  });

  test('revoking succeeds on a 204 and sends a DELETE', async () => {
    fetchSpy = spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));

    expect(await revokeVoiceAccess()).toEqual({ ok: true, value: null });
    expect(fetchSpy.mock.calls[0]).toEqual(['/api/profile/voice-token', { method: 'DELETE' }]);
  });
});
