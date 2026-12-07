import type { FailureContext } from '@/lib/email/monday-plan-email';
import * as Sentry from '@sentry/nextjs';
import { NextResponse } from 'next/server';
import { timingSafeEqual } from '@/lib/auth/timing-safe-equal';
import { isGmailSmtpConfigured, sendViaGmailSmtp } from '@/lib/email/gmail-smtp';
import { sendMondayPlanEmails } from '@/lib/email/monday-plan-email';
import { MONDAY_PLAN_EMAIL_JOB, recordJobHeartbeat } from '@/lib/jobs/heartbeat';
import { resolveAppUrl } from '@/lib/stripe';
import { createServiceClient } from '@/lib/supabase/service';

/**
 * GET /api/cron/monday-plan-email — FRESCO-1393, the Monday notice email (`sendMondayPlanEmails` does the
 * pass). Edge Functions cannot speak SMTP, which is why the sender is a Vercel route and not one more
 * function. Called only by `pg_cron` + `pg_net` with `Authorization: Bearer <CRON_SECRET>`, like
 * `stripe-reconcile`.
 */

export const dynamic = 'force-dynamic';

export const maxDuration = 60;

const SENTRY_TAGS = { cron_job: MONDAY_PLAN_EMAIL_JOB };

/** No new send starts after this (of the 60 s): the heartbeat and the response need the rest. */
const SEND_BUDGET_MS = 45_000;

/** Console line plus a Sentry event: a stopped or degraded pass must not be visible only in the logs. */
function reportFailure(message: string, { error, ...details }: FailureContext): void {
  console.error(`[/api/cron/monday-plan-email] ${message}`, error);
  Sentry.captureException(error instanceof Error ? error : new Error(message), { tags: SENTRY_TAGS, extra: { message, ...details } });
}

export async function GET(request: Request): Promise<NextResponse> {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    reportFailure('CRON_SECRET is not configured for this environment', { error: new Error('CRON_SECRET is not configured') });
    return NextResponse.json({ error: 'Job no configurado.' }, { status: 500 });
  }

  // Constant-time, so the response time never says how much of a guess was right.
  if (!timingSafeEqual(request.headers.get('authorization') ?? '', `Bearer ${cronSecret}`)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  if (!isGmailSmtpConfigured()) {
    reportFailure('GMAIL_SMTP_APP_PASSWORD is not set: the Monday email cannot be sent', { error: new Error('GMAIL_SMTP_APP_PASSWORD is not set') });
    return NextResponse.json({ error: 'Job no configurado.' }, { status: 500 });
  }

  const supabase = createServiceClient();
  const pass = await sendMondayPlanEmails({
    supabase,
    send: sendViaGmailSmtp,
    appUrl: resolveAppUrl(),
    deadline: Date.now() + SEND_BUDGET_MS,
    report: reportFailure,
  });
  if (!pass) {
    return NextResponse.json({ error: 'Error consultando los destinatarios.' }, { status: 500 });
  }

  const { sent, capped, refused, uncertain, failed } = pass.counts;
  const summary = { recipients: pass.recipients, sent, capped, refused, uncertain, failed, skipped_for_time: pass.skippedForTime };
  if (pass.skippedForTime > 0) {
    Sentry.captureMessage('monday-plan-email ran out of its time budget', { level: 'warning', tags: SENTRY_TAGS, extra: summary });
  }

  // FRESCO-1183's honest heartbeat: a pass in which nothing went out and something failed did not work.
  if (sent === 0 && refused + uncertain + failed > 0) {
    reportFailure('No Monday email went out and every attempt failed', { error: new Error('monday-plan-email: every send failed'), ...summary });
    return NextResponse.json({ error: 'Ningún correo salió.', ...summary }, { status: 500 });
  }

  try {
    await recordJobHeartbeat(supabase, MONDAY_PLAN_EMAIL_JOB);
  }
  catch (error) {
    reportFailure('Could not write the heartbeat of the Monday email', { error });
  }

  return NextResponse.json(summary);
}
