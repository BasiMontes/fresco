import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';

/**
 * FRESCO-1392 — consent for notice emails (the emails of FRESCO-1389).
 *
 * Every switch on or off is a row in the consent registry (`user_consents`, ADR-0040), written by the
 * database function `set_notice_emails` with the service role. The version is this constant, never
 * caller input: change the text the person accepts and this version changes with it.
 */
export const NOTICE_EMAILS_TEXT_VERSION = 'avisos-correo-2026-12-06';

/** The text shown next to the profile switch: what the person accepts when they switch it on. */
export const NOTICE_EMAILS_TEXT = 'Te escribimos como mucho una vez a la semana cuando haya algo pendiente en Fresco. Cada correo trae un enlace para darte de baja.';

/**
 * What `/baja-avisos` says for a link that is malformed or matches no account. It lives here, not in the
 * client component, because the server page renders it too: a server component that imports a value from
 * a `'use client'` module gets a client reference, not the string.
 */
export const NOTICE_EMAILS_INVALID_LINK = 'Este enlace no es válido. Puedes desactivar los avisos desde tu perfil.';

/** The unsubscribe token is the uuid the database generated for the account (`notice_email_tokens`). */
const TOKEN_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function isUnsubscribeToken(value: unknown): value is string {
  return typeof value === 'string' && TOKEN_PATTERN.test(value);
}

/**
 * Switches notice emails on or off for `userId`, who must come from a verified session. Takes a
 * SERVICE-ROLE client: no client role may write the registry. The database adds a row only when the
 * state changes and returns the new state.
 */
export async function setNoticeEmails(service: SupabaseClient<Database>, { userId, enabled }: { userId: string, enabled: boolean }) {
  return service.rpc('set_notice_emails', { p_user_id: userId, p_enabled: enabled, p_version: NOTICE_EMAILS_TEXT_VERSION });
}

/**
 * Switches notice emails off for the account that owns `token`, without a session: the token is the
 * capability of the unsubscribe link. `found` is false when the token matches no account.
 */
export async function unsubscribeNoticeEmails(service: SupabaseClient<Database>, token: string) {
  const { data, error } = await service.rpc('unsubscribe_notice_emails', { p_token: token, p_version: NOTICE_EMAILS_TEXT_VERSION });
  return { found: data === true, error };
}
