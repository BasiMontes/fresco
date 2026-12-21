import { NextResponse } from 'next/server';
import { withinIpLimit } from '@/lib/legal/waitlist';
import { createServiceClient } from '@/lib/supabase/service';
import { getTodayDishes } from '@/lib/voice/today-dishes';
import { buildTodayText } from '@/lib/voice/today-text';
import { bearerToken, hashVoiceToken } from '@/lib/voice/token';
import { findVoiceTokenOwner } from '@/lib/voice/token-store';

/** Requests a token may make in an hour, and requests one address may make before its token is even looked up. */
const TOKEN_LIMIT_PER_HOUR = 30;
// Generous on purpose: Apple's Private Relay and mobile carriers put many people behind one address.
const IP_LIMIT_PER_HOUR = 600;

// A token answers the person's own plan, so nothing here may be cached or shared between callers.
const NO_STORE = { 'Cache-Control': 'no-store' };

function unauthorized() {
  // One answer for every failure of the token (missing, malformed, unknown, expired, revoked): it says nothing.
  return NextResponse.json({ error: 'No autorizado.' }, { status: 401, headers: NO_STORE });
}

/**
 * GET /api/today (FRESCO-1449) — the dishes of today for the voice shortcut (Apple Shortcuts, Siri).
 * `Authorization: Bearer <token>`, where the token is the one the person made in their profile. Answers
 * `{ texto }`, a sentence meant to be spoken. It never answers anything else about the person: the text is
 * built from dish names only (`buildTodayText`).
 *
 * Order matters: the shape of the token is checked first (no database call for garbage), then a per-address
 * limit, then the token is looked up, and only a live token spends its own hourly budget.
 */
export async function GET(request: Request) {
  const token = bearerToken(request.headers);
  if (!token) {
    return unauthorized();
  }

  const client = createServiceClient();

  try {
    const ip = await withinIpLimit(client, { headers: request.headers, endpoint: 'voice-today-ip', limit: IP_LIMIT_PER_HOUR });
    if (ip.error) {
      throw ip.error;
    }
    if (!ip.allowed) {
      return NextResponse.json({ error: 'Demasiadas peticiones.' }, { status: 429, headers: NO_STORE });
    }

    const tokenHash = hashVoiceToken(token);
    const userId = await findVoiceTokenOwner(client, { tokenHash });
    if (!userId) {
      return unauthorized();
    }

    const { data: allowed, error: limitError } = await client.rpc('check_ip_rate_limit', {
      p_key_hash: hashVoiceToken(`voice-today:${tokenHash}`),
      p_endpoint: 'voice-today',
      p_limit: TOKEN_LIMIT_PER_HOUR,
    });
    if (limitError) {
      throw limitError;
    }
    if (allowed !== true) {
      return NextResponse.json({ error: 'Demasiadas peticiones.' }, { status: 429, headers: NO_STORE });
    }

    return NextResponse.json({ texto: buildTodayText(await getTodayDishes(client, { userId })) }, { headers: NO_STORE });
  }
  catch (error) {
    console.error('[/api/today] failed', error);
    return NextResponse.json({ error: 'No se pudo consultar el menú de hoy.' }, { status: 500, headers: NO_STORE });
  }
}
