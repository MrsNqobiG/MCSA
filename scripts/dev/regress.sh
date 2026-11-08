# Full regression, alone (plan G7): every audit with the DB env loaded (SKIP counts as not green), Tier-1 + unit, Chromium e2e on the production build.
# Usage: sh regress.sh <logname>   — summary to stdout, full logs in the scratchpad.
D="$(dirname "$0")"; N=${1:-regress}
. "$D/env.sh"
echo "== reset db ($DB)"; reset_db || exit 1 # L141: the audits need the database to exist; env.sh's default is now a test name
echo "== audits"; node scripts/audit/run-all.mjs > "$D/$N-audits.log" 2>&1; a=$?
echo "audits: $(grep -cE '^PASS  ' "$D/$N-audits.log") PASS, $(grep -cE '^FAIL  ' "$D/$N-audits.log") FAIL, $(grep -cE '^SKIP  ' "$D/$N-audits.log") SKIP (exit $a)"
grep -E '^(FAIL|SKIP)  ' "$D/$N-audits.log"
echo "== tier1+unit"; sh "$D/tier1.sh" > "$D/$N-tier1.log" 2>&1; t=$?; grep -E "Test Files|Tests " "$D/$N-tier1.log" | tail -2; grep -qE "^ FAIL|[0-9]+ failed" "$D/$N-tier1.log" && t=1; echo "tier1 result $t (1 = a test failed)"
S_LOG="$D/$N-e2e.log" sh "$D/e2e.sh" --project=chromium --workers=1; e=$?
[ $a -eq 0 ] && [ $t -eq 0 ] && [ $e -eq 0 ] && ! grep -qE '^SKIP  ' "$D/$N-audits.log" && echo "REGRESSION GREEN" || echo "REGRESSION NOT GREEN"
