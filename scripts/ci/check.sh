#!/usr/bin/env bash
set -euo pipefail
node --check scripts/ci/routing.cjs
bash -n scripts/ci/check.sh
# CI policy regression suite (PR #97 failure class: vercel-ignore/classify
# allowlist divergence, stale fallback base, per-PR verifier). Runs in BOTH
# lanes: the documentation lane early-exits below, so without this line the
# suite would only ever run when invoked manually.
node --test scripts/ci/routing.test.cjs scripts/ci/verify-vercel-ignore-prs.test.cjs scripts/ci/pr-107-regression.test.cjs
node scripts/ci/routing.cjs classify > /tmp/yka-ci-scope.json
cat /tmp/yka-ci-scope.json
python3 - <<'PY'
import json
from pathlib import Path
import yaml
for path in (Path('.woodpecker.yml'), *Path('.github/workflows').glob('*.yml')):
    yaml.safe_load(path.read_text())
json.loads(Path('vercel.json').read_text())
print('CI YAML / JSON structure: passed')
PY
if node -e "process.exit(require('/tmp/yka-ci-scope.json').scope === 'documentation-and-ci-policy' ? 0 : 1)"; then
  echo 'Documentation/CI policy only: product tests and build not required.'
  exit 0
fi
corepack enable
corepack prepare pnpm@9 --activate
pnpm install --frozen-lockfile
# The zero-trust policy in .npmrc sets ignore-scripts=true, so the root
# postinstall ("prisma generate") is skipped. Generate the Prisma client
# explicitly: without it, next build fails type checking with
# "Module '@prisma/client' has no exported member 'PrismaClient'".
pnpm exec prisma generate
# Mirage validates any supplied URL, including the template placeholder.
sed '/^DATABASE_URL=/d' .env.example > .env
export DATABASE_PROVIDER=mirage
pnpm run build
pnpm exec eslint .
pnpm exec jest --runInBand
pnpm exec playwright install --with-deps
# Retain retries and all three browsers. Stop once the gate cannot pass.
pnpm run test:e2e --max-failures=1
