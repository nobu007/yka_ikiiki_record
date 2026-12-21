# llm-wiki change log — yka_ikiiki_record

Entries added when verified work changes repository understanding beyond relationships.
Each entry includes: date, change summary, validation evidence, and restoration commands.

---

## 2026-11-30 — care: quarantine 9 junk llm_analysis drops, untrack host-local audit file

**Trigger**: inbox-care dirty_stale (0.3d inactive, 10 dirty entries)

**Changes**:
- Quarantined 9 untracked `data/llm_analysis_2026112*.md` files (ai-hub monitoring drops, identical placeholder content "alert!/critical/fix it/broken") to host-local `/home/jinno/.local/state/tas_autopilot/dirty_care/yka_ikiiki_record/20261130/`
- Deleted quarantined files from working tree
- Added `data/llm_analysis_*.md` to `.gitignore` (rule had been lost in commit 3c0c74d6 when it replaced b0bd945c's gitignore)
- Untracked `.audit/development_direction.yml` from git index (`.audit/` is already in `.gitignore` per the 3c0c74d6 fix; this was the last remaining tracked file under `.audit/`)

**Validation**: `git status --porcelain` returns empty on main worktree after commit lands

**Restoration commands** (junk only — these are placeholder monitoring drops, not meaningful content):
- `git show b0bd945c:data/llm_analysis_20260506-1055.md` — example of an earlier committed analysis (compare: earlier ones have real content)
- Quarantine copies preserved at `/home/jinno/.local/state/tas_autopilot/dirty_care/yka_ikiiki_record/20261130/`

**Remaining gap**: The ai-hub `scripts_operations/monitoring/llm_analyzer.py` producer continues writing timestamped drops. The gitignore guard prevents future dirtying, but the producer-side root cause belongs to ai-hub (noted in prior care commit b0bd945c).

## 2026-12-12 — care: restore the repository-local commit-guard runtime

**Trigger**: `caretaker_chronic_failure` reported that `loop_md_commit` could not open `tools/commit_guard.py`.

**Cause and changes**: The target checkout's installed `.git/hooks/commit-msg` resolves the repository root and executes `python3 "$root/tools/commit_guard.py" --root "$root"`; the configured global hooksPath delegates to that repository hook. The tracked checkout lacked that runner and its `COMMIT_GUARD.json` config, so the failure was deterministic rather than a transient runner or network error. Added the pinned standard runner, baseline guard rules, and the required repository environment and worker-entry files; linked the worker entry from `AGENTS.md`.

**Validation**: Reproduced the original missing-file invocation (exit 2 before the change); after staging the required files, ran the repository-local guard and the configured Git `commit-msg` hook successfully.

**Restoration commands**: `git show 3ea59ef4c24183332ca09dd98a2ee05cfefc7a43:skills/repository-standard-maintenance/commit_guard.py` (pinned shared runner); `git show 3ea59ef4c24183332ca09dd98a2ee05cfefc7a43:skills/repository-standard-maintenance/commit_guard.baseline.json` (baseline rules).

**Remaining boundary**: TAS owns the rollout and host hook installation. This repository now contains the runner that the installed hook expects; no shared hook or TAS code was changed.

## 2026-12-21 — fix: repair the production `next build` broken since 2026-03-30 and align vercel-ignore routing policy

**Trigger**: PR #97 CI failure (checks "Vercel – yka-ikiiki-record", "Vercel – yka-ikiiki-record-hmbh") at head 62281e4.

**Cause and changes**:
- `src/schemas/api.ts` exported `UserRole` only as a zod VALUE while domain/application code referenced `UserRole` as a TYPE (TS2749/TS6133). Fixed by adding `export type UserRole = z.infer<typeof UserRole>`. Test code calling `UserRole.TEACHER` was repaired to the literal `"TEACHER"` (ZodEnum has no property accessors).
- `pnpm exec tsc --noEmit` at merge-base 732fcd89 reported 392 errors; `next build` (Turbopack) type-checks the full tsconfig include (including `*.test.*`), so every error had to reach zero. All 392 repaired across domain/application/infrastructure/test layers with runtime behavior preserved (jest stayed green throughout; ts-jest does not type-check, so types were fixed to match existing runtime contracts, not the reverse).
- `scripts/ci/routing.cjs` vercel-ignore mode used a narrower policy allowlist than classify mode, so docs-only PRs forced Vercel app builds. Both modes now share one allowlist; regression test added in `scripts/ci/routing.test.cjs`.
- 10 pre-existing eslint errors (would fail the app-lane lint gate) repaired: unused destructured keys in `NotificationProvider.test.ts`, `no-var` in the two ambient `declare global` blocks.

**Validation**: tsc 0 errors (baseline 392); `DATABASE_PROVIDER=mirage pnpm run build` exit 0; `env -u DATABASE_URL DATABASE_PROVIDER=prisma pnpm exec next build` exit 0 (env validation only runs inside dynamic API handlers, never at build scope); jest 2490/2490; `pnpm exec eslint .` exit 0; `node --test scripts/ci/routing.test.cjs` 4/4. Full evidence: `docs/ci/pr-97-repair-evidence.json`.

**Verified knowledge**:
1. `next build` type-checks everything in tsconfig include — test-file type errors block production deployments even when jest (ts-jest without type-check) is green.
2. zod `z.enum(...)` exports a VALUE; a TYPE alias must be exported separately via `z.infer<typeof Schema>`. Property access like `UserRole.TEACHER` does not exist on ZodEnum — use the literal.
3. Under `exactOptionalPropertyTypes` + `noUncheckedIndexedAccess`, expect-matchers need `?.`/`!`/`??` adjustments; intentionally-invalid payloads passed to generic validators need `as unknown as z.infer<typeof schema>`.
4. apexcharts `PointAnnotations.label` is an object (`{ text }`), not a string.

**Remaining boundary**: Vercel account state (5 duplicate projects, missing DATABASE_URL project env) is a Human Operator decision (MS-002); e2e not run on this host (playwright browser binaries absent — CI installs them itself).

## 2026-12-21 — prevent: gate the CI policy regression suite and run the application lane on main

**Trigger**: Prevent-recurrence stage for the PR #97 CI failure (see the fix entry above).

**Causes being prevented**:
1. `scripts/ci/check.sh` only syntax-checked `routing.cjs` (`node --check`); the CI policy regression suites (`routing.test.cjs`, `verify-vercel-ignore-prs.test.cjs`) were never executed by any gate, so a future vercel-ignore/classify allowlist divergence (fix entry root cause 1) could silently return.
2. The canonical lane ran only on PRs whose diff classified as application scope. While PR diffs stayed documentation-only, no gate ever ran the application build on main, so the 2026-03-30 → 2026-12-20 build rot (392 strict-mode type errors + the UserRole type-only export) accumulated undetected (fix entry root cause 2).

**Changes**:
- `scripts/ci/check.sh` runs `node --test scripts/ci/routing.test.cjs scripts/ci/verify-vercel-ignore-prs.test.cjs` before the documentation early-exit, so both lanes gate-execute the PR #97 regression class (7 tests: fallback base, docs-only classification, per-PR verifier, argument validation).
- `.woodpecker.yml` adds a `push` + `branch: main` trigger for the same canonical lane. A main-vs-main diff is empty, `docsOnly` requires `paths.length > 0`, so merged main revisions classify as application scope and always get the full build/lint/test gate — build rot on main can no longer accumulate while PR diffs are documentation-only.
- `package.json` adds a `type-check` script (`tsc --noEmit`) as the canonical local type gate; `next build` type-checks the same tsconfig include, so a local `pnpm run type-check` exit 0 predicts the build-time type check.

**Validation**: `node --test` both policy suites 7/7 pass, 0 skipped at HEAD; `bash -n scripts/ci/check.sh` exit 0; `tsc --noEmit` exit 0 at HEAD (run via the deps-installed twin checkout at fd987f8d — same TypeScript content; this run worktree has no node_modules).

**Remaining boundary**: unchanged from the fix entry — Vercel account state (5 duplicate projects, missing DATABASE_URL project env) stays a Human Operator decision (MS-002); e2e runs only in CI (playwright browsers absent on this host).
