'use client';

import type { NivelExperienciaCulinaria, ObjetivoUsuario, TipoCocina } from '@schemas';
import type { FormEvent } from 'react';
import type { OnboardingProfilePayload } from '@/lib/api/user-profile';
import type { DietaKey } from '@/lib/constants/dietary-options';
import type { TiempoCocina } from '@/lib/onboarding/cooking-time';
import type { PlanningSelection } from '@/lib/planning-selection';
import { Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CookingTimeField } from '@/components/onboarding/cooking-time-field';
import { HealthConsentBlock } from '@/components/onboarding/health-consent-block';
import { PlanningSelectionGrid } from '@/components/onboarding/planning-selection-grid';
import { isSoftPreferencesDirty, SoftPreferencesBlock } from '@/components/profile/preferences-soft-block';
import { Button } from '@/components/ui/button';
import { Tag } from '@/components/ui/tag';
import { upsertUserProfile } from '@/lib/client-api/user-profile';
import { ALERGENO_OPTIONS, ALERGENOS_AVISO, DIETA_FIELDS, impliedAlergenos, syncImpliedAlergenos } from '@/lib/constants/dietary-options';
import { tiempoFromColumn, tiempoToColumns } from '@/lib/onboarding/cooking-time';
import { collectsHealthData } from '@/lib/onboarding/health-data-consent';
import { toPlanningSelection } from '@/lib/planning-selection';
import { ALL_DIAS_SEMANA, ALL_TIPO_PLATO_SLOT } from '@/lib/store/onboarding-store';

/**
 * FRESCO-248 — reads a `--shake-*`/`--revert-*` CSS custom property off
 * `:root` with a numeric fallback, same helper shape as
 * `transitions-dev`'s own `12-error-state-shake.md` JS orchestration
 * snippet. Mirrors `components/profile/nombre-form.tsx`'s copy — see that
 * file's Save/error/success comment for why this stays local, not shared.
 * `getComputedStyle` does NOT reliably keep the `ms` unit — Chromium
 * serializes `--revert-hold: 3000ms` as `"3s"`, and a plain `parseFloat`
 * reads that as `3` instead of `3000` (same quirk documented in
 * `favorite-toggle-button.tsx`'s `readCssTimeMs`).
 */
function readMs(name: string, fallback: number): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return raw.endsWith('ms') ? value : value * 1000;
}

export interface PreferencesFormProps {
  /**
   * Full onboarding profile (server-side read), so a save preserves every
   * field this form doesn't expose — see `getUserDietaryPreferences`'s doc
   * comment.
   */
  initialPreferences: OnboardingProfilePayload
  /**
   * FRESCO-917: whether the user already recorded the `health_data` consent
   * (server-side read). The database refuses to store allergies or diet without
   * it, so the form asks for it before saving when health data is filled in.
   */
  hasHealthDataConsent: boolean
  /**
   * FRESCO-1282: whether the plan is paid. The goal, the level and the favourite cuisines lean the
   * menu only for Pro (ADR-0071, `isPro` in `generate-meal-plan`), so only Pro edits them here; Free sees
   * what it saved at onboarding, read-only. This is a screen rule, not a data rule: Free still writes
   * these three columns at onboarding, so the database does not restrict them.
   */
  isPro: boolean
}

// FRESCO-199: fallback for a profile read before `planning_selection` existed.
const DEFAULT_PLANNING_SELECTION = toPlanningSelection(ALL_DIAS_SEMANA, ALL_TIPO_PLATO_SLOT);

/**
 * Order-independent equality — the toggle handlers below don't guarantee a
 * value re-added after removal lands back at its original array index, so a
 * plain index-by-index (or `JSON.stringify`) comparison would report a
 * revert-to-original edit as still dirty.
 */
function sameValues(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((value, index) => value === sortedB[index]);
}

/**
 * FRESCO-259 — cell-by-cell comparison, now that `planning_selection` can be
 * asymmetric (a day with a different meal set than the rest). Flattening to
 * "which days"/"which meals" summaries first (the pre-FRESCO-259 approach)
 * would miss a dirty state where the flattened summaries happen to match but
 * the actual per-day assignment doesn't.
 */
function samePlanningSelection(a: PlanningSelection, b: PlanningSelection): boolean {
  return ALL_DIAS_SEMANA.every(day => sameValues(a[day] ?? [], b[day] ?? []));
}

/**
 * FRESCO-216: only the fields this form actually exposes can go dirty —
 * `ingredientes_odiados`/`cocinas_favoritas` (and the optional onboarding-only
 * fields) round-trip through `preferences` state unchanged, so comparing the full object would never disagree with
 * this narrower check but would also silently start relying on those fields
 * staying untouched forever.
 */
