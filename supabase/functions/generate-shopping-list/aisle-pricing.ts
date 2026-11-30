// Deterministic aisle classification + cost estimate — replaces the Gemini
// call this function used to make (prompt.ts, now deleted). Ingredient names
// are a controlled vocabulary (the recipe generator's own ingredient list,
// not free user text), so a static ingredient -> pasillo/price map is a
// reliable, zero-cost substitute. FR-4.2's fixed 13-pasillo vocabulary and
// FR-4.3's unit vocabulary carry over unchanged from the old prompt.
//
// Prices are rough Spanish-supermarket estimates, same "mejor esfuerzo,
// nunca exacto" framing the old Gemini prompt used — not sourced from real
// price data, since none exists in this DB.

import type { IngredienteConsolidado } from './types.ts'
import type { ShoppingListItem, ShoppingListPasillo } from '../../../api/schemas/shopping-list.types.ts'
import { normalizeNombre } from '../_shared/normalize.ts'
import { aGramos, PIEZAS } from './unit-conversions.ts'

export const PASILLOS = [
  'Frutas y verduras',
  'Carnes y aves',
  'Pescados y mariscos',
  'Charcutería y embutidos',
  'Lácteos y huevos',
  'Pan y bollería',
  'Pasta/arroz/legumbres',
  'Conservas y salsas',
  'Aceites/vinagres/condimentos',
  'Congelados',
  'Bebidas',
  'Higiene y limpieza',
  'Otros',
] as const

