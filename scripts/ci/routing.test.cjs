// Regression tests for the vercel-ignore fallback base in routing.cjs.
const { describe, test } = require('node:test');
const assert = require('node:assert');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const script = path.join(__dirname, 'routing.cjs');
const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' }).trim();

function fixture({ withOrigin }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'routing-'));
  git(dir, 'init', '-q', '-b', 'main');
  fs.writeFileSync(path.join(dir, 'vercel.json'), '{"ignoreCommand":"x"}');
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), 'a');
  fs.mkdirSync(path.join(dir, 'src'));
  fs.writeFileSync(path.join(dir, 'src', 'a.ts'), 'a');
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'base');
  if (withOrigin) git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  return dir;
}

function change(dir, file, text) {
  fs.writeFileSync(path.join(dir, file), text);
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'change');
}

function run(dir) {
  const env = { ...process.env };
  delete env.VERCEL_GIT_PREVIOUS_SHA;
  return spawnSync('node', [script, 'vercel-ignore'], { cwd: dir, env, encoding: 'utf8' }).status;
}

describe('vercel-ignore fallback base', () => {
  test('skips planning-only change against origin/main merge-base', () => {
    const dir = fixture({ withOrigin: true });
    change(dir, 'AGENTS.md', 'b');
    assert.strictEqual(run(dir), 0);
  });

  test('builds when application source changed', () => {
    const dir = fixture({ withOrigin: true });
    change(dir, 'AGENTS.md', 'b');
    change(dir, 'src/a.ts', 'b');
    assert.strictEqual(run(dir), 1);
  });

  test('builds when no usable base exists', () => {
    const dir = fixture({ withOrigin: false });
    change(dir, 'AGENTS.md', 'b');
    assert.strictEqual(run(dir), 1);
  });

  // PR #97 regression: docs/ planning documents outside the old narrow
  // planningPaths list (GOAL_LONG_TERM.md, dot-*.md) previously forced an
  // application build in vercel-ignore mode even though classify mode
  // classified the same diff as documentation-and-ci-policy.
  test('skips build for documentation-only changes like PR #97', () => {
    const dir = fixture({ withOrigin: true });
    fs.mkdirSync(path.join(dir, 'docs'));
    change(dir, path.join('docs', 'GOAL_LONG_TERM.md'), 'long-term goal');
    change(dir, path.join('docs', 'dot-milestones.md'), 'milestone');
    change(dir, path.join('docs', 'dot-worker-instructions.md'), 'worker');
    assert.strictEqual(run(dir), 0);
  });

  // PR #96 regression: tools/commit_guard.py is repository policy tooling
  // (commit-msg guard runner, no application surface). It was outside the
  // shared policy allowlist, so the PR's docs+guard diff routed to the
  // application lane and forced five Vercel builds plus the full CI lane.
  test('skips build for PR #96 style policy-tool plus docs changes', () => {
    const dir = fixture({ withOrigin: true });
    fs.mkdirSync(path.join(dir, 'docs'));
    fs.mkdirSync(path.join(dir, 'tools'));
    change(dir, path.join('docs', 'DOT.md'), 'worker procedure');
    change(dir, path.join('docs', 'dot-worker-instructions.md'), 'worker');
    change(dir, path.join('tools', 'commit_guard.py'), 'guard runner');
    assert.strictEqual(run(dir), 0);
  });
});
