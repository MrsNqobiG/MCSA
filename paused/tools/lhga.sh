# gather with traces: lhga.sh <dir> <n>
S=/tmp/claude-0/s/632613733662/scratchpad; . $S/count-env.sh; export CI=true AGE_POLICY=18_PLUS CLINICAL_RULES_MODE=demo AI_MODE=synthetic AI_PROVIDER=fake CHROME_PATH=/opt/pw-browsers/chromium; cd $S/$1; PORT=3301 ORIGIN=http://localhost:3301 node build/index.js > $S/hero.srv 2>&1 & p=$!; sleep 4; cd $S/spd
one() { npx --no-install lighthouse http://localhost:3301/ --quiet --only-audits=largest-contentful-paint,first-contentful-paint --chrome-flags="--headless=new --no-sandbox" -G=$S/ga-$1-$2 -A=$S/ga-$1-$2 --output=json --output-path=$S/ga-$1-$2.json 2>/dev/null; }
( for i in $(seq 1 2 $2); do one $1 $i; done ) & a=$!; ( for i in $(seq 2 2 $2); do one $1 $i; done ) & b=$!; wait $a $b; kill -9 $p
for i in $(seq $2); do node -e 'const r=require(process.argv[1]).audits;console.log(process.argv[2],Math.round(r["largest-contentful-paint"].numericValue))' $S/ga-$1-$i.json $i; done | xargs -n2 echo
