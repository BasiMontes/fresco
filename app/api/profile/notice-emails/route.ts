import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { setNoticeEmails } from '@/lib/legal/notice-emails';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';

/**
 * PUT /api/profile/notice-emails (FRESCO-1392) — switches the caller's notice emails on or off.
 * Body: `{ enabled: boolean }`. Answers `{ enabled }`, the state the database recorded.
 *
 * The user id comes from the verified session and the text version from `NOTICE_EMAILS_TEXT_VERSION`,
 * never from the body. The write is `set_notice_emails` with the service role, because no client role
 * may write the consent registry (ADR-0040, FRESCO-1007). A guest has no email address, so it is refused.
 */
export async function PUT(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'No hay una sesión autenticada.' }, { status: 401 });
  }
  if (user.is_anonymous) {
    return NextResponse.json({ error: 'Crea una cuenta para recibir avisos por correo.' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  }
  catch {
    return NextResponse.json({ error: 'El cuerpo de la petición no es JSON válido.' }, { status: 400 });
  }

  const { enabled } = (typeof body === 'object' && body !== null ? body : {}) as { enabled?: unknown };
  if (typeof enabled !== 'boolean') {
    return NextResponse.json({ error: 'Indica si quieres recibir avisos por correo.' }, { status: 400 });
  }

  const { data, error } = await setNoticeEmails(createServiceClient(), { userId: user.id, enabled });
  if (error) {
    // P0001 is one of the two caps on switching on; its hint says which (migration 20261206140000).
    if (error.code === 'P0001' && error.hint === 'notice_emails_lifetime_limit') {
      return NextResponse.json({ error: 'Has cambiado esta opción demasiadas veces y ya no se puede volver a activar.' }, { status: 403 });
    }
    if (error.code === 'P0001') {
      return NextResponse.json({ error: 'Has cambiado esta opción muchas veces hoy. Inténtalo mañana.' }, { status: 429 });
    }
    console.error('[/api/profile/notice-emails] failed to record the choice', error);
    return NextResponse.json({ error: 'No se pudo guardar tu elección. Inténtalo de nuevo.' }, { status: 500 });
  }
  if (typeof data !== 'boolean') {
    console.error('[/api/profile/notice-emails] set_notice_emails returned no state', data);
    return NextResponse.json({ error: 'No se pudo guardar tu elección. Inténtalo de nuevo.' }, { status: 500 });
  }

  return NextResponse.json({ enabled: data });
}
