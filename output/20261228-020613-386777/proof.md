# PR #95 merge-conflict root-cause proof

Task ID: `tas-task-f7d44298983d9e479ffcb63a60a2056536885c85477696df2e666cc6a3eb2bdb`  
Observed: 2026-12-28. Investigation only; repository source files were not edited.

## AC1 — reproduce the reported merge

Inputs from the inbox event: PR #95 head `669ba4ec435535e58819bf71b598a4855514cb72`, base `1c5c765c379e45dc2d881dc2941dcedff5c5ca3a`. `git merge-base` reports their common ancestor as `732fcd89ea6a7ae32fe10874c4f17000a60e6665`.

In a detached temporary worktree, the equivalent merge returned exit 1:

```text
$ git -C <detached worktree at 669ba4ec> merge --no-commit --no-ff 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a
Auto-merging REPO_METADATA.json
CONFLICT (content): Merge conflict in REPO_METADATA.json
Auto-merging docs/GOAL.md
CONFLICT (content): Merge conflict in docs/GOAL.md
Auto-merging docs/MILESTONES.md
CONFLICT (content): Merge conflict in docs/MILESTONES.md
Auto-merging docs/dot-worker-instructions.md
CONFLICT (content): Merge conflict in docs/dot-worker-instructions.md
Automatic merge failed; fix conflicts and then commit the result.

$ git -C <detached worktree> diff --name-only --diff-filter=U
REPO_METADATA.json
docs/GOAL.md
docs/MILESTONES.md
docs/dot-worker-instructions.md
```

The probe was aborted and the temporary worktree removed. No branch, source file, or PR was changed.

## AC2 — both sides and attribution

PR #95 consists of commit `669ba4ec` (`docs: connect plan work IDs and readiness`, 2026-12-18). Main contains commit `1c5c765c` (`docs(plan): connect long-term plan, Plan IDs and Dot instructions (dot-milestone-loop) (#97)`, 2026-12-21). `git log 732fcd89..1c5c765c -- <conflict paths>` attributes the base-side edits in all four conflicted paths to #97.

The edits disagree on the repository's current plan, rather than on generated or runtime files:

- `REPO_METADATA.json`: PR #95 sets the short-term summary to the saved quality measurement / MS-004 and sources it from `docs/MILESTONES.md`; main at #97 sets the goal to MS-001 and sources it from `ORDER.md`.
- `docs/GOAL.md`: PR #95 selects MS-004 / `W-MS004-01`; main at #97 selects MS-001 / `W-MS001-01`.
- `docs/MILESTONES.md`: PR #95 adds a Plan ID mapping and marks `W-MS004-01` ready; main at #97 restructures the Plan ID mapping, leaves the MS-004 work unissued/planned, and marks `W-MS001-01` ready.
- `docs/dot-worker-instructions.md`: both sides rewrite the worker instructions around different active Work IDs. The PR #95 version is 68 lines and fixes the current work to `W-MS004-01`; main's #97 version is 95 lines and fixes it to `W-MS001-01`.

These same-path edits from branches sharing base `732fcd89` explain the deterministic content conflicts. The event is not a push, CI, build, authentication, or network failure.

## AC2 — current remote state

Read-only observations on 2026-12-28:

```text
$ git ls-remote origin refs/heads/main
1c5c765c379e45dc2d881dc2941dcedff5c5ca3a refs/heads/main

$ gh api repos/nobu007/yka_ikiiki_record/pulls/95 --jq '{state:.state,updated_at:.updated_at,mergeable:.mergeable,mergeable_state:.mergeable_state,head:{ref:.head.ref,sha:.head.sha},base:{ref:.base.ref,sha:.base.sha}}'
{"base":{"ref":"main","sha":"732fcd89ea6a7ae32fe10874c4f17000a60e6665"},"head":{"ref":"tas/auto/skill-OI-20261219-12","sha":"669ba4ec435535e58819bf71b598a4855514cb72"},"mergeable":false,"mergeable_state":"dirty","state":"open","updated_at":"2026-12-18T17:30:34Z"}
```

