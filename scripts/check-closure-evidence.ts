#!/usr/bin/env bun
/**
 * check-closure-evidence.ts — FRESCO-812 (audit-6 A6-P8): measure the Definition-of-Done
 * evidence rule from Jira instead of trusting that it was followed.
 *
 *   bun run jira:closure-evidence            # tickets resolved in the last 7 days
 *   bun run jira:closure-evidence --days 14
 *
 * A ticket that reached a done status with ZERO comments has no verification note, which
 * is the pattern audit-6 found in 25% of recent closures. The check lists them and exits
 * 1 when there is any, 0 when there are none. A comment is the proxy: whether it really
 * proves the work is still a review call (`.context/backlog/definition-of-done.md`).
 *
 * FRESCO-926 (audit A4-H17): the same window also lists the DEFECTS (`Error`) with no epic
 * (`parent`) or no link to what they regressed. The Definition of Done already asked for
 * both; this measures it. It looks forward only, by construction: the window is the last
 * N days, and the closed history from before it stays as it is (decision recorded in
 * `.context/backlog/definition-of-done.md`).
 *
 * FRESCO-1351 (audits 12 and 13, finding F4): the same run also executes the query of section 5 of
 * `.context/audits/audit-process.md` (cards created since the closing-criteria convention that have no
 * `Criterio de cierre`) and exits 1 when it lists any card. The query is read from that page, never
 * copied here, so the audit and this script cannot drift. Jira's text search is fuzzy, so a 0 is a
 * screen, as the page says.
 *
 * FRESCO-1354 (audits 12 and 13, finding F6): the same window also lists the DEFECTS (`Error`) with no
 * Root Cause, because line 36 of `.context/backlog/definition-of-done.md` asks for it at close and nothing
 * measured it (FRESCO-1300, 1302 and 1337 closed without one). The field id comes from the `root_cause`
 * slug of `.agents/jira-fields.json`, never written here.
 *
 * FRESCO-1440 (audit 15, finding F3): the run also lists the EPICS still open whose children have all reached
 * a terminal status. Audits 14 and 15 each found one by hand (`audit-process.md` section 2 wants the
 * remediation epic `Finalizada` before the next pass). It looks at every open epic, not at the window: an
 * epic does not stop being forgotten after 7 days.
 *
 * FRESCO-1443 (audit 15, finding F6): the same window also lists the DEFECTS of `error_type` visual closed
 * with no attachment, because line 36 of `.context/backlog/definition-of-done.md` asks for the screenshot
 * and nothing measured it (A14-F5 was fixed by hand and came back in two weeks). It checks that something is
 * attached; whether it is the corrected state with a comment saying so stays a review call. The field id
 * comes from the `error_type` slug of `.agents/jira-fields.json`.
 *
 * `acli` cannot return comments from a search, so this reads the REST search endpoint
 * (`comment.total`) with the same credentials as the other jira scripts. The host comes
 * from `.agents/project.yaml` through `cli/lib/atlassian-instance.ts`, never from the env.
 */

import { readFileSync } from 'node:fs';
import { resolveAtlassianInstance } from '../cli/lib/atlassian-instance';

export interface ClosedIssue {
  key: string
  summary: string
  issueType: string
  commentCount: number
  hasParent: boolean
  linkCount: number
  /** The Root Cause option the card carries (`code_error`, ...), or null when the field is empty. */
  rootCause: string | null
  /** The Error Type option the card carries (`visual`, ...), or null when the field is empty. */
  errorType: string | null
  /** How many files are attached to the card. */
  attachmentCount: number
}

/** An epic still open, with the status of each of its children. */
export interface OpenEpic {
  key: string
  summary: string
  childStatuses: string[]
}

export type TraceabilityGap = 'epic' | 'link';

export interface UntraceableDefect {
  issue: ClosedIssue
  missing: TraceabilityGap[]
}

