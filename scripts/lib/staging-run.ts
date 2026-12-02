/**
 * The rule "what reaches `main` passed the staging PR Check", in one place.
 *
 * FRESCO-829 wrote it for `git:promote`; FRESCO-1355 needs the same rule in the job that runs on every
 * push to `main`, because a push that does not go through `git:promote` (a hand-typed `git push`, the
 * GitHub web editor) is not blocked by anything. Keeping it here, with no dependency, lets both read
 * the same text and lets the workflow run it without `bun install`.
 */

export interface RunInfo {
  status: string
  conclusion: string | null
}

/** The workflow whose staging push run a SHA must have passed before it reaches `main`. */
export const STAGING_WORKFLOW = 'pr-check.yml';

/**
 * Why the staging run does not clear the SHA, or null when it does. `runs` is newest first (the order
 * `gh run list` returns), and only the latest counts: a green re-run after a red one passes.
 */
export function stagingRunProblem(runs: RunInfo[]): string | null {
  const latest = runs[0];
  if (!latest) { return `no ${STAGING_WORKFLOW} run exists for this SHA on staging`; }
  if (latest.status !== 'completed') { return `latest ${STAGING_WORKFLOW} run is ${latest.status}, not finished`; }
  if (latest.conclusion !== 'success') { return `latest ${STAGING_WORKFLOW} run concluded ${latest.conclusion ?? 'unknown'}, not success`; }
  return null;
}
