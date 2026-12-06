'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { unsubscribeFromNoticeEmails } from '@/lib/client-api/notice-emails';
import { NOTICE_EMAILS_INVALID_LINK } from '@/lib/legal/notice-emails';

type Status = 'idle' | 'sending' | 'done' | 'invalid' | 'too-many' | 'error';

const RETRY_MESSAGE: Partial<Record<Status, string>> = {
  'error': 'No hemos podido completarlo. Inténtalo de nuevo.',
  'too-many': 'Demasiados intentos. Inténtalo de nuevo más tarde.',
};

/**
 * FRESCO-1392 — the "Darme de baja" button of `/baja-avisos`, the page the link in every notice email
 * opens. Built like the waitlist confirmation (FRESCO-1008): nothing happens until the button is pressed,
 * so a mail scanner that opens the link changes nothing. The button replaces itself with the result, so
 * the result takes the focus: otherwise keyboard focus would fall to the page and the outcome could go
 * unannounced.
 */
export function NoticeEmailsUnsubscribe({ token }: { token: string }) {
  const [status, setStatus] = useState<Status>('idle');
  const resultRef = useRef<HTMLParagraphElement>(null);
  const isFinal = status === 'done' || status === 'invalid';

  useEffect(() => {
    if (isFinal) {
      resultRef.current?.focus();
    }
  }, [isFinal]);

  async function submit() {
    // Not disabled while sending: a disabled button drops keyboard focus. Presses wait for the answer.
    if (status === 'sending') {
      return;
    }
    setStatus('sending');
    setStatus(await unsubscribeFromNoticeEmails(token));
  }

  if (status === 'done') {
    return <p ref={resultRef} tabIndex={-1} className="outline-none" data-testid="notice_emails_unsubscribe_done" role="status">Ya no te enviaremos avisos por correo.</p>;
  }
  if (status === 'invalid') {
    return <p ref={resultRef} tabIndex={-1} className="outline-none" data-testid="notice_emails_unsubscribe_invalid" role="alert">{NOTICE_EMAILS_INVALID_LINK}</p>;
  }

  const retryMessage = RETRY_MESSAGE[status];
  return (
    <div className="flex flex-col gap-4">
      <p>Pulsa el botón para dejar de recibir los avisos de Fresco por correo.</p>
      {retryMessage && <p data-testid="notice_emails_unsubscribe_error" role="alert" className="text-body-sm text-error">{retryMessage}</p>}
      <Button data-testid="notice_emails_unsubscribe_button" onClick={() => void submit()} aria-busy={status === 'sending'}>Darme de baja</Button>
    </div>
  );
}