const INGREDIENT_AISLE: Record<string, (typeof PASILLOS)[number]> = {
  // Frutas y verduras
  aguacate: 'Frutas y verduras',
  'aji amarillo': 'Frutas y verduras',
  ajo: 'Frutas y verduras',
  albahaca: 'Frutas y verduras',
  alcachofas: 'Frutas y verduras',
  apio: 'Frutas y verduras',
  berenjena: 'Frutas y verduras',
  boniato: 'Frutas y verduras',
  brocoli: 'Frutas y verduras',
  'brotes de soja': 'Frutas y verduras',
  calabacin: 'Frutas y verduras',
  calabaza: 'Frutas y verduras',
  cebolla: 'Frutas y verduras',
  cebolleta: 'Frutas y verduras',
  champinones: 'Frutas y verduras',
  cilantro: 'Frutas y verduras',
  'coles de bruselas': 'Frutas y verduras',
  coliflor: 'Frutas y verduras',
  eneldo: 'Frutas y verduras',
  esparragos: 'Frutas y verduras',
  'esparragos trigueros': 'Frutas y verduras',
  espinacas: 'Frutas y verduras',
  fresas: 'Frutas y verduras',
  'frutos rojos': 'Frutas y verduras',
  guisantes: 'Frutas y verduras',
  jengibre: 'Frutas y verduras',
  'judias verdes': 'Frutas y verduras',
  kale: 'Frutas y verduras',
  lechuga: 'Frutas y verduras',
  'lechuga romana': 'Frutas y verduras',
  lima: 'Frutas y verduras',
  limon: 'Frutas y verduras',
  manzana: 'Frutas y verduras',
  melon: 'Frutas y verduras',
  menta: 'Frutas y verduras',
  patata: 'Frutas y verduras',
  pepino: 'Frutas y verduras',
  pera: 'Frutas y verduras',
  pimiento: 'Frutas y verduras',
  'pimiento rojo': 'Frutas y verduras',
  'pimiento verde': 'Frutas y verduras',
  platano: 'Frutas y verduras',
  portobello: 'Frutas y verduras',
  puerro: 'Frutas y verduras',
  repollo: 'Frutas y verduras',
  rucula: 'Frutas y verduras',
  setas: 'Frutas y verduras',
  'setas shiitake': 'Frutas y verduras',
  tomate: 'Frutas y verduras',
  'tomates cherry': 'Frutas y verduras',
  uvas: 'Frutas y verduras',
  zanahoria: 'Frutas y verduras',
  ajetes: 'Frutas y verduras',
  arandanos: 'Frutas y verduras',
  berza: 'Frutas y verduras',
  'cebolla morada': 'Frutas y verduras',
  cebollino: 'Frutas y verduras',
  coco: 'Frutas y verduras',
  espinaca: 'Frutas y verduras',
  fresa: 'Frutas y verduras',
  grelos: 'Frutas y verduras',
  habas: 'Frutas y verduras',
  'judia verde': 'Frutas y verduras',
  mango: 'Frutas y verduras',
  naranja: 'Frutas y verduras',
  perejil: 'Frutas y verduras',
  'pimiento choricero': 'Frutas y verduras',
  pina: 'Frutas y verduras',
  'platano macho': 'Frutas y verduras',
  remolacha: 'Frutas y verduras',
  'tomate cherry': 'Frutas y verduras',

  // Carnes y aves
  'carne picada': 'Carnes y aves',
  'carne picada de ternera': 'Carnes y aves',
  'carne picada mixta': 'Carnes y aves',
  'carrilleras de cerdo': 'Carnes y aves',
  codornices: 'Carnes y aves',
  conejo: 'Carnes y aves',
  cordero: 'Carnes y aves',
  'costillas de cerdo': 'Carnes y aves',
  higado: 'Carnes y aves',
  'lomo de cerdo': 'Carnes y aves',
  'magro de cerdo': 'Carnes y aves',
  morcillo: 'Carnes y aves',
  'muslos de pollo': 'Carnes y aves',
  pavo: 'Carnes y aves',
  'pechuga de pavo': 'Carnes y aves',
  'pechuga de pollo': 'Carnes y aves',
  pollo: 'Carnes y aves',
  'pollo troceado': 'Carnes y aves',
  'rabo de toro': 'Carnes y aves',
  'secreto iberico': 'Carnes y aves',
  ternera: 'Carnes y aves',
  'ternera para guisar': 'Carnes y aves',
  'ternera picada': 'Carnes y aves',
  callos: 'Carnes y aves',
  carne: 'Carnes y aves',
  pato: 'Carnes y aves',
  'solomillo de ternera': 'Carnes y aves',

  // Pescados y mariscos
  atun: 'Pescados y mariscos',
  bacalao: 'Pescados y mariscos',
  'bacalao desalado': 'Pescados y mariscos',
  bonito: 'Pescados y mariscos',
  calamares: 'Pescados y mariscos',
  dorada: 'Pescados y mariscos',
  gambas: 'Pescados y mariscos',
  langostinos: 'Pescados y mariscos',
  mejillones: 'Pescados y mariscos',
  merluza: 'Pescados y mariscos',
  rape: 'Pescados y mariscos',
  salmon: 'Pescados y mariscos',
  'salmon ahumado': 'Pescados y mariscos',
  almejas: 'Pescados y mariscos',
  boquerones: 'Pescados y mariscos',
  calamar: 'Pescados y mariscos',
  corvina: 'Pescados y mariscos',
  'pescado blanco': 'Pescados y mariscos',
  pulpo: 'Pescados y mariscos',
  sardinas: 'Pescados y mariscos',

  // Charcutería y embutidos
  chorizo: 'Charcutería y embutidos',
  jamon: 'Charcutería y embutidos',
  'jamon cocido': 'Charcutería y embutidos',
  'jamon iberico': 'Charcutería y embutidos',
  'jamon serrano': 'Charcutería y embutidos',
  morcilla: 'Charcutería y embutidos',
  panceta: 'Charcutería y embutidos',
  tocino: 'Charcutería y embutidos',

  // Lácteos y huevos
  'clara de huevo': 'Lácteos y huevos',
  huevo: 'Lácteos y huevos',
  'leche de almendra': 'Lácteos y huevos',
  leche: 'Lácteos y huevos',
  nata: 'Lácteos y huevos',
  parmesano: 'Lácteos y huevos',
  queso: 'Lácteos y huevos',
  'queso crema': 'Lácteos y huevos',
  'queso feta': 'Lácteos y huevos',
  'queso fresco': 'Lácteos y huevos',
  'queso mozzarella': 'Lácteos y huevos',
  'queso parmesano': 'Lácteos y huevos',
  'queso rallado': 'Lácteos y huevos',
  skyr: 'Lácteos y huevos',
  yogur: 'Lácteos y huevos',
  'yogur griego': 'Lácteos y huevos',
  'yogur natural': 'Lácteos y huevos',
  'bebida de almendra': 'Lácteos y huevos',
  burrata: 'Lácteos y huevos',
  mantequilla: 'Lácteos y huevos',
  mozzarella: 'Lácteos y huevos',
  'queso azul': 'Lácteos y huevos',
  'queso de cabra': 'Lácteos y huevos',
  'queso gruyere': 'Lácteos y huevos',
  'queso pecorino': 'Lácteos y huevos',
  ricotta: 'Lácteos y huevos',

  // Pan y bollería
  gofres: 'Pan y bollería',
  pan: 'Pan y bollería',
  'pan de centeno': 'Pan y bollería',
  'pan integral': 'Pan y bollería',
  'pan rallado': 'Pan y bollería',
  picatostes: 'Pan y bollería',
  'tortilla de maiz': 'Pan y bollería',
  'tortilla de trigo': 'Pan y bollería',
  tortitas: 'Pan y bollería',
  croissant: 'Pan y bollería',
  galleta: 'Pan y bollería',
  masa: 'Pan y bollería',
  'masa de empanada': 'Pan y bollería',
  'masa filo': 'Pan y bollería',
  'pan sin gluten': 'Pan y bollería',

  // Pasta/arroz/legumbres (also the dry-pantry bucket: nuts, seeds, grains, plant proteins)
  almendras: 'Pasta/arroz/legumbres',
  alubias: 'Pasta/arroz/legumbres',
  'alubias blancas': 'Pasta/arroz/legumbres',
  'alubias negras': 'Pasta/arroz/legumbres',
  'alubias rojas': 'Pasta/arroz/legumbres',
  arroz: 'Pasta/arroz/legumbres',
  'arroz redondo': 'Pasta/arroz/legumbres',
  avena: 'Pasta/arroz/legumbres',
  cacahuetes: 'Pasta/arroz/legumbres',
  'coco rallado': 'Pasta/arroz/legumbres',
  edamame: 'Congelados',
  espaguetis: 'Pasta/arroz/legumbres',
  fabes: 'Pasta/arroz/legumbres',
  fideos: 'Pasta/arroz/legumbres',
  'fideos de arroz': 'Pasta/arroz/legumbres',
  'fideos para fideua': 'Pasta/arroz/legumbres',
  frijoles: 'Pasta/arroz/legumbres',
  'frijoles pintos': 'Pasta/arroz/legumbres',
  'frutos secos': 'Pasta/arroz/legumbres',
  garbanzos: 'Pasta/arroz/legumbres',
  'garbanzos cocidos': 'Pasta/arroz/legumbres',
  granola: 'Pasta/arroz/legumbres',
  'harina de trigo': 'Pasta/arroz/legumbres',
  judiones: 'Pasta/arroz/legumbres',
  lentejas: 'Pasta/arroz/legumbres',
  'lentejas pardinas': 'Pasta/arroz/legumbres',
  nueces: 'Pasta/arroz/legumbres',
  pasta: 'Pasta/arroz/legumbres',
  pochas: 'Pasta/arroz/legumbres',
  quinoa: 'Pasta/arroz/legumbres',
  seitan: 'Pasta/arroz/legumbres',
  'semillas de calabaza': 'Pasta/arroz/legumbres',
  'semillas de chia': 'Pasta/arroz/legumbres',
  'semillas de girasol': 'Pasta/arroz/legumbres',
  'semillas de lino': 'Pasta/arroz/legumbres',
  tempeh: 'Pasta/arroz/legumbres',
  tofu: 'Pasta/arroz/legumbres',
  cuscus: 'Pasta/arroz/legumbres',
  'fideos ramen': 'Pasta/arroz/legumbres',
  harina: 'Pasta/arroz/legumbres',
  'harina de maiz': 'Pasta/arroz/legumbres',
  'harina integral': 'Pasta/arroz/legumbres',
  judias: 'Pasta/arroz/legumbres',
  'judias pintas': 'Pasta/arroz/legumbres',
  lasana: 'Pasta/arroz/legumbres',
  'papel de arroz': 'Pasta/arroz/legumbres',
  pasas: 'Pasta/arroz/legumbres',
  'pasta integral': 'Pasta/arroz/legumbres',
  'placas de canelones': 'Pasta/arroz/legumbres',
  'pure de patata': 'Pasta/arroz/legumbres',
  'semola de trigo': 'Pasta/arroz/legumbres',
  tortellini: 'Pasta/arroz/legumbres',

  // Conservas y salsas
  aceitunas: 'Conservas y salsas',
  algas: 'Conservas y salsas',
  anchoas: 'Conservas y salsas',
  'atun en lata': 'Conservas y salsas',
  caldo: 'Conservas y salsas',
  'caldo de carne': 'Conservas y salsas',
  'caldo de pollo': 'Conservas y salsas',
  'caldo de verduras': 'Conservas y salsas',
  hummus: 'Conservas y salsas',
  'leche de coco': 'Conservas y salsas',
  'maiz blanco': 'Conservas y salsas',
  miso: 'Conservas y salsas',
  'tomate triturado': 'Conservas y salsas',
  alcaparras: 'Conservas y salsas',
  'alga nori': 'Conservas y salsas',
  'alga wakame': 'Conservas y salsas',
  bechamel: 'Conservas y salsas',
  'crema de limon': 'Conservas y salsas',
  'crema pastelera': 'Conservas y salsas',
  maiz: 'Conservas y salsas',
  mayonesa: 'Conservas y salsas',
  membrillo: 'Conservas y salsas',
  pesto: 'Conservas y salsas',
  pisto: 'Conservas y salsas',
  'salsa barbacoa': 'Conservas y salsas',
  'salsa teriyaki': 'Conservas y salsas',
  'salsa verde': 'Conservas y salsas',
  'tinta de calamar': 'Conservas y salsas',

  // Aceites/vinagres/condimentos
  'aceite de oliva': 'Aceites/vinagres/condimentos',
  azafran: 'Aceites/vinagres/condimentos',
  canela: 'Aceites/vinagres/condimentos',
  comino: 'Aceites/vinagres/condimentos',
  laurel: 'Aceites/vinagres/condimentos',
  'levadura nutricional': 'Aceites/vinagres/condimentos',
  miel: 'Aceites/vinagres/condimentos',
  oregano: 'Aceites/vinagres/condimentos',
  'pimenton dulce': 'Aceites/vinagres/condimentos',
  'pimenton picante': 'Aceites/vinagres/condimentos',
  romero: 'Aceites/vinagres/condimentos',
  sal: 'Aceites/vinagres/condimentos',
  'salsa de soja': 'Aceites/vinagres/condimentos',
  sesamo: 'Aceites/vinagres/condimentos',
  tahini: 'Aceites/vinagres/condimentos',
  tamari: 'Aceites/vinagres/condimentos',
  tomillo: 'Aceites/vinagres/condimentos',
  azucar: 'Aceites/vinagres/condimentos',
  cacao: 'Aceites/vinagres/condimentos',
  'curry en polvo': 'Aceites/vinagres/condimentos',
  'especias tikka': 'Aceites/vinagres/condimentos',
  'levadura quimica': 'Aceites/vinagres/condimentos',
  pimenton: 'Aceites/vinagres/condimentos',
  pimienta: 'Aceites/vinagres/condimentos',
  'tamari sin gluten': 'Aceites/vinagres/condimentos',
  vainilla: 'Aceites/vinagres/condimentos',
  vinagre: 'Aceites/vinagres/condimentos',

  // Bebidas
  'vino blanco': 'Bebidas',
  'vino tinto': 'Bebidas',
  cerveza: 'Bebidas',
}

