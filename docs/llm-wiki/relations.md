# Repository relations
Repository: yka_ikiiki_record

## tas_autopilot
- Status: confirmed
- Relationship: provider — the tas_autopilot control plane owns the publish lane
  (`post_dispatch`) that turns this repository's commits into the PR-first,
  CI-gated landing; this repository is a consumer of that lane and cannot push
  itself (see the rule in `LOOP.md`).
- Responsibility: tas_autopilot owns `post_dispatch` and its conservative Git-write
  guard `post_dispatch_git_guard` (stale-`index.lock` recovery, concurrency
  exclusion). This repository owns its content, its own working tree and its
  `.git` directory state; it does not own the guard, the host policy or the
  landing policy.
- Canonical sources: tas_autopilot:`tas_autopilot/control_plane/post_dispatch_git_guard.py`,
  tas_autopilot:`tas_autopilot/control_plane/post_dispatch.py`,
  yka_ikiiki_record:`LOOP.md` (push/landing ownership rule).
- Change rule: when the guard's stale-lock recovery or the host `/proc` visibility
  policy changes, re-run this repository's publish lane before treating a
  `push_failed` inbox item as a repository-local defect. The guard's own rule
  states that recovery "is Linux-only and refuses incomplete process visibility
  or an operation in progress", so a visibility denial is a host-readiness
  boundary, not a per-repository Git hazard.
- Evidence: tas_autopilot:tas_autopilot/control_plane/post_dispatch_git_guard.py sha256:4200810cc83630f6eaf95596bea41770f9389fd7ab5e51df6812d4baea3e70e8
- Evidence: tas_autopilot:tas_autopilot/control_plane/post_dispatch.py sha256:3417defe2b9a958edbaeb8876947b857df4cb3adf5ff21d3b3c711f0ac0ebdee
- Evidence: yka_ikiiki_record:LOOP.md sha256:37ab94186149ac1d739e19d63aab9a822335adecf9ab75a3af7442b6df983263
- Observation: The guard's `_assert_no_lock_owner()` proves lock ownership by
  reading `/proc/<pid>/fd` for every same-owner process. On this host
  `/proc/sys/kernel/yama/ptrace_scope` is `1`, so that read is denied for
  same-uid processes that are not ancestors of the caller.
- Observation: Reproduction on this repository (2026-11-10) raised
  `ProcessVisibilityUnavailable: index.lock retained: incomplete process
  visibility: process 163330 inspection denied: [Errno 13] Permission denied:
  '/proc/163330/fd'` — the identical signature filed to the control-plane inbox
  as `push_failed`. Process 163330 was `sshd` owned by `jinno`.
- Observation: This repository carried an empty `.git/index.lock` (inode
  12589718, mtime 2026-11-07T23:14:33+09:00, owner `jinno`) left behind by an
  interrupted git write; Git had written the index at 2026-11-07T19:58:32, so no
  index write was in flight. It was quarantined to
  `/home/jinno/.local/state/tas_autopilot/dirty_care/yka_ikiiki_record/20261110/index.lock.stale-20261107T2314`
  (sha256 e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855,
  empty file), which unblocked the publish lane for this repository:
  `recover_stale_index_lock()` now returns `None` and `git_write_transaction()`
  enters successfully.
- Follow-up: [ ] tas_autopilot — the same stale-lock/visibility failure blocks the
  publish lane of at least 16 home checkouts (empty `.git/index.lock` in
  ai-hub_agent_proxy, hermes-agent, narrative_ops, serena, setup, skill-hub,
  yka_ikiiki_record, ...), and the caretaker log shows the identical
  `push_failed` signature for several of them. Completion condition: either the
  guard can establish lock ownership without unprivileged `/proc/<pid>/fd`
  visibility, or the host policy allows it, and the stale locks are quarantined
  so that the publish lane recovers for all affected repositories.

## host-linux-proc-visibility
- Status: hypothesis
- Relationship: operator — the Linux host policy (`kernel.yama.ptrace_scope`,
  `/proc` hidepid, process dumpability) determines whether the publish lane's
  stale-lock recovery can run at all.
