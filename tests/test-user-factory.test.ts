import { describe, expect, spyOn, test } from 'bun:test';
import { recordConsents, sendSeedRequest } from './test-helpers';
import { buildProfileRow, deleteTrackedUsers, generateCurrentWeekPlan, previousMadridMonth, seedFullWeekMenu, seedLastWeekCookedHistory, seedShoppingListForCurrentPlan } from './test-user-factory';

/**
 * FRESCO-1197: a profile created now starts as "not seen" and the first-visit tour would open over every
 * scenario, so the factory seeds the account as having seen it, unless a scenario asks for the tour.
 */
describe('buildProfileRow', () => {
  test('marks the tour as seen by default, so its overlay does not cover the screen under test', () => {
    expect(buildProfileRow('user-1', false)).toEqual({ id: 'user-1', recorrido_visto: true });
  });

  test('leaves the profile as the app creates it when the scenario wants the tour', () => {
    expect(buildProfileRow('user-1', true)).toEqual({ id: 'user-1' });
  });
});

/**
 * FRESCO-1136: a 502 from the gateway of the local Supabase stack ("An invalid response was received from
 * the upstream server") used to fail the whole scenario while seeding; it is now retried, but only a 5xx.
 */
describe('sendSeedRequest', () => {
  const answer = (status: number) => ({ ok: () => status >= 200 && status < 300, status: () => status });
  const noWait = async () => {};

  test('returns the first answer untouched when it is fine, without retrying or waiting', async () => {
    const waits: number[] = [];
    let calls = 0;

    const { res, retried } = await sendSeedRequest(async () => { calls++; return answer(201); }, async (ms) => { waits.push(ms); });

    expect(res.status()).toBe(201);
    expect(retried).toBe(false);
    expect(calls).toBe(1);
    expect(waits).toEqual([]);
  });

  test('retries a 502 with a growing pause and returns the first good answer', async () => {
    const waits: number[] = [];
    const statuses = [502, 502, 201];
    let calls = 0;

    const { res, retried } = await sendSeedRequest(async () => answer(statuses[calls++]), async (ms) => { waits.push(ms); });

    expect(res.ok()).toBe(true);
    expect(retried).toBe(true);
    expect(calls).toBe(3);
    expect(waits).toEqual([400, 800]);
  });

  test('gives up after three attempts and returns the last 5xx so the caller can report it', async () => {
    let calls = 0;

    const { res, retried } = await sendSeedRequest(async () => { calls++; return answer(502); }, noWait);

    expect(calls).toBe(3);
    expect(res.status()).toBe(502);
    expect(retried).toBe(true);
  });

  test('a 4xx is a real answer: returned at once, never retried', async () => {
    for (const status of [400, 403, 409, 422]) {
      let calls = 0;
      const { res, retried } = await sendSeedRequest(async () => { calls++; return answer(status); }, noWait);
      expect(calls).toBe(1);
      expect(res.status()).toBe(status);
      expect(retried).toBe(false);
    }
  });

  test('a 409 after a retried 5xx is flagged, because the first attempt may have been committed', async () => {
    const statuses = [502, 409];
    let calls = 0;

    const { res, retried } = await sendSeedRequest(async () => answer(statuses[calls++]), noWait);

    expect(res.status()).toBe(409);
    expect(retried).toBe(true);
  });
});

/**
 * FRESCO-1149: the menu seeding writes (`meal_plans`, then `meal_plan_recipes`) failed a scenario on one 502 from
 * the gateway ("Failed to seed meal_plans: 502", run 43048810440). They now go through `sendSeedRequest`, and a 409
 * after a retried 5xx means the first attempt was committed.
 */
