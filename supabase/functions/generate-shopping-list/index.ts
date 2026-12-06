// supabase/functions/generate-shopping-list/index.ts
//
// Orchestrates FR-4.1-FR-4.4, api-contracts.md §2. Auth, DB reads/writes,
// ownership checks, ingredient consolidation (deterministic, api-contracts.md
// §2a), and aisle classification + cost estimate (deterministic,
// aisle-pricing.ts) are all real, working code (STORY-FRESCO-13). The aisle
// classification used to be a Gemini call (prompt.ts, now deleted) — killed
// per explicit decision to stop all Gemini spend: ingredient names are a
// controlled vocabulary, not free text, so a static map is a reliable,
// zero-cost substitute.

import { handleCorsPreflight } from '../_shared/cors.ts'
import { HttpError, jsonResponse, readJsonBody, toErrorResponse } from '../_shared/http.ts'
import { createRequestClient } from '../_shared/supabase-client.ts'
import { requireAuthenticatedUser } from '../_shared/auth.ts'
import { householdServings } from '../_shared/household-servings.ts'
import { enforceRateLimit } from '../_shared/rate-limit.ts'
import { consolidateIngredientes } from './consolidator.ts'
import { classifyShoppingList } from './aisle-pricing.ts'
import { costeDeLista, mergeRefreshedList } from './merge-refresh.ts'
import { buildRawIngredientes } from './raw-ingredientes.ts'
import { hoyEnMadrid } from './remaining-days.ts'
import type {
  GenerateShoppingListRequest,
  GenerateShoppingListResponse,
  ShoppingListPasillo,
  SlotWithRecipeRow,
} from './types.ts'

