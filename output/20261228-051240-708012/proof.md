# Prevent-recurrence stage proof — run 20261228-051240-708012

- schema: prevent-recurrence-proof/v1
- stage: prevent recurrence (chain iteration 3, after investigate/fix/verify)
- task_id: tas-task-afe74284800736a6ac2b9f0007b8d35fe9f97a526b053a99eb0ab388d89dfb1e
- branch: ai/yka_ikiiki_record-main/instruction-20261228-051240-708012
- base recorded by mission: 1c5c765c379e45dc2d881dc2941dcedff5c5ca3a; current origin/main: f869c364

## Prevention landed on this branch

Commit 3a9c2a51 "test(ci): pin PR #107 whitespace gate and vercel wv1z boundary"
reuses the pending prevention commit 0deaec32 from the PR #107/#108 lane
(branch tas/auto/dispatch-db20dab300a64ef185939f0e29346710, PR #108 head
148568e8, woodpecker pipeline 78 green in the light lane):

- scripts/ci/pr-107-regression.test.cjs (new, 5 tests): pins that
  routing.cjs classify exits 1 on trailing whitespace in a docs-only diff,
  exits 0 whitespace-clean, keeps policy-test-only diffs in the light lane,
  and pins the repository-side facts of the external Vercel wv1z boundary
  (no absent rootDirectory claim in vercel.json, no vite_app directory).
- scripts/ci/check.sh: runs the new suite via node --test in BOTH lanes.
- scripts/ci/routing.cjs: allowlists the policy test file; surfaces
  `git diff --check` output on failure (was a bare "Command failed").
- docs/llm-wiki/relations.md: vercel-project-wv1z-config section. Conflict
  resolution note: one Evidence line was rebased from
  output/20261228-022616-163478/proof.md (exists only on the PR #107/#108
  branch) to docs/ci/pr-103-repair-evidence.json present on this branch
  (sha256 85a9611f883192bed3b52d2f5d84dd52a6f148596116c4b8f4503da5a35b527b).
  All other content is 0deaec32 verbatim.

Commit a81f1832 "fix(test): make day-of-week fixture timezone-independent"
fixes the repository-local defect that blocks the application lane (mission
rule: fix blocking repo-local defects):

- Woodpecker pipeline 81 (push of current main f869c364) fails at jest in
  the application lane; pipeline 71 (base 1c5c765c) failed the same test:
  statsCalculator.aggregation.test.ts calculateDayOfWeekStats 曜日別統計,
  friday avgEmotion expected 3 received 3.5 (log: `woodpecker-cli pipeline
  log show 31 81 3` tail).
- Root cause: the fixture used UTC-anchored Date strings whose intended
  weekday grouping (2025-05-23T15:00Z landing on Saturday) holds only in
  UTC+9; calculateDayOfWeekStats intentionally groups by local getDay(),
  so on the UTC CI runner that record stays Friday and the averages shift.
- Fix: construct fixture dates from local components; the fourth record
  moved to 05-25 so the original fri/sat/sun coverage and assertions are
  preserved exactly.

## Verification (commands and results)

- `node --test scripts/ci/routing.test.cjs scripts/ci/verify-vercel-ignore-prs.test.cjs scripts/ci/pr-107-regression.test.cjs`
  → tests 13, pass 13, fail 0, exit 0 (AC1/AC1b/AC2).
- Edited suite under three timezones:
  `DATABASE_PROVIDER=mirage TZ=UTC|Asia/Tokyo|America/New_York pnpm exec jest --runInBand src/utils/statsCalculator.aggregation.test.ts`
  → 16/16 passed in each (exit 0).
- Full application lane steps as run by scripts/ci/check.sh, locally:
  - `pnpm install --frozen-lockfile` exit 0
  - `pnpm exec prisma generate` exit 0; `cp .env.example .env`
  - `DATABASE_PROVIDER=mirage pnpm run build` exit 0
  - `pnpm exec eslint .` exit 0
  - `DATABASE_PROVIDER=mirage pnpm exec jest --runInBand` →
    Test Suites 227 passed / 227, Tests 2490 passed / 2490 (previously
    1 failed / 2489 passed on main, pipeline 81), exit 0.
  - `pnpm run test:e2e` — NOT verified. Host boundary: Playwright 1.52
    refuses to install browsers on ubuntu26.04
    (`playwright install chromium` → "Playwright does not support chromium
    on ubuntu26.04-x64"). A best-effort proxy run with a newer cached
    chromium build (1259 vs pinned 1169) via an uncommitted /tmp config
    gave 2 passed / 37 failed (notification-banner flow never appears).
    No woodpecker pipeline has ever reached this step green (all recent
    successes were documentation-lane early exits), so the e2e step stays
    explicitly unverified and is a candidate pre-existing main defect.
- Whitespace gate: `git diff --check f869c364 HEAD` → exit 0 (clean).
- `node scripts/ci/routing.cjs classify` at HEAD a81f1832 → scope
  "application" (diff includes src test + output/proof.json), so the new
  PR for this branch will run the full lane; the steps above cover it
  except e2e as noted.
- Live GitHub state (gh, 2026-12-28 ~05:1x-06:2x UTC): PR #107 (head
  347c38f8) and PR #109 (head 510aeeff) both show
  ci/woodpecker/pr/woodpecker FAILURE + Vercel yka-ikiiki-record-wv1z
  FAILURE; the four sibling Vercel projects SUCCESS. PR #108 (head
  148568e8, the source of the reused prevention) passed woodpecker
  pipeline 78 in the light lane.

## External boundaries (not fixable in this repository)

- Vercel project yka-ikiiki-record-wv1z stores Root Directory=vite_app,
  a path absent from the repository (GitHub contents 404). Owner action:
  clear/correct that setting, then rerun PR checks. Recorded in
  docs/llm-wiki/relations.md (vercel-project-wv1z-config) and
  docs/ci/pr-103-repair-evidence.json. No repository commit can fix it.
- Local host cannot run the pinned Playwright browser stack
  (ubuntu26.04 unsupported by Playwright 1.52); CI image is
  node:22-bookworm-slim where it is supported.

## Landing discipline

- Commits on the existing ai/ run branch only; no new branch, no push, no
  merge, no force-push, care identity used, explicit paths staged.
- `git status --short` after the final commit: clean (generated .env,
  node_modules, test-results, playwright-report are gitignored).

## Unverified / follow-ups

- e2e lane on CI (never green in woodpecker; local proxy 2/39) — needs a
  separate authorized investigation before any application-lane PR can be
  expected to go green end-to-end.
- PR #107's own head still carries the trailing-whitespace artifact; its
  fixed branch exists as PR #108 (open, woodpecker green). After this
  branch lands, #107/#109 can be superseded or rebased by the TAS lane.
- statsCalculator.time.test.ts uses date-only UTC-midnight strings
  (latent negative-timezone fragility, passes in UTC and JST) — noted,
  not changed in this stage.
