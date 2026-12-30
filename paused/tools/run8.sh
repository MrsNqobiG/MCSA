S=/tmp/claude-0/s/632613733662/scratchpad
for h in 1 2; do bash $S/e2.sh b4m --workers 3 --project=chromium --shard=$h/2 2>&1 | grep -v NOTICE; cp $S/b4m-e2.log $S/b4m-cr$h.log; done; echo ALL DONE
