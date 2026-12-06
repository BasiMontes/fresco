'use client';

import type { TiempoCocina } from '@/lib/onboarding/cooking-time';
import { OptionCardGroup } from '@/components/ui/option-card-group';
import { TIEMPO_COCINA_OPTIONS } from '@/lib/onboarding/cooking-time';

export interface CookingTimeFieldProps {
  'value': TiempoCocina
  'onChange': (value: TiempoCocina) => void
  /** Group test id; the hint gets `<id>_hint` and each card `<id>_option_<value>`. */
  'data-testid'?: string
}

/**
 * FRESCO-1385 — the longest a weekday recipe may take. Shared by the onboarding wizard and `/profile/preferences`, for
 * Free and Pro alike: the menu generator filters by it for everyone (`menu-selector.ts`), so it is not a Pro-only soft
 * preference (ADR-0071). The weekend limit follows from this choice (`lib/onboarding/cooking-time.ts`).
 */
export function CookingTimeField({ value, onChange, 'data-testid': dataTestId = 'tiempo_cocina_group' }: CookingTimeFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <p data-testid={`${dataTestId}_hint`} className="text-caption text-tertiary">
        El menú usa recetas que tardan ese tiempo o menos entre preparar y cocinar. El fin de semana, al menos 60 minutos.
        Si tu dieta deja pocas recetas, te avisamos al generar el menú.
      </p>
      <OptionCardGroup
        data-testid={dataTestId}
        aria-label="Tiempo máximo para cocinar entre semana"
        options={TIEMPO_COCINA_OPTIONS}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}
