# L145: rehearse the spoken demo path on its own throwaway database, never mcsa_demo. Stops if anything is on port 3000.
# Usage: [NOBUILD=1] sh scripts/dev/demo-rehearse.sh
cd "$(git rev-parse --show-toplevel)" || exit 1
for k in $(env | grep -oE '^PG_URL_[A-Z]+'); do unset "$k"; done
unset DB CI RATE_LIMIT_MULTIPLIER ALERT_SENDER AI_PROVIDER SEED_MOD_PASSPHRASE
export NODE_OPTIONS=--max-old-space-size=3072
[ -n "$NOBUILD" ] || npm run build >/dev/null 2>&1 || { echo "build failed"; exit 1; }
rm -f .env.demo-dryrun
node tools/demo-db.mjs --reset --db mcsa_demo_dryrun_test --env .env.demo-dryrun || exit 1
npx playwright test -c playwright.demo.config.ts "$@"
