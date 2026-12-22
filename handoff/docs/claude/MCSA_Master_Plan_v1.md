# MCSA Master Plan v1 (build-facing), 31 Oct 2026

**What this is:** one plan built from the wave-1 build review (8 groups) and the wave-2 business review (2 groups). It tells Claude Code and the operator what to build, in what order, under which rules, and what still needs a person.
**Status:** Claude's proposal. **Not accepted:** no fresh reviewer has checked this plan and the register as whole documents (§13 item 5). **Nothing in it has been applied** to a project doc, a repo file or a laptop file. Applying anything needs the operator's go (§13).

> **Start here (are we done? No).**
> - **What Claude changed:** 35 decided (non-LOCKED) items; **all accepted 31 Oct**, not yet applied (§9). Nothing LOCKED was changed by Claude (§10).
> - **Ruled 31 Oct (operator, in chat; canonical "Safety rulings"):** five helplines dialled by a person, police and ambulance checked at their official source with source and date recorded; distress queue = pro rota + staff moderators (exposure limits) + admin break-glass; H5 stands; AWS free plan in Cape Town for **staging only**, synthetic data, after coverage is confirmed.
> - **Rounds 3–6, 31 Oct (canonical "Approvals rounds 3 to 6"):** C-69, C-67, F1-26, D-38, A1-32, A1-34, G1-57 and G2-16 ruled; caps set (Ask an expert 3 open, different pro types; grootman 3); `@anthropic-ai/sdk` stays, AI off; 29 Sep deps confirmed; research topic AI unparked for the demo (off-app, aggregates, synthetic). Still open: undo window (lawyer), the submitted track, MOI/SHA wording, TIA route, production hosting.
> - **§12.3 approvals 31 Oct:** gitleaks, Semgrep CE (local rules), repomix (no `.env`), `@types/pg`, drop the Stryker Vitest runner; skill copies (§11.1 item 12).
> - **Next step:** a fresh whole-document check of this plan and the register by a reviewer who did not write them, then your go (§13 items 4 and 5).
**Where the truth lives:** decisions: `claude/MCSA_CANONICAL_DECISIONS.md` (later dated entries win; superseded lines are not current). Code: repo branch `build/st5` at commit `b467b27` (commit taken from the review brief; the snapshot has no `.git`). Full text of every change: `MCSA_Revision_Register_v1.md` (same folder).

---

## 0. Limits and how this was made (read first)

### 0.1 How it was made
- **Review groups.** The brief for this step says 9 review groups. The files show **10 group reports**: 8 in wave 1 (A1 build instructions, A2 build state and audits, B safety/AI/security, C roles and features, D design/language/access, E tools and repos, F1 decisions and open questions, F2 evidence and research) and 2 in wave 2 (G1 competition and funding, G2 revenue, costs, legal and website). I could not reconcile "9" with the files, so this plan uses the files.
- **One verifier per group.** For every proposed change, a second reviewer re-checked the quote and the evidence and marked it verified, refuted or uncertain. Only verified changes are used as fact here. Refuted changes are not used. Uncertain ones are in the unconfirmed list (§11.3).
- **Counts** (recounted from the group inputs in `/home/claude/rev/w1in/*.json` and `w2_inputs.json`):

| Wave | Verified | Refuted | Uncertain |
|---|---|---|---|
| Wave 1 (8 groups) | 259 | 140 | 4 |
| Wave 2 (G1, G2) | 57 | 25 | 0 |

  Per-group counts are in the register's summary table.
