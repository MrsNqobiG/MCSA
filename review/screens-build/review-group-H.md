# Report — group H (system/resilience, public pages, shared components, host nav, device wipe, phone-mode runtime, brotherhood map, tests) + 6 overwrite files

Reviewer: subagent H, 19 Dec 2026. I did not run git, npm install, build or playwright.

**Limitations first**
- None of the e2e specs were run (you run playwright). `tests/e2e/system-batch-20-part1.spec.ts` is rewritten and has never been run.
- The three system screens I kept (N82, N83, N84) are state pages. Nothing in the app sends a man to them yet: there is no update detection, no storage-eviction detection and no maintenance switch.
- MS-20 is honestly **not connected**: there is no appeals API, so its Send button is always disabled and the page says so. MS-21 is **demo only**: it shows an example outcome chosen by `?state=` under a visible demo label.
- Most of group H was dropped. The public pages, most system pages, the host shell parts, the parallel device stores and wipe, and the parallel phone-mode runtime are gone. Reasons are in the table below.

## 1. Files

| File | Result | Why / what |
|---|---|---|
| config/brotherhood-map.v0.json | FIXED | Removed the unverifiable "Operator 12 Dec 2026 decision 1" and "OPERATOR_DECISIONS 19 Oct" provenance. The rule's source is now `docs/plan/roles-walkthrough-2026-11-10.md` line 69 and `docs/plan/v2-worklist.md` #247, threshold marked ⟦OPEN-OPERATOR⟧. |
| src/lib/brotherhood-map.js | FIXED | Same provenance fix. Added the **secondary suppression** that worklist #247 requires and Gemini left out: when exactly one province is hidden, the smallest shown province is hidden too, so the national total minus the shown rows cannot reveal the hidden one. |
| src/lib/components/BrotherhoodMapPanel.svelte | KEPT | Clean. No route uses it yet (group B's `/majita/map` could). A test imports it, so knip counts it as used. |
| tests/unit/brotherhood-map.test.ts | FIXED | Provenance header fixed. Added a secondary-suppression test. |
| tests/unit/batch-00-panels.test.ts | FIXED (rewritten) | Dropped the GrootmanWorryCard, EscalationPanel and SessionThreadPanel parts (Crisis files, or another group's). Now: source guards plus a real `svelte/server` render of the panel (all provinces, "About 25 men", hidden label in words, DEMO tag, no pins, /help link). |
| config/system-resilience.v0.json | FIXED (rewritten) | Only N82, N83 and N84 copy is left, written honestly. It no longer claims the help card survives storage clearing, and N83 now says that journal and goals kept only on the phone are lost. No "verified" numbers, no demo queue or conflict data. Marked ⟦COPY-UNREVIEWED⟧. |
| src/lib/system-resilience.js | FIXED (cut down) | Only `SYSTEM_RESILIENCE` and `shouldPromptAppUpdate` remain. Dropped: the queue helpers (crisis queue), `resolveSyncConflict` (X-11 is roadmap), `validateStepUpAuth` (no server; returned `auditLogged:true` with nothing logged), the lockout and storage helpers that returned constants, `sanitizeReturnPath` (no page left uses it), and `DATA_SAVER_KEY`. |
| src/routes/system/maintenance/+page.svelte | FIXED | Now N84 (612 code). Plain page with HelpLink first. PlainNumbersBlock replaced by the plain help-out block. Links to nonexistent `/help/request`, `/safety-plan` and service-status removed. |
| src/routes/system/update-available/+page.svelte | FIXED | Now N82. "Update now" used to fake an update (toast "Updated cleanly"); it is now a real `location.reload()`. Removed the "updated crisis helpline data" claim. |
| src/routes/system/storage-cleared/+page.svelte | FIXED | N83. Honest copy (see config). Links to nonexistent `/better-man/downloads`, `/settings/backup` and `/settings/phone-mode` removed; now links to the help-out block, `/journal` and `/`. |
| src/routes/appeals/new/+page.svelte | FIXED (rewritten) | MS-20. It used to toast "Second-look request sent" with no API (rule 4/5). Now it shows a visible "Not connected yet" notice and a Send button that is always disabled (early-tap safe). Copy is inline, so it no longer depends on group C's `messages-notices.js`. Kept `data-crisis-exempt` for group C's test. Crisis items get the help-out block. Removed the "Logged in the audit chain" claim. |
| src/routes/appeals/outcome/+page.svelte | FIXED (rewritten) | MS-21. Visible "Demo data" label. Dropped the fake "saved on this phone, will send" queued line. Self-contained copy. |
| tests/unit/batch-20-part1.test.ts | FIXED (rewritten) | Contained a mangled line (markdown link inside `sanitizeReturnPath` test) and tested dropped helpers and pages. Now: a behaviour test of the N82 rule, source guards on the 5 kept pages, MS-20 disabled-send check, MS-21 demo label, and a check that the config has no numbers or "verified" claim. |
| tests/e2e/system-batch-20-part1.spec.ts | FIXED (rewritten, NOT RUN) | Covers the 5 kept routes: main code, first Tab goes to /help, no overflow at 320 px, axe. Behaviour: N82 held on `?context=help` and "Reload now" really reloads; N83 and N84 link to help; MS-20 disabled and says it is not connected; MS-21 demo label. |
| config/public-info.v0.json, src/lib/public-info.js, all 18 `src/routes/public/*` pages | DROPPED | Rule 3, plus not on the 612 list: the PB-01..16 codes are Gemini's own. The pages rest on invented facts: (Pty) Ltd and CIPC status, HPCSA Rule 3(2), CPA s35, sponsor k≥10 and round-to-5 promises, "4-session course", the funding model, the "six isolated server stores" (the rejected STOP item), "MCSA counsellor", ON-07 youth routing, an accessibility statement claiming 200% scaling with no overflow (CLAUDE.md App. 17 says large font is untested), SASL clips, Δ codes shown to members. Rewriting them would leave pages that are mostly ⟦NEEDS-SOURCE⟧. |
| tests/unit/batch-21-part1/2.test.ts, tests/e2e/public-batch-21-part1/2.spec.ts | DROPPED | They test the dropped public pages. |
| src/routes/system/error, not-found, no-permission, rate-limited | DROPPED | Duplicates of the real `src/routes/+error.svelte`, which already serves 404, 403 and 5xx. No redirect reaches them. `error` imported PlainNumbersBlock and called the numbers "verified". |
| src/routes/system/offline-queue | DROPPED → Crisis | It lists and discards crisis tickets and check-ins from Gemini's parallel queue store. The real queue is `src/lib/offline-queue.js` (crisis path). |
| src/routes/system/sync-conflict | DROPPED | X-11 "Edited on two phones" is roadmap in the 612. |
| src/routes/system/service-status | DROPPED | Fake "Operational" statuses with no source (rule 4). |
| src/routes/system/security-verify | DROPPED | Step-up "identity re-confirmed (audit-logged)" with no server. Fake success, and auth is Crisis/security territory. |
| src/routes/system/cookies-storage | DROPPED | Not on the 612. Unverified claims ("1 cookie only", PIN hash, "encrypted safety plan"). |
| src/routes/system/data-saver | DROPPED | Its toggle wrote a key nothing reads (fake), and it duplicates the real phone mode (`src/lib/phone-mode.js`, `look/mode.svelte.js`). Invented MB figures. |
| src/routes/system/unsupported-browser | DROPPED | Not on the 612; nothing routes there. Imported PlainNumbersBlock and called the numbers "verified". The no-JS help route (X-34) already exists. |
| src/routes/system/account-locked | DROPPED | Not on the 612; nothing routes there. Lockout policy (5 tries, 15 min) unsourced; linked a route of uncertain status. |
| src/lib/device-wipe.js | DROPPED | A parallel log-out wipe that diverges from the real one (`private-store.js` `wipeAllPrivate`, MockupApp `wipeDevice`). It wiped Gemini's parallel stores instead of the real ones and linked a nonexistent `/system/quick-exit`. |
| src/lib/journal-crypto-store.js | DROPPED | Duplicates `src/lib/private-store.js` and `journal-store.js` under a different database name, so the real log-out wipe would never clear it. |
| src/lib/offline-queue-store.js | DROPPED → Crisis | A parallel queue holding crisis tickets and check-ins with **plaintext payloads** in IndexedDB (rule 9). The real one is `offline-queue.js`. |
| src/lib/phone-mode-runtime.js | DROPPED | A parallel phone mode (key `mcsa.phone-mode.v1`, mode `battery`) diverging from the real `phone-mode.js` (`mcsa.mode.v1`, `saver`). Its help-route list included the rejected `/pro/care-queue`. |
| src/lib/host-navigation.js | DROPPED | Its only consumer, `/hub`, was dropped by its group. It was full of invented facts and dead links: "six-store isolated", HPCSA/SACSSP, Δ codes, k>=10, "MCSA counsellor", `/help/numbers`, `/pro/care-queue`, `/mod*`, `/research*`, `/admin/legal-gates`, `/admin/kill-switches`. With no consumer it would be dead code (knip baseline 0). This also settles the orchestrator's note (1). |
| src/lib/components/ComposerGuardHost.svelte | DROPPED → Crisis | It invented its own distress/GBV regex (`ANGER_HOME_RE`) outside the clinician lexicon (rule 2, CLAUDE.md §2). It also had a "link today's feeling for clinical continuity" checkbox that did nothing, a fake "Draft verified" message, and a link to nonexistent `/help/home-safety`. |
| src/lib/components/HomeTodayHost.svelte | DROPPED | Built on the dropped parallel queue and phone-mode runtime. Its check-in buttons went to nonexistent `/checkin/*` routes, bypassing the real consent-gated check-in. It claimed "Verified crisis numbers". No consumer remains. |
| src/lib/components/GlobalStatusBar.svelte | DROPPED | Only used by HomeTodayHost and the parallel queue store; linked dropped routes. |
| src/lib/components/OfflineReadyBanner.svelte, WelcomeBackBanner.svelte, TodayCard.svelte | DROPPED | Clean in themselves, but no route uses them any more (`/welcome/ready` and `/welcome/back` are gone, and no page mounts TodayCard). Unused files break the knip baseline of 0. See out-of-scope: three other groups' tests still read them. |
| src/lib/components/LowBatterySheet.svelte, PhoneModeSwitchSheet.svelte | DROPPED | I first rewrote both to use the real `look/mode.svelte.js` `chooseMode` and `MODES`. Gemini's version used group C's parallel `profile-settings` phone mode and claimed unbuilt "paused background downloads". Then I found no page mounts them any more (group C's `/settings/phone-mode` no longer imports them), so I dropped them as dead code. |
| tests/unit/batch-20-part2.test.ts, tests/e2e/system-batch-20-part2.spec.ts | DROPPED | They test dropped pages (and a nonexistent `/system/quick-exit`). |
| tests/unit/batch-22-part1.test.ts, batch-22-part2.test.ts | DROPPED | They test dropped files (phone-mode-runtime, device-wipe, queue store, host-navigation, ComposerGuardHost). |
| tests/e2e/host-resilience-batch-22-part1.spec.ts | DROPPED | It tests Gemini's rejected `+error.svelte` (SY-07 code, "C29" numbers block). The real +error is covered by `tests/e2e/sw-proxy-errors.spec.ts`. |
| tests/e2e/host-resilience-batch-22-part2.spec.ts | DROPPED | `/hub`, quick-exit, parallel journal, `/settings/logout`, `/system/offline-queue`: all dropped or Crisis. |
| tests/e2e/cross-role-batch-27.spec.ts | DROPPED | None of its rows survive. `/hub`, `/help/numbers`, `/pro`, `/pro/care-queue`, `/mod`, `/research`, `/sponsor`, `/public/*` and `/system/service-status` are dropped or rejected, and it called a nonexistent `/api/system/health` that asserts the rejected "sixStoreBoundaryEnforced". `/grootman` and `/admin` are signed-in staff pages already swept signed in by `tests/e2e/a11y.spec.ts` (`targets.ts` ADMIN_TARGETS includes `/admin`). Gemini's "AD-01" is not a 612 code; the 612 row for the admin home appears to be **N62 "Admin cockpit"**, and the grootman home is **N52**, not GM-01. |
| tests/unit/switches-and-composer.test.ts | DROPPED | It tests Gemini's changes to `src/lib/screens/SettingsScreen.svelte`, `RoomSettingsScreen.svelte`, `ComposerScreen.svelte`, `config/i18n/a11y.v0.json` and the copy additions. None of those are in this branch, so all 5 tests failed. |

### The six overwrite files (all kept at the git version: nothing of Gemini's taken)

| File | Decision | Rejected and why |
|---|---|---|
| src/lib/mockup-runtime/wire.js | git kept | Line 831: on the A8 crisis screen it swapped `copyOverrides.additions[key].value` for an undefined `askCopy` (crisis territory, would break the ticket line). Four new `export`s (SWITCH_PURPOSES, NEEDS_HELP_BADGE, shortAgo, stockAvatar) have no importer, which breaks the knip unused-exports baseline of 0. The JSDoc `@type {const}` cast is harmless but sits inside the A8 block, so not taken. |
| src/routes/+error.svelte | git kept | It breaks `tests/e2e/sw-proxy-errors.spec.ts`, which expects title "Something went wrong" and `main.err h1` = "403". It imports the Crisis `PlainNumbersBlock` and labels the numbers "Verified" (CLAUDE.md §12.4). It shows internal codes (C29, ST-27, SY-0x, "STATUS 404") to members and links to nonexistent `/settings/contact`. The only safe idea, status-specific wording, would change the tested h1, so I left it. |
| src/routes/admin/+page.svelte | git kept | It replaces the real server counts (decrypt holds, reads today, pending experts) with DEMO data from `admin-workspace.js`, shows the rejected "six-store" banner, and links 15 routes that do not exist (`/admin/roles`, `/admin/kill-switches`, `/admin/helplines`, …). It also drops `let { data } = $props()`, so the server load is no longer used. |
| src/routes/grootman/+page.svelte | git kept | It replaces the real server list of his men with demo mentees, imports the Crisis `GrootmanWorryCard`, adds a client `?role=member` view switch, invents "3 max" capacity, and links many nonexistent routes. |
| config/grootman.v0.json | git kept | Adds `worryHelp` routing worried messages to `/?screen=crisis`. That is crisis-path behaviour (Crisis team) and rests on an unverifiable "Operator 12 Dec 2026 (§12.6 approved)" claim. It renames the help label to "Get help now" (crisis-adjacent copy). `forbiddenClinicalFields` has no consumer in git. |
| config/copy-overrides.v0.json | git kept | Apart from reformatting, the only changes are 16 new `additions` keys under borrowed codes (U13, U14, U15, U6c, U19, U20). None is used by any file in this branch, since the screen changes that would use them are not here. `settingsLangSub` claims the crisis card carries isiZulu and isiXhosa (unverified), and `learnBetterManSub` describes course content. No crisis line or consent wording was changed either way. |

## 2. Screens (612 codes)

| Code | Route | Tests | Honest status |
|---|---|---|---|
| N82 Update available | /system/update-available | tests/unit/batch-20-part1.test.ts (rule + source), tests/e2e/system-batch-20-part1.spec.ts (NOT RUN) | **partly** once the e2e passes. Not wired: nothing detects a waiting update. Reload is real. |
| N83 Storage cleared by the phone | /system/storage-cleared | same two files | **partly** once the e2e passes. Not wired: nothing detects eviction. |
| N84 Maintenance | /system/maintenance | same two files | **partly** once the e2e passes. Not wired: no maintenance switch exists. |
| MS-20 "Ask for a second look" | /appeals/new | same two files | **partly**, NOT CONNECTED: no appeals API, so Send is always disabled. |
| MS-21 Appeal outcome | /appeals/outcome | same two files | **partly**, DEMO ONLY (`?state=`, labelled demo). |
| A13 Majita map (panel only) | none | tests/unit/batch-00-panels.test.ts (SSR render), tests/unit/brotherhood-map.test.ts | **code-only** for this group: component plus rule, no route mounts it and no map API exists. A13 is already "demo" in the tracker. |

No other 612 codes come from group H. The SY-*, PB-* and HUB-01 codes are Gemini's own and not on the 612.

## 3. Operator items
- ⟦OPEN-OPERATOR⟧ The A13 map disclosure values (hide under 10, round to 5, plus the secondary-suppression rule I added from worklist #247) need sign-off. Gemini claimed an "operator decision 12 Dec 2026" for them; I found no record of it in the repo.
- ⟦COPY-UNREVIEWED⟧ All N82, N83 and N84 copy (`config/system-resilience.v0.json`) and the MS-20/MS-21 inline copy are build-written English. No translations were written.
- Gemini asserts "operator decisions" I could not find in the repo: grootman "Operator 12 Dec 2026 (§12.6 approved)" and brotherhood map "12 Dec decision 1". Neither was taken as evidence.
- Public and legal pages (privacy notice, terms, guidelines, funding, safety charter, accessibility statement) do not exist after this review. If wanted, they need sourced content (company details, Information Officer, legal text) from the operator and a lawyer. The 612 rows X-26 "Not an emergency service" and X-27 "Who runs this app" remain unbuilt.

## 4. Out-of-scope needs (other groups, Crisis, CI)
- **Crisis team:** (a) `src/lib/offline-queue-store.js` and `/system/offline-queue` (X-04/N79): Gemini's plaintext parallel queue of crisis tickets and check-ins, dropped. Any queue screen must read the real `src/lib/offline-queue.js`. (b) `ComposerGuardHost.svelte`: an invented distress/GBV regex outside the lexicon, dropped. (c) `config/grootman.v0.json` `worryHelp` routing to the crisis screen, rejected. (d) wire.js A8 `askCopy` change, rejected.
- **Other groups' files that still point at my dropped files** (fix or drop the reference):
  - `tests/unit/batch-03-part2.test.ts:14` reads `src/lib/components/OfflineReadyBanner.svelte`.
  - `tests/unit/batch-04-part3.test.ts:12` reads `WelcomeBackBanner.svelte`.
  - `tests/unit/batch-05-part1.test.ts:14` reads `TodayCard.svelte`.
  - Earlier, `src/routes/better-man/journal/+page.svelte`, `better-man/journal/entry/+page.svelte` and `settings/logout/+page.svelte` imported `journal-crypto-store.js` / `device-wipe.js`. Check they are gone or rewired to `private-store.js` / `journal-store.js` and MockupApp's `wipeDevice`.
- **Group C:** `tests/e2e/messages-batch-08-part3.spec.ts` lines 36-47 expect MS-20 to submit and go to `/appeals/outcome?state=pending`. That was the fake success and must be removed (MS-20 now cannot send). `config/messages-safety.v0.json` `ms20.lead` says "Logged in the audit chain", which is false. Group C's `/settings/phone-mode` and `profile-settings.js` run a second phone-mode store (`mcsa.phone-mode.v1`, `battery`) beside the real one (`phone-mode.js`, `mcsa.mode.v1`, `saver`), so the two can disagree.
- **Group B:** `/majita/map` could mount `BrotherhoodMapPanel` with `aggregateBrotherhoodMap`. `majita.js` imports `SA_PROVINCES` from `brotherhood-map.js` (kept).
- **CI / targets:** add `/system/update-available`, `/system/storage-cleared`, `/system/maintenance`, `/appeals/new` and `/appeals/outcome` to `tests/e2e/targets.ts` TARGETS so `a11y.spec.ts`, `early-tap.spec.ts` and `scan-steps` cover them. MS-20 has a single always-disabled submit and only a textarea, so it is early-tap safe.

## Checks
- svelte-check errors in my files = **0** (warnings 0). The whole repo run completed with 448 errors, none in group H files.
- vitest: `tests/unit/batch-20-part1.test.ts`, `tests/unit/batch-00-panels.test.ts`, `tests/unit/brotherhood-map.test.ts`: **15 passed, 0 failed**.
- Grep over kept files: no `="{`, `@html`, `innerHTML`, `console.`, local/sessionStorage, `fetch(`, `tel:`, `wa.me`, 7+ digit runs, gradient, blur, or hex colours in Svelte files.
- Nothing new worth adding to memory.
