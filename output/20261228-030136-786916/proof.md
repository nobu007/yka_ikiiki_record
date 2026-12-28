# Investigation proof — PR #108 Vercel wv1z CI failure (run 20261228-030136-786916)

- Recorded task_id: `tas-task-b414728f773d0bbbacf29b1927f48e295ade4b0a605d7d8ea37451d1734796b0`
- Worktree: yka_ikiiki_record @ branch `ai/yka_ikiiki_record-main/instruction-20261228-030136-786916`, base commit `1c5c765c379e45dc2d881dc2941dcedff5c5ca3a` (= PR #108 base)
- PR under investigation: #108, head `148568e8e93d94f5d111886757b8ae77757fa75a` (branch `tas/auto/dispatch-db20dab300a64ef185939f0e29346710`)
- Date: 2026-12-28 (UTC). Read-only investigation: no source/doc edits, no commits, no push.

## AC1 — Check rollup at PR #108 head (only wv1z fails)

Command: `gh pr checks 108` (exit 1 because one check failed)

```
Vercel – yka-ikiiki-record-wv1z	fail	0	https://vercel.com/nobu007s-projects/yka-ikiiki-record-wv1z/FHwYu8rAhZsSLjyG36RQn1mVnrgu	Deployment has failed — run this Vercel CLI command: npx vercel inspect dpl_FHwYu8rAhZsSLjyG36RQn1mVnrgu --logs
Vercel Preview Comments	pass	0	https://vercel.com/github	
Vercel – yka-ikiiki-record	pass	0	https://vercel.com/nobu007s-projects/yka-ikiiki-record/8B6JAZ3CLJAsPvuJ6DbxbkoMJUNZ	Deployment has completed
Vercel – yka-ikiiki-record-hmbh	pass	0	https://vercel.com/nobu007s-projects/yka-ikiiki-record-hmbh/FVtHN1abYLRvs9ia634v2uJ2sQnZ	Deployment has completed
Vercel – yka-ikiiki-record-nxz8	pass	0	https://vercel.com/nobu007s-projects/yka-ikiiki-record-nxz8/6PWhdmeipnzzZQ2N1mjA1DTwA2wy	Deployment has completed
Vercel – yka-ikiiki-record-r26q	pass	0	https://vercel.com/nobu007s-projects/yka-ikiiki-record-r26q/GTvgAVbMJRQnhBLoGpM16PdeEqrg	Deployment has completed
ci/woodpecker/pr/woodpecker	pass	0	https://jinno-desktop.tail796c5f.ts.net/repos/31/pipeline/78/1	Pipeline was successful
```

Observation: the failing check is exactly `Vercel – yka-ikiiki-record-wv1z` (deployment dpl_FHwYu8rAhZsSLjyG36RQn1mVnrgu). The four sibling Vercel projects (root-directory unset → repo root) all deploy the same head successfully; Woodpecker CI passes on the same head. This is not transient: the same single failing context also appears at PR #104 (74e5da41), #105 (bcfa0b24), #106 (303710f2) and #107 (347c38f8) — verified this run with `gh pr checks 104|105|106|107` (each shows exactly one `wv1z … fail` row).

## AC2 — Root cause evidence: stored Vercel project setting `Root Directory = vite_app` (external)

### 2a. Vercel bot project table (from PR #104 evidence, commit 74e5da41)

Command: `git show 74e5da41:docs/ci/pr-103-repair-evidence.json` (excerpt)

```json
"vercel_bot_comment": {
  "url": "https://github.com/nobu007/yka_ikiiki_record/pull/103#issuecomment-7973737562",
  "project_statuses": [
    {"name": "yka-ikiiki-record",      "rootDirectory": null,      "nextCommitStatus": "DEPLOYED"},
    {"name": "yka-ikiiki-record-r26q",  "rootDirectory": null,      "nextCommitStatus": "DEPLOYED"},
    {"name": "yka-ikiiki-record-wv1z",  "rootDirectory": "vite_app", "nextCommitStatus": "FAILED"},
    {"name": "yka-ikiiki-record-nxz8",  "rootDirectory": null,      "nextCommitStatus": "DEPLOYED"},
    {"name": "yka-ikiiki-record-hmbh",  "rootDirectory": null,      "nextCommitStatus": "DEPLOYED"}
  ],
  "failed_deployment_url": "https://vercel.com/nobu007s-projects/yka-ikiiki-record-wv1z/43nV8bx8ELTZDsmvV7WNKCPLMNc1"
}
```

Only the project whose stored `rootDirectory` is `vite_app` fails; every project with rootDirectory null (repo root) succeeds on the same commits.

### 2b. The configured root path does not exist in the repository (fresh verification this run)

Command: `gh api "repos/nobu007/yka_ikiiki_record/contents/vite_app?ref=148568e8e93d94f5d111886757b8ae77757fa75a"` (exit 1)

```
{"message":"Not Found","documentation_url":"https://docs.github.com/rest/repos/contents#get-repository-content","status":"404"}gh: Not Found (HTTP 404)
```

`vite_app` is absent at the PR #108 head (and at base 1c5c765c). The Next.js application lives at the repository root (`vercel.json` framework `nextjs`, `package.json` with `next build`).

### 2c. The repository cannot redirect the stored project root

`vercel.json` at base (identical at PR head per #104 evidence `rootDirectory_key_present: false`):

```json
{
  "buildCommand": "pnpm exec prisma generate && npx next build",
  "devCommand": "npx next dev",
  "installCommand": "pnpm install --no-frozen-lockfile",
  "framework": "nextjs",
  "regions": ["hnd1"],
  "env": {"DATABASE_PROVIDER": "prisma"},
  "build": {"env": {"DATABASE_PROVIDER": "prisma"}},
  "ignoreCommand": "node scripts/ci/routing.cjs vercel-ignore"
}
```

No `rootDirectory` key exists (Vercel stores Root Directory as a project setting on the Vercel side, not in `vercel.json`). Matching the misconfiguration by committing a `vite_app` directory would contradict the application's real layout and the repo regression suite added at PR #108 head (`scripts/ci/pr-107-regression.test.cjs` pins that no `vite_app` directory is added).

### 2d. Build-equivalent reproduction is healthy at the repo root

Prior recorded reproduction (PR #104 evidence, same base 1c5c765c): `pnpm install` exit 0, `DATABASE_PROVIDER=prisma pnpm exec prisma generate && npx next build` exit 0 (21 static pages). This matches the four root-based sibling projects deploying the identical head successfully.

### 2e. Deployment log boundary (unverified, reported as such)

`npx vercel inspect dpl_FHwYu8rAhZsSLjyG36RQn1mVnrgu --logs` cannot run: no Vercel CLI auth on this host (`~/.vercel` absent; `~/.local/share/com.vercel.cli/config.json` has `usedBefore: false`; no auth.json; no VERCEL_TOKEN). Fetching https://vercel.com/nobu007s-projects/yka-ikiiki-record-wv1z/FHwYu8rAhZsSLjyG36RQn1mVnrgu returns only the client-rendered shell ("Loading status…", no build log text). The exact Vercel-side error text remains unverified; it does not change the classification, because the stored rootDirectory mismatch is already observed from the bot project table and the 404.

## AC3 — Repo-side CI tooling is healthy at base (node --test)

Command: `node --test scripts/ci/routing.test.cjs scripts/ci/verify-vercel-ignore-prs.test.cjs`

```
tests 8 / suites 2 / pass 8 / fail 0
```

The vercel-ignore routing (skip docs-only, build application changes, fallback base) behaves as designed at base 1c5c765c, and Woodpecker passes on PR #108's head. No repository-local CI defect blocks this PR.

## AC4 — Final stage JSON report (identical to the one in the final message)

```json
{
  "root_cause": "The only failing check at PR #108 head 148568e8e93d94f5d111886757b8ae77757fa75a is 'Vercel – yka-ikiiki-record-wv1z'. Its failure is caused by the Vercel project's stored setting Root Directory='vite_app' (a Vercel-side project setting, evidenced by the Vercel bot project table recorded in PR #104's docs/ci/pr-103-repair-evidence.json) pointing at a path that does not exist in this repository (GitHub contents API returns 404 for vite_app at the PR head; the Next.js app lives at the repo root). The four sibling Vercel projects with Root Directory unset deploy the same head successfully, and the local build-equivalent (pnpm install + prisma generate + next build) exits 0. The same single failing context repeats on PRs #103–#108, so it is a deterministic stored misconfiguration at the Vercel project, not a transient environment issue and not a repository-local defect. vercel.json has no rootDirectory key and no repository commit can redirect the stored Vercel project root; repo policy (pr-107-regression.test.cjs at PR #108 head) also forbids adding a vite_app directory to match the bad setting.",
  "evidence": [
    {"source": "gh pr checks 108 (this run, 2026-12-28): only 'Vercel – yka-ikiiki-record-wv1z' fails (deployment dpl_FHwYu8rAhZsSLjyG36RQn1mVnrgu, 'Deployment has failed'); 'Vercel – yka-ikiiki-record', '-hmbh', '-nxz8', '-r26q' pass 'Deployment has completed' on the same head; ci/woodpecker/pr/woodpecker passes.", "observed": "Single failing check is the wv1z project only; all root-based deployments of the identical head succeed."},
    {"source": "git show 74e5da41:docs/ci/pr-103-repair-evidence.json — Vercel bot project table (PR #103 comment 7973737562, 2026-12-23): yka-ikiiki-record-wv1z rootDirectory='vite_app' nextCommitStatus=FAILED; the other four projects rootDirectory=null DEPLOYED.", "observed": "The only project with a stored Root Directory is the only failing one, and its configured root 'vite_app' differs from the actual repo-root application."},
    {"source": "gh api repos/nobu007/yka_ikiiki_record/contents/vite_app?ref=148568e8e93d94f5d111886757b8ae77757fa75a (this run)", "observed": "HTTP 404 Not Found — the configured root path 'vite_app' does not exist at the PR #108 head."},
    {"source": "vercel.json at base 1c5c765c (and PR #104 evidence: rootDirectory_key_present=false at the PR head)", "observed": "No rootDirectory key exists; framework=nextjs at the repository root; the repository cannot redirect the stored Vercel project Root Directory by any commit."},
    {"source": "gh pr checks 104/105/106/107 (this run)", "observed": "The identical single wv1z failure context appears on every PR head (74e5da41, bcfa0b24, 303710f2, 347c38f8) — deterministic recurrence across ~5 days, not a transient runner/network flake."},
    {"source": "node --test scripts/ci/routing.test.cjs scripts/ci/verify-vercel-ignore-prs.test.cjs at base 1c5c765c (this run)", "observed": "8/8 pass — repo-side vercel-ignore/CI routing tooling is healthy, and Woodpecker passes on PR #108's head, so no repository-local CI defect contributes to this failure."},
    {"source": "Deployment log access attempt for dpl_FHwYu8rAhZsSLjyG36RQn1mVnrgu (this run)", "observed": "Unverified: no Vercel CLI auth on this host (usedBefore=false, no auth.json, no VERCEL_TOKEN) and the dashboard URL serves only a client-rendered shell without build-log text. The exact Vercel-side error line is reported as unverified, not claimed."}
  ],
  "affected_files": [],
  "error_type": "external_only",
  "reproduction_steps": [
    "gh pr checks 108 → observe that only 'Vercel – yka-ikiiki-record-wv1z' fails (dpl_FHwYu8rAhZsSLjyG36RQn1mVnrgu) while the four root-based sibling Vercel projects and Woodpecker pass on head 148568e8.",
    "git show 74e5da41:docs/ci/pr-103-repair-evidence.json → the Vercel bot project table shows yka-ikiiki-record-wv1z rootDirectory='vite_app' (FAILED) vs rootDirectory=null (DEPLOYED) for the siblings.",
    "gh api 'repos/nobu007/yka_ikiiki_record/contents/vite_app?ref=148568e8e93d94f5d111886757b8ae77757fa75a' → HTTP 404, the configured root path does not exist at the PR head.",
    "Optional log confirmation for the Vercel project owner: npx vercel inspect dpl_FHwYu8rAhZsSLjyG36RQn1mVnrgu --logs (requires Vercel auth; unavailable on this host)."
  ],
  "proposed_fix_approach": "External owner action on the Vercel side (Vercel project 'yka-ikiiki-record-wv1z' → Settings → General → Root Directory): clear the Root Directory setting (or set it to the repository root, matching the four healthy sibling projects), because the Next.js application lives at the repo root and 'vite_app' does not exist in this repository. No repository commit can fix this (vercel.json has no rootDirectory key; Vercel stores this setting per project, and repo policy forbids adding a vite_app directory to match the bad setting). After the owner changes the setting, re-run PR #108 checks; the completion condition is 'Vercel – yka-ikiiki-record-wv1z' succeeding on a head whose sibling contexts also succeed, without any repository-side change. If the wv1z project is no longer needed, deleting it (or disconnecting it from this GitHub repository) is an equivalent owner resolution."
}
```
