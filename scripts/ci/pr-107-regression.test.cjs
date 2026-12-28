// Regression tests for the PR #107 CI failure classes.
//
// (1) ci/woodpecker/pr/woodpecker: scripts/ci/routing.cjs classify runs
//     `git diff --check` as a hard gate before scripts/ci/check.sh can
//     early-exit on a documentation-only diff, so trailing whitespace
//     anywhere in a PR (PR #107: output/20261228-020613-386777/proof.md)
//     fails the pipeline. These tests pin that gate so it cannot be
//     silently weakened or removed.
// (2) Vercel - yka-ikiiki-record-wv1z: the stored Vercel project has an
//     external Root Directory=vite_app setting (docs/llm-wiki/relations.md,
//     section vercel-project-wv1z-config) while the Next.js application
//     lives at the repository root. These tests pin the repository-side
//     facts so nobody "fixes" that external mismatch by adding a
//     vite_app directory or a bogus vercel.json rootDirectory. The
//     Vercel project setting itself is owner action, out of repo scope.
const { describe, test } = require('node:test');
const assert = require('node:assert');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const repoRoot = path.join(__dirname, '..', '..');
const script = path.join(__dirname, 'routing.cjs');
const git = (cwd, ...args) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' }).trim();

// classify mode fetches origin/<target branch> and diffs against the
// merge-base, so the fixture pushes the base commit to a bare origin and
// then advances local main past it, like a PR branch diverging from main.
function classifyFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pr107-'));
  const bare = `${dir}-origin.git`;
  git(os.tmpdir(), 'init', '-q', '--bare', bare);
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'remote', 'add', 'origin', bare);
  fs.writeFileSync(path.join(dir, 'vercel.json'), '{"ignoreCommand":"x"}');
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), 'a\n');
  fs.mkdirSync(path.join(dir, 'src'));
  fs.writeFileSync(path.join(dir, 'src/a.ts'), 'a\n');
  fs.mkdirSync(path.join(dir, 'scripts/ci'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'scripts/ci/pr-107-regression.test.cjs'), '// placeholder\n');
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'base');
  git(dir, 'push', '-q', 'origin', 'main');
  return dir;
}

function classify(dir) {
  return spawnSync('node', [script, 'classify'], { cwd: dir, encoding: 'utf8' });
}

function commitChange(dir, file, text, message) {
  fs.writeFileSync(path.join(dir, file), text);
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', message);
}

test('a Git sweep keeps local proof readable and stages the actual fix', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proof-scope-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  git(dir, 'init', '-q');
  fs.copyFileSync(path.join(repoRoot, '.gitignore'), path.join(dir, '.gitignore'));
  git(dir, 'add', '.gitignore');
  git(dir, 'commit', '-qm', 'base');
  const proof = 'output/20261228-030136-786916/proof.md';
  fs.mkdirSync(path.dirname(path.join(dir, proof)), { recursive: true });
  fs.writeFileSync(path.join(dir, proof), 'diagnosis  \n');
  git(dir, 'add', '-A');
  assert.strictEqual(git(dir, 'diff', '--cached', '--name-only'), '');
  fs.mkdirSync(path.join(dir, 'src/output'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'src/output/chart.ts'), 'export {};\n');
  git(dir, 'add', '-A');
  assert.strictEqual(git(dir, 'diff', '--cached', '--name-only'), 'src/output/chart.ts');
  assert.strictEqual(fs.readFileSync(path.join(dir, proof), 'utf8'), 'diagnosis  \n');
});

describe('classify whitespace gate (PR #107 ci/woodpecker failure class)', () => {
  test('classify exits 1 when a docs-only change adds trailing whitespace', () => {
    const dir = classifyFixture();
    commitChange(dir, 'AGENTS.md', 'b  \n', 'trailing whitespace');
    const r = classify(dir);
    assert.strictEqual(r.status, 1, `expected exit 1, got ${r.status}\n${r.stdout}${r.stderr}`);
    assert.ok(r.stderr.includes('trailing whitespace'), r.stderr);
    assert.ok(r.stderr.includes('AGENTS.md'), r.stderr);
  });

  test('classify exits 0 with documentation-and-ci-policy when the same change is whitespace-clean', () => {
    const dir = classifyFixture();
    commitChange(dir, 'AGENTS.md', 'b\n', 'clean');
    const r = classify(dir);
    assert.strictEqual(r.status, 0, `expected exit 0, got ${r.status}\n${r.stdout}${r.stderr}`);
    assert.strictEqual(JSON.parse(r.stdout).scope, 'documentation-and-ci-policy');
  });

  test('a diff touching only this policy test file stays in the documentation-and-ci-policy lane', () => {
    const dir = classifyFixture();
    commitChange(dir, 'scripts/ci/pr-107-regression.test.cjs', '// changed\n', 'policy file only');
    const r = classify(dir);
    assert.strictEqual(r.status, 0, `expected exit 0, got ${r.status}\n${r.stdout}${r.stderr}`);
    const out = JSON.parse(r.stdout);
    assert.strictEqual(out.scope, 'documentation-and-ci-policy');
    assert.deepStrictEqual(out.paths, ['scripts/ci/pr-107-regression.test.cjs']);
  });
});

describe('vercel config consistency (external wv1z Root Directory boundary)', () => {
  test('vercel.json never claims a rootDirectory that is absent from the repository', () => {
    const config = JSON.parse(fs.readFileSync(path.join(repoRoot, 'vercel.json'), 'utf8'));
    if ('rootDirectory' in config) {
      assert.ok(
        fs.existsSync(path.join(repoRoot, config.rootDirectory)),
        `vercel.json rootDirectory '${config.rootDirectory}' must exist in the repository`
      );
    }
  });

  test('the application stays at the repository root; do not add vite_app for the external wv1z project', () => {
    const config = JSON.parse(fs.readFileSync(path.join(repoRoot, 'vercel.json'), 'utf8'));
    assert.strictEqual(config.framework, 'nextjs');
    assert.ok(
      fs.existsSync(path.join(repoRoot, 'package.json')),
      'the Next.js app is rooted at package.json in the repository root'
    );
    assert.ok(
      !fs.existsSync(path.join(repoRoot, 'vite_app')),
      'Vercel project yka-ikiiki-record-wv1z has an external Root Directory=vite_app misconfiguration; fix it on Vercel, never by adding vite_app here'
    );
  });
});
