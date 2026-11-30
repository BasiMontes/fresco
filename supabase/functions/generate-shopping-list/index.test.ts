import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { hoyEnMadrid } from './remaining-days.ts'
import { captureDenoServe, edgeRequest, type EdgeHandler, getEdgeHandler } from '@/tests/mocks/edge-function'

/**
 * FRESCO-991 — orchestration coverage for `generate-shopping-list/index.ts`.
 * Consolidation, pricing and day filtering have their own tests; this pins
 * ownership (plan read scoped to the caller), the one-list-per-plan rule
 * (check AND unique-violation race), household scaling, substitutions and
 * the write.
 */

interface Config {
  user?: { id: string } | null
  plan?: unknown
  existingList?: unknown
  profile?: unknown
  slots?: unknown
  saveError?: { code?: string } | null
  savedList?: unknown
  /** What `check_and_increment_rate_limit` resolves: `true` (default) allows, anything else blocks. */
  rateLimit?: boolean | null
  rateLimitError?: unknown
  refreshError?: unknown
}

let config: Config
let inserted: Array<Record<string, unknown>>
let updated: Array<{ payload: Record<string, unknown>, id: unknown }>
let planUserFilters: unknown[]
let rpcCalls: Array<[string, unknown]>

function client() {
  const reads: Record<string, () => { data: unknown, error: unknown }> = {
    meal_plans: () => ({ data: config.plan ?? null, error: config.plan ? null : { message: 'none' } }),
    shopping_lists: () => ({ data: config.existingList ?? null, error: null }),
    user_profiles: () => ({ data: config.profile ?? null, error: null }),
    meal_plan_recipes: () => ({ data: config.slots ?? null, error: config.slots ? null : { message: 'none' } }),
  }
  return {
    auth: { getUser: async () => ({ data: { user: config.user === undefined ? { id: 'user_1' } : config.user }, error: null }) },
    rpc: async (name: string, args: unknown) => {
      rpcCalls.push([name, args])
      return { data: config.rateLimit === undefined ? true : config.rateLimit, error: config.rateLimitError ?? null }
    },
    from: (table: string) => ({
      select: () => {
        const result = reads[table]()
        const chain: Record<string, unknown> = {
          eq: (column: string, value: unknown) => {
            if (table === 'meal_plans' && column === 'user_id') planUserFilters.push(value)
            return chain
          },
          returns: () => chain,
          single: async () => result,
          maybeSingle: async () => result,
          then: (f: (v: unknown) => unknown) => Promise.resolve(result).then(f),
        }
        return chain
      },
      update: (payload: Record<string, unknown>) => ({
        eq: async (_column: string, id: unknown) => {
          updated.push({ payload, id })
          return { error: config.refreshError ?? null }
        },
      }),
      insert: (payload: Record<string, unknown>) => {
        inserted.push(payload)
        return {
          select: () => ({
            single: async () => ({
              data: config.saveError ? null : (config.savedList ?? { id: 'sl_1' }),
              error: config.saveError ?? null,
            }),
          }),
        }
      },
    }),
  }
}

captureDenoServe()
mock.module('../_shared/supabase-client.ts', () => ({ createRequestClient: () => client() }))

await import('./index.ts')
const handler: EdgeHandler = getEdgeHandler()

const FUTURE_MONDAY = '2099-01-05'
const PLAN = { id: 'mp_1', semana_iso: '2099-W02', user_id: 'user_1', fecha_inicio: FUTURE_MONDAY }

function slot(dia: string, nombre: string, ingredientes: string[], over: Record<string, unknown> = {}) {
  return {
    recipe_id: `r_${nombre}`,
    dia,
    sustitucion_ingrediente: null,
    recipes: { id: `r_${nombre}`, nombre, meta: { raciones: 2 }, ingredientes_principales: ingredientes, ingredientes_cantidades: null },
    ...over,
  }
}

function call(body: unknown = { meal_plan_id: 'mp_1' }) {
  return handler(edgeRequest(body))
}

function namesOf(items: unknown): string[] {
  return (items as Array<{ items: Array<{ nombre: string }> }>).flatMap(p => p.items.map(i => i.nombre.toLowerCase()))
}

beforeEach(() => {
  inserted = []
  updated = []
  planUserFilters = []
  rpcCalls = []
  config = { plan: PLAN, profile: { num_personas: 2 }, slots: [slot('lunes', 'tortilla', ['huevo', 'patata'])] }
})

