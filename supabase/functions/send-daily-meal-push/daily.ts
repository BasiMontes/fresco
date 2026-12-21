// FRESCO-1210: the pure parts of the daily meal push, kept apart from `index.ts` so they run in a unit test
// without the Deno server, the database or web-push.

import { getCurrentIsoWeek } from '../send-weekly-reengagement-push/iso-week.ts'

export type DiaSemana = 'lunes' | 'martes' | 'miercoles' | 'jueves' | 'viernes' | 'sabado' | 'domingo'

// Indexed by `Date.getUTCDay()`: Sunday is 0.
const DIAS: readonly DiaSemana[] = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']

export interface MadridDay {
  /** Calendar day in Europe/Madrid, `YYYY-MM-DD`. */
  fecha: string
  dia: DiaSemana
  /** ISO week of that calendar day, `YYYY-Www`. */
  semanaIso: string
}

/**
 * The calendar day it is in Spain at `now`. The cron fires in UTC at 07:00, which is 08:00 or 09:00 in
 * Madrid, so UTC and Madrid always agree on the date at that hour; the conversion is still explicit so a
 * hand-run at another hour (or a changed schedule) cannot name yesterday's or tomorrow's dishes.
 */
export function getMadridDay(now: Date = new Date()): MadridDay {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const get = (type: string) => Number(parts.find(part => part.type === type)?.value)
  const year = get('year')
  const month = get('month')
  const day = get('day')
  // Midnight UTC of the Madrid calendar day: the all-UTC frame `getCurrentIsoWeek` expects.
  const anchor = new Date(Date.UTC(year, month - 1, day))

  return {
    fecha: anchor.toISOString().slice(0, 10),
    dia: DIAS[anchor.getUTCDay()],
    semanaIso: getCurrentIsoWeek(anchor),
  }
}

export const DAILY_PUSH_TITLE = 'Tu menú de hoy'

/** "A", "A y B", "A, B y C": the dish names as one Spanish sentence fragment. */
function joinDishes(dishes: readonly string[]): string {
  if (dishes.length <= 1) return dishes.join('')
  return `${dishes.slice(0, -1).join(', ')} y ${dishes[dishes.length - 1]}`
}

/**
 * The notification body: "Hoy: tostadas con tomate, lentejas y tortilla". Null when there is nothing to
 * announce, which is the owner's rule: a day without dishes sends no push.
 */
export function buildDailyBody(dishes: readonly string[]): string | null {
  const names = dishes.map(name => name.trim()).filter(name => name.length > 0)
  if (names.length === 0) return null
  return `Hoy: ${joinDishes(names)}`
}
