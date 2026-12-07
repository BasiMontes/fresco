/**
 * FRESCO-411 — harness for unit-testing a Supabase Edge Function's
 * `index.ts` orchestration under `bun test`.
 *
 * Each `index.ts` runs `Deno.serve(handler)` at module top level and never
 * exports the handler. `captureDenoServe()` installs a minimal `Deno`
 * global (only what the `_shared` modules touch: `env.get`, `serve`) whose
 * `serve` stashes the handler; import the `index.ts` after calling it, then
 * read the handler with `getEdgeHandler()`.
 *
 * Deno-only globals the functions rely on — `crypto.randomUUID`, `atob`,
 * `fetch`, `Request`/`Response` — already exist under bun.
 */

interface DenoShim {
  env: { get: (key: string) => string | undefined }
  serve: (handler: EdgeHandler) => { finished: Promise<void> }
}

export type EdgeHandler = (req: Request) => Promise<Response> | Response;

let captured: EdgeHandler | null = null;

/** Puts a minimal `Deno` (env + serve) on globalThis if it is not there. A test of a module that reads `Deno.env` calls it in a beforeEach: another file may have restored the global to undefined. */
export function installDeno(): void {
  const g = globalThis as unknown as { Deno?: DenoShim };
  g.Deno ??= {
    env: { get: (key: string) => process.env[key] },
    serve: () => ({ finished: Promise.resolve() }),
  };
}

/** Call BEFORE `await import('<fn>/index.ts')`. */
export function captureDenoServe(): void {
  installDeno();
  captured = null;
  (globalThis as unknown as { Deno: DenoShim }).Deno.serve = (handler: EdgeHandler) => {
    captured = handler;
    return { finished: Promise.resolve() };
  };
}

export function getEdgeHandler(): EdgeHandler {
  if (!captured) {
    throw new Error('Deno.serve was not called — did the index.ts import run after captureDenoServe()?');
  }
  return captured;
}

export interface EdgeUser {
  id: string
  is_anonymous?: boolean
}

export interface FakeEdgeClientConfig {
  /** `auth.getUser()` result. */
  user?: EdgeUser | null
  authError?: unknown
  /** Keyed by RPC name → `{ data, error }`. Unlisted RPCs resolve `{ data: null, error: null }`. */
  rpc?: Record<string, { data?: unknown, error?: unknown }>
  /** Keyed by table → the row(s) a `select` chain resolves to. */
  rows?: Record<string, unknown>
  /**
   * Keyed by table → the `{ data, error }` each successive `select` on that table resolves to,
   * for handlers that read one table twice. Once the list runs out, `rows` / `selectError` apply.
   */
  selectResults?: Record<string, Array<{ data?: unknown, error?: unknown }>>
  /** Keyed by table → a `select` error. */
  selectError?: Record<string, unknown>
  /** Keyed by table → the error the terminal `.eq()` of an `update` resolves with. */
  updateError?: Record<string, unknown>
  /** Keyed by table → the rows an `update(...).select()` chain resolves to (default: one row). */
  updateRows?: Record<string, unknown[]>
  /** Keyed by table → the error a `.from(t).delete().eq(...)` resolves with. */
  deleteError?: Record<string, unknown>
  /** Keyed by table → the error a `.from(t).insert(p)` resolves with. */
  insertError?: Record<string, unknown>
  /** Keyed by table → the error a `.from(t).upsert(p, opts)` resolves with, or a function of the payload that returns it (null = that call succeeds). */
  upsertError?: Record<string, unknown>
  /** `auth.admin.deleteUser()` result. */
  adminDeleteError?: unknown
}

export interface FakeEdgeClient {
  client: unknown
  /** `[table, payload]` for every `.from(t).update(p)...` that ran. */
  updates: Array<[string, Record<string, unknown>]>
  /** `[name, args]` for every `.rpc(name, args)` that ran. */
  rpcCalls: Array<[string, unknown]>
  /** `[table, id]` for every `.from(t).delete().eq('id', id)` that ran. */
  deletes: Array<[string, unknown]>
  /** `[table, payload]` for every `.from(t).insert(p)` that ran. */
  inserts: Array<[string, Record<string, unknown>]>
  /** `[table, payload]` for every `.from(t).upsert(p, opts)` that ran. */
  upserts: Array<[string, Record<string, unknown>]>
  /** `[table, opts]` for every `.from(t).upsert(p, opts)` that ran, in the same order as `upserts`. */
  upsertOptions: Array<[string, unknown]>
  deletedUserIds: string[]
}

