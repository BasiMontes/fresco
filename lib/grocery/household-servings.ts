/**
 * QAFRESCO-35: how many adult servings a household eats. A child (under 12) counts as 0.7 of an adult.
 * Twin of `supabase/functions/_shared/household-servings.ts` (the Edge bundle cannot import from here): change both.
 */
export interface HouseholdCounts {
  num_personas?: number | null
  adultos?: number | null
  ninos?: number | null
}

const DEFAULT_SERVINGS = 2;
const MIN_SERVINGS = 1;
const MAX_SERVINGS = 10;

export function householdServings(profile: HouseholdCounts | null | undefined): number {
  const { adultos, ninos, num_personas: personas } = profile ?? {};
  const hasBreakdown = typeof adultos === 'number' && typeof ninos === 'number' && adultos >= 1 && ninos >= 0;
  // Summed in tenths so that 3 adults and 7 children give 7.9, with no floating point tail to round a quantity up.
  const servings = hasBreakdown ? (adultos * 10 + ninos * 7) / 10 : (personas ?? DEFAULT_SERVINGS);
  return Math.min(Math.max(servings, MIN_SERVINGS), MAX_SERVINGS);
}
