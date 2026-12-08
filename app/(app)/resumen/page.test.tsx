import type { MonthlySummaryRaw } from '@/lib/monthly-summary/build';
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';
import { notFound } from 'next/navigation';
import * as summaryApi from '@/lib/api/monthly-summary';
import * as clientApi from '@/lib/client-api/monthly-summary';
import * as madridDate from '@/lib/date/madrid-date';
import { renderWithProviders, screen } from '@/tests/component-render';
import '@/tests/mocks/next-navigation';

// FRESCO-1399 — /resumen?mes=YYYY-MM. Only a month that is over, and in which the person planned a menu, has a
// summary: anything else is a 404, never a half-empty page. A database failure is not "no summary": it throws.
// Only the client, the redirect and the reads are replaced.

void mock.module('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: 'user-1' } }, error: null }) } }),
}));

const { default: ResumenPage } = await import('./page');

const notFoundMock = notFound as unknown as ReturnType<typeof mock>;

const RAW: MonthlySummaryRaw = {
  mes: '2026-11',
  semanas: [{ fechaInicio: '2026-11-09', planificados: 21, cocinados: 4, descartados: 0, costeEstimado: null }],
  favoritas: { total: 0, nombres: [] },
  presupuestoSemanaEuros: null,
};

let readSpy: ReturnType<typeof spyOn<typeof summaryApi, 'getMonthlySummary'>>;
let markSpy: ReturnType<typeof spyOn<typeof clientApi, 'markMonthlySummaryOpened'>>;
let todaySpy: ReturnType<typeof spyOn<typeof madridDate, 'hoyEnMadrid'>>;

beforeEach(() => {
  notFoundMock.mockClear();
  notFoundMock.mockImplementation(() => { throw new Error('NEXT_NOT_FOUND'); });
  readSpy = spyOn(summaryApi, 'getMonthlySummary').mockResolvedValue(RAW);
  markSpy = spyOn(clientApi, 'markMonthlySummaryOpened').mockResolvedValue(undefined);
  todaySpy = spyOn(madridDate, 'hoyEnMadrid').mockReturnValue('2026-12-08');
});

afterEach(() => {
  notFoundMock.mockImplementation(() => {});
  for (const spy of [readSpy, markSpy, todaySpy]) { spy.mockRestore(); }
});

const page = async (mes?: string | string[]) => ResumenPage({ searchParams: Promise.resolve({ mes }) });

describe('ResumenPage', () => {
  test('a month that is over and has a menu shows its summary', async () => {
    renderWithProviders(await page('2026-11'));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tu noviembre en Fresco');
    expect(readSpy).toHaveBeenCalledWith(expect.anything(), '2026-11');
  });

  test('opening it records the month, from the browser marker', async () => {
    renderWithProviders(await page('2026-11'));

    expect(markSpy).toHaveBeenCalledWith({ mes: '2026-11' });
  });

  test.each([undefined, '', 'noviembre', '2026-13', '2026-1', '2025-12', '2026-11-01'])('the month %p is a 404 and never reaches the database', async (mes) => {
    await expect(page(mes)).rejects.toThrow('NEXT_NOT_FOUND');
    expect(readSpy).not.toHaveBeenCalled();
  });

  test('a month given twice is a 404', async () => {
    await expect(page(['2026-11', '2026-10'])).rejects.toThrow('NEXT_NOT_FOUND');
  });

  test('the month that is still running and the next one have no summary yet', async () => {
    await expect(page('2026-12')).rejects.toThrow('NEXT_NOT_FOUND');
    await expect(page('2027-01')).rejects.toThrow('NEXT_NOT_FOUND');
    expect(readSpy).not.toHaveBeenCalled();
  });

  test('the first day of the next month already has the summary of the month that ended', async () => {
    todaySpy.mockReturnValue('2027-01-01');
    readSpy.mockResolvedValue({ ...RAW, mes: '2026-12', semanas: [{ ...RAW.semanas[0], fechaInicio: '2026-12-07' }] });

    renderWithProviders(await page('2026-12'));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tu diciembre en Fresco');
  });

  test('a month in which she planned no menu is a 404', async () => {
    readSpy.mockResolvedValue({ ...RAW, semanas: [] });

    await expect(page('2026-11')).rejects.toThrow('NEXT_NOT_FOUND');
    expect(markSpy).not.toHaveBeenCalled();
  });

  test('a month whose menus have no dish in them is a 404 too', async () => {
    readSpy.mockResolvedValue({ ...RAW, semanas: [{ ...RAW.semanas[0], planificados: 0, cocinados: 0 }] });

    await expect(page('2026-11')).rejects.toThrow('NEXT_NOT_FOUND');
    expect(markSpy).not.toHaveBeenCalled();
  });

  test('a failed read is an error, not a 404', async () => {
    readSpy.mockRejectedValue(new Error('database down'));

    await expect(page('2026-11')).rejects.toThrow('database down');
    expect(notFoundMock).not.toHaveBeenCalled();
  });
});
