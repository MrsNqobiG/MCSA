# FF1 verification: GREEN both engines, then two service-worker mutations must turn the spec RED in Firefox and Chromium.
. scripts/dev/heavy-lock.sh
lock_acquire "Crisis-sec WS (FF1 verify + mutations)" 900 || exit 1
S=tests/e2e/sw-proxy-errors.spec.ts
export DB=mcsa_sa1_test
NOBUILD=1 S_LOG=scripts/dev/ff1-green2-firefox.log sh scripts/dev/e2e.sh $S --project=firefox --workers=1
NOBUILD=1 S_LOG=scripts/dev/ff1-green2-chromium.log sh scripts/dev/e2e.sh $S --project=chromium --workers=1
# M1: proxy and server failures pass through as answers
sed -i 's/^const failedAnswer = (status: number) => .*/const failedAnswer = (_status: number) => false; \/\/ FF1 MUTATION M1/' src/service-worker.ts
grep -q "FF1 MUTATION M1" src/service-worker.ts || { echo "M1 not applied"; git checkout src/service-worker.ts; lock_release; exit 1; }
S_LOG=scripts/dev/ff1-m1-firefox.log sh scripts/dev/e2e.sh $S --project=firefox --workers=1
NOBUILD=1 S_LOG=scripts/dev/ff1-m1-chromium.log sh scripts/dev/e2e.sh $S --project=chromium --workers=1
git checkout src/service-worker.ts
# M2: staff pages get the man's fallback (help card) with no signal
sed -i 's/^    const staff = STAFF.test(url.pathname);/    const staff = false; \/\/ FF1 MUTATION M2/' src/service-worker.ts
grep -q "FF1 MUTATION M2" src/service-worker.ts || { echo "M2 not applied"; git checkout src/service-worker.ts; lock_release; exit 1; }
S_LOG=scripts/dev/ff1-m2-firefox.log sh scripts/dev/e2e.sh $S --project=firefox --workers=1
NOBUILD=1 S_LOG=scripts/dev/ff1-m2-chromium.log sh scripts/dev/e2e.sh $S --project=chromium --workers=1
git checkout src/service-worker.ts
git diff --quiet src/ && echo "src restored"
lock_release