- **Words used for status:** "adopted" means written into this plan and the register; "applied" is kept for a change actually made to a source doc, and none has been. (On 31 Oct the register's A1-33 status and its "Applied changes" columns were relabelled to match.) No source doc was changed. Apart from this plan and the register, the only file edited in place during the reviews was Claude's own working file `/home/claude/rev/MCSA_Toolchain_Harmonised_v1.md` (E register §6); it is not a project doc.
- **A safety filter stopped the first wave-1 write-up** (per the workflow brief). This one was assembled group by group, from each group's `*_plan.md` and `*_register.md` in `/home/claude/rev/w1parts/`.
- **Held in this step (safety correction).** The wave-2 final check required that the pilot gate says every crisis-card number is dialled by a person before launch, as the canonical record ("a human dials them before launch", line 61) and CLAUDE.md §12 item 4 ("a human dials them") require. Any proposal to treat the police and ambulance lines differently is an open decision for the operator, never applied. So three verified wave-1 changes are **held, not applied**: A1-06 (master prompt "never test-dial" rule), A2-08 (SESSION_STATE proposal) and the "(never test-dialled)" part of A1-33. They are listed in §10 and §11.w2 item 26 as touches=LOCKED flags. The same fix was made in §12.2, §12.3, §9.w2 and §11.w2 item 26.

### 0.2 What the reviewers did not fully read (by group)
Full lists are in each group's "Files not fully read" section in the register.
- **A1:** SESSION_STATE.md (head and tail only); BUILD_LEDGER.md (headings plus L88); package.json, Dockerfile, fly.toml and listings (for evidence only); the contents of the Visual System and Screen Design System docs (existence only). Not saved to the corpus, so a verifier should re-read them with project_read: the Master Prompt v2, Master Build Plan v1, Consolidation v1.
- **A2:** roster-proposed.json (keys and status only); `operator/OPERATOR_DECISIONS_2026-10-19.md` (first 80 lines and headings); `scripts/audit/` (6 of 22 files in full, the rest grepped); several migrations and server files (claim lines only).
- **B:** `src/lib/server/*` (only lines cited by claims); several config files and routes (targeted reads).
- **C:** `operator/SPEC_PROFESSIONAL_v1.md` (headings plus 7 strings); Fix Register (lines 1–90); Build Toolkit (grep); distress-review-outcomes proposal (first 40 lines); Master Prompt v2 (search snippets only); code spot checks. The Claude Docs "Screen & Journey Inventory v2" and "Ecosystem Map" were not read.
- **D:** Semi-final screens PDF (images; small print mostly not legible); seed data, directory, screens and design-canvas files (sampled); canonical file (by section plus grep); several tools (line ranges).
- **E:** repo CLAUDE.md (sections 0–1, 4, 6–13); canonical file (listed lines plus greps); tool sources (READMEs, hooks, licences, key lines).
- **F1:** the three `docs/converted/` copies (head and grep); `tools/gen-crisis-card.mjs` (lines 1–80 plus grep); convert-docs.mjs; Citation Verification (search hits); Screen Design System v2 and Build Toolkit (grep).
- **F2:** gen-crisis-card.mjs (lines 1–80 and size lines); Fix Register (lines 1–30 plus grep); research PDFs by OCR (3 pages checked against images); Engagement evidence and Staff Wellbeing docs (headings and grep).
- **G1 and G2:** see the register, section W2.4.
- **This assembly step:** I read all eight `*_plan.md` files, the current plan and register, and the E register's tail sections in full. I read the other `*_register.md` files by structure and at targeted blocks (A1-06, A1-33, A2-08, A2-12, C-13, F1-04), not every line. In the canonical corpus copy (895 lines) I read lines 1–30, 55–66, 110–116 and searched for the lines cited below. I recounted the server routes in the repo snapshot (38 `+server.ts` files, 10 `+page.svelte` files).

### 0.3 Confidence
- **High** on code, file and arithmetic facts that a verifier re-derived at source (grep, listing, script, recomputed sums).
- **Medium** on proposed wording and on Claude's suggested order inside each tier, which is judgement. The only operator rule on order is "crisis path first" (29 Oct).
- **Medium** on quoted current text from the Master Prompt v2, Master Build Plan v1 and Consolidation v1 (A1, for example A1-02, -04, -05, -07, -09, -19, -21): not saved to the corpus; whether a verifier re-read them with project_read is not recorded (§0.2).
- **Lower** where a group says so: the Node 22.20 threshold (A1, B, E: not checked against Node's notes); design judgements such as type sizes (D); the sadag.org labels and hours (F2: read through a page summary); anything in §11.3.

### 0.4 Conflicts between groups and how they were resolved
| # | Conflict | How it was resolved (evidence checked) |
|---|---|---|
| 1 | **Police and ambulance lines.** A1-06 rewrites the master prompt so those two lines are never test-dialled (a Claude-changed decision). A2-08 frames the same idea as a proposal only. F1 says it is an operator question. W2 item 26 had the plan check them against a published source meanwhile. | The canonical record wins: line 61 "a human dials them before launch"; line 114 (police and ambulance numbers) "still to be dialled by a human"; CLAUDE.md §12 item 4 "a human dials them". A2 records CLAUDE.md §2 "Crisis numbers are re-dialled by a human" as LOCKED. So A1-06, A2-08 and the A1-33 parenthetical are **held**; the question goes to the operator (§11.w2 item 26), touches=LOCKED. |
| 2 | **Who may open the distress queue.** A1-09: on-call rota only, remove admin "(break-glass only)" and moderator. C-13: on-call rota, admins "only by logged break-glass". B-39: only experts currently on call; "Admins have no clinical access". A2: narrowing refuted (15–17) because held anger and harm-at-home posts reach moderators through that queue today. | All agree on the target: canonical line 68 "Distress queue: the on-call rota only." Admin: canonical line 131 says the founders as admins have "no clinical access"; "break-glass" is not in the canonical file (searched), so admin break-glass is an operator question (§11.1). Moderators: canonical line 594 ("Moderator exposure: after a set number of distress items in a shift") may conflict with line 68, so the moderator removal waits on the operator. Order: operator rules, then a route for held anger and harm posts into the moderator queue (A2's verifier), then narrow the code, test-first. |
| 3 | **Build-tool decisions Claude changed.** The old plan stub (§9.w1) listed E-02, E-08, E-10 and E-37 with no verifier record. | The E register now has one: E-08 and E-04 are verified; E-02 and E-37 are refuted; E-10 is unconfirmed. §9 lists only E-04 and E-08. Fixed 31 Oct in the Toolchain doc: its §8b and decide-list item 7 now offer only E-08 and E-04; E-02 and E-37 sit under "refuted, needs rework" and E-10 under "unconfirmed". |
| 4 | **Route counts.** C's register row says "12 page routes and 39 API routes". F1-31 (verified) says 38 server routes. | My recount of the snapshot: 38 `+server.ts` files (36 under `api`) and 10 `+page.svelte` files. F1-31 is used. C's figure is a register-row note, not a verified change, and I could not reproduce it. |
| 5 | **The 29 Sep dependency approval.** A1-45 says ESLint, Prettier, svelte-check, `@types/node` and OpenTelemetry "were approved 29 Sep". | The approval is recorded in the Backend spec, a Claude-written record, and not in the canonical file (Toolchain review log, finding 16). Stated here as "recorded as approved 29 Sep in the Backend spec; operator to confirm". |
| 6 | **Where to fix generated copy.** A2-49: overrides in `wire.js`. D: converter seams and `config/copy-overrides.v0.json`. W2 item 21: the converter seam. | No real conflict. All three agree that generated files (`Phone.svelte`, `logic.js` output) are never hand-edited. The seam is chosen at build time. |
| 7 | **Toxiproxy.** A2-18: could later automate a database restart, after a §12.3 approval. E-08: install neither chaos-maker nor Toxiproxy now. | Consistent: neither is installed now. E-08 is the Claude-changed decision (§9); A2-18's "later, after approval" fits its "revisit for a named gap". |
| 8 | **SBOM scope.** E-24: the SBOM today covers runtime dependencies only (L73). B-25: generate it without `--omit dev`. | Not a conflict: E-24 is the current state, B-25 is the proposal. |

### 0.5 Terms and IDs
- **Change IDs:** A1-04 = `A1_build_instructions-04`; A2-25; B-24; C-13; D-27; E-36; F1-18; F2-01; G1-26; G2-20. Full text in the register.
- **LOCKED:** a canonical rule that is never changed, only flagged.
- **CLAUDE.md §12 stop:** a repo hard stop that needs the operator's written yes. §12.2: any deployment or paid/cloud resource. §12.3: any dependency outside the approved core. §12.4: crisis-number re-verification ("a human dials them"). §12.5: anything that would weaken a LOCKED item. §12.6: the grootman design stop. Not the same as this plan's §12.
- **Test-first and alone:** a crisis-path change is written as its own build loop, with its test written before the code (CLAUDE.md §7, LOCKED tiers).
- **Step-up items:** the six crisis-path fixes the operator put first on 29 Oct (§2.1).
- **Ledger Lnn:** an entry in the repo's `BUILD_LEDGER.md`; L88 (17 Oct) is the last.
- **Seam:** a non-generated place to change generated copy (`tools/convert-mockup.mjs`, `config/copy-overrides.v0.json`, `wire.js`).
- **Technical terms (plain explanations, Claude's own wording, not project decisions):**
  - **X25519MLKEM768:** a post-quantum way of setting up encrypted (TLS) connections, built to resist future quantum computers. The host's edge has to support it.
  - **HMAC:** a hash made with a secret key, so someone holding only the account list cannot recompute it (an unsalted md5 hash can be recomputed).
  - **SBOM:** a "software bill of materials", the list of every software part in the build.
  - **SLSA:** a scale (levels) for how well the build's origin is recorded; MCSA records Level 1.
  - **2^-32 vs 1/256:** the chance that a wrong row is mis-read as valid. 2^-32 is about one in 4.3 billion; 1/256 is one in 256.
  - **CDP throttling:** Playwright using the Chrome DevTools Protocol to slow the browser's connection on purpose in a test.

---

## 1. What MCSA is (quoted from the canonical record)

From `claude/MCSA_CANONICAL_DECISIONS.md` (corpus copy), quoted as written:

- "**Name:** Men's Conference SA (MCSA). Not \"ManCaveSA\"." (line 6)
- "**One line:** the brotherhood men choose, with a human safety net and a referral rail into care, on any phone, with or without data. The conferences are the heartbeat; the app is the year-round home between them." (line 7)
- "**Story beats:** Show up (brotherhood & growth) → Back-up (brothers have your back) → Step up (a human professional, even offline). Proof shown live: offline phone, attack demo, research console." (line 8; the 27 Oct entry adds Grow between Back-up and Step up; "research console" is a proposal in §9.w2, G1-57)
- "**\"AI never decides anything about a man in pain.** It works in the background (avatars, sorting, forecasting), always with a human in charge, and stays off until it's legally cleared.\"" (line 12)
- "**No AI, ML or classifier on the crisis path (LOCKED).**" (line 13)
- "**Demo:** synthetic data only; avatars pre-made; AI spend $0." (line 14)
- "**Crisis numbers:** never typed from memory; a human dials them before launch." (line 61)
- "## 29 Oct — G0: \"No barrier stands between a man and help\" (operator)" (line 857)
- "**Build order (operator, 29 Oct): crisis path first.**" (line 810)

---

## 2. Build plan and order

### 2.1 The order rule (operator)
Canonical line 810: "**Build order (operator, 29 Oct): crisis path first.** The 6 Step-up items are fixed first, each test-first and alone (crisis rule): DG1, queue order, F-009, shared rate limits with flood protection, run-once background jobs, booking times. Then the backend for crews, the Net, grootmen, Plans and Man Power (C7)." Then the experience items (Experience Excellence §8) [C-53].

Inside each tier below, the order is **Claude's suggestion** (severity first; structural changes alone). No operator decision sets it.

### 2.2 Tier 1: crisis path (each its own loop, test-first, alone)
**The six Step-up items:**
1. **DG1, duplicate check-in tickets.** Still possible at b467b27: `checkin.ts:25-37` saves and raises a ticket with no duplicate check [B-52].
2. **Queue order.** Not covered by the wave-1 or wave-2 verified changes; its spec and current state at b467b27 were not checked in this plan. Its source is canonical line 809 (Finding C8). Claude Code reads that finding and the spec it points to before the loop. Nothing is filled in here.
3. **F-009, the offline crisis ticket: A+B** (operator, 17 Oct, ledger L88) [A1-04, A2-45]. A is a bounded in-app retry. B keeps the ticket encrypted on the phone until there is signal, then sends it through the same queue, crisis first. Both use DG1's duplicate-proof `client_ref`. It runs before Offline Demo units U4 and U5. Before go-live the clinician sets the late-ticket maximum age and approves the three status lines (CLINICIAN-UNSIGNED today).
4. **Shared rate limits with flood protection.** Not covered by the wave-1 or wave-2 verified changes; its spec and current state at b467b27 were not checked in this plan. Its source is canonical line 809 (Finding C8). Related: B's register notes that the STPA hazard file lacks an "unauthenticated flood" entry (its fix, B-58, was refuted). Claude Code reads the source before the loop. Nothing is filled in here.
5. **Run-once background jobs:** each sweep inside one transaction with `pg_try_advisory_xact_lock`; never session-level locks through the pool [E-09]. The deletion purge spans two connections, so the lock sits on one connection's transaction.
6. **Booking times** (not built, canonical 809). When built, carry F2-24 and F2-25 (§9).

**Other crisis-path gaps the reviewers found** (Claude's suggested order; each its own loop):
7. **Tier-1 alert to on-call experts is missing** [B-24]. Today a Tier-1 "broadcast" is only a dashboard state. Add it as the first job of the B3 notification outbox, with a test that one ticket gives exactly one alert per on-call expert. Any push or SMS sender is a §12.3 stop [B-24, C-69]. B calls this the most serious gap in its group.
8. **Load-shedding must never drop the ticket check** [A2-25]. Tests first: GET `/api/me` and `/expert` are never shed at any lag; a consenting signed-in man's "I'm not safe" still raises a ticket while everything else is shed. Then exempt them: `/expert` in `NEVER_SHED`, and GET `/api/me` by an exact path match. `NEVER_SHED` only matches prefixes, so this needs a small change to `neverShed()` or a separate exact-match list; a prefix would also exempt `/api/me/export` and `/api/me/delete`. This is a Claude-changed decision (§9).
9. **Gameday "database stalls" scenario** [E-36]. A small Node `net` server that accepts and never answers (plus a reset-after-time variant). Pass: `/help` still loads with its numbers and the ticket API answers with the help pointer within its timeout. No new package.
10. **Distress queue access** [A1-09, B-39, C-13]. Today `src/routes/review/+page.server.ts:15` admits moderator, expert and admin. Target: the on-call professional rota only (canonical 68). Waits on the operator (conflict 2, §0.4) and on a route for held anger and harm-at-home posts into the moderator queue. Then narrow, test-first.
11. **Typed reason per distress item** [B-40]: asked once per item (25 Oct, Q44), sent in the request body, not the web address (today `?why=` at `review/+page.server.ts:19`); log the item id and account ref so it shows in his access log.
12. **Remove false lines the demo shows** [A2-49, G1-54]: "Your crisis numbers were re-checked. All current." (no number has been dialled), "Men's Conference SA NPC" (the entity is a (Pty) Ltd) and "all three languages" (there are five). Through a seam, never in the generated file.
13. **Honest card copy** [F1-23]: "the numbers always work" becomes "the numbers are always on screen" (zero-airtime use is untested; reaching a person needs signal and someone on the rota). The card line "Numbers checked 4 September 2026" also needs a fix, but every wording proposed for it was refuted (D, F1-19); it needs fresh, verified wording, as its own unit.
14. **GBV row provenance** [F1-18]. Today `tools/gen-crisis-card.mjs` reads the GBV number from the Master Decision Record conversion (superseded in part). Proposed: copy it once, by program and never typed, into `docs/extracted/overrides/crisis-lines.gbv.json` with `source`, `verifiedOn`, `verifiedBy`; `gbvLine()` fails loudly without provenance. An approved brief first. `verifiedOn`/`verifiedBy` record the operator's own 18 Sep check, never a value Claude fills in (canonical 356). The row stays "Not yet checked by phone". Until it lands, do not edit or delete `docs/converted/MCSA-Master-Decision-Record.md` [F1 register].
15. **Relabel the "SADAG WhatsApp" card row** [F2-01]. Its number matches what the repo's Loop3 note and sadag.org give as the Cipla Mental Health WhatsApp line (8AM–5PM, so not 24 hours, per the sadag.org home page as read by WebFetch on 30 Oct; the operator confirms before any label or hours change). Order: the operator checks label and hours on sadag.org; then one override entry ("name": "Cipla Mental Health WhatsApp (via SADAG)"; "via SADAG" unconfirmed); `match.href` copied in code, never typed; provenance only after the check; a second entry ("what": "Text instead of calling. Not 24 hours.") only after the hours are confirmed.
16. **PHQ-9 item 9, when the PHQ-9 is built** [C-04]: one fixed, clinician-signed rule sends any non-zero item 9 answer straight to the human crisis path. Never the word-list pre-sort, an AI or a score threshold. Tier-1 test: item 9 > 0 always gives the human route. The "offline included" part can pass only after F-009.

### 2.3 Tier 2: backend for crews, the Net, grootmen, Plans and Man Power
- **Nothing exists yet.** 38 server routes at b467b27, none for crews, the Net, grootmen, Plans or Man Power (Foundations C7 holds) [F1-31; conflict 4]. Every role feature in the specs is unbuilt [C register].
- **Do not build from the retired Man Power wallet parts** of the Simplicity Audit: "Redeem Man Power", BM-20 to BM-23, PF-03 to PF-05, "Get my code", the rand value, fixes B22, B24–B27, and the global fixes that merge the Man Power screens and add Undo to BM-23 [F1-39].
- **Screen & Journey Inventory v2 has 524 entries** (journey 2 has 46) and is updated before the build (operator, 29 Oct) [F1-03, F1-28, F1-44, A2-38].

### 2.4 Security hardening (not built yet)
- **The security brief is the only spec** for encryption and audit hardening (master prompt P1-03 = WP-1; P1-10/10b/10c = WP-3/4/5). None of WP-1 to WP-8 is built at b467b27: no audit pseudonym key, no field keys, no `seal(`, no `/official` route, no limits or key-rotation docs [A1-05, A1-23].
- **Encryption format: settle it before any v2 row is written** (permanent once rows exist): a 4-byte "MCS2" marker, associated data that binds purpose and row, a closed list of purposes. Mis-read chance 2^-32 instead of 1/256 [A1-05].
- **Still unfixed:** the raw actor id in the ticket audit (`triage.ts:56`) and in `posts.ts:129`; unsalted md5 hashes in the monitor view (`0011_monitor.sql:49, 51`), recomputable by anyone with the account list. Proposed fix: a keyed HMAC [B-42, B-64].
- **Monitor view write rights:** new migration `0024_monitor_view_readonly.sql`, alone, rollback = re-grant; `db-grants.mjs` flags any write right on a view over the audit log; regenerate the U4 report. A second wall: the audit table's own rules block writes today [A2-14].
- **Staff passkeys** are built beside the 6-digit code (L74). Before real users: required for pros and admins, plus a step-up check before decrypt, export and role change [B-37]. Staff recovery has no second factor yet (`identity.ts recoverWithCode`), by operator decision H5 [A1-44, A2-06] (LOCKED flag, §10).
- **Session rotation** largely done; regenerating recovery codes still ends no sessions (ASVS 7.4.3) [B-60].
- **Interaction Rules Audit code holes, still unfixed at b467b27:** no parent/rally/visibility check in `createPost`, and the reply notice is still sent; `dm_blocks` used only in `dm.ts`; `metIn` returns the room name; no `deleted_at = now()` anywhere; expert DM path at `dm.ts:66`; `minors: true` at `posts.ts:33` [C-31].
- **Verification routes** (`/verify`, `/api/verify/credentials/[id]`) allow moderator or admin. Narrow to admin only after the operator confirms and the admin role is staffed [C-19].
- **Migrations:** 0022 is taken (`0022_webauthn.sql`); the list ends at 0023; a new migration takes the next free number [A1-26, A1-42].

### 2.5 Audits, CI and repo clean-ups (small, not crisis path)
- `scripts/audit/run-all.mjs`: in CI a skipped audit is a failure; the summary prints "N of N audits PASS" from its own list [A2-12, A2-13].
- Append ledger entry L89 to correct L88's "audits 31/31" (run-all has 20 audits). Never edit L88 [A2-12].
- After your yes (§11.1 item 12), remove the unused `@stryker-mutator/vitest-runner` with `npm uninstall` and record it [E-33]. Fix the header of `tools/mutation-check.mjs` and run it weekly in `mutation.yml` [E-34].
- `scripts/audit/ci-pins.mjs`: every workflow `image:` pinned by `@sha256:`; every `curl … -o` followed by `sha256sum -c`; pin the three `postgres:16` lines in the same loop [E-29].
- New scanners, each only after its §12.3 yes: gitleaks (checksum-checked binary, `--redact`, allowlist for synthetic CI values) [E-03]; Semgrep CE (local rules, `--metrics=off`) [E-04].
- Design and language audits (D's suggested order): remove the A5 "Add a photo (optional)" button (breaks the LOCKED media rule; add a seam first) [D-27]; mark languages incomplete honestly (`gen-i18n.mjs` checks only 5 strings) [D-30]; glossary audit with a ratchet, then the word fixes [D-28]; "five languages", not "three" [D-29]; KwaZulu-Natal match without the hyphen, plus a test [D-39]; type in rem with a 13 px floor only after screenshot sign-off [D-08]; fill the spacing-map gaps [D-17].
- A deps-approved check that fails CI when package.json names a package missing from the register (adds no dependency) [A1-45].
- Add an audit that prints the provenance-column table count instead of quoting a number [E-27].

### 2.6 Offline demo
- U0, U1 and U2 are done (L88): a cold open with no signal shows the app on 29 of 29 member screens; `/help` unchanged. Everything else is not built [A2-39].
- Scope is the 29 member screens; staff screens say "needs signal" [A2-41, A2-42].
- U7 (recent posts kept on the phone, encrypted): approved 17 Oct, confirmed 25 Oct [A2-46].
- U9 (logo): also offer the neutral icon (24 Oct). Whether an installed web app can change its icon is not checked [A2-46].
- U11 (rehearsal): laptop to an Android phone over USB, then a cold open in airplane mode, plus a backup video. No deploy for Android; §12.2 applies to an iPhone, a tunnel or hosting [A2-43, A2-44].
- Then merge the Offline Demo Plan's units and rubric into Showcase Readiness v2 and leave a superseded notice (A2 register verdict; operator approval, §11.1).

### 2.7 The competition demo
- One perfect path per role (about 5 screens each, plus the help path), plus showing how MCSA handles failures and bounces back. Synthetic data only, avatars pre-made, AI spend $0. The backbone appears only on one "where this goes" slide [A1-14, A1-21, G1-05]. Full demo rules: §12.2.
- Not in the demo: credential OCR, the AI-drafted pro summary (roadmap, off until legally cleared) [B-12, B-32]; the moderator AI [G1-48, C-14].

### 2.8 Do not build as written
- Master-prompt units P2-12/P2-23, P2-21, P2-22, P2-32/P2-33/P2-35 (pep talks), P2-34, P2-44, P2-38/P2-39 in the demo set, Q7, Q62, Q66, and §N "deploy a demo instance" [A1-07].
- The moderation-assist code from L75 stays OFF behind `AI_MODE` [C-14, A2-21].
- `MCSA_Screen_Inventory_v1.md` (history; build from Inventory v2) [C-30].

### 2.9 No new build-order document yet
The drafts of Master Prompt v3 and Build Plan v3, and every pointer to them, were refuted (A1-01, -03, -11, -28, -36): the repo lacks the file, and 18 units would be dropped silently. Until a new draft passes review, Master Prompt v2 and Build Plan v2 stay in use with the verified fixes. A1-18's notice ends by naming Build Plan v3; drop or replace that sentence when applying.

### 2.10 Document updates (text only, one doc per block)
Full old and new text in the register. In short:
- **Operator-words items (A1-55, A2-23, A2-54, B-69, D-20, D-21, D-24, D-35, F1-32): only with his specific yes; added beside his text, never replacing it.** A general "go" does not cover them (§11.1 items 14 and 15; §13 item 4).
- **A1:** master prompt v2 (-02, -04, -05, -07, -09); Build Plan v2 (-13, -14, -15); Build & Platform Plan v1 notice (-18); Consolidation (-19, -21); security brief (-22, -23, -24); slow-network brief (-25); F-008 brief (-26, merged into the distress-outcomes proposal; do not retire it before its safeguards are in the proposal); Coherence Review (-27); CLAUDE.md (-29, -30, -33 with the correction in §0.1, -35, -37); HANDOVER (-39, -40); DEPLOY (-41, -42, -43); gate0 (-44, -45); proposals (-49 to -52, -54); audit plan status note (-55, operator words: only with his specific yes; added beside his text, never replacing it). **A1-06 is held** (§0.1).
- **A2:** SESSION_STATE (05, 06, 10; **08 held**); gap report (21); monitoring report (22); game-day and backup-restore runbooks (18, 19); config notes (26, 27); expert copy (28); Fix Register (35–38); Ecosystem Audit Plan (30, 31); per-tool "no model" line (23, operator words: only with his specific yes; added beside his text, never replacing it); Showcase Readiness (48, 49, 51–53; in 51 replace "See change 25" with a ledger or file reference); Offline Demo Plan (39–46); BENCHMARKS receipt line (54, operator words: only with his specific yes; added beside his text, never replacing it). Retire `operator/OPERATOR_SHOWCASE_v1.md` once v2 no longer links to it.
- **B:** AI Placement, NonLLM Register, AI Helper Proposals, Backend spec, Permission Layer, Staff Privilege Lessons, APS Lessons, Trust Optimisation, Research Programme, USSD spec (all 43 changes, touches none except -69, a pointer above `operator/OPERATOR_AI_v1.md`: operator words, only with his specific yes; added beside his text, never replacing it).
- **C:** Pro, Moderator and Grootman specs; Screen Inventory v1 notice; Interaction Rules Audit; Welcome; Show Me Around; Hospitality; Experience Excellence; Brotherhood Growth; and others (51 changes). Where a change replaces a recorded operator answer, keep the old line, mark it "superseded <date>", and add the new text beneath [C apply rule].
- **D:** one new `claude/MCSA_Design_System_v2.md` replacing three design docs (-02), plus token, copy, i18n and notice changes (23 in all; D-20, D-21, D-24 and D-35 are operator words: only with his specific yes; added beside his text, never replacing it). Records to correct with the build: `tokens.override.json` "method" (-04), supplied-translations README (-31).
- **E:** Build Toolkit rows (E-03, -04, -08, -09, -11, -13); Batch 2 (E-19); SOTA register (E-22 to -25); Intelligence Strategy (E-26, -27).
- **F1:** canonical file notes (03 to 08), notices (11, 12, 14, 15, 20), Weaknesses (22 to 26), Foundations (28 to 32; 32 is operator words: only with his specific yes; added beside his text, never replacing it), Engagement (34 to 38), Simplicity Audit (39 to 43), Foundations verdict (44).
- **F2:** canonical notes (-28, -36); Barriers Audit (-19 to -22, -26, -27; -24 and -25 only after your yes, §9); Citation Verification (-32, without the pointer to the refuted notice); Engagement evidence (-34); Consumer Context (-05, -07, -09, -11, -17; still stale elsewhere, §11.1).

---

## 3. Instructions for Claude Code (proposals for CLAUDE.md)

Proposals only. CLAUDE.md is not changed until the operator says yes.

**Which source wins**
- Add the canonical file `operator/OPERATOR_DECISIONS_2026-10-19.md` (byte-identical to the project canonical file) to the CLAUDE.md §1 order as item 3; later dated entries win; then the other `operator/` addenda; the Master Decision Record becomes rationale only [A1-29, A1-02]. The master prompt's 3–4 Oct DECISIONS block applies only where the canonical file says nothing [A1-02].
- The canonical file's title should say it was started 19 Oct with entries dated to 30 Oct [F1-04].
- Do not build from `MCSA_Screen_Inventory_v1.md`; v2 and the canonical file win [C-30]. In the Feature Walkthrough, only U3, U4, U17 and U13 were walked; the canonical file wins [C-66]. The Hilda Feedback doc is history; R4b.1 still stands [C-71].
- §1a "missing documents": all three exist in the project (since 4 Sep); the operator copies them into `/docs` [A1-30].
- The latest operator accessibility text is v3.5, kept in `operator/OPERATOR_ACCESSIBILITY_v1.md`; v3.4 is superseded; Block I exists only in v3.5 [D-19].
- Read the Journey Logic NODE lines and the Data-Lifecycle doc only with their corrected notices [F1-14, F1-15]. A 7th old `.docx` in the repo has no notice; treat it as superseded [F1-05, F1-20].

**Safety rules**
- **Crisis numbers: no change** to CLAUDE.md §2 or §12.4 until the operator rules on the police and ambulance lines (§11.w2 item 26). Every card line is dialled by a person before launch, as recorded [A2 §3; correction §0.1].
- Lines are referred to by name only; no digits in docs (Appendix 8) [A1-33].
- A build agent never opens, reads or prints `.env`; a human sets the secrets [A1-39].
- Crisis-line labels change only through `docs/extracted/overrides/crisis-lines.override.json` ("name" and "what" only); fill `source`, `verifiedOn`, `verifiedBy` only after a human check; copy any number or href in code, never type one [F2-01]. Treat the "SADAG WhatsApp" label as wrong until the operator checks it [F2-01, F2-32].
- No term is ever written from memory or translated into the crisis word list [B-10].
- The never-shed list includes GET `/api/me` (exact match) and `/expert`; any change to it is crisis-path work [A2-25].
- No write rights on views over the audit log [A2-14].
- Staff reason text goes in the request body, never the web address [B-40].
- Check the evidence before building a tool or card (canonical 336) [F2-26].

**Honest status words**
- Status words match the code: "Axis A built" and "reachability always unknown", not "Built"; ticket checks cover "every behaviour of the ticket state table within bounded scopes (up to 3 tickets, 2 experts, 12 steps)", never "proves for all cases" [B-01, B-02, B-18].
- Tag every adopted fix "(not built)", "(not written)" or "(not started)" until it exists [F2-20].
- Report the "N of N" line that `run-all` prints; never count PASS lines by hand [A2-12]. Skips are failures in CI [A2-13]. The ledger is append-only; a wrong entry is corrected by a new entry with a GUARD line [A2-12].
- Detector count is 16; `directory_decay` runs in the extraction tool, not the server monitor [B-03, B-14, A2-22].
- Never compare a 7-day figure with a day-30 benchmark; an OPEN target reads "set after the pilot baseline" [C-46, C-48, C-49].
- When citing code by file and line, say which commit [C-17]. References in docs point to ledger loops or file paths, never to review change ids [A2-51].
- Line references drift: the brief's `triage.ts:57` is now 56; `checkin.ts:24` is now 29 [A1-22].

**Build rules**
- Generated files are never hand-edited; changes go through seams and `config/copy-overrides.v0.json`; an empty string removes an element [D-08, D-27].
- Screen IDs come only from `docs/extracted/screen-index.json` [D-02].
- Background jobs that must run once use transaction-level advisory locks only [E-09].
- Fault testing uses what is installed (Playwright `route`, `setOffline`, CDP throttling; gameday) [E-08, E-36].
- Any scanner added to CI must redact secrets (CI pushes every log to the `ci-results` branch) [E-03]. CI images and downloads are pinned [E-29].
- repomix: pinned `npx` on the laptop; never `--no-gitignore`, `--no-security-check` or `--remote`; ignore `.env*`, `.certs/**`, `data/**`, `docs/consolidation/**`, `test-results/**`, `reports/**`; output to a scratch folder, never committed [E-13].
- A new sender (push or SMS) is a §12.3 stop [B-24, C-69].
- Touch targets: build to ≥ 48 dp (CLAUDE.md §9); axe's 24 px check is only the floor [C-44].
- Keep moderation-assist OFF; reopening needs the AI Helper Proposals doc and an operator decision [C-14].

**Copy rules**
- §5 consent screens follow the canonical decisions, not the A2/A2b mock-up: one consent screen with per-topic cards; 18+ before any content; Help before every gate; the account only when he posts, books or joins a crew; the s18 notice duties stay [A1-35].
- §9 autoplay: next-lesson autoplay only on Wi-Fi and not in battery saver; he can turn it on anywhere (canonical 25 Oct) [A1-37; the CLAUDE.md wording should add "unless he turns it on"].
- Privacy promises in copy name the safety exception (for example "unless they believe someone is in serious danger"); the lawyer words it; COPY-UNREVIEWED until then [A2-28].
- Use "the expert" or "they" for professionals; never "MCSA NPC"; never "AI moderation" [A2-28, A2-53].
- USSD: never "free" until zero-rating is contracted; never "private"; screen titles say "MCSA" only [B-53].

---

## 4. Toolchain

The detailed tool plan is `MCSA_Toolchain_Harmonised_v1.md` (Claude's proposal, not in the project, not accepted). Since 31 Oct its §8b and decide-list item 7 offer only E-08 and E-04 (§0.4 conflict 3).

**The Toolchain doc's decide list, item by item, with the same status as here:**
- Item 1 (svelte-check, `@types/node`): recorded as approved 29 Sep in the Backend spec; operator to confirm (§0.4 conflict 5). Item 2 (`@types/pg`): not approved; waiting for a yes.
- Item 3: gitleaks [E-03] and Semgrep CE [E-04] pending your yes. osv-scanner not offered yet: it rests on refuted E-05, corrected by Claude (E-DOC-01) with no verifier record; it needs a fresh verifier before the §12.3 ask.
- Item 4 (skill-file copies) and item 5 (Playwright CLI): not offered yet: they rest on refuted E-01 and E-07, corrected by Claude (E-DOC-02, E-DOC-03) with no verifier record; each needs a fresh verifier before the §12.3 ask.
- Item 6: repomix pending your yes [E-13]; impeccable not scanned from source, so it is scanned before the §12.3 ask.
- Item 7: E-08 and E-04 (§9). Item 8: remove the unused Stryker Vitest runner [E-33].
- The CI type check is not added until there is a recorded baseline for the 489-error backlog (below; §11.1 item 44).

**Resource Catalogue:** `claude/MCSA_Resource_Catalogue_v1.md` (30 Oct) follows the E-08 decision. If you accept E-08, its chaos-maker and Toxiproxy rows change from "Adopted" to "Not now (E-08)". It had no review verdict until 31 Oct (register W1.6).

**What the repo already has (use it first)** [E-08, E-11]
- Playwright (`@playwright/test` 1.63.0) runs 5 browser projects on 3 engines: Chromium, Firefox, WebKit, plus Pixel 7 and iPhone 15 emulation. WebKit cannot finish a page load while the network is blocked, so WebKit and the iPhone profile get only a cache-level offline proof [A2-40, G1-04]. Five network-fault specs exist.
- `tools/gameday.mjs` runs five fault drills on every CI build (L36, L47–L51) [A2-18].
- `scripts/audit/run-all.mjs` runs 20 audits; `e2e-skips` runs separately [A2-12].
- `config/monitor.v0.json`: 16 detectors [A2-22, B-03].
- The offline help card is 5,732 bytes at b467b27; the build fails above 50 KB or with any `<script>`; CI checks it again [E-11, D-24]. The toolkit's "a CI size check is worth adding" is out of date.
- Ticket checks: an Alloy model checked in CI (L83), a fast-check model test that drives the real code (L80), the STPA hazard trace (L82, 2 Oct) [B-02, B-13, B-59].
- SBOM, Scorecard and provenance: `npm sbom` emits CycloneDX 1.5 on every CI run, runtime dependencies only (L73); Scorecard and an unsigned SLSA Level 1 record (L86) [E-24]. Proposal: generate the SBOM without `--omit dev`, because that leaves out SvelteKit, Svelte and devalue (ASVS 15.1.2) [B-25]. Stay at SLSA Level 1 (Q86) [A1-15].
- Passkey library `@simplewebauthn/server` (approved 1 Oct) [B-37].
- `AI_MODE` is off by default; `live` refuses to start without the lawyer's signed attestation [A2-21].

**Proposed additions (each a §12.3 yes where it installs anything)**
- gitleaks: full history plus the folders `secret-scan.mjs` skips; `secret-scan.mjs` stays for its MCSA rule [E-03].
- Semgrep CE: generic per-file rules beside the 20 in-house audits; an audit moves to Semgrep only when the ratchet shows its regex missed something; check each rule file's licence first (unconfirmed) [E-04].
- Mutation testing: keep StrykerJS and `mutation-check.mjs`; after your yes (§11.1 item 12), drop the unused Vitest runner [E-33, E-34].
- New repo audits and tool fixes: `scripts/audit/glossary.mjs` [D-28]; `gen-i18n.mjs` completeness [D-30]; a seam in `convert-mockup.mjs` [D-27]; `extract-directory.mjs` KwaZulu-Natal match [D-39]; a 48 px touch-target audit [C-44]; one Playwright journey per role with the tour declined and with read-aloud on, plus a Help-reachability run from every tour stop (≤ 3 taps, offline) [C-43].
- Crisis-card tests check the 50 KB budget and zero scripts, never an exact byte count (proposal on operator words) [D-24].
- Chrome DevTools USB port forwarding (Android Chrome only) for the rehearsal: the phone opens the laptop's build at `http://localhost:<port>`, a secure context, so the service worker runs. No hosting, no cost, nothing exposed. Not yet tried on the operator's phone [A2-43, A2-44].
- Image tooling for smaller landing images is a §12.3 item [A2-10].

**Dependencies and versions**
- Dependency register in `gate0/01`: otplib (L41), `@simplewebauthn/*` (L74), `@anthropic-ai/sdk` (L75, AI off), fast-check and `@stryker-mutator/*` (L80/L85), Rive (24 Oct, not installed). ESLint, Prettier, svelte-check, `@types/node` and OpenTelemetry are recorded as approved 29 Sep in the Backend spec (operator to confirm, §0.4 conflict 5) and are not installed. node-pg-migrate approved, not used [A1-45].
- Node: proposed 22.20 or later, `"engines": { "node": ">=22.20" }` (today ">=20"), and a Dockerfile base pinned to a 22.x minor of at least 22.20 (today `node:22-bookworm-slim` floats). The 22.20 figure is not checked against Node's notes. It matters only where Node itself ends TLS [A1-40, A1-24, B-41].
- Migrations: the release command runs every file in `db/migrations` (0001 to 0023 at L88); handover-drift checks only HANDOVER.md's bash blocks [A1-42].
- CI has no type check; adding one would fail on the recorded 489-error backlog, so it needs a baseline first (no verified fix yet; §11.1).

**Hosting**
- No host chosen (19 Oct). No cash; Fly.io has no free tier; the demo runs from the laptop. A Fly config exists. Any deploy is a §12.2 stop [E-19, F1-24, A1-41].
- Whichever host is chosen must offer X25519MLKEM768 at its edge (on Fly, TLS ends at the edge proxy) [A1-24, B-41]. F1-24 recommends a South African region (a recommendation, not a decision).
- DEPLOY.md's Fly runbook is marked "not in use"; its AI bullet becomes "AI stays off" [A1-41, A1-43].
- Whether deployment is still authorised is open (§11.w2 item 25).

---

## 5. Safety, crisis path and AI boundary

**The help path**
- Help is reachable in 3 taps or fewer from the first screen, offline (LOCKED) and comes before any fork or gate; the one-tap 18+ confirmation comes before content, and Help can be reached before it [A1-35, F2-07].
- The crisis card is described as built: a paper page, each line a white row with a thin border, radius 14, at least 48 px tall, ink on white (16.30:1). Any change to the card is its own reviewed unit [D-11].
- Heaviest face: the help card first, with the numbers, his Net and "Breathe with me (2 min)". No AI writes anything after a check-in. His Net and his own safety plan (MCSA's own, not the Stanley-Brown template) sit below the numbers [F2-05, F2-17].
- His Net is his to trigger: only his own "Call my net" button sends it (17 Oct); no "Let your net know?" prompt [B-05].
- The numbers are always shown first. Honest fallback: no counsellor free → numbers. The tour must not promise "a person answers, every time" [C-42].
- Crisis help is never limited by sponsor session pools [F2-11].

**Crisis numbers**
- Seven card numbers are still unverified (the GBV row made it seven, L16). Per the canonical record, a human dials them before launch (line 61; CLAUDE.md §12 item 4) [A2-06]. **Whether the police and ambulance lines are treated differently is an open operator decision** (§11.w2 item 26; LOCKED flag §10). Until the operator rules, the record stands as written.
- The Cipla call-line label fix of 22 Sep is applied; its human re-dial is still pending [F2-32]. The number recorded as SADAG's own "Mental Health Line" was not found on the sadag.org home page on 30 Oct; re-check it before use [F2-32].
- The "SADAG WhatsApp" row is probably the Cipla Mental Health WhatsApp line, which is not 24 hours, per the sadag.org home page as read by WebFetch on 30 Oct; the operator confirms before any label or hours change [F2-01] (§2.2 item 15).
- The card's "Numbers checked 4 September 2026" was a web-directory cross-check, not a phone call; add it and "the numbers always work" to the Weaknesses C6 live-risk list [F1-22; G1-49].
- The Semi-final screens PDF gets a notice: history only, never a source for help copy or numbers (its A8 shows an old label and "Talk. 24 hours. Free.") [D-37].
- Lines and numbers in services cards (for example the drinking and drugs card, B11) are shown only after a human has dialled them [C-64, F2-20].

**Reaching a man and the queues**
- Ask-first notice (19 Oct): "Someone from MCSA would like to check in. Open to it?" Yes opens a private care thread; no means nothing more happens and the help card shows. His own "I'm not safe" opens the care thread at once. Replaces the five-choice menu and the old "pre-authorised check-in" [A1-13, B-29].
- Tier-1 alert gap: no on-call expert is alerted today [B-24] (§2.2 item 7). The LOCKED "Every on-call expert still gets the broadcast" depends on it (§10).
- Distress queue: on-call rota only (canonical 68); the code does not match yet [A1-09, B-35, B-39, C-13] (§0.4 conflict 2).
- "I'm worried about him" flags go to the on-call professional rota; a clinician does the check-in; staff moderators see only that a flag exists; worried flags are claimed like care requests [C-32, C-11].
- GBV disclosures reach a person only if he gave crisis-features consent; without it a post is never pre-sorted (`posts.ts:118`). The trust register may say "Backed" only for consenting men, and his wording must say so [B-44].
- Offline pre-sort is English only today: 9 distress terms and 6 per GBV category; isiXhosa and isiZulu NEEDS-SOURCE; none for Setswana and Afrikaans. Build the misspelling-proof matcher (approved, not built) over English first [B-10, B-49].
- Not built, so docs must not say "built": reachability (Axis B) is a column nothing writes; no code sets a ticket to "closed"; closing is decided (the claiming expert records an outcome; deletion hold capped at 30 days, placeholder, UNSIGNED); what "resolved" means is a clinician's call; STPA UCA-20 stays open [B-01, B-18, B-20, B-21, A2-27].
- Distress-outcome safeguards to carry over from the F-008 brief: consent re-checked at action time; a race test (two outcomes, one wins); a "legacy" value code never writes; an empty-directory test; outreach behind a default-off switch; a 1–72 h follow-up window [A1-26].
- Game-day additions: "claimed, then silent" (the lease returns the ticket and the backup roster is alerted) and "database restart under a running server" [A2-18]; "database stalls" [E-36].
- Staff alerting: narrowed 17 Oct to push first, SMS if still unclaimed; whether the voice call and operator escalation still stand is for the operator [C-69].
- Help without speech: build P1-29 (a text route to emergency services, numbers only from a verified primary source) together with the USSD spec (DRAFT) [A1-54].
- USSD: start screen drops "Free & private"; callback line "We keep it only until your request is closed"; draft until the lawyer and clinician sign [B-53, B-55].

**AI boundary**
- No AI, ML or classifier on the crisis path (LOCKED). Screening is a clinician-built word list that pre-sorts only. A repo-only risk plan that says AI may "only order a human-reviewed queue" gets a notice restating the lock [F1-20].
- The build has one AI part since 1 Oct (L75): a moderator helper for reported posts, off by decision (19 Oct: "Moderator AI: none for now"; AI spend $0), kept off the crisis path by `scripts/audit/ai-boundary.mjs`; `live` needs the lawyer's sign-off [A2-05, A2-21, A1-43, C-14]. Boundary when ever used: post text wrapped as untrusted data, output schema-checked and only a suggestion, pre-sort re-run at send time. Known gap: a post flagged under an older word-list version, or whose author has a worried flag, is not caught (AI Helper U5) [B-62].
- Off until legally cleared or an operator decision: credential OCR and OCR/AI pre-fill for verification (a person reads everything); the AI-drafted pro summary and `ai_signed_summaries`; AI drafting help for SMART templates; pep talks dropped [B-12, B-31, B-32, C-40, C-60, A1-07].
- Voice input is allowed everywhere (19 Oct); speech-to-text only transcribes and decides nothing. The phone's recogniser may send audio offshore (POPIA s72; possibly health information). **Proposed (canonical 19 Oct, not yet decided):** a one-line notice the first time he uses voice; typing and the numbers always work without it. Production must refuse cloud recognition. No speech code is built [B-15, A2-31, D-22].
- "I'd prefer a man" never applies on the crisis path or to "Talk to a human now"; the booking questions are never on the crisis path [F2-24, F2-25].
- Community partners (traditional healers, other spiritual and religious leaders) are labelled "Not a health professional" and are never on the crisis path [C-72, F2-21, A2-37].

**Data and privacy**
- Research outputs: automatic disclosure checks (cells under 10, rounding, secondary suppression, plus the 25 Oct dominance and zero checks and an overlapping-query guard), all logged [B-50]. Small-cell rule k = 10 [A2-52]; "cells under 10 suppressed" is canonical [E-26].
- Follow-over-time study trails use per-study tokens and are pseudonymous personal information, not de-identified (lawyer to confirm) [F1-15].
- No lifecycle is written yet for: journal entries sent to a pro, the one-time emergency location, the SMS reminder number, a per-ticket call-back number, goal picks that reveal health or faith, the USSD callback number (DRAFT), and what the monitor store holds [F1-15].
- Account deletion: one tap with a 7-day undo (value OPEN); the config's 30 days stays until the operator and lawyer set it [A2-26, F1-30]. Whether an identity re-confirm stays is for the operator [C-67].

---

## 6. Role experiences

**The man**
- Main menu: Majita · Better Man · Help · Settings · Profile [C-61, C-71]. Better Man has five parts: My plans · Tools · Journal · Courses · Pros (29 Oct) [C-61, F1-08]. A SMART goal is one kind of Plan. His grootman is pre-picked as co-signer, sharing pre-set to "ticks only". Journal backup is off by default and asked once [C-61].
- Onboarding: 18+ first, Help before every gate, the account only when needed [A1-35, F2-07].
- After a check-in: one screen, "You're one of N majita who checked in today", then "Want to talk about it?", offering his journal, his crew huddle or a pro first. Opt-in supportive messages come from a hand-written library, twice a week; he can stop them anytime [F2-05]. Encouragement lines can be switched off; the heavy check-in follow-up stays as part of the help path [F1-36].
- Journal: nobody else reads it unless he sends it. A pro in a care relationship may ask; he picks entries or parts, or declines at no cost; he is told first that the pro may need to act on serious risk (lawyer-checked); sessions never depend on sharing; grootmen can't ask. No AI, no research, no Man Power for entries [C-59, B-31].
- Man Power (opt-in): 10 for a confirmed real-life action (confirmed by the setter, a co-signer or an event code), 5 each for showing up, backing a brother and learning; at most 25 a day; self-approved goals earn none; only he sees it; it counts only toward his Fireside's challenges; never spent [C-58, A2-37, A1-27, G2-02]. Courses: "Finishing one unlocks nothing. It does earn Man Power." [A2-37]. Showing up counts after 15 minutes present [F1-34].
- Crews meet weekly in a crew huddle (same time, three opening questions) and work on a shared crew goal. Crew challenges have no winner and no Man Power; solo challenges are Plan templates; Fireside challenges are the only competition; the safety rules row (fitness, money, alcohol) stays [C-55, C-56, C-48, C-54].
- Coping tools: 1, 2 or 5 minutes, default 2; "How do you feel now?" (1–5) always asked after, Skip is one tap; Tools lists "Talk it through with a pro" [C-62, C-64].
- Goal picks "healthier body" and "closer to my faith/values" can reveal special personal information: a separate, explicit consent before saving or showing them (lawyer to confirm) [C-38, F2-09, A1-07].
- Sessions are free to him from a sponsor pool; he may enter a sponsor code; when a pool runs out he gets a waitlist and the free services directory; a started course is kept for him ("Finish what you start") [F2-11]. "I'd prefer a man" shows the honest wait and a one-tap "First pro available" [F2-24]. After his first booking, two optional questions on one skippable screen [F2-25].
- Recent posts and messages kept on the phone, encrypted [A2-46]. Stickers text-only until art arrives [A2-51, A1-15]. A neutral app icon is offered [A2-37, A2-46]. Account deletion: §5.

**Professionals (experts)**
- No open DMs from men to pros. A man reaches a pro by one "Ask an expert" question to a pro he picks (cap OPEN) or by a booking. A pro reaches a man only through the care thread opened by his yes (or at once by his own "I'm not safe"). Tasks and journal requests only in a care relationship (a booking, a care thread or a claimed case). No stickers [C-03, B-31, B-34].
- Expert copy: "Book a session and the expert confirms. What you tell an expert is private, unless they believe someone is in serious danger." The lawyer words the exception [A2-28]. `/expert` is never shed [A2-25].
- Sessions free to the man; pros paid per session, never per referral; plus an hourly on-call rate and a small fee per "Ask an expert" answer; rates set when funded; caseload cap set by the clinical lead [C-06, F1-25].
- On-call: a rota shift puts a pro on call; "End shift" takes him off and opens the summary; a shift can't end with unhanded cases; one typed reason per case; the distress queue asks once per item [C-11, A1-52, B-40]. Reviews the distress queue only while on the rota [A1-09, B-35].
- PHQ-9 and GAD-7 scored by rules, not AI; trends visible only to his treating pro, with his consent; a regulatory flag (UK MHRA counts trend monitoring as a clinical task) [C-10].
- Wellbeing (P13): monthly opt-in reflective round, an outside confidential support line, Flexes opt-in on team boards only, no single-session debriefs [C-11].
- Registration re-check: HPCSA iRegister or SACSSP, SANC for nurses, every 6 months (Q56) [C-52]. Verification: a person reads every document; no member-facing "new verified expert joined" announcement until the lawyer checks HPCSA Rule 3(2) [C-40]. The in-the-moment counsellor ask and the "Is this you?" check are one screen (clinician and lawyer to confirm) [A2-51].
- Passkeys to become required [B-37].

**Moderators**
- Two tiers, both paid and hired from outside (19 Oct): staff moderators (safety work) and room moderators (Fireside rules, pins, first-line removals). They join by an invite link from an admin after screening in hiring → notice and agree → role consents → customisation; the lawyer confirms the lawful basis for screening; Flexes opt-in per staff member [C-15, C-34, A1-51, F1-11].
- Fireside management: one screen, three tabs (rules, pins, auto-rules); one-room timeouts with a reason he sees (bans go to staff); auto-rules only shape or hold, never remove; staff assign a room moderator to new Firesides; moderators approve Fireside names (life-and-interest words, never diagnosis) [C-16].
- Held anger and harm-at-home posts jump to the front of the moderator queue; risk to others goes to the on-call professional (25 Oct) [A2-36, B-36, C-13]. No distress queue for moderators (pending the operator, §0.4 conflict 2). No moderator AI [A2-05, A2-53, C-14].
- Verification work goes to admins (the founders for now), not moderators [C-19].
- Stepping back: one tap with an undo window; claims hand over at once; a custom big-ups, a thank-you and a stats breakdown; supervision access for 30 days [C-39]. Wellbeing: 3-tap end-of-shift check-in, monthly opt-in reflective round, outside confidential support line, private moderators' room; career path moderator → senior → trainer [C-51, C-54].
- Typed reasons: moderators and admin `/verify` type one per queue per shift [A1-52].

**Grootmen**
- Paid, screened and trained; non-clinical tasks only. The coordinator (the founders for now; a paid coordinator once funded) sets a small cap per grootman (number OPEN; Q66's "3" superseded; config empty until set); the match note is pre-filled with the rules matched; waitlist when all are full [A1-49, C-26].
- Messaging opens once both agree to the match; either may start; no phone numbers exchanged; calls never recorded or transcribed. Voice calls come later, behind §12.2/§12.3 [C-22, A1-49].
- A supervisor reads a mentor thread only after a report or a safety concern, never routinely; the read is logged and the mentee told. Supervision check-ins are about his load and wellbeing [A1-49, A2-36, C-21].
- A report about a grootman pauses his whole grootman role while a person reviews; the coordinator re-pairs his mentees (safeguarding to confirm); these reports come first in the coordinator queue [C-24].
- Hand-off: a pre-filled, clinician-signed message he sends with one tap; afterwards he is told what happened and offered the reflective round and an outside support line never reported to managers [C-28].
- Cannot request journal entries [B-31]. Awards: "most likely to", one for every grootman, no winner [F1-12].
- Decided since 29 Sept, to gather into the Grootman spec and one §12.6 approval request: paid; five UI languages; non-clinical real-life tasks he may decline; co-signing goals; opt-in weekly check-in seeing only "started" and ticks; may pause or end a pairing after the coordinator hands the man over; no journal requests; pay-it-forward path shown once; "Rise by lifting others" goal; "most likely to" awards; Flexes team boards only [C-29]. It remains a §12.6 design stop [A1-49].

**Staff (all roles) and admins**
- ST1 to ST7 were approved 4 Oct. One shared "what the system watches about you" page for all roles, grootmen included. ST7: once the clinical lead's number is reached, the queue offers a 10-minute pause and routes new items to others if anyone else is on; never blocks a crisis item when nobody else is on [A1-50].
- Awards: course awards voted by men; pro awards staff-only (HPCSA); opt-in monthly huddle awards among men, everyone gets one [F1-12]. Flexes are team boards only, opt-in per staff member [F1-06, F1-38, F1-42].
- Admins: the founders for now, with no clinical access (canonical 131); the review queue code breaks this today [B-39].

**Help, partners and the people who love him**
- Community partners sit in Help [A2-36]; how traditional healers and other leaders are verified is still to research (not invented) [C-72, F2-21].
- A public page for the people who love him (no account, never reporting on him; B12, adopted, not written) [F1-29, F2-20].
- Foundations trace gains the 29 Oct features (Step up, Front door, Back-up, Grow and Feeders additions) [F1-29].

**Show me around (all roles)**
- Tour lines ask, not order (H17), still COPY-UNREVIEWED: men stop 2 "Would you like to pick one small step? You choose it; nobody grades it."; grootman stop 3 "You can set a real-life task here, non-clinical only. He chooses whether to accept it."; pro stop 2 is one merged line from C-41 and C-42: "You can claim a request here." plus the honest fallback, numbers shown first [C-41, C-42].
- Every top task works for a first-time man who skips the tour (R17) [C-43].

---

## 7. Design, language, voice and accessibility

**One design system**
- A new `claude/MCSA_Design_System_v2.md` replaces the Visual System, the Screen Design System and the Spacing System (ten sections, listed in D-02). The Spacing System gets a superseded notice, because canonical 27 Oct cites it [D-02].
- Colours: the operator's darkened browns of 23 Sep: muted #6C513E, line #80634A, accent #846241; recomputed on white 7.28, 5.52, 5.52. On the wash surface, line and accent fail (3.43) and carry no text there. Accent can carry white text (5.52:1) [D-05, D-15]. Card surface is paper #F0E8DE, as built; never #FBF7F2 (1.07:1 against white) [D-13]. Mood "low" follows the darkened line colour [D-04].
- Type: four sizes, 1.75 / 1.25 / 1 / 0.8125 rem (28 / 20 / 16 / 13 px), weights 400 and 600, 13 px the smallest; today `Phone.svelte` has 19 sizes and 20 uses below 12 px. Only after screenshot sign-off [D-08].
- Spacing map fills its gaps (bands 21–33, 34–54, 55–88, 89 up; negative margins and 1–3 px hairlines listed as layout); the relationship rule still wins [D-17].
- Touch targets ≥ 48 dp; the same fix in Experience Excellence M8 and Screen Inventory §0 [C-44].

**Words and names**
- Firesides (rooms), crew huddle, Grootman, Better Man, Help; Indaba talks inside Better Man → Courses [C-08, C-48, C-54, C-55, A1-15]. "replies" everywhere; DM header "Met in a Fireside" (no Fireside named); "Free to you" for free sessions; the avatar is "the avatar he described" [C-35, C-48, D-28].
- Every line asks rather than orders (H17), including the tour and USSD ("Please pick your province:", 72 characters; start screen title "MCSA" only, 87 characters; 160-character limit stands) [C-41, B-57, B-53].
- Avoid a price word on the booking screen: "First pro available", not "First pro free" [F2-24]. The two booking questions: "he answers both, or skips both with one tap" [F2-25].
- Boundaries register (Hospitality §3) gains: mood ring visibility (Net / crew / nobody; hidden by default); read receipts (two-way); reaction counts private/shown; Man Power on/off (keep paused or clear); encouragement and supportive messages off; journal/goals backup (off by default); striving chips audience; Flexes opt-in for staff [C-45].
- The UX advice audit's banner also marks as superseded: "streaks are back", crew vs crew, the brother's fund paid with Man Power, the lesson-autoplay guard rail, staff points (now Flexes), grootman awards [D-40].
- Simplicity rules: R7 (Undo instead of "Are you sure?") protective list adds study withdrawal, unblock and sending edit history to a pro; rows N37 and X-21 must follow [F1-40]. R3 (at most 3 choices, with a default) has two named exceptions: the five mood faces and PR-10's five outcomes [F1-41]. "No streaks": only "days you showed up" remains, a total that never breaks [F1-43]. Tap totals 160 → 104, or 155 → 101 without the retired Redeem task [F1-07].

**Languages**
- Five UI languages are decided; copy that says "three" is corrected (A2 consent note and S1 Language row; the A2 note is the POPIA notice, so the lawyer sees it) [D-29, A2-49]. Incomplete translations are shown honestly with coverage from the data [D-30]. The supplied-translations README allows the five a11y keys [D-31]. Setswana and Afrikaans strings come from named translators [A1-15].

**Voice and sign language**
- Fixed messages (help card, tour, key lines) are recorded by native speakers in all 5 languages (29 Oct), cached so the help card can be heard with no signal; long content uses the phone's own voices where available, labelled as such; phone voices vary and are unverified offline [B-08, B-51, A2-52]. A cached "Listen" link says the numbers are not yet checked [A2-37].
- No commercially usable isiZulu voice was found [B-08, D-21]. Open data exists for Afrikaans, Sesotho, Setswana and isiXhosa (OpenSLR 32, CC BY-SA 4.0, fetched by the D verifier) [D-21, proposal on operator words].
- The accessibility text says "No sign-language content", but SASL video for key flows, made with a Deaf-led partner and never auto-generated, was decided on 17 Oct (proposal on operator words; the sentence is printed twice) [D-20].
- Sticker alt text without a model: the exact phrase, its language tag and the research's sourced English gloss; a human spot-checks [D-35, proposal].
- Autoplay: next-lesson autoplay only on Wi-Fi and not in battery saver; he can turn it on anywhere (canonical 25 Oct) [A1-37; the CLAUDE.md wording should add "unless he turns it on"].
- Avatar: "Describe your avatar" replaces the SVG builder; live generation only after the lawyer's s72 check [A1-15]. A first visit downloads about 0.9 MB and takes about 5.5 s on Lighthouse 3G (L71); small pre-made images are a likely fix (an inference, not a decision) [A2-10].

**LOCKED design items:** see §10 (media rule; mood colours vs white + brown).

---

## 8. Evidence base

**Re-derived by verifiers (high confidence)**
- Lexicon red team (synthetic, `docs/demo/redteam-presort.md`): 44 of 91 positives caught across distress and three GBV categories (48%); distress alone 19 of 45; 0 of 9 misspelt and 0 of 16 SMS-style; 15 of 19 harmless posts falsely matched (too few for a rate) [A2-48].
- Monitoring: CI detects 8 of 8 injected net-health faults (L35); the 21 Sep "6 of 6" report is an old copy [A2-22].
- Offline: 29 of 29 member screens open from cold with no signal (L88) [A2-39].
- Load: measured on CI hardware only (L36), never a capacity claim; the final report says "not load-tested" [A2-06].
- Audit count: run-all has 20 audits, so "31/31" cannot be right; results not in question [A2-12].
- Inventory: 393 + 79 + 43 + 9 = 524 [F1-28]. Server routes: 38 at b467b27 [F1-31].
- Contrast ratios recomputed with the WCAG 2.1 formula; font sizes, spacing (858 rules, 40 values), live-copy hits and the UX audit's 104 rows recounted [D].
- `operator/OPERATOR_DECISIONS_2026-10-19.md` is byte-identical to the project canonical file [A1-02]. `crypto.ts` has no setAAD, MCS2 or `seal(` [A1-05]. REVIEWERS = moderator, expert, admin [A1-09]. The CLAUDE.md crisis digits match `crisis-lines.json` (checked by script, not printed) [A1-32, A1-33].
- Provenance column: 23 of 37 tables at b467b27 (the doc's "21 of 29" is stale) [E-27].
- ASVS 5.0.0 is dated May 2025; target Level 2 plus Level 3 on auth and the crisis path (ledger L84); mapped 2 Oct (272 rows: all Level 1 and 2 plus Level 3 for V6–V8); six rows spot-checked at b467b27; the map was not re-run [E-22, B-23, B-65].
- STPA hazard analysis: L82, 2 Oct [B-59]. Formal checks are bounded: up to 3 tickets, 2 experts, 12 steps [B-02].
- PostgreSQL 18.0 was released 25 Sept 2025 [E-25]. Passkeys for staff exist since L74 (1 Oct) [E-23].
- GBV G0 questions answered 22 Sep 2026, recorded in `config/gbv.v0.json` [B-66].
- Barriers research re-verified 30 Oct: SASH barriers paper (Bruwer et al. 2011): 4,315 adults, low perceived need 93%, substance-use OR 3.7, CAM-sector dropout 89%; Sedibeng: 64 respondents and "The scarcity of male healthcare professionals hinders open discussions."; Masemola: 13 = 68.4%; Engagement evidence 12/19 = 63.2%, 234/262 = 89.3% [F2 register]. SASH sample sizes differ by paper (4,315 Bruwer et al. 2011; 4,351 Herman et al. 2009, as cited) [F2-27].

**Use with care**
- Retention benchmark (Baumel 2019, as quoted in Experience Excellence §1): median 3.3% at day 30, 3.9% at day 15; best peer-support day-30 figure 8.9% (only 2 apps). Reference figures only; report a 7-day return separately [C-46, C-49].
- No single-session debriefs: canonical 26 Oct cites Cochrane and NICE NG116; the NICE page was not re-fetched; the canonical citation is to be marked secondary [C-11, F2-36].
- Fincham et al. 2023 author order is from a secondary page; check it on nature.com before public use [F2-34].
- HPCSA Rule 3(2) (no canvassing or touting) is the reason to hold back pro-joined announcements [C-40]. SANC, not HPCSA, registers nurses [C-52].
- The 0.37 F1 suicidality figure in AI Placement §0 is unconfirmed; do not quote it as a field-wide measure [B].
- Evidence still to check before building: "Is this normal?" cards (including idiom work in SA languages), the drinking and drugs card (B11), the page for the people who love him (B12), "I'd prefer a man" (B8); Seidler 2018 unread [F2-26].
- Staff-wellbeing evidence is done (26 Oct, `claude/MCSA_Evidence_Staff_Wellbeing_v1.md`) [F1-37].
- Research PDFs: SA Suicide Sentiments (keep as background; misleading file name); MSCA Secondary Market Research (a duplicate of it); MCSA Existing Solutions 1 (a print of the repo Loop3 .md; do not remove it from the project until the .md is uploaded); Retention and Data Collection PDFs (history and legal background; both carry superseded advice) [F2 register].

---

## 9. Decisions Claude changed

Each row changes a **decided, non-LOCKED** item. **All 35 accepted by the operator on 31 Oct** (in chat: A1 22, C + D 8, E 2, F2 + A2 3). None is applied to the repo yet. **How to undo any row:** put back the "Current text" shown under that ID in the register (a row-specific undo is given where the group recorded one). Trade-offs are Claude's analysis.

### 9.w1 Wave 1

**A1 build instructions (22 changed; A1-06 held)**
| ID | Old | New | Evidence | Trade-off |
|---|---|---|---|---|
| A1-02 | Decisions are only the `operator/` files and the DECISIONS block | Canonical first, then other `operator/` files, then the DECISIONS block where canonical is silent | Canonical header "this one wins"; clashes (§R pep talk, Q62) | September addenda rank above 3–4 Oct answers; no concrete conflict found |
| A1-04 | P1-01 Option A only | A+B on the DG1 `client_ref` | Canonical "F-009 A+B"; L88 | Changes Q4 "Option A: Approved"; adds an encrypted ticket on the phone; two clinician items open |
| A1-07 | §K units listed to build | A "superseded, do not build as written" list at the top | Matching canonical lines | P2-35 is superseded by the 25 Oct hand-written library, not the 19 Oct pep-talk line |
| A1-09 | P1-31 remove admin only | On-call rota only; remove admin and moderator | Canonical 19 Oct "on-call rota only" | Clashes with canonical 26 Oct "moderator exposure"; operator to confirm; "break-glass" is not in canonical (§0.4 conflict 2) |
| A1-13 | P2-06 five choices | Ask-first yes/no notice | Canonical 19 Oct "Reaching a man" | Five-choice menu goes; supersedes Q39 |
| A1-14 | Demo set of 13 units | One perfect path per role plus failure handling | Canonical 26 Oct | Listed units are no longer demo items |
| A1-15 | P4-13 avatar builder; P4-15 SLSA L2 | "Describe your avatar", text-only stickers, SLSA Level 1 | Canonical; Q86 | "L2 only after the GitHub Enterprise decision" is a reading of Q86; Q86's own words are safer |
| A1-18 | Build & Platform Plan header: deadline only | "Superseded for planning" plus stale parts | Six stores; no hosting; CLAUDE.md scope | Last sentence names refuted Build Plan v3; drop or replace it |
| A1-19 | Consolidation T70 "your answer pending" | "operator, 4 Oct: no blockchain" | Master prompt §D | None recorded |
| A1-21 | Part 5: three backbone primitives shown live | One path per role; backbone on one slide | Canonical 26 Oct; Coherence K9 | Backbone not demoed live |
| A1-24 | Security brief gated item 3 "ask Fly.io" | No host chosen; host must offer X25519MLKEM768; Node 22.20+ | Canonical "No paid hosting chosen"; toolkit | Node figure not re-verified |
| A1-26 | F-008 brief: own migration 0022 and outcome list | Retired and merged into the proposal; next free migration; safeguards carried | `0022_webauthn.sql`; master prompt P1-02 | Retiring it before the unconfirmed A1-48 lands could lose the safeguards |
| A1-27 | Coherence K4 "Milestones award Man Power" | Man Power counts only toward Fireside challenges | Canonical 29 Oct | None; the note is wordy |
| A1-29 | CLAUDE.md §1: Master Decision Record is item 3 | Canonical file is item 3; Record is rationale only | CLAUDE.md READ FIRST line | The cited SUPERSEDED notice is a project doc, not in the repo |
| A1-35 | CLAUDE.md §5 "exactly as mocked (A2/A2b)" | Per canonical (one consent screen, 18+ first, account only when needed) | §N; canonical 24 and 26 Oct | Screens no longer match the mock-up; legal duties kept |
| A1-37 | CLAUDE.md §9 "no autoplay" | Next-lesson autoplay on Wi-Fi, not in battery saver | Canonical 25 Oct | Stricter than the decision ("he can turn it on anywhere" left out); verifier suggests "unless he turns it on" |
| A1-41 | DEPLOY.md runbook as approved 23 Sep | "Not in use"; applies only if Fly is chosen | Canonical "No paid hosting chosen" | §12.2 applies afresh to any deployment |
| A1-43 | DEPLOY.md: set an AI key and `AI_MODE` synthetic | AI stays off | Canonical "Moderator AI: none for now"; $0 | No moderator-assistant demo |
| A1-49 | Grootman: hard cap 3; moderator can open threads; only the mentee opens | Cap OPEN; reads only after a report; grootman may message first | Canonical 19 and 24 Oct; Q67 | Config stays empty until the coordinator sets the cap |
| A1-50 | Staff trust screens "STOP for approval"; number empty | Approved 4 Oct; clinical lead sets the number; pause-and-route | Q60; canonical 26 Oct | The moderator tension from A1-09 applies |
| A1-51 | Staff notice decision 3: open question | Answered 26 Oct (invite link; Flexes opt-in) | Canonical 26 Oct | None recorded |
| A1-52 | Typed reason at every opening | The 25 Oct frequency rules | Canonical 25 Oct; Q44; Q50 | Fewer typed reasons; later opens still logged |

**Held, not applied:** A1-06 (master prompt P0-09 and Q8: "dial the card lines except Police and Ambulance; those are checked against their published source"). It contradicts canonical lines 61 and 114 and CLAUDE.md §12 item 4. It is a touches=LOCKED flag (§10) and an open operator decision (§11.w2 item 26).

**A2 build state and audits (1 changed)**
| ID | Old | New | Evidence | Trade-off | Undo |
|---|---|---|---|---|---|
| A2-25 | `NEVER_SHED` covers help card, crisis API, health, net telemetry, service worker, manifest; `/api/me` is shed | Add GET `/api/me` (Claude's addition, exact match) and `/expert` (carries out the 17 Oct decision, Showcase §8 Q13) | Showcase F16; L67; `config/load-shed.v0.json` everything_else prefix "/" | Sheds a little less under overload | Remove both entries and their tests in one loop (brings back the F16 risk) |

Touched, not changed: A2-08 (held, §10, §11.w2 item 26); A2-26 (the deletion value 30 stays; a note points to the 25 Oct "7-day undo (value OPEN)"). Related, not a decision: A2-44 changes the U11 gate to "none for an Android phone" (USB forwarding is not a deployment); undo by restoring the old U11 row.

**B safety, AI and security:** none. Small design details B added that no decision states (each can be dropped by leaving the phrase out): "labelled" phone-voice read-aloud [B-08]; a one-alert-per-expert test [B-24]; SBOM without `--omit dev` [B-25]; reason in the request body [B-40]; "only experts currently on call" [B-39]; a lawyer note on staff devices for passkeys and TOTP [B-67].

**C roles and features (3 changed; 2 flagged)**
| ID | Old | New | Evidence | Trade-off | Undo |
|---|---|---|---|---|---|
| C-14 | Moderator spec M10 "AI helper for moderators … sorts spam and scams; drafts replies; summarises long report threads" | "Moderator helper: rules only for now" (near-duplicate detection, room auto-filters that hold, never remove); L75 assistant stays OFF | Canonical 19 Oct "Moderator AI: none for now"; `env.ts:58` | More manual work per report; no AI cost or legal exposure | Restore the old M10 row; switching on still needs an operator decision |
| C-15 | "Paid or volunteer: not decided"; M1 lists volunteer and peer types | Two paid tiers hired from outside, invite link after screening; "volunteer / peer" removed; operator's 29 Sept "Who" bullet kept, marked superseded | Canonical 19 Oct "Two tiers, both paid…"; 26 Oct invite link | Higher running cost; Q-D3 open | Restore the old bullet and M1 types |
| C-19 | M9 verification for moderator or admin | Admins (the founders for now); code narrowing only after the operator confirms | Canonical "Admins for now: the founders…"; `+server.ts:12` | All verification load on the founders | Restore the old M9 row |

Flagged, not changed: **C-67** (U13 deletion and export re-confirm: "OPERATOR TO CONFIRM against 25 Oct 'one tap with a 7-day undo'"; recommendation re-confirm, then one tap, then the undo; undo: remove the flag); **C-69** (U3 staff alerting: note that it was narrowed 17 Oct to push + SMS; whether the voice call and operator escalation still stand is OPERATOR TO CONFIRM; undo: remove the note).

**D design, language and access (5 changed)**
| ID | Old | New | Evidence | Trade-off | Undo |
|---|---|---|---|---|---|
| D-02 | Three separate design docs, different screen numbers, two font rules | One `claude/MCSA_Design_System_v2.md`, ten sections | Canonical 24 Oct "one font family and type scale…"; the A6 clash | One-off writing work | Delete the new doc and the superseded notices (nothing is deleted) |
| D-05 | Muted #6F5340, line #8A6A50, accent #A67C52 | #6C513E, #80634A, #846241, recomputed ratios, footnote citing 23 Sep | `tokens.override.json` ratios | None recorded | Restore the three rows |
| D-08 | Four px sizes; code uses 19 | rem scale with a 13 px floor, through seams | 20 uses below 12 px (9, 10 and 11 px); accessibility v3.5 I4 | 15 px (75 uses) and 12 px (71 uses) merge; screenshot sign-off first | Revert the seam change and regenerate |
| D-13 | "Card surface #FBF7F2, every card, borderless" | Paper #F0E8DE, as built | 1.07:1 vs 1.21; #F0E8DE used 68 times | None in code | Restore the old row |
| D-28 | "Words", "room(s)", "funded by MCSA", A19 ring sentence; no glossary check | "replies", "Fireside(s)", "Free to you"; ring line dropped; glossary audit | Canonical names lines | Many seams; CI red without a ratchet; ring line is a judgement call | Remove the overrides and the audit |

**E tools and repos (2 changed)**
| ID | Old | New | Evidence | Trade-off | Undo |
|---|---|---|---|---|---|
| E-08 | Install chaos-maker (browser) and Toxiproxy (server–database) (canonical 29 Oct Build toolkit line) | Playwright's own fault tools; a gameday "database stalls" scenario with a ~30-line Node `net` proxy; install neither now | Five specs use Playwright tools; `@chaos-maker/core` 0.9.0 needs zod ^3.24.0 vs the app's zod 4.6.5; Toxiproxy's Node client is third-party; `load.mjs` zero-dependency precedent | Fewer fault types (no bandwidth limits, no randomised UI chaos) | Restore the toolkit row; ask for the §12.3 installs |
| E-04 | Semgrep CE with no limits on rules or usage reporting | Pinned, vendored local rules, `--metrics=off`; in-house audits stay the MCSA wall | Semgrep README on metrics and single-file scope; 20 audits | No registry packs at run time; rules kept by hand; each rule's licence checked (unconfirmed) | Restore the row (keep `--metrics=off` on its own if wanted) |

Not used: E-02 and E-37 (refuted), E-10 (unconfirmed). The Toolchain doc's §8b now lists them only under "refuted, needs rework" and "unconfirmed" (fixed 31 Oct).

**F1 decisions and open questions:** none changed. One proposal: **F1-26 "triage" wording** (the 17 Oct §18 L3 answer stands and unit P3-10 is retired; the Q93 intended-use statement, regulatory opinion and SAHPRA appendix stay; added as "Conflict to close", operator to confirm; undo: delete the sub-bullet). F1-28 and F1-36 add notes to the canonical file; the decisions stay the same.

**F2 evidence and research (2 changed)**
| ID | Old | New | Evidence | Trade-off | Undo |
|---|---|---|---|---|---|
| F2-24 | "I'd prefer a man": optional filter when booking or asking; never on the crisis path (29 Oct) | Plus the honest wait with a one-tap "First pro available"; never on "Talk to a human now" | Sedibeng quote; no verified male-share figure; canonical 465 | One more element; needs booking times (not built) | Delete the added sentences from Barriers Audit item 3 |
| F2-25 | G5 question asked at booking (canonical 780); "What nearly stopped you?" at first booking (874) | Both only after the first booking is confirmed, on one skippable screen; never on the crisis path | Canonical 780, 874, 857 (G0), 686 (R17) | Answers come after the booking | Restore the Barriers Audit G0 bullet; canonical 780 and 874 unchanged |

### 9.w2 Wave 2 (business side, 30 Oct)

**None changed in wave 2.** No decided business item was changed by Claude, and nothing LOCKED was changed. Two verified findings touch decided items and stay proposals for the operator:

| ID | Decided item | Proposal | Why it is not applied |
|---|---|---|---|
| G1-57 | Canonical "Story beats" line: "Proof shown live: offline phone, attack demo, research console." | Either drop "research console", or confirm a non-AI research console on synthetic data and add it to the build list. | The line is the operator's record. Evidence for the change: the research query AI is "parked until after the competition" (canonical, 27 Oct), and `src/routes` has no research route. The operator decides. |
| G2-16 | Live website copy, Grootman row: "You choose, and you can always ask for another." | "A trained older-brother mentor in your corner, matched with you by our team. You can always ask for another." | Matching is staff work (canonical: "the coordinator decides"), so the current line overclaims. But on 19 Oct the operator chose: "The other overclaims stay as written, by operator choice." Changing it would override that choice. |

The pilot gate in §12.3 is **not a changed decision**. It applies existing ones to the TIA budget: "An ethics committee approves before any study starts", "Live on-call starts only with a **named clinician** and **ethics approval**" (canonical, 19 Oct) and "Crisis numbers: never typed from memory; a human dials them before launch" (canonical line 61; CLAUDE.md §12 item 4). **Corrected 31 Oct (wave-2 final check):** the gate now says every crisis-card number is dialled by a person before launch. The earlier wording, which checked the police and ambulance lines against a published source instead, is withdrawn; treating those lines differently is an open operator decision (§11.w2 item 26), never applied. G1-26 and G2-20 are therefore touches=LOCKED (flag only: the gate restates the LOCKED re-dial rule and weakens nothing).

---

## 10. LOCKED items flagged

Nothing LOCKED was changed. Each item below is flagged for the operator.

1. **Crisis numbers are re-dialled by a human** (CLAUDE.md §2 LOCKED; stop point §12.4; canonical 61 and 114). Three verified changes would treat the police and ambulance lines differently and are **held**: A1-06 (master prompt P0-09 and Q8), A2-08 (SESSION_STATE proposal), and the "(never test-dialled)" part of A1-33 (Appendix 8; apply it with "(not yet dialled by a person)", a statement of fact, not a rule). The pilot gate (G1-26, G2-20) restates the rule for every line. The decision is the operator's: §11.w2 item 26. Note: the master prompt's P0-09 already says never to dial those two numbers while its Q8 says he dials all seven (A1 verifier); that conflict stays in the doc until the operator rules. The demo line "re-checked. All current." contradicts the rule and is removed [A2-49].
2. **No AI, ML or classifier on the crisis path** (canonical 13). Restated by A2-21, A2-23 and F1-20 (notice on the repo-only ManCaveSA risk plan, which says AI may order a human-reviewed queue). The triage PDF still describes a staged NLP phase; the notice proposed for it (B-70) was refuted for overstating the lock (a clinician keyword list that pre-sorts into the human queue is allowed), so no notice is ready. MOI 10.2(s) and SHA 7.2(q): new wording must keep the lock as written, with at most an explicit speech-to-text carve-out (§11.w2 item 18). C-04 (item 9 rule) strengthens the crisis path and touches nothing LOCKED.
3. **The help path needs no account, no data, no server; help reachable in 3 taps or fewer from the first screen, offline; Tier-1 test-first** (CLAUDE.md §2 and §7). A2-25, A2-45 and E-36 strengthen it, test-first and alone. The help card and its numbers are never switched off for anyone, including before the pilot gate is met [G1-26]. The website line "Help One tap from every screen" is not checked against the build (§11.w2 item 23).
4. **MFA on privileged, admin and on-call roles** (CLAUDE.md §2, LOCKED section). Recovery bypasses the second factor by operator decision H5 (L84) [A2-06, A1-44]. Claude's reading, not verified: this may sit against the LOCKED rule. The operator confirms H5 with the rule in view.
5. **"Every on-call expert still gets the broadcast"** (LOCKED). The missing Tier-1 alert [B-24] is how it would reach experts; consistent with the lock.
6. **"Any AI on men's data is opt-in, ethics-approved and lawyer-cleared"** (24 Oct). Quoted in the proposed pointer for `OPERATOR_AI_v1.md` [B-69].
7. **CLAUDE.md §2 "Crisis numbers" bullet** [A1-32]: proposal to say "that line is the Cipla Mental Health Helpline" without the digits, so the number lives only in `crisis-lines.json` (the digits match today, checked by script).
8. **CLAUDE.md §0 Scope** [A1-34]: is the scope now "the screens of record in Screen & Journey Inventory v2, with the A3 avatar builder replaced by 'Describe your avatar'"?
9. **Build & Platform Plan LOCKED passages** (1.1, 1.2, 1.4, the WhatsApp boundary and non-linkage, never-cut) stand [A1-18]. The WhatsApp/USSD "never linked to an app account" lock stays (E-30, which reworded it, was refuted).
10. **LOCKED media rule** (stickers, curated emoji and named reactions only) is broken in live copy by the A5 photo button; D-27 enforces it.
11. **Mood colours vs "white + brown only"** [D-38]: are the slate blue and two greens inside the avatar-system exception? Either way, mood is never shown by colour alone ("okay" #C4A484 is 2.34:1 on white, below 3:1).
12. **Honesty rules** (canonical 24 Oct): C-42 removes a tour line that promised "a person answers, every time"; this enforces the rule.
13. **Crisis-number labels** (F2): F2-01 changes a label only, through the override path; no number is touched.
14. **Refuted changes that came near LOCKED text** and must go to the operator when re-issued: F2-03 (restated the §2 crisis-number rule in §0), F2-35 (overstated the media rule), F2-02 (WhatsApp discovery-only).
15. **CLAUDE.md §7 testing tiers** list the crisis spine as Tier 1, so the gameday stall scenario [E-36] is built test-first and alone.

---

## 11. Open items

### 11.1 Wave 1 (needing people), merged and de-duplicated
**Operator: safety first**
1. **Police and ambulance lines** (touches=LOCKED): see §11.w2 item 26. A1-06, A2-08, part of A1-33 and the F1 conflict all wait on it.
2. **Distress queue:** canonical 68 ("on-call rota only") vs 594 ("Moderator exposure … distress items in a shift"): which one stands for moderators? Needed before P1-31 or ST7 is built [A1-09, A1-50, B-36, B-39, C-13]. Also: may admins open it by a logged break-glass (A1-09, C-13), given canonical 131 "no clinical access"? (§0.4 conflict 2.)
3. **Confirm H5** (recovery bypasses the second factor) against the LOCKED MFA rule [A2-06].
4. **Staff alerting:** do the automated voice call and operator escalation still stand after the 17 Oct narrowing? [C-69]
5. **Approve a brief** for the GBV-row provenance change and supply `verifiedOn`/`verifiedBy` from your own 18 Sep check; say whether the Loop3 name / 24-hour / toll-free cross-check stays [F1-18].
6. **Check the "Cipla Mental Health" WhatsApp label and hours** on sadag.org, and the "via SADAG" wording [F2-01]. The Cipla call line's human re-dial is pending since 22 Sep [F2-32].
7. **Ask-first notice:** does it cover distress-review items? (the A1-48 rewrite is unconfirmed) [A1].

**Operator: decisions and approvals**
8. Accept or undo every row in §9.w1 (35 changes), and rule on the flagged items C-67, C-69 and F1-26.
9. The 3–4 Oct DECISIONS block applies only where the canonical file is silent: confirm [A1-02].
10. LOCKED flags A1-32 and A1-34 (§10 items 7 and 8); the mood-colour question [D-38].
11. Whether `@anthropic-ai/sdk` stays a production dependency while moderator AI is "none for now" [A1-45]; confirm the 29 Sep dependency approval recorded in the Backend spec (§0.4 conflict 5).
12. **(31 Oct: gitleaks, Semgrep CE, repomix, `@types/pg`, the Stryker runner removal and the skill copies approved; still open: osv-scanner, Playwright CLI, impeccable, image tooling, any push or SMS sender.)** §12.3 approvals, one yes per tool: gitleaks [E-03]; Semgrep CE [E-04]; repomix [E-13]; `@types/pg` (Toolchain decide item 2; not in the 29 Sep approval); removing the unused `@stryker-mutator/vitest-runner` [E-33] (a removal, Claude's proposal: your yes); any push or SMS sender [B-24, C-69]; image tooling [A2-10]. The Toolchain doc's decide items 3 to 6, with their status: gitleaks and Semgrep CE pending your yes (verified basis E-03, E-04); osv-scanner not offered (rests on refuted E-05); skill-file copies not offered (rests on refuted E-01); Playwright CLI not offered (rests on refuted E-07); repomix pending your yes (verified basis E-13); impeccable not offered until it is scanned from source. The "not offered" items need a fresh verifier before the ask (§4).
13. Copy the three "missing" docs from the project into `/docs` [A1-30].
14. Approve a companion status note next to `operator/AUDIT_PLAN_v3.md` (the file itself is not edited) [A1-55]; the pointer above `operator/OPERATOR_AI_v1.md` [B-69].
15. Operator-words proposals: scope the per-tool "no model" line [A2-23]; a receipt line in BENCHMARKS v1.1 [A2-54]; sign language [D-20]; text-to-speech [D-21]; crisis-card size wording [D-24]; sticker alt text [D-35]; a possible rename of the v1 accessibility file [D-19]; the one-page story addition for G0 [F1-32].
16. Sign off the 13 px type floor on screenshots [D-08]; whether the cream and muted-on-brown colours are struck or added to `tokens.json` [D-13].
17. Try the USB rehearsal on your phone, and say whether the demo phone is Android or iPhone [A2-43, A2-44]; supply the logo source file and neutral icon art [A2-46]; approve merging the Offline Demo Plan into Showcase Readiness v2.
18. Choose a host when ready (a §12.2 decision; it must offer X25519MLKEM768; the backup-restore runbook waits on it) [A1-24, A1-41, A2-19, B-41, B-67].
19. Approve narrowing `/verify` to admin once the admin role is staffed [C-19]; one §12.6 approval request covering the grootman decisions [C-29].
20. Numbers still OPEN: "Ask an expert" cap [C-03]; grootman cap (with the coordinator) [A1-49, C-26]; the deletion undo window (7 days proposed) [F1-30, C-67]; moderator and pro pay, set when funded (Q-D3) [C-15, F1-25].
21. Decide the "another chance" rule [F2-19, F2-20]; whether the support line and reflective round stay open to a moderator after he steps back, and whether a registration re-check also runs "at once on any report" (both unsourced) [C-39, C-52].
22. Check whether L76–L88 were merged to `main` (`git log` on main) (unconfirmed A2-02).
23. A zero-rating contract before USSD can say "free" [B-53].

**Clinician and clinical lead**
24. F-009 late-ticket maximum age and the three status lines [A1-04, A2-45]; what "resolved" means [A2-27]; `claimLeaseSeconds` [A2-18]; the merged counsellor ask and "Is this you?" screen (with the lawyer) [A2-51].
25. Every triage value is CLINICIAN-UNSIGNED [B-01]; native-speaker, clinician-signed word lists for isiXhosa, isiZulu, Setswana and Afrikaans [B-10, B-49].
26. Sign the item 9 rule [C-04] and the grootman hand-off message [C-28]; set the pro caseload cap [C-06, C-11]; the ST7 per-shift number [A1-50]; the encouragement lines [F1-37]; course length for "Finish what you start" and the Working with men module [F2-11, F2-20].

**Lawyer**
27. s72 check before live avatar generation [A1-15]; sign-off before any `live` AI mode [A1-43, A2-21, B-62].
28. Privacy exception wording in expert copy [A2-28]; the journal-request warning [C-59]; the A2 POPIA consent note [D-29].
29. Voice input and offshore audio (POPIA s72) [A2-31, B-15]; cross-border backup and staff data once a host is chosen [A2-19, B-67]; how long the USSD callback number is kept (with the clinician) [B-55].
30. Deletion undo period (with the operator) [A2-26]; per-study tokens as pseudonymous personal information [F1-15].
31. Lawful basis for screening moderators [C-15]; separate consent for health and faith picks [C-38, F2-09]; HPCSA Rule 3(2) [C-40]; Booklet 10 and hybrid consultations [C-71]; minors in Consumer Context [F2-07].

**Others**
32. Regulatory adviser: PHQ-9/GAD-7 trend monitoring by a pro, with SAHPRA, before real use [C-10].
33. Safeguarding: pausing a reported grootman's whole role and re-pairing his mentees [C-24].
34. Translators and native speakers: named Setswana and Afrikaans translators [A1-15]; recordings of the fixed messages in all 5 languages [B-08, B-51]; a human spot-check of sticker alt text [D-35]; a Deaf-led SASL partner [D-20].
35. Operator, clinician and lawyer: what "youth help" contains (OPEN; no doc defines it) [F2-07].
36. Analytics design owner: does the build store any event server-side before an account exists? (decides whether "a man who only looks around leaves no trace" is true; uncertain F2-16) [F2].
37. Researcher: the evidence checks before building [F2-26]; Fincham author order [F2-34]; the NICE wording [F2-36]; how traditional healers and other leaders are verified [C-72].
38. Outside check: the Node 22.20 post-quantum threshold [A1-24, A1-40]; Web Push on installed PWAs and which library (a §12.3 question); NIST SP 800-63B-4 quotes; outside figures in the APS and NonLLM docs [B].

**Claude (re-drafts; the problem is confirmed, the proposed text was refuted)**
39. A new build-order document (Master Prompt v3 / Build Plan v3 refuted) [A1].
40. SESSION_STATE header, ledger position, "Next build work" and the §12.4 lines (A2-01, -03, -04, -07, -09, -11 refuted; -02 unconfirmed); moderator distress-queue runbook and code fixes (A2-15 to -17); gap-report status box (A2-20); Stryker report line (A2-24); Ecosystem plan status, CLAUDE.md attribution, avatar and Children's Act lines (A2-29, -32 to -34); Offline Demo log "31/31" (A2-47); Showcase §7 order (A2-50).
41. 23 refuted B changes; most urgent: the expert-alert wording (B-06), the STPA rows for the missing alert and duplicate tickets (B-58), the triage PDF notice (B-70), where the USSD callback number is stored (B-56).
42. 22 refuted C changes; most urgent: the repo `operator/SPEC_*` header pointer (C-73), the Welcome §7 onboarding flow (C-36), Experience Excellence M1 account timing keeping the check-in escalation (C-50).
43. The card line "Numbers checked 4 September 2026" and the false "All current" notification (`logic.js:330`) need fresh, verified wording [D 3b, F1-19]; crisis path, built alone.
44. E backlog: CI type check against the 489-error backlog (E-02, E-35); `ci-cancel-stuck` would force-cancel runs on other branches (E-32). (Done 31 Oct: the Toolchain doc's §8b and decide-list item 7 no longer offer E-02, E-10 or E-37, and its CI list waits for a baseline before any type check.) Still to do: a verified baseline or ratchet for the type check; fresh verifiers for the corrected osv-scanner, skill-copy and Playwright CLI rows (E-DOC-01 to 03). Run gitleaks once to see whether the allowlist is needed; measure the CI time the new steps add.
45. F1: record the 3–4 Oct DECISIONS block in canonical "Also in force" (F1-01, -09); notices that travel with `docs/converted/` and the CLAUDE.md pointer (F1-16, -17); the Master Decision Record notice (F1-13); Weaknesses status lines (F1-27); lifecycles for the seven data types with none [F1-15]; move Open Questions v2's lawyer and clinician lists (not yet checked against the Fix Register).
46. 17 refuted F2 changes; most urgent: the CLAUDE.md rule-1 tightening, naming both sources and going to the operator as LOCKED-adjacent (F2-03); the Loop3 banner (F2-02); the Consumer Context stopgap banner (F2-04; pep talks still mentioned in §6.2 step 7, §8 and §10); the mood-ring rewrite keeping "a mood tap alone is never treated as the highest tier" (F2-13); the GBV-hold question when he has declined consent (F2-18).

### 11.w2 Open items from the business review (wave 2, 30 Oct)

Owner in brackets. "Refuted" means a reviewer proposed a change, a verifier found an error in it, and it was not applied. The corrected wording is in the register's refuted list.

**Competition**
1. **What AI, if any, to show at Stage 3** (operator). Readiness item 7 asks for "integration across device, AI-enabled functionality, and secure workflow". Under current decisions there is nothing to show: pep talks dropped, moderator AI "none for now", designed AI "off until legally cleared", research query AI parked, demo AI spend $0. (G1-03)
2. **"Research console" in the story beats** (operator). See §9.w2, G1-57.
3. **Primary track** (operator; already OPEN in canonical, 19 Oct).
4. **The s4.7 one-entry answer, the shortlist and the Stage 3 format** (operator). No answer is recorded anywhere as of 30 Oct. The official site could not be checked (the fetch was blocked).
5. **Merge the Win Plan into the Competition Evaluation** (Claude, after redoing G1-06 to G1-10, which were all refuted; see the register).
6. **Code that the demo must not show, for the build list** (Claude, A/C build clusters): men can open DMs with verified experts (`src/lib/server/dm.ts:8`) against "No open DMs from men to pros" (19 Oct); a moderator AI exists in code (`AI_MODE=off`) against "Moderator AI: none for now" (19 Oct).

**Funding (TIA HEI Pre-Seed via CPUT)**
7. **Which budget draft CPUT/TIA holds** (operator, with CPUT). Not recorded in any doc.
8. **Four questions for Halimah Rabiu** (operator): does CPUT take a revised budget; does the 80/20 rule apply; is a contingency line counted as enabling; is founder personnel fundable.
9. **Which route for the ask** (operator): Route 1 (ask R785,410 or R821,006 and declare the breach), Route 2 (ask R1,000,000 and name the unallocated balance as contingency) or Route 3 (put real project activity back in; the operator names the work). Route 2 may conflict with the 22 Oct instruction as v6 paraphrases it ("rather than padding back to R1,000,000"); that line is v6's wording, not a quoted operator line, and the canonical file records nothing on TIA routes. The operator says whether a named contingency counts as padding. All three routes stay open until then. Ask items 7 and 8 first. (G1-28, reworded in the w2 review)
10. **A quote for pilot on-call cover** (operator): a registered clinician, and a paid moderator, on call for the pilot window. Unpriced. (G1-26)
11. **Spoken help in the budget** (Claude, then operator): v6 M2 still budgets Azure text-to-speech (R89), while the 29 Oct record says fixed messages are recorded by native speakers. The fix is coupled with the missing form text for Table 3 and 3.1a, and every total must be recomputed. (G1-25 and G1-27, both refuted as proposed)
12. **Manus and Mobbin against "can we find free alternatives to replace what is paid"** (operator). (G1-29, refuted as proposed: Mobbin dates from 30 Sept, not 22 Oct.)
13. **A notice for TIA draft v5** (Claude). G1-20 was refuted because it pointed at a v6 section that does not exist.
14. **Invention disclosure: two more fixes before filing** (Claude): the matching sentence (there is no automated matching today; experts are listed by handle and he picks) and the "not yet done" list. (G1-36, G1-34, both refuted as proposed.) Filing stays on hold while inventorship is OPEN.

**Running costs**
15. **Pick one hosting basis** (operator): the Running Costs doc prices two app machines at about $9.59 a month; TIA v6 prices hosting at $66.12 a month. Managed Postgres in Johannesburg is unchecked in both. (G2-06)
16. **People costs: rates and volumes** (operator, clinical lead). The model has rows but no numbers (§12.4). How staff are paid before money arrives is OPEN (Q-D3).
17. **Running costs of tools adopted on 29 Oct** (Claude). Native-speaker recordings are only partly costed: TIA v6 §E M2 budgets voice-overs (10 h × R205.58 = R2,056, estimate; languages not stated) and studio time (8 h × R1,600 = R12,800, Bigmouth Studios v3 rate) for isiXhosa and Setswana only, while en-ZA, zu-ZA and af-ZA sit on the Azure text-to-speech line (R89) that the 29 Oct record replaces (item 11). The owncast server and bandwidth, the relay server for huddle audio and the USSD layer: no cost doc lists them. (From G2-07, refuted only on how it quoted TIA v6; corrected in the w2 review.)

**Company and legal**
18. **LOCKED flag: crisis clause in MOI article 10.2(s) and SHA clause 7.2(q)** (operator and lawyer). Both say "no AI or machine learning is used in the crisis path", while voice input is allowed everywhere (19 Oct). Any new wording must keep the LOCKED rule ("No AI, ML or classifier on the crisis path") as written, with at most an explicit carve-out for speech-to-text that only transcribes his own words. (G2-22, G2-24, refuted because their wording narrowed the lock.)
19. **What "the Business" covers in the SHA (clause 1.1) and the Founders' IP Assignment (clause 1.2)** (lawyer): conferences, the podcast, courses, tickets and merch are revenue lines but fall outside the current definition. (G2-25)
20. **Founders' IP Assignment, Schedule 1 row 4 dates** (Claude): project `claude/` documents from 4 Sep 2026 (earliest `created_at` in the project listing: `claude/MCSA_Screen_Design_System_v2.md`, 2026-09-04); root project uploads from 1 Sep 2026 (`MCSA-Revenue-Strategy.docx` and others, 2026-09-01); `docs/consolidation/*` from 3 Oct (the G2-27 verifier's figure, not re-checked); still being written on 30 Oct. `created_at` is the upload date, which may be later than authorship. List them with dates on the signing day. (G2-27, refuted as proposed; the verifier's own "18 Sep" correction was also wrong.)
21. **The app's privacy notice** (Claude, build list): `src/lib/mockup/Phone.svelte:77` (a generated file) also names "Men's Conference SA NPC", says "three languages" and gives a contact address and domain no doc confirms. Fix at the converter seam with placeholders. (G2-29, refuted only for adding an unsourced "not yet registered" line.)

**Old business documents and the website**
22. **Corrected updates to three notices and one new notice** (Claude): the Revenue Strategy notice (G2-09), the Business Audit notice (G2-10, G2-11) and a notice for the revenue roadmap image (G2-13). All four were refuted as proposed; the corrected points are in the register.
23. **Website "Help One tap from every screen"** (Claude): not checked against the build. The LOCKED rule is help in 3 taps or fewer.

**Smaller re-proposals**
24. **Five low-weight competition-doc fixes refuted as proposed** (Claude): the SWOT weakness bullets (G1-14), the Competition Audit notice (G1-17), the Guidelines doc wording (G1-43, G1-44) and the honesty report header (G1-51). Each needs a corrected re-proposal; the verifier's corrections are in the register.

**Added by the w2 review (30 Oct)**
25. **Is deployment still authorised?** (operator). The repo's `BUILD_LEDGER.md` (L36, 23 Sep, line 431) records "**deployment approved** (§12.2 lifted for one Fly.io app + one Postgres in `jnb` ...)", and the honesty report's §7 heading repeats it. But the same report's item 1 says deployment is a hard stop "that was never lifted", and ledger line 240 (the earlier L19 entry, 22 Sep) says "no deployment (§12.2 never lifted)". Since 19 Oct the canonical record says "No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop". Until you confirm in writing, treat deployment as a CLAUDE.md §12 stop. G1-55's proposed heading is not to be applied as written (corrected wording: register, Review log (w2)).
26. **Police and ambulance lines: an open decision for the operator** (operator; safety; **touches=LOCKED**, flag only). **The record as it stands:** canonical line 61 "a human dials them before launch"; canonical line 114 (the police and ambulance numbers) "still to be dialled by a human"; CLAUDE.md §12 item 4 "a human dials them"; CLAUDE.md §2 lists the re-dial as LOCKED (A2). Until the operator rules, **every crisis-card line, the police and ambulance lines included, is dialled by a person before launch**, and the pilot gate (§12.3) says so. **The proposal on the table (not applied):** the 4 Oct master prompt P0-09 already says never to dial those two numbers; your audit plan U27 says "no test calls to" them; A1-06 and A2-08 propose checking them against a primary government source with no test call, because a test call can tie up an emergency line. Its trade-off: it would change how the LOCKED re-dial is done, so only you can make it, in writing (a CLAUDE.md §12.5 stop). The F1 changes that tried to settle it (F1-02, F1-21) were refuted. (Corrected 31 Oct by the wave-2 final check; the earlier wording, which had the plan check those two lines against a published source meanwhile, is withdrawn.)

### 11.3 Unconfirmed (not checked enough to use as fact)
- **The four uncertain wave-1 changes, not applied:** A1-48 (rewrite of the distress-review-outcomes proposal); A2-02 (whether L76–L88 were merged to `main`); E-10 (keep the Block M monitor now; OpenTelemetry only after hosting exists; "needs a collector" has no source); F2-16 (whether "a man who only looks around leaves no trace" is true).
- **Reviewer notes and clauses no verifier proved:** each group's "Unconfirmed" section in the register (W1). Examples: Node 22.20 enabling X25519MLKEM768 by default; repo counts in the Toolkit and Batch 2; the sadag.org labels and hours; SASH dropout (20% or 54%); every PDF figure not re-opened; the licence of any vendored Semgrep rule.
- **Wave 2:** register W2.4.

---

## 12. Business plan

### 12.0 Limits first
- **Nothing in a project doc or the repo was changed.** Every change below is a **proposal, not yet applied**. Lines that name a change ID say "to be ..." or "not yet done"; none of them describes the doc as it is today. Who applies them, and when, is in §12.8.
- **Only verified changes are stated as fact.** 57 changes were verified (37 competition and funding, 20 revenue, costs, legal and website): a second reviewer re-checked the quote and the evidence. The w2 review then found defects in the proposed text of eight of them (G1-21, G1-23, G1-26, G1-28, G1-49, G1-55, G2-14, G2-20); this plan uses the corrected wording, and the register's Review log (w2) gives it. **The wave-2 final check (31 Oct) corrected G1-26 and G2-20 again** (the pilot gate, §12.3); use the register's "Correction (31 Oct)" wording for those two. 25 changes were refuted and are not used as fact; they appear only as open items in §11.w2.
- **Not re-checked on the web:** every price (Fly.io, image models, Manus, Grok, Mobbin), the R16.4796 exchange rate, the official challenge site (the fetch was blocked), and every statute, regulation and court case in the legal drafts.
- **Not known:** which TIA budget draft was submitted, whether CPUT accepts a revised budget, and whether the 80/20 rule applies.
- **No money is in hand.** Nothing is deployed. The demo runs from the laptop.
- **Confidence:** high on the arithmetic (recomputed from each doc's own figures); high on code facts (searched in the repo). On quotes: high for TIA v6 and the Competition T&Cs doc (re-read with project_read in the w2 review), the Running Costs doc and every file saved in the corpus. **Medium** for quotes from the 13 of 16 project docs the G1 reviewers did not save to the corpus: they rest on reviewer transcription, and whether a verifier re-read them with project_read is not recorded. Medium on proposed wording, which is judgement.

**Terms used in this section:**
- **CLAUDE.md §12 stop:** see §0.5.
- **LOCKED:** a canonical rule that is never changed, only flagged; for example "No AI, ML or classifier on the crisis path", and help reachable in 3 taps or fewer from the first screen, offline.
- **Enabling / the 80/20 rule:** UNISA's version of the TIA framework puts at least 80% of the budget on project activities and at most 20% on enabling costs (legal, clinician, the AI governance workshop, tools and admin). CPUT has not confirmed that it applies (v6 §A).
- **M0–M4:** the TIA v6 milestones: M0 clinical, legal and ethics readiness; M1 technical and usability validation; M2 designs, languages and accessible content; M3 user validation (the micro-pilot); M4 enabling services.
- **s4.7:** the competition's one-entry rule ("Each Applicant may submit one (1) entry only"). The open question is whether MCSA's entry and the partner's entry are clear under it, given who the Applicant is on each (`claude/MCSA_Competition_TandCs_Verified_v1.md`).
- **Q-D3:** the Fix Register question on how the paid roles are funded "while there's no cash" (canonical, 19 Oct).
- **A/C build clusters:** the wave-1 review reports on build instructions (A1) and on roles and features (C).
- **Converter seam:** `tools/convert-mockup.mjs` generates `src/lib/mockup/Phone.svelte` (the file says "GENERATED ... do not edit"), so copy fixes go into the converter or its inputs, not the generated file.
- **Dominance and zero checks, overlapping-query guard:** automated checks on every research output (canonical, 25 Oct). The canonical line names them but does not define them.

### 12.1 How MCSA makes and spends money (decided)
All from the canonical decisions. Nothing here is new.
- **Who pays MCSA:** conferences; sponsored seats (employers, EAPs, medical schemes); grants and research; the video podcast; CSR funding.
- **What a man pays for:** only optional extras (premium courses, ebooks), conference tickets and merch. Extras show "Coming soon" until the payment route is decided (a CLAUDE.md §12 stop). Ticket pricing is OPEN.
- **Never paywalled:** help, crisis content, the Firesides, basic lessons.
- **Professional sessions:** free to him and paid by sponsors. Each sponsor sets a number of sessions per man per year (number OPEN). A sponsor code unlocks that sponsor's sessions. Men with no code use a general pool funded by CSR and grants. When a pool is empty he gets a waitlist and the free services directory. **Crisis help is never limited.**
- **Brother's fund:** paid for by sponsors and allocated by staff to a brother's ticket or course. A brother nominates him privately, or he asks privately. Nobody donates points.
- **No ads at all.** Sponsors appear only as "Paid by" credits on free sessions.
- **Man Power has no money value.** It only counts toward Fireside challenges. No spending, codes, discounts or rand value.
- **What sponsors and institutions get:** totals for groups of 10 or more; no breakdowns for small groups; the sponsor never learns who joined. Research outputs also get dominance and zero checks and an overlapping-query guard. **Men's data is never sold.**
- **Who MCSA pays:** pros (an hourly on-call rate, a small fee per "Ask an expert" answer, and per-session pay from the sponsor pool; never per referral; rates set when funded). Staff moderators, room moderators and grootmen are all paid. The founders coordinate grootmen for now; it becomes a paid role once funded.
- **One current business-model page (to be written; not yet done):** a new doc, `claude/MCSA_Business_Model_v1.md`, so a funder, the lawyer or Claude Code has one place to read. The verified G2-14 draft is built from the canonical lines above **plus one line that is not in the canonical file**: "The first intelligence product is the 'State of SA Men' report (Master Prompt Q73)", which comes from `CORRECTION_NOTICE_F7` line 8 ("The Master Prompt (Q73) puts the 'State of SA Men' report first"). Before the doc is written, its status line ("a summary of decided lines only ... Nothing here is new") is to say "decided lines from the canonical file, plus one line from CORRECTION_NOTICE_F7 (Q73)", and that line is to cite its source; or the line is dropped, or the operator adds it to the canonical file. (G2-14, corrected in the w2 review)
- **Old business documents:** `MCSA-Revenue-Strategy.docx`, `MCSA-Business-Audit.docx` and `MCSA-Risk-Mitigation-Action-Plan-v2.docx` are already retired behind their existing notices (kept as history). `MCSARevenueRoadmap 1.png` has no notice yet; its notice is open (§11.w2 item 22). The Risk plan notice is **to gain** five corrections (not yet done): no host chosen, no CDN assets in the build, the "Exist · Survive · Thrive · Dominate" name clash with the roadmap image, crisis screens in all five languages at launch after native review, and the build ledger replacing the "mega-prompt". (G2-12) The other notice updates are open (§11.w2 item 22).

### 12.2 Competition entry (2026 SA MedTech Innovation Challenge)
**Status (30 Oct):**
- Submitted by 25 Sep 2026, 23:59 SAST. Category A, TRL 4, applicant CPUT. **Primary track: OPEN.** The pitch treats Track 2 (AI-Enabled Care and Triage) and Track 3 (Secure Workflow and Referral) as equals. (G1-01, G1-05)
- No answer to the s4.7 one-entry question is recorded. Shortlist and Stage 3 format: not in any project record. (G1-05, G1-45)
- If MCSA wins: a representative attends Science Forum SA, 2–4 Dec 2026, at the CSIR ICC; written acceptance within 14 days, then documents within 14 days. (G1-05)
- Enquiries go to info@satechchallenge.co.za. The challenge is run by the CSIR and funded by the DSTI. (G1-16)

**The demo:**
- **Shape (decided 26 Oct):** one perfect path per role (about 5 screens each), plus the help path, plus how MCSA handles failures. (G1-05)
- **Run it from the laptop.** Any deployment, even for the demo, is a CLAUDE.md §12 stop (item 2: "Before any deployment or any paid/cloud resource creation") that needs the operator's written yes and a funding source. Whether the 23 Sep lift still stands is open (§11.w2 item 25). (G1-02)
- **The demo script must be cut.** It says "about 6 minutes", but its sections add up to 9 minutes 45 seconds. (G1-46)
- **There is no AI to show** under current decisions. Show the pre-made generated avatars, labelled as made by AI, and present the AI-free crisis path as a deliberate design. Whether to add any AI moment is the operator's call (§11.w2 item 1). (G1-03)
- **Do not show:** messaging an expert from a man's inbox, or the moderator AI. Both contradict 19 Oct decisions. (G1-47, G1-48)
- **Do not claim:** that the app is deployed, load-tested, penetration-tested or legally reviewed; that a call connects on an empty prepaid balance (not tested); that hosting is in South Africa (no host chosen); that data is deleted after 12 months (nothing does that yet); that "Men's Conference SA NPC" runs the app (the entity is a (Pty) Ltd); or that "Your crisis numbers were re-checked. All current." is true. (G1-50)
- **If asked about "Numbers checked 4 September 2026"** on the help card, say: "On 4 September the numbers were compared with SADAG's directory and findahelpline.com. None has been confirmed by phone yet, so we treat all seven as unconfirmed." Source: `claude/MCSA_Screen_Design_System_v2.md` line 12, "Crisis numbers were verified 4 Sep 2026 against SADAG's helpline directory and findahelpline.com". That was a web-directory cross-check, not a phone call; the repo's honesty report calls it unevidenced only because that doc is missing from the repo. Per the canonical record, every line is to be dialled by a person before launch; whether the police and ambulance lines are treated differently is an open operator decision (§11.w2 item 26). The card line itself needs a crisis-path copy fix as its own reviewed crisis unit; the wave-1 wordings proposed for it (D-14, D-25, F1-19) were all refuted, so it needs fresh, verified wording (§11.1 item 43). It is not changed here. (G1-49, corrected in the w2 review; the dial sentence and the D-25 pointer corrected 31 Oct)

**Facts to state the same way everywhere:**
- Tests run on **three browser engines (Chromium, Firefox, WebKit) in five set-ups**, two of them phone emulation. Not "five engines". (G1-04, G1-13, G1-52)
- **Six data stores:** operational, clinical, analytics, audit, channel and a metadata-only monitor. (G1-16, G1-31)
- **App code size:** 86.8 KB compressed JavaScript at ledger L22; re-measure before quoting. The help card is 5.6 KB raw, about 1.5 KB compressed. (G1-56)
- **Moderator AI:** exists in code, switched off (`AI_MODE=off`), not demoed, not claimed. (G1-53)
- **Hosting:** prepared for Fly.io Johannesburg, not deployed; since 19 Oct no paid host is chosen. The honesty report contradicts itself on whether §12.2 was ever lifted (§11.w2 item 25); treat deployment as a CLAUDE.md §12 stop until the operator confirms in writing. (G1-55, corrected in the w2 review)
- **Known false lines still in the app**, to be listed in the honesty report until fixed (G1-54; not yet listed): the "NPC" privacy notice, the "re-checked. All current." notification, and expert DMs against the 19 Oct decision. (G1-54)

**Competition documents:**
- `claude/MCSA_Competition_Evaluation_v1.md` is **to become** the one live competition doc, with the status block above (not yet done). The Win Plan is to merge into it once its fixes are redone (§11.w2 item 5).
- The Strategic Entry Brief and the Competition Audit are already retired behind their existing notices. The Brief's notice is **to gain** five corrections (not yet done): the canonical AI line, six stores, hosting not chosen, the enquiries route, the deadline passed. (G1-16)
- Smaller fixes, all to be applied (not yet done): the SWOT's browser line (G1-13); a dated status line in the T&Cs doc (G1-45); two AI lessons in the Arc fact-check to be marked as switched off (G1-41, G1-42).

### 12.3 Funding: TIA HEI Pre-Seed through CPUT
**Status:**
- The call closed on 1 Oct 2026. The application went in before draft v4.1 existed. **Which draft was submitted is not recorded.** Draft v3 (in `claude/MCSA_TIA_PreSeed_Money_Draft_v1.md`, R652,394) may be the one CPUT/TIA holds, so that file is kept unchanged. Confirm with CPUT before quoting any figure to TIA. (G1-18.)
- No reply from CPUT/TIA is recorded.

**Current internal budget: draft v6 (22 Oct).** Arithmetic recomputed and exact.
- **R785,410** with Manus Standard, or **R821,006** with Manus Extended. The only difference is the Manus line.
- **The 80/20 rule breaks** at both honest asks (24.4% and 27.7% enabling, if CPUT applies UNISA's rule; enabling is R191,495 with Standard and R227,091 with Extended, v6 §A).
- **The smallest ask that stays inside 20% is 5 × enabling, so it depends on whether CPUT accepts moving Manus and the image API into project activity** (§11.w2 item 8):
  - **If CPUT accepts the move** (enabling R182,019 for either tier): at least **R910,095** (v6 §A). At the honest asks the move alone still leaves 23.2% and 22.2%.
  - **If not:** at least **R957,475** with Standard (5 × R191,495). With Extended it is **R1,135,455** (5 × R227,091), above the R1,000,000 ceiling, so Extended cannot get inside 20% without the move.
  - These thresholds assume the added money is project activity (Route 3), so enabling does not grow. Whether a contingency line counts as enabling is a CPUT question (§11.w2 item 8). (Corrected in the w2 review; recomputed from v6 §A's enabling totals.)
- **Personnel is 50.2% (Standard) or 48.0% (Extended)** of the ask. UNISA lists "investigators on the project" as not fundable; CPUT's own rules have not been seen.
- **Routes:** Route 1 asks the honest total and declares the breach. Route 3 puts real project activity back in (v6's recommendation). Route 2 asks the full R1,000,000 and names the unallocated balance as contingency (R214,590 with Standard, R178,994 with Extended; v6 §C and §D). Route 2 may conflict with the 22 Oct instruction as v6 paraphrases it ("list the contingency honestly after recalculation rather than padding back to R1,000,000"). That line is v6's own wording, not a quoted operator line, and v6 itself lists Route 2 among "three honest routes". The operator says whether a named contingency counts as padding; until then Route 2 stays a live option. (G1-28, reworded in the w2 review; touches=operator_words as an interpretation only, nothing rewritten)

**Safety gate before the pilot (M3)** (corrected 31 Oct by the wave-2 final check):
- **The pilot (M3) does not start, and no real man takes part in it, until all of these are true:** **ethics-committee approval received** (not just applied for); **a named clinician on the on-call rota** for the whole pilot window; **every crisis-card number dialled by a person before launch, every line included** (canonical line 61: "a human dials them before launch"; CLAUDE.md §12 item 4: "a human dials them"); and the clinical rules signed and legal opinions received (v4's real-user gate, as `CORRECTION_NOTICE_F13` quotes it).
- **Any proposal to treat the police and ambulance lines differently is an open decision for the operator** (§11.w2 item 26, touches=LOCKED flag). It is not applied, and the gate above does not change unless the operator rules in writing.
- **The help card and its numbers are never switched off for anyone** (LOCKED: help reachable in 3 taps or fewer from the first screen, offline). Until the gate is met, testers use synthetic accounts, and "I'm not safe" shows the real numbers and a clearly labelled demo ticket (canonical, hallway test).
- The same wording is to be used in the G1-26 text for v6 and in the G2-20 F13-notice row (register, "Correction (31 Oct)"). (G1-26, G2-20; **touches=LOCKED** as a flag only: the gate restates the LOCKED re-dial rule and weakens nothing)
- **Pilot on-call cover is not in the budget.** Paying a clinician (and a moderator) to be on call is real project activity, so it is a strong Route 3 candidate. It needs a quote. (G1-26)

**Wording fixes in v6 (to be applied; not yet done):** $0.067 (Gemini 3.1 Flash Image, Google's own page) is near the top of the listed 1K prices, not "the dearest": FLUX.2 [max] ($0.07, BFL help page, the same source v6 calls credible for FLUX.2 [klein]) and gpt-image-1.5 High ($0.133, on a page that labels the model deprecated) cost more. Nano Banana 2.1 is half the budgeted rate, and a quarter in batch mode, not "a third". (G1-21 to G1-24; the G1-21 and G1-23 wording "at the top of the well-sourced options" is corrected in the w2 review)

**Superseded drafts:** v4 is to get its own notice pointing to v6 (G1-19; not yet done). v5 still needs one (§11.w2 item 13).

**Invention disclosure (filing on hold while inventorship is OPEN):**
- Corrections to make before anyone files (not yet done): **six** data stores, not five (G1-31); a **design** for hosting in South Africa, not yet deployed (G1-32); the help card opens with no data, but whether a call connects on an empty balance is untested (G1-33); the WhatsApp channel is not built, only its store (G1-37); men never pay for help, sessions or the core app, while optional extras may be paid (G1-38); "in their public material we found none" instead of an absolute "none" about competitors (G1-39); a dated status line (G1-40).
- **"Who did what" is to be marked ON HOLD** (not yet done) until the operator settles inventorship with the partner. The existing text stays as the operator's draft only. (G1-35)

### 12.4 Running costs
**Technology, at 1,000 men, as decided today** (prices from the doc's own table, fetched 19 Oct, not re-checked): (G2-01)
- **About $20 a month** with a self-run database ($9.59 app machines + $10.21 database + $0.60 data out = $20.40).
- **About $48 a month or more** with Fly Managed Postgres ($9.59 + $38 + $0.60 = $48.19).
- Add SMS reminders if used (about R252 a month excluding VAT) and the one-off avatar cost.
- Not included because they are off: the moderator AI (about $5 if ever switched on) and Laya ($8.71–$16.51, roadmap only).
- The old "$25–$60" range matched no combination of the doc's own lines.

**Two hosting bases disagree.** The Running Costs doc prices two small app machines ($9.59); TIA v6 prices $66.12 a month (two app machines at $12.66 each, Managed Postgres Basic at $38 and 10 GB storage at $2.80). Pick one before either figure leaves the team. (G2-06)

**AI lines cost $0 now.** Course-outline drafting for pros is off until legally cleared; it would cost cents if ever switched on. (G2-04)

**Avatars (one-off per new man):** options priced in TIA v6, not re-checked: Gemini Nano Banana 2.1 at $0.0336 each (about $74 for 2,200 men) or $0.0168 in batch (about $37); FLUX.2 [klein] 4B at $0.014 (about $31). The gpt-image-1 retirement date (23 Oct 2026) has passed. (G2-05)

**Man Power costs $0.** It is opt-in, earned for four kinds of action (10 for a confirmed real-life action, 5 each for showing up, backing a brother and learning; at most 25 a day), and only counts toward Fireside challenges. With nothing to redeem, the Consumer Protection Act s35 loyalty rules may not apply; the lawyer confirms. The Running Costs doc's old earn-and-spend rules are to be replaced with these (not yet done). (G2-02, G2-03)

**People are the main cost, and no model exists yet.** No rates are set (set when funded) and no volumes are guessed (targets come after the pilot baseline). The model's rows: (G2-08)

| Role | How paid (decided) | What drives the volume | Guard (owner) |
|---|---|---|---|
| Pros | hourly on-call rate + small fee per "Ask an expert" answer + per-session pay from the sponsor pool; never per referral | rota hours; answers; sessions per man per year (OPEN) | caseload cap (clinical lead) |
| Staff moderators | paid, hired from outside | reports and distress items | soft cap with an offered pause (clinical lead) |
| Room moderators | paid, hired from outside | number of Firesides | — |
| Grootmen | paid | pairings | caseload cap (coordinator; number OPEN) |
| Grootman coordinator | the founders now; paid once funded | pairings; reports about grootmen | — |
| Outside confidential staff support line | — | staff headcount | — |
| Clinician sign-offs, lawyer, pen test, native-speaker review | fees | one-off and periodic | TIA v6 lines are estimates; no pen-test quote |

How these roles are paid before money arrives is OPEN (Q-D3).

### 12.5 Company and legal documents
**Where things stand (canonical):** the company is a (Pty) Ltd; its name and number are blank and are never invented. The lawyer comes after the competition. There is no CPUT agreement yet (IP under public funding, prize split, licence back). Inventorship is OPEN.

**All legal documents are drafts, not legal advice.** Their statute, regulation and case-law statements were not re-checked in this review.

- **MOI: TO RELABEL (not yet done; the doc still says "signing copy version 1", corpus copy line 5)** from "signing copy" to "draft", with a header: DRAFT, not legal advice; do not sign on its own; adopt only with the Shareholders' Agreement, after a South African attorney reviews both; fill every blank first. Safety item: first in §12.8. (G2-21)
- **Shareholders' Agreement:** the plain-language summary is **to be corrected** (not yet done). Only the 40% holder appoints a director directly; the other director is elected by the shareholders, which the 60% holder controls. (G2-23)
- **What "the Business" covers:** a proposed wider definition (the platform, conferences and events, the podcast, courses, tickets and merch) is to go to the lawyer, with the same wording for the Founders' IP Assignment. (G2-25)
- **Founders' IP Assignment, Schedule 1:** the code evidence is **to be updated** (not yet done) to run to ledger L88 (17 Oct) on `build/st5` at `b467b27`. Re-read the ledger and run `git rev-parse HEAD` on the signing day. (G2-26)
- **Background IP record:** two timeline rows **to be added** (not yet done): L88 on 17 Oct; the code and docs as at 30 Oct. The creator line stays on hold. (G2-28)
- **Crisis clause in the MOI and SHA:** a LOCKED flag for the operator and the lawyer (§11.w2 item 18). Not changed.

**Correction notices:**
- `CORRECTION_NOTICE_remaining_docs.md` types two emergency numbers in full, which repeats the error it corrects. **Not yet fixed:** the numbers are still typed in the live notice (per the G2-17 verifier; this workflow changed no project doc). Replace them with a description. Safety item: first in §12.8. (G2-17, safety)
- The same notice's awards row and visual-tokens row are **to be brought up to date** (not yet done): grootman "most likely to" awards, pro awards staff-only; spacing decided. (G2-18, G2-19)
- The F13 notice's TIA row is **to point at v6** (not yet done) and to add the pilot gate in the §12.3 wording (corrected 31 Oct). (G2-20)
- The F7 notice is kept: its "pitch only what is built" list holds in code.

### 12.6 Website copy
- **The live Claude Doc "MCSA Website Copy" is the current copy.** `claude/MCSA_Website_Copy_v2.md` is retired.
- **The v2 notice is to be corrected (not yet done):** it is to say that the live doc's app table reads Majita · Firesides · Grootman · Better Man · Indaba · Your handle · Help, matching the canonical menu (old names kept), and is to stop saying "Community", "Better Me" or "Crisis numbers". (G2-15)
- **The Grootman line overclaims** ("You choose"); grootmen are matched by staff. The operator chose to keep the overclaims, so this stays a proposal (§9.w2, G2-16).
- **Not checked:** the line "Help One tap from every screen" against the build (the LOCKED rule is 3 taps or fewer), and the rest of the live doc beyond the searched lines.

### 12.7 What the operator needs to do, in order (business side)
Every operator-owned item from §11.w2 and §9.w2. Facts the route depends on come before the route choice; safety comes first. The wave-1 operator items are in §11.1 and §13.
1. **Rule on the police and ambulance lines** (§11.w2 item 26; safety; touches=LOCKED). Until you rule, every card line is dialled by a person before launch, as recorded, and the pilot gate says so.
2. **Confirm whether deployment is still authorised** (item 25).
3. **Ask CPUT which budget draft it holds** (item 7). §12.3: "Confirm with CPUT before quoting any figure to TIA."
4. **Ask Halimah Rabiu the four questions** (item 8): a revised budget; the 80/20 rule; contingency as enabling; founder personnel.
5. **Choose the TIA route** (item 9), using the answers to 3 and 4, and **get a quote for pilot on-call cover** (item 10).
6. **Decide what, if any, AI to show at Stage 3** (item 1).
7. **Settle the primary track** (item 3) and **the s4.7 one-entry answer, the shortlist and the Stage 3 format** (item 4).
8. **Pick one hosting basis** (item 15).
9. **Set people-cost rates and volumes** with the clinical lead (item 16).
10. **Manus and Mobbin against "can we find free alternatives to replace what is paid"** (item 12).
11. **With the lawyer:** the crisis-clause wording (item 18, LOCKED flag) and what "the Business" covers (item 19).
12. **Two decided-item proposals:** the research-console line (§9.w2, G1-57) and the Grootman website line (§9.w2, G2-16).
13. **Wave-1 build-tool decisions:** E-04 and E-08 (§9.w1). The Toolchain doc's item 7 now offers only these two (fixed 31 Oct); E-02, E-10 and E-37 are refuted or unconfirmed and are not for a yes until reworked (§11.1 item 44).

### 12.8 Next step: applying the business changes
- **State today:** none of the 57 changes is applied. This review workflow may not change project docs or the repo.
- **Owner and gate: not recorded anywhere.** Proposal (Claude's, for the operator to confirm): Claude applies the changes in a separate step that the operator starts. Changes marked touches=none go in as written here, with the w2 corrections. G1-57 and G2-16 (touches=decided) wait for your yes. The crisis-clause item (§11.w2 item 18, LOCKED) goes to you and the lawyer and is never changed by Claude. G1-26 and G2-20 (touches=LOCKED, flag only) go in only in the corrected 31 Oct wording.
- **Suggested order:** (1) the two safety items, G2-17 (the notice that types two emergency numbers) and G2-21 (the MOI's DRAFT, not-legal-advice header); (2) the pilot gate in v6 and the F13 notice (G1-26, G2-20, in the corrected §12.3 wording); (3) the demo-script and honesty-report fixes before any demo (G1-46 to G1-56, with G1-49 and G1-55 as corrected); (4) the rest, in any order.

---

## 13. What happens next

1. **Nothing is applied yet.** Applying any change to a project doc, a repo file or the laptop needs the operator's go. This plan and the register are the proposal.
2. **Your safety rulings come first:** the police and ambulance lines (§11.w2 item 26); the distress queue (§11.1 item 2); H5 and the LOCKED MFA rule (§11.1 item 3); whether deployment is still authorised (§11.w2 item 25).
3. **Then your yes or no on the 35 Claude-changed decisions** (§9.w1), the flagged items (C-67, C-69, F1-26), the two wave-2 proposals (§9.w2) and the LOCKED flags (§10).
4. **Proposed way to apply (Claude's proposal, for you to confirm):** once you say go, Claude applies the verified changes one doc per block, in this order: (a) the safety items (G2-17, G2-21; the GBV-row brief, F1-18, after your approval); (b) the crisis-path build loops in §2.2, each test-first and alone, through Claude Code with each CLAUDE.md §12 stop asked for separately; (c) the demo and honesty-report fixes before any demo; (d) the remaining doc updates in §2.10 and §12, excluding operator-words items (§11.1 items 14 and 15), which each need your specific yes. Held items (A1-06, A2-08, the A1-33 parenthetical) stay out until you rule. Refuted items are re-drafted and re-verified before use (§11.1 items 39 to 46).
5. **A fresh check is needed** on this plan and the register as whole documents, by a reviewer who did not write them, before they are treated as accepted.
