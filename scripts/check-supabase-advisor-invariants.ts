#!/usr/bin/env bun
/**
 * check-supabase-advisor-invariants.ts — FRESCO-1356 (audits 12 and 13, finding F5)
 *
 * `docs/workflows/supabase-advisor-accepted.md` accepts a family of Supabase security-advisor warnings
 * for as long as a read-only SQL query returns no rows. Nobody ran those queries, so when FRESCO-1315
 * made `recipes` readable to everyone with a session, the invariant failed for five days unseen.
 *
 * This script runs every query on that page against the linked hosted project and fails when one
 * returns a violation. The page stays the single source: the queries are read from its ```sql fences,
 * never copied here. Result rule, per query:
 *   - rows made only of boolean columns (the `cron` schema check): a violation is any `true`;
 *   - any other row: a violation, because the invariant says the result is empty.
 *
 * Usage (needs `supabase link` done, or SUPABASE_ACCESS_TOKEN and a linked project):
 *   bun scripts/check-supabase-advisor-invariants.ts            # exit 0 clean, 1 violation, 2 cannot run
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface InvariantQuery {
  family: string
  sql: string
}

const PAGE = join(import.meta.dir, '..', 'docs', 'workflows', 'supabase-advisor-accepted.md');

/** Every ```sql fence of the page with the `## heading` it sits under (backticks of the heading removed). */
export function extractQueries(markdown: string): InvariantQuery[] {
  const queries: InvariantQuery[] = [];
  let family = '';
  let inSql = false;
  let buffer: string[] = [];
  for (const line of markdown.split('\n')) {
    const heading = /^## (.+)$/.exec(line);
    if (!inSql && heading) {
      family = heading[1].replace(/`/g, '').replace(/\s*\((?:WARN|INFO|ERROR)\)\s*$/, '').trim();
      continue;
    }
    if (!inSql && line.trim() === '```sql') {
      inSql = true;
      buffer = [];
      continue;
    }
    if (inSql && line.trim() === '```') {
      inSql = false;
      const sql = buffer.filter(l => !l.trim().startsWith('--')).join('\n').trim();
      if (sql) { queries.push({ family, sql }); }
      continue;
    }
    if (inSql) { buffer.push(line); }
  }
  return queries;
}

type Row = Record<string, unknown>;

/** The `rows` of `supabase db query -o json` (or a bare array), ignoring any text before the JSON. */
export function parseRows(raw: string): Row[] {
  const start = raw.search(/[[{]/);
  if (start === -1) { throw new TypeError('no JSON in the query output'); }
  const parsed: unknown = JSON.parse(raw.slice(start));
  const rows = Array.isArray(parsed) ? parsed : (parsed as { rows?: unknown }).rows;
  if (!Array.isArray(rows)) { throw new TypeError('expected a JSON array or an object with a "rows" array'); }
  return rows as Row[];
}

/** The rows that break the invariant: every row, except that a row of only booleans breaks it only when one is true. */
export function violations(rows: Row[]): Row[] {
  return rows.filter((row) => {
    const values = Object.values(row);
    const onlyBooleans = values.length > 0 && values.every(value => typeof value === 'boolean');
    return onlyBooleans ? values.some(Boolean) : true;
  });
}

async function runQuery(sql: string): Promise<Row[]> {
  const proc = Bun.spawn(['supabase', 'db', 'query', '--linked', '-o', 'json', sql], { stdout: 'pipe', stderr: 'pipe' });
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  if (code !== 0) { throw new Error(`supabase db query exited ${code}: ${err.trim().split('\n')[0]}`); }
  return parseRows(out);
}

async function main(): Promise<number> {
  const queries = extractQueries(readFileSync(PAGE, 'utf8'));
  // A page that lost its queries must read as broken, never as clean.
  if (queries.length < 4) {
    console.error(`check-supabase-advisor-invariants: found ${queries.length} queries on the page (expected at least 4): the page changed shape, not clean`);
    return 2;
  }

  let failed = 0;
  for (const { family, sql } of queries) {
    let rows: Row[];
    try {
      rows = await runQuery(sql);
    }
    catch (error) {
      console.error(`check-supabase-advisor-invariants: cannot run the query of "${family}": ${(error as Error).message}`);
      return 2;
    }
    const broken = violations(rows);
    if (broken.length === 0) {
      console.log(`ok   ${family}`);
      continue;
    }
    failed += 1;
    console.error(`FAIL ${family}: ${broken.length} violation(s)`);
    for (const row of broken.slice(0, 10)) { console.error(`     ${JSON.stringify(row)}`); }
  }

  if (failed > 0) {
    console.error(`check-supabase-advisor-invariants: ${failed} of ${queries.length} invariants broken (docs/workflows/supabase-advisor-accepted.md)`);
    return 1;
  }
  console.log(`check-supabase-advisor-invariants: ${queries.length} invariants hold.`);
  return 0;
}

if (import.meta.main) { process.exit(await main()); }
