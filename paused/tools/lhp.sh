# lhp.sh <tag> <rounds> <dirA> <dirB> : two Lighthouse runs side by side
S=/tmp/claude-0/s/632613733662/scratchpad; T=$1; N=$2; shift 2; . $S/count-env.sh; export CI=true AGE_POLICY=18_PLUS CLINICAL_RULES_MODE=demo AI_MODE=synthetic AI_PROVIDER=fake CHROME_PATH=/opt/pw-browsers/chromium; P=(); port=3300; for d in "$@"; do port=$((port+1)); cd $S/$d; PORT=$port ORIGIN=http://localhost:$port node build/index.js > $S/lhx-$d.srv 2>&1 & P+=($!); done; sleep 5; cd $S/spd; port=3300
for d in "$@"; do port=$((port+1)); ( for i in $(seq $N); do npx --no-install lighthouse http://localhost:$port/ --quiet --chrome-flags="--headless=new --no-sandbox" --output=json --output-path=$S/lhx-$T-$d-$i.json 2>/dev/null; done ) & W+=($!); done; wait ${W[@]}
for p in ${P[@]}; do kill -9 $p; done
for d in "$@"; do node $S/lhel.mjs $S/lhx-$T-$d-*.json | awk -v d=$d '{n++; if($2>2500)s++; v=v" "$2; if($0 ~ /on-dark/)e++} END{print d": over 2500 "s+0"/"n", logo counted "e+0" |"v}'; done
