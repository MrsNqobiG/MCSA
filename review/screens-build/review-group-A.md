# Report — group A (welcome/onboarding, avatar, lock, recover, goodbye, session-expired, hub; batches 03-04)

Limitations first: I did not run git, npm install, build or Playwright (per brief). The six e2e specs were rewritten but **never run**. Most page tests are static/lib-level vitest guards, so most screens are "code-only" until the e2e runs green. I did not read `review/gemini-2026-12-19/FINDINGS-BEFORE-START.md` (it sits on the inbox branch and I was not allowed to run git).

## 1. Files

| File | Result | Reason |
|---|---|---|
| src/routes/welcome/join/+page.svelte (N2) | DROPPED | Sent hard-coded acks/consents to /api/auth/signup without the A2 consent screen (fabricated consent, §2/§5). Kept recovery codes in plain sessionStorage. Duplicated the real join panel. |
| src/routes/welcome/codes/+page.svelte (N3) | DROPPED | Read the codes that join left in sessionStorage. The real N3 is in the app. |
| src/routes/welcome/customise/+page.svelte (ON-29) | DROPPED | Saved preferences that nothing reads (a fake "adapts"). Put health and faith goals in plain localStorage. |
| src/routes/welcome/striving/+page.svelte (N98) | DROPPED | Put health/faith special information in plain localStorage. Consent wording not signed off by a lawyer. No server route. |
| src/routes/welcome/first-crew/+page.svelte (ON-15) | DROPPED | Synthetic crews with fake join/invite toasts. Continued to the dropped join page. |
| src/routes/welcome/notifications/+page.svelte (ON-19) | DROPPED | Asked for browser notification permission for push that is not built. Quiet hours were read by nothing. |
| src/routes/welcome/phone-safety/+page.svelte (ON-09) | DROPPED | Quick exit belongs to the Crisis team. Invented weather decoy. The PIN was not enforced. |
| src/routes/welcome/invite/{+page.svelte,+page.server.ts,schema.ts} (ON-31) | DROPPED | The gate gated nothing. Demo codes were bundled to the client. Named real organisations without a source. |
| src/routes/welcome/pin-offer/+page.svelte (ON-20) | DROPPED | Offered a PIN that locks nothing. |
| src/routes/welcome/ready/+page.svelte (ON-03) | DROPPED | Claimed "ready offline" from a URL parameter, not from the real service-worker state. Used the dropped OfflineReadyBanner. |
| src/routes/welcome/back/+page.svelte (ON-24) | DROPPED | All data came from URL parameters. Unlabelled demo handle. Used the dropped WelcomeBackBanner. |
| src/routes/welcome/start/+page.svelte (N1) | DROPPED | Duplicated "/". Read a key nothing writes. Claimed offline-ready unconditionally. Auto-redirected. |
| src/routes/avatar/making, avatar/pick (ON-10/11) | DROPPED | Simulated an avatar generator that does not exist (§12.3 provider). |
| src/routes/avatar/do-over, vote, result (ON-21/22/23) | DROPPED | Fake "request sent" and fake vote count. The Report sheet sent nothing, which is a safety issue (the real /api/reports exists). No vote API. |
| src/routes/hub/+page.svelte (HUB-01) | DROPPED | Not a 612 code. Imported QuickExitButton (Crisis) and dropped shared components. Client-side role switch. |
| src/routes/welcome/about/+page.server.ts, someone-else/+page.server.ts | DROPPED | Empty load(), no purpose. |
| src/lib/onboarding.js | FIXED | Invite-code functions removed. Exports used by /webinars kept. |
| src/lib/welcome-flow.js | FIXED | Kept install-surface and tour helpers. Removed start/customise/offline-ready code. resolveTourStopIndex now returns null on empty input. |
| src/lib/avatar-flow.js | FIXED | Generator simulation removed. AVATAR_PRESETS kept (used by PF-02 /profile). Added saveAvatarChoice(): real POST /api/profile/avatar with a 10 s timeout, returning 'saved' / 'signed_out' / 'failed'. |
| src/lib/onboarding-part2.js | FIXED | Only ONBOARDING_P2, hasHeavyWordsInText and validateHandle remain. hasHeavyWordsInText now delegates to the one pre-sort, `presortWith` in src/lib/lexicon.js. |
| src/lib/do-over-milestones.js | FIXED | Only the milestone exports used by /milestones/[id] remain. |
| src/lib/pin-lock.js | FIXED | Header says "not switched on, deterrent only". Removed offer logic. Added removeStoredPin(). |
| src/lib/welcome-recovery.js | FIXED | Removed buildWelcomeBackSummary, whose consumer was dropped. |
| config/avatar-flow.v0.json | FIXED | Only on12/on13, with honest save, signed-out and failed notes. Says the art is placeholder. Mood lines removed. |
| config/onboarding-part2.v0.json | FIXED | Kept n4, n99, n100, n101, on25, n6, on26, with honest "not on yet" / "not connected" copy and ⟦OPEN-OPERATOR⟧ on duress and wrong-PIN. Removed "verified" claims. Dropped the blocks of dropped screens. |
| config/onboarding.v0.json | FIXED | Removed "verified helplines", "sponsor-funded" and "no algorithms" claims. Youth helpline is ⟦NEEDS-SOURCE⟧. SASL note: "A sign language version is not available yet. ⟦NEEDS-SOURCE: SASL interpretation provider⟧". Webinar speakers are labelled synthetic demo profiles. Fake audio/video labels removed. Dropped invite codes and on03/n1/on29/on09/on31/on32 (on32 is used by nothing; /for-family carries its own copy). |
| welcome/age (ON-27) | FIXED | Comment updated. Help link reads "Open the help numbers". |
| welcome/under-18 (ON-07) | FIXED | Rewritten as a plain page: no form, no storage, no script work, only the /help link. |
| welcome/someone-else (ON-06) | FIXED | PlainNumbersBlock replaced with the exact help-out block. |
| welcome/about (ON-05) | FIXED | Fake audio/video mode chips and the SASL claim removed. |
| welcome/story (ON-28) | KEPT | Comment only. |
| welcome/tour (ON-30) | FIXED | Storage write removed. Links reload. |
| welcome/install (ON-01) | FIXED | Mangled $state fixed. Install prompt wrapped in try/catch with honest toasts. Dead /settings/icon link removed. |
| welcome/install/iphone (ON-02) | FIXED | Mangled `<Icon>` line rewritten. Dead /settings/icon link removed. |
| welcome/access (ON-08) | FIXED | Uses the existing AccessSettings. Return target validated. |
| welcome/no-signal (ON-26) | FIXED | help-out block first. SVG colours moved to token classes. |
| welcome/walkout (N99) | FIXED | No fake mute control. Handle validated. Nothing stored. |
| welcome/card (N100) | FIXED | In-app posting says "not connected yet". Outside share goes through navigator.share or the clipboard with a status line. Demo handle labelled. |
| goodbye (N104) | FIXED | Fake stats and the fake feedback form removed. |
| avatar/gallery (ON-12) | FIXED | Really saves through /api/profile/avatar. Signed-out and failed states are shown honestly. "Placeholder art" chip. |
| avatar/scene (ON-13) | FIXED | Scene kept on the phone only (not health data), with an error if storage is blocked. Mood line removed. Gradients replaced with flat fills. |
| lock/pin, lock/unlock (N4) | FIXED | "Not switched on yet" notice. Submit disabled until mounted. Quick exit, weather and the misleading "Forgot PIN → /recover" removed. |
| recover/cant-get-in (ON-25) | KEPT | Comment only. Recovery behaviour unchanged. |
| session-expired (N6) | KEPT | Comment only. |
| tests/unit/batch-0{3,4}-part{1,2,3}.test.ts | FIXED (rewritten) | Lib behaviour tests plus a static guard per page: HelpLink before main, data-screen-code, and none of @html, console, hex, gradient, tel:, digit runs, Crisis imports or sessionStorage. |
| tests/e2e/onboarding-batch-0{3,4}-part{1,2,3}.spec.ts | FIXED (rewritten, NOT RUN) | Cover only the kept routes. Per page: help is the first Tab stop, no overflow at 320 px, axe including target-size. Behaviours: under-18 path (no form, zero storage, JS off); tour links don't 404; gallery 401/500 shown honestly; N100 "not connected"; N99 bad handle not shown; N4 notice and submit disabled with JS off; ON-26 help link with JS off. Removed: /webinars, /for-family (incl. the "Public link ready" lines), dropped routes, NUMBERS import. |

