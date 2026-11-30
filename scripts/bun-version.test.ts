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

  // Vercel ignores `.bun-version` and installs with the Bun of its build container unless the command says
  // otherwise; a lockfile written from scratch by a newer Bun would then be ignored there (FRESCO-1303).
  test('is the Bun that installs the dependencies on Vercel', () => {
    const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8')) as { installCommand?: string };

    expect(vercel.installCommand).toBe(`bunx bun@${wanted} install --frozen-lockfile`);
  });

  test('matches every Bun version a workflow pins', () => {
    const pins = workflowPins();

    expect(pins.length).toBeGreaterThan(0);
    expect(pins.filter(pin => pin.version !== wanted)).toEqual([]);
  });
});
