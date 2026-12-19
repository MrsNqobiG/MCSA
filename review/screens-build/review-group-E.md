# Report E: Better Man (Gemini batches 12–14) plus its libraries, configs and tests

Reviewed 19 Dec 2026. Every file in group-E.txt was read in full. Each one is now reviewed and fixed, or deleted.

**Limits first.**
- All the courses are DEMO copy. No verified expert wrote or signed any course, lesson or Plan template.
- Man Power is not connected anywhere. Pages that mention it say so plainly.
- Several pages are honest "not connected" stubs: BM-32, BM-45, the BM-38 answers, and the BM-03 "Did that help?".
- I ran no e2e test. Playwright was not allowed, so `tests/e2e/better-man.spec.ts` is unrun.
- Per the orchestrator's 19 Dec notes:
  - Nothing of mine imports `journal-crypto-store.js` or `device-wipe.js`.
  - The Better Man journal is the real `/journal`.
  - Plans go only through `goals.js` and `goals-store.js`.
  - I did not edit any of the orchestrator's `plans/*` or `tasks/offer` files.

## 1. Files

| File | Verdict | What / why |
|---|---|---|
| config/better-man.v0.json | DROPPED | Rule 3. Nothing imported it. It cites `docs/research/better-man-research-*.md`, which does not exist. It carries statistics that appear in no doc (e.g. 64.9 % of 1,597 men, 31.9 % AUD, Simon/Lee CBT-I figures). |
| config/better-man-core.v0.json | FIXED (rewritten) | Removed claims that were not true: "Reviewed by a second verified expert", "Signed off by DrNdlovu_demo (HPCSA) & SbuSocial_demo (SACSSP)", fake `done: true` ticks, demo downloads with MB sizes, and demo plans. Templates now have the goals.js shape (`theme` id, `title`, `when`, `will`). Lesson text moved in from the page and marked DEMO. Added `demoNote`, `templateNote` and an honest `manPowerNote`. |
| config/better-man-tools.v0.json | FIXED | URLs were markdown-mangled (`[https://…](https://…)`); now plain. Evidence levels and evidence text corrected to the Coping Toolkit spec table: plan-one-thing is Strong (was Moderate), move is Moderate (was Strong), worry time is Early (was Moderate), gratitude is "Early (wellbeing only)". Real spec citations replaced "citations pending". Dropped: sleep wind-down (spec T11 not specified; sleep tips alone are advised against), the time-out anger tool (spec §7 records its misuse to control partners), and the alcohol-free challenge plus its medical withdrawal advice. Anger is now "Cool down the heat" (calming, Moderate, Kjærvik 2024). Breathing tools carry `player` → `/tools/box`, `/tools/sigh`. Unsigned/unreviewed tags removed from user-facing card text; the config status covers it. |
| config/better-man-more.v0.json | FIXED | Removed: `growthPros` (invented slots, an unconfirmed "free, sponsor pool" claim), `coursesCatalogue` (a duplicate), `starterPlans` (goals.v0 already has starters), `resources` (invented guide titles such as "Fathers Matter SA Practical Toolkit" linked to real sites ncr.org.za and heartlines.org.za), and `talks`. `manPowerTerms` cut down to the BM-24 spec: 25/day, only use, never expires; CPA s35 marked ⟦LEGAL-UNSIGNED⟧ (sourced to CANONICAL_DECISIONS); "Run by ⟦NEEDS-SOURCE⟧"; wording version. `brothersFund` now holds the spec's facts only. Removed the invented "no payslips/ID ever asked" policy, and added `notConnected`. `events` and `linkups` kept: they are synthetic and the Events routes read them. |
| src/lib/better-man.js | FIXED | Hrefs now point at real routes: plans `/better-man/plans`, tools `/better-man/tools`, journal `/journal`, courses `/better-man/courses`, pros `/better-man/pros`. The unused exports (`isBetterManPart`, `betterManPartById`, `betterManRoutes`) were removed. It existed in the tree, so no new module was needed. |
| src/lib/better-man-core.js | FIXED (rewritten) | Now `courseById`, `lessonOf`, `nextLesson`, `templatesFor`, `templateGoalInput`, `BM01_SEEN_KEY`. Removed the localStorage keys `BM_PLANS_KEY` and `BM_WOOP_KEY`. Removed the fake +5 Man Power notice, download sums, and the co-sign/WOOP/task-offer validators (your `plans.js` covers those). Removed the import of `onboarding-part2.js`, which is not in git. |
| src/lib/better-man-tools.js | FIXED (rewritten) | Now `toolById`, `toolHref`, `toolsByNeed`, `isSafeSourceUrl`, `afterToolNext`, `challengeById`, `soloChallengeStep` (Done once per day), `parseChallengeState`. Removed the plain-localStorage keys for tool logs, look-back and journal. Removed the invented booking thresholds (feeling ≤2, uses ≥5): the spec says those are OPEN. Removed the Man Power helpers. |
| src/lib/better-man-more.js | FIXED | API kept for the Events routes: `BETTER_MAN_MORE`, `EVENT_RSVP_KEY`, `filterEventsCatalogue`, `validateLinkupProposal`. The heavy-words check now uses the shared `lexicon.js` presort instead of `onboarding-part2.js`. Removed: `filterGrowthPros`, `filterCoursesCatalogue`, `validateJournalShareSelection`, `validateBrothersFundRequest`, `filterResourceLibrary`, `validateEventCheckinCode`, `BROTHERS_FUND_KEY`. The last two were used by no page. |
| src/lib/components/ScoringSheet.svelte | KEPT | Batch 05, MJ-29. Clean. Its copy comes from firesides-challenges config, which is not my file. |
| src/lib/components/ToolEvidenceSheet.svelte | DROPPED | It duplicated BM-37 and put a second `data-screen-code` on a sheet. BM-37 is the page. |
| better-man/+page.svelte (N114) | FIXED (rewritten) | The demo plans, fake tick and toast, and fake "7 days" are gone. It now reads his real goals (`loadGoals`), ticks with `changeGoal(tick)`, and shows `daysShowedUp`, with loading, empty and unavailable states. It shows a "first time here?" link if the BM-01 flag is unset. Links to untracked routes removed. |
| welcome (BM-01) | FIXED | Removed a promise about pros reading entries (not built). |
| courses (now L1; Gemini said BM-42) | FIXED (rewritten) | Wrong code: BM-42 is "Share into my journal". Removed fake filters and offline claims. |
| courses/[id] (BM-02) + +page.ts | FIXED | Removed the fake download toast, the fake grootman toggle and the false reviewer line. Grootman features are a §12.6 stop. |
| courses/[id]/lesson/[lessonId] (now L2; Gemini said BM-43) + +page.ts | FIXED | Wrong code. Removed the fake video. Text comes from config. A missing lesson returns 404 (it fell back to lesson 1 before). |
| courses/[id]/complete (BM-03) | FIXED | Removed fake "kept anonymous" and "revisit" toasts and the +5 Man Power line. Added next-lesson logic. Put it to work → N115 with course and lesson. |
| courses/[id]/finished (BM-04) | FIXED | Removed the Man Power claim and the link to `/milestones/first-plan`, which does not exist. |
| courses/extra (BM-05) | FIXED | Removed an invented extra and its invented author line. |
| downloads (BM-06) | DROPPED | Rule 4. Demo "downloaded" items and a Remove that freed nothing. Nothing downloads. |
| plans/from-lesson (N115) | FIXED (rewritten) | It stored Plans in plain `localStorage['mcsa.plans.v1']`. Now `newGoal` + `addGoal`, linking `/better-man/plans/<id>`, `/<id>/journal` and `cosign/choose?plan=<id>`. Removed the fake "pro-signed" labels. Start waits for mount. Shows the journal's quiet help card on heavy words. |
| plans/done (BM-10) | FIXED | The title now comes from the encrypted goals by `?plan=<id>`, not the URL. Removed the +10 Man Power promise and the milestone link. |
| plans/starters | DROPPED | Wrong code (BM-34 is "Choose entries to send"). Not a 612 screen; its button did not carry the starter. |
| tasks/confirm (BM-32) | FIXED | Removed the fake "Confirmed!" toast. Buttons are disabled with a stated reason, data is marked demo, and the staff wait is ⟦OPEN-OPERATOR⟧. |
| tools (BM-35) | FIXED | Breathing tools open the existing `/tools/box` and `/tools/sigh`. Removed the BM-41 link and an unsigned medical line about stopping drinking. |
| tools/[id] (BM-36) + +page.ts | FIXED (rewritten) | Breathing tools redirect to the calm shell. Others get a step card: Stop, 1/2/5 min, a count that changes once a second at most. Gemini stepped every tool on a fixed 4-second beat. |
| tools/[id]/evidence (BM-37) | FIXED | Spec evidence text; http/https sources only. |
| tools/[id]/after (BM-38) | FIXED | It wrote "how do you feel now" (1–5) and help ratings to plain localStorage (rule 9). Now nothing is kept and the page says so. Heavy route goes to help only. |
| tools/is-this-normal (BM-39) | FIXED | Links go to BM-40 and `/?screen=rooms`. Says it is clinician-unsigned. |
| tools/patterns (BM-41) | DROPPED | Rules 4 and 9. Hardcoded counts, a plain-localStorage tool log, and a "share with my pro" consent toggle that did nothing. |
| lookback (N93) | FIXED (rewritten) | It stored answers in plain localStorage (rule 9). Answers are now saved encrypted through `journal-store.js addEntry` (one entry per question). Gemini's link to the fake `plans/plan-1/journal` was removed. |
| challenges (N94) | FIXED | Removed the alcohol challenge and a "leaderboard" link. |
| challenges/[id] (N95) + +page.ts | FIXED | Done now counts once a day; buttons wait for mount; the `.reload` test passes. LocalStorage holds only a day count for non-health challenges. |
| journal/+page.svelte (N119) | DROPPED | Duplicated `/journal` (L430) and used `journal-crypto-store.js` (dropped) with demo entries. N114's "Journal" goes to `/journal`. |
| journal/entry (BM-11) | DROPPED | Duplicated `/journal`; used `journal-crypto-store.js` and `onboarding-part2.js`; linked a nonexistent help-card route. |
| journal/backup (BM-15) | DROPPED | Rule 4. A fake "Encrypted journal backup turned on" toast; no backup exists. Also depended on `settings-privacy.js`. |
| journal/export (BM-14) | DROPPED | Read a plain-localStorage journal key that never had entries. `/journal` already exports and deletes. |
| journal/privacy (BM-13) | FIXED (rewritten) | Now only true facts from `journal.v0.json`. Removed promises about backup, a PIN, and pros asking for entries; those are listed as not built. |
| journal/share-preview (BM-33) | DROPPED | Rules 4 and 5. Fake share, fake "consent receipt recorded (N34)", hardcoded entries. |
| pros (BM-40) | FIXED (rewritten) | Pros now matches the spec layout: Find a pro → `/?screen=experts`, Book → `/?screen=book`. The demo-pro directory is gone. |
| resources | DROPPED | Rule 3. Invented titles linked to real organisations. Wrong code (BM-25 is the Man Power notice). |
| talks | DROPPED | Wrong code (BM-23 was REMOVED from the 612). Fake downloads and video. Overlaps N26 `/webinars`. |
| brothers-fund (BM-45) | FIXED | No API exists, so the page says it is not connected and has no form. Gemini toasted "sent quietly" and stored the request in localStorage. |
| brothers-fund/status | DROPPED | Status of requests that are never sent; "BM-44" is not a 612 code. |
| man-power/terms (BM-24) | FIXED | Clauses limited to the spec. Removed links to `/profile/man-power*`, which is untracked. |
| tests/unit/better-man.test.ts | FIXED (rewritten) | Five parts, plus static guards over all 23 pages: code, HelpLink before main and outside LookPage, forbidden patterns, no toast, localStorage allowlist. |
| tests/unit/batch-12-part1.test.ts | FIXED (rewritten) | better-man-core behaviour, and every template passes `goals.js newGoal`. |
| tests/unit/batch-13-part1.test.ts | FIXED (rewritten) | Tools, after-tool, solo challenge behaviour. |
| tests/unit/batch-14-part1.test.ts | FIXED (rewritten) | Man Power terms and fund copy, events filter, link-up validation. |
| tests/unit/batch-13-part2.test.ts | DROPPED | Tested dropped pages and a nonexistent `journal/help-card` with PlainNumbersBlock. |
| tests/unit/batch-14-part2.test.ts | DROPPED | Tested dropped pages plus Events routes outside my group, including `events/checkin`. The Events reviewer should own those guards. |
| tests/e2e/better-man.spec.ts | FIXED (rewritten) | It tested a different, older design (`/better-man/get-moving`). Now covers 23 routes (help first, shell, 320 px, axe + target-size), the breathing redirect, lesson → real Plan → N114 tick with no non-GET request, look-back in the encrypted journal and not localStorage, and N95 once-a-day plus reload. **Not run.** |
| tests/e2e/better-man-batch-12-part1, -13-part1, -13-part2, -14-part1, -14-part2.spec.ts | DROPPED | They asserted the fake behaviours removed above (download toggles, demo ticks, `data-downloaded`, etc.) or dropped pages. Replaced by better-man.spec.ts. |

