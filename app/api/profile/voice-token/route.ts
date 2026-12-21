import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { withinIpLimit } from '@/lib/legal/waitlist';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { createVoiceToken, getVoiceTokenStatus, revokeVoiceToken } from '@/lib/voice/token-store';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** Makes a token an hour per address at most: a person needs one, or two after losing it. */
const CREATE_LIMIT_PER_HOUR = 10;

async function signedInPerson() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { response: NextResponse.json({ error: 'No hay una sesión autenticada.' }, { status: 401, headers: NO_STORE }) };
  }
  // A guest cannot be recovered or told apart from anyone holding the device, so it gets no standing access.
  if (user.is_anonymous) {
    return { response: NextResponse.json({ error: 'Crea una cuenta para usar el asistente de voz.' }, { status: 403, headers: NO_STORE }) };
  }

  return { user };
}

/**
 * GET /api/profile/voice-token (FRESCO-1449) — whether the caller has a live token: `{ active, expiresAt, lastUsedAt }`.
 * It never answers the token or its hash, which the profile could not show anyway.
 */
export async function GET() {
  const { user, response } = await signedInPerson();
  if (!user) {
    return response;
  }

  try {
    const status = await getVoiceTokenStatus(createServiceClient(), { userId: user.id });
    return NextResponse.json(status ? { active: true, expiresAt: status.expiresAt, lastUsedAt: status.lastUsedAt } : { active: false, expiresAt: null, lastUsedAt: null }, { headers: NO_STORE });
  }
  catch (error) {
    console.error('[/api/profile/voice-token] status failed', error);
    return NextResponse.json({ error: 'No se pudo leer el acceso.' }, { status: 500, headers: NO_STORE });
  }
}

/**
 * POST /api/profile/voice-token (FRESCO-1449) — makes the caller's voice token and answers
 * `{ token, expiresAt }`. The token is in clear in this one answer and nowhere else: only its hash is stored,
 * so the profile can never show it again. A new one replaces the old one.
 *
 * The user id comes from the verified session, never from the body.
 */
export async function POST(request: NextRequest) {
  const { user, response } = await signedInPerson();
  if (!user) {
    return response;
  }

  const client = createServiceClient();

  try {
    const limit = await withinIpLimit(client, { headers: request.headers, endpoint: 'voice-token-create', limit: CREATE_LIMIT_PER_HOUR });
    if (limit.error) {
      throw limit.error;
    }
    if (!limit.allowed) {
      return NextResponse.json({ error: 'Has creado muchos accesos seguidos. Inténtalo más tarde.' }, { status: 429, headers: NO_STORE });
    }

    const { token, expiresAt } = await createVoiceToken(client, { userId: user.id });
    return NextResponse.json({ token, expiresAt: expiresAt.toISOString() }, { headers: NO_STORE });
  }
  catch (error) {
    console.error('[/api/profile/voice-token] create failed', error);
    return NextResponse.json({ error: 'No se pudo crear el acceso. Inténtalo de nuevo.' }, { status: 500, headers: NO_STORE });
  }
}

/** DELETE /api/profile/voice-token — revokes the caller's token. Answers 204 whether there was one or not. */
export async function DELETE() {
  const { user, response } = await signedInPerson();
  if (!user) {
    return response;
  }

  try {
    await revokeVoiceToken(createServiceClient(), user.id);
    return new NextResponse(null, { status: 204, headers: NO_STORE });
  }
  catch (error) {
    console.error('[/api/profile/voice-token] revoke failed', error);
    return NextResponse.json({ error: 'No se pudo revocar el acceso. Inténtalo de nuevo.' }, { status: 500, headers: NO_STORE });
  }
}
