import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { renderWithProviders, screen } from '@/tests/component-render';
import { NextImageStub } from './next-image';

/**
 * FRESCO-1366: `mock.module` is process-global, so a second stub of `next/image` in a test file changes what
 * every file that runs after it renders. One shared stub, and a test that fails when a file adds its own.
 */
describe('the shared next/image stub', () => {
  test('keeps the class, the size and the alt text of the image it stands for', () => {
    renderWithProviders(<NextImageStub src="/a.png" alt="Una foto" className="rounded-sm" width={10} height={20} sizes="100vw" />);

    const image = screen.getByRole('img');
    expect(image).toHaveAttribute('alt', 'Una foto');
    expect(image.className).toBe('rounded-sm');
    expect(image).toHaveAttribute('width', '10');
    expect(image).toHaveAttribute('height', '20');
  });

  test('is the only place that mocks next/image', () => {
    const offenders = [...new Bun.Glob('{app,components,lib,tests}/**/*.test.{ts,tsx}').scanSync('.')]
      .filter(file => /mock\.module\(\s*['"]next\/image['"]/.test(readFileSync(file, 'utf8')));

    expect(offenders).toEqual([]);
  });
});
