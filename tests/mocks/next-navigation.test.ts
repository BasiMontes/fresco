import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';

/**
 * FRESCO-1433: `mock.module` is process-global, so a second registration of `next/navigation` in a test file
 * changes what every file that runs after it gets. `components-pages.test.tsx` registered its own with a plain
 * `notFound`, and `app/(app)/resumen/page.test.tsx` (which calls `notFound.mockClear()`) failed all 15 tests in CI
 * whenever bun loaded the first before the second. One shared mock, and a test that fails when a file adds its own.
 */
describe('the shared next/navigation mock', () => {
  test('is the only place that mocks next/navigation', () => {
    const offenders = [...new Bun.Glob('{app,components,lib,tests}/**/*.test.{ts,tsx}').scanSync('.')]
      .filter(file => /mock\.module\(\s*['"]next\/navigation['"]/.test(readFileSync(file, 'utf8')));

    expect(offenders).toEqual([]);
  });
});
