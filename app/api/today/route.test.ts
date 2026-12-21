import { beforeEach, describe, expect, mock, test } from 'bun:test';
import { hashVoiceToken, newVoiceToken } from '@/lib/voice/token';

/**
 * FRESCO-1449 — `GET /api/today`, the endpoint of the voice shortcut. Tests the order of the gates (token
 * shape, per-address limit, lookup, per-token limit), that every token failure answers the same 401, and that
 * the answer is the spoken sentence only. The queries themselves are tested in `lib/voice/*` and the table in
 * `tests/db/voice-access-tokens.test.ts`.
 */

interface RpcCall { name: string, args: Record<string, unknown> }

const TOKEN = newVoiceToken();
let rpcCalls: RpcCall[] = [];
let ipAllowed: boolean | Error = true;
let tokenAllowed: boolean | Error = true;
let owner: string | null = 'user-1';
let ownerError: Error | null = null;
let lookedUp: string[] = [];
let dishes: Array<{ tipo: string, nombre: string }> = [{ tipo: 'comida', nombre: 'Lentejas' }];
let dishesError: Error | null = null;
let dishesFor: string[] = [];

const serviceClient = {
  rpc: async (name: string, args: Record<string, unknown>) => {
    rpcCalls.push({ name, args });
    const allowed = args.p_endpoint === 'voice-today-ip' ? ipAllowed : tokenAllowed;
    return allowed instanceof Error ? { data: null, error: allowed } : { data: allowed, error: null };
  },
};

void mock.module('@/lib/supabase/service', () => ({ createServiceClient: () => serviceClient }));
void mock.module('@/lib/voice/token-store', () => ({
  findVoiceTokenOwner: async (_client: unknown, { tokenHash }: { tokenHash: string }) => {
    lookedUp.push(tokenHash);
    if (ownerError) {
      throw ownerError;
    }
    return owner;
  },
}));
void mock.module('@/lib/voice/today-dishes', () => ({
  getTodayDishes: async (_client: unknown, { userId }: { userId: string }) => {
    dishesFor.push(userId);
    if (dishesError) {
      throw dishesError;
    }
    return dishes;
  },
}));

const { GET } = await import('./route');

function req(headers: Record<string, string> = { authorization: `Bearer ${TOKEN}` }) {
  return new Request('https://test.fresco.local/api/today', { headers });
}

beforeEach(() => {
  rpcCalls = [];
  ipAllowed = true;
  tokenAllowed = true;
  owner = 'user-1';
  ownerError = null;
  lookedUp = [];
  dishes = [{ tipo: 'comida', nombre: 'Lentejas' }];
  dishesError = null;
  dishesFor = [];
});

describe('GET /api/today', () => {
  test('answers the sentence of today and nothing else, uncacheable', async () => {
    const res = await GET(req());

    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ texto: 'Hoy toca: comida, Lentejas.' });
    expect(lookedUp).toEqual([hashVoiceToken(TOKEN)]);
    expect(dishesFor).toEqual(['user-1']);
  });

  test('says there is no menu when there is no dish', async () => {
    dishes = [];

    expect(await (await GET(req())).json()).toEqual({ texto: 'Hoy no hay menú planificado.' });
  });

  test.each([
    ['no header', {}],
    ['a token in the wrong scheme', { authorization: `Basic ${TOKEN}` }],
    ['a malformed token', { authorization: 'Bearer nope' }],
  ])('401 for %s, without touching the database', async (_label, headers) => {
    const res = await GET(req(headers));

    expect(res.status).toBe(401);
    expect(rpcCalls).toHaveLength(0);
    expect(lookedUp).toHaveLength(0);
  });

  test('401 with the same body for an unknown, expired or revoked token, and no menu is read', async () => {
    owner = null;
    const res = await GET(req());

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'No autorizado.' });
    expect(dishesFor).toHaveLength(0);
    expect(rpcCalls.map(c => c.args.p_endpoint)).toEqual(['voice-today-ip']);
  });

  test('429 when the address is over its limit, before the token is looked up', async () => {
    ipAllowed = false;
    const res = await GET(req());

    expect(res.status).toBe(429);
    expect(lookedUp).toHaveLength(0);
  });

  test('429 when the token is over its own hourly limit, keyed by a hash of its stored hash, never by the token or the stored hash itself', async () => {
    tokenAllowed = false;
    const res = await GET(req());

    expect(res.status).toBe(429);
    expect(dishesFor).toHaveLength(0);
    const call = rpcCalls.find(c => c.args.p_endpoint === 'voice-today');
    expect(call?.args).toEqual({ p_key_hash: hashVoiceToken(`voice-today:${hashVoiceToken(TOKEN)}`), p_endpoint: 'voice-today', p_limit: 30 });
    expect(call?.args.p_key_hash).not.toBe(hashVoiceToken(TOKEN));
    expect(JSON.stringify(rpcCalls)).not.toContain(TOKEN);
  });

  test.each([
    ['the lookup', () => { ownerError = new Error('db down'); }],
    ['the limit', () => { tokenAllowed = new Error('db down'); }],
    ['the menu read', () => { dishesError = new Error('db down'); }],
  ])('500 when %s fails, never a made-up answer', async (_label, arrange) => {
    arrange();
    const original = console.error;
    console.error = () => {};
    try {
      const res = await GET(req());

      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ error: 'No se pudo consultar el menú de hoy.' });
    }
    finally {
      console.error = original;
    }
  });
});
