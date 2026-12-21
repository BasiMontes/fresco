'use client';

import { useId, useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { setDailyMealPushEnabled } from '@/lib/client-api/user-profile';

interface DailyMealPushToggleProps {
  /** The state read on the server; `null` when it could not be read, so the switch cannot guess. */
  initialEnabled: boolean | null
  /** Whether this browser has the push notifications of the row above switched on: without them nothing can arrive. */
  pushOn: boolean
}

const SAVE_FAILED = 'No se pudo guardar tu elección. Inténtalo de nuevo.';

/**
 * `/profile` — FRESCO-1210. The "Aviso diario" row of the "Notificaciones" card, under "Recordatorios
 * semanales" and built like the email row: label, description, switch, inline error under the row. Off by
 * default and separate from the Sunday reminder, so a person who finds a daily push too much can turn it
 * off without losing the weekly one. It only does anything while push notifications are on in this browser,
 * so without them the switch is disabled and the description says what to do first. Like the email row it
 * shows the state the database recorded after a save, never an optimistic guess.
 */
export function DailyMealPushToggle({ initialEnabled, pushOn }: DailyMealPushToggleProps) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const descriptionId = useId();

  async function handleToggle(next: boolean) {
    if (isBusy || enabled === null || !pushOn) {
      return;
    }

    setIsBusy(true);
    setError(null);
    try {
      setEnabled(await setDailyMealPushEnabled(next));
    }
    catch (caughtError) {
      console.error('[DailyMealPushToggle] save failed', caughtError);
      setError(SAVE_FAILED);
    }
    finally {
      setIsBusy(false);
    }
  }

  let description = 'Cada mañana te decimos qué platos tienes hoy en el menú. Si ese día no hay ninguno, no te avisamos. Es independiente del recordatorio de los domingos.';
  if (enabled === null) {
    description = 'No hemos podido cargar esta opción. Recarga la página para cambiarla.';
  }
  else if (!pushOn) {
    description = 'Activa antes los recordatorios semanales, que son los que dan permiso a Fresco para enviarte notificaciones, y podrás recibir también este aviso.';
  }

  return (
    <div data-testid="dailyMealPushToggle">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-body-md">Aviso diario del plato de hoy</p>
          <p id={descriptionId} className="text-body-sm text-tertiary" data-testid="daily_meal_push_description">
            {description}
          </p>
        </div>
        <Switch
          checked={enabled === true}
          onCheckedChange={(next) => {
            void handleToggle(next);
          }}
          // Not disabled while saving: a disabled button drops keyboard focus. `handleToggle` ignores
          // presses until the save answers.
          disabled={enabled === null || !pushOn}
          aria-label="Aviso diario del plato de hoy"
          aria-describedby={descriptionId}
          data-testid="daily_meal_push_switch"
        />
      </div>
      {error && (
        <p role="alert" aria-live="assertive" className="mt-2 text-body-sm text-error" data-testid="daily_meal_push_error_message">
          {error}
        </p>
      )}
    </div>
  );
}
