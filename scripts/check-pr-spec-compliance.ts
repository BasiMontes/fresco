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
 * What the check enforces is the part a machine can see: the section exists, it has a `Review:` line, and
 * its table has at least one row with content. Whether the rows are true is the reviewer's call.
 *
 * FRESCO-1368 (audit 14, finding F1): a PR that touches a path of `CLEAN_CONTEXT_PATHS` (payments,
 * migrations, authentication), of any type, also needs a `Review:` line that names a clean-context
 * reviewer: `Review: clean-context (<reviewer>): <verdict>`. The rule is in `.agents/instructions/agent-project.md`;
 * this file owns the list of paths. The check reads the mark, it cannot prove who reviewed, and it runs on
 * PRs only, so a direct push to a protected branch skips it.
 *
 * Usage (the workflow passes the event's title, body and file list through the environment, never the shell):
 *   PR_TITLE=... PR_BODY=... PR_FILES_FILE=<one path per line> bun scripts/check-pr-spec-compliance.ts
 *   exit 0 ok, 1 record missing, 2 no input (also when the file list is missing or empty: a gate that
 *   cannot see the files must not let a PR through)
 */

import { readFileSync } from 'node:fs';

/**
 * The paths whose changes need a clean-context review. A trailing slash is a directory prefix, anything
 * else is an exact file. This list is the authority and it is wider than the three examples the rule used
 * to give: payments also live in the Stripe helpers of `lib/` and in the Edge billing code, and
 * authentication also lives in the Supabase clients and the Edge auth helper (review of FRESCO-1368).
 * `app/api/cron/stripe-reconcile/` is the reconcile job.
 */
export const CLEAN_CONTEXT_PATHS: readonly string[] = [
  // payments
  'lib/billing/',
  'lib/stripe.ts',
  'lib/stripe-api-version.ts',
  'lib/stripe-checkout-branding.ts',
  'app/api/stripe/',
  'app/api/cron/stripe-reconcile/',
  'supabase/functions/_shared/stripe-billing.ts',
  'supabase/functions/delete-account/',
  // database migrations
  'supabase/migrations/',
  // authentication
  'app/auth/',
  'app/api/auth/',
  'lib/auth/',
  'lib/client-api/auth.ts',
  'lib/supabase/server.ts',
  'lib/supabase/service.ts',
  'supabase/functions/_shared/auth.ts',
  'proxy.ts',
];

/** `feat:`, `feat(FRESCO-1):`, `fix!:` ... A conventional-commit type of `feat` or `fix`. */
export function requiresRecord(title: string): boolean {
  return /^(?:feat|fix)(?:\([^)]*\))?!?:/i.test(title.trim());
}

/** The changed files that sit in a clean-context path. */
export function cleanContextFiles(files: readonly string[]): string[] {
  return files.filter(file => CLEAN_CONTEXT_PATHS.some(path => (path.endsWith('/') ? file.startsWith(path) : file === path)));
}

/** One path per line, blank lines dropped. */
export function parseChangedFiles(text: string): string[] {
  return text.replace(/\r\n/g, '\n').split('\n').map(line => line.trim()).filter(line => line !== '');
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

/** The first non-empty verdict after `Review:` in the section (`**Review:**` and a list marker are accepted), or null when there is none. */
export function reviewLine(section: string): string | null {
  for (const line of section.split('\n')) {
    const verdict = /^\s*(?:[-*]\s+)?(?:\*\*)?Review:(?:\*\*)?\s*(\S.*)?$/i.exec(line)?.[1]?.trim();
    if (verdict) { return verdict; }
  }
  return null;
}

/**
 * `clean-context (<reviewer>): <verdict>`: the fixed mark that names who reviewed with fresh context. The
 * name cannot be empty or hold `<` or `>`, so the template text copied as it is does not pass, and the
 * verdict after the colon cannot be empty.
 */
export function hasCleanContextReviewer(review: string): boolean {
  const name = /^clean-context\s*\(([^)<>]*)\)\s*:\s*\S/i.exec(review)?.[1];
  return name !== undefined && name.trim() !== '';
}

export interface Verdict {
  ok: boolean
  message: string
}

export function checkSpecCompliance(title: string, body: string, files: readonly string[] = []): Verdict {
  const sensitive = cleanContextFiles(files);
  const isFeatOrFix = requiresRecord(title);
  if (!isFeatOrFix && sensitive.length === 0) {
    return { ok: true, message: 'not a feat or fix PR and no clean-context path touched: no Spec compliance record required' };
  }
  const who = isFeatOrFix ? 'a feat or fix PR' : `a PR that touches ${sensitive[0]}`;
  const section = specComplianceSection(body);
  if (section === null) {
    return { ok: false, message: `${who} needs a "## Spec compliance" section in its description (format: sprint-development, Stage 3)` };
  }
  if (matrixRows(section).length === 0) {
    return { ok: false, message: '"## Spec compliance" has no matrix row: add one row per closing criterion under the table header' };
  }
  const review = reviewLine(section);
  if (review === null) {
    return { ok: false, message: `${who} needs a "Review:" line in "## Spec compliance" with the verdict of the review` };
  }
  if (sensitive.length > 0 && !hasCleanContextReviewer(review)) {
    return {
      ok: false,
      message: `this PR touches ${sensitive[0]}, which needs a clean-context review: write the line as "Review: clean-context (<reviewer>): <verdict>" (a fresh-eyes pass by the session that wrote the diff does not count; rule in .agents/instructions/agent-project.md)`,
    };
  }
  return { ok: true, message: 'Spec compliance record found' };
}

function main(): number {
  const title = process.env.PR_TITLE;
  if (title === undefined) {
    console.error('check-pr-spec-compliance: PR_TITLE is not set');
    return 2;
  }
  const filesPath = process.env.PR_FILES_FILE;
  if (filesPath === undefined) {
    console.error('check-pr-spec-compliance: PR_FILES_FILE is not set');
    return 2;
  }
  let files: string[];
  try {
    files = parseChangedFiles(readFileSync(filesPath, 'utf8'));
  }
  catch {
    console.error(`check-pr-spec-compliance: cannot read the file list at ${filesPath}`);
    return 2;
  }
  if (files.length === 0) {
    console.error('check-pr-spec-compliance: the file list is empty, so the paths of the PR cannot be checked');
    return 2;
  }
  const verdict = checkSpecCompliance(title, process.env.PR_BODY ?? '', files);
  (verdict.ok ? console.log : console.error)(`check-pr-spec-compliance: ${verdict.message}`);
  return verdict.ok ? 0 : 1;
}

if (import.meta.main) { process.exit(main()); }
