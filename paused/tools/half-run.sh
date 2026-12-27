# whole Tier 1 for one branch in two halves at once, each half on its own fresh database. args: dir name
S=/tmp/claude-0/s/632613733662/scratchpad; D=$1; N=$2; source $S/count-env.sh; O=$PG_URL_OWNER; cd $S/$D || exit 1
echo "$N $(git log -1 --format=%h) $(date -u +%H:%M)"; export CI=true
use() { for v in OWNER OPERATIONAL CLINICAL ANALYTICS AUDIT CHANNEL MONITOR; do x=PG_URL_$v; export $x="$(echo "${!x}" | sed -E "s#/mcsa_[a-z0-9_]+(\?|\$)#/$1\1#")"; done; }
npm run build >$S/$N-build.log 2>&1 || { echo BUILD FAILED; tail -5 $S/$N-build.log; exit 1; }
for h in 1 2; do
  psql "${O/%mcsa_count/postgres}" -qc "DROP DATABASE IF EXISTS mcsa_${N}${h}_test" -c "CREATE DATABASE mcsa_${N}${h}_test TEMPLATE mcsa_test OWNER mcsa_owner" || exit 1
  use mcsa_${N}${h}_test; (npm run migrate && npm run provision:db) >$S/$N-mig$h.log 2>&1 || { echo MIGRATE FAILED; exit 1; }
done
for h in 1 2; do ( use mcsa_${N}${h}_test; AUDIT_QUEUE_PATH=$S/$N-q$h.jsonl npx vitest run tests/tier1 --shard=$h/2 > $S/$N-t$h.log 2>&1; echo "$N half $h exit $? $(date -u +%H:%M)" ) & done; wait
for h in 1 2; do sed 's/\x1b\[[0-9;]*m//g' $S/$N-t$h.log | grep -aE "^ FAIL|Test Files|Tests  " | sort -u; done
