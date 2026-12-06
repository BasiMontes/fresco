import { afterEach, describe, expect, test } from 'bun:test';
import { saveNoticeEmails, unsubscribeFromNoticeEmails } from './notice-emails';

/**
 * FRESCO-1392 — the two browser calls of the notice email consent. They never throw into the UI: a save
 * answers the recorded state or a message to show, and the unsubscribe answers done, invalid or error.
 */

const realFetch = globalThis.fetch;
let sent: { url: string, method?: string, body: unknown } | undefined;

afterEach(() => {
  globalThis.fetch = realFetch;
  sent = undefined;
});

function stubFetch(respond: () => Response | Promise<Response>) {
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    sent = { url, method: init?.method, body: JSON.parse(String(init?.body)) };
    return respond();
  }) as unknown as typeof fetch;
}

describe('saveNoticeEmails', () => {
  test('sends the choice and returns the state the server recorded', async () => {
    stubFetch(() => Response.json({ enabled: true }));

    expect(await saveNoticeEmails(true)).toEqual({ ok: true, enabled: true });
    expect(sent).toEqual({ url: '/api/profile/notice-emails', method: 'PUT', body: { enabled: true } });
  });

  test('returns the route\'s own message when it sends one', async () => {
    stubFetch(() => Response.json({ error: 'Has cambiado esta opción muchas veces hoy. Inténtalo mañana.' }, { status: 429 }));

    expect(await saveNoticeEmails(true)).toEqual({ ok: false, error: 'Has cambiado esta opción muchas veces hoy. Inténtalo mañana.' });
  });

  test('falls back to a generic message for an answer without one, or a network failure', async () => {
    stubFetch(() => new Response('gateway', { status: 502 }));
    expect(await saveNoticeEmails(false)).toEqual({ ok: false, error: 'No se pudo guardar tu elección. Inténtalo de nuevo.' });

    stubFetch(() => { throw new TypeError('offline'); });
    expect(await saveNoticeEmails(false)).toEqual({ ok: false, error: 'No se pudo guardar tu elección. Inténtalo de nuevo.' });
  });

  test('a 200 without a state is a failure, never a guessed state', async () => {
    stubFetch(() => Response.json({}));
    expect((await saveNoticeEmails(true)).ok).toBe(false);
  });
});

describe('unsubscribeFromNoticeEmails', () => {
  test('sends the token and answers done', async () => {
    stubFetch(() => Response.json({ unsubscribed: true }));

    expect(await unsubscribeFromNoticeEmails('tok')).toBe('done');
    expect(sent).toEqual({ url: '/api/notice-emails/unsubscribe', method: 'POST', body: { token: 'tok' } });
  });

  test('a 404 is an invalid link', async () => {
    stubFetch(() => Response.json({ error: 'Enlace no válido.' }, { status: 404 }));
    expect(await unsubscribeFromNoticeEmails('tok')).toBe('invalid');
  });

  test.each([400, 500])('a %s is an error the person can retry', async (status) => {
    stubFetch(() => Response.json({}, { status }));
    expect(await unsubscribeFromNoticeEmails('tok')).toBe('error');
  });

  test('a 429 is too many attempts, not an error to retry right away', async () => {
    stubFetch(() => Response.json({ error: 'Demasiados intentos. Inténtalo de nuevo más tarde.' }, { status: 429 }));
    expect(await unsubscribeFromNoticeEmails('tok')).toBe('too-many');
  });

  test('a network failure is an error', async () => {
    stubFetch(() => { throw new TypeError('offline'); });
    expect(await unsubscribeFromNoticeEmails('tok')).toBe('error');
  });
});
