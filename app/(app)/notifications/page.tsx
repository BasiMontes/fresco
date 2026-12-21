import type { Metadata } from 'next';
import { ArrowLeft, Bell, PartyPopper } from 'lucide-react';
import Link from 'next/link';
import { MonthlySummaryNotice } from '@/components/notifications/monthly-summary-notice';
import { PaymentFailedNotice } from '@/components/notifications/payment-failed-notice';
import { RecommendedRecipesNotice } from '@/components/notifications/recommended-recipes-notice';
import { RoutesNotice } from '@/components/notifications/routes-notice';
import { ShoppingNotice } from '@/components/notifications/shopping-notice';
import { UnmarkedDishesNotice } from '@/components/notifications/unmarked-dishes-notice';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { listEnter } from '@/components/ui/list-enter';
import { getFavoriteRecipeIds } from '@/lib/api/favorites';
import { getMonthlySummaryNotice } from '@/lib/api/monthly-summary';
import { getLatestAvailableRecipes } from '@/lib/api/recipes';
import { getPaymentFailedAt, getShoppingNotice, getShouldShowRoutesNotice, getShouldShowWelcomeNotice, getUnmarkedDishesNotice, getUserPlan, isPaymentFailedAlertActive, markNewRecipesSeen, markWelcomeNoticeSeen } from '@/lib/api/user-profile';
import { getAuthUser } from '@/lib/auth/current-user';
import { createClient } from '@/lib/supabase/server';
import { cn } from '@/lib/utils';

// FRESCO-966: per-route tab title (WCAG 2.4.2); the root layout title is the fallback.
export const metadata: Metadata = { title: 'Notificaciones · Fresco' };

/** FRESCO-226 AC's "número acotado" (Scope: "ej. 3"). */
const RECOMMENDED_RECIPES_LIMIT = 3;

/**
 * FRESCO-72 — mockup showed "Productos por caducar" (pantry-expiration
 * alerts), but Fresco has no pantry/expiration-tracking feature to source
 * that from (confirmed with the user before building — real notification
 * types are still to be defined, tracked as future work, not invented here).
 * No general notification-generating system exists anywhere in the app yet —
 * `showWelcome` (FRESCO-224), `showRoutes` (FRESCO-225), and
 * `recommendedRecipes` (FRESCO-226) are the first exceptions. FRESCO-234
 * added the first REAL system alert (`paymentFailedAt`, sourced from
 * FRESCO-232's data, already gating `/profile`'s own card) — rendered above
 * the three curated sections since a real alert takes priority. Wire further
 * real notification types/data once that scope is defined.
 */
