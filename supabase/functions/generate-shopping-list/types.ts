import type {
  GenerateShoppingListRequest,
  GenerateShoppingListResponse,
} from '../../../api/schemas/api-contracts.types.ts'
import type { DiaSemana } from '../../../api/schemas/meal-plan.types.ts'
import type { ShoppingListPasillo } from '../../../api/schemas/shopping-list.types.ts'

export type { DiaSemana, GenerateShoppingListRequest, GenerateShoppingListResponse, ShoppingListPasillo }

/** Ingredient before consolidation — one entry per ingredient per recipe slot. */
export interface RawIngrediente {
  nombre: string
  receta_id: string
  raciones_receta: number // base servings the recipe's ingredient quantities assume
  raciones_usuario: number // adult servings of the household (_shared/household-servings.ts)
  // FRESCO-875/ADR-0042: this recipe's own quantity for `raciones_receta`
  // servings. Absent when the recipe has none: the consolidator then falls
  // back to BASE_QUANTITIES.
  cantidad?: number
  unidad?: string
  // FRESCO-212: dish + day provenance, carried through consolidation so the
  // UI can show "used for X, on Y" per ingredient row.
  receta_nombre: string
  dia: DiaSemana
}

/** Ingredient after summing + deduplicating across all 21 slots. */
export interface IngredienteConsolidado {
  nombre: string
  cantidad: number
  unidad: string
  // FRESCO-212: every distinct (recipe, day) this ingredient was pulled
  // from, deduplicated — a staple like "cebolla" can list several.
  usos: { receta: string; dia: DiaSemana }[]
}

/** Row shape of the `meal_plan_recipes -> recipes` join used in index.ts step 6. */
export interface SlotWithRecipeRow {
  /** `null` for an FR-8.2 / AC Scenario 4 (FRESCO-23) unsafe-slot row — the `!recipe` check below already skips it. */
  recipe_id: string | null
  // FRESCO-212: the day this slot occupies — needed to show ingredient provenance.
  dia: DiaSemana
  /** FRESCO-534/ADR-0033 — `{ original, sustituto }` when this slot has a confirmed per-slot ingredient substitution, else `null`. Never affects `recipes` — read-only here. */
  sustitucion_ingrediente: { original: string; sustituto: string } | null
  /** FRESCO-1010 — `descartada` and `excluida` slots add nothing to the list. Absent in old fixtures. */
  estado?: string
  recipes: {
    id: string
    nombre: string
    meta: { raciones?: number } | null
    ingredientes_principales: string[] | null
    /** FRESCO-875/ADR-0042 — jsonb, unvalidated here: `indexCantidades` drops whatever is not a valid entry. */
    ingredientes_cantidades: unknown
  } | null
}
