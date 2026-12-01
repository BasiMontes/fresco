import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';
import type { HouseholdInput } from '@/lib/validation/onboarding';
import { validateHousehold } from '@/lib/validation/onboarding';
import { UserProfileError } from './errors';

/**
 * FRESCO-1333 — updates the household of the CURRENTLY authenticated user. Only the three household
 * columns are written, so it needs no health-data consent and cannot overwrite the rest of the profile.
 * A database trigger marks the current shopping lists stale when the counts change.
 */
export async function updateHousehold(
  client: SupabaseClient<Database>,
  { adultos, ninos }: HouseholdInput,
): Promise<void> {
  const household = validateHousehold({ adultos, ninos });

  if (!household.valid || !Number.isInteger(adultos) || !Number.isInteger(ninos)) {
    throw new UserProfileError(household.message ?? 'El hogar se cuenta en personas enteras.');
  }

  const { data: { user }, error: userError } = await client.auth.getUser();

  if (userError || !user) {
    throw new UserProfileError('No hay una sesión autenticada para guardar el hogar.');
  }

  const { data, error } = await client
    .from('user_profiles')
    .update({ adultos, ninos, num_personas: adultos + ninos })
    .eq('id', user.id)
    .select('id');

  if (error) {
    throw new UserProfileError(`No se pudo guardar el hogar: ${error.message}`);
  }

  if (!data || data.length === 0) {
    throw new UserProfileError('No se encontró el perfil para guardar el hogar.');
  }
}
