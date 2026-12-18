import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { exitCodeFor, extractClosingCriteriaQuery, findClosedWithoutEvidence, findDefectsWithoutRootCause, findDefectsWithoutTraceability, findFinishedOpenEpics, findVisualDefectsWithoutAttachment, isOpenEpic, parseDays, readFieldId, readRootCauseFieldId } from './check-closure-evidence';

/** FRESCO-812: the closure-evidence check keeps the ticket's metric reproducible. */

const issue = (key: string, commentCount: number) => ({ key, summary: `summary ${key}`, issueType: 'Tarea', commentCount, hasParent: true, linkCount: 1, rootCause: null, errorType: null, attachmentCount: 0 });

describe('findClosedWithoutEvidence', () => {
  test('keeps only the closed tickets with zero comments', () => {
    const result = findClosedWithoutEvidence([issue('FRESCO-1', 0), issue('FRESCO-2', 1), issue('FRESCO-3', 4), issue('FRESCO-4', 0)]);

    expect(result.map(i => i.key)).toEqual(['FRESCO-1', 'FRESCO-4']);
  });

  test('is empty when every closed ticket has a comment', () => {
    expect(findClosedWithoutEvidence([issue('FRESCO-1', 1), issue('FRESCO-2', 2)])).toEqual([]);
  });
});

describe('parseDays', () => {
  test('defaults to 7 days', () => {
    expect(parseDays([])).toBe(7);
  });

  test('reads --days', () => {
    expect(parseDays(['--days', '14'])).toBe(14);
  });

  test.each([['0'], ['-3'], ['abc'], ['1.5']])('rejects %s', (value) => {
    expect(() => parseDays(['--days', value])).toThrow('--days needs a positive whole number');
  });
});

/**
 * FRESCO-926 (audit A4-H17): a defect is traceable when it has an epic (`parent`) and a
 * link to what it regressed. The Definition of Done already asked for it; this measures it
 * the way the closure-evidence rule is measured, over the same recent window.
 */
const defect = (key: string, extra: { hasParent?: boolean, linkCount?: number, issueType?: string, rootCause?: string | null, errorType?: string | null, attachmentCount?: number } = {}) => ({
  key,
  summary: `summary ${key}`,
  issueType: extra.issueType ?? 'Error',
  commentCount: 1,
  hasParent: extra.hasParent ?? true,
  linkCount: extra.linkCount ?? 1,
  rootCause: extra.rootCause === undefined ? 'code_error' : extra.rootCause,
  errorType: extra.errorType === undefined ? 'functional' : extra.errorType,
  attachmentCount: extra.attachmentCount ?? 0,
});

describe('findDefectsWithoutTraceability', () => {
  test('flags a defect with no epic, saying so', () => {
    expect(findDefectsWithoutTraceability([defect('FRESCO-1', { hasParent: false })]))
      .toEqual([{ issue: defect('FRESCO-1', { hasParent: false }), missing: ['epic'] }]);
  });

  test('flags a defect with no link, saying so', () => {
    expect(findDefectsWithoutTraceability([defect('FRESCO-2', { linkCount: 0 })])[0].missing).toEqual(['link']);
  });

  test('says both when it has neither', () => {
    expect(findDefectsWithoutTraceability([defect('FRESCO-3', { hasParent: false, linkCount: 0 })])[0].missing).toEqual(['epic', 'link']);
  });

  test('a defect with an epic and a link is fine', () => {
    expect(findDefectsWithoutTraceability([defect('FRESCO-4')])).toEqual([]);
  });

  test('never looks at other ticket kinds, which have their own rules', () => {
    const tasks = [defect('FRESCO-5', { issueType: 'Tarea', hasParent: false, linkCount: 0 }), defect('FRESCO-6', { issueType: 'Historia', hasParent: false })];

    expect(findDefectsWithoutTraceability(tasks)).toEqual([]);
  });

  test('reports only the untraceable defects of a mixed list, in order', () => {
    const result = findDefectsWithoutTraceability([defect('FRESCO-7'), defect('FRESCO-8', { linkCount: 0 }), defect('FRESCO-9', { hasParent: false }), defect('FRESCO-10')]);

    expect(result.map(r => r.issue.key)).toEqual(['FRESCO-8', 'FRESCO-9']);
  });
});

