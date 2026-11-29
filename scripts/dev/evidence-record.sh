# L430: record the evidence videos on their own database (mcsa_demo_evtest) and port (4195), never the demo's.
# Usage: [NOBUILD=1] sh scripts/dev/evidence-record.sh [playwright args, e.g. tests/evidence/screens.spec.ts]
# Take the heavy lock first (C:\Users\nqobi\Projects\mcsa-heavy.lock). Refuses if 4195 or 4196 is busy.
cd "$(git rev-parse --show-toplevel)" || exit 1
for k in $(env | grep -oE '^PG_URL_[A-Z]+'); do unset "$k"; done
unset DB CI RATE_LIMIT_MULTIPLIER ALERT_SENDER AI_PROVIDER SEED_MOD_PASSPHRASE
export NODE_OPTIONS=--max-old-space-size=3072
if netstat -ano 2>/dev/null | grep -qE '127\.0\.0\.1:(4195|4196) .*LISTEN|\[::1\]:(4195|4196) .*LISTEN|0\.0\.0\.0:(4195|4196) .*LISTEN'; then echo "port 4195 or 4196 is busy"; exit 1; fi
[ -n "$NOBUILD" ] || npm run build >/dev/null 2>&1 || { echo "build failed"; exit 1; }
rm -f .env.demo-evtest
node --input-type=module -e "
import { writeFileSync } from 'node:fs';
import { demoEnvText } from './tools/demo-db.mjs';
writeFileSync('.env.demo-evtest', demoEnvText('mcsa_demo_evtest').replace('ORIGIN=http://localhost:3000', 'ORIGIN=http://localhost:4195').replace('PORT=3000', 'PORT=4195'));
" || exit 1
grep -q '^PORT=4195$' .env.demo-evtest && grep -q '^ORIGIN=http://localhost:4195$' .env.demo-evtest || { echo "env file not on 4195"; exit 1; }
node tools/demo-db.mjs --reset --db mcsa_demo_evtest --env .env.demo-evtest || exit 1
npx playwright test -c playwright.evidence.config.ts "$@"
