import { describe, expect, test } from 'bun:test';
import {
  DEFAULT_TIEMPO_COCINA,
  TIEMPO_COCINA_OPTIONS,
  TIEMPO_SIN_LIMITE_MIN,
  tiempoFromColumn,
  tiempoLabel,
  tiempoToColumns,
} from '@/lib/onboarding/cooking-time';

describe('tiempoToColumns (FRESCO-1385)', () => {
  test('the default writes the values the database columns already default to, so the menu does not change', () => {
    expect(tiempoToColumns(DEFAULT_TIEMPO_COCINA)).toEqual({ tiempo_max_semana_min: 30, tiempo_max_finde_min: 60 });
  });

  test('a short weekday keeps the one-hour weekend; a long weekday is its own weekend limit', () => {
    expect(tiempoToColumns('15')).toEqual({ tiempo_max_semana_min: 15, tiempo_max_finde_min: 60 });
    expect(tiempoToColumns('45')).toEqual({ tiempo_max_semana_min: 45, tiempo_max_finde_min: 60 });
  });

  test('"sin límite" writes a number above any recipe, because the columns are smallint with check > 0', () => {
    const columns = tiempoToColumns('sin_limite');
    expect(columns).toEqual({ tiempo_max_semana_min: TIEMPO_SIN_LIMITE_MIN, tiempo_max_finde_min: TIEMPO_SIN_LIMITE_MIN });
    expect(columns.tiempo_max_semana_min).toBeGreaterThan(170);
    expect(columns.tiempo_max_semana_min).toBeLessThan(32767);
  });

  test('the weekend limit is never below the weekday one', () => {
    for (const option of TIEMPO_COCINA_OPTIONS) {
      const { tiempo_max_semana_min: semana, tiempo_max_finde_min: finde } = tiempoToColumns(option.value);
      expect(finde).toBeGreaterThanOrEqual(semana);
    }
  });
});

describe('tiempoFromColumn (FRESCO-1385)', () => {
  test('every choice survives the round trip through the columns', () => {
    for (const option of TIEMPO_COCINA_OPTIONS) {
      expect(tiempoFromColumn(tiempoToColumns(option.value).tiempo_max_semana_min)).toBe(option.value);
    }
  });

  test('a value the app never writes rounds up to the next choice', () => {
    expect(tiempoFromColumn(5)).toBe('15');
    expect(tiempoFromColumn(20)).toBe('30');
    expect(tiempoFromColumn(40)).toBe('45');
    expect(tiempoFromColumn(60)).toBe('sin_limite');
  });

  test('a missing value is the default', () => {
    expect(tiempoFromColumn(null)).toBe(DEFAULT_TIEMPO_COCINA);
    expect(tiempoFromColumn(undefined)).toBe(DEFAULT_TIEMPO_COCINA);
    expect(tiempoFromColumn(Number.NaN)).toBe(DEFAULT_TIEMPO_COCINA);
  });
});

describe('tiempoLabel', () => {
  test('names each choice as the cards do', () => {
    expect(tiempoLabel('15')).toBe('15 min');
    expect(tiempoLabel('sin_limite')).toBe('Sin límite');
  });
});