/** Names that stay in "Otros" by decision: none of the aisles sells them (FRESCO-1334). */
export const OTROS_A_PROPOSITO: ReadonlySet<string> = new Set(['nachos', 'nachos sin gluten'])

/** Price per single unit of the ingredient's own unidad (not a generic per-unidad-type default) — used before the generic fallback. */
export const PRICE_OVERRIDE: Record<string, number> = {
  cebolla: 0.3,
  ajo: 0.03,
  tomate: 0.003,
  'pimiento rojo': 0.6,
  'pimiento verde': 0.6,
  zanahoria: 0.15,
  patata: 0.0025,
  berenjena: 0.8,
  espinacas: 0.012,
  lechuga: 0.9,
  'pechuga de pollo': 0.009,
  'ternera picada': 0.011,
  'lomo de cerdo': 0.008,
  chorizo: 0.014,
  merluza: 0.016,
  gambas: 0.022,
  huevo: 0.25,
  leche: 0.0011,
  'queso rallado': 0.014,
  'queso fresco': 0.01,
  yogur: 0.35,
  pasta: 0.0018,
  arroz: 0.0016,
  lentejas: 0.0028,
  garbanzos: 0.0026,
  alubias: 0.0028,
  'tomate triturado': 0.0022,
  'caldo de pollo': 0.003,
  'caldo de verduras': 0.003,
  'aceite de oliva': 0.009,
  sal: 0.002,
  comino: 0.02,
  pan: 0.12,
  'pan rallado': 0.005,
  // Higher-value items — priced per gram/ml, matching the real unit
  // consolidator.ts's BASE_QUANTITIES now assigns them (full ingredient
  // coverage as of this pass), NOT a flat per-instance price. A flat
  // per-instance price here multiplied by a real 400-1000g quantity is
  // exactly the bug this comment exists to warn against re-introducing.
  salmon: 0.019,
  'salmon ahumado': 0.035,
  bacalao: 0.015,
  'bacalao desalado': 0.015,
  langostinos: 0.018,
  mejillones: 0.004,
  calamares: 0.012,
  jamon: 0.018,
  'jamon iberico': 0.045,
  'jamon serrano': 0.018,
  'jamon cocido': 0.01,
  'queso parmesano': 0.025,
  parmesano: 0.025,
  'queso mozzarella': 0.01,
  'queso feta': 0.012,
  'queso crema': 0.008,
  ternera: 0.012,
  'ternera para guisar': 0.012,
  cordero: 0.014,
  conejo: 0.007,
  pavo: 0.008,
  'pechuga de pavo': 0.008,
  pollo: 0.005,
  'pollo troceado': 0.005,
  'muslos de pollo': 0.004,
  setas: 0.006,
  'setas shiitake': 0.01,
  almendras: 0.012,
  nueces: 0.01,
  cacahuetes: 0.006,
  'frutos secos': 0.01,
  quinoa: 0.006,
  tofu: 0.008,
  tempeh: 0.01,
  seitan: 0.01,
  'vino blanco': 0.007,
  'vino tinto': 0.007,
  // A8-LOGIC-02: piece-counted items the generic 0,80 EUR/unit fallback mis-priced (priced per piece, see PRICED_PER).
  'tomates cherry': 0.12,
  'clara de huevo': 0.15,
  'papel de arroz': 0.15,
  'tortilla de maiz': 0.19,
  anchoas: 0.25,
  dorada: 3.5,
  codornices: 1.5,
  limon: 0.3,
  lima: 0.35,
  pimiento: 0.6,
}

