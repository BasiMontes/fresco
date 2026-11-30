import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'bun:test';

// FRESCO-1240: `.bun-version` is what `.husky/pre-push` compares the local Bun with. CI pins its own copy in
// `BUN_VERSION` of a workflow, or writes it straight into the `bun-version` input of `setup-bun`
// (FRESCO-1303); if any of them drifts, the hook would ask for a version CI does not run.

const root = join(import.meta.dir, '..');
const wanted = readFileSync(join(root, '.bun-version'), 'utf8').trim();

function workflowPins(): { file: string, version: string }[] {
  const dir = join(root, '.github', 'workflows');
  return readdirSync(dir)
    .filter(name => /\.ya?ml$/.test(name))
    .flatMap((name) => {
      const text = readFileSync(join(dir, name), 'utf8');
      return [...text.matchAll(/^\s*(?:BUN_VERSION|bun-version):\s*['"]?([^'"\s#]+)/gm)]
        .map(match => ({ file: name, version: match[1] }))
        // `${{ env.BUN_VERSION }}` is checked where the variable is declared.
        .filter(pin => !pin.version.startsWith('$'));
    });
}

describe('.bun-version', () => {
  test('is a plain x.y.z version', () => {
    expect(wanted).toMatch(/^\d+\.\d+\.\d+$/);
  });

  // Vercel installs with the Bun of its build container, older than `.bun-version`, which it ignores
  // (FRESCO-1303). A lockfile written from scratch by Bun 1.4.4 gets `lockfileVersion` 2, unreadable by that
  // Bun: Vercel would drop it and resolve dependencies on its own. If this fails, restore the committed
  // `bun.lock` and change it with `bun add` / `bun update`, which keep its version. Raise the number only
  // once the Bun in Vercel's build log reads it.
  test('keeps bun.lock in a format the Bun on Vercel can read', () => {
    const lock = readFileSync(join(root, 'bun.lock'), 'utf8');

    expect(lock.match(/"lockfileVersion":\s*(\d+)/)?.[1]).toBe('1');
  });

  test('matches every Bun version a workflow pins', () => {
    const pins = workflowPins();

    expect(pins.length).toBeGreaterThan(0);
    expect(pins.filter(pin => pin.version !== wanted)).toEqual([]);
  });
});