describe('seedFullWeekMenu', () => {
  const PLAN_ID = 'plan-1';
  const reply = (status: number, body: unknown = []) => ({
    ok: () => status >= 200 && status < 300,
    status: () => status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  });

  /** A request double: `plans` and `slots` are the scripted answers to the two POSTs, in order. */
  function fakeRequest(plans: number[], slots: number[]) {
    const calls = { plans: 0, slots: 0, planReads: 0 };
    const request = {
      get: async (url: string) => {
        if (url.includes('/recipes?')) { return reply(200, [{ id: 'r1', nombre: 'Receta' }]); }
        calls.planReads++;
        return reply(200, [{ id: PLAN_ID }]);
      },
      post: async (url: string) => {
        if (url.endsWith('/meal_plans')) { return reply(plans[calls.plans++], [{ id: PLAN_ID }]); }
        return reply(slots[calls.slots++]);
      },
    };
    return { request: request as unknown as Parameters<typeof seedFullWeekMenu>[0], calls };
  }

  const user = { id: 'user-1', accessToken: 'token' } as Parameters<typeof seedFullWeekMenu>[1];

  test('retries a 502 on the plan write and carries on with the plan it created', async () => {
    const { request, calls } = fakeRequest([502, 201], [201]);

    await seedFullWeekMenu(request, user);

    expect(calls.plans).toBe(2);
    expect(calls.slots).toBe(1);
    expect(calls.planReads).toBe(0);
  });

  test('a 409 after a retried 502 reads the existing plan back instead of failing', async () => {
    const { request, calls } = fakeRequest([502, 409], [201]);

    await seedFullWeekMenu(request, user);

    expect(calls.planReads).toBe(1);
    expect(calls.slots).toBe(1);
  });

  test('a 409 with no earlier 5xx is a real conflict and is reported', async () => {
    const { request } = fakeRequest([409], [201]);

    await expect(seedFullWeekMenu(request, user)).rejects.toThrow('Failed to seed meal_plans: 409');
  });

  test('gives up after three 502 and reports the last status', async () => {
    const { request, calls } = fakeRequest([502, 502, 502], [201]);

    await expect(seedFullWeekMenu(request, user)).rejects.toThrow('Failed to seed meal_plans: 502');
    expect(calls.plans).toBe(3);
  });

  test('a 409 on the slots after a retried 502 means they were written', async () => {
    const { request, calls } = fakeRequest([201], [502, 409]);

    await seedFullWeekMenu(request, user);

    expect(calls.slots).toBe(2);
  });

  test('a 409 on the slots with no earlier 5xx is reported', async () => {
    const { request } = fakeRequest([201], [409]);

    await expect(seedFullWeekMenu(request, user)).rejects.toThrow('Failed to seed meal_plan_recipes: 409');
  });
});

/**
 * FRESCO-1219: one 502 from the gateway while seeding last week's history failed the ADR-0005 scenario (run
 * 45891399506, "Failed to seed last week's history: 502"). Both writes now go through `sendSeedRequest`.
 */
describe('seedLastWeekCookedHistory', () => {
  const PLAN_ID = 'plan-last-week';
  const reply = (status: number, body: unknown = []) => ({
    ok: () => status >= 200 && status < 300,
    status: () => status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  });

  /** A request double: `plans` and `slots` are the scripted answers to the two POSTs, in order. */
  function fakeRequest(plans: number[], slots: number[]) {
    const calls = { plans: 0, slots: 0, planReads: [] as string[] };
    const request = {
      get: async (url: string) => {
        if (url.includes('/recipes?')) { return reply(200, [{ id: 'r1' }]); }
        calls.planReads.push(url);
        return reply(200, [{ id: PLAN_ID }]);
      },
      post: async (url: string) => {
        if (url.endsWith('/meal_plans')) { return reply(plans[calls.plans++], [{ id: PLAN_ID }]); }
        return reply(slots[calls.slots++]);
      },
    };
    return { request: request as unknown as Parameters<typeof seedLastWeekCookedHistory>[0], calls };
  }

  const user = { id: 'user-1', accessToken: 'token' } as Parameters<typeof seedLastWeekCookedHistory>[1];

  test('retries a 502 on the history write', async () => {
    const { request, calls } = fakeRequest([201], [502, 201]);

    await seedLastWeekCookedHistory(request, user);

    expect(calls.slots).toBe(2);
    expect(calls.planReads).toEqual([]);
  });

  test('retries a 502 on the plan write and carries on with the plan it created', async () => {
    const { request, calls } = fakeRequest([502, 201], [201]);

    await seedLastWeekCookedHistory(request, user);

    expect(calls.plans).toBe(2);
    expect(calls.slots).toBe(1);
  });

  test('a 409 after a retried 502 reads back the plan of that week instead of failing', async () => {
    const { request, calls } = fakeRequest([502, 409], [201]);

    await seedLastWeekCookedHistory(request, user);

    expect(calls.planReads).toHaveLength(1);
    expect(calls.planReads[0]).toContain('user_id=eq.user-1&semana_iso=eq.');
    expect(calls.slots).toBe(1);
  });

  test('a 409 on the history after a retried 502 means it was written', async () => {
    const { request, calls } = fakeRequest([201], [502, 409]);

    await seedLastWeekCookedHistory(request, user);

    expect(calls.slots).toBe(2);
  });

  test('a 409 with no earlier 5xx is a real conflict, on either write', async () => {
    await expect(seedLastWeekCookedHistory(fakeRequest([409], [201]).request, user)).rejects.toThrow('Failed to seed last week\'s meal_plans: 409');
    await expect(seedLastWeekCookedHistory(fakeRequest([201], [409]).request, user)).rejects.toThrow('Failed to seed last week\'s history: 409');
  });

  test('gives up after three 502 on the history and reports the last status', async () => {
    const { request, calls } = fakeRequest([201], [502, 502, 502]);

    await expect(seedLastWeekCookedHistory(request, user)).rejects.toThrow('Failed to seed last week\'s history: 502');
    expect(calls.slots).toBe(3);
  });
});