## 2. Screens

| Code | Route | Tests | Status |
|---|---|---|---|
| ON-27 | /welcome/age | unit 03-1, e2e 03-1 | code-only (partly once e2e passes) |
| ON-07 | /welcome/under-18 | unit 03-1, e2e 03-1 | code-only |
| ON-05 | /welcome/about | unit 03-1, e2e 03-1 | code-only. Stub: no audio/video exists, "Read it aloud" uses browser speech |
| ON-06 | /welcome/someone-else | unit 03-1, e2e 03-1 | code-only. Guidance copy unsigned |
| ON-01 | /welcome/install | unit 03-2, e2e 03-2 | code-only |
| ON-02 | /welcome/install/iphone | unit 03-2, e2e 03-2 | code-only |
| ON-28 | /welcome/story | unit 03-2, e2e 03-2 | code-only |
| ON-30 | /welcome/tour | unit 03-2, e2e 03-2 | code-only. Stop 3 copy ⟦CLINICIAN-UNSIGNED⟧ |
| ON-12 | /avatar/gallery | unit 03-3 (saveAvatarChoice with mocked fetch + timeout), e2e 03-3 | code-only. Real save; placeholder art |
| ON-13 | /avatar/scene | unit 03-3, e2e 03-3 | code-only. Stub: scene is on the phone only, no server field |
| ON-08 | /welcome/access | unit 03-3, e2e 03-3 | code-only (reuses AccessSettings) |
| N99 | /welcome/walkout | unit 04-1, e2e 04-1 | code-only |
| N100 | /welcome/card | unit 04-1, e2e 04-1 | code-only. Stub: New majita strip posting not connected |
| N4 | /lock/pin, /lock/unlock | unit 04-2 (pin-lock lib), e2e 04-2 | code-only. Stub: lock NOT switched on |
| ON-25 | /recover/cant-get-in | unit 04-3, e2e 04-3 | code-only |
| N6 | /session-expired | unit 04-3, e2e 04-3 | code-only. Nothing links to it yet |
| ON-26 | /welcome/no-signal | unit 04-3, e2e 04-3 | code-only |
| N104 | /goodbye | unit 04-3, e2e 04-3 | code-only |

