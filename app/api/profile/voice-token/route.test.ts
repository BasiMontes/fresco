import { beforeEach, describe, expect, mock, test } from 'bun:test';

/**
 * FRESCO-1449 — `POST` and `DELETE /api/profile/voice-token`: the person makes or revokes their own voice
 * token. Tests the auth gate (no session, guest), that the user id comes from the session, that the token is
 * in the answer once, and the failure paths.
 */

let user: { id: string, is_anonymous?: boolean } | null = { id: 'user-1' };
let createdFor: string[] = [];
let revokedFor: string[] = [];
let createError: Error | null = null;
let revokeError: Error | null = null;
let ipAllowed: boolean | Error = true;

const sessionClient = { auth: { getUser: async () => ({ data: { user } }) } };
const serviceClient = {
  rpc: async () => ipAllowed instanceof Error ? { data: null, error: ipAllowed } : { data: ipAllowed, error: null },
};

void mock.module('@/lib/supabase/server', () => ({ createClient: async () => sessionClient }));
void mock.module('@/lib/supabase/service', () => ({ createServiceClient: () => serviceClient }));
void mock.module('@/lib/voice/token-store', () => ({
  createVoiceToken: async (_client: unknown, { userId }: { userId: string }) => {
    createdFor.push(userId);
    if (createError) {
      throw createError;
    }
    return { token: 'secret-token', expiresAt: new Date('2027-03-21T10:00:00Z') };
  },
  revokeVoiceToken: async (_client: unknown, userId: string) => {
    revokedFor.push(userId);
    if (revokeError) {
      throw revokeError;
    }
  },
}));

const { DELETE, POST } = await import('./route');

const post = () => new (globalThis.Request)('https://test.fresco.local/api/profile/voice-token', { method: 'POST' }) as never;

beforeEach(() => {
  user = { id: 'user-1' };
  createdFor = [];
  revokedFor = [];
  createError = null;
  revokeError = null;
  ipAllowed = true;
});

describe('POST /api/profile/voice-token', () => {
  test('makes the token of the signed-in person and answers it once, uncacheable', async () => {
    const res = await POST(post());

    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ token: 'secret-token', expiresAt: '2027-03-21T10:00:00.000Z' });
    expect(createdFor).toEqual(['user-1']);
  });

  test('401 without a session and 403 for a guest, and makes nothing', async () => {
    user = null;
    expect((await POST(post())).status).toBe(401);
    user = { id: 'guest-1', is_anonymous: true };
    expect((await POST(post())).status).toBe(403);
    expect(createdFor).toHaveLength(0);
  });

  test('429 over the hourly limit of the address', async () => {
    ipAllowed = false;

    expect((await POST(post())).status).toBe(429);
    expect(createdFor).toHaveLength(0);
  });

  test('500 when it cannot be stored, and no token in the answer', async () => {
    createError = new Error('db down');
    const original = console.error;
    console.error = () => {};
    try {
      const res = await POST(post());

      expect(res.status).toBe(500);
      expect(JSON.stringify(await res.json())).not.toContain('secret-token');
    }
    finally {
      console.error = original;
    }
  });
});

describe('DELETE /api/profile/voice-token', () => {
  test('revokes the token of the signed-in person', async () => {
    const res = await DELETE();

    expect(res.status).toBe(204);
    expect(revokedFor).toEqual(['user-1']);
  });

  test('401 without a session and 403 for a guest, and revokes nothing', async () => {
    user = null;
    expect((await DELETE()).status).toBe(401);
    user = { id: 'guest-1', is_anonymous: true };
    expect((await DELETE()).status).toBe(403);
    expect(revokedFor).toHaveLength(0);
  });

  test('500 when it cannot be revoked', async () => {
    revokeError = new Error('db down');
    const original = console.error;
    console.error = () => {};
    try {
      expect((await DELETE()).status).toBe(500);
    }
    finally {
      console.error = original;
    }
  });
});
