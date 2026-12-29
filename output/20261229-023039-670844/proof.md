# PR #107 merge-conflict root-cause proof

Task ID: `tas-task-f546a245c7eb01d59ec09076d6f0b9a1fc70dc3e12e186cce93cd54ae892863c`
Observed: 2026-12-29. Investigation only; repository source files were not edited.

## AC1 — reproduce the reported DIRTY merge state

Live GitHub state (`gh pr view 107` on github.com/nobu007/yka_ikiiki_record, checked 2026-12-29):

```json
{"number":107,"state":"OPEN","headRefName":"tas/auto/accepted-347c38f83bb17fcacfddcc334e1e49d6d24a6879",
 "headRefOid":"347c38f83bb17fcacfddcc334e1e49d6d24a6879","baseRefName":"main",
 "baseRefOid":"1c5c765c379e45dc2d881dc2941dcedff5c5ca3a",
 "mergeable":"CONFLICTING","mergeStateStatus":"DIRTY",
 "title":"chore: publish accepted work 347c38f83bb1"}
```

`git merge-base origin/main 347c38f83bb17fcacfddcc334e1e49d6d24a6879` → `1c5c765c379e45dc2d881dc2941dcedff5c5ca3a` (the PR's recorded base; main has advanced past it).

Reproduction from the run worktree at 2c03c90f (= origin/main):

```console
$ git merge-tree --write-tree --name-only origin/main 347c38f83bb17fcacfddcc334e1e49d6d24a6879
output/20261228-020613-386777/proof.md
CONFLICT (add/add): Merge conflict in output/20261228-020613-386777/proof.md
exit=1
```

Exactly ONE path conflicts: `output/20261228-020613-386777/proof.md`, add/add.

PR #107's entire diff versus its merge base is this single file:

```console
$ git diff --stat 1c5c765c 347c38f8
 output/20261228-020613-386777/proof.md | 91 ++++++++++
 1 file changed, 91 insertions(+)
```

## AC2 — root cause with blob evidence

The same file was landed on main between the PR base and current main:

| commit | PR | effect on output/20261228-020613-386777/proof.md | resulting blob |
|---|---|---|---|
| f869c364 (2026-12-28 12:13:26 +0900) | #110 | Added (blob identical to PR #107 head) | c20dddc5ae2b7294ea05eccd08afec6da2c9dfa9 |
| 6c52778e (2026-12-28 15:18:58 +0900) | #113 | Modified: removed trailing double-space after the Task ID line | d94a2bc06d6acd122bbe69dec5e835210dc1b639 |
| 347c38f8 (PR #107 head) | #107 | Added independently from base 1c5c765c | c20dddc5ae2b7294ea05eccd08afec6da2c9dfa9 |

`git diff origin/main...347c38f8` shows the PR adds only this one file, whose content
differs from main's current copy solely in the trailing whitespace that PR #113 already
removed for the woodpecker whitespace gate (pinned by scripts/ci/pr-107-regression.test.cjs).

Conclusion: PR #107 is a duplicate publication of work already merged via PR #110 and
whitespace-corrected via PR #113. The add/add conflict is the TAS lane re-publishing the
same accepted task tree after main had already absorbed it. PR #107 carries NO unique
content versus current main — `git diff origin/main...347c38f8` is only the older
whitespace variant of an already-landed file. This is a process defect (duplicate
publish lane retry), not a source defect.

## AC3 — external boundary and proposed resolution

The CI failure named in the inbox detail (`Vercel – yka-ikiiki-record-wv1z` FAILURE) is
an already-documented external boundary, not a repo-local defect: the stored Vercel
project `yka-ikiiki-record-wv1z` has Root Directory=`vite_app` which does not exist at
any inspected head; that context stays red for every PR head and must not be counted as
repository-local. Source: docs/llm-wiki/relations.md (section vercel-project-wv1z-config,
open follow-up for the Vercel project owner).

Proposed resolution within repo/TAS authority (for the fix stage):

1. PR #107 should be closed as already-landed (superseded by #110/#113), OR its head
   branch refreshed to current main (bounded --force-with-lease on the PR topic branch is
   permitted under owner decision tas-home-direct-selected-publish-remote-2026-12-10),
   which yields an empty diff and still requires closing. Closing is the honest outcome.
2. Recurrence prevention: the publish lane (tas_autopilot post_dispatch) should check,
   before opening a `publish accepted work` PR, whether the accepted tree's diff versus
   the live default branch is empty or already contained (e.g. compare blob ids / use
   `git diff --quiet base..tree`), and skip publication instead of creating a duplicate
   PR. That change belongs to tas_autopilot, not this repository.
3. The Vercel wv1z red context remains an external blocker tracked in
   docs/llm-wiki/relations.md; no repository change can clear it.

## Verification commands (read-only)

- `gh pr view 107 --repo nobu007/yka_ikiiki_record --json ...` (live state above)
- `git merge-base origin/main 347c38f8`
- `git merge-tree --write-tree --name-only origin/main 347c38f8`
- `git diff --stat 1c5c765c 347c38f8` / `git diff --stat origin/main...347c38f8`
- `git rev-parse <rev>:output/20261228-020613-386777/proof.md` (blob table above)
- `git diff f869c364:output/... 6c52778e:output/...` (trailing-whitespace-only change)
