export interface TodayDish {
  tipo: 'desayuno' | 'comida' | 'cena' | 'snack'
  nombre: string
}

/** What Siri says when the person has nothing planned today. */
export const NO_MENU_TEXT = 'Hoy no hay menú planificado.';

const MEAL_ORDER: TodayDish['tipo'][] = ['desayuno', 'comida', 'cena', 'snack'];

/**
 * The sentence the shortcut speaks (FRESCO-1449): "Hoy toca: desayuno, tostadas con tomate; comida, lentejas;
 * cena, tortilla." Several dishes of one meal are joined with "y". Dish names only: nothing else about the
 * person or the plan goes into a sentence that is said aloud.
 */
export function buildTodayText(dishes: TodayDish[]): string {
  const parts = MEAL_ORDER.flatMap((tipo) => {
    const names = dishes.filter(dish => dish.tipo === tipo).map(dish => dish.nombre);
    if (names.length === 0) {
      return [];
    }
    const joined = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;
    return [`${tipo}, ${joined}`];
  });

  return parts.length === 0 ? NO_MENU_TEXT : `Hoy toca: ${parts.join('; ')}.`;
}