QuickExitButton, PlainNumbersBlock and GrootmanWorryCard were not used by any kept file in my group, so I replaced none.

## 2. Screens (612 codes)

Everything below has a route, a vitest (lib behaviour and/or source guard) and an e2e written but not run. If the e2e passes on your run, I would mark these `partly`; until then each is honestly `code+test`.

| Code | Route | Tests | Proposed status · what is stubbed |
|---|---|---|---|
| N114 | /better-man | better-man.test.ts; e2e (tick) | partly once e2e green. Real goals. No "Come back to this", N27 link or status line. |
| BM-01 | /better-man/welcome | guards; e2e | partly. Read-aloud uses the phone voice. |
| L1 | /better-man/courses | guards; e2e | partly. Courses are DEMO. (L1 already "works" in the mock-up; this is the native version.) |
| BM-02 | /better-man/courses/[id] | batch-12; e2e | partly. Demo. Download, progress ticks and grootman check-in not built. |
| L2 | /better-man/courses/[id]/lesson/[lessonId] | batch-12; e2e | partly. Demo text. No audio files or video. |
| BM-03 | …/complete | batch-12 (nextLesson); e2e | partly. "Did that help?" not sent; revisit not built; Man Power not connected. |
| BM-04 | …/finished | e2e | partly. No milestone (N101); Man Power not connected. |
| BM-05 | /better-man/courses/extra | e2e | partly. A "Coming soon" page by spec. |
| N115 | /better-man/plans/from-lesson | batch-12 (templates → newGoal); e2e | partly. Real encrypted goal. Templates DEMO-unsigned. WOOP is on your BM-30. |
| BM-10 | /better-man/plans/done?plan=<id> | e2e (render) | code+test. Share a win and milestone not built. Nothing in my group links here; BM-09 should link `?plan=<id>`. |
| BM-32 | /better-man/tasks/confirm | e2e (render) | **stub**. Demo task; buttons disabled; no server. |
| BM-35 | /better-man/tools | batch-13; e2e | partly. |
| BM-36 | /better-man/tools/[id] | batch-13 (redirect href); e2e | partly. Step tools only; breathing uses the existing /tools shell. No sound or haptics; no "Share how it went". |
| BM-37 | …/evidence | batch-13 (levels, URLs); e2e | partly. Figures must be checked against sources (spec). |
| BM-38 | …/after | batch-13 (afterToolNext); e2e | partly, with a **stub**: answers are not kept (there is no encrypted store for them). Low-score and frequency triggers are OPEN. |
| BM-39 | …/is-this-normal | e2e | partly. Copy clinician-UNSIGNED. |
| N93 | /better-man/lookback | e2e (encrypted journal) | partly. "Week at a glance" not built. |
| N94 | /better-man/challenges | batch-13; e2e | partly. |
| N95 | /better-man/challenges/[id] | batch-13; e2e (once a day, reload, leave) | partly. No finish line or N101/MJ-17. |
| BM-13 | /better-man/journal/privacy | e2e | partly. First-use display before the first entry is not wired into /journal. |
| BM-40 | /better-man/pros | e2e | partly. Links to the mock-up experts and booking screens; HP-20 and PF-07 not linked (not in git). |
| BM-45 | /better-man/brothers-fund | batch-14; e2e | **stub**: "not connected". |
| BM-24 | /better-man/man-power/terms | batch-14; e2e | partly. Wording, legal status and company are open. |