interface SearchIssue {
  key: string
  fields: {
    summary?: string
    issuetype?: { name?: string }
    comment?: { total?: number }
    parent?: { key?: string } | null
    status?: { name?: string }
    attachment?: unknown[]
    issuelinks?: unknown[]
    // The Root Cause custom field, addressed by the id the slug catalog gives (a select: `{ value }`).
    [customField: string]: unknown
  }
}

interface SearchPage {
  issues: SearchIssue[]
  nextPageToken?: string
}

const DEFAULT_DAYS = 7;

/** The closed tickets that carry no comment at all: the ones with no verification note. */
export function findClosedWithoutEvidence(issues: ClosedIssue[]): ClosedIssue[] {
  return issues.filter(issue => issue.commentCount === 0);
}

/** The name of the defect issue type in this Jira project (Spanish workspace). */
const DEFECT_ISSUE_TYPE = 'Error';

/**
 * The defects with no epic or no link to what they regressed, and which of the two is
 * missing. Other ticket kinds are never judged here: they have their own close gates.
 */
export function findDefectsWithoutTraceability(issues: ClosedIssue[]): UntraceableDefect[] {
  return issues
    .filter(issue => issue.issueType === DEFECT_ISSUE_TYPE)
    .map((issue): UntraceableDefect => ({
      issue,
      missing: [...(issue.hasParent ? [] : ['epic' as const]), ...(issue.linkCount > 0 ? [] : ['link' as const])],
    }))
    .filter(entry => entry.missing.length > 0);
}

/** The defects closed with no Root Cause. Other ticket kinds are never judged here, as above. */
export function findDefectsWithoutRootCause(issues: ClosedIssue[]): ClosedIssue[] {
  return issues.filter(issue => issue.issueType === DEFECT_ISSUE_TYPE && !issue.rootCause);
}

/**
 * The defects of Error Type visual closed with nothing attached. The option is compared without regard to
 * case because the catalog spells it in lower case and Jira may show it capitalised. Other ticket kinds and
 * other error types are never judged here.
 */
export function findVisualDefectsWithoutAttachment(issues: ClosedIssue[]): ClosedIssue[] {
  return issues.filter(issue => issue.issueType === DEFECT_ISSUE_TYPE && issue.errorType?.toLowerCase() === 'visual' && issue.attachmentCount === 0);
}

/**
 * The statuses a child can end in. `Aplazada` is not one of them: a parked card means the work was set aside,
 * not finished, so an epic that holds one is not forgotten. Listed by name because Jira files `Rechazos` and
 * `Aplazada` under the "To Do" category, so the category cannot tell them apart.
 */
export const TERMINAL_CHILD_STATUSES = ['Finalizada', 'Rechazos'];

/**
 * The statuses of an epic that the owner has already decided about, so it is not "still open": finished,
 * rejected or parked (`Aplazada`, the DRAFT epics of the post-MVP backlog). A parked epic is a decision, not
 * a forgotten epic.
 */
export const SETTLED_EPIC_STATUSES = ['Finalizada', 'Rechazos', 'Aplazada'];

/** True for an epic that nobody has decided about yet. */
export function isOpenEpic(statusName: string | undefined): boolean {
  return !SETTLED_EPIC_STATUSES.includes(statusName ?? '');
}

/** The open epics with at least one child and every child in a terminal status: ready to close, or to decide about. */
export function findFinishedOpenEpics(epics: OpenEpic[]): OpenEpic[] {
  return epics.filter(epic => epic.childStatuses.length > 0 && epic.childStatuses.every(status => TERMINAL_CHILD_STATUSES.includes(status)));
}

/** The id of a custom field, from its slug in the field catalog. */
export function readFieldId(catalogJson: string, slug: string): string {
  const id = (JSON.parse(catalogJson) as Record<string, { id?: string } | undefined>)[slug]?.id;
  if (!id) {
    throw new Error(`slug ${slug} not found in .agents/jira-fields.json (run bun run jira:sync-fields)`);
  }
  return id;
}

/** The id of the Root Cause custom field, from the `root_cause` slug of the field catalog. */
export function readRootCauseFieldId(catalogJson: string): string {
  return readFieldId(catalogJson, 'root_cause');
}

