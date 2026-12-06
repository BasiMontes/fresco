import { describe, expect, test } from 'bun:test';
import { householdServings as functionServings } from '@/supabase/functions/_shared/household-servings';
import { householdServings } from './household-servings';

// QAFRESCO-35: a child (under 12) counts as 0.7 of an adult serving.
describe('householdServings', () => {
  test('counts every adult as one and every child as 0.7', () => {
    expect(householdServings({ num_personas: 2, adultos: 2, ninos: 0 })).toBe(2);
    expect(householdServings({ num_personas: 4, adultos: 2, ninos: 2 })).toBe(3.4);
    expect(householdServings({ num_personas: 10, adultos: 1, ninos: 9 })).toBe(7.3);
  });

  test('gives whole results without a floating point tail', () => {
    expect(householdServings({ num_personas: 10, adultos: 3, ninos: 7 })).toBe(7.9);
    expect(householdServings({ num_personas: 4, adultos: 1, ninos: 3 })).toBe(3.1);
  });

  test('falls back to the head count when the breakdown cannot be used', () => {
    expect(householdServings({ num_personas: 4, adultos: null, ninos: 2 })).toBe(4);
    expect(householdServings({ num_personas: 4, adultos: 2 })).toBe(4);
    expect(householdServings({ num_personas: 3, adultos: 0, ninos: 3 })).toBe(3);
    expect(householdServings({ num_personas: 3, adultos: 2, ninos: -1 })).toBe(3);
  });

  test('defaults to 2 without a profile and stays between 1 and 10', () => {
    expect(householdServings(null)).toBe(2);
    expect(householdServings(undefined)).toBe(2);
    expect(householdServings({})).toBe(2);
    expect(householdServings({ num_personas: 500 })).toBe(10);
    expect(householdServings({ num_personas: 0 })).toBe(1);
    expect(householdServings({ num_personas: 2, adultos: 40, ninos: 0 })).toBe(10);
  });

  test('the app and the shopping list function agree on every household of 1 to 10 people', () => {
    for (let adultos = 0; adultos <= 10; adultos++) {
      for (let ninos = 0; adultos + ninos <= 10; ninos++) {
        const profile = { num_personas: adultos + ninos, adultos, ninos };
        expect(functionServings(profile)).toBe(householdServings(profile));
      }
    }
  });

  // FRESCO-1360 (review of #1133): the loop above never goes past 10 people and always has `num_personas`, so the
  // maximum, the minimum and the default were never compared. Changing one of them in only one copy kept it green.
  test('the two copies also agree where the limits and the default apply', () => {
    const profiles = [
      null,
      undefined,
      {},
      { num_personas: null },
      { num_personas: 500 },
      { num_personas: 0 },
      { num_personas: -3 },
      { num_personas: 2, adultos: 40, ninos: 0 },
      { num_personas: 2, adultos: 40, ninos: 40 },
      { num_personas: 4, adultos: null, ninos: 2 },
      { num_personas: 3, adultos: 2, ninos: -1 },
      { adultos: 1, ninos: 0 },
    ];

    for (const profile of profiles) {
      expect(functionServings(profile), JSON.stringify(profile)).toBe(householdServings(profile));
    }

    // The list must keep reaching all three limits, or a change to the profiles could quietly stop covering one.
    const reached = new Set(profiles.map(profile => householdServings(profile)));
    expect(reached.has(2), 'the default').toBe(true);
    expect(reached.has(10), 'the maximum').toBe(true);
    expect(reached.has(1), 'the minimum').toBe(true);
  });
});
