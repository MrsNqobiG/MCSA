# Q1/Q2 verification (L324/L325): GREEN on the related set, then two mutations must turn the new spec RED. Chromium.
. scripts/dev/heavy-lock.sh
lock_acquire "Crisis-sec WS (Q1 queued ask verify)" 900 || exit 1
export DB=mcsa_sa1_test
SET="tests/e2e/kept-help-queued-ask.spec.ts tests/e2e/kept-help-consent-order.spec.ts tests/e2e/crisis-ask-now.spec.ts tests/e2e/offline-queue.spec.ts tests/e2e/help-not-safe.spec.ts tests/e2e/crisis-retry.spec.ts tests/e2e/sync-honest-states.spec.ts tests/e2e/offline-session-hint.spec.ts tests/e2e/kept-help-proxy.spec.ts"
S_LOG=scripts/dev/q1-green-chromium.log sh scripts/dev/e2e.sh $SET --project=chromium --workers=1
cp src/lib/MockupApp.svelte /tmp/q1-keep.svelte
# M1: the old answer (refused, never ask) at the flush
sed -i "s/ticketOutcome(res.status, json, body?.askedNow === true) === 'ask' ? 'ask' : //" src/lib/MockupApp.svelte
cmp -s src/lib/MockupApp.svelte /tmp/q1-keep.svelte && { echo "M1 not applied"; lock_release; exit 1; }
S_LOG=scripts/dev/q1-m1-chromium.log sh scripts/dev/e2e.sh tests/e2e/kept-help-queued-ask.spec.ts --project=chromium --workers=1
cp /tmp/q1-keep.svelte src/lib/MockupApp.svelte
# M2: asked, but not taken to help
sed -i "s/      if (logic.state.screen !== 'help') logic.go('help');/      \/\/ Q1 MUTATION M2/" src/lib/MockupApp.svelte
cmp -s src/lib/MockupApp.svelte /tmp/q1-keep.svelte && { echo "M2 not applied"; lock_release; exit 1; }
S_LOG=scripts/dev/q1-m2-chromium.log sh scripts/dev/e2e.sh tests/e2e/kept-help-queued-ask.spec.ts --project=chromium --workers=1
cp /tmp/q1-keep.svelte src/lib/MockupApp.svelte
cmp -s src/lib/MockupApp.svelte /tmp/q1-keep.svelte && echo "src restored"
lock_release