function isPreferencesDirty(current: OnboardingProfilePayload, initial: OnboardingProfilePayload): boolean {
  return (
    current.dieta_vegetariano !== initial.dieta_vegetariano
    || current.dieta_vegano !== initial.dieta_vegano
    || current.dieta_sin_gluten !== initial.dieta_sin_gluten
    || current.dieta_sin_lactosa !== initial.dieta_sin_lactosa
    || current.dieta_sin_huevo !== initial.dieta_sin_huevo
    || current.dieta_keto !== initial.dieta_keto
    || current.dieta_halal !== initial.dieta_halal
    || !sameValues(current.alergenos, initial.alergenos)
    || !samePlanningSelection(
      current.planning_selection ?? DEFAULT_PLANNING_SELECTION,
      initial.planning_selection ?? DEFAULT_PLANNING_SELECTION,
    )
    || isTiempoDirty(current, initial)
  );
}

/**
 * FRESCO-1385: compared by the choice the person sees, not by the raw minutes, so a stored value the app never writes
 * (20, shown as "30 min") is not dirty until she picks something else.
 */
function isTiempoDirty(current: OnboardingProfilePayload, initial: OnboardingProfilePayload): boolean {
  return tiempoFromColumn(current.tiempo_max_semana_min) !== tiempoFromColumn(initial.tiempo_max_semana_min);
}

/**
 * `/profile` — lets the user edit the dietary preferences captured at
 * onboarding (FRESCO-70). Chip interaction (toggle pills, "vegana implies
 * vegetariana" lock) is lifted straight from `app/onboarding/page.tsx` Step
 * 1, not reinvented — same labels, same `Tag`/`aria-pressed` pattern, same
 * lock rule (AC-2 there). Save/error/success states mirror
 * `components/profile/nombre-form.tsx` exactly.
 *
 * The dietary flags, `alergenos`, and (FRESCO-153, FRESCO-199) the meal/day
 * planning selection are editable here. Disliked ingredients stay onboarding-only,
 * but their current values are still carried in `preferences` state so a save
 * round-trips them unchanged through `upsertUserProfile`. The household is edited
 * on `HouseholdCard` (FRESCO-1333) and is not part of this save. FRESCO-1282 adds the goal, the cooking level and the
 * favourite cuisines for Pro; Free sees them read-only with a link to Pro.
 */
