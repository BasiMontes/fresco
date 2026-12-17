import type { ProductoSupermercado } from './supermarket/types';
import { describe, expect, test } from 'bun:test';
import { CONSUM_CATALOG_MATCH } from './consum-catalog.generated';
import { INGREDIENT_DICTIONARY } from './ingredient-dictionary';
import { MERCADONA_CATALOG_MATCH } from './mercadona-catalog.generated';
import { esProductoPlausible } from './product-plausibility';
import { emparejarIngrediente, RATIO_ENVASE_PESCADO_FRESCO } from './supermarket/matcher';

/**
 * FRESCO-785 — a shopping-list link or price must never point at the wrong
 * product. The cases below are the ones observed in the audit-6 run on staging
 * plus the generated-catalog regression for the most used ingredients.
 */

function nombreDeUrl(url: string): string {
  return decodeURIComponent(new URL(url).pathname)
    .replace(/^\/product\/[\d.]+\//, '')
    .replace(/^\/es\/p\//, '')
    .replace(/\/\d+$/, '')
    .replaceAll('-', ' ');
}

describe('esProductoPlausible — the 6 observed wrong matches are rejected', () => {
  const observados: [string, string, string][] = [
    ['fideos', 'Fideos chocolate Hacendado especial repostería postres paquete', 'pastry sprinkles'],
    ['nueces', 'Trenza con nueces 4 pieza', 'bakery'],
    ['nueces', 'Bifidus desnatado con nueces cereales Hacendado pack 4', 'dairy with nuts as an add-in'],
    ['pechuga de pollo', 'Pechuga pollo 92% Hacendado lonchas paquete', 'cold cut'],
    ['salmon', 'Salmón ahumado noruego', 'smoked, the ingredient did not ask for it'],
    ['carne picada', 'Preparado carne picada cerdo bandeja', 'pork, not named by the ingredient'],
  ];

  test.each(observados)('%s does not resolve to "%s" (%s)', (ingrediente, producto) => {
    expect(esProductoPlausible(ingrediente, producto)).toBe(false);
  });
});

// FRESCO-1193: wrong matches a fresh Consum regeneration produced (the names are Consum's own).
describe('esProductoPlausible — the Consum regeneration matches of FRESCO-1193 are rejected', () => {
  const observados: [string, string, string][] = [
    ['tocino', 'Tocino de cielo pack de 2 unidades', 'a dessert'],
    ['nueces', 'Turrón nata nueces', 'a sweet'],
    ['pasta', 'Pasta de lenteja roja', 'a legume pasta, not plain pasta'],
    ['uvas', 'Uvas de la suerte 12 unidades', 'twelve grapes for New Year, not a bunch of grapes'],
    // FRESCO-1223: the dataset names this stew in the plural, so it passed as the chickpea itself.
    ['garbanzos', 'Garbanzos a la riojana Hacendado', 'a prepared stew, not the plain chickpea'],
    ['ternera', 'Vaso de fideos instantáneos sabor ternera', 'instant noodles'],
    // The name Consum really gave it, caught by the first scheduled refresh (FRESCO-1192).
    ['ternera', 'Yatekomo Ternera Cup', 'instant noodle cup, Consum\'s own name'],
  ];

  test.each(observados)('%s does not resolve to "%s" (%s)', (ingrediente, producto) => {
    expect(esProductoPlausible(ingrediente, producto)).toBe(false);
  });

  test.each([
    ['tocino', 'Tocino fresco entreverado'],
    ['nueces', 'Nueces peladas'],
    ['pasta', 'Pasta espagueti'],
    ['uvas', 'Uvas blancas sin pepitas'],
  ])('the plain %s product "%s" stays eligible', (ingrediente, producto) => {
    expect(esProductoPlausible(ingrediente, producto)).toBe(true);
  });
});

describe('esProductoPlausible — real products stay eligible', () => {
  const validos: [string, string][] = [
    ['aceite de oliva', 'Aceite oliva 1º Hacendado botella'],
    ['pechuga de pollo', 'Filetes pechuga pollo bandeja'],
    ['salmon', 'Salmón rodajas pieza'],
    ['salmon ahumado', 'Salmón ahumado noruego lonchas'],
    ['muslos de pollo', 'Muslos pollo deshuesados con piel bandeja'],
    ['carne picada de ternera', 'Carne picada ternera bandeja'],
    ['espinacas', 'Espinacas baby paquete'],
    ['sal', 'Sal fina Hacendado paquete'],
  ];

  test.each(validos)('%s accepts "%s"', (ingrediente, producto) => {
    expect(esProductoPlausible(ingrediente, producto)).toBe(true);
  });
});

// Found auditing every dictionary ingredient through the real mapper (FRESCO-785, round 2).
describe('esProductoPlausible — wrong products found by the full dictionary audit', () => {
  const rechazados: [string, string][] = [
    ['ternera', 'Sopa deshidratada ternera estrellitas'],
    ['miso', 'Miso ramen bag'],
    ['muslo de pollo', 'Mini muslo de pollo 98% La Carloteña asado al horno'],
    ['jamon', 'Jamón de pavo Hacendado'],
    ['calamares', 'Calamares en salsa americana'],
    ['maiz blanco', 'Harina maíz blanco precocida Hacendado'],
    ['sesamo', 'Pasta sésamo tahini Hacendado'],
  ];

  test.each(rechazados)('%s rejects "%s"', (ingrediente, producto) => {
    expect(esProductoPlausible(ingrediente, producto)).toBe(false);
  });

  const validos: [string, string][] = [
    ['jamon cocido', 'Jamón cocido Hacendado lonchas'],
    ['sesamo', 'Semillas de sésamo'],
    ['harina de trigo', 'Harina de trigo Hacendado'],
    ['calamares', 'Calamares troceados congelados'],
  ];

  test.each(validos)('%s accepts "%s"', (ingrediente, producto) => {
    expect(esProductoPlausible(ingrediente, producto)).toBe(true);
  });
});

describe('esProductoPlausible — species guard (Halal without reading the profile)', () => {
  test('a generic meat ingredient rejects a pork product', () => {
    expect(esProductoPlausible('carne picada', 'Carne picada cerdo bandeja')).toBe(false);
  });

  test('a generic meat ingredient rejects a pork and beef blend', () => {
    expect(esProductoPlausible('carne picada', 'Carne picada mixta Hacendado')).toBe(false);
  });

  test('an ingredient that names its species keeps its own species', () => {
    expect(esProductoPlausible('carne picada de ternera', 'Carne picada ternera bandeja')).toBe(true);
  });

  test('a ready meal built on a protein is not the protein', () => {
    expect(esProductoPlausible('merluza', 'Merluza con pisto al pimentón')).toBe(false);
  });
});

describe('emparejarIngrediente — the runtime matcher shares the guard', () => {
  function producto(id: string, nombre: string, precioEnvase: number): ProductoSupermercado {
    return {
      cadena: 'mercadona',
      idExterno: id,
      nombre,
      marca: null,
      envase: { cantidad: 500, unidad: 'g' },
      precioEnvase,
      url: `https://example.test/${id}`,
      disponible: true,
      zona: 'catalogo',
      observadoEn: '2026-10-02T00:00:00.000Z',
    };
  }

  test('skips the cheaper wrong product and takes the right one', () => {
    const match = emparejarIngrediente({
      ingrediente: { terminos: ['nueces'], porcion: { cantidad: 50, unidad: 'g' } },
      candidatos: [producto('trenza', 'Trenza con nueces', 1), producto('nueces', 'Nueces peladas Hacendado', 4)],
    });
    expect(match?.producto.idExterno).toBe('nueces');
  });

  test('returns no match when only wrong products exist', () => {
    const match = emparejarIngrediente({
      ingrediente: { terminos: ['carne picada'], porcion: { cantidad: 400, unidad: 'g' } },
      candidatos: [producto('cerdo', 'Preparado carne picada cerdo bandeja', 3)],
    });
    expect(match).toBeNull();
  });

  test('a term does not match inside a longer word ("sal" is not "salsa")', () => {
    const match = emparejarIngrediente({
      ingrediente: { terminos: ['sal'], porcion: { cantidad: 10, unidad: 'g' } },
      candidatos: [producto('salsa', 'Salsa trufas bote', 2)],
    });
    expect(match).toBeNull();
  });
});

describe('generated catalogs — no wrong product for the observed or most used ingredients', () => {
  const MAS_USADOS = [
    'aceite de oliva',
    'arroz',
    'tomate',
    'patata',
    'pasta',
    'leche',
    'pechuga de pollo',
    'salmon',
    'carne picada',
    'sal',
    'queso',
    'atun',
    'lentejas',
    'garbanzos',
    'merluza',
    'mantequilla',
    'champinones',
    'espinacas',
    'brocoli',
    'fideos',
    'nueces',
  ];

  test.each(MAS_USADOS)('%s links to a plausible product in every chain that has one', (clave) => {
    const mercadona = MERCADONA_CATALOG_MATCH[clave];
    const consum = CONSUM_CATALOG_MATCH[clave];
    if (mercadona) {
      expect(esProductoPlausible(clave, nombreDeUrl(mercadona.shareUrl))).toBe(true);
    }
    if (consum) {
      expect(esProductoPlausible(clave, nombreDeUrl(consum.url))).toBe(true);
    }
  });

  test.each(['fideos', 'nueces', 'carne picada'])('%s has no Mercadona link (no reliable match)', (clave) => {
    expect(MERCADONA_CATALOG_MATCH[clave as keyof typeof MERCADONA_CATALOG_MATCH]).toBeUndefined();
  });

  test('no entry points to a pork product when the ingredient does not name pork', () => {
    const urls = [
      ...Object.entries(MERCADONA_CATALOG_MATCH).map(([clave, m]) => [clave, m.shareUrl] as const),
      ...Object.entries(CONSUM_CATALOG_MATCH).map(([clave, m]) => [clave, m.url] as const),
    ];
    // Only generic meat ingredients: "tocino" or "bacon" are pork by definition.
    const cerdoSinPedirlo = urls.filter(([clave, url]) =>
      /\b(?:carne|pechuga|filete|chuleta|solomillo|picada)\b/.test(clave)
      && /\bcerdo\b/.test(nombreDeUrl(url))
      && !/\bcerdo\b/.test(clave),
    );
    expect(cerdoSinPedirlo).toEqual([]);
  });
});

/**
 * FRESCO-825 — the five links that were not strictly the wrong product but not
 * the product a shopper expects. Decision per ingredient: exclude the variant
 * (the link moves to the plain product, or drops when none is left), or do not
 * link a generic that is too ambiguous to name one product.
 */
describe('FRESCO-825 — ambiguous or variant products by ingredient', () => {
  const casos: { ingrediente: string, producto: string, plausible: boolean }[] = [
    { ingrediente: 'alubias', producto: 'Alubias con tomate Heinz bote', plausible: false },
    { ingrediente: 'alubias', producto: 'Alubias cocidas Hacendado', plausible: true },
    { ingrediente: 'cacahuetes', producto: 'Cacahuetes con miel', plausible: false },
    { ingrediente: 'cacahuetes', producto: 'Cacahuetes Tijuana crunch', plausible: false },
    { ingrediente: 'cacahuetes', producto: 'Cacahuetes tostados con cascara', plausible: true },
    { ingrediente: 'queso', producto: 'Queso cottage Valblu tarrina', plausible: false },
    { ingrediente: 'queso', producto: 'Queso rallado hilo', plausible: false },
    { ingrediente: 'queso rallado', producto: 'Queso rallado hilo', plausible: true },
    { ingrediente: 'sal', producto: 'Molinillo sal negra frasco', plausible: false },
    { ingrediente: 'sal', producto: 'Sal fina Hacendado paquete', plausible: true },
    { ingrediente: 'pasta', producto: 'Pasta tiburones paquete', plausible: false },
    { ingrediente: 'pasta', producto: 'Pasta fresca rellena 4 quesos', plausible: false },
    { ingrediente: 'pasta', producto: 'Pasta de trigo sarraceno alforfon', plausible: false },
    { ingrediente: 'pasta', producto: 'Pasta fusilli Armando paquete', plausible: true },
  ];

  test.each(casos)('$ingrediente: "$producto" plausible=$plausible', ({ ingrediente, producto, plausible }) => {
    expect(esProductoPlausible(ingrediente, producto)).toBe(plausible);
  });

  test('the generated catalogs resolve the five cases to the decided product or no link', () => {
    expect(MERCADONA_CATALOG_MATCH.alubias).toBeUndefined();
    expect(MERCADONA_CATALOG_MATCH.queso).toBeUndefined();
    expect(CONSUM_CATALOG_MATCH.queso).toBeUndefined();
    expect(CONSUM_CATALOG_MATCH.sal).toBeUndefined();
    expect(CONSUM_CATALOG_MATCH.pasta).toBeUndefined();
    expect(CONSUM_CATALOG_MATCH.cacahuetes.url).toContain('cacahuetes-tostados-con-cascara');
    expect(MERCADONA_CATALOG_MATCH.pasta.shareUrl).toContain('pasta-penne-rigate-hacendado');
  });
});

/**
 * FRESCO-1098 — a fresh fish or shellfish ingredient never links a tin or a
 * whole cut: the linked pack must be the thing the recipe portion is bought as.
 */
describe('FRESCO-1098 — fresh seafood versus tins and whole cuts', () => {
  const casos: { ingrediente: string, producto: string, plausible: boolean }[] = [
    { ingrediente: 'mejillones', producto: 'Mejillones natural Hacendado pequeños 15-20 piezas lata', plausible: false },
    { ingrediente: 'mejillones', producto: 'Mejillones en escabeche 4-6 piezas', plausible: false },
    { ingrediente: 'mejillones', producto: 'Mejillones cocidos Hacendado bandeja', plausible: true },
    { ingrediente: 'bacalao', producto: 'Bacalao a la vizcaina lata', plausible: false },
    { ingrediente: 'bacalao', producto: 'Bacalao desalado lomos bandeja', plausible: true },
    { ingrediente: 'salmon', producto: 'Salmón al natural pack 3', plausible: false },
    { ingrediente: 'salmon', producto: 'Salmón lomos Hacendado bandeja', plausible: true },
    { ingrediente: 'atun', producto: 'Atún claro en aceite de oliva lata', plausible: true },
  ];

  test.each(casos)('$ingrediente: "$producto" plausible=$plausible', ({ ingrediente, producto, plausible }) => {
    expect(esProductoPlausible(ingrediente, producto)).toBe(plausible);
  });

  test('the committed catalogs link no tin or whole cut to a fresh seafood ingredient', () => {
    const fresco = ['mejillones', 'almejas', 'berberechos', 'bacalao', 'salmon', 'merluza', 'gambas', 'calamares', 'sepia', 'pulpo', 'lubina', 'dorada'];
    const fueraDeRango: string[] = [];
    for (const clave of fresco) {
      const porcion = INGREDIENT_DICTIONARY[clave]?.porcionReceta.cantidad;
      const envases = [MERCADONA_CATALOG_MATCH[clave]?.envaseVenta, CONSUM_CATALOG_MATCH[clave]?.envaseVenta];
      for (const envase of envases) {
        if (porcion && envase && (envase.cantidad < porcion * RATIO_ENVASE_PESCADO_FRESCO.min || envase.cantidad > porcion * RATIO_ENVASE_PESCADO_FRESCO.max)) {
          fueraDeRango.push(`${clave}: ${envase.cantidad} g for a ${porcion} g portion`);
        }
      }
    }
    expect(fueraDeRango).toEqual([]);
  });
});

/** FRESCO-1434 — fresh pork for a stew is not the tinned product: 3 tins of 220 g were listed for 500 g. */
describe('FRESCO-1434 — magro de cerdo versus the tin', () => {
  test.each([
    { producto: 'Magro de cerdo lata', plausible: false },
    { producto: 'Magro de cerdo en conserva', plausible: false },
    { producto: 'Magro de cerdo bandeja', plausible: true },
    { producto: 'Magro de cerdo en tacos', plausible: true },
  ])('"$producto" plausible=$plausible', ({ producto, plausible }) => {
    expect(esProductoPlausible('magro de cerdo', producto)).toBe(plausible);
  });

  test('a recipe that names the tin itself is not blocked', () => {
    expect(esProductoPlausible('magro de cerdo en lata', 'Magro de cerdo lata')).toBe(true);
  });
});

/** FRESCO-1435 — three Consum matches that were a preserved or prepared product for an ingredient the recipes sauté or cook from plain. */
describe('FRESCO-1435 — asparagus, prawns and beans versus the preserved product', () => {
  test.each([
    { ingrediente: 'esparragos trigueros', producto: 'Esparragos trigueros frasco', plausible: false },
    { ingrediente: 'esparragos trigueros', producto: 'Espárragos trigueros en conserva', plausible: false },
    { ingrediente: 'esparragos trigueros', producto: 'Espárragos trigueros manojo', plausible: true },
    { ingrediente: 'esparragos trigueros', producto: 'Espárragos trigueros bandeja', plausible: true },
    { ingrediente: 'langostinos', producto: 'Langostinos Coc. Rodolfo', plausible: false },
    { ingrediente: 'langostinos', producto: 'Langostinos cocidos', plausible: false },
    { ingrediente: 'langostinos', producto: 'Langostinos crudos congelados', plausible: true },
    { ingrediente: 'frijoles', producto: 'Frijoles negros guisados bote', plausible: false },
    { ingrediente: 'frijoles', producto: 'Frijoles negros cocidos bote', plausible: true },
    { ingrediente: 'frijoles', producto: 'Frijoles negros paquete', plausible: true },
  ])('$ingrediente: "$producto" plausible=$plausible', ({ ingrediente, producto, plausible }) => {
    expect(esProductoPlausible(ingrediente, producto)).toBe(plausible);
  });

  test('another asparagus or bean ingredient is not touched by these rules', () => {
    expect(esProductoPlausible('esparragos', 'Espárragos blancos frasco')).toBe(true);
    expect(esProductoPlausible('garbanzos cocidos', 'Garbanzos cocidos frasco')).toBe(true);
  });
});
