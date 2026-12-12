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
