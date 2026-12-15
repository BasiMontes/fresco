import { afterEach, beforeEach, describe, expect, mock, setSystemTime, test } from 'bun:test'
import { captureDenoServe, edgeRequest, type EdgeHandler, fakeEdgeClient, type FakeEdgeClient, getEdgeHandler } from '@/tests/mocks/edge-function'

/**
 * FRESCO-779 (audit-6 A6-S2) — the weekly push sender must not be a blind SSRF
 * and must not let one slow endpoint stall the batch. Pins: endpoints off the
 * push-service allowlist are never fetched, every send carries a timeout, sends
 * run in bounded parallel batches, a failing send never aborts the rest, and the
 * batch stops starting new sends once its time budget is spent.
 */

interface SendCall { endpoint: string, options: unknown, payload: string }

let svc: FakeEdgeClient
let sends: SendCall[] = []
let inFlight = 0
let maxInFlight = 0
let sendImpl: (endpoint: string) => Promise<void> = async () => {}

captureDenoServe()
void mock.module('../_shared/service-role-client.ts', () => ({ createServiceRoleClient: () => svc.client }))
void mock.module('../_shared/posthog.ts', () => ({ captureServerEvent: async () => {} }))
void mock.module('web-push', () => ({
  default: {
    setVapidDetails: () => {},
    sendNotification: async (subscription: { endpoint: string }, payload: string, options: unknown) => {
      sends.push({ endpoint: subscription.endpoint, options, payload })
      inFlight++
      maxInFlight = Math.max(maxInFlight, inFlight)
      try {
        await sendImpl(subscription.endpoint)
      }
      finally {
        inFlight--
      }
    },
  },
}))

process.env.SUPABASE_SECRET_KEYS = JSON.stringify({ default: 'service-key' })
process.env.VAPID_PUBLIC_KEY = 'pub'
process.env.VAPID_PRIVATE_KEY = 'priv'
process.env.VAPID_SUBJECT = 'mailto:test@example.com'

await import('./index.ts')
const handler: EdgeHandler = getEdgeHandler()

const GOOD = 'https://fcm.googleapis.com/fcm/send/'

function row(i: number, endpoint = `${GOOD}${i}`) {
  return { id: `sub_${i}`, user_id: `user_${i}`, endpoint, p256dh: 'k', auth: 'a' }
}

function call() {
  return handler(edgeRequest(undefined, { headers: { apikey: 'service-key' }, auth: null }))
}

function withTargets(rows: ReturnType<typeof row>[]) {
  svc = fakeEdgeClient({ rpc: { get_push_subscriptions_without_current_plan: { data: rows } } })
}

beforeEach(() => {
  sends = []
  inFlight = 0
  maxInFlight = 0
  sendImpl = async () => {}
  svc = fakeEdgeClient()
})

afterEach(() => {
  setSystemTime()
})

