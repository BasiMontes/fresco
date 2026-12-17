import { afterEach, beforeEach, describe, expect, setSystemTime, test } from 'bun:test';
import { StrictMode } from 'react';
import { renderWithProviders } from '@/tests/component-render';
import { VisitBeacon } from './visit-beacon';

/**
 * FRESCO-1436 — the beacon tells the server the person is here, once per notice day. It covers what the
 * proxy cannot: moving around an open tab, and coming back to a tab or an installed app that was left
 * open. Tests: one report on mount, none while the tab is hidden, none again the same day, a new one when
 * the notice day changes, a retry after a failure, and no output.
 */

interface Call { url: string, method: string | undefined }

let calls: Call[];
let respondOk: boolean;
let rejectNetwork: boolean;
const originalFetch = globalThis.fetch;
const visibilityDescriptor = Object.getOwnPropertyDescriptor(document, 'visibilityState');

function setVisibility(value: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { value, configurable: true });
}

async function flush() {
  await Promise.resolve();
  await Promise.resolve();
}

async function becomeVisible() {
  setVisibility('visible');
  document.dispatchEvent(new Event('visibilitychange'));
  await flush();
}

beforeEach(() => {
  calls = [];
  respondOk = true;
  rejectNetwork = false;
  setSystemTime(new Date('2026-12-17T10:00:00Z'));
  setVisibility('visible');
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), method: init?.method });
    if (rejectNetwork) { throw new TypeError('offline'); }
    return new Response(null, { status: respondOk ? 204 : 500 });
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  setSystemTime();
  if (visibilityDescriptor) { Object.defineProperty(document, 'visibilityState', visibilityDescriptor); }
  else { Reflect.deleteProperty(document, 'visibilityState'); }
});

describe('VisitBeacon', () => {
  test('reports the visit once when it mounts on a visible page, and renders nothing', async () => {
    const { container } = renderWithProviders(<VisitBeacon />);
    await flush();

    expect(calls).toEqual([{ url: '/api/visit', method: 'POST' }]);
    expect(container).toBeEmptyDOMElement();
  });

  test('says nothing while the tab is hidden, and reports when it becomes visible', async () => {
    setVisibility('hidden');
    renderWithProviders(<VisitBeacon />);
    await flush();
    expect(calls).toHaveLength(0);

    await becomeVisible();
    expect(calls).toHaveLength(1);
  });

  test('does not report again the same notice day, however often the tab comes back', async () => {
    renderWithProviders(<VisitBeacon />);
    await flush();

    await becomeVisible();
    await becomeVisible();

    expect(calls).toHaveLength(1);
  });

  test('reports again when a tab left open crosses into a new notice day', async () => {
    renderWithProviders(<VisitBeacon />);
    await flush();

    // 18:00 UTC sharp opens the next notice day.
    setSystemTime(new Date('2026-12-17T18:00:00Z'));
    await becomeVisible();

    expect(calls).toHaveLength(2);
  });

  test('tries again on the next visible moment after the server answered an error', async () => {
    respondOk = false;
    renderWithProviders(<VisitBeacon />);
    await flush();
    expect(calls).toHaveLength(1);

    respondOk = true;
    await becomeVisible();

    expect(calls).toHaveLength(2);
  });

  test('tries again after a network failure, and never throws', async () => {
    rejectNetwork = true;
    renderWithProviders(<VisitBeacon />);
    await flush();

    rejectNetwork = false;
    await becomeVisible();

    expect(calls).toHaveLength(2);
  });

  test('reports once under React Strict Mode, which mounts the effect twice in development', async () => {
    renderWithProviders(<StrictMode><VisitBeacon /></StrictMode>);
    await flush();

    expect(calls).toHaveLength(1);
  });

  test('stops listening when it unmounts', async () => {
    const { unmount } = renderWithProviders(<VisitBeacon />);
    await flush();
    unmount();

    setSystemTime(new Date('2026-12-17T18:00:00Z'));
    await becomeVisible();

    expect(calls).toHaveLength(1);
  });
});
