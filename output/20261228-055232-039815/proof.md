# PR #111 Vercel wv1z root-cause proof

Task ID: `tas-task-11be24cab10855e63eaa13ad2311dda1525e73a97220fddebd61a5f0bdf35f58`
Observed: 2026-12-28 (latest observation 2026-12-28T05:56:39Z). Investigation
stage only — no repository source file was edited, nothing was committed, and no
CI retry, deploy or Vercel account operation was performed. The compact
machine-readable copy of the same evidence is `proof.json` in this directory.

Reported failure (inbox event): PR #111 failed CI at the inspected head
`ca2103a03b2573ad8f04801df5c8864a5a53ef57` with
`check failed: Vercel – yka-ikiiki-record-wv1z`.

## AC1 — live GitHub check state at the reported head

PR #111 (base `f869c364b8b6ab068ae79b63f7b268a3ca1f4dbe`, head
`ca2103a03b2573ad8f04801df5c8864a5a53ef57`, OPEN, MERGEABLE):

```text
$ gh pr checks 111
Vercel – yka-ikiiki-record-wv1z	fail	0	https://vercel.com/nobu007s-projects/yka-ikiiki-record-wv1z/BfnPSLn3gKF46YvSDFYymEHgMMku	Deployment has failed — run this Vercel CLI command: npx vercel inspect dpl_BfnPSLn3gKF46YvSDFYymEHgMMku --logs
Vercel Preview Comments	pass	0	https://vercel.com/github
ci/woodpecker/pr/woodpecker	pending	0	https://jinno-desktop.tail796c5f.ts.net/repos/31/pipeline/82/1	Pipeline is running
Vercel – yka-ikiiki-record	pass	0	https://vercel.com/nobu007s-projects/yka-ikiiki-record/H2qjPWsiXhgALPLj1JCu9oyQwfhf	Deployment has completed
Vercel – yka-ikiiki-record-hmbh	pass	0	https://vercel.com/nobu007s-projects/yka-ikiiki-record-hmbh/DNQ2uBRmhM1f6f74iP1EREt5Ncgw	Deployment has completed
Vercel – yka-ikiiki-record-nxz8	pass	0	https://vercel.com/nobu007s-projects/yka-ikiiki-record-nxz8/69L79hQ1hb4MfgDMxZDKPQnphhmC	Deployment has completed
Vercel – yka-ikiiki-record-r26q	pass	0	https://vercel.com/nobu007s-projects/yka-ikiiki-record-r26q/2q2o3fzx1XZMhfkcPH9FYwmRnymB	Deployment has completed
```

The Vercel bot's own PR #111 comment carries the per-project table. Read-only
decode of its `[vc]: #<sig>:<base64 JSON>` payload:

```text
$ gh pr view 111 --json comments --jq '[.comments[] | select(.author.login=="vercel") | .body] | .[0]'
[vc]: #t1QPlQHtkjPqKIr74NJTFevYOSl3J9jzXXPzL4PL0zc=:eyJpc01vbm9yZXBvIjp0cnVlLCJ0eXBlIjoiZ2l0aHViIiwicHJvamVjdHMiOlt7Im5hbWUiOiJ5a2EtaWtpaWtpLXJlY29yZC13djF6IiwiLi4u

$ python3  # decode the base64 JSON after the signature colon
yka-ikiiki-record-wv1z | rootDirectory: vite_app | status: FAILED
  inspectorUrl: https://vercel.com/nobu007s-projects/yka-ikiiki-record-wv1z/BfnPSLn3gKF46YvSDFYymEHgMMku
yka-ikiiki-record | rootDirectory: None | status: DEPLOYED
yka-ikiiki-record-r26q | rootDirectory: None | status: DEPLOYED
yka-ikiiki-record-nxz8 | rootDirectory: None | status: DEPLOYED
yka-ikiiki-record-hmbh | rootDirectory: None | status: DEPLOYED
```