export default async function NotificationsPage() {
  const supabase = await createClient();
  // FRESCO-483: shared verified session read (React.cache) — no extra GoTrue round trip.
  const { data: { user } } = await getAuthUser();

  // Same conservative-default judgment call as `/profile`'s reads: a real
  // read failure hides the notice rather than crashing the page — worst case
  // it shows once more on a later visit, never breaks navigation.
  let recommendationsFailed = false;
  const [plan, paymentFailedAt, showWelcome, showRoutes, shoppingNotice, unmarkedDishesNotice, monthlySummaryNotice, recommendedRecipes, favoriteRecipeIds] = await Promise.all([
    getUserPlan(supabase, user?.id).catch((error) => {
      // Same conservative-default judgment call as `/profile`'s read: a real
      // read failure defaults to 'free' (hides the payment-failed notice)
      // rather than crashing the page.
      console.error('[/notifications] getUserPlan failed, defaulting to free', error);
      return 'free' as const;
    }),
    getPaymentFailedAt(supabase, user?.id).catch((error) => {
      // Same conservative-default judgment call as `/profile`'s read: a real
      // read failure hides the aviso rather than crashing the page.
      console.error('[/notifications] getPaymentFailedAt failed, defaulting to null', error);
      return null;
    }),
    getShouldShowWelcomeNotice(supabase, user?.id).catch((error) => {
      console.error('[/notifications] getShouldShowWelcomeNotice failed, defaulting to hidden', error);
      return false;
    }),
    getShouldShowRoutesNotice(supabase, user?.id).catch((error) => {
      console.error('[/notifications] getShouldShowRoutesNotice failed, defaulting to hidden', error);
      return false;
    }),
    getShoppingNotice(supabase).catch((error) => {
      // FRESCO-1397: same conservative default as the other notices: a failed read hides the card.
      console.error('[/notifications] getShoppingNotice failed, defaulting to hidden', error);
      return null;
    }),
    getUnmarkedDishesNotice(supabase).catch((error) => {
      // FRESCO-1398: same conservative default: a failed read hides the card.
      console.error('[/notifications] getUnmarkedDishesNotice failed, defaulting to hidden', error);
      return null;
    }),
    getMonthlySummaryNotice(supabase).catch((error) => {
      // FRESCO-1399: same conservative default: a failed read hides the card.
      console.error('[/notifications] getMonthlySummaryNotice failed, defaulting to hidden', error);
      return null;
    }),
    getLatestAvailableRecipes(supabase, { userId: user?.id, limit: RECOMMENDED_RECIPES_LIMIT }).catch((error) => {
      console.error('[/notifications] getLatestAvailableRecipes failed, defaulting to hidden', error);
      recommendationsFailed = true;
      return [];
    }),
    getFavoriteRecipeIds(supabase, user?.id).catch((error) => {
      console.error('[/notifications] getFavoriteRecipeIds failed, defaulting to none favorited', error);
      return new Set<string>();
    }),
  ]);

  const showPaymentFailed = isPaymentFailedAlertActive(plan, paymentFailedAt);

  if (showWelcome) {
    // Marked seen as soon as it's about to render, not on a separate
    // dismiss action — the AC only requires "doesn't come back", and this
    // avoids adding client-side interactivity for a one-time notice.
    await markWelcomeNoticeSeen(supabase, user?.id).catch((error) => {
      console.error('[/notifications] markWelcomeNoticeSeen failed', error);
    });
  }

  // FRESCO-1395: opening the page turns off the bell dot for the recipes published so far, until the next
  // batch. Only when the recommendations were read: if that read failed the person saw no new recipe, so the
  // dot stays on. A failed write leaves it on too, the same conservative call as the welcome notice.
  if (!recommendationsFailed) {
    await markNewRecipesSeen(supabase, user?.id).catch((error) => {
      console.error('[/notifications] markNewRecipesSeen failed', error);
    });
  }

  // FRESCO-1451: the notices that are showing enter one after another, in the order they are listed.
  let enterIndex = 0;
  const nextEnter = () => listEnter(enterIndex++);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center gap-3">
        <Link href="/menu" className={cn(buttonVariants({ variant: 'icon', size: 'sm' }), 'shrink-0')} aria-label="Volver" data-testid="notifications_back_link">
          <ArrowLeft className="size-6" />
        </Link>
        <div className="min-w-0">
          <h1 className="text-h2">Centro de Avisos</h1>
          <p className="text-h6 uppercase text-tertiary">Tus notificaciones</p>
        </div>
      </div>

      {/* FRESCO-234: the real system alert takes priority over curated
          content, so it renders first. */}
      {showPaymentFailed && (
        <div {...nextEnter()}>
          <PaymentFailedNotice paymentFailedAt={paymentFailedAt} />
        </div>
      )}

      {showWelcome && (
        <Card className="mt-6" data-testid="notifications_welcome_card" {...nextEnter()}>
          <CardHeader>
            <div className="flex items-center gap-2">
              <PartyPopper className="size-5 text-primary" aria-hidden="true" />
              <CardTitle as="h2">Bienvenida al Centro de Avisos</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <CardDescription>
              Aquí te iremos avisando de lo importante: recetas que te pueden gustar, las rutas principales de la app y cualquier novedad que valga la pena.
            </CardDescription>
          </CardContent>
        </Card>
      )}

      {showRoutes && <div {...nextEnter()}><RoutesNotice /></div>}

      {/* FRESCO-1399: from day 1 of a month until the summary of the month that ended is opened (no close button). */}
      {monthlySummaryNotice && <div {...nextEnter()}><MonthlySummaryNotice mes={monthlySummaryNotice.mes} /></div>}

      {/* FRESCO-1397: the day after the menu is created, until something is ticked, the week ends or it is closed. */}
      {shoppingNotice && <div {...nextEnter()}><ShoppingNotice semanaIso={shoppingNotice.semanaIso} /></div>}

      {/* FRESCO-1398: while last week has dishes nobody marked, until none is left, it is closed or the next week replaces it. */}
      {unmarkedDishesNotice && <div {...nextEnter()}><UnmarkedDishesNotice semanaIso={unmarkedDishesNotice.semanaIso} platosSinMarcar={unmarkedDishesNotice.platosSinMarcar} /></div>}

      {recommendedRecipes.length > 0 && (
        <div {...nextEnter()}>
          <RecommendedRecipesNotice recipes={recommendedRecipes} favoriteRecipeIds={favoriteRecipeIds} />
        </div>
      )}

      {!showPaymentFailed && !showWelcome && !showRoutes && !shoppingNotice && !unmarkedDishesNotice && !monthlySummaryNotice && recommendedRecipes.length === 0 && (
        <EmptyState
          className="mt-6"
          data-testid="notifications_empty_state"
          icon={<Bell className="size-8 text-tertiary" aria-hidden="true" />}
          title="Sin notificaciones"
          description="Te avisaremos aquí cuando haya algo nuevo."
        />
      )}
    </div>
  );
}
