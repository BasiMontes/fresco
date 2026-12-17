import { describe, expect, it } from 'bun:test';
import { isPageVisit, noticeDayStart, subjectOf } from './daily-visit';

/** FRESCO-1393: the same notice day as the SQL `notice_day_start`, 18:00 UTC to 18:00 UTC. */
describe('noticeDayStart', () => {
  it('a visit before 18:00 UTC belongs to the notice day that started the evening before', () => {
    expect(noticeDayStart(new Date('2026-12-06T17:59:59Z')).toISOString()).toBe('2026-12-05T18:00:00.000Z');
  });

  it('18:00 UTC sharp opens a new notice day', () => {
    expect(noticeDayStart(new Date('2026-12-06T18:00:00Z')).toISOString()).toBe('2026-12-06T18:00:00.000Z');
  });

  it('does not depend on the time zone of the machine', () => {
    expect(noticeDayStart(new Date('2026-03-29T23:30:00+02:00')).toISOString()).toBe('2026-03-29T18:00:00.000Z');
  });
});

/** FRESCO-1393 review: the push makes the browser fetch the notification icon and the service worker on its own. */
describe('isPageVisit', () => {
  const visit = (headers: Record<string, string>) => isPageVisit(new Headers(headers));

  it('a document navigation is a visit; an image, a script or an iframe is not', () => {
    expect(visit({ 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate' })).toBe(true);
    expect(visit({ 'sec-fetch-dest': 'image', 'sec-fetch-mode': 'no-cors' })).toBe(false);
    expect(visit({ 'sec-fetch-dest': 'serviceworker', 'service-worker': 'script' })).toBe(false);
    expect(visit({ 'sec-fetch-dest': 'iframe', 'sec-fetch-mode': 'navigate' })).toBe(false);
  });

  // FRESCO-1436: Next 16 deletes `rsc` and the prefetch headers before `proxy.ts` runs, so an App Router
  // navigation reaches the proxy as a plain fetch. It cannot be told apart from a prefetch there, and is
  // not counted here: `POST /api/visit` (the VisitBeacon) records it from the page instead.
  it('an App Router fetch is not a visit for the proxy, with or without the headers Next removes', () => {
    expect(visit({ 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'cors', 'accept': '*/*' })).toBe(false);
    expect(visit({ 'rsc': '1', 'sec-fetch-dest': 'empty' })).toBe(false);
  });

  it('a fetch from the page is not a visit', () => {
    expect(visit({ 'sec-fetch-dest': 'empty', 'accept': 'application/json' })).toBe(false);
  });

  it('without Fetch Metadata only a request for HTML counts', () => {
    expect(visit({ accept: 'text/html,application/xhtml+xml' })).toBe(true);
    expect(visit({ accept: 'image/avif,image/webp,*/*' })).toBe(false);
  });
});

describe('subjectOf', () => {
  it('reads sub from a base64url payload, unpadded and with url-safe characters', () => {
    const payload = btoa(JSON.stringify({ sub: 'b7f0?>~user', exp: 1 })).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
    expect(subjectOf(`h.${payload}.s`)).toBe('b7f0?>~user');
  });

  it('a missing or broken token has no subject', () => {
    expect(subjectOf(undefined)).toBeUndefined();
    expect(subjectOf('not-a-jwt')).toBeUndefined();
    expect(subjectOf('h.%%%.s')).toBeUndefined();
  });
});