/**
 * FRESCO-1351 (audits 12 and 13, finding F4): `jira:closure-evidence` also runs the query of section 5 of
 * audit-process.md and fails when it lists a card. The script ran only the other two checks, so eight
 * cards without a `Criterio de cierre` went unseen until the audit.
 */
describe('extractClosingCriteriaQuery', () => {
  test('reads the query from the real audit-process.md', () => {
    const jql = extractClosingCriteriaQuery(readFileSync(new URL('../.context/audits/audit-process.md', import.meta.url), 'utf8'));
    expect(jql).toContain('description !~ "Criterio de cierre"');
    expect(jql).toStartWith('project = ');
  });

  test('takes the fence of section 5 and not the one of another section', () => {
    const md = '## 4. x\n\n```\nwrong\n```\n\n## 5. The closing criterion\n\ntext\n\n```\nproject = X AND a\n```\n\n## 6. next\n\n```\nalso wrong\n```\n';
    expect(extractClosingCriteriaQuery(md)).toBe('project = X AND a');
  });

  test('throws when section 5 has no query, so a rewritten page never reads as clean', () => {
    expect(() => extractClosingCriteriaQuery('## 5. empty\n\ntext only\n')).toThrow('no query fence');
  });
});

/**
 * FRESCO-1354 (audits 12 and 13, finding F6): the Definition of Done asks for a Root Cause when a defect
 * closes, and FRESCO-1300, 1302 and 1337 closed without one because nothing measured it.
 */
describe('findDefectsWithoutRootCause', () => {
  test('flags a closed defect whose Root Cause is empty', () => {
    expect(findDefectsWithoutRootCause([defect('FRESCO-1', { rootCause: null })]).map(i => i.key)).toEqual(['FRESCO-1']);
  });

  test('a defect that carries a Root Cause is fine, whatever the option', () => {
    expect(findDefectsWithoutRootCause([defect('FRESCO-2'), defect('FRESCO-3', { rootCause: 'working_as_designed' })])).toEqual([]);
  });

  test('never looks at other ticket kinds, which have no Root Cause field to fill', () => {
    expect(findDefectsWithoutRootCause([defect('FRESCO-4', { issueType: 'Tarea', rootCause: null }), issue('FRESCO-5', 1)])).toEqual([]);
  });

  test('reports only the defects without one, in order', () => {
    const result = findDefectsWithoutRootCause([defect('FRESCO-6'), defect('FRESCO-7', { rootCause: null }), defect('FRESCO-8', { rootCause: null })]);

    expect(result.map(i => i.key)).toEqual(['FRESCO-7', 'FRESCO-8']);
  });
});

describe('readRootCauseFieldId', () => {
  test('takes the id from the root_cause slug of the field catalog', () => {
    expect(readRootCauseFieldId('{"root_cause":{"id":"customfield_10196"},"severity":{"id":"customfield_10194"}}')).toBe('customfield_10196');
  });

  test('reads the real catalog, so a renamed slug fails here and not as a silent empty list', () => {
    expect(readRootCauseFieldId(readFileSync(new URL('../.agents/jira-fields.json', import.meta.url), 'utf8'))).toMatch(/^customfield_\d+$/);
  });

  test('throws when the slug is missing, so a stale catalog never reads as "no gaps"', () => {
    expect(() => readRootCauseFieldId('{"severity":{"id":"customfield_10194"}}')).toThrow('slug root_cause not found');
  });
});

/**
 * FRESCO-1443 (audit 15, finding F6): the Definition of Done asks for the screenshot of a screen defect and
 * FRESCO-1424 closed with none attached. Only visual defects are judged; whether the attached capture is the
 * right one stays a review call.
 */
describe('findVisualDefectsWithoutAttachment', () => {
  test('flags a visual defect with nothing attached', () => {
    expect(findVisualDefectsWithoutAttachment([defect('FRESCO-1', { errorType: 'visual', attachmentCount: 0 })]).map(i => i.key)).toEqual(['FRESCO-1']);
  });

  test('a visual defect with a capture is fine', () => {
    expect(findVisualDefectsWithoutAttachment([defect('FRESCO-2', { errorType: 'visual', attachmentCount: 1 })])).toEqual([]);
  });

  test('reads the option without regard to case', () => {
    expect(findVisualDefectsWithoutAttachment([defect('FRESCO-3', { errorType: 'Visual' })]).map(i => i.key)).toEqual(['FRESCO-3']);
  });

  test('never looks at other error types, which have their own evidence', () => {
    expect(findVisualDefectsWithoutAttachment([defect('FRESCO-4', { errorType: 'data' }), defect('FRESCO-5', { errorType: null })])).toEqual([]);
  });

  test('never looks at other ticket kinds, even with the visual option set', () => {
    expect(findVisualDefectsWithoutAttachment([defect('FRESCO-6', { issueType: 'Tarea', errorType: 'visual' })])).toEqual([]);
  });
});

