// FRESCO-241 PR3: weekly web-push re-engagement send. Closes out the loop
// PR1 (push_subscriptions table) and PR2 (client subscribe/unsubscribe +
// service worker) built.
//
// Triggered exclusively by pg_cron -> pg_net (ADR-0011, see the
// `schedule_weekly_push_reminders` migration) — never by a browser, so
// there is no CORS surface and no per-user JWT to verify. Authorization
// instead proves the caller IS that cron job specifically: see
// `requireServiceRoleCaller` in `_shared/auth.ts`.
//
// Sends one Web Push notification per subscription (ADR-0012: `web-push`
// npm package via Deno's `npm:` specifier — VAPID JWT signing + `aes128gcm`
// payload encryption) to every `push_subscriptions` row belonging to a user
// with no `meal_plans` row for the NEXT ISO week (AC2/AC4, TECHDEBT-
// FRESCO-241; FRESCO-1180 moved it from the current week, which ends hours after the Sunday send). AC5: a 404/410 from the push service means the endpoint is
// dead — deleted in this same run. Any other failure (5xx, timeout, ...) is
// logged and skipped — not evidence the subscription itself is bad, and one
// bad send must never abort the rest of the batch.

import webpush from 'web-push'
import { HttpError, jsonResponse, toErrorResponse } from '../_shared/http.ts'
import { requireServiceRoleCaller } from '../_shared/auth.ts'
import { createServiceRoleClient } from '../_shared/service-role-client.ts'
import { recordJobHeartbeat } from '../_shared/job-heartbeat.ts'
import { logger } from '../_shared/logger.ts'
import { reportJobFailure } from '../_shared/job-failure.ts'
import { isAllowedPushEndpoint } from '../_shared/push-endpoint.ts'
import { captureServerEvent } from '../_shared/posthog.ts'
import { getNextIsoWeek } from './iso-week.ts'
import type { PushSubscriptionRow, SendWeeklyPushRemindersResponse } from './types.ts'

const FN_NAME = 'send-weekly-reengagement-push'

// Copy per the ticket's own framing ("te avisamos si se te pasó planificar
// el domingo") — matches `public/sw.js`'s payload contract
// (`{ title, body, url }`) exactly; `url` lands on `/menu`, the same
// default `sw.js` itself falls back to for a malformed/empty push.
// FRESCO-372 (A4-H15): body was rioplatense ("armaste" + the vos imperative
// "hacelo") — rewritten to español de España, matching the title's own
// "planificaste".
// FRESCO-1180: the cron runs on Sunday evening, when the current week is about to end, so the
// reminder is about the NEXT week ("próxima semana"), the one the push banner promises
// (`components/menu/push-prompt-banner.tsx`, which also names this cron's day: FRESCO-1386).
const RE_ENGAGEMENT_TITLE = '¿Ya has planificado la próxima semana?'
const RE_ENGAGEMENT_BODY = 'Todavía no has planificado tu menú de la semana que viene — hazlo en un par de minutos.'
const RE_ENGAGEMENT_URL = '/menu'

// FRESCO-779 (audit-6 A6-S2): the sender used to POST to every stored endpoint
// one at a time with no timeout, so a single slow or hostile server stalled the
// whole weekly batch. Each send now has a hard timeout, runs in a bounded
// parallel batch, and the loop stops starting new batches once its time budget
// is spent (Edge Functions have a wall-clock limit; whatever is skipped goes
// out with next week's run, which is the same trade as a missed cron).
const SEND_TIMEOUT_MS = 10_000
// FRESCO-1387: `web-push` defaults to a 4-week TTL, so a phone that spent weeks offline got every reminder it
// missed at once, maybe on a weekday. A reminder about "next week" is worth nothing a few hours after Sunday
// evening: the push service drops it after this long. The fixed topic makes it replace a pending one of the
// same topic instead of queueing behind it (a topic is 32 URL-safe base64 characters at most).
const PUSH_TTL_SECONDS = 6 * 60 * 60
const PUSH_TOPIC = 'weekly-plan'
const SEND_CONCURRENCY = 10
const BATCH_BUDGET_MS = 110_000