export function PreferencesForm({ initialPreferences, hasHealthDataConsent, isPro }: PreferencesFormProps) {
  const [preferences, setPreferences] = useState(initialPreferences);
  const [healthConsent, setHealthConsent] = useState(hasHealthDataConsent);
  // FRESCO-1321: the allergens a diet added since the last save, which leave with it.
  const [alergenosPorDieta, setAlergenosPorDieta] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLButtonElement>(null);
  const revertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // FRESCO-248 — same imperative classList replay as nombre-form.tsx; see
  // that file's comment for why this can't be plain React state.
  function showError() {
    const wrap = wrapRef.current;
    const input = inputRef.current;
    if (!wrap || !input) {
      return;
    }

    wrap.classList.add('is-error');
    input.classList.add('is-error');

    input.classList.remove('is-shaking');
    if (shakeTimerRef.current) {
      clearTimeout(shakeTimerRef.current);
    }
    const shakeMs = readMs('--shake-dur-a', 80) * 2 + readMs('--shake-dur-b', 60) * 2;
    // FRESCO-721 — double rAF instead of a synchronous `offsetWidth` read;
    // see nombre-form.tsx's comment.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        input.classList.add('is-shaking');
        shakeTimerRef.current = setTimeout(() => input.classList.remove('is-shaking'), shakeMs + 20);
      });
    });

    if (revertTimerRef.current) {
      clearTimeout(revertTimerRef.current);
    }
    const hold = readMs('--revert-hold', 3000);
    revertTimerRef.current = setTimeout(() => {
      revertTimerRef.current = null;
      wrap.classList.remove('is-error');
      input.classList.remove('is-error');
    }, shakeMs + hold);
  }

  function clearError() {
    if (revertTimerRef.current) {
      clearTimeout(revertTimerRef.current);
      revertTimerRef.current = null;
    }
    if (shakeTimerRef.current) {
      clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
    wrapRef.current?.classList.remove('is-error');
    inputRef.current?.classList.remove('is-error', 'is-shaking');
  }

  useEffect(() => () => {
    if (revertTimerRef.current) { clearTimeout(revertTimerRef.current); }
    if (shakeTimerRef.current) { clearTimeout(shakeTimerRef.current); }
  }, []);

  // FRESCO-1282: only Pro can edit the soft preferences, so a Free user is never dirty because of them.
  const isDirty = isPreferencesDirty(preferences, initialPreferences) || (isPro && isSoftPreferencesDirty(preferences, initialPreferences));

  // FRESCO-917: allergies and diet are health data (GDPR art. 9) and the database
  // refuses to store them without the `health_data` consent, so a save with any of
  // them filled in waits for the box, same as the onboarding wizard (ADR-0040).
  const needsHealthConsent = collectsHealthData({
    dietaVegetariano: preferences.dieta_vegetariano,
    dietaVegano: preferences.dieta_vegano,
    dietaSinGluten: preferences.dieta_sin_gluten,
    dietaSinLactosa: preferences.dieta_sin_lactosa,
    dietaSinHuevo: preferences.dieta_sin_huevo,
    dietaKeto: preferences.dieta_keto,
    dietaHalal: preferences.dieta_halal,
    alergenos: preferences.alergenos,
    dietaTextoLibre: preferences.dieta_texto_libre ?? '',
  });
  const isConsentMissing = needsHealthConsent && !healthConsent;

  function toggleDieta(key: DietaKey) {
    setSaved(false);
    clearError();
    // AC-2 (onboarding Step 1): "vegana" always implies "vegetariana" —
    // the vegetariano chip stays locked selected while vegano is active.
    if (key === 'dieta_vegetariano' && preferences.dieta_vegano) {
      return;
    }
    const next = { ...preferences, [key]: !preferences[key] };
    if (key === 'dieta_vegano' && next.dieta_vegano) {
      next.dieta_vegetariano = true;
    }
    // FRESCO-275 / FRESCO-1321: same rule as the onboarding store.
    const synced = syncImpliedAlergenos({ alergenos: next.alergenos, alergenosPorDieta }, { vegano: next.dieta_vegano, vegetariano: next.dieta_vegetariano, sinGluten: next.dieta_sin_gluten });
    setPreferences({ ...next, alergenos: synced.alergenos });
    setAlergenosPorDieta(synced.alergenosPorDieta);
  }

  function toggleAlergeno(value: string) {
    setSaved(false);
    clearError();
    setPreferences((prev) => {
      if (impliedAlergenos({ vegano: prev.dieta_vegano, vegetariano: prev.dieta_vegetariano, sinGluten: prev.dieta_sin_gluten }).includes(value)) {
        return prev;
      }
      return {
        ...prev,
        alergenos: prev.alergenos.includes(value)
          ? prev.alergenos.filter(v => v !== value)
          : [...prev.alergenos, value],
      };
    });
  }

  // FRESCO-259: edits `planning_selection` directly, one day x meal cell at
  // a time — replaces the old flat "which days"/"which meals" toggles that
  // could only re-flatten the whole week (see git history for why that was
  // a real limitation, not just an implementation detail).
  function handlePlanningSelectionChange(next: PlanningSelection) {
    setSaved(false);
    clearError();
    setPreferences(prev => ({ ...prev, planning_selection: next }));
  }

  // FRESCO-1282: the three Pro soft preferences. Same reset of the saved/error state as every other edit.
  function handleObjetivoChange(value: ObjetivoUsuario) {
    setSaved(false);
    clearError();
    setPreferences(prev => ({ ...prev, objetivo: value }));
  }

  function handleNivelChange(value: NivelExperienciaCulinaria) {
    setSaved(false);
    clearError();
    setPreferences(prev => ({ ...prev, nivel_experiencia: value }));
  }

  // FRESCO-1385: one choice writes both limits (`lib/onboarding/cooking-time.ts`).
  function handleTiempoChange(value: TiempoCocina) {
    setSaved(false);
    clearError();
    setPreferences(prev => ({ ...prev, ...tiempoToColumns(value) }));
  }

  function toggleCocina(value: TipoCocina) {
    setSaved(false);
    clearError();
    setPreferences(prev => ({
      ...prev,
      cocinas_favoritas: prev.cocinas_favoritas.includes(value)
        ? prev.cocinas_favoritas.filter(v => v !== value)
        : [...prev.cocinas_favoritas, value],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      // FRESCO-1282: the form reads `objetivo` and `nivel_experiencia` so it can show them, but a save that did not
      // edit them must not send them: an omitted key stays out of the upsert's SET clause, so a stale tab or a plan
      // downgrade between load and save cannot overwrite a newer value. Free never edits them.
      // FRESCO-1333: the household has its own card; sending the counts loaded here would undo a newer save.
      // FRESCO-1385: the same rule for the cooking time: sent only when edited here, so a stale tab cannot undo a newer value.
      const { objetivo, nivel_experiencia: nivelExperiencia, num_personas: _personas, adultos: _adultos, ninos: _ninos, tiempo_max_semana_min: tiempoSemana, tiempo_max_finde_min: tiempoFinde, ...rest } = preferences;
      const withTiempo = isTiempoDirty(preferences, initialPreferences)
        ? { ...rest, tiempo_max_semana_min: tiempoSemana, tiempo_max_finde_min: tiempoFinde }
        : rest;
      await upsertUserProfile(isPro && isSoftPreferencesDirty(preferences, initialPreferences)
        ? { ...withTiempo, objetivo, nivel_experiencia: nivelExperiencia }
        : withTiempo);
      setAlergenosPorDieta([]);
      setSaved(true);
    }
    catch (error) {
      console.error('[PreferencesForm] upsertUserProfile failed', error);
      setSaveError('No se pudieron guardar tus preferencias. Inténtalo de nuevo.');
      showError();
    }
    finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      data-testid="preferencesForm"
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
    >
      <h2 className="text-h6 uppercase text-tertiary">Dieta y restricciones</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {DIETA_FIELDS.map((field) => {
          const isLocked = field.key === 'dieta_vegetariano' && preferences.dieta_vegano;
          return (
            <button
              key={field.key}
              type="button"
              data-testid="preferencia_dieta_option"
              className="inline-flex min-h-11 items-center"
              disabled={isLocked}
              aria-pressed={preferences[field.key]}
              onClick={() => toggleDieta(field.key)}
            >
              <Tag variant={preferences[field.key] ? 'selected' : 'outline'}>
                {field.label}
              </Tag>
            </button>
          );
        })}
      </div>

      <h2 className="mt-4 text-h6 uppercase text-tertiary">Alérgenos a evitar</h2>
      <p data-testid="preferencia_alergenos_aviso" className="mt-1 text-body-sm text-tertiary">{ALERGENOS_AVISO}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {ALERGENO_OPTIONS.map((option) => {
          const isLocked = impliedAlergenos({ vegano: preferences.dieta_vegano, vegetariano: preferences.dieta_vegetariano, sinGluten: preferences.dieta_sin_gluten }).includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              data-testid="preferencia_alergeno_option"
              className="inline-flex min-h-11 items-center"
              disabled={isLocked}
              aria-pressed={preferences.alergenos.includes(option.value)}
              onClick={() => toggleAlergeno(option.value)}
            >
              <Tag variant={preferences.alergenos.includes(option.value) ? 'selected' : 'outline'}>
                {option.label}
              </Tag>
            </button>
          );
        })}
      </div>

      {needsHealthConsent && (
        <HealthConsentBlock consented={healthConsent} onConsentedChange={setHealthConsent} />
      )}

      {/* FRESCO-153/FRESCO-259: was set at onboarding but never editable
          afterward until FRESCO-153; the grid (FRESCO-259) replaced the
          separate "which meals"/"which days" toggle lists with direct
          day x meal editing. */}
      <h2 className="mt-4 text-h6 uppercase text-tertiary">Comidas a planificar</h2>
      <div className="mt-2">
        <PlanningSelectionGrid
          data-testid="preferencia_planning_grid"
          value={preferences.planning_selection ?? DEFAULT_PLANNING_SELECTION}
          onChange={handlePlanningSelectionChange}
        />
      </div>

      {/* FRESCO-1385: the generator filters by this for every plan, so Free and Pro both edit it. */}
      <h2 className="mt-4 text-h6 uppercase text-tertiary">Tiempo para cocinar entre semana</h2>
      <div className="mt-2">
        <CookingTimeField
          data-testid="preferencia_tiempo_cocina"
          value={tiempoFromColumn(preferences.tiempo_max_semana_min)}
          onChange={handleTiempoChange}
        />
        {/* The menu of the current week already exists: nothing regenerates it, so say when this starts to count. */}
        <p data-testid="preferencia_tiempo_cocina_aviso" className="mt-1 text-caption text-tertiary">
          Se aplica a los menús que generes a partir de ahora; el de esta semana no cambia.
        </p>
      </div>

      <SoftPreferencesBlock
        isPro={isPro}
        preferences={preferences}
        onObjetivoChange={handleObjetivoChange}
        onNivelChange={handleNivelChange}
        onCocinaToggle={toggleCocina}
      />

      {saved && (
        <div className="mt-3 flex items-center gap-1.5">
          <span className="t-success-check" data-state="in" aria-hidden="true" data-testid="preferencias_saved_check">
            <Check className="size-4 text-success" strokeWidth={3} />
          </span>
          <p data-testid="preferencias_saved_message" role="status" aria-live="polite" className="text-body-sm text-tertiary">
            Preferencias guardadas.
          </p>
        </div>
      )}

      <div className="t-input-wrap mt-4" ref={wrapRef} data-testid="preferencias_save_wrap">
        <Button type="submit" variant="default" disabled={isSaving || !isDirty || isConsentMissing} data-testid="actualizar_preferencias_button" className="t-input" ref={inputRef}>
          {isSaving ? 'Guardando…' : 'Actualizar Preferencias'}
        </Button>
        <p data-testid="preferencias_save_error_message" role="alert" aria-live="assertive" className="t-error-msg mt-1 text-body-sm text-error">
          {saveError}
        </p>
      </div>
    </form>
  );
}
