# PR #107 recurrence-prevention evidence

Task ID: `tas-task-d4949c74d0875405de06d598e9cf33ce8d858857157f938efc3a00e5ee5a18ae`
Run: 20261228-024204-771680 (prevent-recurrence stage, mission inbox-care / auto_merge_blocked, repo yka_ikiiki_record)
Prevention commit SHA: `0deaec3292dd443c70097af387808c5d5be84d82` on branch
`ai/yka_ikiiki_record-main/instruction-20261228-024204-771680` (harness-owned landing; no push, no merge,
no branch creation). This evidence file is the only content of the follow-up commit.

## What is being prevented

PR #107 failed CI at head `347c38f83bb17fcacfddcc334e1e49d6d24a6879` with two red checks:

1. `ci/woodpecker/pr/woodpecker` (repository-local, already fixed by `c60bfc08`): a trailing-whitespace
   line in `output/20261228-020613-386777/proof.md` tripped `git diff --check` inside
   `scripts/ci/routing.cjs classify`, which runs as a hard gate before `scripts/ci/check.sh` can
   early-exit the documentation-only lane. Recurrence risk: any future commit (especially agent-written
   proof artifacts) reintroduces the failure, and the CI log shows only a bare
   `Command failed: git diff --check ...` with no file or line, which is why PR #107 needed manual
   offline reproduction.
2. `Vercel - yka-ikiiki-record-wv1z` (external, unfixed by design): the stored Vercel project has
   Root Directory=`vite_app` while no such directory exists at any head; the Next.js app is at the
   repository root. No repository commit can correct the stored project setting.

## Prevention implemented (commit 0deaec32)

- `scripts/ci/pr-107-regression.test.cjs` (new, node:test): pins failure class 1 by reproducing it on
  a synthetic repo (classify exits 1 with the trailing-whitespace file/line on a docs-only change;
  exits 0 with scope `documentation-and-ci-policy` when the same change is clean; a diff touching only
  the new policy test file stays in the documentation-and-ci-policy lane) and pins failure class 2's
  repository-side facts (vercel.json claims no absent `rootDirectory`; framework stays `nextjs`;
  `package.json` stays at the repository root; no `vite_app` directory may be added to match the
  external project setting).
- `scripts/ci/check.sh`: the new suite is added to the CI policy `node --test` line, so it runs in
  BOTH lanes (the documentation lane early-exits only after this line).
- `scripts/ci/routing.cjs`: two changes, both policy-only.
  (a) `scripts/ci/pr-107-regression.test.cjs` joins the documentation-and-ci-policy allowlist so a
  docs+test PR keeps the light lane (otherwise the pre-existing main-branch jest failure in the
  application lane blocks it).
  (b) The classify catch block now surfaces the failing gate's captured stdout (the
  `git diff --check` file/line message) before the generic error, instead of discarding it. This is a
  diagnosability-only change: the gate itself, its triggers, thresholds, exit codes and scope are
  byte-for-byte unchanged, and the pre-change behavior (`Command failed: git diff --check ...`, exit 1)
  is preserved verbatim when there is no gate output to surface.
- `docs/llm-wiki/relations.md`: under `vercel-project-wv1z-config`, an Evidence line for the new
  suite (sha256 of the committed bytes) and an Observation recording what the suite pins.

Scope note (deviation from the recorded non-goal wording): the recorded non-goal said the only
routing.cjs change would be the allowlist entry. During implementation the first acceptance criterion
("classify exits 1 with a trailing-whitespace message") proved unsatisfiable against the existing
catch block, which discards `git diff --check`'s stdout, so the diagnosability-only change (b) was
added to satisfy it. No check, threshold, trigger, exit code or scope was weakened; this is reported
rather than silently absorbed.

## Verification commands and results (all run in this worktree, 2026-12-28)

| # | Command | Observed result |
| --- | --- | --- |
| 1 | `node --check scripts/ci/routing.cjs && node --check scripts/ci/pr-107-regression.test.cjs && bash -n scripts/ci/check.sh` | exit 0 (syntax) |
| 2 | `node --test scripts/ci/pr-107-regression.test.cjs` | tests 5, suites 2, pass 5, fail 0 |
| 3 | `node --test scripts/ci/routing.test.cjs scripts/ci/verify-vercel-ignore-prs.test.cjs scripts/ci/pr-107-regression.test.cjs` | tests 13, pass 13, fail 0 (the exact suite check.sh runs) |
| 4 | `bash scripts/ci/check.sh` | all 13 policy tests pass, classify prints `scope: documentation-and-ci-policy`, `CI YAML / JSON structure: passed`, documentation-lane early exit 0 |
| 5 | `node scripts/ci/routing.cjs classify` at commit 0deaec32 (base `1c5c765c...`) | exit 0, paths include the four changed files plus the run-branch artifacts, scope `documentation-and-ci-policy` |
| 6 | `git diff --check 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a 0deaec32` | no output, exit 0 — the prevention change itself passes the gate it pins |
| 7 | `sha256sum scripts/ci/pr-107-regression.test.cjs` | `71aee93abbcf1edcff7eaf670f892652ed730ef2452b31ff95e4116f208abc94` — identical to the Evidence hash recorded in `docs/llm-wiki/relations.md` |
| 8 | `git status --short` after both commits | clean tree, HEAD parked on `ai/yka_ikiiki_record-main/instruction-20261228-024204-771680` |

## External boundary (unchanged, owner action)

The `Vercel - yka-ikiiki-record-wv1z` check stays red for every PR head until the Vercel project owner
clears or corrects Root Directory=`vite_app` on project `yka-ikiiki-record-wv1z`. This change neither
claims nor attempts to turn that check green; the follow-up remains recorded in
`docs/llm-wiki/relations.md`.

## Unverified

- Remote CI (`ci/woodpecker/pr/woodpecker`, all Vercel contexts) runs only on the remote PR head and
  cannot be observed from this worktree; it is verified here through the identical local commands
  (rows 3-6) that the Woodpecker ci step runs.
- The pre-existing main-branch jest failure (`src/utils/statsCalculator.aggregation.test.ts`) is
  unrelated to this documentation-and-ci-policy change and remains separate follow-up work.
