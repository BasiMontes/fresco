import type { MenuGrid } from '@/lib/calendar/apply-slot-swap';
import { afterAll, beforeAll, describe, expect, setSystemTime, test } from 'bun:test';
import { CONSUM_CATALOG_FECHA } from '@/lib/grocery/consum-catalog.generated';
import { costeSemanalEstimado } from '@/lib/grocery/weekly-cost';
import { refreshBudgetWarning } from './refresh-budget-warning';

beforeAll(() => setSystemTime(new Date(CONSUM_CATALOG_FECHA)));
afterAll(() => setSystemTime());

const EMPTY_DAY = { desayuno: null, comida: null, cena: null };
const RECIPE = { id: 'r1', nombre: 'Plato', ingredientes_principales: ['leche', 'aceite de oliva', 'arroz'], meta: { raciones: 1 } };
const MENU = Object.fromEntries(
  ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']
    .map(dia => [dia, { ...EMPTY_DAY, comida: RECIPE }]),
) as unknown as MenuGrid;

function costFor(household: { num_personas: number, adultos: number, ninos: number }): number | undefined {
  return refreshBudgetWarning(null as never, {
    semanaIso: '9999-W01',
    plan: { mealPlanId: 'mp_1', menu: MENU, advertencias: [] },
    userId: undefined,
    dietaryPreferences: household as never,
    presupuestoSemanaEuros: null,
  }).costeEstimado;
}

describe('refreshBudgetWarning household size (QAFRESCO-35)', () => {
  test('prices the menu for the adult servings of the household, not its head count', () => {
    const family = costFor({ num_personas: 10, adultos: 1, ninos: 9 });

    expect(family).toBe(costeSemanalEstimado(MENU, { numPersonas: 7.3 }));
    expect(family).toBeLessThan(costFor({ num_personas: 10, adultos: 10, ninos: 0 })!);
  });
});
