import type { OnboardingProfilePayload } from '@/lib/api/user-profile';
import { describe, expect, test } from 'bun:test';
import { summarizePreferences } from './preferences-summary';

function preferences(overrides: Partial<OnboardingProfilePayload> = {}): OnboardingProfilePayload {
  return {
    num_personas: 2,
    adultos: 2,
    ninos: 0,
    dieta_vegetariano: false,
    dieta_vegano: false,
    dieta_sin_gluten: false,
    dieta_sin_lactosa: false,
    dieta_sin_huevo: false,
    dieta_keto: false,
    dieta_halal: false,
    alergenos: [],
    ingredientes_odiados: [],
    cocinas_favoritas: [],
    ...overrides,
  };
}

describe('summarizePreferences (FRESCO-1070)', () => {
  test('says nothing is saved, never "no restrictions", when there is no diet and no allergen', () => {
    expect(summarizePreferences(preferences())).toBe('Sin dieta ni alérgenos guardados');
  });

  test('names a single diet', () => {
    expect(summarizePreferences(preferences({ dieta_vegetariano: true }))).toBe('Vegetariano');
  });

  test('counts the allergens, singular and plural', () => {
    expect(summarizePreferences(preferences({ alergenos: ['gluten'] }))).toBe('1 alérgeno');
    expect(summarizePreferences(preferences({ alergenos: ['gluten', 'huevo', 'soja'] }))).toBe('3 alérgenos');
  });

  test('joins diets and allergens', () => {
    expect(summarizePreferences(preferences({ dieta_vegano: true, alergenos: ['soja', 'sesamo'] }))).toBe('Vegano · 2 alérgenos');
  });

  // FRESCO-1415: the household card is on the sub-page, so the row names the household, but only a saved one.
  describe('the household (FRESCO-1415)', () => {
    const known = { householdKnown: true };

    test('is left out unless the profile was really read', () => {
      expect(summarizePreferences(preferences({ adultos: 3, ninos: 1 }))).toBe('Sin dieta ni alérgenos guardados');
      expect(summarizePreferences(preferences({ adultos: 3, ninos: 1 }), { householdKnown: false })).toBe('Sin dieta ni alérgenos guardados');
    });

    test('comes first, with the empty-diet sentence when nothing else is saved', () => {
      expect(summarizePreferences(preferences(), known)).toBe('Hogar: 2 adultos · Sin dieta ni alérgenos guardados');
    });

    test('says one adult and counts the children, singular and plural', () => {
      expect(summarizePreferences(preferences({ adultos: 1 }), known)).toBe('Hogar: 1 adulto · Sin dieta ni alérgenos guardados');
      expect(summarizePreferences(preferences({ adultos: 2, ninos: 1 }), known)).toBe('Hogar: 2 adultos y 1 niño · Sin dieta ni alérgenos guardados');
      expect(summarizePreferences(preferences({ adultos: 2, ninos: 3 }), known)).toBe('Hogar: 2 adultos y 3 niños · Sin dieta ni alérgenos guardados');
    });

    test('goes before the diets and the allergens', () => {
      expect(summarizePreferences(preferences({ dieta_vegano: true, alergenos: ['soja', 'sesamo'] }), known)).toBe('Hogar: 2 adultos · Vegano · 2 alérgenos');
    });
  });

  test('names two diets and folds the rest into a count', () => {
    expect(summarizePreferences(preferences({ dieta_vegetariano: true, dieta_sin_gluten: true }))).toBe('Vegetariano, Sin gluten');
    expect(summarizePreferences(preferences({ dieta_vegetariano: true, dieta_sin_gluten: true, dieta_keto: true, dieta_halal: true }))).toBe('Vegetariano, Sin gluten +2');
  });
});