Dropped codes (not built): N1, N2, N3, N98, ON-03, ON-09, ON-10, ON-11, ON-15, ON-19, ON-20, ON-21, ON-22, ON-23, ON-24, ON-29, ON-31, HUB-01 (not a 612 code).

## 3. Operator items
- PIN lock (N4): whether to switch it on, device storage policy, forgotten-PIN rule, wrong-PIN lockout, duress PIN (clinician and lawyer).
- N98 striving: storing special information and the s26/s27 consent wording (lawyer). Needs a server design before it is rebuilt.
- ON-31 founding-cohort invites: how invites are issued and stored.
- Avatar generator provider (§12.3) for ON-10/11 and do-over; do-over vote rules; ON-21–23 need a real /api/reports wiring.
- Push sender (ON-19); New majita strip posting route (N100).
- Youth helpline ⟦NEEDS-SOURCE⟧, plus the §12.4 human re-dial before it is listed. SASL provider ⟦NEEDS-SOURCE⟧.
- Mood ring (Appendix #3): removed from the scene.
- All copy is ⟦COPY-UNREVIEWED⟧; tour stop 3 and someone-else guidance are ⟦CLINICIAN-UNSIGNED⟧; webinar transcripts unreviewed.
- Welcome-back (ON-24) and offline-ready (ON-03) notices went with the dropped banners. Pages that would show them (start "/", app home after sign-in) do without for now.
- The look kit's `--lk-lift` (src/lib/look/look.css, tracked) is a box-shadow. My pages use it via the kit, as tracked screens do, but CLAUDE.md §2 says "no shadows". This needs an operator ruling: I did not change the kit.

## 4. Out of scope (needs another owner)
- tests/e2e/targets.ts does not list the welcome/avatar/lock routes, so the early-tap and a11y sweeps don't cover them (CI/Screens).
- **src/routes/recover/+page.svelte (tracked, not my file) has a svelte-check ERROR at 41:55**: `form?.handle` is not on the action's return type. The file is the real recovery page. Its timestamp matches the checkout, so the error is likely there before this branch. Crisis/auth owner.
- About 25 other-group files use hasHeavyWordsInText. It now delegates to lexicon.js `presortWith`; the Crisis team may prefer those files import lexicon.js directly.
- /better-man (tour stop 4) belongs to another group. Signin ignores ?next=.
- /webinars (group F) still type-checks against my onboarding.js and config. Its demo speakers are now labelled synthetic.

## Checks
- svelte-check errors in group-A files, the e2e specs and src/routes/webinars: **0**. Whole project: 277 ERROR lines, none mine; one is in tracked src/routes/recover/+page.svelte (see §4).
- vitest (6 group unit files): **6 files passed, 30 tests passed, 0 failed**.
- e2e: rewritten, **not run**.
- Grep of the specs for tel:, wa.me, 9+ digit runs, console, @html, innerHTML, hex, gradient, blur: none.
