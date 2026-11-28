# Evidence pack — build/evidence at 66b532b

22–23 Nov 2026. Regression NOT GREEN.

## Carried by build/evidence — unproven or defective until fixed here (flags added 28 Nov 2026, L905)

Read these before citing any pass on this branch. A flag comes off only when its fix is merged here as a GATED tip.

- **/goals cache privacy defect** (owner: Screens and look). build/evidence carries it. No evidence pack, demo or CI "green" on this branch is clean of it.
- **Firefox offline legs are UNPROVEN since L130 (8 Nov)** (owner: Crisis and security, fix L327). In Firefox, `goTrulyOffline` cuts the network by route-abort only. Playwright's route cannot see the service worker's own fetches in Firefox, and the helper's proof fetch (`/api/health`) never goes through the worker. So every Firefox "offline" leg may have run with the worker still online. Unproven, not failed:
  - BUILD_LEDGER L130's "The app serves the card offline in Firefox" and "Offline specs … Firefox 52/52";
  - the Firefox legs of crisis-path (offline card), offline-cold-open (all 5), demo-rehearsal (offline leg), offline-session-hint, offline-pages, offline-what-works, access-settings, journal and theme-switch (offline);
  - any line in this pack or in `docs/submission/HONESTY_REPORT.md` that cites those Firefox passes.

  Chromium and Mobile Chrome legs are not affected. Details: the Crisis and security note "FF1: Firefox sw-proxy-errors".
- **Built ahead of a professional's OK** (operator, 28 Nov: "just build everything and mark anything that needs a pro to ok it"). Every such item carries a ⟦…⟧ mark. All of them are listed, grouped by who must OK them (clinician, lawyer, native speaker or copy reviewer, a missing source, the operator), in `docs/submission/PRO_SIGNOFF_REGISTER.md`. That register is generated, and the `pro-marks` audit fails when it is stale (L907). An item that needs a professional but was never marked is not in it.

## Integration

Seven branches merged onto build/evidence (from ca5bf63): security (d7d820b), showcase (d6dd66f), screens (b47c48b), latency (40c44d3), website-look (dbbdd2d), v2-next (d17a447), v2-next O4 verified (9fcf074). Integration fix at 66b532b (latency test 2 destructuring + type-ratchet baseline).

## What passed

- **Audits**: 24 of 25 PASS; type-ratchet FAIL (baseline stale — updated at 66b532b, passes after)
  `--workers=1-tier1.log` lines 3–29
- **Crisis-path and help-guard at 320 px**: all green; no panel covers the help route
- **Interaction latency**: 3/3 PASS on solo rerun (host-load on the main run + destructuring fix for test 2)
- **Unit/Tier-1**: 1333 passed, 6 failed (`--workers=1-tier1.log` line 46–47)
- **Playwright (Chromium, workers=1)**: 390 passed, 16 failed, 1 did not run (`--workers=1-e2e.log` line 1329–1347)

## Limits — open failures at 66b532b

Regression is NOT GREEN. 6 unit/Tier-1 and 16 Playwright failures remain. Nothing below is claimed as passing; each failure is classified and routed.

---

### Unit / Tier-1 failures (source: `scripts/dev/--workers=1-tier1.log`)

**1. type-ratchet** — `--workers=1-tier1.log` line 26
Baseline stale after all merges. Fixed at 66b532b by `--write`. Not a code defect.

**2. identity-seams.test.ts** — `--workers=1-tier1.log` line 31–32
Whole file fails (6 tests). `data-screen-label="A14 Profile"` not found in MockupApp.svelte.
Error: `A14 Profile: expected -1 to be greater than or equal to 0`
Owner: redesign (local_0d483086). The label was removed during the website-look redesign.

**3. decrypt-guard.test.ts** — `--workers=1-tier1.log` line 34–35
`the expert view refuses a held read before it decrypts; only staff pages import the guard (source check)`
Error: `expected [ 'src/lib/server/experts.ts', …(3) ] to deeply equal [ 'src/lib/server/experts.ts', …(2) ]`
Owner: WS6 security (local_f5d31bbf). An extra file now imports the guard.

**4. evidence.test.ts** — `--workers=1-tier1.log` line 36–37
`the command-line verifier gives the same answer on a file`
Error: `ENOENT: no such file or directory, mkdtemp 'test-results/evidence-XXXXXX'`
Owner: WS6 security (local_f5d31bbf). The test-results directory wasn't created before mkdtemp.

**5. verify-reveal.test.ts** — `--workers=1-tier1.log` line 38–39
`the decryption monitor counts reveals as field reads, by staff reference only`
Error: `expected { staffRef: 'S-be682b86c5', …(3) } to match object { reads: 61, state: 'logged' }`
Owner: WS6 security (local_f5d31bbf). The read count or state doesn't match after the merge.

**6. look-kit.test.ts (room target)** — `--workers=1-tier1.log` line 40–41
`the post's room link is a 44px target`
Error: `expected '<style>…' to match /\.room \{ min-height: 44px/`
Owner: redesign (local_0d483086). The room link's min-height rule is missing or renamed.

**7. look-kit.test.ts (corners)** — `--workers=1-tier1.log` line 42–43
`no card or input in a rebuilt screen keeps a rounder corner`
Error: `ProVerifyScreen.svelte .ic has 12px: expected [ 'sheet', 'bub', 'sw', 'grab' ] to include 'ic'`
Owner: redesign (local_0d483086). The `.ic` class in ProVerifyScreen has 12px corners, not in the allowed set.

