'use client';

import type { FormEvent } from 'react';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { NumberStepper } from '@/components/ui/number-stepper';
import { updateHousehold } from '@/lib/client-api/user-profile';
import { householdEffectHint } from '@/lib/onboarding/household-effect-hint';
import { HOUSEHOLD_FIELD_MAX, validateHousehold } from '@/lib/validation/onboarding';

export interface HouseholdCardProps {
  initialAdultos: number
  initialNinos: number
}

/**
 * FRESCO-1333 — edits the household after onboarding, on `/profile/preferences`. It saves on its own,
 * apart from the diet form below, with the steppers and limits of the onboarding step.
 */
export function HouseholdCard({ initialAdultos, initialNinos }: HouseholdCardProps) {
  const router = useRouter();
  const [saved, setSaved] = useState({ adultos: initialAdultos, ninos: initialNinos });
  const [adultos, setAdultos] = useState(initialAdultos);
  const [ninos, setNinos] = useState(initialNinos);
  const [isSaving, setIsSaving] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const household = validateHousehold({ adultos, ninos });
  const isDirty = adultos !== saved.adultos || ninos !== saved.ninos;

  function edit(setCount: (value: number) => void) {
    return (value: number) => {
      setHasSaved(false);
      setSaveError(null);
      setCount(value);
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setSaveError(null);
    setHasSaved(false);
    try {
      await updateHousehold({ adultos, ninos });
      setSaved({ adultos, ninos });
      setHasSaved(true);
      // The profile summary and the shopping list read the household on the server.
      router.refresh();
    }
    catch (error) {
      console.error('[HouseholdCard] updateHousehold failed', error);
      setSaveError('No se pudo guardar tu hogar. Inténtalo de nuevo.');
    }
    finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className="mt-4" data-testid="householdCard">
      <CardHeader>
        <CardTitle as="h2">Hogar</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
        >
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <div className="flex flex-col gap-1">
              <span className="text-body-sm text-tertiary">Adultos</span>
              <NumberStepper label="Adultos" data-testid="hogar_adultos_input" min={1} max={HOUSEHOLD_FIELD_MAX} value={adultos} onChange={edit(setAdultos)} invalid={!household.valid} />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-body-sm text-tertiary">Niños (menores de 12)</span>
              <NumberStepper label="Niños (menores de 12)" data-testid="hogar_ninos_input" min={0} max={HOUSEHOLD_FIELD_MAX} value={ninos} onChange={edit(setNinos)} invalid={!household.valid} />
            </div>
          </div>
          {!household.valid && (
            <p data-testid="hogar_validation_message" role="alert" aria-live="polite" className="mt-2 text-body-sm text-error">
              {household.message}
            </p>
          )}
          <p data-testid="hogar_effect_hint" className="mt-2 text-body-sm text-tertiary">{householdEffectHint({ adultos, ninos })}</p>
          {hasSaved && (
            <div className="mt-3 flex items-center gap-1.5">
              <span className="t-success-check" data-state="in" aria-hidden="true">
                <Check className="size-4 text-success" strokeWidth={3} />
              </span>
              <p data-testid="hogar_saved_message" role="status" aria-live="polite" className="text-body-sm text-tertiary">
                Hogar guardado.
              </p>
            </div>
          )}
          <Button type="submit" variant="default" className="mt-4" disabled={isSaving || !isDirty || !household.valid} data-testid="guardar_hogar_button">
            {isSaving ? 'Guardando…' : 'Guardar hogar'}
          </Button>
          {saveError && (
            <p data-testid="hogar_save_error_message" role="alert" aria-live="assertive" className="mt-1 text-body-sm text-error">
              {saveError}
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
