# the way back (docs/DEPLOY.md): the OLD app's whole Tier 1 on a database with the NEW layout. args: old dir, new dir
S=/tmp/claude-0/s/632613733662/scratchpad; source $S/count-env.sh; O=$PG_URL_OWNER; export CI=true
use() { for v in OWNER OPERATIONAL CLINICAL ANALYTICS AUDIT CHANNEL MONITOR; do x=PG_URL_$v; export $x="$(echo "${!x}" | sed -E "s#/mcsa_[a-z0-9_]+(\?|\$)#/$1\1#")"; done; }
for h in 1 2; do psql "${O/%mcsa_count/postgres}" -qc "DROP DATABASE IF EXISTS mcsa_back${h}_test" -c "CREATE DATABASE mcsa_back${h}_test TEMPLATE mcsa_test OWNER mcsa_owner" 2>&1 | grep -v NOTICE
  use mcsa_back${h}_test; (cd $S/$2 && npm run migrate && npm run provision:db) > $S/back-mig$h.log 2>&1 || { echo MIGRATE FAILED; exit 1; }; done
for h in 1 2; do ( use mcsa_back${h}_test; cd $S/$1; AUDIT_QUEUE_PATH=$S/back-q$h.jsonl npx vitest run tests/tier1 --shard=$h/2 > $S/back-t$h.log 2>&1; echo "back half $h exit $?" ) & done; wait
for h in 1 2; do sed 's/\x1b\[[0-9;]*m//g' $S/back-t$h.log | grep -aE "^ FAIL|Tests  |AssertionError|^error:" | sort -u | cut -c1-240; done