describe('send-weekly-reengagement-push/index.ts', () => {
  test('401 when the caller is not the service-role cron', async () => {
    const res = await handler(edgeRequest(undefined, { headers: { apikey: 'wrong' }, auth: null }))
    expect(res.status).toBe(401)
    expect(sends).toEqual([])
  })

  test('a finished pass records its heartbeat, also in a week with no targets (FRESCO-1017)', async () => {
    withTargets([])

    expect((await call()).status).toBe(200)

    expect(svc.upserts).toHaveLength(1)
    expect(svc.upserts[0]?.[0]).toBe('job_heartbeat')
    expect(svc.upserts[0]?.[1]).toMatchObject({ job: 'send-weekly-reengagement-push' })
  })

  test('a rejected caller records no heartbeat (FRESCO-1017)', async () => {
    await handler(edgeRequest(undefined, { headers: { apikey: 'wrong' }, auth: null }))

    expect(svc.upserts).toEqual([])
  })

  test('sends to a real push endpoint with a request timeout', async () => {
    withTargets([row(1)])
    const res = await call()
    expect(res.status).toBe(200)
    expect(sends).toHaveLength(1)
    expect((sends[0].options as { timeout: number }).timeout).toBeGreaterThan(0)
    expect((sends[0].options as { timeout: number }).timeout).toBeLessThanOrEqual(15_000)
  })

  /**
   * FRESCO-1387: `web-push` defaults to a 4-week TTL, so a phone offline for weeks got every reminder it
   * missed at once. The send now expires in hours and carries a fixed topic, so the push service replaces a
   * pending reminder instead of queueing behind it.
   */
  test('every send expires in hours and carries the fixed topic (FRESCO-1387)', async () => {
    withTargets([row(1), row(2)])

    await call()

    expect(sends).toHaveLength(2)
    for (const send of sends) {
      expect(send.options).toMatchObject({ TTL: 6 * 60 * 60, topic: 'weekly-plan' })
    }
  })

  describe('one reminder per person and week (FRESCO-1387)', () => {
    const SUNDAY_18_UTC = new Date('2026-11-08T18:00:00Z') // next ISO week: 2026-W46

    test('a second run skips whoever notice_deliveries already lists for the week and still sends to the rest', async () => {
      setSystemTime(SUNDAY_18_UTC)
      svc = fakeEdgeClient({
        rpc: { get_push_subscriptions_without_current_plan: { data: [row(1), row(2), row(3)] } },
        rows: { notice_deliveries: [{ user_id: 'user_2' }] },
      })

      const res = await call()

      expect(sends.map(s => s.endpoint)).toEqual([`${GOOD}1`, `${GOOD}3`])
      expect(await res.json()).toMatchObject({ users_targeted: 3, notifications_sent: 2 })
    })

    test('a person with two devices who already got the push gets neither again', async () => {
      svc = fakeEdgeClient({
        rpc: { get_push_subscriptions_without_current_plan: { data: [row(1), { ...row(1), id: 'sub_1b', endpoint: `${GOOD}1b` }, row(2)] } },
        rows: { notice_deliveries: [{ user_id: 'user_1' }] },
      })

      await call()

      expect(sends.map(s => s.endpoint)).toEqual([`${GOOD}2`])
    })

    test('when everyone already got it nothing is sent, and the pass still counts (heartbeat written)', async () => {
      svc = fakeEdgeClient({
        rpc: { get_push_subscriptions_without_current_plan: { data: [row(1)] } },
        rows: { notice_deliveries: [{ user_id: 'user_1' }] },
      })

      const res = await call()

      expect(res.status).toBe(200)
      expect(sends).toEqual([])
      expect(svc.upserts.map(([table]) => table)).toEqual(['job_heartbeat'])
    })

    test('if the read of notice_deliveries fails, it sends to everyone targeted instead of to no one', async () => {
      svc = fakeEdgeClient({
        rpc: { get_push_subscriptions_without_current_plan: { data: [row(1), row(2)] } },
        selectError: { notice_deliveries: { message: 'boom' } },
      })

      const res = await call()

      expect(res.status).toBe(200)
      expect(sends).toHaveLength(2)
    })

    test('what the first run delivered is recorded for the week, so a re-run can skip it', async () => {
      setSystemTime(SUNDAY_18_UTC)
      withTargets([row(1)])

      await call()

      // The sender upserts an array of rows; the fake types a payload as one record.
      expect(svc.upserts.find(([table]) => table === 'notice_deliveries')?.[1] as unknown).toEqual([
        { user_id: 'user_1', notice: 'weekly_plan', channel: 'push', semana_iso: '2026-W46' },
      ])
    })
  })

  test('never fetches an endpoint outside the push-service allowlist (A6-S2)', async () => {
    withTargets([
      row(1),
      row(2, 'https://attacker.tld/x'),
      row(3, 'http://169.254.169.254/latest/meta-data/'),
      row(4, 'https://fcm.googleapis.com.attacker.tld/x'),
    ])
    const res = await call()
    expect(res.status).toBe(200)
    expect(sends.map(s => s.endpoint)).toEqual([`${GOOD}1`])
    const body = await res.json() as { users_targeted: number, notifications_sent: number }
    expect(body.notifications_sent).toBe(1)
    expect(body.users_targeted).toBe(1)
  })

  test('runs sends in bounded parallel batches instead of one at a time', async () => {
    withTargets(Array.from({ length: 25 }, (_, i) => row(i)))
    sendImpl = async () => {
      await new Promise(resolve => setTimeout(resolve, 5))
    }
    const res = await call()
    expect(res.status).toBe(200)
    expect(sends).toHaveLength(25)
    expect(maxInFlight).toBeGreaterThan(1)
    expect(maxInFlight).toBeLessThanOrEqual(10)
  })

  test('a failing send is skipped and the rest of the batch still goes out', async () => {
    withTargets([row(1), row(2), row(3)])
    sendImpl = async (endpoint) => {
      if (endpoint.endsWith('/2')) throw Object.assign(new Error('timeout'), { statusCode: 504 })
    }
    const res = await call()
    expect(res.status).toBe(200)
    expect(sends).toHaveLength(3)
    expect(await res.json()).toMatchObject({ notifications_sent: 2, stale_subscriptions_removed: 0 })
    expect(svc.deletes).toEqual([])
  })

  test('a 410 from the push service removes the dead subscription', async () => {
    withTargets([row(1), row(2)])
    sendImpl = async (endpoint) => {
      if (endpoint.endsWith('/1')) throw Object.assign(new Error('gone'), { statusCode: 410 })
    }
    const res = await call()
    expect(await res.json()).toMatchObject({ notifications_sent: 1, stale_subscriptions_removed: 1 })
    expect(svc.deletes).toEqual([['push_subscriptions', 'sub_1']])
  })

  test('stops starting new batches once the time budget is spent', async () => {
    withTargets(Array.from({ length: 30 }, (_, i) => row(i)))
    sendImpl = async () => {
      // The first batch "takes" longer than the whole budget.
      setSystemTime(new Date(Date.now() + 10 * 60 * 1000))
    }
    const res = await call()
    expect(res.status).toBe(200)
    expect(sends).toHaveLength(10)
  })

  /**
   * FRESCO-1180: the cron fires on Sunday evening, when the current ISO week ends in a few hours. The
   * reminder is about the NEXT week: a user with a plan this week and none next must get it, and one who
   * already planned the next week must not (the RPC excludes whoever has a plan for the week it is given).
   */
  describe('the week the reminder is about (FRESCO-1180)', () => {
    const SUNDAY_18_UTC = new Date('2026-11-08T18:00:00Z') // ISO week 2026-W45, the cron's slot

    test('asks for the users WITHOUT a plan for the NEXT week, not the one that is ending', async () => {
      setSystemTime(SUNDAY_18_UTC)
      withTargets([row(1)])

      const res = await call()

      expect(svc.rpcCalls).toEqual([['get_push_subscriptions_without_current_plan', { p_semana_iso: '2026-W46' }]])
      expect(await res.json()).toMatchObject({ semana_iso: '2026-W46' })
    })

    test('the reminder text talks about the next week', async () => {
      setSystemTime(SUNDAY_18_UTC)
      withTargets([row(1)])

      await call()

      const payload = JSON.parse(sends[0].payload) as { title: string, body: string, url: string }
      expect(payload.title).toBe('¿Ya has planificado la próxima semana?')
      expect(payload.body).toContain('la semana que viene')
      expect(payload.url).toBe('/menu')
    })

    test('the heartbeat of the pass is still written', async () => {
      setSystemTime(SUNDAY_18_UTC)
      withTargets([])

      await call()

      expect(svc.upserts).toHaveLength(1)
    })
  })

  /**
   * FRESCO-1183: the heartbeat means "the pass did its work". A pass in which every send failed (a 403 from VAPID
   * keys that do not match the stored subscriptions) used to write it anyway, and the monitor said ok.
   */
  describe('an honest heartbeat (FRESCO-1183)', () => {
    let errorLines: Array<{ message: string, [key: string]: unknown }> = []
    const realConsoleError = console.error
    beforeEach(() => {
      errorLines = []
      console.error = (line: unknown) => { errorLines.push(JSON.parse(String(line))) }
    })
    afterEach(() => {
      console.error = realConsoleError
    })
    const messages = () => errorLines.map(line => line.message)

    test('every send rejected with 403 writes no heartbeat, answers 500, keeps the subscriptions and says it is the VAPID configuration', async () => {
      withTargets([row(1), row(2), row(3)])
      sendImpl = async () => { throw Object.assign(new Error('forbidden'), { statusCode: 403 }) }

      const res = await call()

      expect(res.status).toBe(500)
      expect(svc.upserts).toEqual([])
      expect(svc.deletes).toEqual([])
      expect((await res.json() as { error: string }).error).toContain('VAPID')
      expect(messages()).toContain('Server error returned to the caller')
    })

    test('every send failing with a 5xx is also a failed pass, without the configuration hint', async () => {
      withTargets([row(1), row(2)])
      sendImpl = async () => { throw Object.assign(new Error('unavailable'), { statusCode: 503 }) }

      const res = await call()

      expect(res.status).toBe(500)
      expect(svc.upserts).toEqual([])
      expect((await res.json() as { error: string }).error).not.toContain('VAPID')
    })

    test('a pass that only cleaned dead endpoints (404/410) is healthy: heartbeat written, nothing reported', async () => {
      withTargets([row(1), row(2)])
      sendImpl = async (endpoint) => { throw Object.assign(new Error('gone'), { statusCode: endpoint.endsWith('/1') ? 404 : 410 }) }

      const res = await call()

      expect(res.status).toBe(200)
      expect(svc.upserts).toHaveLength(1)
      expect(svc.deletes).toHaveLength(2)
      expect(messages()).not.toContain('Some push sends failed')
    })

    test('some sends rejected with 403 among others that went out: the pass counts, the failure is reported as configuration', async () => {
      withTargets([row(1), row(2), row(3)])
      sendImpl = async (endpoint) => { if (endpoint.endsWith('/2')) throw Object.assign(new Error('forbidden'), { statusCode: 403 }) }

      const res = await call()

      expect(res.status).toBe(200)
      expect(svc.upserts.filter(([table]) => table === 'job_heartbeat')).toHaveLength(1)
      expect(messages()).toContain('Some push sends were rejected with 401/403: VAPID configuration failure')
      expect(svc.deletes).toEqual([])
    })

    test('a pass with nobody to notify is not a failure', async () => {
      withTargets([])

      const res = await call()

      expect(res.status).toBe(200)
      expect(svc.upserts).toHaveLength(1)
    })
  })

  /** FRESCO-1393: who got the push is the first condition of the Monday email, and only this pass knows it. */
  describe('records who got the push', () => {
    const pushRows = (): unknown[] => svc.upserts.filter(([table]) => table === 'notice_deliveries').map(([, rows]) => rows)

    test('one row per person with a notification delivered, for the week the reminder is about', async () => {
      setSystemTime(new Date('2026-11-08T18:00:00Z')) // Sunday of 2026-W45: the reminder is about 2026-W46
      withTargets([row(1), { ...row(2), user_id: 'user_1' }, row(3)])
      sendImpl = async (endpoint) => { if (endpoint.endsWith('/3')) throw Object.assign(new Error('gone'), { statusCode: 410 }) }

      expect((await call()).status).toBe(200)

      expect(pushRows()).toEqual([[{ user_id: 'user_1', notice: 'weekly_plan', channel: 'push', semana_iso: '2026-W46' }]])
      // ON CONFLICT DO NOTHING: an upsert that updates would need the UPDATE grant service_role does not have.
      expect(svc.upsertOptions.filter(([table]) => table === 'notice_deliveries').map(([, options]) => options))
        .toEqual([{ onConflict: 'user_id,notice,channel,semana_iso', ignoreDuplicates: true }])
    })

    test('one row that fails (an account deleted during the loop) costs only that row', async () => {
      const errorLines: string[] = []
      const realConsoleError = console.error
      console.error = (line: unknown) => { errorLines.push(String(line)) }
      try {
        svc = fakeEdgeClient({
          rpc: { get_push_subscriptions_without_current_plan: { data: [row(1), row(2), row(3)] } },
          upsertError: {
            notice_deliveries: (rows: Array<{ user_id: string }>) =>
              rows.some(r => r.user_id === 'user_2') ? { message: 'violates foreign key constraint' } : null,
          },
        })

        expect((await call()).status).toBe(200)

        expect(pushRows().slice(1)).toEqual([
          [expect.objectContaining({ user_id: 'user_1' })],
          [expect.objectContaining({ user_id: 'user_2' })],
          [expect.objectContaining({ user_id: 'user_3' })],
        ])
        expect(errorLines.join('\n')).toContain('"users":1')
      }
      finally {
        console.error = realConsoleError
      }
    })

    test('a pass with nothing delivered records nobody', async () => {
      withTargets([row(1)])
      sendImpl = async () => { throw Object.assign(new Error('gone'), { statusCode: 410 }) }

      await call()

      expect(pushRows()).toEqual([])
    })

    test('a failed write is reported and the pass still counts', async () => {
      const errorLines: string[] = []
      const realConsoleError = console.error
      console.error = (line: unknown) => { errorLines.push(String(line)) }
      try {
        svc = fakeEdgeClient({
          rpc: { get_push_subscriptions_without_current_plan: { data: [row(1)] } },
          upsertError: { notice_deliveries: { message: 'insert denied' } },
        })

        const res = await call()

        expect(res.status).toBe(200)
        expect(svc.upserts.filter(([table]) => table === 'job_heartbeat')).toHaveLength(1)
        expect(errorLines.join('\n')).toContain('Could not record who got the push')
      }
      finally {
        console.error = realConsoleError
      }
    })
  })

  describe('failure paths', () => {
    test('500 and nothing is sent when a VAPID secret is missing', async () => {
      const saved = process.env.VAPID_PRIVATE_KEY
      delete process.env.VAPID_PRIVATE_KEY
      try {
        withTargets([row(1)])
        expect((await call()).status).toBe(500)
        expect(sends).toEqual([])
      }
      finally {
        process.env.VAPID_PRIVATE_KEY = saved
      }
    })

    test('500 when the recipients query fails, and nothing is sent', async () => {
      svc = fakeEdgeClient({ rpc: { get_push_subscriptions_without_current_plan: { error: { message: 'rpc down' } } } })
      expect((await call()).status).toBe(500)
      expect(sends).toEqual([])
    })

    test('a sent notification still counts when bumping last_used_at fails', async () => {
      svc = fakeEdgeClient({
        rpc: { get_push_subscriptions_without_current_plan: { data: [row(1)] } },
        updateError: { push_subscriptions: { message: 'db down' } },
      })
      const res = await call()
      expect(res.status).toBe(200)
      expect(await res.json()).toMatchObject({ notifications_sent: 1 })
    })

    test('a dead subscription whose delete fails is not counted as removed', async () => {
      svc = fakeEdgeClient({
        rpc: { get_push_subscriptions_without_current_plan: { data: [row(1)] } },
        deleteError: { push_subscriptions: { message: 'db down' } },
      })
      sendImpl = async () => { throw Object.assign(new Error('gone'), { statusCode: 404 }) }
      const res = await call()
      expect(res.status).toBe(200)
      expect(await res.json()).toMatchObject({ notifications_sent: 0, stale_subscriptions_removed: 0 })
    })
  })
})
