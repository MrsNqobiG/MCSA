S=/tmp/claude-0/s/632613733662/scratchpad; cd $S
bash half-run.sh b2k b2t > b2-t1.txt 2>&1; tail -4 b2-t1.txt
bash e2.sh b2k --workers 3 --project=chromium --shard=1/2 2>&1 | grep -v NOTICE; cp b2k-e2.log b2k-cr1.log
bash e2.sh b2k --workers 3 --project=chromium --shard=2/2 2>&1 | grep -v NOTICE; cp b2k-e2.log b2k-cr2.log; echo ALL DONE
