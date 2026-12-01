import { describe, expect, test } from 'bun:test';
import { checkSpecCompliance, matrixRows, requiresRecord, specComplianceSection } from './check-pr-spec-compliance';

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