The live base branch is at #97's `1c5c765c`; the PR remains open, still points to head `669ba4ec`, and reports dirty. Its API `base.sha` remains the shared earlier `732fcd89`. The inbox event's observed state therefore remains current: no refresh or conflict resolution is reflected on PR #95. The separate PR #103 is titled as a repository-standard alignment, so it is not evidence that PR #95's independent quality-record plan was superseded.

## AC3 — stage report

```json
{
  "root_cause": "PR #95's branch (head 669ba4ec, based on common ancestor 732fcd89) changed the active goal to MS-004/W-MS004-01 and marked that work ready. Afterward, main advanced in commit 1c5c765c (#97), which changed the same plan metadata and selected MS-001/W-MS001-01 instead. A local merge of the reported PR head into current main deterministically conflicts in REPO_METADATA.json, docs/GOAL.md, docs/MILESTONES.md, and docs/dot-worker-instructions.md. PR #95 is still open with the same head and GitHub reports mergeable_state=dirty. This is a stale branch with semantic plan overlap, not a transient infrastructure or CI failure.",
  "evidence": [
    {
      "source": "Inbox event for PR #95: head 669ba4ec435535e58819bf71b598a4855514cb72, base 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a, conflict=true, updated_at=2026-12-18T17:30:34Z.",
      "observed": "A detached local merge of the exact head into the exact base exited 1 and listed REPO_METADATA.json, docs/GOAL.md, docs/MILESTONES.md, and docs/dot-worker-instructions.md as unmerged. The common ancestor is 732fcd89ea6a7ae32fe10874c4f17000a60e6665."
    },
    {
      "source": "Current read-only GitHub PR #95 API observation and origin main ref on 2026-12-28; `git log 732fcd89..1c5c765c -- <conflict paths>`.",
      "observed": "PR #95 remains open/dirty at head 669ba4ec; origin/main is 1c5c765c. Commit 1c5c765c (#97, 2026-12-21) is the base-side change touching all four conflicted files. The PR and current main select different active Work IDs (W-MS004-01 vs W-MS001-01)."
    }
  ],
  "affected_files": [
    "REPO_METADATA.json",
    "docs/GOAL.md",
    "docs/MILESTONES.md",
    "docs/dot-worker-instructions.md"
  ],
  "error_type": "merge_conflict",
  "reproduction_steps": [
    "git merge-base 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a 669ba4ec435535e58819bf71b598a4855514cb72",
    "In a disposable detached worktree at 669ba4ec435535e58819bf71b598a4855514cb72, run `git merge --no-commit --no-ff 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a`; it exits 1 with four content conflicts.",
    "Run `git diff --name-only --diff-filter=U` in that worktree to list the four conflicting paths, then abort and remove the temporary worktree.",
    "Compare both revisions for the four paths and run `git log 732fcd89ea6a7ae32fe10874c4f17000a60e6665..1c5c765c379e45dc2d881dc2941dcedff5c5ca3a -- REPO_METADATA.json docs/GOAL.md docs/MILESTONES.md docs/dot-worker-instructions.md` to attribute the later edits to #97.",
    "Query `gh api repos/nobu007/yka_ikiiki_record/pulls/95` and `git ls-remote origin refs/heads/main` to confirm the current PR head/state and main tip."
  ],
  "proposed_fix_approach": "The owner of the PR branch should reconcile the MS-004/W-MS004-01 proposal against the current canonical plan, preserve the current MS-001/W-MS001-01 readiness unless the plan is intentionally changed, then refresh/rebase the PR branch and resolve these four files before the existing TAS merge lane retries. If the MS-004 change is no longer wanted, close PR #95 through its owning lane instead of retrying it unchanged. No repository edit is made in this investigation stage."
}
```
