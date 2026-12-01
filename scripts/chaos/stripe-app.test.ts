/**
 * FRESCO-1286: the launcher of the Stripe experiments must never hand the app a real key. It is run here from a
 * throwaway checkout with a stub `supabase` and a stub `next` that prints what it was given.
 */
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

let root: string;

function stub(path: string, body: string) {
  writeFileSync(path, `#!/bin/sh\n${body}\n`);
  chmodSync(path, 0o755);
}

function launch(api = 'http://127.0.0.1:54321') {
  const run = Bun.spawnSync(['bash', join(root, 'scripts/chaos/stripe-app.sh')], {
    env: { PATH: `${join(root, 'bin')}:${process.env.PATH}`, HOME: root, STUB_API: api, STRIPE_SECRET_KEY: 'sk_live_from_the_shell', RESEND_API_KEY: 're_from_the_shell' },
  });
  return { code: run.exitCode, out: run.stdout.toString() };
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'stripe-app-'));
  for (const dir of ['bin', 'scripts/chaos', 'node_modules/.bin']) { mkdirSync(join(root, dir), { recursive: true }); }
  copyFileSync(join(import.meta.dir, 'stripe-app.sh'), join(root, 'scripts/chaos/stripe-app.sh'));
  stub(join(root, 'bin/supabase'), 'printf \'{"API_URL":"%s","ANON_KEY":"local-anon","SERVICE_ROLE_KEY":"local-service"}\' "$STUB_API"');
  stub(join(root, 'node_modules/.bin/next'), 'echo "ARGS $*"; env');
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('stripe-app.sh (FRESCO-1286)', () => {
  test('starts the app against the fake and the local stack, with nothing from the shell', () => {
    const { code, out } = launch();
    expect(code).toBe(0);
    expect(out).toContain('ARGS dev --webpack -p 3100');
    expect(out).toContain('STRIPE_FAKE_API_URL=http://127.0.0.1:12111');
    expect(out).toContain('STRIPE_SECRET_KEY=sk_test_chaos_dummy');
    expect(out).toContain('NEXT_PUBLIC_SUPABASE_FUNCTIONS_URL=http://127.0.0.1:54321/functions/v1');
    expect(out).toContain('SUPABASE_SERVICE_ROLE_KEY=local-service');
    expect(out).not.toContain('_from_the_shell');
  });

  test.each(['.env', '.env.local', '.env.development', '.env.development.local'])('refuses a checkout with %s, which Next would load', (file) => {
    writeFileSync(join(root, file), '');
    const { code, out } = launch();
    expect(code).toBe(9);
    expect(out).toContain(`refusing: ${file}`);
    expect(out).not.toContain('ARGS');
  });

  test('refuses a stack that is not on this machine', () => {
    const { code, out } = launch('https://example.supabase.co');
    expect(code).toBe(9);
    expect(out).not.toContain('ARGS');
  });
});
