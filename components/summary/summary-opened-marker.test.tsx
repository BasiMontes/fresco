import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import * as clientApi from '@/lib/client-api/monthly-summary';
import { renderWithProviders } from '@/tests/component-render';
import { SummaryOpenedMarker } from './summary-opened-marker';

// FRESCO-1399 — opening the summary is what turns its notice off. It must happen from the browser, once, and a failed
// write must never break the page.

let markSpy: ReturnType<typeof spyOn<typeof clientApi, 'markMonthlySummaryOpened'>>;
let errorSpy: ReturnType<typeof spyOn<typeof console, 'error'>>;

beforeEach(() => {
  markSpy = spyOn(clientApi, 'markMonthlySummaryOpened').mockResolvedValue(undefined);
  errorSpy = spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  markSpy.mockRestore();
  errorSpy.mockRestore();
});

describe('SummaryOpenedMarker', () => {
  test('records the month once the page is on screen', () => {
    renderWithProviders(<SummaryOpenedMarker mes="2026-11" />);

    expect(markSpy).toHaveBeenCalledTimes(1);
    expect(markSpy).toHaveBeenCalledWith({ mes: '2026-11' });
  });

  test('draws nothing', () => {
    const { container } = renderWithProviders(<SummaryOpenedMarker mes="2026-11" />);

    expect(container).toBeEmptyDOMElement();
  });

  test('a failed write is logged and nothing else happens', async () => {
    markSpy.mockRejectedValue(new Error('offline'));

    renderWithProviders(<SummaryOpenedMarker mes="2026-11" />);
    await Promise.resolve();
    await Promise.resolve();

    expect(errorSpy).toHaveBeenCalledTimes(1);
  });
});
