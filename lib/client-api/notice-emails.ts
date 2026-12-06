/** FRESCO-1392: the browser side of the notice email consent. */

const SAVE_FAILED = 'No se pudo guardar tu elección. Inténtalo de nuevo.';

export type SaveNoticeEmailsResult = { ok: true, enabled: boolean } | { ok: false, error: string };

/**
 * `PUT /api/profile/notice-emails`: switches notice emails on or off for the signed-in user. On success
 * it returns the state the database recorded; on failure, the route's own message when it sent one.
 */
export async function saveNoticeEmails(enabled: boolean): Promise<SaveNoticeEmailsResult> {
  try {
    const response = await fetch('/api/profile/notice-emails', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    });
    const body = await response.json().catch(() => null) as { enabled?: unknown, error?: unknown } | null;

    if (response.ok && typeof body?.enabled === 'boolean') {
      return { ok: true, enabled: body.enabled };
    }
    return { ok: false, error: typeof body?.error === 'string' ? body.error : SAVE_FAILED };
  }
  catch {
    return { ok: false, error: SAVE_FAILED };
  }
}

/**
 * `POST /api/notice-emails/unsubscribe`: the "Darme de baja" button of `/baja-avisos`. `invalid` when
 * the token matches no account, `too-many` when the route's per-IP limit answered (a retry right away
 * fails again), `error` for anything else that went wrong.
 */
export async function unsubscribeFromNoticeEmails(token: string): Promise<'done' | 'invalid' | 'too-many' | 'error'> {
  try {
    const response = await fetch('/api/notice-emails/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    if (response.ok) {
      return 'done';
    }
    if (response.status === 404) {
      return 'invalid';
    }
    return response.status === 429 ? 'too-many' : 'error';
  }
  catch {
    return 'error';
  }
}
