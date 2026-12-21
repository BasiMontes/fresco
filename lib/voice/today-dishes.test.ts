import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';
import { describe, expect, test } from 'bun:test';
import { getTodayDishes } from './today-dishes';

// FRESCO-1449 — which dishes count as "today": the weekday and ISO week in Madrid, only that person's plan, and
// not the slots they discarded or removed. Only the Supabase client is replaced.

interface Slot { dia: string, tipo_plato: string, estado: string, recipes: { nombre: string } | null }

function fakeClient(result: { data: unknown, error: { message: string } | null }) {
  const filters: Array<[string, unknown]> = [];
  // from().select().eq(user).eq(week): the first `.eq` hands the chain on, the second ends the query.
  const last = {
    eq: async (column: string, value: unknown) => {
      filters.push([column, value]);
      return result;
    },
  };
  const first = {
    eq: (column: string, value: unknown) => {
      filters.push([column, value]);
      return last;
    },
  };
  const client = { from: () => ({ select: () => first }) } as unknown as SupabaseClient<Database>;
  return { client, filters };
}

const slot = (dia: string, tipo_plato: string, nombre: string | null, estado = 'pendiente'): Slot => ({ dia, tipo_plato, estado, recipes: nombre ? { nombre } : null });

describe('getTodayDishes', () => {
  test('reads the plan of that person for the Madrid week, and keeps only today\'s live slots', async () => {
    const { client, filters } = fakeClient({
      data: [{ meal_plan_recipes: [
        slot('martes', 'comida', 'Lentejas'),
        slot('martes', 'cena', 'Tortilla', 'cocinada'),
        slot('martes', 'desayuno', 'Tostadas', 'descartada'),
        slot('martes', 'snack', 'Fruta', 'excluida'),
        slot('miercoles', 'comida', 'Paella'),
        slot('martes', 'cena', null),
      ] }],
      error: null,
    });

    const dishes = await getTodayDishes(client, { userId: 'user-1', now: new Date('2026-12-22T06:30:00Z') });

    expect(filters).toEqual([['user_id', 'user-1'], ['semana_iso', '2026-W52']]);
    expect(dishes).toEqual([{ tipo: 'comida', nombre: 'Lentejas' }, { tipo: 'cena', nombre: 'Tortilla' }]);
  });

  test('"today" is the Madrid day: 00:30 in Madrid is already the next day for a UTC clock', async () => {
    const { client, filters } = fakeClient({ data: [{ meal_plan_recipes: [slot('lunes', 'comida', 'Ayer'), slot('martes', 'comida', 'Hoy')] }], error: null });

    const dishes = await getTodayDishes(client, { userId: 'user-1', now: new Date('2026-12-21T23:30:00Z') });

    expect(filters[1]).toEqual(['semana_iso', '2026-W52']);
    expect(dishes).toEqual([{ tipo: 'comida', nombre: 'Hoy' }]);
  });

  test('a Sunday belongs to the ISO week that started the Monday before', async () => {
    const { client, filters } = fakeClient({ data: [], error: null });

    expect(await getTodayDishes(client, { userId: 'user-1', now: new Date('2026-12-27T10:00:00Z') })).toEqual([]);
    expect(filters[1]).toEqual(['semana_iso', '2026-W52']);
  });

  test('no plan for the week is no dishes', async () => {
    const { client } = fakeClient({ data: [], error: null });

    expect(await getTodayDishes(client, { userId: 'user-1' })).toEqual([]);
  });

  test('a read failure throws instead of pretending there is no menu', async () => {
    const { client } = fakeClient({ data: null, error: { message: 'boom' } });

    await expect(getTodayDishes(client, { userId: 'user-1' })).rejects.toThrow('No se pudo leer el menú de hoy: boom');
  });
});
