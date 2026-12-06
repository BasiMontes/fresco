'use client';

import { useId, useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { saveNoticeEmails } from '@/lib/client-api/notice-emails';
import { NOTICE_EMAILS_TEXT } from '@/lib/legal/notice-emails';

interface NoticeEmailsToggleProps {
  /** The state read on the server; `null` when it could not be read, so the switch cannot guess. */
  initialEnabled: boolean | null
}

/**
 * `/profile` — FRESCO-1392. The "Avisos por correo" row of the "Notificaciones" card, next to
 * "Recordatorios semanales" and built like it: label, description, switch, inline error under the row.
 * Off by default. Each change is a consent row in the database (the date and the text version), so the
 * switch shows the state the server recorded, never an optimistic guess. Not rendered for guests, who
 * have no email address.
 */
export function NoticeEmailsToggle({ initialEnabled }: NoticeEmailsToggleProps) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const descriptionId = useId();

  async function handleToggle(next: boolean) {
    if (isBusy || enabled === null) {
      return;
    }

    setIsBusy(true);
    setError(null);
    const result = await saveNoticeEmails(next);
    if (result.ok) {
      setEnabled(result.enabled);
    }
    else {
      setError(result.error);
    }
    setIsBusy(false);
  }

  return (
    <div data-testid="noticeEmailsToggle">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-body-md">Avisos por correo</p>
          <p id={descriptionId} className="text-body-sm text-tertiary" data-testid="notice_emails_description">
            {enabled === null
              ? 'No hemos podido cargar esta opción. Recarga la página para cambiarla.'
              : NOTICE_EMAILS_TEXT}
          </p>
        </div>
        <Switch
          checked={enabled === true}
          onCheckedChange={(next) => {
            void handleToggle(next);
          }}
          // Not disabled while saving: a disabled button drops keyboard focus. `handleToggle` ignores
          // presses until the save answers.
          disabled={enabled === null}
          aria-label="Avisos por correo"
          // The description says what is accepted, or why the switch cannot be used right now.
          aria-describedby={descriptionId}
          data-testid="notice_emails_switch"
        />
      </div>
      {error && (
        <p role="alert" aria-live="assertive" className="mt-2 text-body-sm text-error" data-testid="notice_emails_error_message">
          {error}
        </p>
      )}
    </div>
  );
}
