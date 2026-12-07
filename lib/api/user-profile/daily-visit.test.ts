import { describe, expect, it } from 'bun:test';
import { noticeDayStart } from './daily-visit';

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
