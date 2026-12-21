import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { INACTIVE_USER_EMAIL_JOB, JOB_MONITORED_SINCE, JOB_STALE_AFTER_HOURS, jobStatus, MONDAY_PLAN_EMAIL_JOB, MONITORED_JOBS, readJobStatuses, recordJobHeartbeat, SHOPPING_LIST_EMAIL_JOB, STALE_AFTER_HOURS, STRIPE_RECONCILE_JOB } from '@/lib/jobs/heartbeat';
import { fakeSupabase } from '@/tests/mocks/supabase-query-builder';

/** FRESCO-915 — a job writes its own heartbeat; the table is closed to clients, so it takes the service-role client. */

type Client = Parameters<typeof recordJobHeartbeat>[0];

describe('recordJobHeartbeat', () => {
  test('upserts one row per job, keyed by job, stamped with now', async () => {
    const db = fakeSupabase();
    const before = Date.now();

    await recordJobHeartbeat(db.client as unknown as Client, STRIPE_RECONCILE_JOB);

    expect(db.upserts).toHaveLength(1);
    expect(db.upserts[0]?.table).toBe('job_heartbeat');
    expect(db.upserts[0]?.options).toEqual({ onConflict: 'job' });
    const payload = db.upserts[0].payload as { job: string, last_success_at: string, updated_at: string };
    expect(payload.job).toBe('stripe-reconcile');
    expect(Date.parse(payload.last_success_at)).toBeGreaterThanOrEqual(before);
    expect(payload.updated_at).toBe(payload.last_success_at);
  });

  test('throws on a write error so the caller can report it', async () => {
    const db = fakeSupabase({ job_heartbeat: { upsertError: new Error('write denied') } });

    await expect(recordJobHeartbeat(db.client as unknown as Client, STRIPE_RECONCILE_JOB)).rejects.toThrow('write denied');
  });
});

const NOW = new Date('2026-10-13T12:00:00Z');
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000).toISOString();
const allJobs = (status: string) => Object.fromEntries(MONITORED_JOBS.map(job => [job, status]));

describe('jobStatus', () => {
  test('a job that has never reported is pending, not an alert', () => {
    expect(jobStatus({ lastSuccessAt: null, now: NOW })).toBe('pending');
  });

  test('a heartbeat from a normal daily cycle is ok', () => {
    expect(jobStatus({ lastSuccessAt: hoursAgo(24), now: NOW })).toBe('ok');
  });

  test('the limit itself is still ok; one minute past it is stale', () => {
    expect(jobStatus({ lastSuccessAt: hoursAgo(STALE_AFTER_HOURS), now: NOW })).toBe('ok');
    expect(jobStatus({ lastSuccessAt: hoursAgo(STALE_AFTER_HOURS + 1 / 60), now: NOW })).toBe('stale');
  });

  test('a job that stopped days ago is stale', () => {
    expect(jobStatus({ lastSuccessAt: hoursAgo(72), now: NOW })).toBe('stale');
  });

  test('the limit leaves room for one daily run plus a late enqueue, and no more', () => {
    expect(STALE_AFTER_HOURS).toBeGreaterThan(24);
    expect(STALE_AFTER_HOURS).toBeLessThanOrEqual(26);
  });
});

