import type { SendDailyMealPushResponse } from '../../../api/schemas/api-contracts.types.ts'

export type { SendDailyMealPushResponse }

/** One row from the `get_daily_meal_push_targets` RPC. */
export interface DailyPushTargetRow {
  subscription_id: string
  user_id: string
  endpoint: string
  p256dh: string
  auth: string
  platos: string[]
}