**8. website-components.test.ts** — `--workers=1-tier1.log` line 44–45
`no website button, corner or scale inside A7 or A8`
Error: `expected 2 to be greater than or equal to 3`
Owner: redesign (local_0d483086). A7 or A8 has fewer than 3 of an expected element after the redesign.

---

### Playwright e2e failures (source: `scripts/dev/--workers=1-e2e.log`)

#### Consent-flow breakage — check behaviour in browser first (redesign, local_0d483086)

**9–13. consent-session-race.spec.ts ×5** — `--workers=1-e2e.log` lines 933–1068
Lines 37, 58, 81, 102, 148. All fail on the toggle locator `div[style*="left:23px"]` or `div[style*="left:3px"]` finding 0 elements. The consent switch knob position has changed — likely real consent-flow breakage from the redesign, not just locator drift.

**14. switch-role.spec.ts:11** — `--workers=1-e2e.log` lines 1286–1302
`A2b signed out: four consent switches, named by their titles, starting as the design sets them`
Error at line 16: `expected 0 to be greater than 3` — zero consent switches found. The consent switch selector `div[style*="font-weight:600"]` finds nothing.

**15. onboarding.spec.ts:10** — `--workers=1-e2e.log` lines 1242–1267
`a man can join: consent is recorded as chosen, codes shown once, avatar saved`
Error at line 31: `popiaContinue` has `aria-disabled="true"` after clicking all 3 checkboxes — expected `"false"`. The button never enables after consent toggles are checked.

#### Help-warm defect — fix in code, never the assertion (redesign, local_0d483086)

**16. help-warm.spec.ts:46** — `--workers=1-e2e.log` lines 1142–1160
`on Home, when idle, HELP's exact rows are laid out once off-screen in HELP's font, then removed`
Error at line 66: warm element has font `"DM Sans", system-ui, …` but help screen expects `system-ui, …`. The warm element inherits DM Sans from the website-look redesign instead of the system font. Fix: give the warm element the system font (e.g. `data-plain`). The assertion is class A (§12 stop) — never change it.

#### Interaction latency — host load, resolved on solo rerun

**17–19. interaction-latency.spec.ts ×3** — `--workers=1-e2e.log` lines 1162–1215
Lines 54, 71, 87. Test 1 (line 1167): 264 ms > 200 ms budget. Test 2 (line 1187): destructuring bug (`const ms = await worst(page)` got an object — fixed at 66b532b). Test 3 (line 1205): 216 ms > 200 ms budget. **Solo rerun after the destructuring fix: 3/3 PASS.** The main-run over-budget values are host CPU load under `--workers=1`, not code defects.

#### Locator / layout (redesign, local_0d483086)

**20. never-cut-off.spec.ts:29** — `--workers=1-e2e.log` lines 1217–1240
`the VERIFIED badge on the expert dashboard takes the label font, like its twins`
Error at line 32: `locator('.phone span').filter({ hasText: /^VERIFIED$/ })` not found. Badge may have moved in the redesign.

#### Accessibility (redesign, local_0d483086)

**21. text-spacing.spec.ts:19** — `--workers=1-e2e.log` lines 1304–1327
`text spacing override clips nothing on any screen at 320 px`
Error at line 45: rally and experts screens each have 1 clipped text element under the WCAG 1.4.12 text-spacing override, not listed in `config/a11y-known.v0.json`.

#### Real defects — formerly "timeout" (confirmed by solo rerun 23 Nov)

**22. demo-rehearsal.spec.ts:72** — `--workers=1-e2e.log` lines 1070–1106
`member, expert, moderator: one story across the roles`
120 s timeout at line 43: `popiaContinue` button stays `aria-disabled="true"` — clicking all consent toggles (`pc.toggle`) does not enable it. Same root cause as onboarding (#15). Solo rerun confirmed: real defect.
Owner: redesign (local_0d483086).

**23. expert-onboarding.spec.ts:14** — `--workers=1-e2e.log` lines 1108–1140
`E1 details → E2 documents → E3 wall → human verification → claim view`
120 s timeout at line 24: expert `popiaContinue` ("verify me") stays `aria-disabled="true"` after clicking all consent toggles. Same consent-enable defect. Solo rerun confirmed: real defect.
Owner: redesign (local_0d483086).

**24. recovery-feed.spec.ts:107** — `--workers=1-e2e.log` lines 1269–1284
`rooms: the message box sends for real; Better Man Journey stays behind its wall until he opens the room`
120 s timeout at line 116: `waitForResponse` for `/api/posts` never completes. Room send appears to hang.
Owner: unclear — may span multiple branches. Solo rerun confirmed: real defect.

*Note: the solo rerun (23 Nov, same commit 66b532b) also ran recovery-feed.spec.ts:36 and :148 which are not in the main regression's 16 failures (they hit different test-file lines). Those showed: :36 recovery test missing `[role="alert"]` for wrong-passphrase; :148 room input placeholder `"Say something, mfethu"` not found. Both confirmed real.*

---

## Routing summary

| Owner | Failures |
|---|---|
| **WS6 security** (local_f5d31bbf) | #3 decrypt-guard, #4 evidence, #5 verify-reveal |
| **Redesign** (local_0d483086) | #2 identity-seams, #6 look-kit room, #7 look-kit corners, #8 website-components, #9–13 consent-session-race ×5, #14 switch-role, #15 onboarding, #16 help-warm, #20 never-cut-off, #21 text-spacing, #22 demo-rehearsal, #23 expert-onboarding |
| **Unclear** | #24 recovery-feed rooms (may span branches) |
| **Resolved** | #1 type-ratchet (baseline updated), #17–19 interaction-latency (host load + destructuring fix) |
