import type { SupabaseClient } from '@supabase/supabase-js';
import type { TodayDish } from './today-text';
import type { Database } from '@/lib/supabase/types';
import { getIsoWeek } from '@/lib/date/iso-week';
import { hoyEnMadrid } from '@/lib/date/madrid-date';

type DiaSemana = Database['public']['Enums']['dia_semana'];

// `Date#getUTCDay()` counts from Sunday.
const DIAS_DESDE_DOMINGO: readonly DiaSemana[] = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

/** The dishes of the person's menu for today in Madrid, minus the ones they discarded or removed. Reads with the service role, scoped to `userId`. */
export async function getTodayDishes(client: SupabaseClient<Database>, { userId, now = new Date() }: { userId: string, now?: Date }): Promise<TodayDish[]> {
  const fecha = hoyEnMadrid(now);
  // A date-only value at UTC midnight keeps ISO week and weekday in the same calendar day as Madrid's.
  const day = new Date(`${fecha}T00:00:00Z`);
  const semanaIso = getIsoWeek(day);
  const dia = DIAS_DESDE_DOMINGO[day.getUTCDay()];

  const { data, error } = await client
    .from('meal_plans')
    .select('meal_plan_recipes(dia, tipo_plato, estado, recipes(nombre))')
    .eq('user_id', userId)
    .eq('semana_iso', semanaIso);

  if (error) {
    throw new Error(`No se pudo leer el menú de hoy: ${error.message}`);
  }

  return (data ?? [])
    .flatMap(plan => plan.meal_plan_recipes)
    .filter(slot => slot.dia === dia && slot.estado !== 'descartada' && slot.estado !== 'excluida' && slot.recipes?.nombre)
    .map(slot => ({ tipo: slot.tipo_plato, nombre: slot.recipes!.nombre }));
}
