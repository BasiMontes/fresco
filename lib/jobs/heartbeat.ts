import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';

type Client = SupabaseClient<Database>;

/** The Stripe reconciliation cron (ADR-0015): `app/api/cron/stripe-reconcile/route.ts`. */
export const STRIPE_RECONCILE_JOB = 'stripe-reconcile';
/** FRESCO-1393: the Monday notice email: `app/api/cron/monday-plan-email/route.ts`. */
export const MONDAY_PLAN_EMAIL_JOB = 'monday-plan-email';
/** FRESCO-1394: the "days without visiting" notice email: `app/api/cron/inactive-user-email/route.ts`. */
export const INACTIVE_USER_EMAIL_JOB = 'inactive-user-email';
/** FRESCO-1397: the "Hacer la compra" notice email: `app/api/cron/shopping-list-email/route.ts`. */
export const SHOPPING_LIST_EMAIL_JOB = 'shopping-list-email';
/** FRESCO-1210: the daily push that names today's dishes: Edge Function `send-daily-meal-push`. */
const DAILY_MEAL_PUSH_JOB = 'send-daily-meal-push';

/**
 * FRESCO-915 (definitive audit C-11): a job writes its own heartbeat once a whole pass has
 * completed, because `cron.job_run_details` says `succeeded` even when the route answered 401
 * or 500 (`net.http_get` only enqueues). Table access lives here (ADR-0041); the table is closed
 * to client roles, so this takes the service-role client. Throws on a write error; the caller
 * decides whether that may fail the run (it should not).
 */
export async function recordJobHeartbeat(client: Client, job: string): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await client
    .from('job_heartbeat')
    .upsert({ job, last_success_at: now, updated_at: now }, { onConflict: 'job' });

  if (error) {
    throw error;
  }
}

/**
 * How old a daily heartbeat may be before the job counts as stopped. A healthy daily job is at
 * most about 24 h old; the extra hour absorbs a late enqueue. With the monitor probing hourly, a
 * stopped job raises an alert within roughly 26 h of its last success.
 */
export const STALE_AFTER_HOURS = 25;

/** A weekly job (the Sunday push, the Monday email) is at most 168 h old when healthy, plus the same hour of slack. */
const WEEKLY_STALE_AFTER_HOURS = 169;

/**
 * The jobs the health monitor watches, each with how old its heartbeat may get. Add a job here when
 * it starts writing a heartbeat (FRESCO-1017: the other pg_cron jobs). The writers are the cron
 * route (`recordJobHeartbeat` below), the Edge Functions (`_shared/job-heartbeat.ts`) and the SQL
 * of the two jobs that run inside the database (migration `cron_job_heartbeats`).
 */
export const JOB_STALE_AFTER_HOURS: Readonly<Record<string, number>> = {
  [STRIPE_RECONCILE_JOB]: STALE_AFTER_HOURS,
  'cleanup-abandoned-guest-users': STALE_AFTER_HOURS,
  'purge-waitlist-signups': STALE_AFTER_HOURS,
  'retry-posthog-erasures': STALE_AFTER_HOURS,
  'send-weekly-reengagement-push': WEEKLY_STALE_AFTER_HOURS,
  [DAILY_MEAL_PUSH_JOB]: STALE_AFTER_HOURS,
  [MONDAY_PLAN_EMAIL_JOB]: WEEKLY_STALE_AFTER_HOURS,
  [INACTIVE_USER_EMAIL_JOB]: STALE_AFTER_HOURS,
  [SHOPPING_LIST_EMAIL_JOB]: STALE_AFTER_HOURS,
};

export const MONITORED_JOBS: readonly string[] = Object.keys(JOB_STALE_AFTER_HOURS);

