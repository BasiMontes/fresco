import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';
import { hashVoiceToken, newVoiceToken, voiceTokenExpiry } from './token';

/**
 * FRESCO-1449: the `voice_access_tokens` table, written and read with the service role only (no client role
 * has a grant on it). A failure throws: the caller decides whether that is a 401 or a 500, and a guessed
 * "valid" would hand today's dishes to the wrong person.
 */

/** Makes a new token for the person, replacing the one they had. Returns the token itself: this is the only time it exists in clear. */
export async function createVoiceToken(client: SupabaseClient<Database>, { userId, now = new Date() }: { userId: string, now?: Date }) {
  const token = newVoiceToken();
  const expiresAt = voiceTokenExpiry(now);
  const { error } = await client
    .from('voice_access_tokens')
    .upsert({
      user_id: userId,
      token_hash: hashVoiceToken(token),
      created_at: now.toISOString(),
      expires_at: expiresAt.toISOString(),
      last_used_at: null,
    }, { onConflict: 'user_id' });

  if (error) {
    throw new Error(`No se pudo crear el acceso de voz: ${error.message}`);
  }

  return { token, expiresAt };
}

/** Deletes the person's token. Nothing about it is kept. Safe to call when there is none. */
export async function revokeVoiceToken(client: SupabaseClient<Database>, userId: string): Promise<void> {
  const { error } = await client.from('voice_access_tokens').delete().eq('user_id', userId);

  if (error) {
    throw new Error(`No se pudo revocar el acceso de voz: ${error.message}`);
  }
}

/**
 * Whose token this is, or `null` when no live token has this hash (unknown, replaced, revoked or expired:
 * the caller cannot tell which, and must not tell the person making the request). A hit stamps `last_used_at`.
 */
export async function findVoiceTokenOwner(client: SupabaseClient<Database>, { tokenHash, now = new Date() }: { tokenHash: string, now?: Date }): Promise<string | null> {
  const { data, error } = await client
    .from('voice_access_tokens')
    .select('user_id')
    .eq('token_hash', tokenHash)
    .gt('expires_at', now.toISOString())
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo comprobar el acceso de voz: ${error.message}`);
  }
  if (!data) {
    return null;
  }

  // Best effort: a failed stamp must not turn a valid request into an error.
  const { error: stampError } = await client
    .from('voice_access_tokens')
    .update({ last_used_at: now.toISOString() })
    .eq('user_id', data.user_id);
  if (stampError) {
    console.error('[voice-token] could not stamp last_used_at', stampError);
  }

  return data.user_id;
}

export interface VoiceTokenStatus {
  expiresAt: string
  lastUsedAt: string | null
}

/** Whether the person has a live token and, if so, when it ends and when it was last used. Never returns the token or its hash. */
export async function getVoiceTokenStatus(client: SupabaseClient<Database>, { userId, now = new Date() }: { userId: string, now?: Date }): Promise<VoiceTokenStatus | null> {
  const { data, error } = await client
    .from('voice_access_tokens')
    .select('expires_at, last_used_at')
    .eq('user_id', userId)
    .gt('expires_at', now.toISOString())
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo leer el acceso de voz: ${error.message}`);
  }

  return data ? { expiresAt: data.expires_at, lastUsedAt: data.last_used_at } : null;
}