Vercel's own bot therefore attributes `rootDirectory: "vite_app"` and
`FAILED` to wv1z on this head, while the four `rootDirectory=null` projects are
`DEPLOYED`. The wv1z inspector URL is exactly the failing check's deployment
`BfnPSLn3gKF46YvSDFYymEHgMMku`. The identical signature (wv1z FAILED with
Root Directory=`vite_app`, four null-root projects DEPLOYED) was recorded for
PR #103 in `docs/ci/pr-103-repair-evidence.json` and for PR #107 in the
`vercel-project-wv1z-config` section of `docs/llm-wiki/relations.md`
(commits `f2d4c31a` / `3a9c2a51` on this same PR #111 branch).

## AC2 — local reproductions at the reported head

(a) The stored Vercel root points at a path that does not exist in the repo:

```text
$ git cat-file -e ca2103a03b2573ad8f04801df5c8864a5a53ef57:vite_app
fatal: path 'vite_app' does not exist in 'ca2103a0'   (exit 128)
```

(b) Repository-side config cannot redirect the stored project root:

```text
$ git show ca2103a03b2573ad8f04801df5c8864a5a53ef57:vercel.json
{"buildCommand": "pnpm exec prisma generate && npx next build", "devCommand": "npx next dev",
 "installCommand": "pnpm install --no-frozen-lockfile", "framework": "nextjs",
 "regions": ["hnd1"], "env": {"DATABASE_PROVIDER": "prisma"},
 "build": {"env": {"DATABASE_PROVIDER": "prisma"}},
 "ignoreCommand": "node scripts/ci/routing.cjs vercel-ignore"}
→ rootDirectory key present: False  (file identical to base f869c364)
```

(c) The application build was legitimately requested for this head, so the wv1z
failure is a real deployment attempt, not an ignore-routing bug:

```text
$ git diff --name-only f869c364b8b6ab068ae79b63f7b268a3ca1f4dbe..ca2103a03b2573ad8f04801df5c8864a5a53ef57
docs/ci/pr-103-repair-evidence.json
docs/llm-wiki/relations.md
output/20261228-020613-386777/proof.md
output/20261228-030136-786916/proof.md
output/20261228-045909-843027/proof.md
output/20261228-050703-683455/proof.json
output/20261228-051240-708012/proof.md
scripts/ci/check.sh
scripts/ci/pr-107-regression.test.cjs
scripts/ci/routing.cjs
src/utils/statsCalculator.aggregation.test.ts      ← non-policy application path

$ # detached temporary worktree at ca2103a03b2573ad8f04801df5c8864a5a53ef57 (removed after probe)
$ VERCEL_GIT_PREVIOUS_SHA= node scripts/ci/routing.cjs vercel-ignore
Planning-only scope not proven: build normally.   (exit 1)
```

Because the diff contains `src/utils/statsCalculator.aggregation.test.ts`
(commit `a81f1832`, "fix(test): make day-of-week fixture timezone-independent"),
`vercel.json`'s ignoreCommand correctly exits 1 ("build normally") on every
Vercel project. The four projects whose stored Root Directory is null build the
root Next.js app successfully ("Deployment has completed"); wv1z alone fails
because its stored Root Directory `vite_app` does not exist in the repository.

## AC3 — final stage JSON report (verbatim)

```json
{
  "root_cause": "The failing check 'Vercel – yka-ikiiki-record-wv1z' on PR #111 (head ca2103a03b2573ad8f04801df5c8864a5a53ef57) is a stored external Vercel project setting, not repository content: Vercel project yka-ikiiki-record-wv1z has Root Directory='vite_app' (vercel bot project table on PR #111) while this repository's Next.js app lives at the repository root — no vite_app path exists at the head (git cat-file -e <head>:vite_app exits 128) and vercel.json has no rootDirectory key, so no repository commit can redirect the stored project root. The head's diff includes the non-policy path src/utils/statsCalculator.aggregation.test.ts, so vercel.json's ignoreCommand correctly requests a real application build (probe exit 1 'build normally'); on the same head the four correctly configured Vercel projects (rootDirectory=null) deploy successfully while wv1z fails at its root-directory boundary. The identical signature was already observed on PR #103 and PR #107 and is pinned on this PR branch in docs/llm-wiki/relations.md (section vercel-project-wv1z-config) and scripts/ci/pr-107-regression.test.cjs. This is a persistent external misconfiguration that stays red for every PR head until the Vercel project setting is corrected.",
  "evidence": [
    {
      "source": "gh pr checks 111 at 2026-12-28T05:56:39Z, PR head ca2103a03b2573ad8f04801df5c8864a5a53ef57 (captured in output/20261228-055232-039815/proof.json gh_checks).",
      "observed": "'Vercel – yka-ikiiki-record-wv1z' fail — 'Deployment has failed', deployment dpl_BfnPSLn3gKF46YvSDFYymEHgMMku; 'Vercel – yka-ikiiki-record', '-hmbh', '-nxz8', '-r26q' all pass — 'Deployment has completed'; ci/woodpecker/pr/woodpecker pending."
    },
    {
      "source": "vercel bot comment on PR #111 (author login 'vercel'), base64 [vc] project table decoded read-only.",
      "observed": "yka-ikiiki-record-wv1z rootDirectory='vite_app' nextCommitStatus=FAILED, inspectorUrl .../yka-ikiiki-record-wv1z/BfnPSLn3gKF46YvSDFYymEHgMMku matching the failing check's URL; yka-ikiiki-record, -r26q, -nxz8, -hmbh all rootDirectory=null and DEPLOYED on the same head."
    },
    {
      "source": "git cat-file -e ca2103a03b2573ad8f04801df5c8864a5a53ef57:vite_app in the investigation worktree.",
      "observed": "Exit 128: fatal: path 'vite_app' does not exist in 'ca2103a0' — the stored project root points at a path absent from the inspected head."
    },
    {
      "source": "git show ca2103a03b2573ad8f04801df5c8864a5a53ef57:vercel.json (identical to base f869c364; vercel.json in this checkout is the same file).",
      "observed": "framework=nextjs with the app at the repository root, ignoreCommand=node scripts/ci/routing.cjs vercel-ignore, and no rootDirectory key — repository commits cannot redirect the stored Vercel project root."
    },
    {
      "source": "ignoreCommand probe in a disposable detached temporary worktree at the head (worktree removed after the probe).",
      "observed": "VERCEL_GIT_PREVIOUS_SHA= node scripts/ci/routing.cjs vercel-ignore exits 1 'Planning-only scope not proven: build normally.' because git diff --name-only f869c364..ca2103a0 includes the non-policy path src/utils/statsCalculator.aggregation.test.ts; the application build was legitimately requested, and the four rootDirectory=null projects completed that same build successfully."
    },
    {
      "source": "Vercel auth availability check on this host.",
      "observed": "~/.local/share/com.vercel.cli/config.json contains only the 'usedBefore' key (no token) and the vercel CLI is absent from PATH, so the dpl_BfnPSLn3gKF46YvSDFYymEHgMMku logs could not be inspected; the Vercel-side attribution relies on Vercel's own bot project table instead."
    }
  ],
  "affected_files": [],
  "error_type": "external_only",
  "reproduction_steps": [
    "gh pr checks 111  (wv1z fail; the four other Vercel contexts pass at the same head)",
    "gh pr view 111 --json comments --jq '[.comments[] | select(.author.login==\"vercel\") | .body] | .[0]' and base64-decode the [vc] project table after the signature colon",
    "git cat-file -e ca2103a03b2573ad8f04801df5c8864a5a53ef57:vite_app  (exit 128: path does not exist)",
    "git show ca2103a03b2573ad8f04801df5c8864a5a53ef57:vercel.json  (no rootDirectory key)",
    "git diff --name-only f869c364b8b6ab068ae79b63f7b268a3ca1f4dbe..ca2103a03b2573ad8f04801df5c8864a5a53ef57  (includes src/utils/statsCalculator.aggregation.test.ts)",
    "In a disposable detached worktree at ca2103a03b2573ad8f04801df5c8864a5a53ef57: VERCEL_GIT_PREVIOUS_SHA= node scripts/ci/routing.cjs vercel-ignore  (exit 1 'build normally')"
  ],
  "proposed_fix_approach": "External-only: the Vercel project owner (Human Operator decision under MS-002, outside repository authority) must clear or correct Root Directory='vite_app' on Vercel project yka-ikiiki-record-wv1z — the Next.js app is at the repository root — or remove/disconnect the duplicate wv1z project so it stops gating PRs (five duplicate Vercel projects are already documented in docs/ci/pr-103-repair-evidence.json). Then rerun PR #111's checks; completion condition: wv1z succeeds on a head whose other Vercel contexts already succeed, with no repository-side change. Do NOT add a vite_app directory or a rootDirectory key to match the bad setting — scripts/ci/pr-107-regression.test.cjs on this PR branch pins those repository-side facts. The repository itself needs no change for this failure; no evidence-only commit or PR is created in this investigation stage."
}
```

## AC4 — unverified items (explicitly not claimed)

- Vercel-side deployment logs for `dpl_BfnPSLn3gKF46YvSDFYymEHgMMku` were NOT
  inspected: this host has no Vercel auth token
  (`~/.local/share/com.vercel.cli/config.json` holds only `usedBefore`) and no
  `vercel` CLI on PATH. The Vercel-side attribution comes from Vercel's own bot
  project table on PR #111, which reports the Root Directory and status per
  project.
- `ci/woodpecker/pr/woodpecker` was still `pending — Pipeline is running` at
  2026-12-28T05:56:39Z; its final result is not claimed here.
- The stored Vercel project setting itself is account-side state; no
  repository-side fix is claimed, and none is needed for this failure.
- Working tree at the end of this stage: clean apart from this untracked,
  run-specific `output/20261228-055232-039815/` evidence directory, which the
  harness contract permits Git to ignore; nothing was committed or pushed.
