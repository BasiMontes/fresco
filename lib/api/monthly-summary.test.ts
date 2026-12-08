import { describe, expect, test } from 'bun:test';
import { createMockClient } from '@/lib/fixtures/mock-supabase-client';
import { monthlySummaryFrom } from '@/lib/monthly-summary/from';
import { getMonthlySummary, getMonthlySummaryNotice, markMonthlySummaryOpened } from './monthly-summary';
import { UserProfileError } from './user-profile';

// FRESCO-1399 — the two paths between the monthly summary and the database: reading a month through
// `get_monthly_summary` and remembering the highest month the person opened.

async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  }
  catch (error) {
    return error;
  }
  throw new Error('expected a rejection');
}

const RPC_ANSWER = {
  mes: '2026-11',
  semanas: [{ fecha_inicio: '2026-11-09', planificados: 21, cocinados: 9, descartados: 2, coste_estimado: 79.5 }],
  favoritas: { total: 5, nombres: ['Lentejas', 'Tortilla', 'Merluza'] },
  presupuesto_semana_euros: 80,
};

describe('getMonthlySummaryNotice', () => {
  test('asks for the notice with the floor it is given and names the month the database returns', async () => {
    const { client, callsOf } = createMockClient({ data: [{ mes: '2026-11' }] });

    expect(await getMonthlySummaryNotice(client, '2026-12')).toEqual({ mes: '2026-11' });
    expect(callsOf('rpc')).toEqual([['get_monthly_summary_notice', { p_desde: '2026-12' }]]);
  });

  test('without a floor it uses the configured one, which is December 2026 unless MONTHLY_SUMMARY_FROM says otherwise', async () => {
    const { client, callsOf } = createMockClient({ data: [] });

    await getMonthlySummaryNotice(client);

    expect(callsOf('rpc')).toEqual([['get_monthly_summary_notice', { p_desde: monthlySummaryFrom() }]]);
  });

  test('no row, or no data at all, is no notice', async () => {
    expect(await getMonthlySummaryNotice(createMockClient({ data: [] }).client, '2026-12')).toBeNull();
    expect(await getMonthlySummaryNotice(createMockClient({ data: null }).client, '2026-12')).toBeNull();
  });

  test('a database error is a failure, never "no notice"', async () => {
    const error = await rejectionOf(getMonthlySummaryNotice(createMockClient({ errorMessage: 'boom' }).client, '2026-12'));

    expect(error).toBeInstanceOf(UserProfileError);
    expect((error as Error).message).toContain('boom');
  });
});

describe('getMonthlySummary', () => {
  test('asks the function for that month and maps its answer to the domain shape', async () => {
    const { client, callsOf } = createMockClient({ data: RPC_ANSWER });

    const summary = await getMonthlySummary(client, '2026-11');

    expect(callsOf('rpc')).toEqual([['get_monthly_summary', { p_month: '2026-11' }]]);
    expect(summary).toEqual({
      mes: '2026-11',
      semanas: [{ fechaInicio: '2026-11-09', planificados: 21, cocinados: 9, descartados: 2, costeEstimado: 79.5 }],
      favoritas: { total: 5, nombres: ['Lentejas', 'Tortilla', 'Merluza'] },
      presupuestoSemanaEuros: 80,
    });
  });

  test('keeps a missing cost and a missing budget as null, not as zero', async () => {
    const { client } = createMockClient({
      data: { ...RPC_ANSWER, semanas: [{ ...RPC_ANSWER.semanas[0], coste_estimado: null }], presupuesto_semana_euros: null },
    });

    const summary = await getMonthlySummary(client, '2026-11');

    expect(summary.semanas[0].costeEstimado).toBeNull();
    expect(summary.presupuestoSemanaEuros).toBeNull();
  });

  test('a database error is a failure, never an empty summary', async () => {
    const { client } = createMockClient({ errorMessage: 'boom' });

    const error = await rejectionOf(getMonthlySummary(client, '2026-11'));

    expect(error).toBeInstanceOf(UserProfileError);
    expect((error as Error).message).toContain('boom');
  });

  test('an answer with a different shape fails loudly instead of rendering NaN', async () => {
    const { client } = createMockClient({ data: { ...RPC_ANSWER, semanas: [{ fecha_inicio: '2026-11-09' }] } });

    expect(await rejectionOf(getMonthlySummary(client, '2026-11'))).toBeInstanceOf(UserProfileError);
  });

  test.each(['', 'noviembre', '2026-13', '2026-1', '2025-12', '2026-11-01'])('the month "%s" never reaches the database', async (mes) => {
    const { client, callsOf } = createMockClient({ data: RPC_ANSWER });

    expect(await rejectionOf(getMonthlySummary(client, mes))).toBeInstanceOf(UserProfileError);
    expect(callsOf('rpc')).toEqual([]);
  });
});

describe('markMonthlySummaryOpened', () => {
  test('writes the month on the signed-in person\'s own row, and only when nothing newer is recorded', async () => {
    const { client, callsOf } = createMockClient({ userId: 'user-1' });

    await markMonthlySummaryOpened(client, { mes: '2026-11' });

    expect(callsOf('from')).toEqual([['user_profiles']]);
    expect(callsOf('update')).toEqual([[{ resumen_mensual_abierto_mes: '2026-11' }]]);
    expect(callsOf('eq')).toEqual([['id', 'user-1']]);
    expect(callsOf('or')).toEqual([['resumen_mensual_abierto_mes.is.null,resumen_mensual_abierto_mes.lt.2026-11']]);
  });

  test('uses the id it is given without resolving the session', async () => {
    const { client, callsOf } = createMockClient();

    await markMonthlySummaryOpened(client, { mes: '2026-11', userId: 'user-9' });

    expect(callsOf('auth.getUser')).toEqual([]);
    expect(callsOf('eq')).toEqual([['id', 'user-9']]);
  });

  test('without a session it fails instead of writing', async () => {
    const { client, callsOf } = createMockClient();

    expect(await rejectionOf(markMonthlySummaryOpened(client, { mes: '2026-11' }))).toBeInstanceOf(UserProfileError);
    expect(callsOf('update')).toEqual([]);
  });

  test('a failed write is reported', async () => {
    const { client } = createMockClient({ userId: 'user-1', errorMessage: 'denied' });

    expect(((await rejectionOf(markMonthlySummaryOpened(client, { mes: '2026-11' }))) as Error).message).toContain('denied');
  });

  test.each(['', '2026-11,x', 'x) or (1=1', '2026-13', '2026-11-01'])('the month "%s" never gets into the filter', async (mes) => {
    const { client, callsOf } = createMockClient({ userId: 'user-1' });

    expect(await rejectionOf(markMonthlySummaryOpened(client, { mes }))).toBeInstanceOf(UserProfileError);
    expect(callsOf('or')).toEqual([]);
  });
});
