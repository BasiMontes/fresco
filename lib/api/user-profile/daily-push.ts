import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';
import { UserProfileError } from './errors';

/**
 * FRESCO-1210: whether the signed-in person switched on the daily push that names today's dishes
 * (`user_profiles.aviso_diario_push`, off by default). A missing profile row reads as off. Public
 * method: a real read failure throws, and the caller decides what the switch shows then.
 */
export async function getDailyMealPushEnabled(
  client: SupabaseClient<Database>,
  userId: string | undefined,
): Promise<boolean> {
  let resolvedUserId = userId;

  if (!resolvedUserId) {
    const { data: { user }, error: userError } = await client.auth.getUser();

    if (userError || !user) {
      throw new UserProfileError('No hay una sesión autenticada para leer el aviso diario.');
    }

    resolvedUserId = user.id;
  }

  const { data, error } = await client
    .from('user_profiles')
    .select('aviso_diario_push')
    .eq('id', resolvedUserId)
    .maybeSingle();

  if (error) {
    throw new UserProfileError(`No se pudo leer el aviso diario: ${error.message}`);
  }

  return data?.aviso_diario_push ?? false;
}

/**
 * Switches the daily push on or off for the signed-in person, under their own session: the most they can
 * do is turn their own notice on or off. Answers the state the database recorded, so the switch shows what
 * was saved and never a guess. A person with no profile row has nothing to update, which is an error.
 */
export async function setDailyMealPushEnabled(
  client: SupabaseClient<Database>,
  enabled: boolean,
): Promise<boolean> {
  const { data: { user }, error: userError } = await client.auth.getUser();

  if (userError || !user) {
    throw new UserProfileError('No hay una sesión autenticada para guardar el aviso diario.');
  }

  const { data, error } = await client
    .from('user_profiles')
    .update({ aviso_diario_push: enabled })
    .eq('id', user.id)
    .select('aviso_diario_push');

  if (error) {
    throw new UserProfileError(`No se pudo guardar el aviso diario: ${error.message}`);
  }
  if (!data || data.length !== 1) {
    throw new UserProfileError('No se pudo guardar el aviso diario: no hay un perfil que actualizar.');
  }

  return data[0].aviso_diario_push;
}
