import type { Metadata } from 'next';
import type { MenuSemanalPersistido } from '@/lib/api/meal-plan';
import type { DiaSemana, TipoPlato } from '@/lib/api/types';

import { History } from 'lucide-react';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { CalendarGrid } from '@/components/calendar/calendar-grid';
import { DAY_WINDOW_CLASSES } from '@/components/calendar/day-window-classes';
import { DeleteWeekButton } from '@/components/calendar/delete-week-button';
import { GenerateWeekButton } from '@/components/calendar/generate-week-button';
import { LearningBridgeCard, LearningBridgeReopenLink } from '@/components/calendar/learning-bridge-card';
import { WeekNavigation } from '@/components/calendar/week-navigation';
import { BudgetWarningInfo, BudgetWarningNote } from '@/components/menu/budget-warning';
import { NoMenuEmptyState } from '@/components/menu/no-menu-empty-state';
import { AlertBanner } from '@/components/ui/alert-banner';
import { getMealPlanForWeek } from '@/lib/api/meal-plan';
import { getUserDietaryPreferences, getUserPlan, getUserPresupuestoSemana } from '@/lib/api/user-profile';
import { getAuthUser } from '@/lib/auth/current-user';
import { LEARNING_BRIDGE_DISMISSED_COOKIE, parseLearningBridgeDismissed } from '@/lib/calendar/learning-bridge-preference';
import { getDateFromIsoWeek, getIsoWeek, isValidIsoWeek } from '@/lib/date/iso-week';
import { hoyEnMadrid } from '@/lib/date/madrid-date';
import { BUDGET_WARNING_DISMISSED_COOKIE, budgetWarningProps } from '@/lib/menu/budget-warning-preference';
import { refreshBudgetWarning } from '@/lib/menu/refresh-budget-warning';
import { fromPlanningSelection } from '@/lib/planning-selection';
import { createClient } from '@/lib/supabase/server';

// FRESCO-966: per-route tab title (WCAG 2.4.2); the root layout title is the fallback.
export const metadata: Metadata = { title: 'Calendario · Fresco' };

