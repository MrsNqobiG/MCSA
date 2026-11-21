# Evidence pack — build/evidence at 66b532b

22 Nov 2026. Regression NOT GREEN.

## Integration

Seven branches merged onto build/evidence (from ca5bf63): security (d7d820b), showcase (d6dd66f), screens (b47c48b), latency (40c44d3), website-look (dbbdd2d), v2-next (d17a447), v2-next O4 verified (9fcf074). Integration fix at 66b532b (latency test 2 destructuring + type-ratchet baseline).

## What passed

- **Audits**: 25/25 PASS (type-ratchet baseline updated after all merges)
- **Crisis-path and help-guard at 320 px**: all green; no panel covers the help route
- **Interaction latency**: 3/3 PASS on solo rerun (timing-only on the first run + destructuring fix)
- **Unit/Tier-1**: 1333 passed
- **Playwright (Chromium, workers=1)**: 390 passed

## Limits — open failures at 66b532b

Regression is NOT GREEN. 6 unit and 16 Playwright failures remain. Nothing below is claimed as passing; each failure is classified and routed.

### Security defect (do not relax)

**shared-limits.test.ts** — 8 of 35 tests fail. Rate limiter counts are wrong after the merge: `guardedAttempt` reaches 3 instead of 6; `limited()` returns true too early; the shared-store cap and overflow-sketch tests fail. This is a real security defect in the limiter code, not a test issue. Owner: Session A (security branch).

### Code defect (fix in code, not tests)

**help-warm.spec.ts** — the off-screen warm HELP text on Home now inherits DM Sans from the website-look redesign instead of the system font. The warm element no longer pre-renders in the help screen's actual font, so the tap speed-up (L311) is lost. Fix: give the warm element the system font (e.g. `data-plain` attribute). The assertion is class A (§12 stop) — never change it. Owner: Session A (website-look).

**identity-seams.test.ts** — `data-screen-label="A14 Profile"` was removed from MockupApp.svelte during the redesign. Owner: Session A (website-look).

**text-spacing.spec.ts** — new elements clip under the WCAG 1.4.12 text-spacing override at 320 px, not listed in `config/a11y-known.v0.json`. Owner: Session A (website-look).

### Possible consent-flow breakage (check behaviour in browser before changing any locator)

**consent-session-race.spec.ts** (5 failures) — toggle locator `div[style*="left:23px"]` finds 0. This may be real consent-flow breakage from the redesign, not just locator drift. Owner: Session A (website-look).

**switch-role.spec.ts** — expected >3 consent switches, found 0. Same toggle issue — check behaviour first. Owner: Session A (website-look).

**onboarding.spec.ts** — `popiaContinue` button has `aria-disabled="true"` but the test expects `"false"`. May be real consent-flow breakage. Owner: Session A (website-look).

### Locator / layout (check whether defect or drift)

**never-cut-off.spec.ts** — VERIFIED badge locator `.phone span` with text VERIFIED not found. Badge may have moved in the redesign. Owner: Session A (website-look).

### Timeout (likely host load)

**demo-rehearsal.spec.ts**, **expert-onboarding.spec.ts**, **recovery-feed.spec.ts** — all hit the 120 s timeout under `--workers=1`. Owner: unclear (host CPU load suspected).