describe('generate-shopping-list/index.ts', () => {
  test('401 without a user', async () => {
    config.user = null
    expect((await call()).status).toBe(401)
  })

  test('asks the rate limiter for generate-shopping-list, 60 an hour, for the verified user (A7-ABUSE-05)', async () => {
    await call()
    expect(rpcCalls[0]).toEqual(['check_and_increment_rate_limit', { p_user_id: 'user_1', p_endpoint: 'generate-shopping-list', p_limit: 60, p_window_seconds: 3600 }])
  })

  test('429 past the limit, before the plan is read or anything is written', async () => {
    config.rateLimit = false
    expect((await call()).status).toBe(429)
    expect(planUserFilters).toEqual([])
    expect(inserted).toEqual([])
  })

  test('fails closed: a limiter that errors is a 500, not a pass', async () => {
    config.rateLimit = null
    config.rateLimitError = { message: 'rpc down' }
    expect((await call()).status).toBe(500)
    expect(inserted).toEqual([])
  })

  test('a malformed request still counts against the limit, so a loop of them is capped too', async () => {
    expect((await handler(edgeRequest(undefined, { body: '{not json' }))).status).toBe(400)
    expect(rpcCalls).toHaveLength(1)
  })

  test('400 without meal_plan_id', async () => {
    expect((await call({})).status).toBe(400)
  })

  test('400, not 500, for a malformed body or a field of the wrong type (A7-API-05)', async () => {
    for (const body of ['{not json', 'null', '[]', '{"meal_plan_id":{}}', '{"meal_plan_id":"p1","refresh":"yes"}']) {
      expect((await handler(edgeRequest(undefined, { body }))).status).toBe(400)
    }
  })

  test('404 when the plan is not found for the caller, and the read is scoped to the caller id', async () => {
    config.plan = null
    expect((await call()).status).toBe(404)
    expect(planUserFilters).toEqual(['user_1'])
    expect(inserted).toEqual([])
  })

  test('409 when the plan already has a list, and nothing is written', async () => {
    config.existingList = { id: 'sl_old' }
    expect((await call()).status).toBe(409)
    expect(inserted).toEqual([])
  })

  test('404 when the plan has no slots', async () => {
    config.slots = []
    expect((await call()).status).toBe(404)
  })

  test('404 when reading the slots fails', async () => {
    config.slots = null
    expect((await call()).status).toBe(404)
  })

  test('a week that is already over still gets a full list (an empty one helps nobody)', async () => {
    config.plan = { ...PLAN, fecha_inicio: '2000-01-03' }
    const res = await call()
    expect(res.status).toBe(200)
    expect(namesOf(inserted[0].items)).toContain('huevo')
  })

  test('days already behind us (Madrid today) are left out of the list', async () => {
    const hoy = new Date(`${hoyEnMadrid()}T00:00:00Z`)
    hoy.setUTCDate(hoy.getUTCDate() - 2)
    config.plan = { ...PLAN, fecha_inicio: hoy.toISOString().slice(0, 10) }
    config.slots = [slot('lunes', 'pasado', ['sardina']), slot('martes', 'pasado2', ['merluza']), slot('miercoles', 'hoy', ['huevo'])]
    await call()
    const names = namesOf(inserted[0].items)
    expect(names).toContain('huevo')
    expect(names).not.toContain('sardina')
    expect(names).not.toContain('merluza')
  })

  test('422 when slots carry no recipe or no ingredients, and no list is written', async () => {
    config.slots = [{ recipe_id: null, dia: 'lunes', sustitucion_ingrediente: null, recipes: null }]
    expect((await call()).status).toBe(422)
    // FRESCO-1264: "never an empty list presented as valid". A 422 with a list stored behind it would be exactly that.
    expect(inserted).toEqual([])
  })

  test('200 persists the list for the verified user and returns it with a cost range', async () => {
    const res = await call()
    expect(res.status).toBe(200)
    const body = await res.json() as { shopping_list_id: string, pasillos: unknown, resumen: { coste_estimado_min: number, coste_estimado_max: number } }
    expect(body.shopping_list_id).toBe('sl_1')
    expect(namesOf(body.pasillos).join(' ')).toContain('huevo')
    expect(inserted).toHaveLength(1)
    expect(inserted[0]).toMatchObject({
      meal_plan_id: 'mp_1',
      user_id: 'user_1',
      coste_estimado_min: body.resumen.coste_estimado_min,
      coste_estimado_max: body.resumen.coste_estimado_max,
    })
    expect(body.resumen.coste_estimado_max).toBeGreaterThanOrEqual(body.resumen.coste_estimado_min)
  })

  test('the household size scales the quantities, and is clamped to 1..10', async () => {
    async function totalFor(numPersonas: number) {
      config.profile = { num_personas: numPersonas }
      config.slots = [slot('lunes', 'lentejas', ['arroz'])]
      inserted = []
      await call()
      return JSON.stringify(inserted[0].items)
    }
    const two = await totalFor(2)
    const ten = await totalFor(10)
    expect(ten).not.toBe(two)
    expect(await totalFor(500)).toBe(ten)
    expect(await totalFor(0)).toBe(await totalFor(1))
  })

  test('children count as 0.7 of an adult serving', async () => {
    async function listFor(profile: Record<string, unknown>) {
      config.profile = profile
      config.slots = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'].map(dia => slot(dia, 'lentejas', ['arroz', 'lentejas']))
      inserted = []
      await call()
      return JSON.stringify(inserted[0].items)
    }
    const family = await listFor({ num_personas: 10, adultos: 1, ninos: 9 })
    expect(family).toBe(await listFor({ num_personas: 7.3 }))
    expect(family).not.toBe(await listFor({ num_personas: 10, adultos: 10, ninos: 0 }))
  })

  test('a missing profile defaults the household to 2', async () => {
    config.profile = null
    const noProfile = await call()
    const withDefault = (() => { inserted = []; config.profile = { num_personas: 2 }; return call() })()
    expect(noProfile.status).toBe(200)
    await withDefault
    expect(inserted).toHaveLength(1)
  })

  test('a confirmed substitution swaps the ingredient name on that slot only', async () => {
    config.slots = [
      slot('lunes', 'tortilla', ['huevo', 'patata'], { sustitucion_ingrediente: { original: 'Huevo', sustituto: 'tofu' } }),
      slot('martes', 'revuelto', ['huevo']),
    ]
    await call()
    const names = namesOf(inserted[0].items)
    expect(names).toContain('tofu')
    expect(names).toContain('huevo')
  })

  test('409 (not 500) when a concurrent request wins the unique_plan_lista race', async () => {
    config.saveError = { code: '23505' }
    expect((await call()).status).toBe(409)
  })

  test('500 on any other save failure', async () => {
    config.saveError = { code: 'XX000' }
    expect((await call()).status).toBe(500)
  })

  describe('refresh: rebuild the list in place (FRESCO-1010)', () => {
    const refresh = () => call({ meal_plan_id: 'mp_1', refresh: true })
    const OLD = { id: 'sl_old', items: [{ nombre: 'Verduras', orden: 1, items: [{ nombre: 'Patata', cantidad: 1, unidad: 'kg', comprado: true }] }] }

    test('404 when there is no list to refresh, and nothing is written', async () => {
      expect((await refresh()).status).toBe(404)
      expect(inserted).toEqual([])
      expect(updated).toEqual([])
    })

    test('updates the existing list in place: same id, no insert, stale flag cleared, cost refreshed', async () => {
      config.existingList = OLD
      const res = await refresh()
      expect(res.status).toBe(200)
      const body = await res.json() as { shopping_list_id: string, resumen: { total_items: number, coste_estimado_min: number, coste_estimado_max: number, moneda: string } }
      expect(body.shopping_list_id).toBe('sl_old')
      expect(body.resumen.moneda).toBe('EUR')
      expect(body.resumen.total_items).toBeGreaterThan(0)
      expect(inserted).toEqual([])
      expect(updated).toHaveLength(1)
      expect(updated[0].id).toBe('sl_old')
      expect(updated[0].payload).toMatchObject({
        desactualizada_desde: null,
        coste_estimado_min: body.resumen.coste_estimado_min,
        coste_estimado_max: body.resumen.coste_estimado_max,
      })
    })

    test('an old list with no items is rebuilt from the plan alone', async () => {
      config.existingList = { id: 'sl_old', items: null }
      const res = await refresh()
      expect(res.status).toBe(200)
      expect(namesOf(updated[0].payload.items)).toContain('huevo')
    })

    test('500 when the in-place update fails', async () => {
      config.existingList = OLD
      config.refreshError = { message: 'db down' }
      expect((await refresh()).status).toBe(500)
    })
  })
})
