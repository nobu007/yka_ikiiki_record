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
- Evidence: tas_autopilot:tas_autopilot/control_plane/post_dispatch_git_guard.py sha256:d8d5ee1765c9a1d63245b3dd5605de7397bf38cd36930eb6b335abe604ca4990
- Evidence: tas_autopilot:tas_autopilot/control_plane/post_dispatch.py sha256:dc462e20dba9648eba64fff57b76a53b2007d27732c813b48f4e26da35f94950
- Evidence: yka_ikiiki_record:LOOP.md sha256:784c66f360c30c3c4c88ab84325f4e4a04a5368e7bef632c7455879e3bc6d2fa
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
- Evidence: tas_autopilot:tas_autopilot/control_plane/post_dispatch_git_guard.py sha256:d8d5ee1765c9a1d63245b3dd5605de7397bf38cd36930eb6b335abe604ca4990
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
  root; do not edit the host-wide hook as a repository fix.
- Evidence: tas-repository-standard:skills/repository-standard-maintenance/SKILL.md sha256:1eff0dbb34d68d9864ba5c9dc6371e1a58f99b92d5c8685a27d6141ac01398d6
- Evidence: tas-repository-standard:skills/repository-standard-maintenance/commit_guard.py sha256:65893e41d302fa22474e89c73ba46f70d85fb639e8d66e9c9f35f8bf63219b08
- Evidence: yka_ikiiki_record:tools/commit_guard.py sha256:65893e41d302fa22474e89c73ba46f70d85fb639e8d66e9c9f35f8bf63219b08
- Evidence: yka_ikiiki_record:COMMIT_GUARD.json sha256:1cec5cdfd129803b67e5e68cdadb16680c859c15e2735f8e5a0931d8b026da23
- Observation: The target checkout's installed `.git/hooks/commit-msg` invokes `python3 "$root/tools/commit_guard.py" --root "$root"`; the configured global hooksPath delegates to that repository hook.
- Observation: At the failing checkout revision, that target path and `COMMIT_GUARD.json` were absent; directly invoking the reported path reproduced Python's `can't open file` error with exit code 2. The fix adds the pinned runtime and baseline config to the repository.
- Observation: The baseline requires the repository-local guard runtime plus the registered environment and worker entry files. After these paths were staged, `python3 tools/commit_guard.py --root .` and the installed `commit-msg` hook both exited 0; the subsequent care commit also passed its hook.

## vercel-project-wv1z-config
- Status: confirmed
- Relationship: operator — the stored Vercel project `yka-ikiiki-record-wv1z`
  (Root Directory=`vite_app`) gates this repository's per-PR deploy check; the
  repository cannot change that stored project setting from inside the repo.
- Responsibility: the Vercel project owner owns Root Directory on wv1z; this
  repository owns `vercel.json`, which has no `rootDirectory` key, so no
  repository commit can redirect the stored project root.
- Canonical sources: yka_ikiiki_record:`vercel.json`; PR #104 evidence artifact
  `docs/ci/pr-103-repair-evidence.json` (commit 74e5da41, other branch) for the
  Vercel bot project table.
- Change rule: when the wv1z project Root Directory is cleared or corrected
  (owner action on Vercel), rerun the blocked PR checks; until then the wv1z
  context stays red for every PR head and must not be counted as a
  repository-local CI defect.
- Evidence: yka_ikiiki_record:vercel.json sha256:e1de9950d1399a4cc8a070653c09dd889ecc1871aef2118b71903d8d5e35d27d
- Evidence: yka_ikiiki_record:output/20261228-022616-163478/proof.md sha256:28a631f3021c68fc85d95553d797d14f6e075dad8b78214366fd1dbcb9f68a6a
- Evidence: yka_ikiiki_record:scripts/ci/pr-107-regression.test.cjs sha256:71aee93abbcf1edcff7eaf670f892652ed730ef2452b31ff95e4116f208abc94
- Observation: The regression suite scripts/ci/pr-107-regression.test.cjs (run by
  scripts/ci/check.sh in both CI lanes) pins the repository-side facts of this
  boundary: vercel.json claims no absent rootDirectory, the nextjs app stays at
  the repository root, and a vite_app directory must not be added to match the
  stored project setting. It also pins the routing.cjs classify whitespace gate
  that failed ci/woodpecker on PR #107's trailing-whitespace artifact.
- Observation: PR #107 (head 347c38f8) shows Vercel – yka-ikiiki-record-wv1z=FAILURE
  while the four rootDirectory=null Vercel contexts report SUCCESS on the same head.
- Observation: `vite_app` does not exist at any inspected head — `git cat-file -e
  347c38f8:vite_app` fails and the GitHub contents API returns 404 for that path
  (verified 2026-12-28, recorded in output/20261228-022616-163478/proof.md).
- Follow-up: [ ] Vercel project owner — clear or correct Root Directory=`vite_app`
  on project `yka-ikiiki-record-wv1z` (the Next.js app is at the repository root),
  then rerun PR #107's checks. Completion condition: the wv1z context succeeds on a
  head whose other Vercel contexts succeed, without a repository-side change.

## vercel-project-wv1z-config
- Status: confirmed
- Relationship: operator — the stored Vercel project `yka-ikiiki-record-wv1z`
  (Root Directory=`vite_app`) gates this repository's per-PR deploy check; the
  repository cannot change that stored project setting from inside the repo.
- Responsibility: the Vercel project owner owns Root Directory on wv1z; this
  repository owns `vercel.json`, which has no `rootDirectory` key, so no
  repository commit can redirect the stored project root.
- Canonical sources: yka_ikiiki_record:`vercel.json`; PR #104 evidence artifact
  `docs/ci/pr-103-repair-evidence.json` (commit 74e5da41, other branch) for the
  Vercel bot project table.
- Change rule: when the wv1z project Root Directory is cleared or corrected
  (owner action on Vercel), rerun the blocked PR checks; until then the wv1z
  context stays red for every PR head and must not be counted as a
  repository-local CI defect.
- Evidence: yka_ikiiki_record:vercel.json sha256:e1de9950d1399a4cc8a070653c09dd889ecc1871aef2118b71903d8d5e35d27d
- Evidence: yka_ikiiki_record:docs/ci/pr-103-repair-evidence.json sha256:85a9611f883192bed3b52d2f5d84dd52a6f148596116c4b8f4503da5a35b527b
- Evidence: yka_ikiiki_record:scripts/ci/pr-107-regression.test.cjs sha256:71aee93abbcf1edcff7eaf670f892652ed730ef2452b31ff95e4116f208abc94
- Observation: The regression suite scripts/ci/pr-107-regression.test.cjs (run by
  scripts/ci/check.sh in both CI lanes) pins the repository-side facts of this
  boundary: vercel.json claims no absent rootDirectory, the nextjs app stays at
  the repository root, and a vite_app directory must not be added to match the
  stored project setting. It also pins the routing.cjs classify whitespace gate
  that failed ci/woodpecker on PR #107's trailing-whitespace artifact.
- Observation: PR #107 (head 347c38f8) shows Vercel – yka-ikiiki-record-wv1z=FAILURE
  while the four rootDirectory=null Vercel contexts report SUCCESS on the same head.
- Observation: `vite_app` does not exist at any inspected head — `git cat-file -e
  347c38f8:vite_app` fails and the GitHub contents API returns 404 for that path
  (verified 2026-12-28; recorded in output/20261228-022616-163478/proof.md on the PR #107 branch and in docs/ci/pr-103-repair-evidence.json here).
- Follow-up: [ ] Vercel project owner — clear or correct Root Directory=`vite_app`
  on project `yka-ikiiki-record-wv1z` (the Next.js app is at the repository root),
  then rerun PR #107's checks. Completion condition: the wv1z context succeeds on a
  head whose other Vercel contexts succeed, without a repository-side change.
