import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';

/**
 * FRESCO-917 — whether the user has recorded the `health_data` consent
 * (GDPR art. 9, ADR-0040), under their own RLS. The database refuses to store
 * allergies or diet without it (`require_health_data_consent`), so `/profile`
 * needs to know whether to ask. Any version counts: the current text version
 * lives in code, not in the database (ADR-0040).
 *
 * Public read — fails fast (throws) on a query error; the caller picks the
 * fallback.
 */
export async function getHasHealthDataConsent(
  supabase: SupabaseClient<Database>,
  userId: string | undefined,
): Promise<boolean> {
  if (!userId) {
    return false;
  }

  const { data, error } = await supabase
    .from('user_consents')
    .select('id')
    .eq('user_id', userId)
    .eq('kind', 'health_data')
    .limit(1);

  if (error) {
    throw new Error(`No se pudo leer el consentimiento de datos de salud: ${error.message}`);
  }

  return (data?.length ?? 0) > 0;
}

/**
 * FRESCO-1392 — whether the user has notice emails switched on, under their own RLS. The consent
 * registry is append-only: each change is a `notice_emails` (on) or `notice_emails_withdrawn` (off)
 * row, so the state is the kind of the latest one, and no row means off.
 *
 * Public read — fails fast (throws) on a query error; the caller picks the fallback.
 */
export async function getNoticeEmailsEnabled(
  supabase: SupabaseClient<Database>,
  userId: string | undefined,
): Promise<boolean> {
  if (!userId) {
    return false;
  }

  const { data, error } = await supabase
    .from('user_consents')
    .select('kind')
    .eq('user_id', userId)
    .in('kind', ['notice_emails', 'notice_emails_withdrawn'])
    .order('accepted_at', { ascending: false })
    .limit(1);

  if (error) {
    throw new Error(`No se pudo leer si tienes activados los avisos por correo: ${error.message}`);
  }

  return data?.[0]?.kind === 'notice_emails';
}
