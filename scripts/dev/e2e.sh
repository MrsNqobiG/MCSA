# Browser tests on the production build (plan G7), local PostgreSQL, synthetic CI credentials.
# Usage: [NOBUILD=1] [S_LOG=path] sh e2e.sh [playwright args...]   — full log in $S_LOG, JSON in test-results/e2e-report.json
. "$(dirname "$0")/env.sh"
export CI=true
echo "== reset db"; reset_db || exit 1
[ -n "$NOBUILD" ] || { echo "== build"; npm run build >/tmp/v2-build.log 2>&1 || { tail -30 /tmp/v2-build.log; exit 1; }; }
export PLAYWRIGHT_JSON_OUTPUT_NAME=test-results/e2e-report.json
S_LOG=${S_LOG:-/tmp/e2e-run.log}
echo "== playwright: ${*:-all}"
npx playwright test "$@" --reporter=list,json > "$S_LOG" 2>&1
code=$?
grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)" "$S_LOG" | tail -6
echo "playwright exit $code"
exit $code
