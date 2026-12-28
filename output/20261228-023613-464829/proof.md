# Verify-fix evidence — PR #107 woodpecker gate (run 20261228-023613-464829)

Task ID: `tas-task-d4949c74d0875405de06d598e9cf33ce8d858857157f938efc3a00e5ee5a18ae`
Stage: Verify Fix (read-only). Fix under test: commit `c60bfc089e4496437960c2446fb07f315ee58c8e` (branch `ai/yka_ikiiki_record-main/instruction-20261228-023613-464829`, HEAD `311094b4d20938435f6b8b7f754bcc528e97567f`).
All commands run 2026-12-28 in the worktree above; exit codes are the shell's `$?`.

## AC1 — reproduction of the original failure and pass at HEAD

```
$ git diff --check 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a 347c38f83bb17fcacfddcc334e1e49d6d24a6879
output/20261228-020613-386777/proof.md:3: trailing whitespace.
+Task ID: `tas-task-f7d44298983d9e479ffcb63a60a2056536885c85477696df2e666cc6a3eb2bdb`␠␠
exit=2

$ git diff --check 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a HEAD
exit=0
```

Note: `␠␠` above marks the two trailing SPACE characters on the quoted failing line; the
original gate output prints them literally. This artifact itself contains no trailing
whitespace, verified with `grep -nE ' +$'` exit 1.

The exact gate that fails inside `scripts/ci/routing.cjs classify` (the woodpecker `ci` step) fails at the PR head `347c38f8` with `proof.md:3: trailing whitespace.` and exits 0 at HEAD containing the fix. The original failure is reproduced, and the fixed behavior is observed.

## AC2 — byte-identity of the fixed artifact vs the PR head blob

```
$ git show 347c38f8:output/20261228-020613-386777/proof.md > prhead-proof.md   # 7104 bytes
$ wc -c  prhead-proof.md fixed-proof.md
  7104 prhead-proof.md
  7102 fixed-proof.md
$ sha256sum prhead-proof.md fixed-proof.md
feee4bb13ad74e05709fd6eda8fbb3f2ee9b8dce2dc2c0fec83488e27136ece3  prhead-proof.md
9f0d0042081d0d9f6c71c62a677e88be14791950888665d0c7f6e9fb3e4762da  fixed-proof.md
$ diff -u prhead-proof.md fixed-proof.md
@@ -1,6 +1,6 @@
 # PR #95 merge-conflict root-cause proof

-Task ID: `tas-task-f7d44298983d9e479ffcb63a60a2056536885c85477696df2e666cc6a3eb2bdb`
+Task ID: `tas-task-f7d44298983d9e479ffcb63a60a2056536885c85477696df2e666cc6a3eb2bdb`
 (one hunk total; every other byte identical)
$ grep -nE ' +$|\t+$' fixed-proof.md   # exit 1 = no remaining trailing whitespace
```

The fix self-claim (byte-identical except the two trailing spaces on line 3, 7104 → 7102 bytes) is independently confirmed: exactly one diff hunk, no trailing whitespace left anywhere in the file.

## AC3 — regression: CI policy node --test suites (independently executed)

```
$ node --test scripts/ci/routing.test.cjs scripts/ci/verify-vercel-ignore-prs.test.cjs
ℹ tests 8 / suites 2 / pass 8 / fail 0 / cancelled 0 / skipped 0
exit=0
```

Both declared selectors pass:
- `scripts/ci/routing.test.cjs::vercel-ignore fallback base::skips planning-only change against origin/main merge-base` ✔
- `scripts/ci/verify-vercel-ignore-prs.test.cjs::verify-vercel-ignore-prs::stale script exits 1 and fixed script exits 0 on docs-only change` ✔

## AC4 — full CI entry point and edge cases

```
$ bash scripts/ci/check.sh
exit=0
classify JSON (final lines):
{"base":"1c5c765c...","head":"311094b4...","paths":["docs/llm-wiki/relations.md",
 "output/20261228-020613-386777/proof.md","output/20261228-021758-506344/proof.md",
 "output/20261228-022616-163478/proof.md"],"scope":"documentation-and-ci-policy"}
CI YAML / JSON structure: passed
Documentation/CI policy only: product tests and build not required.
```

Edge-case scans at HEAD (all base..HEAD changed files: docs/llm-wiki/relations.md,
output/20261228-020613-386777/proof.md, output/20261228-021758-506344/proof.md,
output/20261228-022616-163478/proof.md):

- Conflict-marker scan of added lines in `git diff 1c5c765c HEAD`: none (`<<<<<<<|=======|>>>>>>>` no match).
- Trailing-whitespace scan per changed file (working tree): all four files clean.
- `git diff --check 1c5c765c HEAD`: exit 0 (no whitespace errors anywhere in the PR-equivalent diff).
- `git status --short`: empty before writing this artifact (clean tree, fix commits in place).

## Live PR #107 state (read-only `gh pr view 107`, 2026-12-28)

PR #107 is OPEN at head `347c38f8` (branch `tas/auto/accepted-347c38f8...`): the fix
commit `c60bfc08` has NOT yet been published to that PR branch (publish/landing is the
TAS/harness lane, not this stage). Live checks at that unchanged head:

- `ci/woodpecker/pr/woodpecker`: FAILURE (the reproduced gate; will re-run on the fixed
  head once the run branch lands, where the same command exits 0 per AC1/AC4).
- `Vercel – yka-ikiiki-record-wv1z`: FAILURE (external, unchanged).
- The four rootDirectory=null Vercel contexts: SUCCESS on the same head — consistent with
  the stored-project-config diagnosis in docs/llm-wiki/relations.md.

External blocker (NOT fixed by this repo, owner action required): Vercel project
`yka-ikiiki-record-wv1z` stores Root Directory=`vite_app`; that path does not exist at any
inspected head and `vercel.json` has no `rootDirectory` key, so no repository commit can
turn that context green. Required correction: clear/correct the Root Directory on the
Vercel project, then re-run PR checks.

## Stage JSON verdict

```json
{
  "bug_fixed": true,
  "regressions": [],
  "edge_cases_to_check": [
    "Once the fix commit reaches PR #107's branch, confirm ci/woodpecker/pr/woodpecker turns green on the new head (locally the identical gate command already exits 0)",
    "External and still failing on every PR head: Vercel project yka-ikiiki-record-wv1z Root Directory=vite_app (path absent in repo; owner must clear it on Vercel and re-run checks)",
    "Keep scanning future proof artifacts for trailing whitespace before commit: the git diff --check gate fails the whole woodpecker step even for docs-only PRs"
  ],
  "evidence": "Independently re-ran the failing gate: git diff --check 1c5c765c 347c38f8 -> proof.md:3 trailing whitespace, exit 2 (original failure reproduced); git diff --check 1c5c765c HEAD -> exit 0. Fixed artifact vs PR-head blob: 7104->7102 bytes, sha256 feee4bb1... vs 9f0d0042..., exactly one hunk removing the two trailing spaces on line 3, no trailing whitespace left. node --test on scripts/ci/routing.test.cjs + scripts/ci/verify-vercel-ignore-prs.test.cjs: 8 pass / 0 fail / 0 skipped, exit 0. bash scripts/ci/check.sh: exit 0, classify scope=documentation-and-ci-policy, docs-only early exit. Edge scans: no conflict markers, no trailing whitespace in any base..HEAD changed file, tree clean. Live gh pr view 107: still at unfixed head 347c38f8 (fix not yet published; woodpecker FAILURE expected there), Vercel wv1z FAILURE external while the four rootDirectory=null Vercel contexts are SUCCESS."
}
```
