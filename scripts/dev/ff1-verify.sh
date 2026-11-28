# FF1 / L323 verification of tests/e2e/sw-proxy-errors.spec.ts on the production build, DB mcsa_sa1_test, under the lock.
#   GREEN: every engine passes, nothing skipped.
#   MUTANTS (each built, then run): the spec must FAIL with at least the expected number of failures and no skips.
#     M1 failedAnswer always false   -> the 6 app-page status tests, the /directory 502 test, the staff 530 test (8)
#     M2 staff pages not staff        -> the 6 staff no-signal tests, the slow staff test, the staff 530 test (8)
#     M3 /help keeps any answer       -> the /help proxy-error test (1)
# The worker source is backed up and restored on ANY exit (trap), and the build is remade from the restored source and
# checked for a mutation marker, so no mutated worker is ever left behind. Exit 0 only if every check held.
# Usage: sh scripts/dev/ff1-verify.sh [engines...]   (default: chromium firefox webkit mobile-safari)
set -u
. scripts/dev/heavy-lock.sh
SW=src/service-worker.ts
SPEC=tests/e2e/sw-proxy-errors.spec.ts
ENGINES=${*:-chromium firefox webkit mobile-safari}
BAK=$(mktemp)
cp "$SW" "$BAK"
export DB=mcsa_sa1_test
ok=1
lock_acquire "Crisis-sec WS (FF1 verify + mutations)" 1800 || exit 1
finish() {
  cp "$BAK" "$SW"
  echo "== final build from the restored source"
  if npm run build >/tmp/ff1-final-build.log 2>&1 && ! grep -q "FF1 MUTATION" build/client/service-worker.js; then echo "build clean (no mutation marker)"; else echo "FINAL BUILD NOT CLEAN"; ok=0; fi
  lock_release
  [ "$ok" = 1 ] && echo "FF1 VERIFY: ALL CHECKS HELD" || echo "FF1 VERIFY: FAILED"
}
trap 'finish; [ "$ok" = 1 ]; exit $?' EXIT
trap 'exit 1' INT TERM

# run <label> <engine> <min failures, 0 = must pass> <build: 1 or empty>
run() {
  log=scripts/dev/ff1-$1-$2.log
  nb=1; [ -n "$4" ] && nb=
  { echo "HEAD $(git rev-parse --short HEAD) spec $(git hash-object $SPEC) sw $(git hash-object $SW)"; } > "${log%.log}.head.log"
  NOBUILD=$nb S_LOG=$log sh scripts/dev/e2e.sh $SPEC --project=$2 --workers=1; code=$?
  failed=$(grep -oE '^ +[0-9]+ failed' "$log" | grep -oE '[0-9]+' || true); failed=${failed:-0}
  skipped=$(grep -oE '^ +[0-9]+ skipped' "$log" | grep -oE '[0-9]+' || true); skipped=${skipped:-0}
  if [ "$3" = 0 ]; then
    if [ "$code" = 0 ] && [ "$skipped" = 0 ]; then echo "CHECK OK  $1 $2: passed, none skipped"; else echo "CHECK BAD $1 $2: exit $code, failed $failed, skipped $skipped"; ok=0; fi
  else
    if [ "$code" != 0 ] && [ "$failed" -ge "$3" ] && [ "$skipped" = 0 ]; then echo "CHECK OK  $1 $2: killed ($failed failed, want >= $3)"; else echo "CHECK BAD $1 $2: exit $code, failed $failed (want >= $3), skipped $skipped"; ok=0; fi
  fi
}
# mutate <label> <sed expression> <min failures>
mutate() {
  cp "$BAK" "$SW"
  sed -i "$2" "$SW"
  if ! grep -q "FF1 MUTATION $1" "$SW"; then echo "CHECK BAD $1: mutation not applied"; ok=0; return; fi
  first=1
  for e in $MUTANT_ENGINES; do run "$1" "$e" "$3" "$first"; first=; done
  cp "$BAK" "$SW"
}

first=1
for e in $ENGINES; do run green "$e" 0 "$first"; first=; done
MUTANT_ENGINES=$(echo "$ENGINES" | sed 's/mobile-safari//; s/mobile-chrome//')
mutate M1 's/^const failedAnswer = (status: number) => .*/const failedAnswer = (_status: number) => false; \/\/ FF1 MUTATION M1/' 8
mutate M2 's/^    const staff = STAFF.test(url.pathname);/    const staff = false; \/\/ FF1 MUTATION M2/' 8
mutate M3 's/^        if (fresh?.ok) return fresh;\(.*\)/        if (fresh) return fresh; \/\/ FF1 MUTATION M3/' 1
