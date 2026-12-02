import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { parse } from 'yaml';
import { verdict } from './check-staging-run';
import { stagingRunProblem } from './lib/staging-run';

/**
 * FRESCO-1355: a SHA that reaches `main` must have a finished, successful staging PR Check, and the job
 * that runs on every push to `main` says so when it does not. The rule is shared with `git:promote`
 * (scripts/git-promote.test.ts keeps covering the promotion side).
 */

const SHA = '1cfac4400000000000000000000000000000dead';
const green = { status: 'completed', conclusion: 'success' };
const red = { status: 'completed', conclusion: 'failure' };

describe('verdict', () => {
  test('clears a SHA whose staging PR Check is green', () => {
    expect(verdict(SHA, [green])).toBeNull();
  });

  test('flags a SHA with no staging PR Check, the web-editor case of 1cfac440', () => {
    expect(verdict(SHA, [])).toBe('FAIL 1cfac440 reached main: no pr-check.yml run exists for this SHA on staging');
  });

  test('flags a run that has not finished, and one that did not succeed', () => {
    expect(verdict(SHA, [{ status: 'in_progress', conclusion: null }])).toContain('in_progress, not finished');
    expect(verdict(SHA, [{ status: 'queued', conclusion: null }])).toContain('queued, not finished');
    expect(verdict(SHA, [red])).toContain('concluded failure, not success');
    expect(verdict(SHA, [{ status: 'completed', conclusion: 'cancelled' }])).toContain('concluded cancelled, not success');
  });

  test('only the latest run counts: a green re-run after a red one clears, a red one after a green does not', () => {
    expect(verdict(SHA, [green, red])).toBeNull();
    expect(verdict(SHA, [red, green])).toContain('concluded failure');
  });
});

describe('stagingRunProblem', () => {
  test('never reads a missing conclusion as success', () => {
    expect(stagingRunProblem([{ status: 'completed', conclusion: null }])).toContain('concluded unknown');
  });
});

interface Step { id?: string, name?: string, run?: string, if?: string }
interface Workflow {
  on: { push?: { branches?: string[] }, pull_request?: unknown }
  permissions?: Record<string, string>
  jobs: Record<string, { steps: Step[], permissions?: Record<string, string> }>
}

const workflow = parse(readFileSync('.github/workflows/main-push-staging-gate.yml', 'utf8')) as Workflow;
const steps = Object.values(workflow.jobs).flatMap(job => job.steps);

describe('main-push-staging-gate.yml', () => {
  test('runs on every push to main and on nothing else', () => {
    expect(workflow.on.push?.branches).toEqual(['main']);
    expect(Object.keys(workflow.on)).toEqual(['push']);
  });

  test('asks for the pushed SHA, and the step must fail when the check fails', () => {
    const gate = steps.find(step => step.id === 'gate');
    expect(gate?.run).toContain('bun scripts/check-staging-run.ts "$GITHUB_SHA"');
    // pipefail: without it `tee` would turn the script's exit code into 0 and a red SHA would read as clean.
    expect(gate?.run).toContain('set -o pipefail');
  });

  test('opens an issue only when that step failed, one per SHA', () => {
    const open = steps.find(step => step.name === 'Open the incident issue');
    expect(open?.if).toContain('steps.gate.outcome == \'failure\'');
    expect(open?.run).toContain('gh issue create');
    expect(open?.run).toContain('--search "$short in:title"');
  });

  test('reads runs and writes issues with the job token only, no more scope than that', () => {
    expect(workflow.permissions).toEqual({ contents: 'read', actions: 'read', issues: 'write' });
    expect(JSON.stringify(workflow)).not.toContain('secrets.');
  });
});
