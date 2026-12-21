import { describe, expect, test } from 'bun:test';
import { listEnter, STAGGER_CAP } from '@/components/ui/list-enter';

// FRESCO-1451 — the stateless twin of `useListEnterAnimation`, for screens rendered on the server.

describe('listEnter', () => {
  test('marks the element and staggers it by its position', () => {
    expect(listEnter(0)).toEqual({ 'data-list-enter': '', 'style': { '--enter-index': 0 } });
    expect(listEnter(3)).toEqual({ 'data-list-enter': '', 'style': { '--enter-index': 3 } });
  });

  test('caps the stagger so the tail of a long list is not held back', () => {
    expect(STAGGER_CAP).toBe(8);
    expect(listEnter(8).style).toEqual({ '--enter-index': 8 });
    expect(listEnter(40).style).toEqual({ '--enter-index': 8 });
  });
});
