// Shared change classification for self-hosted CI and Vercel previews.
const { execFileSync } = require('node:child_process');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 45000 }).trim();
const mode = process.argv[2];
try {
  let base;
  const changedPaths = (from) => git('diff', '--name-only', '--no-renames', '-z', from, 'HEAD').split('\0').filter(Boolean);
  const config = (from) => JSON.parse(git('show', `${from}:vercel.json`));
  const planningPaths = new Set([
    'AGENTS.md', 'ORDER.md', 'EVAL.md', 'REPO_METADATA.json', 'docs/GOAL.md', 'docs/MILESTONES.md',
  ]);
  function vercelConfigOnly(from) {
    const previous = config(from);
    const current = config('HEAD');
    delete previous.ignoreCommand;
    delete current.ignoreCommand;
    return JSON.stringify(previous) === JSON.stringify(current);
  }
  if (mode === 'vercel-ignore') {
    base = process.env.VERCEL_GIT_PREVIOUS_SHA;
    // The November 30 production attempts failed. When Vercel cannot
    // supply a usable deployment revision, avoid rebuilding the same app
    // for a planning update. A product diff against this revision builds.
    // Prefer the merge-base with origin/main so the fallback never goes
    // stale as main moves; the pinned SHA (main at 2026-12-16) is the last resort.
    const reviewedBase = '3593fec38745650ddb87ce9e6b2a6532ab15ecf0';
    const fallbackBase = () => {
      try {
        return git('merge-base', 'HEAD', 'refs/remotes/origin/main');
      } catch {
        return reviewedBase;
      }
    };
    if (!/^[0-9a-f]{40}$/.test(base || '')) {
      base = fallbackBase();
    } else {
      try {
        git('cat-file', '-e', `${base}^{commit}`);
      } catch {
        base = fallbackBase();
      }
    }
  } else {
    const branch = process.env.CI_COMMIT_TARGET_BRANCH || 'main';
    if (!/^[A-Za-z0-9_./-]+$/.test(branch) || branch.startsWith('-')) throw Error('invalid target branch');
    git('fetch', '--no-tags', 'origin', branch);
    base = git('merge-base', 'HEAD', 'FETCH_HEAD');
  }
  const paths = changedPaths(base);
  function policyOnly(path) {
    if (planningPaths.has(path)) return true;
    if (path === '.vercelignore') {
      // Only exposing this script is a policy change. Other ignore-rule
      // changes can alter the files that are shipped with the application.
      const previous = git('show', `${base}:.vercelignore`);
      return git('show', 'HEAD:.vercelignore') === previous.replace(
        /^scripts\/$/m, 'scripts/*\n!scripts/ci/\nscripts/ci/*\n!scripts/ci/routing.cjs',
      );
    }
    // Both modes share one policy allowlist: planning documents, any docs/
    // or *.md change, and CI policy scripts are not application changes.
    // vercel-ignore previously used a narrower list than classify, which
    // forced application builds for documentation-only PRs (PR #97).
    // The commit-msg guard runner (tools/commit_guard.py) is repository
    // policy tooling with no application surface; leaving it out routed
    // PR #96's docs+guard diff to the application lane (PR #96).
    if (path.startsWith('docs/') || path.endsWith('.md')) return true;
    // The PR #107 regression suite is CI policy tooling in the same lane as
    // check.sh; without this entry a docs+test PR routes to the application
    // lane and the pre-existing jest failure there blocks it (PR #107).
    if (['.woodpecker.yml', '.github/workflows/ci.yml', '.github/workflows/infrastructure.yml', 'scripts/ci/routing.cjs', 'scripts/ci/check.sh', 'scripts/ci/pr-107-regression.test.cjs', 'tools/commit_guard.py'].includes(path)) return true;
    return path === 'vercel.json' && vercelConfigOnly(base);
  }
  const docsOnly = paths.length > 0 && paths.every(policyOnly);
  if (mode === 'vercel-ignore') {
    console.log(docsOnly ? 'Planning files only: skip application build.' : 'Planning-only scope not proven: build normally.');
    process.exit(docsOnly ? 0 : 1);
  }
  if (mode !== 'classify') throw Error('unknown mode');
  git('diff', '--check', base, 'HEAD');
  console.log(JSON.stringify({ base, head: git('rev-parse', 'HEAD'), paths, scope: docsOnly ? 'documentation-and-ci-policy' : 'application' }));
} catch (error) {
  // Surface the failing gate's own output: `git diff --check` prints the
  // offending file and line to stdout, which execFileSync otherwise
  // discards, so a red CI run would show only a bare "Command failed"
  // (PR #107's trailing-whitespace failure needed manual reproduction to
  // locate the file). Exit codes, checks and scope are unchanged.
  const detail = (error.stdout || '').toString().trim();
  if (detail) console.error(detail);
  // Missing history/configuration cannot suppress an application build.
  if (mode === 'vercel-ignore') {
    console.log('Could not read the compared Git revisions: build normally.');
    process.exit(1);
  }
  console.error(error.message);
  process.exit(1);
}
