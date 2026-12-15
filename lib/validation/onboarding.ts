/**
 * Household-size validation for onboarding step 3 (AC-3: "Laura introduce un
 * tamaño de hogar inválido"). Pure function, independently testable — see
 * STORY-FRESCO-5's implementation plan, Step 2.
 *
 * `num_personas` (the persisted household total) is derived as
 * `adultos + ninos` rather than asked as a third field, so the DB's
 * `check_adultos_personas` constraint (`adultos <= num_personas`) is
 * satisfied by construction once `ninos >= 0` — this function still asserts
 * it defensively in case the derivation changes later.
 */

// FRESCO-110: matches the `max={10}` attribute both onboarding step-3
// inputs already carry visually — the input suggested a cap that
// `validateHousehold()` never actually enforced, letting e.g. adultos=999
// through with the "Generar mi menú" button enabled.
export const HOUSEHOLD_FIELD_MAX = 10;

// FRESCO-1309/QAFRESCO-34: the cap on adultos + ninos. Mirrors the database constraint
// `check_num_personas_max`; without it the save failed with an unrelated error.
const HOUSEHOLD_TOTAL_MAX = 10;

const WHOLE_PEOPLE_MESSAGE = 'El hogar se cuenta en personas enteras.';

export interface HouseholdInput {
  adultos: number
  ninos: number
}

export interface HouseholdValidationResult {
  valid: boolean
  message: string | null
}

export function validateHousehold({ adultos, ninos }: HouseholdInput): HouseholdValidationResult {
  if (Number.isNaN(adultos) || adultos <= 0) {
    return { valid: false, message: 'Indica al menos un adulto en el hogar.' };
  }

  if (adultos > HOUSEHOLD_FIELD_MAX) {
    return { valid: false, message: `El número de adultos no puede superar ${HOUSEHOLD_FIELD_MAX}.` };
  }

  if (Number.isNaN(ninos) || ninos < 0) {
    return { valid: false, message: 'El número de niños no puede ser negativo.' };
  }

  // FRESCO-1414: a number input takes a typed 1,5. Without this the card showed no message and the
  // browser's own tooltip, which never reaches the page, was the only sign the save was blocked.
  if (!Number.isInteger(adultos) || !Number.isInteger(ninos)) {
    return { valid: false, message: WHOLE_PEOPLE_MESSAGE };
  }

  if (ninos > HOUSEHOLD_FIELD_MAX) {
    return { valid: false, message: `El número de niños no puede superar ${HOUSEHOLD_FIELD_MAX}.` };
  }

  const numPersonas = adultos + ninos;

  if (adultos > numPersonas) {
    // Defensive: unreachable given adultos > 0 and ninos >= 0 above, kept in
    // case num_personas's derivation ever changes.
    return { valid: false, message: 'Los adultos no pueden superar el total de personas del hogar.' };
  }

  if (numPersonas > HOUSEHOLD_TOTAL_MAX) {
    return { valid: false, message: `El total de personas del hogar no puede superar ${HOUSEHOLD_TOTAL_MAX}.` };
  }

  return { valid: true, message: null };
}