/** The JQL in the code fence of section 5 ("The closing criterion on new cards") of audit-process.md. */
export function extractClosingCriteriaQuery(markdown: string): string {
  const section = /^## 5\.[^\n]*\n([\s\S]*?)(?=^## \d+\.|(?![\s\S]))/m.exec(markdown)?.[1] ?? '';
  const jql = /```[a-z]*\n([\s\S]*?)```/.exec(section)?.[1]?.trim();
  if (!jql) {
    throw new Error('section 5 of .context/audits/audit-process.md has no query fence');
  }
  return jql;
}

/** 0 when nothing is flagged, 1 otherwise. Every list is a gap the audit would otherwise find by hand. */
export function exitCodeFor(gaps: { withoutEvidence: unknown[], untraceable: unknown[], withoutCriteria: unknown[], withoutRootCause: unknown[], visualWithoutAttachment: unknown[], finishedOpenEpics: unknown[] }): number {
  const total = Object.values(gaps).reduce((sum, list) => sum + list.length, 0);
  return total === 0 ? 0 : 1;
}

export function parseDays(argv: string[]): number {
  const index = argv.indexOf('--days');
  if (index === -1) {
    return DEFAULT_DAYS;
  }
  const days = Number(argv[index + 1]);
  if (!Number.isInteger(days) || days < 1) {
    throw new Error('--days needs a positive whole number.');
  }
  return days;
}