const FN_NAME = 'generate-shopping-list'
// FRESCO-1017 (A7-ABUSE-05): a list is built once per plan and rebuilt in place when the plan
// changes; 60 an hour never touches a person and caps a loop. Registered in rate_limit_endpoints.
const RATE_LIMIT_PER_HOUR = 60

Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req)
  if (preflight) return preflight

  // FRESCO-1358: set while a refresh holds the stale flag it cleared, so a failure can put it back.
  let putStaleFlagBack: (() => Promise<void>) | null = null

  try {
    // 1. Auth (NFR-SEC-1)
    const authHeader = req.headers.get('Authorization')!
    const supabase = createRequestClient(authHeader)
    const user = await requireAuthenticatedUser(req, supabase)

    // 1.5. Rate limit (ADR-0010, A7-ABUSE-05): before any body or DB work, malformed requests
    // included, since a loop of those burns invocations too. Atomic check-and-increment, fail closed.
    await enforceRateLimit(supabase, { userId: user.id, endpoint: FN_NAME, limit: RATE_LIMIT_PER_HOUR })

    // 2. Parse body
    const body = await readJsonBody<GenerateShoppingListRequest>(req, { meal_plan_id: 'string', refresh: 'boolean' })
    if (!body.meal_plan_id) throw new HttpError('Falta meal_plan_id', 400)
    const { meal_plan_id, refresh = false } = body

    // 3. Plan must exist and belong to the caller
    const { data: plan, error: planError } = await supabase
      .from('meal_plans')
      .select('id, semana_iso, user_id, fecha_inicio')
      .eq('id', meal_plan_id)
      .eq('user_id', user.id)
      .single()

    if (planError || !plan) throw new HttpError('Plan no encontrado', 404)

    // 4. Without `refresh`, no list may already exist for this plan (unique_plan_lista backs this too).
    // With `refresh` (FRESCO-1010), the list MUST exist: it is rebuilt in place below.
    const { data: existingList } = await supabase
      .from('shopping_lists')
      .select('id, items, desactualizada_desde')
      .eq('meal_plan_id', meal_plan_id)
      .maybeSingle()

    if (existingList && !refresh) throw new HttpError('Ya existe una lista para este plan', 409)
    if (!existingList && refresh) throw new HttpError('No hay lista que actualizar para este plan', 404)

    // 4.5. (FRESCO-1358) A refresh clears the stale flag BEFORE it reads anything it rebuilds from, and leaves the flag
    // alone when it writes the result. The triggers keep the first moment of staleness (`coalesce`), so while a list is
    // already stale a change that lands during the rebuild cannot be told apart from the one that started it, and a flag
    // cleared at the end would erase it: the list would be built from the old household or plan and show no banner.
    // Cleared first, a change after this point sets the flag again and survives; the worst case is a banner for a change
    // the rebuild already included, never a missing one. A list that is not stale has no flag to clear.
    const staleSince: string | null = refresh && existingList ? (existingList.desactualizada_desde ?? null) : null
    if (existingList && staleSince) {
      const { error: clearError } = await supabase
        .from('shopping_lists')
        .update({ desactualizada_desde: null })
        .eq('id', existingList.id)
      if (clearError) throw new HttpError('Error actualizando la lista de compra', 500)

      // If the refresh fails from here on, the list is still out of date: put its first moment back, but only while
      // the flag is still empty, so a newer change that set it meanwhile is not overwritten by an older moment.
      putStaleFlagBack = async () => {
        await supabase
          .from('shopping_lists')
          .update({ desactualizada_desde: staleSince })
          .eq('id', existingList.id)
          .is('desactualizada_desde', null)
      }
    }

    // 5. Household servings (2 if the profile lookup comes back empty). Children count as less than an adult
    // (QAFRESCO-35), and the result stays between 1 and 10 whatever is stored (FRESCO-382).
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('num_personas, adultos, ninos')
      .eq('id', user.id)
      .maybeSingle()

    const servings = householdServings(profile)

    // 6. Load the 21 slots with their recipes' ingredients. `recipes` is the
    // live JSONB-shaped table — servings live at meta.raciones, not a
    // top-level `raciones` column (unlike fresco-shopping-list.md's draft
    // query, which assumed a typed `raciones` column that doesn't exist here).
    const { data: slots, error: slotsError } = await supabase
      .from('meal_plan_recipes')
      .select('recipe_id, dia, estado, sustitucion_ingrediente, recipes ( id, nombre, meta, ingredientes_principales, ingredientes_cantidades )')
      .eq('meal_plan_id', meal_plan_id)
      .returns<SlotWithRecipeRow[]>()

    if (slotsError || !slots || slots.length === 0) {
      throw new HttpError('No se encontraron recetas para este plan', 404)
    }

    // 7. Flatten into raw (pre-consolidation) ingredients: discarded/excluded slots and days already
    // behind us add nothing, and a confirmed substitution swaps the ingredient name (see raw-ingredientes.ts).
    const rawIngredientes = buildRawIngredientes({
      slots,
      fechaInicio: plan.fecha_inicio,
      hoy: hoyEnMadrid(),
      numPersonas: servings,
    })

    // 8. Consolidate (FR-4.1, deterministic — no LLM involved)
    const ingredientesConsolidados = consolidateIngredientes(rawIngredientes)
    if (ingredientesConsolidados.length === 0) {
      throw new HttpError('No se pudieron consolidar ingredientes', 422)
    }

    // 9. Classify + estimate cost — deterministic, cannot fail the way a
    // Gemini call could, so no retry loop needed.
    const listaData = classifyShoppingList(ingredientesConsolidados)

    // 10. Refresh: keep what the person did on the old list (FRESCO-1010). The stale flag was cleared in 4.5 and is not
    // written here (FRESCO-1358).
    if (refresh && existingList) {
      const pasillos = mergeRefreshedList((existingList.items ?? []) as ShoppingListPasillo[], listaData.pasillos)
      const coste = costeDeLista(pasillos)
      const { error: refreshError } = await supabase
        .from('shopping_lists')
        .update({
          items: pasillos,
          coste_estimado_min: coste.min,
          coste_estimado_max: coste.max,
        })
        .eq('id', existingList.id)
      if (refreshError) throw new HttpError('Error actualizando la lista de compra', 500)
      putStaleFlagBack = null

      const refreshed: GenerateShoppingListResponse = {
        shopping_list_id: existingList.id,
        pasillos,
        resumen: {
          total_items: pasillos.reduce((suma, p) => suma + p.items.length, 0),
          coste_estimado_min: coste.min,
          coste_estimado_max: coste.max,
          moneda: 'EUR',
        },
      }
      return jsonResponse(refreshed, { req })
    }

    // 11. Persist
    const { data: savedList, error: saveError } = await supabase
      .from('shopping_lists')
      .insert({
        meal_plan_id,
        user_id: user.id,
        items: listaData.pasillos,
        coste_estimado_min: listaData.resumen.coste_estimado_min,
        coste_estimado_max: listaData.resumen.coste_estimado_max,
      })
      .select('id')
      .single()

    // FRESCO-852: the "no list yet" check above and this insert are not atomic,
    // so two overlapping calls for the same plan (reload, second tab) both pass
    // the check and the loser hits `unique_plan_lista` (23505). That is the same
    // "ya existe" outcome as the check, not a server error: answering 409 lets
    // the client re-read the list the winner just saved.
    if (saveError?.code === '23505') throw new HttpError('Ya existe una lista para este plan', 409)
    if (saveError || !savedList) throw new HttpError('Error guardando la lista de compra', 500)

    const response: GenerateShoppingListResponse = {
      shopping_list_id: savedList.id,
      pasillos: listaData.pasillos,
      resumen: listaData.resumen,
    }
    return jsonResponse(response, { req })
  } catch (err) {
    if (putStaleFlagBack) {
      try {
        await putStaleFlagBack()
      } catch {
        // The error to report is the one that stopped the refresh, not this best-effort restore.
      }
    }
    return toErrorResponse(err, { req, fnName: FN_NAME })
  }
})