/** Fallback when an ingredient has no PRICE_OVERRIDE entry — keyed by unidad, not by ingredient. */
const PRICE_PER_UNIT_TYPE: Record<string, number> = {
  unidades: 0.8,
  g: 0.006,
  kg: 6,
  ml: 0.004,
  l: 4,
  latas: 1.4,
  botes: 2,
  rebanadas: 0.12,
  dientes: 0.04,
  cucharadas: 0.08,
}

const COSTE_MARGEN = 0.15 // +/- 15% band around the point estimate — "mejor esfuerzo", never exact

/** Exported for `get-shopping-list-suggestions` — same classification a consolidated item gets, for a single not-yet-consolidated ingredient. */
export function pasilloFor(nombreNormalizado: string): (typeof PASILLOS)[number] {
  return INGREDIENT_AISLE[nombreNormalizado] ?? 'Otros'
}

/**
 * The unit each `PRICE_OVERRIDE` entry is written in (FRESCO-1009, A7-LOGIC-01). The table used to
 * assume one unit per ingredient and apply it whatever unit the line carried, so a 500 g yogur line
 * cost 500 x the price of ONE yogur (175 EUR). Everything not listed here is priced per gram.
 */
const PRICED_PER: Record<string, string> = {
  cebolla: 'unidades',
  ajo: 'dientes',
  'pimiento rojo': 'unidades',
  'pimiento verde': 'unidades',
  zanahoria: 'unidades',
  berenjena: 'unidades',
  lechuga: 'unidades',
  huevo: 'unidades',
  yogur: 'unidades',
  pan: 'rebanadas',
  leche: 'ml',
  'caldo de pollo': 'ml',
  'caldo de verduras': 'ml',
  'aceite de oliva': 'ml',
  'vino blanco': 'ml',
  'vino tinto': 'ml',
  'tomates cherry': 'unidades',
  'clara de huevo': 'unidades',
  'papel de arroz': 'unidades',
  'tortilla de maiz': 'unidades',
  anchoas: 'unidades',
  dorada: 'unidades',
  codornices: 'unidades',
  limon: 'unidades',
  lima: 'unidades',
  pimiento: 'unidades',
}

