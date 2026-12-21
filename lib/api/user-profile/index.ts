// FRESCO-809 — `user-profile.ts` (692 lines) split by domain. This barrel keeps
// `@/lib/api/user-profile` as the one import path for every caller.
export { getUserPresupuestoSemana } from './budget';
export { getHasHealthDataConsent, getNoticeEmailsEnabled } from './consent';
export { getDailyMealPushEnabled, setDailyMealPushEnabled } from './daily-push';
export { UserProfileError } from './errors';
export { updateHousehold } from './household';
export { getUserNombre, updateNombre } from './nombre';
export type { ShoppingNotice, UnmarkedDishesNotice } from './notices';
export { dismissShoppingNotice, dismissUnmarkedDishesNotice, getHasUnseenNotifications, getShoppingNotice, getShouldShowRoutesNotice, getShouldShowWelcomeNotice, getUnmarkedDishesNotice, markNewRecipesSeen, markRoutesNoticeDismissed, markWelcomeNoticeSeen } from './notices';
export { getPaymentFailedAt, getPlanTierForAnalytics, getUserPlan, getUserProEntitlement, getUserTrialAvailable, isPaymentFailedAlertActive } from './plan';
export type { OnboardingProfilePayload, SavedOnboardingProfile } from './profile';
export { getUserDietaryPreferences, getUserOnboardingProfile, hasUserProfile, upsertUserProfile } from './profile';
export { getHasSeenTour, markTourSeen } from './tour';
