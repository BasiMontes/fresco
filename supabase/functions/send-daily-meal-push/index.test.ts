import { afterEach, beforeEach, describe, expect, mock, setSystemTime, test } from 'bun:test'
import { captureDenoServe, edgeRequest, type EdgeHandler, fakeEdgeClient, type FakeEdgeClient, getEdgeHandler } from '@/tests/mocks/edge-function'

/**
 * FRESCO-1210 — the daily meal push sender. Pins: only the cron may call it, the day it asks about is the
 * calendar day in Spain, the text names the dishes, every send expires in hours under its own topic and tag,
 * endpoints off the push-service allowlist are never fetched, a dead endpoint is deleted, a failing send never
 * aborts the rest, who got today's push is recorded, and a finished pass writes its heartbeat.
 */

interface SendCall { endpoint: string, options: unknown, payload: string }

let svc: FakeEdgeClient
let sends: SendCall[] = []
let sendImpl: (endpoint: string) => Promise<void> = async () => {}

captureDenoServe()
void mock.module('../_shared/service-role-client.ts', () => ({ createServiceRoleClient: () => svc.client }))
void mock.module('../_shared/posthog.ts', () => ({ captureServerEvent: async () => {} }))
void mock.module('web-push', () => ({
  default: {
    setVapidDetails: () => {},
    sendNotification: async (subscription: { endpoint: string }, payload: string, options: unknown) => {
      sends.push({ endpoint: subscription.endpoint, options, payload })
      await sendImpl(subscription.endpoint)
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

function row(i: number, platos = ['Tostadas', 'Lentejas'], endpoint = `${GOOD}${i}`) {
  return { subscription_id: `sub_${i}`, user_id: `user_${i}`, endpoint, p256dh: 'k', auth: 'a', platos }
}

function call() {
  return handler(edgeRequest(undefined, { headers: { apikey: 'service-key' }, auth: null }))
}

function withTargets(rows: ReturnType<typeof row>[]) {
  svc = fakeEdgeClient({ rpc: { get_daily_meal_push_targets: { data: rows } } })
}

beforeEach(() => {
  sends = []
  sendImpl = async () => {}
  svc = fakeEdgeClient()
  setSystemTime(new Date('2026-12-22T07:00:00Z'))
})

afterEach(() => {
  setSystemTime()
})

describe('send-daily-meal-push/index.ts', () => {
  test('401 when the caller is not the service-role cron, and nothing is sent or recorded', async () => {
    const res = await handler(edgeRequest(undefined, { headers: { apikey: 'wrong' }, auth: null }))

    expect(res.status).toBe(401)
    expect(sends).toEqual([])
    expect(svc.upserts).toEqual([])
  })

  test('asks the database about the calendar day in Spain: ISO week, weekday and date', async () => {
    withTargets([])

    await call()

    expect(svc.rpcCalls).toEqual([
      ['get_daily_meal_push_targets', { p_semana_iso: '2026-W52', p_dia: 'martes', p_fecha: '2026-12-22' }],
    ])
  })

  test('the notification names the dishes and lands on /menu under its own tag', async () => {
    withTargets([row(1, ['Tostadas con tomate', 'Lentejas', 'Tortilla'])])

    await call()

    expect(sends).toHaveLength(1)
    expect(JSON.parse(sends[0].payload)).toEqual({
      title: 'Tu menú de hoy',
      body: 'Hoy: Tostadas con tomate, Lentejas y Tortilla',
      url: '/menu',
      tag: 'daily-meal',
    })
  })

  test('every send expires in hours, has a request timeout and carries the daily topic', async () => {
    withTargets([row(1), row(2)])

    await call()

    expect(sends).toHaveLength(2)
    for (const send of sends) {
      expect(send.options).toMatchObject({ TTL: 4 * 60 * 60, topic: 'daily-meal' })
      expect((send.options as { timeout: number }).timeout).toBeGreaterThan(0)
    }
  })

  test('a person with no dishes to name gets nothing', async () => {
    withTargets([row(1, []), row(2)])

    const res = await call()

    expect(sends.map(s => s.endpoint)).toEqual([`${GOOD}2`])
    expect(await res.json()).toMatchObject({ users_targeted: 1, notifications_sent: 1 })
  })

  test('never fetches an endpoint outside the push-service allowlist', async () => {
    withTargets([row(1), row(2, ['A'], 'https://attacker.tld/x'), row(3, ['A'], 'http://169.254.169.254/latest/meta-data/')])

    const res = await call()

    expect(res.status).toBe(200)
    expect(sends.map(s => s.endpoint)).toEqual([`${GOOD}1`])
  })

  test('what the run delivered is recorded for the day, so a re-run can skip it', async () => {
    withTargets([row(1), { ...row(1), subscription_id: 'sub_1b', endpoint: `${GOOD}1b` }, row(2)])

    await call()

    expect(svc.upserts.find(([table]) => table === 'daily_push_deliveries')?.[1] as unknown).toEqual([
      { user_id: 'user_1', dia: '2026-12-22' },
      { user_id: 'user_2', dia: '2026-12-22' },
    ])
  })

  test('a failing send does not abort the rest, and only who got it is recorded', async () => {
    sendImpl = async (endpoint) => {
      if (endpoint === `${GOOD}1`) throw Object.assign(new Error('boom'), { statusCode: 503 })
    }
    withTargets([row(1), row(2), row(3)])

    const res = await call()

    expect(res.status).toBe(200)
    expect(sends).toHaveLength(3)
    expect(await res.json()).toMatchObject({ notifications_sent: 2 })
    expect(svc.upserts.find(([table]) => table === 'daily_push_deliveries')?.[1] as unknown).toEqual([
      { user_id: 'user_2', dia: '2026-12-22' },
      { user_id: 'user_3', dia: '2026-12-22' },
    ])
  })

  test('a dead endpoint (410) is deleted in the same run and counted', async () => {
    sendImpl = async () => {
      throw Object.assign(new Error('gone'), { statusCode: 410 })
    }
    withTargets([row(1)])

    const res = await call()

    expect(res.status).toBe(200)
    expect(svc.deletes.map(([table]) => table)).toContain('push_subscriptions')
    expect(await res.json()).toMatchObject({ stale_subscriptions_removed: 1, notifications_sent: 0 })
  })

  test('when every send fails for a reason that is not a dead endpoint the run answers 500 and writes no heartbeat', async () => {
    sendImpl = async () => {
      throw Object.assign(new Error('forbidden'), { statusCode: 403 })
    }
    withTargets([row(1), row(2)])

    const res = await call()

    expect(res.status).toBe(500)
    expect(svc.upserts.find(([table]) => table === 'job_heartbeat')).toBeUndefined()
  })

  test('a finished pass records its heartbeat, also on a day with no targets', async () => {
    withTargets([])

    expect((await call()).status).toBe(200)

    expect(svc.upserts).toHaveLength(1)
    expect(svc.upserts[0]?.[0]).toBe('job_heartbeat')
    expect(svc.upserts[0]?.[1]).toMatchObject({ job: 'send-daily-meal-push' })
  })
})
