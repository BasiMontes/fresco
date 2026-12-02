import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'bun:test';
import { checkSpecCompliance, cleanContextFiles, hasCleanContextReviewer, matrixRows, parseChangedFiles, requiresRecord, reviewLine, specComplianceSection } from './check-pr-spec-compliance';

const MATRIX = '| criterion | covered_by | evidence | status |\n| --- | --- | --- | --- |\n| 1. It works | `test:a.test.ts` | 3 pass | covered |\n';
const body = (section: string) => `## Summary\n\ntext\n\n## Spec compliance\n\nReview: no findings.\n\n${section}\n## Other\n\nmore\n`;

describe('requiresRecord', () => {
  test.each(['feat: x', 'feat(FRESCO-1): x', 'fix(FRESCO-1)!: x', 'Fix(x): y', '  fix: x'])('%s needs it', (title) => {
    expect(requiresRecord(title)).toBe(true);
  });

  test.each(['chore: x', 'docs(FRESCO-1): x', 'refactor: x', 'test: x', 'feature: x', 'fixup: x', 'Merge branch'])('%s does not', (title) => {
    expect(requiresRecord(title)).toBe(false);
  });
});

describe('specComplianceSection', () => {
  test('reads up to the next level-2 heading', () => {
    const section = specComplianceSection(body(MATRIX));
    expect(section).toContain('Review: no findings.');
    expect(section).not.toContain('more');
  });

  test('is null when the heading is missing or only mentioned in prose', () => {
    expect(specComplianceSection('## Summary\n\nsee spec compliance elsewhere\n')).toBeNull();
  });
});

describe('matrixRows', () => {
  test('counts rows below the separator, not the header', () => {
    expect(matrixRows(MATRIX)).toHaveLength(1);
  });

  test('ignores a header with no row and a row of empty cells', () => {
    expect(matrixRows('| a | b |\n| --- | --- |\n')).toHaveLength(0);
    expect(matrixRows('| a | b |\n| --- | --- |\n|  |  |\n')).toHaveLength(0);
  });
});

describe('checkSpecCompliance', () => {
  test('passes a feat PR whose body has the section with a matrix row', () => {
    expect(checkSpecCompliance('feat(FRESCO-1): x', body(MATRIX)).ok).toBe(true);
  });

  test('fails a fix PR with no Spec compliance section', () => {
    const verdict = checkSpecCompliance('fix(FRESCO-1): x', '## Summary\n\ntext\n');
    expect(verdict.ok).toBe(false);
    expect(verdict.message).toContain('needs a "## Spec compliance" section');
  });

  test('fails a feat PR whose section has no matrix row', () => {
    const verdict = checkSpecCompliance('feat: x', body('Review: ok.\n'));
    expect(verdict.ok).toBe(false);
    expect(verdict.message).toContain('no matrix row');
  });

  test('does not ask for the record on chore, docs or test PRs', () => {
    expect(checkSpecCompliance('chore: x', '').ok).toBe(true);
    expect(checkSpecCompliance('docs(FRESCO-1): x', '').ok).toBe(true);
  });

  test('handles an empty body and Windows line endings', () => {
    expect(checkSpecCompliance('feat: x', '').ok).toBe(false);
    expect(checkSpecCompliance('feat: x', body(MATRIX).replace(/\n/g, '\r\n')).ok).toBe(true);
  });
});

describe('cleanContextFiles (FRESCO-1368)', () => {
  test.each([
    'lib/billing/reconcile.ts',
    'app/api/stripe/webhook/route.ts',
    'app/api/cron/stripe-reconcile/route.ts',
    'supabase/migrations/20261202000000_x.sql',
    'app/auth/callback/route.ts',
    'app/api/auth/login/route.ts',
    'lib/auth/session.ts',
    'proxy.ts',
    'lib/stripe.ts',
    'lib/stripe-api-version.ts',
    'lib/stripe-checkout-branding.ts',
    'supabase/functions/_shared/stripe-billing.ts',
    'supabase/functions/delete-account/index.ts',
    'supabase/functions/_shared/auth.ts',
    'lib/supabase/server.ts',
    'lib/supabase/service.ts',
    'lib/client-api/auth.ts',
  ])('%s needs a clean-context review', (file) => {
    expect(cleanContextFiles([file])).toEqual([file]);
  });

  test.each(['lib/billing-notes.md', 'lib/menu/budget-warning.ts', 'app/api/cron/other/route.ts', 'docs/proxy.ts', 'supabase/functions/x/index.ts'])('%s does not', (file) => {
    expect(cleanContextFiles([file])).toEqual([]);
  });

  test('keeps only the sensitive files of a mixed list', () => {
    expect(cleanContextFiles(['README.md', 'proxy.ts', 'lib/menu/a.ts'])).toEqual(['proxy.ts']);
  });
});

describe('parseChangedFiles', () => {
  test('one path per line, blanks and Windows line endings dropped', () => {
    expect(parseChangedFiles('a.ts\r\n\r\n b.ts \n')).toEqual(['a.ts', 'b.ts']);
    expect(parseChangedFiles('')).toEqual([]);
  });
});

