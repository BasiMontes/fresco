/** FRESCO-1449: the browser side of the voice shortcut token (`/api/profile/voice-token`). */

const FAILED = 'No se pudo completar la acción. Inténtalo de nuevo.';

export interface VoiceAccessStatus {
  active: boolean
  expiresAt: string | null
  lastUsedAt: string | null
}

export type VoiceAccessResult<T> = { ok: true, value: T } | { ok: false, error: string };

async function errorOf(response: Response): Promise<string> {
  const body = await response.json().catch(() => null) as { error?: unknown } | null;
  return typeof body?.error === 'string' ? body.error : FAILED;
}

/** Whether the signed-in person has a live token, and when it ends. Never the token itself. */
export async function getVoiceAccessStatus(): Promise<VoiceAccessResult<VoiceAccessStatus>> {
  try {
    const response = await fetch('/api/profile/voice-token');
    if (!response.ok) {
      return { ok: false, error: await errorOf(response) };
    }
    const body = await response.json() as Partial<VoiceAccessStatus>;
    return { ok: true, value: { active: body.active === true, expiresAt: body.expiresAt ?? null, lastUsedAt: body.lastUsedAt ?? null } };
  }
  catch {
    return { ok: false, error: FAILED };
  }
}

/** Makes a token (replacing the old one). The token is in this answer and nowhere else: the caller shows it once. */
export async function createVoiceAccess(): Promise<VoiceAccessResult<{ token: string, expiresAt: string }>> {
  try {
    const response = await fetch('/api/profile/voice-token', { method: 'POST' });
    if (!response.ok) {
      return { ok: false, error: await errorOf(response) };
    }
    const body = await response.json() as { token?: unknown, expiresAt?: unknown };
    if (typeof body.token !== 'string' || typeof body.expiresAt !== 'string') {
      return { ok: false, error: FAILED };
    }
    return { ok: true, value: { token: body.token, expiresAt: body.expiresAt } };
  }
  catch {
    return { ok: false, error: FAILED };
  }
}

export async function revokeVoiceAccess(): Promise<VoiceAccessResult<null>> {
  try {
    const response = await fetch('/api/profile/voice-token', { method: 'DELETE' });
    return response.ok ? { ok: true, value: null } : { ok: false, error: await errorOf(response) };
  }
  catch {
    return { ok: false, error: FAILED };
  }
}