/**
 * FRESCO-1219: the two seeding calls that go through an Edge Function failed a scenario on one 5xx (run 44934372466:
 * "generate-shopping-list failed: 500 Error verificando el límite de peticiones" and "generate-meal-plan failed: 500
 * Error guardando el plan en la BD", both a 502 between the gateway and PostgREST). They now go through `sendSeedRequest`.
 */
// FRESCO-1399 — "last month" of the monthly summary scenarios, computed from the day of the run on the Madrid calendar.
describe('previousMadridMonth', () => {
  test('is the month before the one the Madrid date is in, named in Spanish', () => {
    const { mes, nombre } = previousMadridMonth(new Date('2026-12-08T10:00:00Z'));

    expect(mes).toBe('2026-11');
    expect(nombre).toBe('noviembre');
  });

  test('in January it is December of the year before', () => {
    expect(previousMadridMonth(new Date('2027-01-15T10:00:00Z')).mes).toBe('2026-12');
  });

  test('uses the Madrid date, not the UTC one: 23:30 UTC on 30 Nov is already 1 Dec in Madrid', () => {
    expect(previousMadridMonth(new Date('2026-11-30T23:30:00Z')).mes).toBe('2026-11');
    expect(previousMadridMonth(new Date('2026-11-30T22:30:00Z')).mes).toBe('2026-10');
  });

  test('the week it seeds is the first Monday inside that month, so it belongs to that month', () => {
    const { firstMonday } = previousMadridMonth(new Date('2026-12-08T10:00:00Z'));

    expect(firstMonday.toISOString().slice(0, 10)).toBe('2026-11-02');
    expect(firstMonday.getUTCDay()).toBe(1);
  });

  test('a month that starts on a Monday seeds that very day, and one that starts on a Sunday the day after', () => {
    expect(previousMadridMonth(new Date('2026-07-20T10:00:00Z')).firstMonday.toISOString().slice(0, 10)).toBe('2026-06-01');
    expect(previousMadridMonth(new Date('2026-03-20T10:00:00Z')).firstMonday.toISOString().slice(0, 10)).toBe('2026-02-02');
  });
});

describe('Edge Function seeding', () => {
  const reply = (status: number, body: unknown = []) => ({
    ok: () => status >= 200 && status < 300,
    status: () => status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  });
  const user = { id: 'user-1', accessToken: 'token' } as Parameters<typeof generateCurrentWeekPlan>[1];

  /** A request double: `answers` are the scripted statuses for the POST to `fn`, in order. */
  function fakeRequest(fn: string, answers: number[]) {
    const calls = { posts: 0 };
    const request = {
      get: async () => reply(200, [{ id: 'plan-1' }]),
      post: async (url: string) => {
        expect(url).toContain(`/functions/v1/${fn}`);
        return reply(answers[calls.posts++]);
      },
    };
    return { request: request as unknown as Parameters<typeof generateCurrentWeekPlan>[0], calls };
  }

  describe('generateCurrentWeekPlan', () => {
    test('retries a 500 and carries on once the function answers', async () => {
      const { request, calls } = fakeRequest('generate-meal-plan', [500, 200]);

      await generateCurrentWeekPlan(request, user);

      expect(calls.posts).toBe(2);
    });

    test('a 409 after a retried 5xx means the plan was written, so it does not fail', async () => {
      const { request, calls } = fakeRequest('generate-meal-plan', [500, 409]);

      await generateCurrentWeekPlan(request, user);

      expect(calls.posts).toBe(2);
    });

    test('a 409 with no earlier 5xx is a real conflict and is reported', async () => {
      const { request, calls } = fakeRequest('generate-meal-plan', [409]);

      await expect(generateCurrentWeekPlan(request, user)).rejects.toThrow('generate-meal-plan failed: 409');
      expect(calls.posts).toBe(1);
    });

    test('gives up after three 5xx and reports the last status', async () => {
      const { request, calls } = fakeRequest('generate-meal-plan', [500, 502, 500]);

      await expect(generateCurrentWeekPlan(request, user)).rejects.toThrow('generate-meal-plan failed: 500');
      expect(calls.posts).toBe(3);
    });
  });

  describe('seedShoppingListForCurrentPlan', () => {
    test('retries a 500 and carries on once the function answers', async () => {
      const { request, calls } = fakeRequest('generate-shopping-list', [500, 200]);

      await seedShoppingListForCurrentPlan(request, user);

      expect(calls.posts).toBe(2);
    });

    test('a 409 means the list already exists, with or without a retry', async () => {
      const { request, calls } = fakeRequest('generate-shopping-list', [500, 409]);

      await seedShoppingListForCurrentPlan(request, user);

      expect(calls.posts).toBe(2);
    });

    test('a 4xx other than 409 is reported at once, without retrying', async () => {
      const { request, calls } = fakeRequest('generate-shopping-list', [403]);

      await expect(seedShoppingListForCurrentPlan(request, user)).rejects.toThrow('generate-shopping-list failed: 403');
      expect(calls.posts).toBe(1);
    });

    test('gives up after three 5xx and reports the last status', async () => {
      const { request, calls } = fakeRequest('generate-shopping-list', [500, 500, 502]);

      await expect(seedShoppingListForCurrentPlan(request, user)).rejects.toThrow('generate-shopping-list failed: 502');
      expect(calls.posts).toBe(3);
    });
  });
});