describe('a job that never reported (FRESCO-1057)', () => {
  const since = hoursAgo(10);

  test('is pending while its first window has not closed', () => {
    expect(jobStatus({ lastSuccessAt: null, monitoredSince: since, now: NOW })).toBe('pending');
    expect(jobStatus({ lastSuccessAt: null, monitoredSince: hoursAgo(STALE_AFTER_HOURS), now: NOW })).toBe('pending');
  });

  test('is stale once its window has passed with no heartbeat at all', () => {
    expect(jobStatus({ lastSuccessAt: null, monitoredSince: hoursAgo(STALE_AFTER_HOURS + 1 / 60), now: NOW })).toBe('stale');
  });

  test('uses the job\'s own window, so a weekly job is still pending after 5 days', () => {
    const weekly = JOB_STALE_AFTER_HOURS['send-weekly-reengagement-push'];

    expect(jobStatus({ lastSuccessAt: null, monitoredSince: hoursAgo(120), now: NOW, staleAfterHours: weekly })).toBe('pending');
    expect(jobStatus({ lastSuccessAt: null, monitoredSince: hoursAgo(weekly + 1), now: NOW, staleAfterHours: weekly })).toBe('stale');
  });

  test('a heartbeat wins over the monitoring date', () => {
    expect(jobStatus({ lastSuccessAt: hoursAgo(1), monitoredSince: hoursAgo(1000), now: NOW })).toBe('ok');
  });

  test('every monitored job names the date its writer went live', () => {
    expect(Object.keys(JOB_MONITORED_SINCE).sort()).toEqual([...MONITORED_JOBS].sort());
    for (const date of Object.values(JOB_MONITORED_SINCE)) {
      expect(Number.isNaN(Date.parse(date))).toBe(false);
    }
  });

  test('readJobStatuses reports stale for jobs with no row once their window has passed', async () => {
    const db = fakeSupabase({ job_heartbeat: { rows: [{ job: STRIPE_RECONCILE_JOB, last_success_at: hoursAgo(3) }] } });
    const later = new Date(Date.parse(JOB_MONITORED_SINCE['retry-posthog-erasures']) + (STALE_AFTER_HOURS + 1) * 3_600_000);

    const statuses = await readJobStatuses(db.client as unknown as Client, later);

    expect(statuses['retry-posthog-erasures']).toBe('stale');
    expect(statuses['send-weekly-reengagement-push']).toBe('pending');
  });
});

describe('per-job staleness windows (FRESCO-1017)', () => {
  test('a weekly job is ok 5 days after its run, where a daily job would be stale', () => {
    const lastSuccessAt = hoursAgo(120);

    expect(jobStatus({ lastSuccessAt, now: NOW })).toBe('stale');
    expect(jobStatus({ lastSuccessAt, now: NOW, staleAfterHours: JOB_STALE_AFTER_HOURS['send-weekly-reengagement-push'] })).toBe('ok');
  });

  test('the weekly window covers a full week plus slack and stops before two', () => {
    const weekly = JOB_STALE_AFTER_HOURS['send-weekly-reengagement-push'];

    expect(weekly).toBeGreaterThan(168);
    expect(weekly).toBeLessThan(2 * 168);
  });

  test('readJobStatuses applies each job\'s own window', async () => {
    const db = fakeSupabase({ job_heartbeat: { rows: MONITORED_JOBS.map(job => ({ job, last_success_at: hoursAgo(120) })) } });

    const statuses = await readJobStatuses(db.client as unknown as Client, NOW);

    expect(statuses['send-weekly-reengagement-push']).toBe('ok');
    expect(statuses['retry-posthog-erasures']).toBe('stale');
  });
});

describe('every monitored job has a writer (FRESCO-1017)', () => {
  const read = (path: string) => readFileSync(path, 'utf8');
  const migration = read('supabase/migrations/20261020100000_cron_job_heartbeats.sql');

  test.each(['cleanup-abandoned-guest-users', 'purge-waitlist-signups'])('%s writes its heartbeat inside its cron command', (job) => {
    expect(MONITORED_JOBS).toContain(job);
    expect(migration).toContain(`values ('${job}', now(), now())`);
  });

  test.each(['retry-posthog-erasures', 'send-weekly-reengagement-push', 'send-daily-meal-push'])('%s writes its heartbeat from its Edge Function', (job) => {
    expect(MONITORED_JOBS).toContain(job);
    expect(read(`supabase/functions/${job}/index.ts`)).toContain('recordJobHeartbeat(serviceClient, FN_NAME, FN_NAME)');
    expect(read(`supabase/functions/${job}/index.ts`)).toContain(`const FN_NAME = '${job}'`);
  });
});

