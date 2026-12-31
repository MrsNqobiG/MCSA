#!/usr/bin/env bash
# One run: run.sh <name> <checkout|tiny> <again|once> <how many> <seconds>. See README.md.
set -u
here=$(cd "$(dirname "$0")" && pwd); name=$1; dir=$2; mode=$3; many=$4; seconds=$5
out=${CROWD_OUT:-$here/../../../data/crowd}/$name; mkdir -p "$out"; out=$(cd "$out" && pwd)
export PORT=4700 HOST=127.0.0.1 ORIGIN=http://localhost:4700 WATCH_OUT=$out/server.json ALERT_SENDER=fake
ulimit -n 20000
knocks() { awk '/^TcpExt/{if(!h){split($0,k);h=1}else for(i in k)if(k[i]=="ListenOverflows")print $i}' /proc/net/netstat; }
door() { awk '$4=="0A" && $2 ~ /:125C$/{split($5,q,":");print q[2]}' /proc/net/tcp; } # 125C = 4700
if [ "$dir" = tiny ]; then taskset -c 0 node --import "$here/watch.mjs" "$here/tiny.mjs" >"$out/log" 2>&1 &
else
  case "$(node -p 'new URL(process.env.PG_URL_OWNER).pathname')" in *test*) ;; *) echo 'run REFUSES: the database name must contain "test"'; exit 2;; esac
  (cd "$dir" && exec taskset -c 0 node --import "$here/watch.mjs" build/index.js) >"$out/log" 2>&1 &
fi
server=$!
# a quarter of a processor, 512 MB: only where this machine lets us (cgroup v1, as root); it says so if not
for what in "memory memory.limit_in_bytes 536870912" ${SPEED:+"cpu cpu.cfs_quota_us $((SPEED * 1000))"}; do
  set -- $what; g=/sys/fs/cgroup/$1/crowd
  { mkdir -p $g && echo "$3" >$g/"$2" && echo $server >$g/cgroup.procs; } 2>/dev/null || echo "note: no $1 limit could be set"
done
for _ in $(seq 80); do curl -s -o /dev/null localhost:4700/api/health && break; sleep .25; done
for _ in 1 2 3 4 5; do curl -s -o /dev/null -H 'accept: text/html' localhost:4700/; curl -s -o /dev/null localhost:4700/help; done
files=$(curl -s -H 'accept: text/html' localhost:4700/ | grep -oE '_app/[^"'"'"' )]+' | sort -u | sed 's#^#/#' | tr '\n' ' ')
before=$(knocks)
taskset -c 1 node "$here/crowd.mjs" newcomers 0 "$seconds" "$out/newcomers.json" & a=$!
taskset -c 2 node "$here/crowd.mjs" "$mode" $((many / 2)) "$seconds" "$out/crowd1.json" $files & b=$!
taskset -c 3 node "$here/crowd.mjs" "$mode" $((many / 2)) "$seconds" "$out/crowd2.json" $files & c=$!
while kill -0 $b 2>/dev/null; do door; sleep .5; done >"$out/door"
wait $a $b $c
echo $(($(knocks) - before)) >"$out/dropped"
kill -USR2 $server; sleep 1; kill $server; wait $server; echo "server ended with $?" >"$out/ended"
node "$here/read.mjs" "$out"
