import type { SupabaseClient } from '@supabase/supabase-js';
import type { MonthlySummaryRaw } from '@/lib/monthly-summary/build';
import type { Database } from '@/lib/supabase/types';
import { z } from 'zod';
import { monthlySummaryFrom } from '@/lib/monthly-summary/from';
import { isSummaryMonth } from '@/lib/monthly-summary/month';
import { UserProfileError } from './user-profile/errors';

/**
 * FRESCO-1399 — the monthly summary of the CURRENTLY authenticated user. The numbers come from
 * `get_monthly_summary` (SECURITY INVOKER, no identity parameter: it can only answer for the session user); which
 * blocks have enough data is decided in `lib/monthly-summary/build.ts`, not here.
 */

const rawWeekSchema = z.object({
  fecha_inicio: z.string(),
  planificados: z.number(),
  cocinados: z.number(),
  descartados: z.number(),
  coste_estimado: z.number().nullable(),
});

/** The jsonb the function returns. Parsed, not cast: a field that drifts must fail loudly, not render as «NaN». */
const rawSummarySchema = z.object({
  mes: z.string(),
  semanas: z.array(rawWeekSchema),
  favoritas: z.object({ total: z.number(), nombres: z.array(z.string()) }),
  presupuesto_semana_euros: z.number().nullable(),
});

/**
 * The raw numbers of `mes` (`YYYY-MM`). Public method: fails fast (throws); a failed read is never «no summary».
 * A month that is not a summary month is refused here, before the database sees it.
 */
export async function getMonthlySummary(client: SupabaseClient<Database>, mes: string): Promise<MonthlySummaryRaw> {
  if (!isSummaryMonth(mes)) {
    throw new UserProfileError(`El mes del resumen no es válido: ${mes}`);
  }

  const { data, error } = await client.rpc('get_monthly_summary', { p_month: mes });

  if (error) {
    throw new UserProfileError(`No se pudo leer el resumen mensual: ${error.message}`);
  }

  const parsed = rawSummarySchema.safeParse(data);

  if (!parsed.success) {
    throw new UserProfileError('El resumen mensual llegó con una forma inesperada.');
  }

  return {
    mes: parsed.data.mes,
    semanas: parsed.data.semanas.map(week => ({
      fechaInicio: week.fecha_inicio,
      planificados: week.planificados,
      cocinados: week.cocinados,
      descartados: week.descartados,
      costeEstimado: week.coste_estimado,
    })),
    favoritas: parsed.data.favoritas,
    presupuestoSemanaEuros: parsed.data.presupuesto_semana_euros,
  };
}

/** The month whose summary the Centro de Avisos announces (FRESCO-1399). */
export interface MonthlySummaryNotice {
  mes: string
}

/**
 * FRESCO-1399 — the summary notice of the CURRENTLY authenticated user, or `null` when there is none: the previous
 * Madrid month, when she planned a menu in it, has not opened its summary and it is not before `desde`. The rule lives
 * in the database (`get_monthly_summary_notice`, SECURITY INVOKER, no identity parameter), so the bell dot of `/menu`
 * and the card of `/notifications` cannot disagree. `desde` is the floor from `MONTHLY_SUMMARY_FROM`. Public method:
 * fails fast (throws), a failed read is never "no notice".
 */
export async function getMonthlySummaryNotice(
  client: SupabaseClient<Database>,
  desde: string = monthlySummaryFrom(),
): Promise<MonthlySummaryNotice | null> {
  const { data, error } = await client.rpc('get_monthly_summary_notice', { p_desde: desde });

  if (error) {
    throw new UserProfileError(`No se pudo comprobar el aviso del resumen mensual: ${error.message}`);
  }

  const row = data?.[0];
  return row ? { mes: row.mes } : null;
}

/**
 * FRESCO-1399 — records that the CURRENTLY authenticated user opened the summary of `mes`, which is what hides its
 * notice and turns the bell dot off. Remembers the HIGHEST month opened: the update only lands when nothing is
 * recorded yet or what is recorded is older, so opening an old month later never brings a newer notice back. Written
 * under the person's own session: the most they can do is hide their own notice. Public method: fails fast (throws).
 */
export async function markMonthlySummaryOpened(
  client: SupabaseClient<Database>,
  { mes, userId }: { mes: string, userId?: string },
): Promise<void> {
  // The month goes into a PostgREST filter below: only a well-formed `YYYY-MM` may get there.
  if (!isSummaryMonth(mes)) {
    throw new UserProfileError(`El mes del resumen no es válido: ${mes}`);
  }

  let resolvedUserId = userId;

  if (!resolvedUserId) {
    const { data: { user }, error: userError } = await client.auth.getUser();

    if (userError || !user) {
      throw new UserProfileError('No hay una sesión autenticada para guardar el perfil.');
    }

    resolvedUserId = user.id;
  }

  const { error } = await client
    .from('user_profiles')
    .update({ resumen_mensual_abierto_mes: mes })
    .eq('id', resolvedUserId)
    .or(`resumen_mensual_abierto_mes.is.null,resumen_mensual_abierto_mes.lt.${mes}`);

  if (error) {
    throw new UserProfileError(`No se pudo guardar el perfil: ${error.message}`);
  }
}