describe('the Monday email is monitored (FRESCO-1393)', () => {
  const schedule = readFileSync('supabase/migrations/20261207161126_schedule_monday_plan_email.sql', 'utf8');

  test('its route writes the heartbeat and the schedule calls that route', () => {
    expect(MONITORED_JOBS).toContain(MONDAY_PLAN_EMAIL_JOB);
    expect(readFileSync('app/api/cron/monday-plan-email/route.ts', 'utf8')).toContain('recordJobHeartbeat(supabase, MONDAY_PLAN_EMAIL_JOB)');
    expect(schedule).toContain('https://fresco-pro.vercel.app/api/cron/monday-plan-email');
  });

  // cron.schedule never checks its command, so a typo here would only show up as a silent Monday.
  test('the schedule runs on Monday evenings, sends the stripe-reconcile CRON_SECRET, waits for the pass and purges old rows', () => {
    const stripeSchedule = readFileSync('supabase/migrations/20260828174500_schedule_stripe_reconciliation.sql', 'utf8');

    expect(schedule).toContain('\'0,20,40 18 * * 1\'');
    expect(schedule).toContain('where name = \'stripe_reconcile_cron_secret\'');
    expect(stripeSchedule).toContain('where name = \'stripe_reconcile_cron_secret\'');
    expect(schedule).toContain('timeout_milliseconds := 65000');
    expect(schedule).toContain('delete from public.notice_deliveries where sent_at < now() - interval \'49 days\';');
  });

  test('is weekly, and pending until one hour after its first Monday run', () => {
    const since = JOB_MONITORED_SINCE[MONDAY_PLAN_EMAIL_JOB];
    const staleAfterHours = JOB_STALE_AFTER_HOURS[MONDAY_PLAN_EMAIL_JOB];

    expect(staleAfterHours).toBe(JOB_STALE_AFTER_HOURS['send-weekly-reengagement-push']);
    expect(jobStatus({ lastSuccessAt: null, monitoredSince: since, now: new Date('2026-12-14T18:30:00Z'), staleAfterHours })).toBe('pending');
    expect(jobStatus({ lastSuccessAt: null, monitoredSince: since, now: new Date('2026-12-14T19:01:00Z'), staleAfterHours })).toBe('stale');
  });
});

describe('the inactive-user email is monitored (FRESCO-1394)', () => {
  const schedule = readFileSync('supabase/migrations/20261208112808_schedule_inactive_user_email.sql', 'utf8');
  const mondaySchedule = readFileSync('supabase/migrations/20261207161126_schedule_monday_plan_email.sql', 'utf8');

  test('its route writes the heartbeat and the schedule calls that route', () => {
    expect(MONITORED_JOBS).toContain(INACTIVE_USER_EMAIL_JOB);
    expect(readFileSync('app/api/cron/inactive-user-email/route.ts', 'utf8')).toContain('recordJobHeartbeat(supabase, INACTIVE_USER_EMAIL_JOB)');
    expect(schedule).toContain('https://fresco-pro.vercel.app/api/cron/inactive-user-email');
  });

  // cron.schedule never checks its command, so a typo here would only show up as a silent evening.
  test('the schedule runs every evening after the Monday email, sends the shared CRON_SECRET, waits for the pass and purges old rows', () => {
    expect(schedule).toContain('\'0,20,40 19 * * *\'');
    expect(mondaySchedule).toContain('\'0,20,40 18 * * 1\'');
    // The hour is what keeps this job behind the Monday one on a Monday: compare the hour fields, not the strings.
    const hourOf = (sql: string) => Number(/'0,20,40 (\d+) \* \* [^']+'/.exec(sql)?.[1]);
    expect(hourOf(schedule)).toBeGreaterThan(hourOf(mondaySchedule));
    expect(schedule).toContain('where name = \'stripe_reconcile_cron_secret\'');
    expect(schedule).toContain('timeout_milliseconds := 65000');
    expect(schedule).toContain('delete from public.notice_deliveries where sent_at < now() - interval \'49 days\';');
  });

  test('is daily, and pending until one hour after its first evening run', () => {
    const since = JOB_MONITORED_SINCE[INACTIVE_USER_EMAIL_JOB];
    const staleAfterHours = JOB_STALE_AFTER_HOURS[INACTIVE_USER_EMAIL_JOB];

    expect(staleAfterHours).toBe(STALE_AFTER_HOURS);
    expect(jobStatus({ lastSuccessAt: null, monitoredSince: since, now: new Date('2026-12-14T19:30:00Z'), staleAfterHours })).toBe('pending');
    expect(jobStatus({ lastSuccessAt: null, monitoredSince: since, now: new Date('2026-12-14T20:01:00Z'), staleAfterHours })).toBe('stale');
  });
});