/** The line as an amount of `pricedIn`, or `null` when no honest conversion exists. */
function cantidadEn(nombre: string, pricedIn: string, unidad: string, cantidad: number): number | null {
  if (unidad === pricedIn) return cantidad
  if ((pricedIn === 'g' && unidad === 'kg') || (pricedIn === 'ml' && unidad === 'l')) return cantidad * 1000
  // Liquids are priced per ml and a few are recorded in g (and the other way round): ~1 g per ml.
  if ((pricedIn === 'ml' && unidad === 'g') || (pricedIn === 'g' && unidad === 'ml')) return cantidad
  if (pricedIn === 'ml' && unidad === 'kg') return cantidad * 1000

  const gramos = aGramos(nombre, cantidad, unidad)
  if (gramos === null) return null
  if (pricedIn === 'g') return gramos
  const pieza = PIEZAS[nombre]
  return pieza ? gramos / pieza.gramosPorPieza : null
}

/**
 * Price of a consolidated line. An ingredient with a `PRICE_OVERRIDE` is priced in the unit that
 * entry is written in, converting the line into it (kg/l to g/ml, grams to pieces and back through
 * the weight of one piece). When the line cannot be converted, or the ingredient has no override,
 * the generic per-unit fallback applies: it is keyed by the line's own unit, so it is never off by
 * a factor of the unit.
 */
