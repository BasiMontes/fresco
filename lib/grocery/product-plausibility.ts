import { normalizeNombre } from '../text/normalize-nombre.ts';

/**
 * FRESCO-785 — is this supermarket product a plausible buy for this ingredient?
 *
 * Shared by both catalog generators and the runtime matcher, so a product the
 * generators would never pick is never picked by the matcher either. Pure, no
 * I/O. Two guards, both diet-independent:
 *
 * 1. Category exclusion: pastry, bakery, cold cuts and smoked products are not
 *    the ingredient, unless the ingredient itself asks for them.
 * 2. Species guard: a generic meat ingredient ("carne picada") must not resolve
 *    to a product naming one species ("cerdo") or a species mix it never named.
 *    This is what keeps a Halal shopper off pork without reading their profile.
 *
 * When this rejects every candidate the ingredient has no link and no price:
 * "no reliable match" shows nothing, never a wrong product.
 */

interface CategoryExclusion {
  /** Normalized whole-word tokens that mark the excluded category in a product name. */
  tokens: readonly string[]
  /** When set, the exclusion applies only to ingredients matching this pattern. */
  onlyFor?: RegExp
}

const CATEGORY_EXCLUSIONS: readonly CategoryExclusion[] = [
  { tokens: ['reposteria', 'bolleria', 'pasteleria', 'postres', 'postre', 'trenza', 'bizcocho', 'galleta', 'galletas', 'donut', 'croissant', 'napolitana'] },
  { tokens: ['chocolate', 'cacao'], onlyFor: /^(fideos|nueces|almendras|avellanas|pasas|cacahuetes)\b/ },
  { tokens: ['fiambre', 'embutido', 'cocido', 'cocida'], onlyFor: /\b(pechuga|pollo|pavo|ternera|cerdo|lomo|carne)\b/ },
  { tokens: ['carlotena', 'noel', 'asado', 'asada', 'asados', 'asadas'], onlyFor: /\b(?:pechuga|pollo|pavo|ternera|cerdo|lomo|carne|muslo|muslos)\b/ },
  { tokens: ['tahini', 'pasta'], onlyFor: /^sesamo\b/ },
  { tokens: ['lonchas', 'loncheado', 'loncheada'], onlyFor: /\b(pechuga|pollo|pavo|ternera|cerdo|lomo|carne)\b/ },
  { tokens: ['ahumado', 'ahumada', 'ahumados', 'ahumadas'] },
  // Not the ingredient: pet food, prepared dairy, infusions, sweets, ready meals and bakery.
  { tokens: ['gato', 'gatos', 'perro', 'perros', 'mascota', 'mascotas', 'conejos', 'enanos'] },
  { tokens: ['bifidus', 'yogur', 'yogurt', 'activia', 'helado', 'batido'] },
  { tokens: ['infusion', 'caramelo', 'caramelos', 'aros', 'cereales', 'barrita', 'snack', 'chicle', 'chicles', 'gragea', 'grissini', 'mollejas', 'sabor', 'vaso', 'orientales', 'instantaneos', 'cup', 'yatekomo', 'turron', 'turrones', 'mazapan', 'polvoron', 'polvorones'] },
  { tokens: ['nuggets', 'bocaditos', 'bites', 'pizza', 'salteado', 'relleno', 'rellenos', 'arroz', 'pate', 'higado'] },
  // FRESCO-825: variants that are not the plain ingredient. Prepared dish, flavoured nut, spice-rack salt, shaped kids' pasta.
  { tokens: ['tomate'], onlyFor: /^alubias\b/ },
  { tokens: ['miel', 'crunch', 'tijuana', 'frito', 'fritos', 'salado', 'salados', 'sal'], onlyFor: /^cacahuetes\b/ },
  { tokens: ['molinillo', 'negra', 'himalaya'], onlyFor: /^sal$/ },
  { tokens: ['tiburones', 'formas', 'figuras', 'fresca', 'frescas', 'rellena', 'rellenas', 'sarraceno', 'alforfon'], onlyFor: /^pasta$/ },
  // FRESCO-1193 (Consum regeneration): a legume pasta is another product, a "tocino de cielo" is a dessert, and "uvas de la suerte" (or "campanadas", FRESCO-1244) are twelve grapes for New Year.
  { tokens: ['lenteja', 'lentejas', 'garbanzo', 'garbanzos', 'guisante', 'guisantes'], onlyFor: /^pasta$/ },
  { tokens: ['cielo'], onlyFor: /^tocino\b/ },
  // FRESCO-1223: "garbanzos a la riojana" is a prepared stew, not the plain cooked chickpea.
  { tokens: ['riojana', 'riojanas'], onlyFor: /^garbanzos\b/ },
  { tokens: ['suerte', 'campanadas'], onlyFor: /^uvas\b/ },
  // FRESCO-1244: a breast product (in Consum, a cooked deli one) is not the "pollo" a recipe asks for.
  { tokens: ['pechuga'], onlyFor: /^pollo$/ },
  // FRESCO-1098: a fresh fish or shellfish ingredient is not a tin, a jar or a prepared dish (a 111 g tin of mussels priced as 1 kg of fresh ones).
  // FRESCO-1434: same for `magro de cerdo`, whose Consum match was a 220 g tin listed three times for 500 g of fresh pork.
  // FRESCO-1435: a jar of asparagus is not the fresh bunch the recipes sauté, cooked prawns are not the raw ones they sauté ("coc" is how Consum abbreviates it), and "frijoles guisados" is a stew, not the plain beans.
  { tokens: ['frasco', 'frascos', 'conserva', 'conservas', 'lata', 'latas', 'bote', 'botes'], onlyFor: /^esparragos trigueros\b/ },
  { tokens: ['cocidos', 'cocido', 'cocida', 'cocidas', 'coc'], onlyFor: /^langostinos\b/ },
  { tokens: ['guisados', 'guisado', 'guisada', 'guisadas'], onlyFor: /^frijoles\b/ },
  { tokens: ['lata', 'latas', 'conserva', 'conservas', 'escabeche', 'vizcaina', 'natural', 'ahogado', 'poke', 'ensalada'], onlyFor: /^(mejillones|almejas|berberechos|bacalao|salmon|merluza|gambas|calamares|sepia|pulpo|lubina|dorada|magro de cerdo)\b/ },
  { tokens: ['kebab', 'brocheta', 'brochetas', 'rebozada', 'rebozado', 'empanada', 'empanado', 'bolonesa', 'carbonara', 'rosegones', 'jardinera', 'tarrito', 'tarritos', 'yarroz', 'empanadilla', 'empanadillas', 'burger', 'hamburguesa', 'peskitos', 'palitos', 'petalos', 'infantil', 'mickey', 'higaditos', 'sopa', 'deshidratada', 'ramen', 'harina', 'pan', 'hogaza', 'rebanado', 'tostadas'] },
];

