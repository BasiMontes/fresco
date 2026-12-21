'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { createVoiceAccess, getVoiceAccessStatus, revokeVoiceAccess } from '@/lib/client-api/voice-token';

type CardStatus = 'checking' | 'none' | 'active' | 'unknown';

interface Access {
  expiresAt: string
  lastUsedAt: string | null
}

const dateFormat = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
const formatDate = (iso: string) => dateFormat.format(new Date(iso));

/**
 * `/profile` — FRESCO-1449. The "Asistente de voz" card: the person makes the key a Shortcuts shortcut sends to
 * `/api/today` so Siri can say today's dishes. It follows the card pattern of the notification rows around it.
 *
 * The key is shown once, right after it is made, and only in this component's state: the server keeps a hash,
 * so there is nothing to show later, and a lost key is replaced with a new one. The card never prints the key
 * anywhere else (not in a log, not in the page), and closing the box drops it.
 */
export function VoiceAccessCard() {
  const [status, setStatus] = useState<CardStatus>('checking');
  const [access, setAccess] = useState<Access | null>(null);
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    let cancelled = false;
    setOrigin(window.location.origin);
    void getVoiceAccessStatus().then((result) => {
      if (cancelled) {
        return;
      }
      if (!result.ok) {
        setStatus('unknown');
        return;
      }
      if (result.value.active && result.value.expiresAt) {
        setAccess({ expiresAt: result.value.expiresAt, lastUsedAt: result.value.lastUsedAt });
        setStatus('active');
      }
      else {
        setStatus('none');
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreate() {
    if (isBusy) {
      return;
    }
    setIsBusy(true);
    setError(null);
    setCopied(false);
    const result = await createVoiceAccess();
    if (result.ok) {
      setFreshToken(result.value.token);
      setAccess({ expiresAt: result.value.expiresAt, lastUsedAt: null });
      setStatus('active');
    }
    else {
      setError(result.error);
    }
    setIsBusy(false);
  }

  async function handleRevoke() {
    if (isBusy) {
      return;
    }
    setIsBusy(true);
    setError(null);
    const result = await revokeVoiceAccess();
    if (result.ok) {
      setFreshToken(null);
      setAccess(null);
      setStatus('none');
    }
    else {
      setError(result.error);
    }
    setIsBusy(false);
  }

  async function handleCopy() {
    if (!freshToken) {
      return;
    }
    setError(null);
    try {
      await navigator.clipboard.writeText(freshToken);
      setCopied(true);
    }
    catch {
      setError('No se pudo copiar. Selecciona la clave y cópiala a mano.');
    }
  }

  return (
    <Card className="mt-4" data-testid="voice_access_card">
      <CardHeader>
        <CardTitle>Asistente de voz</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-body-sm text-tertiary" data-testid="voice_access_description">
          Pregúntale a Siri qué toca comer hoy con un atajo de la app Atajos de Apple. Creas una clave, la pegas en el atajo y listo.
          Quien tenga el atajo puede oír los platos de tu menú de hoy: no lo compartas, y si lo pierdes, revoca el acceso.
        </p>

        {status === 'checking' && (
          <p aria-live="polite" className="mt-3 text-body-sm text-tertiary" data-testid="voice_access_checking">Comprobando...</p>
        )}

        {status === 'unknown' && (
          <p className="mt-3 text-body-sm text-tertiary" data-testid="voice_access_unknown">
            No hemos podido cargar esta opción. Recarga la página para verla.
          </p>
        )}

        {status === 'none' && (
          <Button type="button" className="mt-3" disabled={isBusy} onClick={() => void handleCreate()} data-testid="voice_access_create_button">
            Crear acceso
          </Button>
        )}

        {status === 'active' && access && (
          <div className="mt-3">
            {freshToken && (
              <div className="mb-3 rounded-md border border-border p-3" data-testid="voice_access_fresh">
                <p className="text-body-sm">Esta es tu clave. Cópiala ahora: no volverás a verla.</p>
                <code className="mt-2 block break-all rounded-md bg-surface p-2 text-body-sm" data-testid="voice_access_token">{freshToken}</code>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button type="button" size="sm" onClick={() => void handleCopy()} data-testid="voice_access_copy_button">
                    {copied ? 'Copiada' : 'Copiar clave'}
                  </Button>
                  <span className="sr-only" aria-live="polite">{copied ? 'Clave copiada al portapapeles' : ''}</span>
                  <Button type="button" size="sm" variant="secondary" onClick={() => { setFreshToken(null); setError(null); }} data-testid="voice_access_done_button">
                    Ya la he copiado
                  </Button>
                </div>
              </div>
            )}

            <p className="text-body-md" data-testid="voice_access_status">
              {`Acceso activo hasta el ${formatDate(access.expiresAt)}.`}
            </p>
            <p className="text-body-sm text-tertiary" data-testid="voice_access_last_used">
              {access.lastUsedAt ? `Último uso: ${formatDate(access.lastUsedAt)}.` : 'Aún no se ha usado.'}
            </p>
            <p className="mt-1 text-body-sm text-tertiary" data-testid="voice_access_replace_hint">Si creas una clave nueva, la anterior deja de funcionar y tendrás que cambiarla en el atajo.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="secondary" disabled={isBusy} onClick={() => void handleCreate()} data-testid="voice_access_replace_button">
                Crear una clave nueva
              </Button>
              <Button type="button" size="sm" variant="secondary" disabled={isBusy} onClick={() => void handleRevoke()} data-testid="voice_access_revoke_button">
                Revocar acceso
              </Button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-2 text-body-sm text-error" data-testid="voice_access_error_message">{error}</p>
        )}

        <details className="mt-3" data-testid="voice_access_steps">
          <summary className="flex min-h-[44px] cursor-pointer items-center text-body-sm font-semibold">Cómo configurar el atajo</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-body-sm">
            <li>Abre la app Atajos y crea un atajo nuevo.</li>
            <li>
              Añade la acción «Obtener contenido de URL» con esta dirección:
              {' '}
              <code className="break-all" data-testid="voice_access_url">{`${origin || 'https://...'}/api/today`}</code>
            </li>
            <li>En «Mostrar más», añade una cabecera: nombre «Authorization» y valor «Bearer » seguido de tu clave.</li>
            <li>Añade «Obtener valor del diccionario» con la clave «texto» y, después, «Leer texto» (o «Mostrar resultado» si prefieres verlo).</li>
            <li>Ponle un nombre corto, por ejemplo «comida de hoy», y di: «Oye Siri, comida de hoy».</li>
          </ol>
        </details>
      </CardContent>
    </Card>
  );
}
