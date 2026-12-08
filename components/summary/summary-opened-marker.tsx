'use client';

import { useEffect } from 'react';
import { markMonthlySummaryOpened } from '@/lib/client-api/monthly-summary';

/**
 * FRESCO-1399 — remembers that the person opened the summary of `mes`, which hides its notice in the Centro de Avisos
 * and turns the bell dot off. It runs from the browser, once the page is on screen, and not while the page renders on
 * the server: a GET must not write, and a link prefetched by `next/link` renders the page without anybody opening it.
 *
 * A failed write only means the notice may show once more on a later visit; it never breaks the summary.
 */
export function SummaryOpenedMarker({ mes }: { mes: string }) {
  useEffect(() => {
    markMonthlySummaryOpened({ mes }).catch((error) => {
      console.error('[SummaryOpenedMarker] markMonthlySummaryOpened failed', error);
    });
  }, [mes]);

  return null;
}