/** FRESCO-1016 (A7-TEST-09): a failed cleanup is reported, not swallowed, and never stops the others. */
describe('deleteTrackedUsers', () => {
  test('deletes every id and reports none failed when all go well', async () => {
    const deleted: string[] = [];

    const failed = await deleteTrackedUsers(['a', 'b', 'c'], async (id) => { deleted.push(id); });

    expect(failed).toEqual([]);
    expect(deleted.sort()).toEqual(['a', 'b', 'c']);
  });

  test('one failure does not stop the rest, and the failed id comes back', async () => {
    const deleted: string[] = [];
    const spy = spyOn(console, 'error').mockImplementation(() => {});
    try {
      const failed = await deleteTrackedUsers(['a', 'b', 'c'], async (id) => {
        if (id === 'b') { throw new Error('403 forbidden'); }
        deleted.push(id);
      });

      expect(failed).toEqual(['b']);
      expect(deleted.sort()).toEqual(['a', 'c']);
    }
    finally {
      spy.mockRestore();
    }
  });

  test('each failure is annotated for the run page with the id and the reason', async () => {
    const spy = spyOn(console, 'error').mockImplementation(() => {});
    try {
      await deleteTrackedUsers(['x'], async () => { throw new Error('boom'); });

      expect(spy).toHaveBeenCalledTimes(1);
      expect(String(spy.mock.calls[0][0])).toContain('::error::');
      expect(String(spy.mock.calls[0][0])).toContain('x');
      expect(String(spy.mock.calls[0][0])).toContain('boom');
    }
    finally {
      spy.mockRestore();
    }
  });
});

/**
 * FRESCO-1148: `recordConsents` seeds the consents of every factory user, and a 502 from the gateway on that
 * one write failed the scenario (the gap #916 left when it retried the other seeding writes).
 */
describe('recordConsents', () => {
  const realFetch = globalThis.fetch;
  const previousEnv = { url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY };

  function restoreEnv(name: string, value: string | undefined) {
    if (value === undefined) {
      delete process.env[name];
    }
    else {
      process.env[name] = value;
    }
  }

  function stubFetch(statuses: number[]) {
    let calls = 0;
    globalThis.fetch = (async () => {
      const status = statuses[calls++];
      return new Response(status === 200 ? 'null' : 'bad gateway', { status });
    }) as unknown as typeof fetch;
    return { calls: () => calls };
  }

  function setup(statuses: number[]) {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://seed.test';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-test';
    return stubFetch(statuses);
  }

  function restore() {
    globalThis.fetch = realFetch;
    restoreEnv('NEXT_PUBLIC_SUPABASE_URL', previousEnv.url);
    restoreEnv('SUPABASE_SERVICE_ROLE_KEY', previousEnv.key);
  }

  test('writes once when the first answer is fine', async () => {
    const stub = setup([200]);
    try {
      await recordConsents('user-1', ['terms']);
      expect(stub.calls()).toBe(1);
    }
    finally { restore(); }
  });

  test('retries a 502 and succeeds on the next answer', async () => {
    const stub = setup([502, 200]);
    try {
      await recordConsents('user-1', ['terms']);
      expect(stub.calls()).toBe(2);
    }
    finally { restore(); }
  });

  test('gives up after three attempts and reports the last status and body', async () => {
    const stub = setup([502, 502, 502]);
    try {
      await expect(recordConsents('user-1', ['terms', 'privacy'])).rejects.toThrow('record_consents(terms,privacy) failed: 502 bad gateway');
      expect(stub.calls()).toBe(3);
    }
    finally { restore(); }
  });

  test('does not retry a 4xx, it is a real answer', async () => {
    const stub = setup([400]);
    try {
      await expect(recordConsents('user-1', ['terms'])).rejects.toThrow('failed: 400');
      expect(stub.calls()).toBe(1);
    }
    finally { restore(); }
  });
});
