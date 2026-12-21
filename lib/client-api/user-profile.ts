import { dismissShoppingNotice as dismissShoppingNoticeFor, dismissUnmarkedDishesNotice as dismissUnmarkedDishesNoticeFor, getPlanTierForAnalytics as getPlanTierForAnalyticsFor, markRoutesNoticeDismissed as markRoutesNoticeDismissedFor, markTourSeen as markTourSeenFor, setDailyMealPushEnabled as setDailyMealPushEnabledFor, updateHousehold as updateHouseholdFor, updateNombre as updateNombreFor, upsertUserProfile as upsertUserProfileFor } from '@/lib/api/user-profile';
import { readCookieConsentRecordClient } from '@/lib/consent/cookie-consent';
import { createClient } from '@/lib/supabase/client';

/** ADR-0041: `lib/api/user-profile` bound to the signed-in browser session. */

/** Never throws: any failure reads as `'free'` (an analytics property must not break a flow). */
export async function getPlanTierForAnalytics(userId: Parameters<typeof getPlanTierForAnalyticsFor>[1]) {
  return getPlanTierForAnalyticsFor(createClient(), userId);
}

export async function updateHousehold(household: Parameters<typeof updateHouseholdFor>[1]) {
  return updateHouseholdFor(createClient(), household);
}

export async function markRoutesNoticeDismissed(userId?: Parameters<typeof markRoutesNoticeDismissedFor>[1]) {
  return markRoutesNoticeDismissedFor(createClient(), userId);
}

/** FRESCO-1397: the signed-in person closes the "Hacer la compra" notice of a week. */
export async function dismissShoppingNotice(target: Parameters<typeof dismissShoppingNoticeFor>[1]) {
  return dismissShoppingNoticeFor(createClient(), target);
}

/** FRESCO-1398: the signed-in person closes the "Platos sin marcar" notice of a week. */
export async function dismissUnmarkedDishesNotice(target: Parameters<typeof dismissUnmarkedDishesNoticeFor>[1]) {
  return dismissUnmarkedDishesNoticeFor(createClient(), target);
}

/** FRESCO-1197: records that the signed-in person has seen, skipped or closed the first-visit tour. */
export async function markTourSeen(userId?: Parameters<typeof markTourSeenFor>[1]) {
  return markTourSeenFor(createClient(), userId);
}

export async function updateNombre(nombre: Parameters<typeof updateNombreFor>[1]) {
  return updateNombreFor(createClient(), nombre);
}

/**
 * FRESCO-919 (ADR-0044): carries the cookie-banner decision into the row so the
 * server can read it. No decision yet leaves the column untouched (null = no
 * consent), and an existing value is never overwritten with a stale one: the
 * cookie is the browser's latest word.
 */
export async function upsertUserProfile(profile: Parameters<typeof upsertUserProfileFor>[1]) {
  const record = readCookieConsentRecordClient();
  return upsertUserProfileFor(createClient(), record === null
    ? profile
    : {
        ...profile,
        analytics_consent: record.decision === 'accepted',
        analytics_consent_version: record.version,
        analytics_consent_at: new Date(record.decidedAt * 1000).toISOString(),
      });
}

/** FRESCO-1210: the signed-in person switches the daily push on or off; answers the state the database recorded. */
export async function setDailyMealPushEnabled(enabled: Parameters<typeof setDailyMealPushEnabledFor>[1]) {
  return setDailyMealPushEnabledFor(createClient(), enabled);
}
