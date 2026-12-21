// FRESCO-1210: the daily web-push that names today's dishes. A sibling of `send-weekly-reengagement-push`
// (FRESCO-241) and built the same way: triggered only by pg_cron -> pg_net with the service-role key, VAPID
// secrets from the Edge Function environment, one `web-push` send per subscription, a dead endpoint (404/410)
// deleted in the same run, and one bad send never aborting the rest.
//
// Who gets it (owner decisions, 2026-12-21): only people who switched the daily push on in their profile
// (`user_profiles.aviso_diario_push`, off by default), on any plan, with the dish names in the text. A day
// without dishes sends nothing. All of that lives in `get_daily_meal_push_targets`; this function names the
// day, builds the text and sends.

import webpush from 'web-push'
import { HttpError, jsonResponse, toErrorResponse } from '../_shared/http.ts'
import { requireServiceRoleCaller } from '../_shared/auth.ts'
import { createServiceRoleClient } from '../_shared/service-role-client.ts'
import { recordJobHeartbeat } from '../_shared/job-heartbeat.ts'
import { logger } from '../_shared/logger.ts'
import { reportJobFailure } from '../_shared/job-failure.ts'
import { isAllowedPushEndpoint } from '../_shared/push-endpoint.ts'
import { captureServerEvent } from '../_shared/posthog.ts'
import { buildDailyBody, DAILY_PUSH_TITLE, getMadridDay } from './daily.ts'
import type { DailyPushTargetRow, SendDailyMealPushResponse } from './types.ts'

const FN_NAME = 'send-daily-meal-push'

const PUSH_URL = '/menu'
// A morning "today you eat..." is worth nothing by evening: the push service drops it after 4 hours. The topic
// makes a pending one replace itself instead of queueing (32 URL-safe characters at most), and `public/sw.js`
// shows it under the same tag.
const PUSH_TTL_SECONDS = 4 * 60 * 60
const PUSH_TOPIC = 'daily-meal'

// Same bounds as the weekly sender (FRESCO-779): a hard timeout per send, bounded parallel batches, and no new
// batch once the time budget is spent. Whoever is skipped misses today's push, which is the same trade as a
// missed cron: yesterday's dishes are no use tomorrow.
const SEND_TIMEOUT_MS = 10_000
const SEND_CONCURRENCY = 10
const BATCH_BUDGET_MS = 110_000

