import { afterEach, beforeEach, describe, expect, mock, setSystemTime, spyOn, test } from 'bun:test';
import { NextRequest } from 'next/server';

/**
 * FRESCO-1436 — `POST /api/visit` records the visit the proxy cannot see. Next 16 strips the App Router
 * headers before the proxy runs, so a person who moves around an open tab never sends it a page request
 * it can recognise; the page tells the server instead. Tests: the auth gate, that the write is the
 * `record_visit` function of the caller's own session, that the day cookie is the same one the proxy sets
 * (so the two paths never write twice), and that a failed write leaves no cookie behind.
 */

let session: { access_token: string } | null;
let rpcError: { message: string } | null;
let rpcThrows: boolean;
let rpcCalls: string[];

const client = {
  auth: { getSession: async () => ({ data: { session } }) },
  rpc: (name: string) => {
    rpcCalls.push(name);
    return {
      abortSignal: async () => {
        if (rpcThrows) { throw new Error('aborted'); }
        return { error: rpcError };
      },
    };
  },
};

void mock.module('@/lib/supabase/server', () => ({ createClient: async () => client }));

const { POST } = await import('./route');

function tokenFor(sub: string): string {
  const payload = btoa(JSON.stringify({ sub })).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `h.${payload}.s`;
}

// The happy-dom preload drops a `cookie` header passed to the constructor, so the cookie is set on the request.
function req(visitCookie?: string) {
  const request = new NextRequest('https://test.fresco.local/api/visit', { method: 'POST' });
  if (visitCookie) { request.cookies.set('fresco_visit', visitCookie); }
  return request;
}

// 10:00 UTC on the 17th: the notice day that contains it started at 18:00 UTC on the 16th.
const NOW = new Date('2026-12-17T10:00:00Z');
const DAY_START_MS = Date.UTC(2026, 11, 16, 18);

let warn: ReturnType<typeof spyOn>;

beforeEach(() => {
  session = { access_token: tokenFor('user_1') };
  rpcError = null;
  rpcThrows = false;
  rpcCalls = [];
  setSystemTime(NOW);
  warn = spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  setSystemTime();
  warn.mockRestore();
});

describe('POST /api/visit', () => {
  test('401 without a session, and writes nothing', async () => {
    session = null;
    const res = await POST(req());

    expect(res.status).toBe(401);
    expect(rpcCalls).toHaveLength(0);
  });

  test('records the visit with record_visit and sets the day cookie, httpOnly, until the next notice day', async () => {
    const res = await POST(req());

    expect(res.status).toBe(204);
    expect(rpcCalls).toEqual(['record_visit']);
    const cookie = res.cookies.get('fresco_visit');
    expect(cookie?.value).toBe(`user_1.${DAY_START_MS}`);
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe('lax');
    expect(cookie?.path).toBe('/');
    expect(cookie?.expires).toEqual(new Date(DAY_START_MS + 24 * 60 * 60 * 1000));
  });

  test('does not call the database again when the proxy already set today\'s cookie', async () => {
    const res = await POST(req(`user_1.${DAY_START_MS}`));

    expect(res.status).toBe(204);
    expect(rpcCalls).toHaveLength(0);
    expect(res.cookies.get('fresco_visit')).toBeUndefined();
  });

  test('records again when the cookie belongs to another account or to yesterday', async () => {
    await POST(req(`user_2.${DAY_START_MS}`));
    await POST(req(`user_1.${DAY_START_MS - 24 * 60 * 60 * 1000}`));

    expect(rpcCalls).toEqual(['record_visit', 'record_visit']);
  });

  test('a failed write answers 500 and leaves no cookie, so the next report tries again', async () => {
    rpcError = { message: 'boom' };
    const res = await POST(req());

    expect(res.status).toBe(500);
    expect(res.cookies.get('fresco_visit')).toBeUndefined();
  });

  test('a write that throws or times out answers 500 and leaves no cookie', async () => {
    rpcThrows = true;
    const res = await POST(req());

    expect(res.status).toBe(500);
    expect(res.cookies.get('fresco_visit')).toBeUndefined();
  });

  test('a failed write is logged with the route as its source, not the proxy', async () => {
    rpcError = { message: 'boom' };
    await POST(req());

    expect(warn).toHaveBeenCalledWith('[/api/visit] record_visit failed', 'boom');
  });
});
