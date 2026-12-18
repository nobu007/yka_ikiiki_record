// Reproduces the Vercel ignoreCommand (scripts/ci/routing.cjs vercel-ignore) for PR heads.
// For each head it runs the head's own script and main's script with
// VERCEL_GIT_PREVIOUS_SHA unset, in a throwaway clone (the source repo is untouched).
// Usage: node scripts/ci/verify-vercel-ignore-prs.cjs --repo . --main origin/main \
//          --head 90=refs/verify/pr90 [--head ...] [--out docs/ci/vercel-ignore-pr-verification.json]
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SCRIPT = 'scripts/ci/routing.cjs';
const EXTERNAL_BOUNDARY = {
  vercel_logs: 'Vercel build logs require Vercel authentication; the app-build failure cause was not observed. Conclusions rely on reproducing ignoreCommand locally.',
  rebase_required: 'Vercel runs scripts/ci/routing.cjs from each PR head, so PR branches keep the old script until updated onto main; this verifier does not push or rebase them.',
};

function parseArgs(argv) {
  const opts = { repo: '.', main: 'origin/main', heads: [], out: null };
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) throw new Error(`missing value for ${flag}`);
    if (flag === '--repo') opts.repo = value;
    else if (flag === '--main') opts.main = value;
    else if (flag === '--out') opts.out = value;
    else if (flag === '--head') {
      const m = /^([A-Za-z0-9_.-]+)=(\S+)$/.exec(value);
      if (!m || m[2].startsWith('-')) throw new Error(`invalid --head ${value}`);
      opts.heads.push({ label: m[1], rev: m[2] });
    } else throw new Error(`unknown argument ${flag}`);
  }
  if (opts.main.startsWith('-')) throw new Error('invalid --main');
  if (opts.heads.length === 0) throw new Error('at least one --head is required');
  return opts;
}

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

function runIgnore(scriptPath, cwd) {
  const env = { ...process.env };
  delete env.VERCEL_GIT_PREVIOUS_SHA;
  const r = spawnSync('node', [scriptPath, 'vercel-ignore'], { cwd, env, encoding: 'utf8' });
  return { exit_code: r.status, message: r.stdout.trim(), vercel_action: r.status === 0 ? 'skip build' : 'build' };
}

function verify(opts) {
  const mainSha = git(opts.repo, 'rev-parse', '--verify', `${opts.main}^{commit}`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vercel-ignore-'));
  try {
    const clone = path.join(tmp, 'clone');
    git(os.tmpdir(), 'clone', '-q', '--no-checkout', '--shared', path.resolve(opts.repo), clone);
    git(clone, 'update-ref', 'refs/remotes/origin/main', mainSha);
    const fixedScript = path.join(tmp, 'routing.main.cjs');
    fs.writeFileSync(fixedScript, git(clone, 'show', `${mainSha}:${SCRIPT}`) + '\n');
    const heads = opts.heads.map(({ label, rev }) => {
      const sha = git(opts.repo, 'rev-parse', '--verify', `${rev}^{commit}`);
      git(clone, 'checkout', '-q', '--detach', sha);
      const mergeBase = git(clone, 'merge-base', sha, mainSha);
      return {
        label,
        head_sha: sha,
        merge_base_with_main: mergeBase,
        changed_paths: git(clone, 'diff', '--name-only', '--no-renames', mergeBase, sha).split('\n').filter(Boolean),
        pr_head_own_script: runIgnore(path.join(clone, SCRIPT), clone),
        main_script_on_pr_head: runIgnore(fixedScript, clone),
      };
    });
    return { schema: 'vercel-ignore-pr-verification/v2', main_sha: mainSha, heads, external_boundary: EXTERNAL_BOUNDARY };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

if (require.main === module) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    const text = JSON.stringify(verify(opts), null, 2) + '\n';
    if (opts.out) fs.writeFileSync(opts.out, text);
    else process.stdout.write(text);
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}

module.exports = { parseArgs, verify };