/**
 * A configurable stand-in for the Deno-side Supabase client an Edge Function
 * gets from `createRequestClient` / `createServiceRoleClient`. Models only
 * the call shapes the `index.ts` handlers use.
 */
export function fakeEdgeClient(config: FakeEdgeClientConfig = {}): FakeEdgeClient {
  const updates: FakeEdgeClient['updates'] = [];
  const rpcCalls: FakeEdgeClient['rpcCalls'] = [];
  const deletes: FakeEdgeClient['deletes'] = [];
  const inserts: FakeEdgeClient['inserts'] = [];
  const upserts: FakeEdgeClient['upserts'] = [];
  const upsertOptions: FakeEdgeClient['upsertOptions'] = [];
  const deletedUserIds: string[] = [];

  const selectCalls: Record<string, number> = {};

  function selectChain(table: string): Record<string, unknown> {
    const queued = config.selectResults?.[table]?.[selectCalls[table] ??= 0];
    selectCalls[table] += 1;
    const resolve = async () => queued
      ? { data: queued.data ?? null, error: queued.error ?? null }
      : {
          data: config.rows?.[table] ?? null,
          error: config.selectError?.[table] ?? null,
        };
    const chain: Record<string, unknown> = {
      eq: () => chain,
      neq: () => chain,
      limit: () => chain,
      returns: () => chain,
      single: resolve,
      maybeSingle: resolve,
      then: async (f: (v: unknown) => unknown) => resolve().then(f),
    };
    return chain;
  }

  function updateChain(table: string, payload: Record<string, unknown>): Record<string, unknown> {
    const terminate = async () => {
      updates.push([table, payload]);
      return { data: config.updateRows?.[table] ?? [{ id: 'updated' }], error: config.updateError?.[table] ?? null };
    };
    const chain: Record<string, unknown> = {
      eq: () => chain,
      not: () => chain,
      select: () => chain,
      then: async (f: (v: unknown) => unknown) => terminate().then(f),
    };
    return chain;
  }

  function deleteChain(table: string): Record<string, unknown> {
    let id: unknown;
    const terminate = async () => {
      deletes.push([table, id]);
      return { error: config.deleteError?.[table] ?? null };
    };
    const chain: Record<string, unknown> = {
      eq: (_column: string, value: unknown) => {
        id = value;
        return chain;
      },
      then: async (f: (v: unknown) => unknown) => terminate().then(f),
    };
    return chain;
  }

  const client = {
    auth: {
      getUser: async () => ({ data: { user: config.user ?? null }, error: config.authError ?? null }),
      admin: {
        deleteUser: async (id: string) => {
          deletedUserIds.push(id);
          return { error: config.adminDeleteError ?? null };
        },
      },
    },
    rpc: async (name: string, args: unknown) => {
      rpcCalls.push([name, args]);
      return { data: config.rpc?.[name]?.data ?? null, error: config.rpc?.[name]?.error ?? null };
    },
    from: (table: string) => ({
      select: () => selectChain(table),
      update: (payload: Record<string, unknown>) => updateChain(table, payload),
      delete: () => deleteChain(table),
      insert: async (payload: Record<string, unknown>) => {
        inserts.push([table, payload]);
        return { error: config.insertError?.[table] ?? null };
      },
      upsert: async (payload: Record<string, unknown>, options?: unknown) => {
        upserts.push([table, payload]);
        upsertOptions.push([table, options]);
        const failing = config.upsertError?.[table];
        return { error: typeof failing === 'function' ? failing(payload) : failing ?? null };
      },
    }),
  };

  return { client, updates, rpcCalls, deletes, inserts, upserts, upsertOptions, deletedUserIds };
}

/** A `Request` shaped like what the Supabase Edge Runtime hands the handler. */
export function edgeRequest(body: unknown, init: RequestInit & { auth?: string | null } = {}): Request {
  const { auth = 'Bearer test.jwt.token', headers, ...rest } = init;
  const h = new Headers(headers);
  if (auth !== null && !h.has('Authorization')) {
    h.set('Authorization', auth);
  }
  return new Request('https://fn.test.supabase.co/', {
    method: 'POST',
    headers: h,
    body: body === undefined ? undefined : JSON.stringify(body),
    ...rest,
  });
}
