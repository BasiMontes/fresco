'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { unsubscribeFromNoticeEmails } from '@/lib/client-api/notice-emails';

type Status = 'idle' | 'sending' | 'done' | 'invalid' | 'error';

/** Also shown by the page itself for a link whose token is not even well formed. */
export const NOTICE_EMAILS_INVALID_LINK = 'Este enlace no es válido. Puedes desactivar los avisos desde tu perfil.';

/**
 * FRESCO-1392 — the "Darme de baja" button of `/baja-avisos`, the page the link in every notice email
 * opens. Built like the waitlist confirmation (FRESCO-1008): nothing happens until the button is pressed,
 * so a mail scanner that opens the link changes nothing.
 */
export function NoticeEmailsUnsubscribe({ token }: { token: string }) {
  const [status, setStatus] = useState<Status>('idle');

  async function submit() {
    setStatus('sending');
    setStatus(await unsubscribeFromNoticeEmails(token));
  }

  if (status === 'done') {
    return <p data-testid="notice_emails_unsubscribe_done" role="status">Ya no te enviaremos avisos por correo.</p>;
  }
  if (status === 'invalid') {
    return <p data-testid="notice_emails_unsubscribe_invalid" role="alert">{NOTICE_EMAILS_INVALID_LINK}</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <p>Pulsa el botón para dejar de recibir los avisos de Fresco por correo.</p>
      {status === 'error' && <p data-testid="notice_emails_unsubscribe_error" role="alert" className="text-body-sm text-error">No hemos podido completarlo. Inténtalo de nuevo.</p>}
      <Button data-testid="notice_emails_unsubscribe_button" onClick={() => void submit()} disabled={status === 'sending'}>Darme de baja</Button>
    </div>
  );
}
