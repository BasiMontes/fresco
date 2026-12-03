/**
 * FRESCO-1385 — how long the person wants to cook on a weekday.
 *
 * The menu generator already filters recipes by `tiempo_total_min` against
 * `user_profiles.tiempo_max_semana_min` and `tiempo_max_finde_min`
 * (`supabase/functions/generate-meal-plan/menu-selector.ts`), for Free and Pro
 * alike. Until now nothing let a person change those two columns, so everybody
 * kept the database defaults (30 and 60). This file is the one place that maps
 * the four choices the app offers to the two columns and back.
 */

export type TiempoCocina = '15' | '30' | '45' | 'sin_limite';

export interface TiempoCocinaOption {
  value: TiempoCocina
  label: string
  description: string
}

/**
 * The database default of `tiempo_max_semana_min`. A person who never touches the
 * control keeps it, so the menu they get is the one they got before the control existed.
 */
export const DEFAULT_TIEMPO_COCINA: TiempoCocina = '30';

/**
 * "Sin límite" is stored as a number because the columns are `smallint` with `check > 0` (no null). 999 is far above the
 * longest recipe in the catalogue (170 minutes on 2026-12-03), so every recipe passes the filter.
 */
export const TIEMPO_SIN_LIMITE_MIN = 999;

/** Floor for the weekend: the weekend limit is at least this, and never below the weekday one. */
const TIEMPO_FINDE_MIN = 60;

export const TIEMPO_COCINA_OPTIONS: TiempoCocinaOption[] = [
  { value: '15', label: '15 min', description: 'Platos rápidos de verdad.' },
  { value: '30', label: '30 min', description: 'Lo habitual entre semana.' },
  { value: '45', label: '45 min', description: 'Con algo más de calma.' },
  { value: 'sin_limite', label: 'Sin límite', description: 'Me da igual lo que tarde.' },
];

export interface TiempoColumns {
  tiempo_max_semana_min: number
  tiempo_max_finde_min: number
}

/** The two columns a choice writes. The weekend gets at least an hour, or the weekday limit if that is longer. */
export function tiempoToColumns(value: TiempoCocina): TiempoColumns {
  if (value === 'sin_limite') {
    return { tiempo_max_semana_min: TIEMPO_SIN_LIMITE_MIN, tiempo_max_finde_min: TIEMPO_SIN_LIMITE_MIN };
  }
  const semana = Number(value);
  return { tiempo_max_semana_min: semana, tiempo_max_finde_min: Math.max(TIEMPO_FINDE_MIN, semana) };
}

/**
 * The choice that matches a stored weekday limit. The app only writes the four values above, so anything else comes
 * from a direct write: it rounds up to the next choice (20 shows as 30) and a missing value is the default.
 */
export function tiempoFromColumn(semanaMin: number | null | undefined): TiempoCocina {
  if (semanaMin === null || semanaMin === undefined || !Number.isFinite(semanaMin)) {
    return DEFAULT_TIEMPO_COCINA;
  }
  if (semanaMin <= 15) {
    return '15';
  }
  if (semanaMin <= 30) {
    return '30';
  }
  if (semanaMin <= 45) {
    return '45';
  }
  return 'sin_limite';
}

/** The label of a choice, for the onboarding summary. */
export function tiempoLabel(value: TiempoCocina): string {
  return TIEMPO_COCINA_OPTIONS.find(option => option.value === value)?.label ?? value;
}
