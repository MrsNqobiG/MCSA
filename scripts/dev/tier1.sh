. "$(dirname "$0")/env.sh"
export CI=true
echo "== reset db"; reset_db || exit 1
echo "== audits"; node scripts/audit/run-all.mjs 2>&1 | sed -n '/=== audit summary/,$p'
echo "== vitest"; npx vitest run 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "^ (FAIL|×)|Test Files|Tests |Error" | head -60