/** Species a meat product may name. `mixta` is a pork and beef blend, so it counts as one. */
const SPECIES_TOKENS: readonly string[] = [
  'cerdo',
  'cerda',
  'ternera',
  'vacuno',
  'buey',
  'pollo',
  'pavo',
  'cordero',
  'conejo',
  'pato',
  'mixta',
  'mixto',
];

/** Ingredients the species guard looks at: raw meat, not cold cuts or the species-named ones. */
const GENERIC_MEAT = /\b(?:jamon|carne|pechuga|filete|filetes|chuleta|chuletas|solomillo|picada|picado|hamburguesa)\b/;

function words(texto: string): Set<string> {
  return new Set(normalizeNombre(texto).split(/[^a-z0-9]+/).filter(Boolean));
}

const PROTEINA = /\b(?:carne|pollo|pavo|ternera|cerdo|cordero|merluza|salmon|bacalao|atun|gambas|calamares|pescado|lomo|pechuga)\b/;

const ARTICULOS = new Set(['de', 'del', 'la', 'el', 'los', 'las']);

/** How many words a product name may place before the ingredient and still be that ingredient ("filetes pechuga pollo"). */
const MAX_PALABRAS_ANTES = 2;

function mismaPalabra(palabra: string, termino: string): boolean {
  return palabra === termino || palabra === `${termino}s` || palabra === `${termino}es`;
}

/**
 * Mercadona and Consum name a product "<core noun> <descriptor> <brand>", so the
 * ingredient is the product when it sits among the first words. Later, or after
 * "con" / "sin", it is an add-in or a trait of another product: "bifidus con
 * nueces", "panecillo sin sal".
 */
function esCabezaDelProducto(clave: string, nombreProducto: string): boolean {
  const termino = clave.split(' ').find(p => !ARTICULOS.has(p));
  if (!termino) { return true; }
  const palabrasProducto = normalizeNombre(nombreProducto).split(/[^a-z0-9]+/).filter(p => p && !ARTICULOS.has(p));
  const indice = palabrasProducto.findIndex(p => mismaPalabra(p, termino));
  if (indice < 0) { return true; } // matched through a synonym the caller already vetted
  if (indice > MAX_PALABRAS_ANTES) { return false; }
  return !palabrasProducto.slice(0, indice).some(p => p === 'con' || p === 'sin');
}

function nombraAlgunaEspecie(palabras: Set<string>): boolean {
  return SPECIES_TOKENS.some(t => palabras.has(t));
}

/**
 * FRESCO-825: ingredients too generic to name one product. "queso" can be a
 * cottage tub, a grated bag or a wedge, and any single pick is a guess, so the
 * ingredient has no link and no catalog price rather than a misleading one.
 */
const GENERICOS_AMBIGUOS = new Set(['queso']);

export function esProductoPlausible(ingrediente: string, nombreProducto: string): boolean {
  const clave = normalizeNombre(ingrediente);
  if (GENERICOS_AMBIGUOS.has(clave)) { return false; }
  const claveWords = words(clave);
  const productoWords = words(nombreProducto);

  for (const { tokens, onlyFor } of CATEGORY_EXCLUSIONS) {
    if (onlyFor && !onlyFor.test(clave)) { continue; }
    const marcado = tokens.filter(t => productoWords.has(t));
    // The ingredient asking for the category itself ("salmon ahumado") lifts it.
    if (marcado.length > 0 && !marcado.some(t => claveWords.has(t))) { return false; }
  }

  if (!esCabezaDelProducto(clave, nombreProducto)) { return false; }

  // "merluza con pisto", "ternera con verduras": a protein plus a garnish is a ready meal.
  if (PROTEINA.test(clave) && /\bcon\b(?! (?:piel|hueso|huesos|espinas)\b)|\ben salsa\b/.test(normalizeNombre(nombreProducto)) && !/\bcon\b/.test(clave)) {
    return false;
  }

  if (GENERIC_MEAT.test(clave) && !nombraAlgunaEspecie(claveWords)) {
    // "pechuga" alone is poultry by name, so only a non-poultry species conflicts.
    const permitidas = claveWords.has('pechuga') ? new Set(['pollo', 'pavo']) : new Set<string>();
    const conflicto = SPECIES_TOKENS.some(t => productoWords.has(t) && !permitidas.has(t));
    if (conflicto) { return false; }
  }

  return true;
}