function readProjectKey(): string {
  const yaml = readFileSync('.agents/project.yaml', 'utf8');
  const match = yaml.match(/^\s*project_key:\s*['"]?([A-Z][A-Z0-9]+)['"]?/m);
  if (!match?.[1]) {
    throw new Error('project_key not found in .agents/project.yaml');
  }
  return match[1];
}

interface JiraAccess { baseUrl: string, auth: string }

/** Every issue of a JQL search, page after page. */
async function searchIssues({ baseUrl, auth }: JiraAccess, jql: string, fields: string): Promise<SearchIssue[]> {
  const issues: SearchIssue[] = [];
  let pageToken: string | undefined;
  do {
    const params = new URLSearchParams({ jql, fields, maxResults: '100' });
    if (pageToken) {
      params.set('nextPageToken', pageToken);
    }
    const res = await fetch(`${baseUrl}/rest/api/3/search/jql?${params}`, {
      headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Jira search failed: HTTP ${res.status}`);
    }
    const page = await res.json() as SearchPage;
    issues.push(...page.issues);
    pageToken = page.nextPageToken;
  } while (pageToken);
  return issues;
}

async function fetchResolved(access: JiraAccess, jql: string, fieldIds: { rootCause: string, errorType: string }): Promise<ClosedIssue[]> {
  const found = await searchIssues(access, jql, `summary,issuetype,comment,parent,issuelinks,attachment,${fieldIds.rootCause},${fieldIds.errorType}`);
  return found.map(issue => ({
    key: issue.key,
    summary: issue.fields.summary ?? '',
    issueType: issue.fields.issuetype?.name ?? '?',
    commentCount: issue.fields.comment?.total ?? 0,
    hasParent: Boolean(issue.fields.parent?.key),
    linkCount: issue.fields.issuelinks?.length ?? 0,
    rootCause: (issue.fields[fieldIds.rootCause] as { value?: string } | null | undefined)?.value ?? null,
    errorType: (issue.fields[fieldIds.errorType] as { value?: string } | null | undefined)?.value ?? null,
    attachmentCount: issue.fields.attachment?.length ?? 0,
  }));
}

/**
 * Every epic that has not reached a terminal status, with the status of each of its children. The status is
 * filtered here by name and not in the JQL: a `status NOT IN ("Finalizada", ...)` clause returned finished epics
 * when this was written (2026-12-18), so the status each epic reports is the only thing trusted.
 */
async function fetchOpenEpics(access: JiraAccess, projectKey: string): Promise<OpenEpic[]> {
  const found = await searchIssues(access, `project = ${projectKey} AND issuetype = Epic ORDER BY key ASC`, 'summary,status');
  const epics = found.filter(epic => isOpenEpic(epic.fields.status?.name));
  if (epics.length === 0) {
    return [];
  }
  const children = await searchIssues(access, `parent IN (${epics.map(epic => epic.key).join(', ')})`, 'status,parent');
  return epics.map(epic => ({
    key: epic.key,
    summary: epic.fields.summary ?? '',
    childStatuses: children.filter(child => child.fields.parent?.key === epic.key).map(child => child.fields.status?.name ?? '?'),
  }));
}

async function main(): Promise<number> {
  const email = process.env.ATLASSIAN_EMAIL;
  const token = process.env.ATLASSIAN_API_TOKEN;
  if (!email || !token) {
    console.error('ATLASSIAN_EMAIL and ATLASSIAN_API_TOKEN must be set (see .env.example).');
    return 1;
  }

  const days = parseDays(process.argv.slice(2));
  const { baseUrl } = resolveAtlassianInstance();
  const projectKey = readProjectKey();
  const jql = `project = ${projectKey} AND resolved >= -${days}d ORDER BY key ASC`;
  const access = { baseUrl, auth: Buffer.from(`${email}:${token}`).toString('base64') };
  const catalog = readFileSync('.agents/jira-fields.json', 'utf8');
  const fieldIds = { rootCause: readRootCauseFieldId(catalog), errorType: readFieldId(catalog, 'error_type') };
  const closed = await fetchResolved(access, jql, fieldIds);
  const missing = findClosedWithoutEvidence(closed);
  const untraceable = findDefectsWithoutTraceability(closed);
  const withoutRootCause = findDefectsWithoutRootCause(closed);

  console.log(`Closed in the last ${days} days: ${closed.length}. Without any comment: ${missing.length}.`);
  for (const issue of missing) {
    console.log(`  ${issue.key}  ${issue.issueType}  ${issue.summary.slice(0, 80)}`);
  }
  console.log(`Defects without an epic or a link: ${untraceable.length}.`);
  for (const { issue, missing: gaps } of untraceable) {
    console.log(`  ${issue.key}  missing ${gaps.join(' + ')}  ${issue.summary.slice(0, 70)}`);
  }

  console.log(`Defects closed without a Root Cause: ${withoutRootCause.length}.`);
  for (const issue of withoutRootCause) {
    console.log(`  ${issue.key}  ${issue.summary.slice(0, 80)}`);
  }

  const visualWithoutAttachment = findVisualDefectsWithoutAttachment(closed);
  console.log(`Visual defects closed with nothing attached: ${visualWithoutAttachment.length}.`);
  for (const issue of visualWithoutAttachment) {
    console.log(`  ${issue.key}  ${issue.summary.slice(0, 80)}`);
  }

  const finishedOpenEpics = findFinishedOpenEpics(await fetchOpenEpics(access, projectKey));
  console.log(`Open epics whose children are all finished: ${finishedOpenEpics.length}.`);
  for (const epic of finishedOpenEpics) {
    console.log(`  ${epic.key}  ${epic.childStatuses.length} children  ${epic.summary.slice(0, 70)}`);
  }

  const criteriaQuery = extractClosingCriteriaQuery(readFileSync('.context/audits/audit-process.md', 'utf8'));
  const withoutCriteria = await fetchResolved(access, criteriaQuery, fieldIds);
  console.log(`Cards without a "Criterio de cierre" (query of audit-process.md section 5): ${withoutCriteria.length}.`);
  for (const issue of withoutCriteria) {
    console.log(`  ${issue.key}  ${issue.issueType}  ${issue.summary.slice(0, 80)}`);
  }

  return exitCodeFor({ withoutEvidence: missing, untraceable, withoutCriteria, withoutRootCause, visualWithoutAttachment, finishedOpenEpics });
}

if (import.meta.main) {
  process.exit(await main());
}
