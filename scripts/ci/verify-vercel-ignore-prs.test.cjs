// Regression tests for the per-PR vercel-ignore verifier (synthetic repos only).
const { describe, test } = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseArgs, verify } = require('./verify-vercel-ignore-prs.cjs');

const fixedScript = fs.readFileSync(path.join(__dirname, 'routing.cjs'), 'utf8');
// Stale variant: fallback pinned to a SHA that is not in the repository history.
const staleScript = fixedScript
  .replace(/try \{\s*return git\('merge-base'[^]*?\} catch \{\s*return reviewedBase;\s*\}/, 'return reviewedBase;')
  .replace(/const reviewedBase = '[0-9a-f]{40}'/, "const reviewedBase = '" + '1'.repeat(40) + "'");

const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' }).trim();

function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-vi-'));
  git(dir, 'init', '-q', '-b', 'main');
  fs.mkdirSync(path.join(dir, 'scripts/ci'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'src'));
  fs.writeFileSync(path.join(dir, 'vercel.json'), '{"ignoreCommand":"x"}');
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), 'a');
  fs.writeFileSync(path.join(dir, 'src/a.ts'), 'a');
  fs.writeFileSync(path.join(dir, 'scripts/ci/routing.cjs'), staleScript);
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'stale base');
  const stale = git(dir, 'rev-parse', 'HEAD');
  fs.writeFileSync(path.join(dir, 'scripts/ci/routing.cjs'), fixedScript);
  git(dir, 'commit', '-q', '-am', 'fix script on main');
  const main = git(dir, 'rev-parse', 'HEAD');
  return { dir, stale, main };
}

function prBranch(f, name, file, text) {
  git(f.dir, 'checkout', '-q', '-b', name, f.stale);
  fs.writeFileSync(path.join(f.dir, file), text);
  git(f.dir, 'commit', '-q', '-am', name);
  const sha = git(f.dir, 'rev-parse', 'HEAD');
  git(f.dir, 'checkout', '-q', 'main');
  return sha;
}

describe('verify-vercel-ignore-prs', () => {
  test('stale script exits 1 and fixed script exits 0 on docs-only change', () => {
    const f = fixture();
    const sha = prBranch(f, 'docs', 'AGENTS.md', 'b');
    const r = verify({ repo: f.dir, main: f.main, heads: [{ label: '90', rev: sha }] });
    const h = r.heads[0];
    assert.strictEqual(r.main_sha, f.main);
    assert.deepStrictEqual(h.changed_paths, ['AGENTS.md']);
    assert.strictEqual(h.pr_head_own_script.exit_code, 1);
    assert.strictEqual(h.main_script_on_pr_head.exit_code, 0);
    assert.strictEqual(h.main_script_on_pr_head.vercel_action, 'skip build');
    assert.ok(r.external_boundary.vercel_logs && r.external_boundary.rebase_required);
  });

  test('fixed script still builds when application source changed', () => {
    const f = fixture();
    const sha = prBranch(f, 'app', 'src/a.ts', 'changed');
    const h = verify({ repo: f.dir, main: f.main, heads: [{ label: '91', rev: sha }] }).heads[0];
    assert.strictEqual(h.main_script_on_pr_head.exit_code, 1);
    assert.strictEqual(h.main_script_on_pr_head.vercel_action, 'build');
  });

  test('rejects invalid arguments', () => {
    assert.throws(() => parseArgs([]), /at least one --head/);
    assert.throws(() => parseArgs(['--head', 'bad']), /invalid --head/);
    assert.throws(() => parseArgs(['--head', '1=-x']), /invalid --head/);
    assert.throws(() => parseArgs(['--bogus', 'x']), /unknown argument/);
    assert.throws(() => parseArgs(['--repo']), /missing value/);
    assert.deepStrictEqual(parseArgs(['--head', '90=abc']).heads, [{ label: '90', rev: 'abc' }]);
  });
});