Not built or dropped from my group: BM-06, BM-11, BM-12, BM-14, BM-15, BM-33, BM-34, BM-41, BM-18 and N119 as Better Man pages. N119, BM-11, BM-12 and BM-14 are already covered by the existing `/journal` (L430); check the tracker against that rather than these routes.

## 3. Operator items

- **Clinician:** every tool step and evidence line, the "Is this normal?" cards, the lesson and template copy, and the BM-38 offer thresholds (low score, frequency) are OPEN and not built. Anger "time-out" was left out pending GBV-aware wording. Body-image and gratitude tools need sign-off.
- **Clinician/operator:** the BM-38 answers ("how do you feel now", 1–5) are not kept. The spec says to keep them on the phone, but that needs an encrypted store. `private-store.js` allows only `mcsa-journal` and `mcsa-goals`. Do you want a third store, or to add them to goals?
- **Lawyer:** CPA s35 and Man Power (BM-24 ⟦LEGAL-UNSIGNED⟧); the BM-13 line about a pro asking for entries (Δ015, lawyer-checked UNSIGNED).
- **⟦NEEDS-SOURCE⟧:** the company name and registration number on BM-24.
- **⟦OPEN-OPERATOR⟧:** the staff confirmation wait on BM-32.
- **Operator:** a real expert must write and sign the courses and templates. These are build-written DEMO copy. Gemini's lesson text was also invented.
- **Native speakers:** none needed. No non-English strings were written.
- **Payments:** BM-05 stays "Coming soon" (§12.2).

