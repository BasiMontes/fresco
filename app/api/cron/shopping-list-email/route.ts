import type { FailureContext } from '@/lib/email/notice-email-pass';
import * as Sentry from '@sentry/nextjs';
import { NextResponse } from 'next/server';
import { timingSafeEqual } from '@/lib/auth/timing-safe-equal';
import { isGmailSmtpConfigured, sendViaGmailSmtp } from '@/lib/email/gmail-smtp';
import { sendShoppingReminderEmails } from '@/lib/email/shopping-reminder-email';
import { recordJobHeartbeat, SHOPPING_LIST_EMAIL_JOB } from '@/lib/jobs/heartbeat';
import { resolveAppUrl } from '@/lib/stripe';
import { createServiceClient } from '@/lib/supabase/service';

/**
 * GET /api/cron/shopping-list-email — FRESCO-1397, the "Hacer la compra" notice email (`sendShoppingReminderEmails` does the
 * pass). Edge Functions cannot speak SMTP, which is why the sender is a Vercel route and not one more
 * function. Called only by `pg_cron` + `pg_net` with `Authorization: Bearer <CRON_SECRET>`, like
 * `stripe-reconcile`.
 */

export const dynamic = 'force-dynamic';

export const maxDuration = 60;

const SENTRY_TAGS = { cron_job: SHOPPING_LIST_EMAIL_JOB };

/** No new send starts after this (of the 60 s): the heartbeat and the response need the rest. */
const SEND_BUDGET_MS = 45_000;

/** Console line plus a Sentry event: a stopped or degraded pass must not be visible only in the logs. */
function reportFailure(message: string, { error, ...details }: FailureContext): void {
  console.error(`[/api/cron/shopping-list-email] ${message}`, error);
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

  // Every environment shares one database: a Preview run would email real people with links to a Preview
  // site and use up their week. Only production sends.
  if (process.env.VERCEL_ENV !== 'production') {
    return NextResponse.json({ error: 'Este envío solo sale desde producción.' }, { status: 403 });
  }

  if (!isGmailSmtpConfigured()) {
    reportFailure('GMAIL_SMTP_APP_PASSWORD is not set: the shopping-list email cannot be sent', { error: new Error('GMAIL_SMTP_APP_PASSWORD is not set') });
    return NextResponse.json({ error: 'Job no configurado.' }, { status: 500 });
  }

  const supabase = createServiceClient();
  const pass = await sendShoppingReminderEmails({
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
  const summary = { recipients: pass.recipients, sent, capped, refused, uncertain, failed, skipped: pass.skipped, failures: pass.failures, stopped_because: pass.stoppedBecause };

  // FRESCO-1183's honest heartbeat: a pass that stopped on a failure every send would hit, or in which nothing
  // went out and something failed, did not work. One aggregated event, never one per person.
  if (pass.stoppedBecause !== null || (sent === 0 && refused + uncertain + failed > 0)) {
    reportFailure(`The shopping-list email pass failed: ${pass.stoppedBecause ?? 'every attempt failed'}`, { error: new Error('shopping-list-email: pass failed'), ...summary });
    return NextResponse.json({ error: 'El envío del aviso de la compra falló.', ...summary }, { status: 500 });
  }
  if (refused + uncertain + failed > 0) {
    Sentry.captureMessage('Some shopping-list emails failed', { level: 'error', tags: SENTRY_TAGS, extra: summary });
  }
  if (pass.skipped > 0) {
    Sentry.captureMessage('shopping-list-email ran out of its time budget', { level: 'warning', tags: SENTRY_TAGS, extra: summary });
  }

  try {
    await recordJobHeartbeat(supabase, SHOPPING_LIST_EMAIL_JOB);
  }
  catch (error) {
    reportFailure('Could not write the heartbeat of the shopping-list email', { error });
  }

  return NextResponse.json(summary);
}
