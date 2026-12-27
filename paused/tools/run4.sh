S=/tmp/claude-0/s/632613733662/scratchpad; until grep -q "ALL DONE" /tmp/claude-0/-home-user-MCSA/0962b0b8-e8a1-5000-bf2e-1ea0f9987836/tasks/bza6motel.output; do sleep 3; done; sleep 10
bash $S/lhx.sh b2final 15 spd b2k 2>&1 | grep -v Killed
bash $S/latb2.sh 25 2>&1 | grep -v NOTICE; node $S/lat-sumspd.mjs $S/latb2.txt; echo MEASURED
