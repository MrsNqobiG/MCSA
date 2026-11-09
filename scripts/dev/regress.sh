# Full regression, alone (plan G7): every audit with the DB env loaded (SKIP counts as not green), Tier-1 + unit, Chromium e2e on the production build.
# Usage: sh regress.sh <logname>   — summary to stdout, full logs in the scratchpad.
D="$(dirname "$0")"; N=${1:-regress}
. "$D/env.sh"
echo "== reset db ($DB)"; reset_db || exit 1 # L141: the audits need the database to exist; env.sh's default is now a test name
echo "== build"; npm run build >"$D/$N-build.log" 2>&1 || { tail -30 "$D/$N-build.log"; echo "REGRESSION NOT GREEN (build failed)"; exit 1; } # L156: before the audits, so bundle-budget measures this code
echo "== audits"; node scripts/audit/run-all.mjs --strict > "$D/$N-audits.log" 2>&1; a=$?
grep -E 'audits PASS' "$D/$N-audits.log" || echo "audits: no summary line, treat as NOT GREEN"; echo "(audit exit $a)"
grep -E '^(FAIL|SKIP)  ' "$D/$N-audits.log"
echo "== tier1+unit"; sh "$D/tier1.sh" > "$D/$N-tier1.log" 2>&1; t=$?; grep -E "Test Files|Tests " "$D/$N-tier1.log" | tail -2; grep -qE "^ FAIL|[0-9]+ failed" "$D/$N-tier1.log" && t=1; grep -qE "Tests .*[0-9]+ (passed|failed)" "$D/$N-tier1.log" || { t=1; echo "tier1: no test count, treat as NOT GREEN"; }; echo "tier1 result $t (1 = a test failed)"
NOBUILD=1 S_LOG="$D/$N-e2e.log" sh "$D/e2e.sh" --project=chromium --workers=1; e=$?
node scripts/audit/e2e-skips.mjs > "$D/$N-e2e-skips.log" 2>&1; s=$?; tail -1 "$D/$N-e2e-skips.log" # a skipped browser test did not run, so it is not green
[ $a -eq 0 ] && [ $t -eq 0 ] && [ $e -eq 0 ] && [ $s -eq 0 ] && ! grep -qE '^SKIP  ' "$D/$N-audits.log" && echo "REGRESSION GREEN" || { echo "REGRESSION NOT GREEN"; exit 1; }
