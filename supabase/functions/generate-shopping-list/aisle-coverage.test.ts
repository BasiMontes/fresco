import { describe, expect, test } from 'bun:test'
import { normalizeNombre } from '../_shared/normalize.ts'
import { OTROS_A_PROPOSITO, pasilloFor } from './aisle-pricing.ts'
import { CATALOG_INGREDIENT_UNITS } from './catalog-units.fixture.ts'

// Names the active catalog carried on 2026-11-30 that the 2026-10-19 snapshot lacks.
const ADDED_SINCE_SNAPSHOT = [
  'alcaparras', 'crema de limón', 'habas', 'levadura química', 'mango', 'nachos sin gluten',
  'pan sin gluten', 'placas de canelones', 'plátano macho', 'ricotta', 'sémola de trigo', 'tamari sin gluten',
]

const catalogNames = [...new Set([...CATALOG_INGREDIENT_UNITS.map(([nombre]) => nombre), ...ADDED_SINCE_SNAPSHOT].map(normalizeNombre))]

describe('aisle coverage of the catalog (FRESCO-1334)', () => {
  test('every catalog ingredient has an aisle, unless "Otros" was chosen for it', () => {
    const unmapped = catalogNames.filter(nombre => pasilloFor(nombre) === 'Otros' && !OTROS_A_PROPOSITO.has(nombre))

    expect(unmapped).toEqual([])
  })

  test('the names left in "Otros" on purpose have no aisle of their own', () => {
    expect([...OTROS_A_PROPOSITO].filter(nombre => pasilloFor(nombre) !== 'Otros')).toEqual([])
  })

  test.each([
    ['queso gruyere', 'Lácteos y huevos'],
    ['perejil', 'Frutas y verduras'],
    ['boquerones', 'Pescados y mariscos'],
    ['solomillo de ternera', 'Carnes y aves'],
    ['harina', 'Pasta/arroz/legumbres'],
    ['masa filo', 'Pan y bollería'],
    ['membrillo', 'Conservas y salsas'],
    ['tamari sin gluten', 'Aceites/vinagres/condimentos'],
    ['cerveza', 'Bebidas'],
  ])('%s goes to %s', (nombre, pasillo) => {
    expect(pasilloFor(nombre)).toBe(pasillo as ReturnType<typeof pasilloFor>)
  })
})