describe('the shopping-list email is monitored (FRESCO-1397)', () => {
  const schedule = readFileSync('supabase/migrations/20261208150000_schedule_shopping_list_email.sql', 'utf8');
  const mondaySchedule = readFileSync('supabase/migrations/20261207161126_schedule_monday_plan_email.sql', 'utf8');
  const inactiveSchedule = readFileSync('supabase/migrations/20261208112808_schedule_inactive_user_email.sql', 'utf8');

  test('its route writes the heartbeat and the schedule calls that route', () => {
    expect(MONITORED_JOBS).toContain(SHOPPING_LIST_EMAIL_JOB);
    expect(readFileSync('app/api/cron/shopping-list-email/route.ts', 'utf8')).toContain('recordJobHeartbeat(supabase, SHOPPING_LIST_EMAIL_JOB)');
    expect(schedule).toContain('https://fresco-pro.vercel.app/api/cron/shopping-list-email');
  });

  // cron.schedule never checks its command, so a typo here would only show up as a silent evening.
  test('the schedule runs every evening after the other two notice emails, sends the shared CRON_SECRET, waits for the pass and purges old rows', () => {
    expect(schedule).toContain('\'0,20,40 20 * * *\'');
    // The hour is what keeps this job behind the other two on the days they run: compare the hour fields, not the strings.
    const hourOf = (sql: string) => Number(/'0,20,40 (\d+) \* \* [^']+'/.exec(sql)?.[1]);
    expect(hourOf(schedule)).toBeGreaterThan(hourOf(inactiveSchedule));
    expect(hourOf(schedule)).toBeGreaterThan(hourOf(mondaySchedule));
    expect(schedule).toContain('where name = \'stripe_reconcile_cron_secret\'');
    expect(schedule).toContain('timeout_milliseconds := 65000');
    expect(schedule).toContain('delete from public.notice_deliveries where sent_at < now() - interval \'49 days\';');
  });

  test('is daily, and pending until one hour after its first evening run', () => {
    const since = JOB_MONITORED_SINCE[SHOPPING_LIST_EMAIL_JOB];
    const staleAfterHours = JOB_STALE_AFTER_HOURS[SHOPPING_LIST_EMAIL_JOB];

    expect(staleAfterHours).toBe(STALE_AFTER_HOURS);
    expect(jobStatus({ lastSuccessAt: null, monitoredSince: since, now: new Date('2026-12-14T20:30:00Z'), staleAfterHours })).toBe('pending');
    expect(jobStatus({ lastSuccessAt: null, monitoredSince: since, now: new Date('2026-12-14T21:01:00Z'), staleAfterHours })).toBe('stale');
  });
});

describe('readJobStatuses', () => {
  test('reports a status for every monitored job, ok when it reported recently', async () => {
    const db = fakeSupabase({ job_heartbeat: { rows: [{ job: STRIPE_RECONCILE_JOB, last_success_at: hoursAgo(3) }] } });

    const statuses = await readJobStatuses(db.client as unknown as Client, NOW);

    expect(Object.keys(statuses)).toEqual([...MONITORED_JOBS]);
    expect(statuses[STRIPE_RECONCILE_JOB]).toBe('ok');
  });

  test('a monitored job with no row is pending', async () => {
    const db = fakeSupabase({ job_heartbeat: { rows: [] } });

    expect(await readJobStatuses(db.client as unknown as Client, NOW)).toEqual(allJobs('pending'));
  });

  test('a null result (no rows at all) is pending too', async () => {
    const db = fakeSupabase({ job_heartbeat: { rows: null } });

    expect(await readJobStatuses(db.client as unknown as Client, NOW)).toEqual(allJobs('pending'));
  });

  test('a stale heartbeat is reported as stale', async () => {
    const db = fakeSupabase({ job_heartbeat: { rows: [{ job: STRIPE_RECONCILE_JOB, last_success_at: hoursAgo(48) }] } });

    expect((await readJobStatuses(db.client as unknown as Client, NOW))[STRIPE_RECONCILE_JOB]).toBe('stale');
  });

  test('returns statuses only: no timestamp or age leaves the function', async () => {
    const db = fakeSupabase({ job_heartbeat: { rows: [{ job: STRIPE_RECONCILE_JOB, last_success_at: hoursAgo(3) }] } });

    const serialized = JSON.stringify(await readJobStatuses(db.client as unknown as Client, NOW));

    expect(serialized).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  test('ignores rows of jobs that are not monitored', async () => {
    const db = fakeSupabase({ job_heartbeat: { rows: [{ job: 'someone-elses-job', last_success_at: hoursAgo(1) }] } });

    expect(await readJobStatuses(db.client as unknown as Client, NOW)).toEqual(allJobs('pending'));
  });

  test('throws on a read error so the route can answer 503', async () => {
    const db = fakeSupabase({ job_heartbeat: { rows: null, selectError: new Error('read denied') } });

    await expect(readJobStatuses(db.client as unknown as Client, NOW)).rejects.toThrow('read denied');
  });
});