Deno.serve(async (req: Request) => {
  try {
    // 1. Caller identity: this function sends real notifications and must only be triggerable by the cron job.
    requireServiceRoleCaller(req)

    // 2. VAPID setup from the Edge Function secrets (ADR-0012). Missing secrets fail loudly, never an unsigned push.
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')
    const vapidSubject = Deno.env.get('VAPID_SUBJECT')
    if (!vapidPublicKey || !vapidPrivateKey || !vapidSubject) {
      throw new HttpError(
        'Faltan las secrets VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT',
        500
      )
    }
    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey)

    // 3. Who to push today. The day is the calendar day in Spain, never the server's.
    const today = getMadridDay()
    const serviceClient = createServiceRoleClient()
    // FRESCO-375: untyped Deno client, so the row shape is asserted at the boundary.
    const { data: targetsData, error: queryError } = await serviceClient.rpc(
      'get_daily_meal_push_targets',
      { p_semana_iso: today.semanaIso, p_dia: today.dia, p_fecha: today.fecha },
    )
    if (queryError) {
      logger.error('Failed to query the daily meal push targets', { fn: FN_NAME, error: queryError.message })
      throw new HttpError('Error consultando las suscripciones a notificar', 500)
    }

    const rows = (targetsData ?? []) as DailyPushTargetRow[]

    // FRESCO-779 defence in depth: never fetch an endpoint off the push-service allowlist.
    const allowed = rows.filter(row => isAllowedPushEndpoint(row.endpoint))
    if (allowed.length < rows.length) {
      logger.warn('Skipped push_subscriptions rows with a non-push-service endpoint', {
        fn: FN_NAME,
        skipped: rows.length - allowed.length,
        subscriptionIds: rows.filter(row => !isAllowedPushEndpoint(row.endpoint)).map(row => row.subscription_id),
      })
    }
    // A day without dishes sends nothing (`buildDailyBody` answers null); the RPC already leaves such people out.
    const targets = allowed
      .map(row => ({ row, body: buildDailyBody(row.platos ?? []) }))
      .filter((target): target is { row: DailyPushTargetRow, body: string } => target.body !== null)
    const usersTargeted = new Set(targets.map(target => target.row.user_id)).size

    // 4. Send. One bad subscription never aborts the rest of the batch.
    let notificationsSent = 0
    let staleSubscriptionsRemoved = 0
    // Sends that failed for a reason other than a dead endpoint, by HTTP status (FRESCO-1183): a pass in which
    // nothing went out and something failed is not a healthy pass.
    let failedSends = 0
    const failuresByStatus: Record<string, number> = {}
    const deliveredUsers = new Set<string>()

    const deliver = async ({ row, body }: { row: DailyPushTargetRow, body: string }): Promise<void> => {
      try {
        await webpush.sendNotification(
          { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
          JSON.stringify({ title: DAILY_PUSH_TITLE, body, url: PUSH_URL, tag: PUSH_TOPIC }),
          { timeout: SEND_TIMEOUT_MS, TTL: PUSH_TTL_SECONDS, topic: PUSH_TOPIC }
        )
        notificationsSent++
        deliveredUsers.add(row.user_id)

        // Fire-and-forget; `'push_sent'` is a literal because this runtime cannot reach the Next.js module tree
        // (keep it in step with `POSTHOG_EVENTS.PUSH_SENT`). `kind` tells the two senders apart.
        await captureServerEvent({
          supabase: serviceClient,
          distinctId: row.user_id,
          event: 'push_sent',
          properties: { kind: 'daily_meal', fecha: today.fecha },
        })

        const { error: touchError } = await serviceClient
          .from('push_subscriptions')
          .update({ last_used_at: new Date().toISOString() })
          .eq('id', row.subscription_id)
        if (touchError) {
          logger.warn('Failed to bump last_used_at after a successful send', {
            fn: FN_NAME,
            subscriptionId: row.subscription_id,
            error: touchError.message,
          })
        }
      }
      catch (err) {
        const statusCode = err && typeof err === 'object' && 'statusCode' in err
          ? (err as { statusCode?: number }).statusCode
          : undefined

        if (statusCode === 404 || statusCode === 410) {
          // Stale or expired endpoint: delete it now instead of retrying a dead one every morning.
          const { error: deleteError } = await serviceClient
            .from('push_subscriptions')
            .delete()
            .eq('id', row.subscription_id)
          if (deleteError) {
            logger.error('Failed to delete a stale push_subscriptions row', {
              fn: FN_NAME,
              subscriptionId: row.subscription_id,
              error: deleteError.message,
            })
          }
          else {
            staleSubscriptionsRemoved++
          }
        }
        else {
          // Transient push-service failure (5xx, timeout, ...): not evidence the subscription is dead.
          failedSends++
          const statusKey = String(statusCode ?? 'none')
          failuresByStatus[statusKey] = (failuresByStatus[statusKey] ?? 0) + 1
          logger.error('Push send failed for one subscription', {
            fn: FN_NAME,
            subscriptionId: row.subscription_id,
            statusCode,
            error: err instanceof Error ? err.message : String(err),
          })
        }
      }
    }

    const startedAt = Date.now()
    for (let i = 0; i < targets.length; i += SEND_CONCURRENCY) {
      if (Date.now() - startedAt > BATCH_BUDGET_MS) {
        logger.warn('Push batch time budget spent, remaining subscriptions skipped until tomorrow', {
          fn: FN_NAME,
          skipped: targets.length - i,
        })
        break
      }
      // `deliver` catches its own errors, so `Promise.all` never rejects.
      await Promise.all(targets.slice(i, i + SEND_CONCURRENCY).map(deliver))
    }

    // 5. Record who got today's push, so a second firing of the cron or a hand re-run sends nothing twice.
    // ON CONFLICT DO NOTHING, so service_role needs no UPDATE. A failed write is reported and the pass goes on:
    // the push went out, and the worst case is one repeated push on a re-run. Accepted: the rows are written
    // after the loop, so a run killed mid-loop (the batch budget stops it well before the wall-clock limit)
    // records nothing and a hand re-run would push again to those already reached. The cron fires once a day,
    // so only a hand re-run after a crash can repeat it.
    if (deliveredUsers.size > 0) {
      const deliveries = [...deliveredUsers].map(userId => ({ user_id: userId, dia: today.fecha }))
      const record = (batch: typeof deliveries) => serviceClient
        .from('daily_push_deliveries')
        .upsert(batch, { onConflict: 'user_id,dia', ignoreDuplicates: true })
      const { error: deliveriesError } = await record(deliveries)
      if (deliveriesError) {
        // One bad row fails the whole INSERT (an account deleted during the loop breaks its foreign key),
        // so retry one by one and lose only the rows that really fail.
        let notRecorded = 0
        for (const delivery of deliveries) {
          const { error: rowError } = await record([delivery])
          if (rowError) notRecorded++
        }
        if (notRecorded > 0) {
          await reportJobFailure(FN_NAME, 'Could not record who got the daily push: a re-run would repeat it', {
            users: notRecorded,
            error: deliveriesError.message,
          })
        }
      }
    }

    // A 401/403 from the push service means the VAPID keys do not match the subscriptions' (FRESCO-1183): a
    // configuration failure that repeats every day, not a dead endpoint, so the subscription stays.
    if (failedSends > 0) {
      const misconfigured = (failuresByStatus['401'] ?? 0) + (failuresByStatus['403'] ?? 0) > 0
      const details = { sent: notificationsSent, failed: failedSends, staleRemoved: staleSubscriptionsRemoved, byStatus: failuresByStatus }
      if (notificationsSent === 0) {
        // Nothing went out: no heartbeat (the monitor must not say ok) and a 500 that reaches Sentry.
        throw new HttpError(
          `Todos los envíos push fallaron${misconfigured ? ' (401/403: las claves VAPID no coinciden, fallo de configuración)' : ''}: ${JSON.stringify(details)}`,
          500
        )
      }
      await reportJobFailure(FN_NAME, misconfigured ? 'Some push sends were rejected with 401/403: VAPID configuration failure' : 'Some push sends failed', details)
    }

    const response: SendDailyMealPushResponse = {
      fecha: today.fecha,
      users_targeted: usersTargeted,
      notifications_sent: notificationsSent,
      stale_subscriptions_removed: staleSubscriptionsRemoved,
    }
    // A pass that reached the end counts, even with zero targets that day.
    await recordJobHeartbeat(serviceClient, FN_NAME, FN_NAME)

    return jsonResponse(response, { req })
  }
  catch (err) {
    return toErrorResponse(err, { req, fnName: FN_NAME })
  }
})