export function precioItem(nombreNormalizado: string, unidad: string, cantidad: number): number {
  const override = PRICE_OVERRIDE[nombreNormalizado]
  if (override !== undefined) {
    const enSuUnidad = cantidadEn(nombreNormalizado, PRICED_PER[nombreNormalizado] ?? 'g', unidad, cantidad)
    if (enSuUnidad !== null) return override * enSuUnidad
  }
  return (PRICE_PER_UNIT_TYPE[unidad] ?? PRICE_PER_UNIT_TYPE.unidades) * cantidad
}

/** Exported for `get-shopping-list-suggestions` — same pricing a consolidated item gets, for a single not-yet-consolidated ingredient. Price of ONE `unidad`. */
export function precioUnitario(nombreNormalizado: string, unidad: string): number {
  return precioItem(nombreNormalizado, unidad, 1)
}

export interface ClassifiedShoppingList {
  pasillos: ShoppingListPasillo[]
  resumen: {
    total_items: number
    coste_estimado_min: number
    coste_estimado_max: number
    moneda: 'EUR'
  }
}

/**
 * Deterministic replacement for the old Gemini classification call —
 * assigns each already-consolidated ingredient to one of the 13 fixed
 * pasillos (FR-4.2), sorts alphabetically within each, and estimates a
 * coste range from the static price table above.
 */
export function classifyShoppingList(ingredientes: IngredienteConsolidado[]): ClassifiedShoppingList {
  const porPasillo = new Map<(typeof PASILLOS)[number], ShoppingListItem[]>()
  let costeTotal = 0

  for (const ingrediente of ingredientes) {
    const nombreNormalizado = normalizeNombre(ingrediente.nombre)
    const pasillo = pasilloFor(nombreNormalizado)
    const precioLinea = precioItem(nombreNormalizado, ingrediente.unidad, ingrediente.cantidad)
    const item: ShoppingListItem = {
      nombre: ingrediente.nombre,
      cantidad: ingrediente.cantidad,
      unidad: ingrediente.unidad,
      comprado: false,
      precio_estimado: Math.round(precioLinea * 100) / 100,
      usos: ingrediente.usos,
    }

    if (!porPasillo.has(pasillo)) porPasillo.set(pasillo, [])
    porPasillo.get(pasillo)!.push(item)

    costeTotal += precioLinea
  }

  const pasillos: ShoppingListPasillo[] = PASILLOS
    .map((nombre, index) => ({
      nombre,
      orden: index + 1,
      items: (porPasillo.get(nombre) ?? []).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    }))
    .filter(pasillo => pasillo.items.length > 0)

  return {
    pasillos,
    resumen: {
      total_items: ingredientes.length,
      coste_estimado_min: Math.round(costeTotal * (1 - COSTE_MARGEN) * 100) / 100,
      coste_estimado_max: Math.round(costeTotal * (1 + COSTE_MARGEN) * 100) / 100,
      moneda: 'EUR',
    },
  }
}
