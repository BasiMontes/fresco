import type { Recipe } from '@schemas';
import { GenerateWeekButton } from '@/components/calendar/generate-week-button';
import { AvailableRecipesCard } from '@/components/menu/available-recipes-card';
import { LatestRecipesSection } from '@/components/menu/latest-recipes-section';
import { MenuHeaderActions } from '@/components/menu/menu-header';
import { NoMenuEmptyState } from '@/components/menu/no-menu-empty-state';
import { PushOpenedTracker } from '@/components/menu/push-opened-tracker';
import { AllergenReminder } from '@/components/ui/allergen-reminder';

interface MenuNoPlanViewProps {
  semanaIso: string
  mondayIso: string
  recetasDisponibles: number | null
  ultimasRecetas: Recipe[]
  favoriteIds: Set<string>
  hasUnseenNotifications: boolean
}

/** `/menu` when there is no plan for the current week yet. */
export function MenuNoPlanView({ semanaIso, mondayIso, recetasDisponibles, ultimasRecetas, favoriteIds, hasUnseenNotifications }: MenuNoPlanViewProps) {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* FRESCO-372: a re-engagement notification click can land here
      (she hasn't generated this week's plan yet) just as easily as the
      has-plan branch — the tracker runs regardless of plan state. */}
      <PushOpenedTracker />
      {/* FRESCO-1398: no greeting here (the empty state is the h1), but the bell must be: a notice such as last
      week's unmarked dishes is waiting in the Centro de Avisos exactly when she has not made this week's menu. */}
      <div className="flex justify-end">
        <MenuHeaderActions hasUnseenNotifications={hasUnseenNotifications} />
      </div>
      {/* FRESCO-297: with no plan for this week, the empty state and its
      "Generar mi menú" CTA are the primary action — they lead, above the
      profile-based value indicators. */}
      <NoMenuEmptyState
        data-testid="menu_empty_state"
        titleAs="h1"
        action={<GenerateWeekButton semanaIso={semanaIso} fechaInicio={mondayIso} redirectTo="/calendar" />}
      />
      {/* FRESCO-57: profile-based count, independent of having a plan. */}
      {/* FRESCO-451 (slice 4/5): gap-8 left each StatTile's top hairline
        reading as a disconnected dash instead of "one unit divided by
        hairlines" (stat-tile.tsx's own intent) — gap-4 keeps them close
        enough to cohere. */}
      <div className="grid grid-cols-2 gap-4">
        {recetasDisponibles !== null && (
          <AvailableRecipesCard count={recetasDisponibles} />
        )}
      </div>
      {/* FRESCO-1000: the library below shows recipes even without a plan. */}
      <AllergenReminder />
      <LatestRecipesSection recipes={ultimasRecetas} favoriteRecipeIds={favoriteIds} />
    </div>
  );
}
