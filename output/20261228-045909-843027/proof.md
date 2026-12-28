# PR #109/#107 CI failure root-cause fix proof (run 20261228-045909-843027)

Task ID: `tas-task-afe74284800736a6ac2b9f0007b8d35fe9f97a526b053a99eb0ab388d89dfb1e`
Branch: `ai/yka_ikiiki_record-main/instruction-20261228-045909-843027` (ai-hub run branch; no new branch, no push)
Fix commit: `ae7db77fc182d280b07b20a4570867198b8cc07f`
Base (recorded mission base): `1c5c765c379e45dc2d881dc2941dcedff5c5ca3a`
Pre-fix HEAD (main): `f869c364b8b6ab068ae79b63f7b268a3ca1f4dbe`
Observed: 2026-12-28. All commands below were executed in this run unless marked as a recorded prior observation.

## Root cause (from investigate stage 20261228-045054-828888, re-verified this run)

Two independent causes:

1. `ci/woodpecker/pr/woodpecker` fails because each PR's own committed TAS proof
   artifact carries trailing whitespace, and `scripts/ci/check.sh` runs
   `node scripts/ci/routing.cjs classify`, whose final
   `git diff --check <merge-base> HEAD` exits nonzero on trailing whitespace
   before the documentation-lane early exit; `check.sh` is `set -euo pipefail`.
2. `Vercel - yka-ikiiki-record-wv1z` fails on every PR head since #103 because
   that Vercel project's stored Root Directory is `vite_app`, a path that does
   not exist in this repository. Owner action only (see External boundaries).

## AC1 - Reproduce, fix, and verify the woodpecker cause

Reproduction at the pre-fix HEAD (this run):

    $ git diff --check 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a f869c364b8b6ab068ae79b63f7b268a3ca1f4dbe
    output/20261228-020613-386777/proof.md:3: trailing whitespace.
    exit=2

Fix (commit ae7db77f, both offending lines stripped; diffs contain nothing else):

- `output/20261228-020613-386777/proof.md` line 3: two trailing spaces removed
  (the only line in that file with trailing whitespace).
- `output/20261228-030136-786916/proof.md` line 14: trailing TAB after the
  `https://vercel.com/github` URL removed (the only line in that file with
  trailing whitespace). The file content is the PR #109 head (510aeeff) copy
  verbatim except for that one line, verified by
  `git cat-file -p 510aeeff...:output/20261228-030136-786916/proof.md | diff - output/20261228-030136-786916/proof.md`
  showing only the line-14 change.
- Both files now contain zero trailing-whitespace lines
  (`grep -nP '[ \t]+$'` finds nothing in either file).

Post-fix verification at the new head (this run):

    $ git diff --check 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a ae7db77fc182d280b07b20a4570867198b8cc07f
    exit=0

Control comparison (this run): `git diff --check 1c5c765c 148568e8` (PR #108,
pipeline 78 success) exits 0 - the same normalization already demonstrated
passing in production.

## AC2 - Full local CI check at the fixed head

    $ bash scripts/ci/check.sh
    (node --test scripts/ci/routing.test.cjs scripts/ci/verify-vercel-ignore-prs.test.cjs)
    tests 8 / pass 8 / fail 0
    {"base":"f869c364...","head":"ae7db77f...","paths":["output/20261228-020613-386777/proof.md","output/20261228-030136-786916/proof.md"],"scope":"documentation-and-ci-policy"}
    CI YAML / JSON structure: passed
    Documentation/CI policy only: product tests and build not required.
    exit=0

No CI workflow file was edited; original triggers, scope and thresholds are
preserved (the only changed files are the two proof artifacts, this proof file,
and the evidence JSON landed verbatim from 74e5da41, see AC4).

## AC3 - CI policy test suite at the fixed head

`node --test scripts/ci/routing.test.cjs scripts/ci/verify-vercel-ignore-prs.test.cjs`
(this run, via check.sh): 8 tests, 8 pass, 0 fail, including the recorded
selectors `vercel-ignore fallback base::skips planning-only change against
origin/main merge-base` and `verify-vercel-ignore-prs::stale script exits 1 and
fixed script exits 0 on docs-only change`. CI routing tooling is healthy; the
failure was payload whitespace, not tooling.

## AC4 - Per-PR verification and external boundaries

Live `gh pr checks` (this run, 2026-12-28) - each affected PR verified
independently; both still show exactly the two failing checks on their own
heads:

PR #109 (head 510aeeff, branch tas/auto/dispatch-da048cc5dad64e269f1b63535cb43d3d):

    Vercel - yka-ikiiki-record-wv1z    fail   Deployment has failed - run this Vercel CLI command: npx vercel inspect dpl_9aVDtLyR3wXUXYASWz5g5VL1dyHC --logs
    ci/woodpecker/pr/woodpecker       fail   Pipeline failed
    Vercel Preview Comments           pass
    Vercel - yka-ikiiki-record         pass   Deployment has completed
    Vercel - yka-ikiiki-record-hmbh   pass   Deployment has completed
    Vercel - yka-ikiiki-record-nxz8    pass   Deployment has completed
    Vercel - yka-ikiiki-record-r26q    pass   Deployment has completed