/**
 * `/calendar` — EPIC-FRESCO-3 (Editable Calendar, US 3.1/3.2). Full 7x3
 * weekly grid. Drag & drop reordering (STORY-FRESCO-11) is now live via
 * `CalendarGrid`, a `'use client'` island wrapping `@dnd-kit/core`: any slot
 * can be picked up and dropped onto any other, with an optimistic local swap
 * plus a background `swapMealPlanSlots()` persist and revert-on-failure.
 *
 * Reads the real, persisted current-week menu (STORY-FRESCO-7) via
 * `getMealPlanForWeek()` instead of `buildMockWeeklyMenu()` — an `async`
 * Server Component, same three-state pattern already established by
 * `/menu`'s page (empty / plan-with-`advertencias` / happy path), reusing
 * the exact same read function so both pages stay in sync with the same
 * persisted week. `plan.menu` and `plan.slotIds` are passed straight through
 * to `CalendarGrid` — their shapes already match its `MenuGrid` and
 * `slotIds` props exactly, so no reshaping is needed here.
 */

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ semana?: string }>
}) {
  const supabase = await createClient();
  // FRESCO-483: shared verified session read (React.cache) — no extra GoTrue round trip.
  const { data: { user } } = await getAuthUser();

  // FRESCO-61: `?semana=YYYY-Www` picks which week to view (prev/next
  // controls below). A malformed, absent or non-existent value (`2026-W99`, FRESCO-1014) falls back to
  // the current week rather than crashing the page or rolling into another year — the same page a user
  // reaches by just clicking the nav link in the sidebar has no query param at all.
  const requestedSemana = (await searchParams).semana;
  const semanaIso = requestedSemana && isValidIsoWeek(requestedSemana)
    ? requestedSemana
    : getIsoWeek();
  const mondayIso = getDateFromIsoWeek(semanaIso).toISOString().slice(0, 10);

  // FRESCO-512: same cookie-read pattern as the sidebar collapse preference
  // (`app/(app)/layout.tsx`) — decides card vs. reopen link with no flash.
  const cookieStore = await cookies();
  const learningBridgeDismissed = parseLearningBridgeDismissed(
    cookieStore.get(LEARNING_BRIDGE_DISMISSED_COOKIE)?.value,
  );

  // `plan` and `userPlan` are mutually independent reads — run them
  // concurrently rather than sequentially (this page still awaited each in
  // turn, unlike /menu, /profile, and /recipes, already fixed this session).
  // Both are also passed the already-resolved `user.id`, cutting the
  // redundant internal auth.getUser() round trip each would otherwise make.
  const [plan, userPlan, dietaryPreferences, presupuestoSemanaEuros] = await Promise.all([
    getMealPlanForWeek(supabase, { semanaIso, userId: user?.id }).catch((error) => {
      // Same judgment call as `/menu` (STORY-FRESCO-7 batch 2):
      // `getMealPlanForWeek` fails fast (throws) on a real read error,
      // including "no authenticated session" — a real gap remains only for a
      // visit with literally zero session at all, not for guest vs. registered
      // (ADR-0003, FRESCO-17 resolved that). Falls back to the same empty
      // state rather than crashing the page; a dedicated read-error UI is a
      // tracked gap, not this story's job.
      // Logged so a real DB/network outage stays visible in server logs.
      console.error('[/calendar] getMealPlanForWeek failed, falling back to empty state', error);
      return null as MenuSemanalPersistido | null;
    }),
    // Gates the Free-tier "esto es una función Pro" notice (STORY-FRESCO-15,
    // Business Rules) — a read failure here is not worth crashing the page
    // over, defaults to the more conservative 'free' (shows the notice).
    getUserPlan(supabase, user?.id).catch((error) => {
      console.error('[/calendar] getUserPlan failed, defaulting to free', error);
      return 'free' as const;
    }),
    // FRESCO-153: which days/meal types she actually wants to see —
    // `CalendarGrid` defaults to the full week/3 meals if this read fails,
    // same conservative-fallback pattern as the reads above.
    getUserDietaryPreferences(supabase, user?.id).catch((error) => {
      console.error('[/calendar] getUserDietaryPreferences failed, showing the full grid', error);
      return null;
    }),
    // FRESCO-1320: same posture as `/menu`, a failed read shows no budget warning, never a wrong one.
    (user?.id ? getUserPresupuestoSemana(supabase, user.id) : Promise.resolve(null)).catch((error) => {
      console.error('[/calendar] getUserPresupuestoSemana failed, showing no budget warning', error);
      return null;
    }),
  ]);

  if (!plan) {
    return (
      <div className="mx-auto max-w-7xl space-y-12">
        <div>
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-h2">Calendario semanal</h1>
            <WeekNavigation semanaIso={semanaIso} mondayIso={mondayIso} />
          </div>
          <Link
            href="/historial"
            data-testid="calendar_historial_link"
            className="-my-1.5 mt-1 inline-flex items-center gap-1 py-1.5 text-body-sm text-primary hover:underline"
          >
            <History className="size-4" aria-hidden="true" />
            Ver semanas anteriores
          </Link>
        </div>
        <NoMenuEmptyState
          data-testid="calendar_empty_state"
          description="Genera el menú en unos segundos y reorganiza los platos arrastrándolos por el calendario."
          action={<GenerateWeekButton semanaIso={semanaIso} fechaInicio={mondayIso} />}
        />
      </div>
    );
  }

  // FRESCO-1014 (A7-UI-14): what the person sees and would lose — the dishes of the days and meals she plans.
  const planning = dietaryPreferences?.planning_selection ? fromPlanningSelection(dietaryPreferences.planning_selection) : undefined;
  const planningDias = planning?.days ?? (Object.keys(plan.menu) as DiaSemana[]);
  const planningComidas = planning?.meals ?? (['desayuno', 'comida', 'cena'] as TipoPlato[]);
  const platosPlanificados = planningDias.reduce(
    (total, dia) => total + planningComidas.filter(tipo => plan.menu[dia]?.[tipo] != null).length,
    0,
  );

  // FRESCO-1320/QAFRESCO-36: the budget warning of the week on screen, from the same estimate as `/menu`'s
  // spend tile (FRESCO-1269), written back so the stored one is never stale. A past week keeps what it had:
  // today's prices and budget say nothing about it.
  const { advertencias, avisoDePresupuesto } = refreshBudgetWarning(supabase, { semanaIso, plan, userId: user?.id, dietaryPreferences, presupuestoSemanaEuros });
  // FRESCO-1340: read on the server so a closed warning never flashes back on load.
  const budgetWarning = budgetWarningProps({ cookie: cookieStore.get(BUDGET_WARNING_DISMISSED_COOKIE), aviso: avisoDePresupuesto, semanaIso });

  const hasMarks = Object.values(plan.estados).some(dia => Object.values(dia).some(estado => estado === 'cocinada' || estado === 'descartada'));
  // FRESCO-512: mirrors `LearningBridgeCard`'s own internal visibility gate —
  // needed here too, to know whether the reopen link (once dismissed) should
  // show at all. Pro/Family past week 1 gets neither the card nor the link.
  const learningBridgeEligible = userPlan === 'free' || !hasMarks;

  return (
    <div className="mx-auto max-w-7xl space-y-12">
      <div>
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1">
            <h1 className="text-h2">Calendario semanal</h1>
            <BudgetWarningInfo {...budgetWarning} />
          </div>
          <div className="flex items-center gap-2">
            <WeekNavigation semanaIso={semanaIso} mondayIso={mondayIso} />
            <DeleteWeekButton mealPlanId={plan.mealPlanId} platos={platosPlanificados} />
          </div>
        </div>
        {/*
          FRESCO-1430: the sentence promises a drag that needs a second day to land on. This paragraph is its own
          container (inline size only) as wide as the grid, so the same two-day width that shows a second column
          (`DAY_WINDOW_CLASSES[2]`) shows the sentence, and the first paint is already the final one.
        */}
        <p className="@container mt-1 text-body-md text-tertiary">
          <span className={DAY_WINDOW_CLASSES[2].hiddenBelow}>Arrastra cualquier plato para reorganizar tu semana.</span>
          {learningBridgeEligible && learningBridgeDismissed && (
            <>
              {' '}
              <LearningBridgeReopenLink />
            </>
          )}
        </p>
        <Link
          href="/historial"
          data-testid="calendar_historial_link"
          className="-my-1.5 mt-1 inline-flex items-center gap-1 py-1.5 text-body-sm text-primary hover:underline"
        >
          <History className="size-4" aria-hidden="true" />
          Ver semanas anteriores
        </Link>
      </div>

      <AlertBanner
        advertencias={advertencias}
        title="Sobre este menú"
        data-testid="calendar_advertencias_banner"
      />

      <BudgetWarningNote {...budgetWarning} />

      {/* FRESCO-369: the week-1 moat bridge — replaces CalendarGrid's flat
          Free notice. `hasMarks` gates the Pro variant off once they engage.
          FRESCO-512: hidden once dismissed — `LearningBridgeReopenLink` above
          takes over. */}
      {!learningBridgeDismissed && (
        <LearningBridgeCard plan={userPlan} hasMarks={hasMarks} />
      )}

      {/* FRESCO-199: `planning_selection` is per-day now — `CalendarGrid`
          still takes a whole-week days/meals pair (the union across every
          included day) until it's updated to render per-slot exclusions
          from the real `meal_plan_recipes` rows instead. */}
      <CalendarGrid
        initialMenu={plan.menu}
        slotIds={plan.slotIds}
        initialEstados={plan.estados}
        planningDays={dietaryPreferences?.planning_selection ? fromPlanningSelection(dietaryPreferences.planning_selection).days : undefined}
        planningMeals={dietaryPreferences?.planning_selection ? fromPlanningSelection(dietaryPreferences.planning_selection).meals : undefined}
        mondayIso={mondayIso}
        hoyIso={hoyEnMadrid()}
      />
    </div>
  );
}
