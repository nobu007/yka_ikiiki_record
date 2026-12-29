# PR #107 CI failure root-cause proof (investigation stage)

Task ID: `tas-task-d4949c74d0875405de06d598e9cf33ce8d858857157f938efc3a00e5ee5a18ae`
Observed: 2026-12-28. Investigation only; no repository source files were edited or committed.
Target: PR #107 `nobu007/yka_ikiiki_record` head `347c38f83bb17fcacfddcc334e1e49d6d24a6879`, base `1c5c765c379e45dc2d881dc2941dcedff5c5ca3a` (main). PR diff = one new file: `output/20261228-020613-386777/proof.md` (+91, an earlier run's merge-conflict evidence artifact).

Two checks FAIL at head: `ci/woodpecker/pr/woodpecker` and `Vercel – yka-ikiiki-record-wv1z`. The other four Vercel projects and `Vercel Preview Comments` succeed on the same head (raw rollup in `raw-evidence.log`, line 2).

## AC1 — Woodpecker failure: exact command, file:line, reproduced

Failing step: Woodpecker pipeline 76 (repo 31), step `ci` runs `bash scripts/ci/check.sh`. All prior sub-steps pass (routing syntax checks, `node --test` CI policy suites: 8/8 pass). The pipeline log then ends with:

```text
Command failed: git diff --check 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a HEAD
```

That is the catch-block error message of `scripts/ci/routing.cjs` `classify` mode, which runs `git('diff', '--check', base, 'HEAD')` as a hard whitespace/conflict-marker gate before classifying scope. Local reproduction in this worktree (base..PR head):

```text
$ git fetch --no-tags origin tas/auto/accepted-347c38f83bb17fcacfddcc334e1e49d6d24a6879
$ git diff --check 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a FETCH_HEAD
output/20261228-020613-386777/proof.md:3: trailing whitespace.
+Task ID: `tas-task-f7d44298983d9e479ffcb63a60a2056536885c85477696df2e666cc6a3eb2bdb`
EXIT:2
```

Root cause (woodpecker): PR head's `output/20261228-020613-386777/proof.md` line 3 ends with two trailing spaces (a Markdown hard-break, confirmed with `cat -A` on the head blob: `` `...`  $``). `git diff --check` exits 2 on any newly introduced trailing whitespace, so `routing.cjs classify` exits 1 and the whole `ci` step fails before the docs-only early-exit can apply. This is repo-local and fixable: strip the trailing whitespace on the PR branch (the `--check` gate itself is an intentional existing check and must be preserved).

## AC2 — Vercel wv1z failure: external project configuration