## 4. Out of scope (changes for other files or teams)

- `src/lib/host-navigation.js` (not mine) links `/better-man/journal` (dropped; should be `/journal`) and labels courses `BM-42` (should be `L1`). It also says "AES-GCM" for the journal.
- `src/lib/phone-mode-runtime.js` lists `/better-man/journal/help-card`, which never existed.
- `src/lib/system-resilience.js` sets `nextHref: '/better-man/downloads'`, which is dropped.
- The Events routes (`src/routes/events/**`, another group) still use `better-man-more.js`. I kept its API, but `validateEventCheckinCode` is gone. If an events check-in page needs it, its reviewer should bring it back with an honest Man Power line; it promised "+5 Man Power". Their guards were in the dropped `batch-14-part2.test.ts`. `events/[id]/rsvp` stores RSVPs in plain localStorage: worth a look by that reviewer.
- `tests/e2e/targets.ts` (a11y, early-tap) should add the 23 Better Man routes in §2.
- For the orchestrator:
  - BM-09 should link "Plan done" to `/better-man/plans/done?plan=<id>`.
  - N115 hands off to `/better-man/plans/<id>`, `/<id>/journal` and `cosign/choose?plan=<id>`.
  - I need no function in `goals-store.js`.
- `ScoringSheet.svelte` depends on `$lib/firesides-challenges.js` (another group). If that is dropped, drop this too.

## Checks

- svelte-check errors in my files: **0** (warnings 0). The whole tree has 274 errors, all in other files.
- vitest (my 4 unit files): **44 passed, 0 failed**. batch-03-part2, -05-part2, -20-part1 and -22-part1, which mention better-man, also pass (17).
- Audits run standalone: no-typed-numbers, no-raw-html, token-diff, no-flash, ai-boundary and log-scan all PASS. Knip shows no unused file or export in my files.
- Pattern grep (quoted props, `@html`, `innerHTML`, hex colours, `console.`, `sessionStorage`, `fetch(`, `tel:`, `wa.me`, gradients, blur): clean. The only 7+ digit runs are PMC and PubMed IDs inside source URLs, which `config/tools.v0.json` already has and the audit passes.
- e2e: not run (not allowed).
