import { describe, expect, test } from 'bun:test'
import { buildDailyBody, getMadridDay } from './daily.ts'

/**
 * FRESCO-1210 — the pure parts of the daily meal push: which calendar day it is in Spain, and the sentence
 * the notification shows.
 */
describe('getMadridDay', () => {
  test('07:00 UTC in winter is 08:00 in Madrid: the same calendar day', () => {
    expect(getMadridDay(new Date('2026-12-22T07:00:00Z'))).toEqual({ fecha: '2026-12-22', dia: 'martes', semanaIso: '2026-W52' })
  })

  test('07:00 UTC in summer is 09:00 in Madrid: still the same calendar day', () => {
    expect(getMadridDay(new Date('2026-07-15T07:00:00Z'))).toEqual({ fecha: '2026-07-15', dia: 'miercoles', semanaIso: '2026-W29' })
  })

  test('a run at 23:30 UTC in winter is already tomorrow in Madrid, so it names tomorrow', () => {
    expect(getMadridDay(new Date('2026-12-22T23:30:00Z'))).toMatchObject({ fecha: '2026-12-23', dia: 'miercoles' })
  })

  test('a run at 22:30 UTC in summer is already tomorrow in Madrid', () => {
    expect(getMadridDay(new Date('2026-07-15T22:30:00Z'))).toMatchObject({ fecha: '2026-07-16', dia: 'jueves' })
  })

  test('Sunday is domingo and still belongs to the ISO week that started on Monday', () => {
    expect(getMadridDay(new Date('2026-12-27T07:00:00Z'))).toEqual({ fecha: '2026-12-27', dia: 'domingo', semanaIso: '2026-W52' })
  })

  test('the ISO week crosses the year: 2027-01-01 is week 53 of 2026', () => {
    expect(getMadridDay(new Date('2027-01-01T07:00:00Z'))).toEqual({ fecha: '2027-01-01', dia: 'viernes', semanaIso: '2026-W53' })
  })

  test('every weekday maps to its Spanish name without accents', () => {
    const names = Array.from({ length: 7 }, (_, i) => getMadridDay(new Date(Date.UTC(2026, 11, 21 + i, 7))).dia)
    expect(names).toEqual(['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'])
  })
})

describe('buildDailyBody', () => {
  test('one dish', () => {
    expect(buildDailyBody(['Lentejas'])).toBe('Hoy: Lentejas')
  })

  test('two dishes are joined with "y"', () => {
    expect(buildDailyBody(['Tostadas', 'Lentejas'])).toBe('Hoy: Tostadas y Lentejas')
  })

  test('three dishes read as a list closed by "y"', () => {
    expect(buildDailyBody(['Tostadas con tomate', 'Lentejas', 'Tortilla'])).toBe('Hoy: Tostadas con tomate, Lentejas y Tortilla')
  })

  test('a day without dishes has nothing to say: null, so nothing is sent', () => {
    expect(buildDailyBody([])).toBeNull()
    expect(buildDailyBody(['  ', ''])).toBeNull()
  })

  test('blank names are dropped and the rest are trimmed', () => {
    expect(buildDailyBody([' Lentejas ', '', 'Tortilla'])).toBe('Hoy: Lentejas y Tortilla')
  })
})