/**
 * FRESCO-1440 (audit 15, finding F3): audits 14 and 15 each found an epic still open with every child done.
 * `Aplazada` is deliberately not terminal: a parked child means the epic still has work set aside.
 */
describe('findFinishedOpenEpics', () => {
  const epic = (key: string, childStatuses: string[]) => ({ key, summary: `summary ${key}`, childStatuses });

  test('flags an open epic whose children are all finished', () => {
    expect(findFinishedOpenEpics([epic('FRESCO-1', ['Finalizada', 'Finalizada'])]).map(e => e.key)).toEqual(['FRESCO-1']);
  });

  test('a rejected child counts as finished', () => {
    expect(findFinishedOpenEpics([epic('FRESCO-2', ['Finalizada', 'Rechazos'])]).map(e => e.key)).toEqual(['FRESCO-2']);
  });

  test('one child still moving keeps the epic out', () => {
    expect(findFinishedOpenEpics([epic('FRESCO-3', ['Finalizada', 'Merged']), epic('FRESCO-4', ['Listo'])])).toEqual([]);
  });

  test('a parked child keeps the epic out: its ideas are set aside, not finished', () => {
    expect(findFinishedOpenEpics([epic('FRESCO-5', ['Finalizada', 'Aplazada'])])).toEqual([]);
  });

  test('an epic with no children says nothing about being finished', () => {
    expect(findFinishedOpenEpics([epic('FRESCO-6', [])])).toEqual([]);
  });
});

describe('isOpenEpic', () => {
  test.each([['Listo'], ['WIP'], ['Merged'], [undefined]])('%s is still open', (status) => {
    expect(isOpenEpic(status)).toBe(true);
  });

  test.each([['Finalizada'], ['Rechazos'], ['Aplazada']])('%s is already decided', (status) => {
    expect(isOpenEpic(status)).toBe(false);
  });
});

describe('readFieldId', () => {
  test('takes the id of any slug of the field catalog', () => {
    expect(readFieldId('{"error_type":{"id":"customfield_10193"}}', 'error_type')).toBe('customfield_10193');
  });

  test('reads the real catalog, so a renamed error_type slug fails here and not as a silent empty list', () => {
    expect(readFieldId(readFileSync(new URL('../.agents/jira-fields.json', import.meta.url), 'utf8'), 'error_type')).toMatch(/^customfield_\d+$/);
  });

  test('throws when the slug is missing', () => {
    expect(() => readFieldId('{}', 'error_type')).toThrow('slug error_type not found');
  });
});

describe('exitCodeFor', () => {
  const none = { withoutEvidence: [], untraceable: [], withoutCriteria: [], withoutRootCause: [], visualWithoutAttachment: [], finishedOpenEpics: [] };

  test('is 0 when no list has a card', () => {
    expect(exitCodeFor(none)).toBe(0);
  });

  test('is 1 when the criteria query lists a card, and for any other gap too', () => {
    expect(exitCodeFor({ ...none, withoutCriteria: [issue('FRESCO-1', 1)] })).toBe(1);
    expect(exitCodeFor({ ...none, withoutEvidence: [issue('FRESCO-1', 0)] })).toBe(1);
    expect(exitCodeFor({ ...none, untraceable: [{}] })).toBe(1);
  });

  test('is 1 when a defect closed without a Root Cause', () => {
    expect(exitCodeFor({ ...none, withoutRootCause: [defect('FRESCO-1', { rootCause: null })] })).toBe(1);
  });

  test('is 1 when a visual defect closed with nothing attached, or an epic stayed open with every child done', () => {
    expect(exitCodeFor({ ...none, visualWithoutAttachment: [defect('FRESCO-1', { errorType: 'visual' })] })).toBe(1);
    expect(exitCodeFor({ ...none, finishedOpenEpics: [{ key: 'FRESCO-2' }] })).toBe(1);
  });
});
