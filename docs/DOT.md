# DOT — yka_ikiiki_record Worker Guidance

## Work entry

- Follow the single `Milestone Work` linked by `## Next Action` in [GOAL](GOAL.md); use [MILESTONES](MILESTONES.md) for its task and acceptance conditions.
- Read [PURPOSE](../PURPOSE.md), [EVAL](../EVAL.md), [SYSTEM_CONSTITUTION](../SYSTEM_CONSTITUTION.md), `.concept/charter.yml`, `.concept/autopilot.yml`, and [LOOP](../LOOP.md) when their rules apply. Keep P1 → P2 → P3 order and distinguish historical metrics from current evidence.
- The currently provisioned Work is MS-001: a read-only reconciliation of the stopped run, available execution records, and same-revision deployment evidence.

## Operating boundaries

- `PURPOSE.md` records this repository as paused. Readiness provisioning does not resume it. Start ordinary development only after the published ready-work gate passes and TAS permits dispatch; never change its mode or pause state here.
- `AUTOMATION.md` owns triggers and stop controls. Do not add or start a driver, cron, daemon, workflow, or notification path.
- Do not deploy, release, call production APIs, read or commit secrets, or access real student records. Record unavailable evidence as unknown.
- Keep each run to one bounded improvement. Follow `LOOP.md` for local commits and verification. Push, PR, merge, and deployment require authority for that exact run; do not infer it from this guidance.
- Keep changes within the dispatched work. Preserve other workers' changes and use the supplied worktree; do not rewrite history or force-push.

## Verification and handoff

- For code changes, use the repository's `npm test` command from `LOOP.md`; docs-only work does not require the product suite. Run only the checks required by the dispatched acceptance conditions.
- For MS-001, produce the evidence crosswalk in `docs/MILESTONES.md`; identify source commits, stages, evidence locations, and missing items without secret values. Do not treat the report as approval to resume P1.
- Before closing a readiness or discovery Work, leave a concrete follow-up Work or an evidence-backed owner decision with bounded options and the exact decision needed. Keep its independent next Work ready and move the single GOAL pointer when that Work is complete.
- Keep repository-specific detail in its owning files. [Legacy Dot instructions](dot-worker-instructions.md) remain for existing consumers; this file is the concise entry guide for standard TAS work.
