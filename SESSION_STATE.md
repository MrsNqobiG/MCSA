# SESSION_STATE — START HERE (updated 19 Dec 2026 by the Crisis corrector A session; everything below the first rule is older)

**Crisis corrector A, branch `gemini/crisis-fix-build` (pushed):** F-01, F-02, F-03, F-04 and F-06 from `review/findings-crisis.md` fixed test-first (GCF-01…06 in the ledger). Results and the notes for corrector B are in `review/corrections-crisis-build.md`. Open for corrector B: `reports.test.ts:89` assumes page 1; the `firesides.test.ts:87` regex matches UUIDs; `expert-refresh` interferes with other specs in full runs. Not run: firefox, webkit, mobile-safari.

---


**Newest first. The demo is today, 10 Nov, and runs on the NEW-LOOK link** (operator, ~00:09, recorded on `build/ui-refresh` `0b7d418`): session 2 owns the demo build, the link start and DEMO_SCRIPT sections 1c (No signal) and 1d (Security). Before the show: reset the demo database and restart the link (runbook; the passphrases change on reset).

**Session 1 (9–10 Nov), all committed, not pushed, on `build/v2-refresh` = `565667d` (fast-forwarded from `build/v2-next`):**
- **Commits.**
  - Step 1: L156 #55, honest audit counts.
  - Step 2: L159, the check-in race.
  - L161 #30: the heaviest face opens the help card. The operator chose "Include #30 in the demo".
  - Step 3: L162, /help on the link without the password; the lockout still asks; READY only when connected; LINK DOWN and BACK.
  - Step 4: L163, a proxy's answer no longer deletes the kept help request.
  - Step 5: L164, the service worker never passes a proxy error page; staff pages wait 30 s and never become the help card. This was the operator's "Fix (1) only".
  - Step 6: L165, the consent-switch race; his newest move wins.
  - Step 7: the merge.
  - L166, then L167: 1c/1d written, then taken back for session 2.
- **Reviews and regressions.**
  - Every class A loop had the operator's 2-agent review, RED seen first, and its own full regression.
  - Last full: r8, GREEN: audits 23/23, Tier-1 + unit 486/486, Chromium 253/253 (`.claude/worktrees/v2-next/scripts/dev/r8-*.log`).
- **Over the current link** (`gather-usually-welcome-acid…`, emulation, not a phone): `tests/demo/link-proof.spec.ts` 6/6. On `mcsa_demo_cloud`: `scripts/dev/db-proof.mjs` (the monitoring login is refused posts and moods; a check-in is ciphertext).
- **Operator answers recorded word for word** in `operator/OPERATOR_ANSWERS_2026-11-08.md`:
  - #30 in the demo;
  - queue fix (1) only, with the cut at 50 waiting;
  - the 9 Nov regression rule;
  - the offline and security asks.