`Vercel – yka-ikiiki-record-wv1z` FAILURE (started 2026-12-28T02:12:39Z, deployment https://vercel.com/nobu007s-projects/yka-ikiiki-record-wv1z/2WExXXxDiwCTNM3CFBLQqeKUtQAo). The four sibling projects (`yka-ikiiki-record`, `-r26q`, `-nxz8`, `-hmbh`) report SUCCESS on the same head, and the repo's `vercel.json` contains no `rootDirectory` key.

Prior independently collected evidence (open PR #104, `docs/ci/pr-103-repair-evidence.json`, observed 2026-12-23) records the Vercel bot's own project table: `yka-ikiiki-record-wv1z` is the only project with `rootDirectory: "vite_app"`, and it reports FAILED while all `rootDirectory: null` projects report DEPLOYED. `vite_app` does not exist at base or head — GitHub contents lookup at head returns 404 (re-verified this run: `gh api repos/nobu007/yka_ikiiki_record/contents/vite_app?ref=347c38f8...` → `HTTP/2.0 404 Not Found`, in `raw-evidence.log`).

Root cause (wv1z): stored Vercel project setting Root Directory=`vite_app` points at a path absent from the repository. No repository file change can repair a Vercel-project setting; the fix is external (project owner clears/corrects Root Directory in the Vercel project `yka-ikiiki-record-wv1z`). Unverified: the exact Vercel-internal failing step/error text (deployment log page not machine-readable from this environment), consistent with the PR #104 evidence's `not_claimed` field.

## AC3 — Unrelated pre-existing main defect (not a PR #107 blocker)

Woodpecker push pipeline 71 (main commit `1c5c765c`, current PR base) failed in the application lane at jest:

```text
FAIL src/utils/statsCalculator.aggregation.test.ts
  ● statsCalculator Aggregation Functions › calculateDayOfWeekStats › 曜日別統計を正しく計算する
    Expected: 3 / Received: 3.5  (friday avgEmotion, line 92)
Tests: 1 failed, 2489 passed, 2490 total
```

This is a real defect on main, but it is NOT why PR #107 fails: once the whitespace gate passes, PR #107's diff is documentation-only (`*.md`) and `check.sh` early-exits before install/build/tests. Reported as follow-up; not fixed in this stage.

## AC4 — Stage JSON report (verbatim)

```json
{
  "root_cause": "Two independent causes. (1) ci/woodpecker/pr/woodpecker: the PR's only file output/20261228-020613-386777/proof.md introduces trailing whitespace at line 3 (Markdown hard-break), and scripts/ci/routing.cjs classify runs 'git diff --check base HEAD' as a hard gate, so scripts/ci/check.sh exits 1 before the docs-only early-exit; reproduced locally with exit 2. (2) Vercel – yka-ikiiki-record-wv1z: the stored Vercel project setting Root Directory=vite_app points to a path that does not exist in the repository (GitHub contents 404 at head), while the four rootDirectory=null projects succeed on the same head; this repeats the already-documented PR #103/#105 external config mismatch and cannot be fixed from inside the repo.",
  "evidence": [
    {
      "source": "GitHub PR #107 statusCheckRollup at head 347c38f8 via gh pr view (2026-12-28): ci/woodpecker/pr/woodpecker=FAILURE, Vercel – yka-ikiiki-record-wv1z=FAILURE, four other Vercel contexts=SUCCESS; PR diff = output/20261228-020613-386777/proof.md only (+91)",
      "observed": "raw-evidence.log line 2 (gh pr view JSON)"
    },
    {
      "source": "Woodpecker pipeline 76 step 'ci' log (woodpecker-cli pipeline log show 31 76 3): CI policy node --test suites pass 8/8, then 'Command failed: git diff --check 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a HEAD' — scripts/ci/routing.cjs catch block",
      "observed": "pipeline log tail captured this run; reproduced locally: git diff --check 1c5c765c FETCH_HEAD → 'output/20261228-020613-386777/proof.md:3: trailing whitespace.' exit 2; cat -A of head blob line 3 shows trailing '  '"
    },
    {
      "source": "Vercel project config evidence: PR #104 docs/ci/pr-103-repair-evidence.json (Vercel bot project table: wv1z rootDirectory='vite_app' FAILED, others null DEPLOYED) plus this run's gh api contents/vite_app?ref=347c38f8 → HTTP 404",
      "observed": "vercel.json at head has no rootDirectory key; four sibling Vercel statuses SUCCESS on same head"
    },
    {
      "source": "Woodpecker pipeline 71 (push of base commit 1c5c765c to main): jest failure src/utils/statsCalculator.aggregation.test.ts calculateDayOfWeekStats friday avgEmotion expected 3 received 3.5",
      "observed": "pre-existing main defect, unrelated to PR #107 docs-only lane"
    }
  ],
  "affected_files": ["output/20261228-020613-386777/proof.md"],
  "error_type": "mixed: repository-local CI gate failure (trailing whitespace vs git diff --check) plus external-only Vercel project misconfiguration",
  "reproduction_steps": [
    "git fetch --no-tags origin tas/auto/accepted-347c38f83bb17fcacfddcc334e1e49d6d24a6879",
    "git diff --check 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a FETCH_HEAD → prints 'output/20261228-020613-386777/proof.md:3: trailing whitespace.' and exits 2 (same gate that fails Woodpecker pipeline 76 step ci)",
    "woodpecker-cli pipeline log show 31 76 3 → ends 'Command failed: git diff --check 1c5c765c... HEAD'",
    "gh api repos/nobu007/yka_ikiiki_record/contents/vite_app?ref=347c38f83bb17fcacfddcc334e1e49d6d24a6879 → HTTP 404 (wv1z Root Directory target missing)"
  ],
  "proposed_fix_approach": "Repo-local (fix stage): on the PR branch, remove the two trailing spaces at line 3 of output/20261228-020613-386777/proof.md (content otherwise unchanged); rerun 'git diff --check 1c5c765c <head>' (must exit 0) and 'node scripts/ci/routing.cjs classify' against the PR head (must report scope documentation-and-ci-policy); the whitespace gate itself is preserved. Prevention: TAS-side proof-artifact writers must not emit trailing whitespace in committed .md. External (owner action, cannot be done from this repo): clear or correct Root Directory=vite_app on Vercel project yka-ikiiki-record-wv1z, then rerun PR #107 checks; until then the wv1z status stays red for every PR. Follow-up (separate work): fix main-branch jest failure in src/utils/statsCalculator.aggregation.test.ts / calculateDayOfWeekStats (pipeline 71)."
}
```

## Verification commands run (all read-only)

- `gh pr view 107 --repo nobu007/yka_ikiiki_record --json ...` (state, SHAs, rollup)
- `gh pr diff 107 --name-only`
- `git fetch origin tas/auto/accepted-...` + `git diff --check 1c5c765c FETCH_HEAD` → exit 2
- `git show 347c38f8:output/20261228-020613-386777/proof.md | sed -n '1,8p' | cat -A` (trailing spaces on line 3)
- `woodpecker-cli pipeline ls 31`, `ps 31 76`, `log show 31 76 3`, `log show 31 71`
- `gh api .../contents/vite_app?ref=347c38f8...` → 404
- `node scripts/ci/routing.cjs classify` at base worktree HEAD (sanity: works locally, empty diff → scope application)

Unverified: exact Vercel deployment-log error text for wv1z (page not machine-readable here) — consistent with PR #104 evidence, which also left this unclaimed.
