# lat.sh <rounds> : home→help latency, batch 3 and its base in turn, one browser at a time
S=/tmp/claude-0/s/632613733662/scratchpad; out=$S/latb2.txt; : > $out
for d in spd b2k; do
  ( db=mcsa_lat${d}_browser_test; source $S/count-env.sh; psql "${PG_URL_OWNER/%mcsa_count/postgres}" -qc "DROP DATABASE IF EXISTS $db" -c "CREATE DATABASE $db TEMPLATE mcsa_test OWNER mcsa_owner"
    source <(sed "s/mcsa_b1_browser_test/$db/g" $S/b1-browser-env.sh); cd $S/$d; (npm run migrate && npm run provision:db) > $S/lat-$d-mig.log 2>&1 || echo "SETUP FAILED $d"; cp $S/libtry/zz-local.config.ts . )
done
gone() { for w in $(seq 60); do (exec 3<>/dev/tcp/localhost/4173) 2>/dev/null || { sleep 1; return 0; }; sleep 0.5; done; echo "PORT STILL BUSY"; }
one() { gone; ( mkdir -p test-results; source <(sed "s/mcsa_b1_browser_test/mcsa_lat$1_browser_test/g" $S/b1-browser-env.sh); cd $S/$1; export AUDIT_QUEUE_PATH=$S/lat-$1-e.jsonl RATE_LIMIT_MULTIPLIER=20; l=$(cut -d' ' -f1 /proc/loadavg)
  npx playwright test -c zz-local.config.ts --trace off --workers 1 --project=chromium tests/e2e/interaction-latency.spec.ts > $S/lat-$1.log 2>&1; r=$?
  [ $r = 0 ] || cp $S/lat-$1.log $S/latfail-$1-$(date +%H%M%S).log
  node /tmp/claude-0/s/632613733662/scratchpad/lat-rows.cjs $1 $r $l >> $out ); }
for i in $(seq $1); do if [ $((i%2)) = 1 ]; then one spd; one b2k; else one b2k; one spd; fi; done
mv $S/spd/zz-local.config.ts $S/zz-u1.ts; mv $S/b2k/zz-local.config.ts $S/zz-u2.ts; echo LAT DONE
