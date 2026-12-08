import { markMonthlySummaryOpened as markMonthlySummaryOpenedFor } from '@/lib/api/monthly-summary';
import { createClient } from '@/lib/supabase/client';

/** ADR-0041: `lib/api/monthly-summary` bound to the signed-in browser session. */

/** FRESCO-1399: the signed-in person opened the summary of a month, which hides its notice. */
export async function markMonthlySummaryOpened(target: Parameters<typeof markMonthlySummaryOpenedFor>[1]) {
  return markMonthlySummaryOpenedFor(createClient(), target);
}
