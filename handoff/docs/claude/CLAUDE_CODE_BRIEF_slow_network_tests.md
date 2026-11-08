# Claude Code brief: slow- and bad-network tests (low-data reality)

**Repo:** `C:\Users\nqobi\Projects\MCSA`, branch `build/st5`.
**Written against:** a snapshot of commit `0b0dd837`. **Re-verify every file:line below before changing anything.** If a fact doesn't match, stop and report it.
**Size:** one unit: one config file, one test file and one report. **No new dependencies.** Chromium's network throttling ships with Playwright, which the repo already has.

## 1. Why (verified in the snapshot)
- The tests cover **fully offline** only: `tests/e2e/crisis-path.spec.ts`, test `'offline: card served from service-worker cache'`, uses `context.setOffline(true)`.
- **No test throttles the connection or makes it slow or lossy.** A grep of `playwright.config.ts` and `tests/e2e/` finds no throttling.
- MCSA's users are mostly on **slow, patchy prepaid connections**, not no connection. That case is untested.

## 2. What must not change
1. **Numbers first.** The crisis numbers show at once, whatever the network (A7).
2. **No crisis number typed by hand.** New tests read the numbers from `docs/extracted/crisis-lines.json`. Do not copy the existing `EXPECTED_TELS` literals.
3. No production code changes in this brief. Tests, config and a report only.
4. The CI e2e step (`ci.yml`, step `id: e2e`) keeps passing. The new tests must not make it flaky.

## 3. Network profiles: `config/network-profiles.v0.json`
```json
{
  "version": "v0",
  "profiles": {
    "lighthouse-3g": {
      "latencyMs": 150,
      "downloadBytesPerSec": 200000,
      "uploadBytesPerSec": 93750,
      "source": "Lighthouse docs/throttling.md (commit 265d956): 'Latency: 150ms, Throughput: 1.6Mbps down / 750 Kbps up. Packet loss: none.' 1.6 Mbps = 200,000 B/s; 750 kbps = 93,750 B/s"
    },
    "harsh": {
      "latencyMs": null,
      "downloadBytesPerSec": null,
      "uploadBytesPerSec": null,
      "status": "NEEDS-SOURCE: measured values from the M3 pilot phones, or a cited source, supplied by the operator"
    }
  }
}
```
- A profile containing any `null` must make its tests **skip with a visible message**: "harsh profile NOT RUN — needs sourced values". This follows the repo's existing honest-skip pattern.
- **Do not invent values.**

## 4. Tests: `tests/e2e/slow-network.spec.ts` (Chromium)
Apply a profile through a CDP session: `Network.enable`, then `Network.emulateNetworkConditions` with `{ offline: false, latency, downloadThroughput, uploadThroughput }`. **Confirm the method and parameter names against the Chrome DevTools Protocol docs for the installed Chromium.** They were written from memory, not checked against a source.

- **First, check and record** (don't assume) whether this throttling also applies to requests made **by the service worker**. Write the answer into the report. If it doesn't apply, say so in the report and in the test's header comment.
- Run against the production build, as CI already does, so the service-worker legs really run.

**Hard checks** (the test fails if any breaks):
1. **Cold load of `/help` under `lighthouse-3g`:** every number from `crisis-lines.json` is visible as a `tel:` link.
2. **"I'm not safe right now" under `lighthouse-3g`,** signed in with the Crisis-features consent: the numbers are visible straight after the tap. Use the design's own control, the same way `crisis-path.spec.ts` finds controls.
3. **Connection dropped mid-request:** throttle, tap "I'm not safe", then go offline. The numbers stay visible, and no text on screen claims the request was sent or that someone will contact him.

**Measured only** (written to the report, no pass/fail yet):
4. For `/`, `/help` and the home screen after sign-in: time until the main content is visible, and bytes transferred, per profile.
5. After step 2: did a crisis ticket actually reach the database within the client's 12-second timeout? Record yes or no. This is the evidence for F-009 below. **Do not assert it and do not fix it here.**

## 5. Report
Write `test-results/network-report.json` with the profile, page, milliseconds to visible, bytes, whether the service worker was throttled, and the ticket-arrived result. Copy it into the CI output folder (the `$RUNNER_TEMP/ci-out/` pattern the workflow already uses).

**No time budgets yet.** The operator sets them from the first real report.

## 6. Optional, local only (not CI): `tools/netem.md`
Document how to add **packet loss** on Linux or WSL2 with `tc qdisc … netem loss …`. The loss models are in `tc-netem(8)`; see man7.org. Filter it to the preview port only, so Postgres isn't slowed too.

This needs `sudo`, so it is **documentation only**. Do not run it in CI. If filtering to one port proves unreliable, say so and stop.

## 7. Stop and report if
- A fact in §1 doesn't match.
- Throttling makes existing tests flaky.
- Anything would need a new dependency (CLAUDE.md §12.3) or a production-code change.

## 8. Report back
- New test count and pass/skip status.
- The service-worker throttling answer.
- The contents of the first `network-report.json`.
- Confirmation that the audits and the existing e2e tests still pass.

---
## Finding raised while writing this brief: **F-009** (for the operator; a separate brief)
- **What:** "I'm not safe right now" raises the Tier-1 ticket **fire-and-forget**.
  - `src/lib/mockup-runtime/wire.js` around line 453: `host.raiseTicket('not_safe')`.
  - `src/lib/MockupApp.svelte` around line 144: `api('/api/crisis/tickets', …).catch(() => {})`.
  - `api()` aborts after **12 s** (`MockupApp.svelte` around line 61).
  - There is **no retry and no queue**. On a bad connection the ticket can be silently lost. The man still sees the numbers, and no screen falsely promises contact, but the on-call experts may never hear of him. (The no-promise check covered the **English mock-up copy only**; the translated strings still need checking.)
- **Proposed fix, not built:** keep the request on the phone and retry it when the connection returns, with the numbers still shown first. Test 5 above will show how often this happens.
- **Needs:** operator approval. It touches the crisis path, so it gets its own brief, test first.
