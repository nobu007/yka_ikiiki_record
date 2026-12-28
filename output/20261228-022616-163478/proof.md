# PR #107 CI failure — fix verification evidence

Task ID: `tas-task-d4949c74d0875405de06d598e9cf33ce8d858857157f938efc3a00e5ee5a18ae`
Run: 20261228-022616-163478 (fix stage, mission inbox-care / auto_merge_blocked, repo yka_ikiiki_record)
Fix commit SHA: `c60bfc089e4496437960c2446fb07f315ee58c8e` on branch
`ai/yka_ikiiki_record-main/instruction-20261228-022616-163478` (worktree HEAD after the fix; landing via the harness FF-merge of that run branch only — no push, no merge, no branch creation).

## Root cause (repository-local, fixed by commit c60bfc08)

PR #107's only changed file is `output/20261228-020613-386777/proof.md` (PR head
`347c38f83bb17fcacfddcc334e1e49d6d24a6879`, base `1c5c765c379e45dc2d881dc2941dcedff5c5ca3a`).
Line 3 of that file ends with two trailing spaces (a Markdown hard-break), and
`scripts/ci/routing.cjs` classify runs `git('diff', '--check', base, 'HEAD')` as a hard
gate before printing the scope, so `scripts/ci/check.sh` fails (exit 1 from the classify
step) before the documentation-only early-exit — this is the
`ci/woodpecker/pr/woodpecker` failure.

Fix: the corrected artifact is committed with only that change — byte-identical to the
PR head version except the two trailing spaces on line 3 are removed (7104 -> 7102
bytes). No repository source, CI script, threshold, trigger or scope was modified; the
whitespace gate itself is preserved.

## Verification commands and results (all run in this worktree, 2026-12-28)

| # | Command | Observed result |
| --- | --- | --- |
| 1 | `git diff --check 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a 347c38f83bb17fcacfddcc334e1e49d6d24a6879` | prints `output/20261228-020613-386777/proof.md:3: trailing whitespace.` — exit code 2 (pre-fix reproduction of the Woodpecker gate failure) |
| 2 | `git show 347c38f8:output/20261228-020613-386777/proof.md \| diff - output/20261228-020613-386777/proof.md` | one hunk only: `3c3` — line 3 trailing `␠␠` removed; every other byte identical |
| 3 | `wc -c` on PR head blob vs fixed file | 7104 vs 7102 bytes (exactly the two trailing spaces removed) |
| 4 | `git diff --check 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a c60bfc089e4496437960c2446fb07f315ee58c8e` | no output — exit code 0 (the failing gate now passes) |
| 5 | `node scripts/ci/routing.cjs classify` at fix commit c60bfc08 | `{"base":"1c5c765c...","head":"c60bfc089e4496437960c2446fb07f315ee58c8e","paths":["output/20261228-020613-386777/proof.md","output/20261228-021758-506344/proof.md"],"scope":"documentation-and-ci-policy"}` — exit 0 |
| 6 | `node --test scripts/ci/routing.test.cjs scripts/ci/verify-vercel-ignore-prs.test.cjs` | tests 8, pass 8, fail 0 (the same CI policy suites `scripts/ci/check.sh` runs in the Woodpecker ci step) |
| 7 | `git diff --stat 347c38f83bb17fcacfddcc334e1e49d6d24a6879 c60bfc089e4496437960c2446fb07f315ee58c8e` | `output/20261228-020613-386777/proof.md \| 2 +-` (the whitespace-only fix; the other stat line is the earlier investigation artifact from base, not from the PR head) |

## External blocker (Vercel – yka-ikiiki-record-wv1z, NOT fixed by this change)

The second red check on PR #107, `Vercel – yka-ikiiki-record-wv1z`, is an external
project-settings mismatch that cannot be fixed from inside this repository:

- The stored Vercel project `yka-ikiiki-record-wv1z` has Root Directory = `vite_app`
  (Vercel bot project table recorded in `docs/ci/pr-103-repair-evidence.json` via PR #104).
- `vite_app` does not exist anywhere in this repository: at the PR head,
  `git cat-file -e 347c38f8:vite_app` fails (`fatal: path 'vite_app' does not exist`),
  and the GitHub contents API returns HTTP 404 for `vite_app?ref=347c38f8`.
- `vercel.json` at the head has no `rootDirectory` key (verified: the file contains only
  buildCommand, devCommand, installCommand, framework, regions, env, build.env,
  ignoreCommand), so no repository change can correct the stored project setting.
- The four sibling Vercel contexts with rootDirectory=null report SUCCESS on the same
  head (PR #107 statusCheckRollup, gh pr view, 2026-12-28), which isolates the failure
  to the wv1z project configuration.

Required owner action (outside this repo): clear or correct Root Directory=`vite_app`
on Vercel project `yka-ikiiki-record-wv1z` (the Next.js app is at the repository root),
then rerun PR #107's checks. Until then the wv1z status stays red for every PR. This
change does not claim to turn that check green.

## Unverified / follow-up (not in scope)

- `ci/woodpecker/pr/woodpecker` on PR #107 itself cannot be re-observed from this
  worktree (CI runs only on the remote PR head); the fix is verified by the identical
  local gate command (rows 1, 4, 5) that the Woodpecker ci step runs.
- Pre-existing main-branch jest failure (`src/utils/statsCalculator.aggregation.test.ts`
  calculateDayOfWeekStats: friday avgEmotion expected 3, received 3.5, Woodpecker
  pipeline 71 on the base commit) is unrelated to this docs-only lane and remains
  separate follow-up work.