**Open, found by session 1 (each needs a worklist row; the tracker was session 2's today):**
1. **Check-in size leaks the mood:** the v1 field format is unpadded, 28 bytes + the word. Fix with fixed-length padding; class A, after the demo.
2. `tests/tier1/mfa.test.ts:86-94` is a timing flake at the 30 s step boundary. It is a test defect, not a replay hole: pin otplib's epoch.
3. The consent move and "I'm not safe" both made before the session check: the switch can read off on screen while the server holds on (L165 OPEN).
4. `saveOrQueue` treats a 4xx as settled, so a consent or check-in can be lost silently. Use `classifyAnswer` for live sends.
5. The expert queue is cut at 50 with no paging. The operator chose after the demo; it also flakes `expert-refresh` in targeted runs.
6. With no signal at start-up, "I'm not safe" keeps nothing: the offline session hint (post-demo prompt, workstream 5, needs the operator's yes).
7. Sign-in/recovery are not staff pages (an expert offline gets the help card): an operator decision.
8. The consent switches have no `role="switch"` state.

**Session 2 (from `docs/plan/SESSION_2_NOTES_2026-11-09.md` on `build/ui-refresh`):**
- Done: the screen inventory (L180: WORKS 18, PARTLY 11, DEMO ONLY 11); the website fonts (L182, licences read); 40 avatar pictures (L183); offline and security proofs for the new look (L185, L186).
- Its wiring loops W1–W8 waited for `wire.js`, which is now free.
- Found, not fixed: the Report chip cut off on Home; the "VERIFIED" badge font; the fonts in the precache.

**After the demo:** `C:\Users\nqobi\Projects\Claude outputs\MCSA_v2_Handoff\POST_DEMO_BUILD_PROMPT_2026-11-10.md`. Session A takes workstream 1 (crisis path), ledger L300+. Session B takes workstreams 2–4, ledger L400+. Ask the operator its two Fireside questions and the S1–S6 question first.

**Machine:** about 700 MB of 7.8 GB RAM was free most of the night. r1 crashed on it (Chromium "Target crashed"). Use the heavy-work lock (`C:\Users\nqobi\Projects\mcsa-heavy.lock`) and close other apps before a regression.

---

# SESSION_STATE — START HERE (updated 8 Nov 2026, v2 build; everything below the rule is older history)

Ultracode policy (8 Nov): declare MODE A/B/C before SPEC, by files touched; it outranks the Ultracode reminder; full text in operator/OPERATOR_ANSWERS_2026-11-08.md; after-week starts 2026-11-09, report due 2026-11-16.

**Newest, 8 Nov evening (read this first):** L141–L148 are committed locally, not pushed, **quality gate pending** (run `.claude/workflows/quality-gate.js`, fix its findings, then one full regression alone; the last one was 205/206, the timing test passing 10/10 when re-run alone). Then follow `docs/plan/TERMINAL_PROMPT_2026-11-08.md` from Job 2. Corrections to the lines below: #28 is not next before the demo (it goes on `build/after-demo`); #29 is done; #59 and #60 are only partial. Demo: `mcsa_demo_cloud` and `mcsa_demo` are built and pass the preflight. **The link has never been run:** the operator must start `node tools/demo-link.mjs --env .env.demo-cloud --port 3001 --gate 3011 --name current` (a tool safety check refused to let Claude open a public tunnel), so the tunnel and gate are unproven end to end. Cloudflare on `mcsa.space` and hosting `b467b27` are on hold (worktree `.claude/worktrees/hosted-oct20`, not online). `mcsa.space` is at Hostinger with a live site and email: untouched.

**Where the work is:** branch `build/v2-refresh`, in a Claude Code cloud session since 8 Nov (operator's choice). Plan: `docs/plan/v2-worklist.md` (320 ordered items, plus N1–N5 at its end). Record: `BUILD_LEDGER.md`, latest L140. Statuses: `docs/plan/v2-tracker.md`. Operator's answers: `operator/OPERATOR_ANSWERS_2026-11-08.md` and `operator/OPERATOR_DECISIONS_2026-10-19.md`.

**Done on 8 Nov (L122–L140):** worklist #1–#13 (honest copy, demo script, honesty report, USB runbook, deck outline, technical summary), #22 (withdraw a wrong crisis row), #24–#27 (property tests, never-shed, game day), #53, #56, #59, #60, N1–N5. #8 ran (L130): Chromium, Firefox and Mobile Chrome pass; **offline is unproven on WebKit**. #23 is half done (`tests/e2e/slow-network.spec.ts` not changed).

**Next, in order:** #28 DG2 (one tab sends at a time), #29 lock-screen matrix, then down the worklist. **#29 has a known finding:** `src/lib/server/notifications.ts` puts the room's name in the Respect and reply lines, so a sensitive room's name could reach a lock screen. The fix: a pure helper that names a room only if it is not `sensitive`, otherwise the line drops the name; a unit test over every notification and alert line; and the matrix document. #14–#21 are optional demo stretch items.

**How to run checks:** `scripts/dev/README.md`. One run at a time, or they kill each other's database connections.

**Not available in the cloud:** `Projects/mcsaworld` (the website source Phase 5's look needs), a real Android phone, `handoff/ACCOUNTS.md`. Ask the operator before Phase 5.

**Stops that still hold:** deployment or paid resources; a dependency not already approved; crisis-number verification; weakening a LOCKED rule; grootman/mentor designs (CLAUDE.md §12). Push only at milestone ends, with `[skip ci]` until the operator confirms the GitHub spending stop. Commit as MrsNqobiG <mmope.nsl15@gmail.com> with no AI co-author lines (operator's standing rule).

---

# SESSION_STATE — updated 23 Sep 2026 (extra days to the portal close: the operator lifted the freeze — work on `build/25sep`, merge to `main` only at a green CI checkpoint, last merge by 25 Sep 20:00 SAST, then re-freeze)

> **READ FIRST (19 Oct 2026):** `operator/OPERATOR_DECISIONS_2026-10-19.md` holds the operator's latest decisions. Where this file or any other doc disagrees with it, that file wins. The LOCKED rules below are unchanged.


## What works (with evidence)

- **1 Oct 2026 — MERGED.** `main` = `cf0768a` (tag `checkpoint-2026-10-01`) = `build/st5` L53–L70. GitHub CI run 36801515541: every step green (install, depaudit, migrate, provision, seed, fault, image, build, 18 audits, Tier-1, e2e 99/99, load, game day). The first run (36798815196) failed one a11y check that only Linux fonts trigger; fixed in L70.
- **1 Oct (L72–L74):** operator decisions recorded; SBOM in CI (merged, `c2f8a3c`); staff passkeys built (L74; e2e 107 passed, 4 skipped; Tier-1 134/134); then the moderator AI behind the legal gate (L75: built; synthetic only; accuracy run awaits the operator). **All merged: `main` = `90ca044`, every CI run green.**
- **1 Oct (L71): slow-network tests built — merged to `main` at `45d4804` (CI run 36803667284 all green).**
  - Hard checks pass on Lighthouse 3G; `harsh` is skipped until sourced values exist.
  - The service worker's own requests are NOT throttled.
  - First report in the ledger and the CI output.
  - F-009 (the crisis ticket has no retry) is open for the operator; brief written 1 Oct (`docs/proposals/crisis-ticket-retry.md`, a STOP).

- **30 Sep:** the benchmark register v1.1 is filed (`operator/BENCHMARKS_v1.1.md`), and the gap report is written (`docs/benchmarks/gap-report.md`). It found four gaps no record mentioned (G1–G4, honesty report §8 item 12); none is fixed yet. **Operator decision:** push `build/st5` once after the Actions minutes reset on 1 Oct, and merge to `main` only if every job is green.
- **30 Sep (later):**
  - The operator's audit plan v3 and the moderator, grootman and professional spec skeletons are filed in `operator/` (`AUDIT_PLAN_v3.md`, `SPEC_*_v1.md`).
  - **F-001 fixed** (L58): the crisis-spine test now covers the real pre-sort; local Tier-1 117/117 and 16/16 audits.
  - **F-008 proposed**, not built: `docs/proposals/distress-review-outcomes.md`, a STOP.
  - **Operator decision:** the AI units (P8a, P15, M10, G12, C8) are design-only until a written §12.5 addendum amends the no-model rule.
- **30 Sep (late):**
  - L63: CSP default added.
  - L64: CI pins, read-only permissions, dependency audit.
  - L65: restore drill (PASS on 4,130 rows) and backup runbook; operator must fill in the host facts.
  - L66: G1 consent breach fixed before any push.
  - L67: early-press ticket fixed.
  - Clean local run: e2e 99/99, Tier-1 127/127, 17/17 audits.
- **30 Sep (evening):**
  - G4, G2 and G1 closed (L59–L61).
  - **L62:** a database restart would have crashed the server; fixed, with a Tier-1 test.
  - Clean local run: e2e 96/96, Tier-1 + unit 127/127, 16/16 audits.
  - G3 (app icon and name) held for an operator decision (U26 shared-phone safety).
  - Late offline check-ins still escalate: operator decision, 1 Oct (L72).
- **BRANCH `build/st5` (25 Sep; merged 1 Oct, see above):** ST5 claim leases (L53), ST3 signed-rules gate (L54), typed; unit 30/30, all audits pass, dev server starts in demo mode. **Verified locally on 29 Sep** (PostgreSQL 16.15 installed by the operator; synthetic CI credentials): Tier-1 + unit 114/114, 16/16 audits incl. store-isolation, e2e 93/93 on the production build (L55–L56). Not run in GitHub CI — September minutes spent (3 935). Local runners: scratchpad `local-tier1.sh` and `local-e2e.sh` (PROD=1 for the production build). Proposal waiting: `docs/proposals/staff-trust-screens.md` (STOP, addendum rule 5). Merge to `main` on the operator's word.

- **BRANCH `build/25sep` (23 Sep, L38–L42):** AD2 priority load-shedding (fixed order, measured trigger, help path never shed); **M3 experts REAL** — pending-expert authorisation defect fixed (L39), E1→E2→E3 with real uploads and human verification on `/verify` (L40), MFA on privileged roles with `otplib` (L41), A22–A24 bookings + E4 on-call (L42); notifications A26 + learn progress (L43); the majita rally A12 (L44); DMs A19–A21 with the MDR safety design (L45); staff-trust docs SC0/SC1/ST7 (STOPs). **CI has published no result since the run for `5bed8ca` (03:11 SAST) despite seven pushes — see "Waiting on the operator".**
- **BRANCH `build/25sep` (23 Sep, L36–L37):** deploy prepared (not deployed — the operator creates the Fly `jnb` app, Postgres and secrets per `docs/DEPLOY.md`); RS1/RS2 red team measured (44 of 91 synthetic positives caught; 0 of misspelt/SMS/indirect); LF3 chain cost measured (22 ms @ 10k, 210 ms @ 100k rows); LD load generator + GD game days run on every CI build; AD5/AD6 incidents and evidence packs; RS3 hostile-input spec; D4/TM1/HO1/DV1; accessibility A2–A4, C1, H3/H4/H5/H7, D1/D5, G2; A7 "not safe" raises a consented Tier-1 ticket; LF2 heartbeat + `background_failures`. **Latest CI on the branch: green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5).** **`main` = 463c8ff (CI run 35817808073, every step green, e2e 93/93; ledger L52); the previous checkpoint c1a32c2 is tagged `checkpoint-2026-09-23`.** Later branch commits merge at the next green run; the last merge is due by 25 Sep 20:00 SAST.

- **SUBMISSION STATE (23 Sep 2026): commit `a931131`, CI run 35802760743 — all steps success; Tier-1 + unit 68/68; e2e 79/79; fault-inject 8 of 8 net-health faults detected, slow boil caught by every ceiling and by no chart. The resilience addendum v1.1 pre-submission subset (LF1 → AD1 → AD4) is green as required. `main` is frozen here; portal closes 25 Sep 23:59 SAST.** (Previous freeze, 22 Sep late: `ab06782`, run 35797188753.)

- **M0 and M1 are CLOSED.** CI runs 35550394297 and 35550622784 (commit `48f00f4`): install / migrate / provision / build / audits / tier1 / e2e all success on real PostgreSQL 16.
  - `store-isolation` PASS (5 stores, cross-reads denied, audit append-only, channel FK-free).
  - Tier-1 vitest 6/6 (pre-sort never blocks, field encryption, Tier-1 broadcast + timeout, atomic first-to-claim, fallback, audit tamper detection incl. trigger-bypass).
  - Playwright 9/9 on the production build, offline leg RAN and passed.
- Local: production build works; crisis path browser-verified; card survives a killed server.
- - **How to read CI:** `git fetch -f origin ci-results:refs/remotes/origin/ci-results && git show origin/ci-results:SUMMARY.txt` (per-step logs sit beside it). No gh CLI / browser login needed.

## Showcase addenda — BUILT (L20–L27), commits 9a9ce89 → b3a34d0

- **Label fix (L20):** card + in-app A8 say "Cipla Mental Health Helpline (via SADAG)"; override file may touch only `name`/`what` — generator fails otherwise (audit `crisis-override`).
- **Languages (L21–L22):** five locales on crisis surfaces; Setswana/Afrikaans have 0 strings → shown "· EN" and flagged incomplete; unreviewed crisis strings carry `*` + card footnote. Audit `i18n-coverage`.
- **Block M (L23–L24):** migration 0011, `mcsa_mon_role` with column-level grants, 10 rule/control-chart detectors, `monitor-boundary` audit, fault injection in CI on a disposable DB. `docs/demo/monitoring-report.md`: 6 of 6 faults detected (a count), 1 of 48 spurious (claim-latency drift). CI 7291c7d: Tier-1 44/44, e2e 70/70.
- **Block R (L25):** `node tools/roster-sim.mjs` — synthetic, deterministic, inert (no DB). 243.7 → 221.0 s expected time-to-human; worse for English-speaking men and in 61 of 168 slots — reported, not tuned away. `docs/demo/roster-proposed.json` "PROPOSED — not loaded".
- **Block X (L26–L27):** deterministic extractor gated on `config/directory-sources.v0.json` `approved` (currently false → exits 3, fetches nothing); CSV loop `tools/directory-verify.mjs export|import`; audit `extraction-accuracy`; `/directory` page. **n = 0 everywhere.**
- Honesty report §9 (algorithms, verbatim boundary line) + §10 (language table); demo script 5b.

## The UI is the mock-up itself (operator direction, 21 Sep)

- "the mock-up is exactly the ui i want" → `tools/convert-mockup.mjs` transpiles the mock-up markup to `src/lib/mockup/Phone.svelte` and carries its logic verbatim to `logic.js` (GENERATED — never edit; re-run the converter). 74 KB gz JS for all 40 screens.
- Real behaviour is layered on ONLY in `src/lib/mockup-runtime/wire.js` (override handlers / wrap renderVals). Deep links: `/?screen=<id>&overlay=checkin|sticker&dm=locked`.
- Seven screens had no help route in the design; operator approved a host-level HELP badge on all seven (L13). Help path deliberately creates no record (Data-Lifecycle t6).
- **Everything on screen is still the mock-up's demo state.** Next: wire flows through wire.js in §8 order — sign-up + consent (A1→A2→A2b→A3) first, then check-in, composer→lexicon→ticket, rooms/feed.

## Onboarding is real (L14)

A0→A1→A2→A2b→handle→codes→A3→home saves an account, 7 consent records (wording read from the mock-up, versioned), avatar recipe. Withdrawal propagates (check-in refuses live). NOT yet: S1/S2 toggles, s23/s24, optional recovery e-mail, expert sign-up path, check-in overlay wiring → M2 still open.

## Reactions, join/leave, submission pack — DONE (L19)

Respect/Solidarity saved (counted, no downvote, never ranks). Explicit room membership: design's A18 "Leave this room" works + reads "Join this room"; JOIN pill on the room screen; opening ≠ joining; posting = joining. **`docs/submission/HONESTY_REPORT.md` + `DEMO_SCRIPT.md` written.** Operator is producing SVG avatar art — when it lands: layer the saved recipe into real avatars and replace the ~1 MB of landing PNGs. NOT deployed (§12.2). Not built: M3 directory/experts, reporting, M5.

## Recovery + feed + rooms — BUILT (L18)

`/recover` screen (burns code, fresh session, regenerate five). Feed = joined rooms first then newest (NODE A5), real posts above the design's seeded ones. Rooms show real posts after the design thread; the room message box sends for real (converter INPUT SEAM). Decisions to confirm: opening/posting = joining; Better Man Journey wall; stock avatars + no mood ring for other men. Still demo: reactions/stickers on real posts, replies, rally, map, search, saved, notifications, DMs, experts, learn, moderator.

## Check-in + privacy centre — BUILT (L17)

Mood tap saved (encrypted, consent-gated; `heavy` → content-free ticket, unsigned config). S2 switches = consent records, hydrate from server. Download / Delete / Log out wired through converter ACTION SEAMS. s23 export; s24 = request → 30-day grace (design's words; `retention.v0.json` LEGAL-UNSIGNED) → eligibility-checked purge. "Nobody was notified" dropped → ordinary heavy words now reach the distress queue. **Fixed a real bug: `Referrer-Policy: no-referrer` broke every form sign-in (Origin: null vs SvelteKit CSRF).** M2 NOT closed: no recovery e-mail, no expert sign-up path, no s24 correction (recovery screen done in L18).

## GBV addendum — BUILT (L15–L16)

Operator answered Q1–Q5 on 22 Sep (`config/gbv.v0.json`). Lexicon v1 (3 GBV categories, unsigned), publish-first posts pipeline, distress-only `/review` queue with LEGAL-OPEN banner, room "Better Man Journey" via the mock-up's ROOMS list, two demo threads, GBV row on the crisis card (number copied from the MDR; verification-pending). **Three decisions await the operator — see ledger L16:** consent-gated pre-sort; generic distress phrases vs the card's "Nobody was notified"; report long-press is text only.

## Honest limits of "green"

Mechanism proven, clinical content not: lexicon, tiers, 120 s timeout are ⟦CLINICIAN-UNSIGNED⟧. Six crisis numbers still unverified (§12.4). Roster demo-seeded. Broadcast is DB state + dashboard, not a queue worker yet. No MFA on expert role yet (M3). Not load-tested.

## §12.4 re-dial list (as of L20)

All **seven** card numbers still need a human re-dial. **10111 and 10177 have no primary-source verification on file at all.** `0800 456 789` is now labelled "Cipla Mental Health Helpline (via SADAG)" — confirm **hours and cost by voice**. GBV Command Centre: number verified by the operator at the Department of Justice page (18 Sep) — confirm **hours and cost by voice**. SADAG Suicide Crisis Line, SADAG WhatsApp, LifeLine: dial.

## Waiting on the operator

00000. **CI was not silent, it was hung (L46, fixed in 1247997).** Runs #51–#62 sat in the load/game-day step because a SIGTERM'd server never exited. The fix unrefs the timers, makes the tools SIGKILL and exit, and adds job/step timeouts plus per-branch concurrency. Run #63 (35811900250): every step through Tier-1 green, **Tier-1 99/99**, a11y sweep clean except the known `book` item; e2e was cancelled after the first test (likely along with the stuck runs). The operator could not cancel #51–#62 from the website: `tools/ci-cancel-stuck.mjs` (uncommitted, needs the operator's own one-day GH_TOKEN) force-cancels them, or they end at GitHub's 6-hour limit. Check Actions minutes under Settings, Billing and plans. Re-run #64 on 28250e7 is being watched.
0000a. **Staff-trust addendum v1 STOPs:** SC5 decided (change the copy); SC0 `docs/legal/staff-lawful-basis.md` → lawyer; SC1 `docs/proposals/staff-notice-consent.md` → approval; ST7 `docs/proposals/expert-assignment.md` → approval; the MFA limit (recovery code bypasses the second factor) → decide; the accessibility addendum v3.5 Block I (I2 first) is queued after the cut-off.
0000. **Operator-side, now (from the 23 Sep decisions):** create the Fly.io app + Postgres in `jnb` and set the secrets (`docs/DEPLOY.md`; `node tools/deploy-env.mjs` prints the line) — then say so and the build runs `tools/smoke.mjs` against the URL; **dial the 7 crisis numbers** (§12.4); fill `docs/extracted/directory/verify.csv` for the 3 fetched sources; Setswana/Afrikaans strings.
000. **STOPs from the resilience work (proposals written, nothing built):** LF3 `docs/proposals/chain-incremental-verify.md` (Tier-1 surface); AD3 `docs/proposals/containment-scope.md` (operator + clinician); AD4 ceiling values in `config/monitor.v0.json` (review); AD2 (a proposal is still owed). Remaining: the external heartbeat check reading `/api/health` `monitor.lastTickAgeSeconds` (ops); 1M-row chain measurement (needs real hosting).
00a. **STOPs from the accessibility work:** G1 `docs/proposals/presort-spelling-tolerance.md` (operator + clinician); H6 `docs/proposals/justification-presets.md`; E6 `docs/proposals/help-without-speech.md` (+ §12.4 dial); H8 `docs/runbooks/moderator.md` (sign or edit); RS2 fixtures `tests/fixtures/presort/synthetic.v1.json` need a clinician's review before any recall figure is clinical evidence.
00. **Accessibility addendum v3.4 — after submission (operator: "everything else runs after submission unless I say otherwise"):** A2–A6 (names from the i18n table — replaces the converter's English ARIA seam; headings; `lang`; image alt); Block C (focus/announce on screen change, states, forms, interruptible onboarding); Block D (D4 preference-never-reaches-server audit first; time-limit audit; field-keyed errors; JS-required report; help route on server errors); Block B (settings inventory → approval); Block F (voice prosthesis / dictation / build-time audio — every item CC-DECIDES + STOPs); Block G (G1 spelling-tolerant pre-sort → operator + clinician with measured numbers; G2 text-spacing test; G3 capitals; G4 on-device read-aloud; G6 sign-in); H3–H8 (live region for new tickets, claim scan-steps, accessible auth, justification presets → operator, dense staff views); E3–E8 (E4 gesture-regression audit is cheap; E6 sms:/USSD route → approval + clinician). The known a11y defect (`book`) closes when A24 is wired.
0. **Three STOPs from the showcase/language addenda:**
   - **X source list** — approve/edit `config/directory-sources.v0.json` (4 candidates, all from `docs/ManCaveSA-Loop3-Existing-Solutions.md`; two carry cautions) and set `approved: true`, `approvedBy`, `approvedOn`. Then: `node tools/extract-directory.mjs && node tools/directory-verify.mjs export` → fill `docs/extracted/directory/verify.csv` while dialling → `node tools/directory-verify.mjs import && node scripts/audit/extraction-accuracy.mjs && npm run build`.
   - **X4 error budget (Q3)** — only decidable after the calibration dial; until then routing stays off and says so.
   - **Language strings** — Setswana and Afrikaans into `config/i18n/supplied/<language>.json` (min `need` + `help` each; see `config/i18n/supplied/README.md`).

1. **§12.4 — a human dials the six crisis numbers.** Submission is 23 Sep.
2. **Re-dial list is now 7 numbers** (GBV row added). Two card numbers appear in no project doc — see `docs/gbv/G0-reconcile.md` §3.
2a. Three GBV decisions in ledger L16 (consent-gated pre-sort; "Nobody was notified" vs NODE A6; report control).
2b. Mock-up A2 copy promises "12 months" retention and "hosting is in South Africa" — constitution says retention is OPEN; decide whether the words stay.
3. Avatar art at ~96 px WebP (landing now downloads ~1 MB of avatar PNGs on first visit) (~3–5 KB each) — the supplied PNGs total ~500 KB, too heavy for the landing on prepaid data; no image tooling in the approved deps.
4. The three missing docs (§1a).

## Next build work (as of 2 Oct 2026)

**Where it stands.**
- **`build/st5` @ `8c95a56`** (pushed). CI run 36984205762 had every step green on all five browsers: Chromium 163, Firefox / WebKit / Pixel 7 / iPhone 15 150 each, 0 skipped.
- **Not merged:** pushes to `main` are blocked for the build agent.
- **`e3942a1`** (L82–L83, Alloy in CI) was pushed but had not published a CI result after about 90 minutes. Suspected cause: **GitHub Actions minutes**. The repository is private, and the five-browser matrix uses about 100 runner-minutes per push. The operator should check the Actions page.
- **Local commits not pushed:** `dc1735b` L84 (ASVS map), `f928864` L85 (Stryker), `3af6aea` L86 (Scorecard and provenance), `6d6ef0a` L87 (interaction latency).

**Waiting on the operator:**
1. Merge: fast-forward `main` to the last green SHA (`8c95a56`, or later once green).
2. Actions minutes:
   - check the usage;
   - decide whether the four extra browser jobs run on every push or only nightly / before a merge.
3. ASVS open items (ledger L84, `docs/standards/asvs-5.0-map.md`):
   - the recovery-vs-MFA decision (H5);
   - the idle-timeout length;
   - flood resistance for the ticket API;
   - `ADDRESS_HEADER` for Fly;
   - re-authentication for security changes.
4. Signed provenance (SLSA L2): GitHub Enterprise, or public Sigstore (a privacy decision).
5. The F-009 brief (`docs/proposals/crisis-ticket-retry.md`); the AI eval spend; the lawyer items; the earlier items below.

**Build next (no decision needed):**
- run the Alloy model in CI (first run pending);
- measure the six unmeasured mutation modules (weekly workflow);
- kill the surviving mutants in passkeys (41%) and MFA (62%) with Tier-1 tests;
- LINDDUN / STRIDE, OWASP LLM Top 10 2025 and the NIST AI 600-1 maps for the AI assistant (plan U7 remainder).

## Tooling notes for the next session

- Machine RAM is tight (7.6 GB, often <0.5 GB free): build with `NODE_OPTIONS=--max-old-space-size=768`; if Rolldown panics on allocation, free RAM and retry — it is not a code bug.
- Preview: `.claude/launch.json` here defines `mcsa-prod` (node build + `--env-file=.env`) and `mcsa-dev`.
- PDFs: no poppler; embedded JPEGs can be pulled straight from the PDF streams (DCTDecode).
- `/directory` sends `cache-control: max-age=3600` — after a rebuild, reload the preview with a query string or the browser shows the old page.
- Bash heredocs with quotes/backticks fail on this shell; write patch scripts to the scratchpad with the Write tool and run them with node.

## Ledger position

`BUILD_LEDGER.md` through **L75** (L53–L70 built on `build/st5`, merged to `main` on 1 Oct at `cf0768a`). L52 and earlier: every CI placeholder is filled.