/**
 * FRESCO-1057: when each job's heartbeat writer went live, the moment from which a missing heartbeat
 * means "never worked" and not "has not run yet". Without it a job whose cron call is rejected (a
 * stale Vault key answers 401) stays `pending` for ever and the monitor never fires. Each date is the
 * migration that added the writer: `job_heartbeat` for the Stripe route, `cron_job_heartbeats` for
 * the other four. Add the date of its writer when adding a job to `JOB_STALE_AFTER_HOURS`.
 *
 * The Monday email is the exception: its date is 168 h before its first scheduled run (Monday
 * 2026-12-14 18:00 UTC), so it turns stale one hour after that run if the run did not work, and not
 * before it. If the route reaches production after that Monday, move this date to the Monday before.
 *
 * The inactive-user email (FRESCO-1394) is daily, so its date is 24 h before its first run that production
 * can serve (2026-12-14 19:00 UTC, the evening of the day the first Monday email goes out): it turns stale at
 * 20:00 that day if the run did not work. The schedule is applied to the shared database when the PR merges to
 * staging, usually before the route reaches production, and those runs answer 404 until then. If the promotion
 * lands after 2026-12-14, move this date to the day before the first run production will serve.
 *
 * The shopping-list email (FRESCO-1397) is daily as well, an hour after the inactive-user one: 24 h before its first
 * run production can serve (2026-12-14 20:00 UTC), so it turns stale at 21:00 that day if the run did not work.
 * Same deploy-order caveat and same remedy as the inactive-user email.
 */
export const JOB_MONITORED_SINCE: Readonly<Record<string, string>> = {
  [STRIPE_RECONCILE_JOB]: '2026-10-13T15:00:00Z',
  'cleanup-abandoned-guest-users': '2026-10-20T10:00:00Z',
  'purge-waitlist-signups': '2026-10-20T10:00:00Z',
  'retry-posthog-erasures': '2026-10-20T10:00:00Z',
  'send-weekly-reengagement-push': '2026-10-20T10:00:00Z',
  // FRESCO-1210: the first run production serves is 2026-12-22 07:00 UTC (the function deploys on the staging push, the
  // schedule when the migration is applied). Dated at that run, the job turns stale 25 h later, so a deploy that lands
  // a few hours after the first cron firing does not raise a false alert.
  [DAILY_MEAL_PUSH_JOB]: '2026-12-22T07:00:00Z',
  [MONDAY_PLAN_EMAIL_JOB]: '2026-12-07T18:00:00Z',
  [INACTIVE_USER_EMAIL_JOB]: '2026-12-13T19:00:00Z',
  [SHOPPING_LIST_EMAIL_JOB]: '2026-12-13T20:00:00Z',
};

/**
 * `pending`: the job has never reported and its first window since `monitoredSince` has not closed
 * yet (the table is new, or the job has not run since this was deployed). It is not an alert, or the
 * monitor would fire before the first scheduled run. Past that window with no heartbeat at all it is
 * `stale`: the job has had its chance and never completed a pass.
 */
export type JobStatus = 'ok' | 'stale' | 'pending';

const hoursBetween = (from: number, to: number) => (to - from) / 3_600_000;

export function jobStatus({ lastSuccessAt, monitoredSince, now = new Date(), staleAfterHours = STALE_AFTER_HOURS }: { lastSuccessAt: string | null, monitoredSince?: string, now?: Date, staleAfterHours?: number }): JobStatus {
  if (lastSuccessAt === null) {
    const unmonitoredFor = monitoredSince === undefined ? 0 : hoursBetween(Date.parse(monitoredSince), now.getTime());
    return unmonitoredFor > staleAfterHours ? 'stale' : 'pending';
  }
  return hoursBetween(Date.parse(lastSuccessAt), now.getTime()) > staleAfterHours ? 'stale' : 'ok';
}

/**
 * The status of every monitored job, for the public `/api/health/jobs`. Only statuses leave this
 * function: no timestamps or ages, because a public endpoint should say "ok or not", not explain
 * what is broken. Throws on a read error; the route then answers 503 (the monitor cannot verify).
 */
export async function readJobStatuses(client: Client, now: Date = new Date()): Promise<Record<string, JobStatus>> {
  const { data, error } = await client
    .from('job_heartbeat')
    .select('job, last_success_at')
    .in('job', [...MONITORED_JOBS]);

  if (error) {
    throw error;
  }

  const lastByJob = new Map((data ?? []).map(row => [row.job, row.last_success_at]));
  return Object.fromEntries(MONITORED_JOBS.map(job => [job, jobStatus({ lastSuccessAt: lastByJob.get(job) ?? null, monitoredSince: JOB_MONITORED_SINCE[job], now, staleAfterHours: JOB_STALE_AFTER_HOURS[job] })]));
}
