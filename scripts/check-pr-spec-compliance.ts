#!/usr/bin/env bun
/**
 * check-pr-spec-compliance.ts — FRESCO-1348 (audits 12 and 13, finding F3)
 *
 * Rule S4 of `sprint-development` says the review and the Spec Compliance Matrix gate the merge. Until
 * #1119, 23 of 28 `feat` and `fix` PRs carried a `## Spec compliance` section; from #1120 on, none did.
 * With one maintainer and no required approvals, that section is the only proof the review ran, so a PR
 * check now fails a `feat` or `fix` PR that lacks it.
 *
 * The record (format: `.agents/skills/sprint-development/SKILL.md`, Stage 3):
 *   ## Spec compliance
 *   Review: <verdict, and each finding with its decision>
 *   | closing criterion | covered_by | evidence | status |
 *   | --- | --- | --- | --- |
 *   | <one row per criterion> | ... | ... | ... |
 *
 * What the check enforces is the part a machine can see: the section exists and its table has at least
 * one row with content. Whether the rows are true is the reviewer's call.
 *
 * Usage (the workflow passes the event's title and body through the environment, never the shell):
 *   PR_TITLE=... PR_BODY=... bun scripts/check-pr-spec-compliance.ts   # exit 0 ok, 1 missing, 2 no input
 */

/** `feat:`, `feat(FRESCO-1):`, `fix!:` ... A conventional-commit type of `feat` or `fix`. */
export function requiresRecord(title: string): boolean {
  return /^(?:feat|fix)(?:\([^)]*\))?!?:/i.test(title.trim());
}

/** The text under the `## Spec compliance` heading, up to the next `## ` heading, or null when there is none. */
export function specComplianceSection(body: string): string | null {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex(line => /^##\s+spec\s+compliance\s*$/i.test(line.trim()));
  if (start === -1) { return null; }
  const rest = lines.slice(start + 1);
  const end = rest.findIndex(line => /^##\s+\S/.test(line));
  return (end === -1 ? rest : rest.slice(0, end)).join('\n');
}

const cells = (line: string): string[] => line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
const isSeparator = (line: string): boolean => /^\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?$/.test(line.trim());

/** Rows of a Markdown table in the section that sit below its separator line and have a non-empty cell. */
export function matrixRows(section: string): string[][] {
  const lines = section.split('\n').map(line => line.trim());
  const rows: string[][] = [];
  let inBody = false;
  for (const line of lines) {
    if (!line.startsWith('|')) { inBody = false; continue; }
    if (isSeparator(line)) { inBody = true; continue; }
    if (inBody) {
      const row = cells(line);
      if (row.some(cell => cell !== '')) { rows.push(row); }
    }
  }
  return rows;
}

export interface Verdict {
  ok: boolean
  message: string
}

export function checkSpecCompliance(title: string, body: string): Verdict {
  if (!requiresRecord(title)) {
    return { ok: true, message: 'not a feat or fix PR: no Spec compliance record required' };
  }
  const section = specComplianceSection(body);
  if (section === null) {
    return { ok: false, message: 'a feat or fix PR needs a "## Spec compliance" section in its description (format: sprint-development, Stage 3)' };
  }
  if (matrixRows(section).length === 0) {
    return { ok: false, message: '"## Spec compliance" has no matrix row: add one row per closing criterion under the table header' };
  }
  return { ok: true, message: 'Spec compliance record found' };
}

function main(): number {
  const title = process.env.PR_TITLE;
  if (title === undefined) {
    console.error('check-pr-spec-compliance: PR_TITLE is not set');
    return 2;
  }
  const verdict = checkSpecCompliance(title, process.env.PR_BODY ?? '');
  (verdict.ok ? console.log : console.error)(`check-pr-spec-compliance: ${verdict.message}`);
  return verdict.ok ? 0 : 1;
}

if (import.meta.main) { process.exit(main()); }
