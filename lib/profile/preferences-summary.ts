import type { OnboardingProfilePayload } from '@/lib/api/user-profile';
import { DIETA_FIELDS } from '@/lib/constants/dietary-options';

const MAX_DIETS_SHOWN = 2;

/**
 * FRESCO-1070 — the one-line summary under the "Preferencias" row of `/profile`: the household (FRESCO-1415,
 * when it was really read), which diets are on and how many allergens are filtered. It reads the saved profile, never local form state, so what it
 * says is what the recipe filter uses. "Sin dieta ni alérgenos guardados" says "saved", not
 * "none": an unreadable profile falls back to an empty one (`loadProfilePageData`), and the
 * sentence must not claim the user has no restrictions.
 */
export function summarizePreferences(
  preferences: OnboardingProfilePayload,
  { householdKnown = false }: { householdKnown?: boolean } = {},
): string {
  const diets = DIETA_FIELDS.filter(({ key }) => preferences[key]).map(({ label }) => label);
  const allergenCount = preferences.alergenos.length;
  const parts: string[] = [];

  if (diets.length > 0) {
    const shown = diets.slice(0, MAX_DIETS_SHOWN).join(', ');
    parts.push(diets.length > MAX_DIETS_SHOWN ? `${shown} +${diets.length - MAX_DIETS_SHOWN}` : shown);
  }
  if (allergenCount > 0) {
    parts.push(allergenCount === 1 ? '1 alérgeno' : `${allergenCount} alérgenos`);
  }

  if (parts.length === 0) {
    parts.push('Sin dieta ni alérgenos guardados');
  }
  // FRESCO-1415: the household card lives on this page's sub-page, and nothing on `/profile` said so. The count
  // is shown only when the profile was really read: an unreadable one falls back to 2 adults and 0 children,
  // and the row must not state a household the person never saved.
  return (householdKnown ? [describeHousehold(preferences), ...parts] : parts).join(' · ');
}

function describeHousehold({ adultos, ninos }: Pick<OnboardingProfilePayload, 'adultos' | 'ninos'>): string {
  const adults = adultos === 1 ? '1 adulto' : `${adultos} adultos`;
  if (ninos === 0) {
    return `Hogar: ${adults}`;
  }
  return `Hogar: ${adults} y ${ninos === 1 ? '1 niño' : `${ninos} niños`}`;
}
