# Promotion gate: staging to dev and main

> FRESCO-829. The promotion is a fast-forward mirror push of `origin/staging` to `dev` and `main` (`git_strategy.decisions.promote_method: ff-only`). `bun run git:promote` is the only sanctioned way to do it.

## Why

"What reaches `main` passed the staging PR Check" used to be a comment in `.github/workflows/pr-check.yml`. Nothing enforced it, and the admin who promotes bypasses the required checks. In September 2026, 17 of 179 SHAs reached `main` with the staging run in `failure`, and one promotion went out while the run was still `queued`.

## What the script checks

| Check        | Refuses when                                                                                                                                                     |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Staging run  | the SHA has no `pr-check.yml` push run on `staging`, or the latest one is pending or not `success`                                                               |
| Identity     | any commit in the range has an author or committer `*@example.com`                                                                                               |
| Pull request | a commit has no `(#PR)` in its subject and touches more than docs (`docs/`, `.context/`, root `*.md`, top-level `.agents/*.md`, per `git_strategy.policy.docs_changes`; a `SKILL.md` or an instruction section under `.agents/` is NOT docs, it changes how the agent behaves and needs a PR). A merge commit is judged by the files it brings in against its first parent (FRESCO-1039), so a merge that only carries docs passes and one that carries code still needs a `(#PR)` |
| Fast-forward | `dev` or `main` is not an ancestor of the staging SHA                                                                                                            |

Only the latest run counts: a green re-run after a red one passes.

**Accepted by name (FRESCO-1380).** A commit already on `staging` that has no `(#PR)`, touches more than docs and cannot get a PR without rewriting pushed history can be accepted in writing by the owner. Its FULL SHA goes in `ACCEPTED_WITHOUT_PR` in `scripts/git-promote.ts`, with the reason. Only the pull-request check is waived, and only for that SHA: the same subject or the same files under another SHA are refused, and the identity check still runs. The dry run prints one `!` line per commit the exception applied to, whether or not the rest of the gate then passes. An entry is deleted once its commit is in `main`, because it is then outside every promotion range; read the current entries in the file, not here.

It also **refuses** when a migration of the SHA is not applied on the hosted project, or when the hosted list cannot be read (FRESCO-1023, fail closed). A merge or a promotion does not apply a migration: it goes by hand with `supabase db push --linked`, and a deployment that reaches production first breaks whatever calls the function or column it creates (`record_consents` answered 404 after the promotion of 2026-10-19, and the same happened with FRESCO-770). The script compares the migration files of the SHA with `supabase migration list --linked` and prints one of:

| Output | Meaning |
|---|---|
| `✔ migrations: all N migrations in this SHA are applied` | nothing to do |
| `✖ [migration] K migration(s) ... are NOT applied` | the promotion is refused and each pending migration is named; apply them with `supabase db push --linked --dry-run`, then without `--dry-run`, and run the gate again |
| `✖ [migration] could not read the hosted migration list` | the Supabase CLI is missing, not logged in or the project is not linked, so nothing was checked and the gate does not assume "none pending": run `supabase migration list --linked` by hand, fix access and re-run |

`--override-reason "<why>"` waives this problem like the run-status one, for the case where a pending migration is intended (a data migration applied right after the promotion). The override leaves a git tag (see Usage). The script never applies a migration itself.

## Usage

```bash
bun run git:promote                              # dry run: shows the verdict, pushes nothing
bun run git:promote --yes                        # pushes staging to dev and main, ff-only, never force
bun run git:promote --yes --override-reason "test:e2e flake, green on re-run <run url>"
```

`--override-reason` waives the staging-run and pending-migration refusals only: a flake confirmed by re-running, or a data migration meant to run right after the promotion. It never waives a placeholder identity (fix the commit) or a code commit without `(#PR)` (land it through a PR, FRESCO-1291).

**The trail.** A forced promotion with `--yes` creates an annotated tag `promote-override/<UTC stamp>-<sha8>` on the promoted SHA. Its message holds the date, the author, the reason and each refusal that was waived. The tag is created before the push and travels in the same atomic push as the branches: if the tag cannot be created nothing is pushed, and if the push fails the local tag is deleted. Read the trail with `git tag -l 'promote-override/*'` and `git show <tag>`. A dry run only announces the tag name.

## The "merge and level" flow

1. Squash-merge the PR into `staging`.
2. Wait for the `PR Check` push run on the new staging SHA to finish.
3. `bun run git:promote`, read the verdict, then `bun run git:promote --yes`.
4. Transition the Jira ticket and append the `bitacora.md` entry.

Never promote on a `queued` or `in_progress` run, and never reason from tree equality instead of the run.

