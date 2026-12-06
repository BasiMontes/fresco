import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { isUnsubscribeToken, unsubscribeNoticeEmails } from '@/lib/legal/notice-emails';
import { withinIpLimit } from '@/lib/legal/waitlist';
import { createServiceClient } from '@/lib/supabase/service';

/** The token is a random uuid, so guessing is hopeless; the limit only stops the endpoint being hammered. */
const ATTEMPTS_PER_IP_PER_HOUR = 30;

/**
 * POST /api/notice-emails/unsubscribe (FRESCO-1392) — the "Darme de baja" button of `/baja-avisos`, the
 * page the link in every notice email opens. Body: `{ token: string }`. No session needed: the token is
 * the capability. It is a POST behind a button, not a GET link, so a mail scanner that opens every link
 * in a message cannot unsubscribe anyone by itself (same reasoning as the waitlist, FRESCO-1008).
 *
 * A malformed token is answered with a 400 before anything else and never reaches the database; every
 * well-formed one counts against the per-address limit, and one that matches no account is a 404.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  }
  catch {
    return NextResponse.json({ error: 'El cuerpo de la petición no es JSON válido.' }, { status: 400 });
  }

  const { token } = (typeof body === 'object' && body !== null ? body : {}) as { token?: unknown };
  if (!isUnsubscribeToken(token)) {
    return NextResponse.json({ error: 'Enlace no válido.' }, { status: 400 });
  }

  const service = createServiceClient();

  const limit = await withinIpLimit(service, { headers: request.headers, endpoint: 'notice-emails-unsubscribe', limit: ATTEMPTS_PER_IP_PER_HOUR });
  if (limit.error) {
    console.error('[/api/notice-emails/unsubscribe] rate limit check failed', limit.error);
    return NextResponse.json({ error: 'No se pudo completar la baja. Inténtalo de nuevo.' }, { status: 500 });
  }
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Demasiados intentos. Inténtalo de nuevo más tarde.' }, { status: 429 });
  }

  const result = await unsubscribeNoticeEmails(service, token);
  if (result.error) {
    console.error('[/api/notice-emails/unsubscribe] database error', result.error);
    return NextResponse.json({ error: 'No se pudo completar la baja. Inténtalo de nuevo.' }, { status: 500 });
  }
  if (!result.found) {
    return NextResponse.json({ error: 'Enlace no válido.' }, { status: 404 });
  }

  return NextResponse.json({ unsubscribed: true });
}