PR #107 (head 347c38f8, branch tas/auto/accepted-347c38f83bb17fcacfddcc334e1e49d6d24a6879):
the identical pattern (wv1z + woodpecker fail, four sibling Vercel projects and
Vercel Preview Comments pass).

Branch-head diff verification (this run):

    $ git diff --check 1c5c765c 510aeeff  -> exit 2 (proof.md:14 trailing TAB)   [PR #109 head]
    $ git diff --check 1c5c765c 347c38f8  -> exit 2 (proof.md:3 trailing spaces) [PR #107 head]
    $ git diff --check 1c5c765c 148568e8  -> exit 0                             [PR #108 control]

Woodpecker API (raw JSON projections, this run):

- pipeline 78: {"number":78,"status":"success","commit":"148568e8","forge_url":".../pull/108"}
- pipeline 79: {"number":79,"status":"failure","commit":"510aeeff","forge_url":".../pull/109"}
- pipeline 76: {"number":76,"status":"failure","commit":"347c38f8","forge_url":".../pull/107"}
- pipeline 80: {"number":80,"status":"failure","commit":"347c38f8","forge_url":".../pull/110"}

Attribution correction vs the investigate stage: pipeline 80 belongs to PR #110
(NOW MERGED as f869c364 on main), not PR #107; PR #110 and open PR #107 share
the same head commit 347c38f8. PR #110 was merged with red CI and is what
carried the whitespace-dirty `output/20261228-020613-386777/proof.md` onto
main; PR #107's own woodpecker run is pipeline 76.

External boundary 1 - Vercel project `yka-ikiiki-record-wv1z` (owner action
only, NOT fixable by any repository commit):

- Vercel bot table rows (from `docs/ci/pr-103-repair-evidence.json`, recorded
  2026-12-23 from PR #103 comment 7973737562; the file did not exist on main,
  so this run lands it verbatim from commit 74e5da41 to keep the authoritative
  input inspectable at HEAD):
  - {"name":"yka-ikiiki-record","rootDirectory":null,"nextCommitStatus":"DEPLOYED"}
  - {"name":"yka-ikiiki-record-r26q","rootDirectory":null,"nextCommitStatus":"DEPLOYED"}
  - {"name":"yka-ikiiki-record-wv1z","rootDirectory":"vite_app","nextCommitStatus":"FAILED"}
  - {"name":"yka-ikiiki-record-nxz8","rootDirectory":null,"nextCommitStatus":"DEPLOYED"}
  - {"name":"yka-ikiiki-record-hmbh","rootDirectory":null,"nextCommitStatus":"DEPLOYED"}
- Fresh GitHub contents API check (this run): GET
  https://api.github.com/repos/nobu007/yka_ikiiki_record/contents/vite_app
  returns HTTP 404 - the configured Vercel Root Directory does not exist in
  this repository; the Next.js app lives at the repository root.
- Required correction (owner, in Vercel project settings): clear Root Directory
  (or set it to the repository root, matching the four healthy sibling
  projects), or delete/disconnect the wv1z project from the GitHub repository.
- UNVERIFIED: the exact Vercel build-log text (no Vercel CLI auth on this host;
  `npx vercel inspect dpl_... --logs` cannot be run). Reported as unverified,
  not claimed.

External boundary 2 - PR branches #107/#109 (TAS control plane, not fixable by
this repo-local commit): the two open PR heads still carry their own
whitespace-dirty proof artifacts, so their woodpecker checks remain red until
the TAS control plane refreshes those branches with this normalization (rebase
onto the fixed main, or supersede/re-land them through the existing TAS route).
This run cannot push (non-goal), so "both checks green on the inspected heads"
is NOT yet achieved and is NOT claimed. The repo-local half of the completion
condition is done: the shared cause is fixed on the run branch, and
`git diff --check 1c5c765c ae7db77f` exits 0, so any PR branched after this
lands inherits a clean base.

## AC5 - Care-discipline landing

- Commit `ae7db77f` was created on the ai-hub run branch
  `ai/yka_ikiiki_record-main/instruction-20261228-045909-843027` (HEAD was
  already an `ai/` run branch; no branch was created or switched).
- Identity: `git -c user.name="tas-autopilot-care" -c user.email="care@tas-autopilot.local"`.
- Explicitly staged paths only: `output/20261228-020613-386777/proof.md`,
  `output/20261228-030136-786916/proof.md` (fix commit ae7db77f), then
  `output/20261228-045909-843027/proof.md` and
  `docs/ci/pr-103-repair-evidence.json` (evidence commit). No `git add -A`.
- No deletions (nothing to quarantine), no force-push, no push, no default
  branch commit. Landing (FF-merge of the run branch) is the harness's job.
- Final `git status` is clean (see stage report).