## Cadence: accumulate in `staging`, promote in batches (FRESCO-925)

**The rule.** PRs land on `staging` as they are ready. `main` gets them in a batch, through `bun run git:promote`, never one promotion per ticket and never on a run that has not finished. The founder asked for this on 2026-10-12.

**Why.** Every push to `main` is a production deployment, and the Vercel Hobby plan caps deployments per day (100) and function storage (the 10 GB cap was hit on 2026-10-12, FRESCO-903 and FRESCO-906). The audit of 2026-10-12 counted 18 deployments one day and 30 the day before, 4 and 7 of them to production. Previews count too: every push to a PR branch makes one.

**What a batch is.** Everything that is ready and green on `staging` when you decide to promote. There is no fixed number per day, because a cap would also block an urgent fix. The exception is the hotfix path (`docs/workflows/hotfix.md`), which is its own promotion on purpose. When in doubt, wait for the next ticket to be ready before spending a production deployment.

**What enforces it, and what does not.**

| Part | Enforced by |
|---|---|
| What reaches `main` (a finished successful staging run, real identities, a PR for code) | The script `git:promote`: it refuses otherwise. |
| How often you promote | Nothing automatic: it is a convention of one maintainer. A hard cap would block the one case where promoting twice in a day is right. |
| `enforce_admins` on the protected branches | **Decided not to enable it** (accepted 2026-10-03, FRESCO-831). Promotion is a fast-forward mirror push, never a PR, so `enforce_admins` would block it; the compensating control is `git:promote`. The full text and the conditions to reopen it are in `.agents/project.yaml`, `git_strategy.accepted_divergences`. |

**Measure it** instead of guessing (production deployments per day, and all of them, from the GitHub deployments API; it returns the latest 100, so it covers about the last three days):

```bash
gh api "repos/BasiMontes/fresco/deployments?per_page=100" \
  -q '[.[] | select(.environment=="Production")] | group_by(.created_at[0:10]) | map({day: .[0].created_at[0:10], n: length})'
gh api "repos/BasiMontes/fresco/deployments?per_page=100" \
  -q 'group_by(.created_at[0:10]) | map({day: .[0].created_at[0:10], n: length})'
```

On 2026-10-13 and 2026-10-14 production got 3 and 2 deployments a day and all environments together 43 and 38, so the daily cap of 100 is the number to watch, not the production count: previews are most of it.

**Revisit** if a day gets near 100 deployments, if a second committer joins, or if a promoted SHA reaches `main` with a red staging run despite `git:promote`.

## Backstop: a check on every push to `main` (FRESCO-1355)

`git:promote` is a script, not a host rule. The accepted divergence `admin-bypass-on-promotion` in `git_strategy.policy.accepted_divergences` of `.agents/project.yaml` says why: the admin who promotes skips the required checks, so a hand-typed `git push origin main` or an edit in the GitHub web UI reaches production without the gate. That is what happened on 2026-11-27 with `1cfac440`: no PR, no trailers, no staging PR Check, and a merge commit to repair the mirror in a repository that only allows squash.

The workflow `.github/workflows/main-push-staging-gate.yml` does not stop that push. It makes it visible. On every push to `main` it runs `scripts/check-staging-run.ts` for the pushed SHA, which asks GitHub for the `pr-check.yml` push run on `staging` and applies the same rule as the table above (`scripts/lib/staging-run.ts`): the latest run must be finished and `success`.

| Outcome | What happens |
|---|---|
| Green staging run | The job passes. Every promotion made with `git:promote` ends here. |
| No run, a pending run, or a run that did not succeed | The job fails and opens an issue labelled `promotion-gate`, one per SHA (a re-run comments on it). |
| The run list cannot be read | The job fails (exit 2): nothing was checked, so it never reads as clean. |

Answering an issue: read `git log -1 --format=fuller <sha>` to see who pushed it and how. A deliberate `--override-reason` promotion leaves a `promote-override/*` tag (see Usage) and still opens an issue, because the staging run was not green: close it with the reason. Anything else reached production without the gate, so review it and fix forward or revert through a PR.

What it does not cover: it checks the head SHA of the push, not each commit of a batch (a fast-forward of several commits is one push, and those commits already went through `staging` history); it does not look at identity or `(#PR)`, which stay the job of `git:promote`; and it runs after the push, so the deployment has already started when the issue opens. It is the detective control of the accepted divergence, not a preventive one.

## Related

- Required checks on the protected branches: `bun run git:checks verify` (FRESCO-781).
- Branch protection parity: `bun run git:policy verify`.
- Source of truth for the strategy: `git_strategy:` in `.agents/project.yaml`.