describe('reviewLine and hasCleanContextReviewer', () => {
  test('reads the verdict after Review:, with bold and list markers', () => {
    expect(reviewLine('Review: no findings.\n')).toBe('no findings.');
    expect(reviewLine('- **Review:** two findings\n')).toBe('two findings');
  });

  test('is null with no line or an empty verdict', () => {
    expect(reviewLine('| a | b |\n')).toBeNull();
    expect(reviewLine('Review:   \n')).toBeNull();
  });

  test('skips an empty Review line and reads the next one', () => {
    expect(reviewLine('Review:\n\nReview: clean-context (x): ok\n')).toBe('clean-context (x): ok');
  });

  test('accepts only the clean-context mark with a named reviewer', () => {
    expect(hasCleanContextReviewer('clean-context (review subagent): 1 finding, fixed')).toBe(true);
    expect(hasCleanContextReviewer('Clean-Context (a different session): none')).toBe(true);
    expect(hasCleanContextReviewer('clean-context (): none')).toBe(false);
    expect(hasCleanContextReviewer('clean-context: none')).toBe(false);
    expect(hasCleanContextReviewer('clean-context (<reviewer>): <verdict>')).toBe(false);
    expect(hasCleanContextReviewer('clean-context (review subagent)')).toBe(false);
    expect(hasCleanContextReviewer('clean-context (review subagent):   ')).toBe(false);
    expect(hasCleanContextReviewer('fresh-eyes pass in Solo mode, no findings')).toBe(false);
  });
});

describe('checkSpecCompliance with the files of the PR (FRESCO-1368)', () => {
  const withReview = (review: string) => `## Summary\n\ntext\n\n## Spec compliance\n\nReview: ${review}\n\n${MATRIX}\n`;
  const migration = ['supabase/migrations/20261202000000_x.sql', 'README.md'];

  test('fails a feat PR with a matrix but no Review line', () => {
    const verdict = checkSpecCompliance('feat: x', `## Spec compliance\n\n${MATRIX}`, ['lib/menu/a.ts']);
    expect(verdict.ok).toBe(false);
    expect(verdict.message).toContain('needs a "Review:" line');
  });

  test('passes a feat PR outside the clean-context paths with any review', () => {
    expect(checkSpecCompliance('feat: x', withReview('fresh-eyes pass in Solo mode, no findings'), ['lib/menu/a.ts']).ok).toBe(true);
  });

  test('fails a PR that touches a migration when the review is not clean-context', () => {
    const verdict = checkSpecCompliance('feat(FRESCO-1): x', withReview('fresh-eyes pass in Solo mode, no findings'), migration);
    expect(verdict.ok).toBe(false);
    expect(verdict.message).toContain('supabase/migrations/20261202000000_x.sql');
    expect(verdict.message).toContain('Review: clean-context (<reviewer>)');
  });

  test('passes a PR that touches a migration when the review names a clean-context reviewer', () => {
    expect(checkSpecCompliance('feat(FRESCO-1): x', withReview('clean-context (review subagent): 1 finding, legitimate, fixed in abc123'), migration).ok).toBe(true);
  });

  test('a PR of any other type that touches lib/billing/ needs the record and the mark', () => {
    const files = ['lib/billing/reconcile.ts'];
    expect(checkSpecCompliance('refactor(FRESCO-1): x', '', files).message).toContain('a PR that touches lib/billing/reconcile.ts needs a "## Spec compliance" section');
    expect(checkSpecCompliance('chore: x', withReview('no findings'), files).ok).toBe(false);
    expect(checkSpecCompliance('docs: x', withReview('clean-context (a second session): none'), files).ok).toBe(true);
  });

  test('a clean-context path listed next to a new name counts like any other entry (the workflow lists both names of a rename)', () => {
    const verdict = checkSpecCompliance('refactor: x', withReview('no findings'), ['lib/menu/new-name.ts', 'proxy.ts']);
    expect(verdict.ok).toBe(false);
  });

  test('does not ask for anything on a chore PR outside the paths', () => {
    expect(checkSpecCompliance('chore: x', '', ['package.json']).ok).toBe(true);
  });
});

describe('the script as the workflow runs it (FRESCO-1368)', () => {
  const run = (env: Record<string, string>, files?: string) => {
    const dir = mkdtempSync(join(tmpdir(), 'spec-compliance-'));
    try {
      const filesFile = join(dir, 'files.txt');
      if (files !== undefined) { writeFileSync(filesFile, files); }
      const proc = Bun.spawnSync([process.execPath, join(import.meta.dir, 'check-pr-spec-compliance.ts')], {
        env: { PATH: process.env.PATH ?? '', ...env, ...(files === undefined ? {} : { PR_FILES_FILE: filesFile }) },
        stdout: 'pipe',
        stderr: 'pipe',
      });
      return { code: proc.exitCode, out: `${proc.stdout.toString()}${proc.stderr.toString()}` };
    }
    finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const body = `## Spec compliance\n\nReview: no findings.\n\n${MATRIX}`;

  test('exits 2 when the file list is not provided or is empty, never 0', () => {
    expect(run({ PR_TITLE: 'chore: x' }).code).toBe(2);
    expect(run({ PR_TITLE: 'chore: x' }, '').code).toBe(2);
    expect(run({ PR_TITLE: 'chore: x', PR_FILES_FILE: '/nonexistent/files.txt' }).code).toBe(2);
  });

  test('exits 1 for a migration PR without the mark and 0 with it', () => {
    const files = 'supabase/migrations/20261202000000_x.sql\n';
    expect(run({ PR_TITLE: 'feat: x', PR_BODY: body }, files).code).toBe(1);
    const marked = body.replace('Review: no findings.', 'Review: clean-context (review subagent): none');
    expect(run({ PR_TITLE: 'feat: x', PR_BODY: marked }, files).code).toBe(0);
  });
});
