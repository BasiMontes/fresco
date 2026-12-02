#!/usr/bin/env bun
/**
 * `bun scripts/check-staging-run.ts <sha>`: does this SHA have a finished, successful staging PR Check?
 *
 * FRESCO-1355 (audits 12 and 13, finding F9). `git:promote` refuses a SHA without that run, but it is a
 * script, not a host rule: the admin who pushes by hand, or the GitHub web editor, reaches `main` without
 * it (`1cfac440`, 2026-11-27: no PR, no trailers, no staging run). `.github/workflows/main-push-staging-gate.yml`
 * runs this on every push to `main` and opens an issue when it fails. The rule itself lives in
 * `scripts/lib/staging-run.ts`, shared with `git:promote`.
 *
 * Exit 0: the SHA is cleared. Exit 1: it is not (a line starting `FAIL` says why). Exit 2: the run list could
 * not be read, so nothing was checked and the job must not read as clean. Needs `gh` and a token that can
 * read Actions runs (`GH_TOKEN`); no other dependency, so the workflow runs it without `bun install`.
 */

import type { RunInfo } from './lib/staging-run';

import process from 'node:process';
import { STAGING_WORKFLOW, stagingRunProblem } from './lib/staging-run';

/** The line the job prints for a SHA: null when cleared, otherwise a `FAIL` line naming the SHA and the reason. */
export function verdict(sha: string, runs: RunInfo[]): string | null {
  const problem = stagingRunProblem(runs);
  return problem ? `FAIL ${sha.slice(0, 8)} reached main: ${problem}` : null;
}

function readRuns(sha: string): RunInfo[] {
  const result = Bun.spawnSync(
    ['gh', 'run', 'list', '--workflow', STAGING_WORKFLOW, '--branch', 'staging', '--commit', sha, '--event', 'push', '--limit', '5', '--json', 'status,conclusion'],
    { stdout: 'pipe', stderr: 'pipe' },
  );
  if (result.exitCode !== 0) { throw new Error(`gh run list failed: ${result.stderr.toString().trim()}`); }
  return JSON.parse(result.stdout.toString()) as RunInfo[];
}

function main(): number {
  const sha = process.argv[2] ?? process.env.GITHUB_SHA;
  if (!sha || !/^[0-9a-f]{40}$/.test(sha)) {
    console.error('check-staging-run: pass the full 40-character SHA as the first argument (or set GITHUB_SHA)');
    return 2;
  }
  let runs: RunInfo[];
  try {
    runs = readRuns(sha);
  }
  catch (error) {
    console.error(`check-staging-run: ${(error as Error).message}`);
    return 2;
  }
  const failure = verdict(sha, runs);
  if (failure) {
    console.log(failure);
    return 1;
  }
  console.log(`OK ${sha.slice(0, 8)} has a successful staging ${STAGING_WORKFLOW} run`);
  return 0;
}

if (import.meta.main) {
  process.exit(main());
}