Deno.serve(async (req: Request) => {
  try {
    // 1. Caller identity — this function sends real notifications to real
    // users and must never be triggerable by anyone but the pg_cron job.
    requireServiceRoleCaller(req)

    // 2. VAPID setup from Edge Function secrets (ADR-0012) — never the
    // general `.env`, which isn't available inside this runtime. Missing
    // secrets fail loudly here rather than sending unsigned/broken pushes.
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

    // 3. Business query (AC2/AC4): every push_subscriptions row for a user
    // with no meal_plans row for the NEXT ISO week (FRESCO-1180: the Sunday
    // send fires hours before the current week ends, so the reminder is
    // about the week that is about to start). Cross-user by
    // design — lives in a service_role-only RPC
    // (get_push_subscriptions_without_current_plan), same least-privilege
    // pattern as reassign_guest_data (ADR-0004): EXECUTE revoked from
    // every ordinary role, granted only to service_role.
    const semanaIso = getNextIsoWeek()
    const serviceClient = createServiceRoleClient()
    // FRESCO-375: untyped Deno client — assert the row shape at the boundary.
    const { data: subscriptionsData, error: queryError } = await serviceClient.rpc(
      'get_push_subscriptions_without_current_plan',
      { p_semana_iso: semanaIso },
    )

    if (queryError) {
      logger.error('Failed to query push_subscriptions without a next-week plan', {
        fn: FN_NAME,
        error: queryError.message,
      })
      throw new HttpError('Error consultando las suscripciones a notificar', 500)
    }

    const rows = (subscriptionsData ?? []) as PushSubscriptionRow[]

    // FRESCO-779 defence in depth: the database CHECK is the door, but a row
    // that predates it or was written by something other than a client must not
    // turn this function into a request forger. Skip anything off the allowlist.
    const targets = rows.filter(sub => isAllowedPushEndpoint(sub.endpoint))
    if (targets.length < rows.length) {
      logger.warn('Skipped push_subscriptions rows with a non-push-service endpoint', {
        fn: FN_NAME,
        skipped: rows.length - targets.length,
        subscriptionIds: rows.filter(sub => !isAllowedPushEndpoint(sub.endpoint)).map(sub => sub.id),
      })
    }
    const usersTargeted = new Set(targets.map(sub => sub.user_id)).size

    // FRESCO-1387: a second firing of the cron, or a hand re-run, must not send the same week's reminder twice.
    // `notice_deliveries` already holds one row per person and week for a delivered push (FRESCO-1393), so
    // whoever has it is skipped. Fails open: if the read fails, send anyway (a double reminder is better than
    // none). The row is written after the loop, so two runs overlapping in time still both send; this guards
    // a run that starts after the first one finished. A person with two devices where one failed is also
    // skipped on the re-run, because the row is per person.
    const { data: alreadyNotifiedData, error: alreadyNotifiedError } = await serviceClient
      .from('notice_deliveries')
      .select('user_id')
      .eq('notice', 'weekly_plan')
      .eq('channel', 'push')
      .eq('semana_iso', semanaIso)
    if (alreadyNotifiedError) {
      logger.warn('Could not read who already got this week\'s push, sending to everyone targeted', {
        fn: FN_NAME,
        semanaIso,
        error: alreadyNotifiedError.message,
      })
    }
    const alreadyNotified = new Set(((alreadyNotifiedData ?? []) as Array<{ user_id: string }>).map(row => row.user_id))
    const pending = targets.filter(sub => !alreadyNotified.has(sub.user_id))
    if (pending.length < targets.length) {
      logger.info('Skipped subscriptions of people who already got this week\'s push', {
        fn: FN_NAME,
        semanaIso,
        skipped: targets.length - pending.length,
      })
    }

    // 4. Send. One bad subscription must never abort the rest of the batch —
    // each send is independently caught (idempotency: FRESCO-1387 skips
    // whoever `notice_deliveries` already lists for this week, see above).
    let notificationsSent = 0
    let staleSubscriptionsRemoved = 0
    // FRESCO-1183: sends that failed for a reason other than a dead endpoint (404/410), by HTTP status.
    // A pass in which nothing was sent and something failed is not a healthy pass.
    let failedSends = 0
    const failuresByStatus: Record<string, number> = {}
    // FRESCO-1393: the people with at least one notification delivered, recorded after the loop.
    const deliveredUsers = new Set<string>()

    const deliver = async (sub: PushSubscriptionRow): Promise<void> => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title: RE_ENGAGEMENT_TITLE, body: RE_ENGAGEMENT_BODY, url: RE_ENGAGEMENT_URL }),
          { timeout: SEND_TIMEOUT_MS, TTL: PUSH_TTL_SECONDS, topic: PUSH_TOPIC }
        )
        notificationsSent++
        deliveredUsers.add(sub.user_id)

        // FRESCO-372 (A4-H15): fire-and-forget, never blocks/fails the send
        // loop (captureServerEvent silent-fails on its own — see
        // _shared/posthog.ts). `'push_sent'` is a literal, not an import from
        // `lib/posthog/event-names.ts` — this Deno runtime can't reach the
        // Next.js app's module tree. Keep it in sync with
        // `POSTHOG_EVENTS.PUSH_SENT` by hand.
        await captureServerEvent({
          supabase: serviceClient,
          distinctId: sub.user_id,
          event: 'push_sent',
          properties: { semana_iso: semanaIso },
        })

        const { error: touchError } = await serviceClient
          .from('push_subscriptions')
          .update({ last_used_at: new Date().toISOString() })
          .eq('id', sub.id)
        if (touchError) {
          logger.warn('Failed to bump last_used_at after a successful send', {
            fn: FN_NAME,
            subscriptionId: sub.id,
            error: touchError.message,
          })
        }
      }
      catch (err) {
        const statusCode = err && typeof err === 'object' && 'statusCode' in err
          ? (err as { statusCode?: number }).statusCode
          : undefined

        if (statusCode === 404 || statusCode === 410) {
          // AC5: stale/expired endpoint — delete now, in this same run,
          // rather than retrying against a dead endpoint indefinitely.
          const { error: deleteError } = await serviceClient
            .from('push_subscriptions')
            .delete()
            .eq('id', sub.id)
          if (deleteError) {
            logger.error('Failed to delete a stale push_subscriptions row', {
              fn: FN_NAME,
              subscriptionId: sub.id,
              error: deleteError.message,
            })
          }
          else {
            staleSubscriptionsRemoved++
          }
        }
        else {
          // Transient push-service failure (5xx, network timeout, ...) —
          // not evidence the subscription itself is dead, so it stays.
          failedSends++
          const statusKey = String(statusCode ?? 'none')
          failuresByStatus[statusKey] = (failuresByStatus[statusKey] ?? 0) + 1
          logger.error('Push send failed for one subscription', {
            fn: FN_NAME,
            subscriptionId: sub.id,
            statusCode,
            error: err instanceof Error ? err.message : String(err),
          })
        }
      }
    }

    const startedAt = Date.now()
    for (let i = 0; i < pending.length; i += SEND_CONCURRENCY) {
      if (Date.now() - startedAt > BATCH_BUDGET_MS) {
        logger.warn('Push batch time budget spent, remaining subscriptions skipped until next run', {
          fn: FN_NAME,
          skipped: pending.length - i,
        })
        break
      }
      // `deliver` catches its own errors, so `Promise.all` never rejects.
      await Promise.all(pending.slice(i, i + SEND_CONCURRENCY).map(deliver))
    }

    // FRESCO-1393: "got the Sunday push" is the first condition of the Monday email, and nothing else
    // records it. One row per person and week; a repeated run adds nothing (ON CONFLICT DO NOTHING, so
    // service_role needs no UPDATE). A failed write is reported and the pass goes on: the push went out.
    if (deliveredUsers.size > 0) {
      const rows = [...deliveredUsers].map(userId => ({ user_id: userId, notice: 'weekly_plan', channel: 'push', semana_iso: semanaIso }))
      const recordPush = (batch: typeof rows) => serviceClient
        .from('notice_deliveries')
        .upsert(batch, { onConflict: 'user_id,notice,channel,semana_iso', ignoreDuplicates: true })
      const { error: deliveriesError } = await recordPush(rows)
      if (deliveriesError) {
        // One bad row fails the whole INSERT (an account deleted during the loop breaks its foreign key),
        // so retry one by one and lose only the rows that really fail.
        let notRecorded = 0
        for (const row of rows) {
          const { error: rowError } = await recordPush([row])
          if (rowError) notRecorded++
        }
        if (notRecorded > 0) {
          await reportJobFailure(FN_NAME, 'Could not record who got the push: the Monday email misses them this week', {
            users: notRecorded,
            error: deliveriesError.message,
          })
        }
      }
    }

    // FRESCO-1183: a 401/403 from the push service means the VAPID keys do not match the ones the
    // subscriptions were made with (or are wrong): a configuration failure that repeats every week,
    // not a dead endpoint, so the subscription stays and the failure is reported.
    if (failedSends > 0) {
      const misconfigured = (failuresByStatus['401'] ?? 0) + (failuresByStatus['403'] ?? 0) > 0
      const details = { sent: notificationsSent, failed: failedSends, staleRemoved: staleSubscriptionsRemoved, byStatus: failuresByStatus }
      if (notificationsSent === 0) {
        // Nothing went out: no heartbeat (the monitor must not say ok) and a 500, which `toErrorResponse` reports to Sentry.
        throw new HttpError(
          `Todos los envíos push fallaron${misconfigured ? ' (401/403: las claves VAPID no coinciden, fallo de configuración)' : ''}: ${JSON.stringify(details)}`,
          500
        )
      }
      await reportJobFailure(FN_NAME, misconfigured ? 'Some push sends were rejected with 401/403: VAPID configuration failure' : 'Some push sends failed', details)
    }

    const response: SendWeeklyPushRemindersResponse = {
      semana_iso: semanaIso,
      users_targeted: usersTargeted,
      notifications_sent: notificationsSent,
      stale_subscriptions_removed: staleSubscriptionsRemoved,
    }
    // FRESCO-1017: a pass that reached the end counts, even with zero targets that week.
    await recordJobHeartbeat(serviceClient, FN_NAME, FN_NAME)

    return jsonResponse(response, { req })
  }
  catch (err) {
    return toErrorResponse(err, { req, fnName: FN_NAME })
  }
})
