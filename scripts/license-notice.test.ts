import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';

/**
 * FRESCO-1347 (audits 12 and 13, finding F1): the MIT licence has one condition, that the copyright
 * notice stays in every copy. This repository started from the UPEX Galaxy boilerplate and still ships
 * its code under `cli/`, so the upstream line must stay above the owner's line. Two web edits removed
 * it on 2026-11-27 and nothing noticed; this test is the thing that notices.
 */

const lines = readFileSync(new URL('../LICENSE', import.meta.url), 'utf8').split('\n');

describe('LICENSE copyright notice', () => {
  test('keeps the UPEX Galaxy notice on line 3', () => {
    expect(lines[2]).toBe('Copyright (c) 2026 UPEX Galaxy');
  });

  test('keeps the owner notice on line 4', () => {
    expect(lines[3]).toBe('Copyright (c) 2026 Basilio Montes');
  });
});