- Responsibility: the host (its setup/automation owner) owns the kernel
  visibility policy; the fleet services own how they react to it.
- Canonical sources: host `/proc/sys/kernel/yama/ptrace_scope`; no
  `ptrace_scope` setting was found under `setup/` or `tas_autopilot/`, so the
  distribution default (`1`) appears unmanaged by the fleet.
- Change rule: when the host kernel visibility policy changes, re-check the
  fleet's `push_failed` backlog for the `host process visibility unavailable`
  signature before quaranting more `index.lock` files.
- Evidence: tas_autopilot:tas_autopilot/control_plane/post_dispatch_git_guard.py sha256:4200810cc83630f6eaf95596bea41770f9389fd7ab5e51df6812d4baea3e70e8
- Observation: `/proc/sys/kernel/yama/ptrace_scope` reads `1` and
  `/proc/sys/kernel/hidepid` does not exist on this host; reading
  `/proc/163330/fd` for the same-uid `sshd` process raises `EACCES` for a
  non-ancestor caller.
- Follow-up: [ ] host-policy owner — decide whether the TAS service account
  should be granted `/proc` fd visibility (e.g. `ptrace_scope=0` or
  `CAP_SYS_PTRACE`) or whether the guard should be changed instead. Completion
  condition: the fleet publish lane stops reporting `host process visibility
  unavailable` without per-repository lock quarantine.

## tas-repository-standard
- Status: confirmed
- Relationship: provider — `repository-standard-maintenance` owns the pinned
  `tools/commit_guard.py` runner and baseline rules; TAS rollout copies them
  into each registered repository, where the installed `commit-msg` hook calls
  the repository-local runner.
- Responsibility: tas-repository-standard owns the shared runner and baseline;
  TAS owns rollout and hook installation; this repository owns its tracked copy
  and `COMMIT_GUARD.json` rules.
- Canonical sources: tas-repository-standard:`skills/repository-standard-maintenance/SKILL.md`,
  tas-repository-standard:`skills/repository-standard-maintenance/commit_guard.py`.
- Change rule: when the pinned runner or baseline changes, use the TAS rollout
  to update this repository and verify the configured hook against the target
  root. If an external `core.hooksPath` does not delegate to the repository's
  common hooks, stop installation and send the exact integration need to its
  owner; do not edit host-wide Git configuration as a repository fix.
- Evidence: tas-repository-standard:skills/repository-standard-maintenance/SKILL.md sha256:a74791d3546e22fe64d318a1799b581a39f9695da17199f9d269da772bd43b7e
- Evidence: tas-repository-standard:skills/repository-standard-maintenance/commit_guard.py sha256:6500dd9caaecc17fcde89e5e433167c8645f0e13fd98c88f68a4e4da9c2e16ce
- Evidence: yka_ikiiki_record:tools/commit_guard.py sha256:6500dd9caaecc17fcde89e5e433167c8645f0e13fd98c88f68a4e4da9c2e16ce
- Evidence: yka_ikiiki_record:COMMIT_GUARD.json sha256:1cec5cdfd129803b67e5e68cdadb16680c859c15e2735f8e5a0931d8b026da23
- Observation: In the 2026-12-19 rollout worktree, global `core.hooksPath` resolves to `/dev/null`. The pinned installer exited 2 with “no hook files were changed” because Git would not run the repository common hook; host integration is still required.
- Observation: On 2026-12-12, the failing checkout lacked `tools/commit_guard.py` and `COMMIT_GUARD.json`; the reported runner invocation failed with exit 2. That rollout added the pinned runtime and baseline config, and its local guard and then-configured hook passed.
- Observation: The baseline requires the repository-local guard runtime plus the registered environment and worker entry files. This rollout retains the exact baseline rule file and updates the runner to the pinned bundle.
- Follow-up: [ ] Host Git configuration owner — make the effective `core.hooksPath` delegate to this repository's common hooks (or select that common hooks path) without bypassing the configured host policy. Completion condition: `python3 tools/commit_guard.py --root . --install` succeeds and a normal commit invokes the installed guard.
