# MCSA build plan input A2: requirements extracted from the specs (7 Nov 2026)

## Limits (read first)
- **What I read in full:** the 29 named specs in `docs/claude/`, `MCSA_CANONICAL_DECISIONS.md`, `00_START_HERE.md`, `AMENDMENT_01_2026-11-07.md` and `MCSA_Master_Plan_v1.md` (all 855 lines, in three reads).
- **What I did not read:** the repo code (I had no repo access in this task), CLAUDE.md, `MCSA_Screens_List_v1.md` (6,609 lines; I only searched it for N113 and one Settings line), the UI build prompt, the tools prompt, `MCSA_Screens_U2_Components.md`, the Weaknesses and Threats doc, the distress-review-outcomes proposal, the Revision Register and the `operator/` files. Where a coverage call depends on one of these, I say so in the row.
- **"Status" is as each doc records it, on the doc's date.** I checked none of it against code. Several specs were written against snapshot `0b0dd837` (2–3 Oct); the v2 start commit is `b467b27` (20 Oct).
- **"COVERED" means a START/AMENDMENT step or a Master Plan section names the item.** It does not mean the item is built, and it does not mean the step's text has enough detail to build it.
- **Screen items:** START Step 5 covers "every screen of record". I did not check each screen ID against the Screens List, so a screen-level "COVERED (START Step 5)" is an inference from Step 5's stated scope, except N113 and ST-17, which I found by search.
- **Two buckets I added, because forcing them into the three you asked for would misstate them:**
  - **PARTIAL:** a step covers part of the row; the row says which part is uncovered.
  - **CANONICAL-ONLY:** the item is a canonical decision (binding through START §3 precedence) but no START/AMENDMENT step or MP section carries it.
  - **N/A:** resolved by a later decision, moot, or superseded, so there is nothing to cover.
- **"COVERED (register only)"** (PreMortem rows): the item is tracked in the risk register START asks Claude Code to keep, but no step implements its mitigation. Counted under COVERED; listed in the summary below so it is not mistaken for scheduled work.
- **IDs are mine (S-001 to S-616).** Granularity is my judgement: closely related sub-requirements share a row, and the same requirement can appear under two specs (rows cross-reference each other, e.g. "see S-151"). 616 rows is therefore more than the number of distinct requirements. I did not de-duplicate across specs, so nothing would be dropped silently.
- **Stops:** taken from the doc where it names one; otherwise my reading (for example "crisis path" = the test-first-and-alone rule; "§12.3" where a row adds a dependency). Treat inferred stops as proposals.
- **Statements are paraphrased, not quoted,** except where quotation marks appear. Quote the source before relying on wording.
- **Method:** one extraction pass by one agent, with grep checks of the handoff for coverage terms. No second reviewer re-derived the rows, so completeness and the coverage calls are self-checked only (a self-verification limit in the harness's terms).
- **Confidence:** high that each row reflects its source section (read in full, written straight after reading); medium on the coverage calls (judgement, grep-based, and dependent on docs I did not read); medium on completeness (single pass; small items inside long tables may be merged into one row).

## Column key
- **Type:** build item · rule · launch gate · open question · do-not-build (qualifiers in brackets, e.g. "build item (audit)").
- **Stops:** §12.2 deploy or paid service · §12.3 new dependency · §12.5 weakening a LOCKED rule · §12.6 grootman design · §12.4 crisis-number re-verification · clinician · lawyer · operator · ethics committee · others as named.
- **Coverage:** COVERED (START/AMENDMENT step) · COVERED-VIA-MASTER-PLAN (MP section) · PARTIAL · CANONICAL-ONLY · N/A · NOT COVERED.
- **Canonical conflict:** "—" = none found. Where the spec conflicts with the canonical file, the spec loses and the row says so.

## Summary counts (recomputed by script from the tables below)
| Bucket | Rows |
|---|---|
| COVERED | 177 (of which 21 are PreMortem "register only") |
| COVERED-VIA-MASTER-PLAN | 85 |
| PARTIAL | 95 |
| CANONICAL-ONLY | 9 |
| N/A (resolved, superseded, moot) | 19 |
| CONFLICT IN HANDOFF | 1 (S-106) |
| NOT COVERED | 230 |
| **Total** | **616** |

NOT COVERED by type: build item 133 (incl. audits, tests, tooling, docs), rule 42, open question 26, do-not-build 15 (correctly absent from the build), launch gate 14. (Mixed-type rows counted by their first type.)

## Findings that matter most for the build plan
1. **Master Plan §2.4 (security hardening) is not in START's build order.** START Steps 2, 3 and 6 cite MP §2.2, §2.5 and §2.3; only the parts folded into the data self-defence spec (D1, D2, D4) are scheduled (Step 3b). Unscheduled: Hardening WP-2 (refuse test secrets), WP-4 (move call sites), WP-5 (re-encrypt + rotation runbook), WP-6 (no notification reveals crisis state), WP-7 (`/official` page), WP-8 (`limits.md`), required staff passkeys and step-up (S-099, S-101 to S-105, S-076).
2. **DG2 (two tabs flush the same queue) has no step.** Canonical 20 Oct lists it as a gap to fix; MP §2.2's six Step-up items omit it; emergency target T6 tests "two tabs" (S-184, S-411).
3. **The Master Plan body is stale against canonical 31 Oct in five places.** MP's own header records the 31 Oct rulings, but these sections still carry the old text, and START Step 2 says to follow MP §2.2 "in that order":
   - distress queue: MP §2.2 item 10 and §6 say "on-call rota only" / "No distress queue for moderators"; canonical 31 Oct is rota + staff moderators (exposure limits) + logged admin break-glass (S-134, S-427);
   - police and ambulance lines: MP §0.1, §10 item 1, §11.w2 item 26 and the §12.3 pilot gate say "held"; canonical 31 Oct ruled they are checked against their official source (S-146);
   - grootman cap: MP §6 says "number OPEN; config empty"; canonical 31 Oct sets 3 (S-347);
   - "Ask an expert" cap: MP §6 says OPEN; canonical 31 Oct sets 3 open questions, each to a different pro type;
   - staff alerting: MP §5 and §11.1 item 4 leave voice call and escalation open; canonical 31 Oct C-69 decides push → SMS → clinical lead and operator, no voice call (S-235).
4. **Per-man keys conflict inside the handoff.** START Step 3b schedules DSD D3 "after the operator confirms"; the Hardening brief says DO NOT BUILD until the lawyer and clinician set retention per record type (S-106, S-397). Keep the lawyer gate.
5. **Whole areas with no build step:** the Permission Layer (C1–C14), F-008 distress outcomes (five outcomes; MP keeps only the safeguards), the moderator "needs a care person" route (G13, decided Q48), all pro-side and moderator-side backend (MP §2.3 covers only crews, the Net, grootmen, Plans and Man Power), USSD (DRAFT), the research console (canonical 31 Oct "build a non-AI research console"; AMENDMENT says "covered via MP", but MP has it only as a §9.w2 proposal), and the ecosystem audit units U1–U32.
6. **Crisis-card cache versioning has no step** (Trust §4, PreMortem C10 and its "ten to do first" #8): a corrected number must re-cache on every phone (S-151, S-456).
7. **Launch gates not gathered anywhere:** independent pen test (S-031), clinical safety officer (S-036), lawyer protocol on mandatory reporting and duty to warn before any real shift (S-143), PAIA manual and Information Officer (S-316), clinical hazard log with the 121 unsigned-marker lines (S-592), the lawyer-item launch checklist (S-476), the promise register's "Conflict row blocks launch" (S-136).

## Spec-vs-canonical conflicts (spec loses)
Rows with a conflict note: 99; the material ones are listed here, the rest are naming or detail notes in the tables.
- **AI scribe, practice assistant, AI filing, AI-drafted summaries, OCR pre-fill:** Pro P8a, P15, P16 C8; Permission P-f; APS L7; Placement O5, O7(b); NonLLM §1, §13 → canonical 24 Oct "off until legally cleared" (S-064, S-093, S-220, S-223, S-249, S-255, S-285, S-286, S-313).
- **Moderator AI:** Backend B11 (M10), Moderator M10, Placement O10, NonLLM §20's "29 Sep decision", AI Helper U5–U6 paid phases → canonical 19 Oct "Moderator AI: none for now"; demo AI spend $0 (S-037, S-226, S-261, S-267, S-270, S-331).
- **Grootman AI helper** (Grootman G12) → canonical 29 Oct "no AI under current rules" (S-354).
- **Distress queue for all verified pros** (Privilege §6, 3 Oct) → canonical 19 Oct rota only, then 31 Oct rota + staff moderators + admin break-glass (S-083).
- **Pre-authorised check-in** (Permission C7) and **F-008 "Invite him to talk" / Moderator M5 "Reach out"** → canonical 19 Oct ask-first notice and care thread (S-052, S-125, S-326).
- **Pro messages a man directly** (Permission §5) → canonical: only through a care thread opened by his yes (S-053, S-296).
- **Verified badge "HPCSA checked"** (Permission §6) → canonical 24 Oct names the right council, HPCSA or SACSSP (S-047).
- **Trust E3 "name and registration stay off the profile"** → canonical 24 Oct shows real name, profession, badge and registration number (S-141).
- **Dark theme as a §12.5 stop** (Research C1) → canonical 6 Nov dark by default (S-180).
- **USSD "Free & private"** → canonical 28 Oct plain-text network and the honesty rules (S-199).
- **Research console "on real data behind the wall"** → canonical 31 Oct synthetic and aggregate for now (S-161).
- **Stanley-Brown plan built with the man** (Pro P18) → canonical: our own safety plan (S-288).
- **Debriefs** (Moderator M11, Grootman G9, SOTA Samaritans row) → canonical 26 Oct "no forced or single-session debriefs" (S-332, S-351, S-584).
- **Big Brother peer-voted award** (Grootman G13) → canonical 29 Oct "most likely to" awards, no winner (S-356).
- **Routine justified mentor-thread reads** (Grootman G10) → canonical 24 Oct only after a report or safety concern (S-352).
- **Inner circles, volunteer and peer moderators, moderator-run verification** (Pro, Moderator, Grootman specs) → canonical Firesides and crews, two paid tiers hired from outside, admins verify (S-319, S-322, S-327, S-330, S-350).
- **chaos-maker and Toxiproxy** (Build Toolkit) → MP §9 E-08 accepted 31 Oct: install neither (S-485).
- **ESLint, Prettier, OpenTelemetry "approved, install"** (Backend, Toolkit) → canonical 31 Oct: rows reworked before install (S-002, S-481, S-487).
- **Azure TTS / VoiceStudio for fixed messages** (TTS research, Batch 2) → canonical 29 Oct native-speaker recordings (S-548, S-556).
- **Monthly dialling of every crisis line** (Trust §4) → canonical 31 Oct: police and ambulance are checked against their official source, not test-dialled (S-148).
- **A seventh "consent" store** (Permission §2) changes the recorded "six stores" fact; operator to confirm (S-042).
- **Rule-based expert matching** (NonLLM §4) may only filter or sort: canonical 20 Oct "he picks the pro" (S-252).
- **SLSA v1.2 target** (Backend B8, SOTA §6) → MP §9 A1-15 accepted 31 Oct: stay at Level 1 (S-027, S-572).

---

# Full tables, by spec
### 1. MCSA_Backend_Security_Safety_Spec_v1.md (29 Sept, SKELETON)

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-001 | Clear the 489-error type backlog (M-1: 223 TS2591 missing Node types, 143 implicit any; host-object type drift M-2) | Backend §Measurements M-1/M-2, B1 | build item | not built (measured 29 Sep) | §12.3 (`@types/node`) | COVERED (START Step 0 records 489 baseline; Step 1 `@types/node`, `svelte-check`); CI type check deferred to baseline (MP §4, §11.1 item 44) | — |
| S-002 | `tsc` + `svelte-check` + ESLint + Prettier as **blocking** CI steps | Backend B1 | build item | not built; deps "APPROVED 29 Sept" (Open decisions 1) | §12.3 | PARTIAL: svelte-check COVERED (START Step 1); ESLint/Prettier NOT COVERED (canonical 31 Oct: "ESLint/Prettier and OpenTelemetry rows are reworked before install") | Spec says approved; canonical 31 Oct confirms approval but requires rework before install — spec's install-as-is loses |
| S-003 | Replace all 26 swallowed `catch(() => {})` sites with logged, user-visible failures (M-4; 19 in `MockupApp.svelte`) | Backend M-4, B1 | build item | not built | — | NOT COVERED | — |
| S-004 | Split the mock-up monolith by screen (`Phone.svelte` 1,120 lines etc., M-6); add a file-size/complexity rule | Backend M-6, B1 | build item | not built | — | NOT COVERED (note: generated files are never hand-edited — MP §3 Build rules; split would have to be in the converter) | — |
| S-005 | Mutation testing on crisis, authz, crypto, audit modules | Backend B2 | build item | partly built (Stryker exists, MP §4) | — | COVERED-VIA-MASTER-PLAN (MP §2.5: run `mutation-check.mjs` weekly, E-34) | — |
| S-006 | Fix F-001: the crisis test exercises a function production doesn't use | Backend "Plus earlier findings", B2 | build item | not built (as of 29 Sep) | crisis path (test-first, alone) | NOT COVERED (F-001 not named in START/AMENDMENT/MP) | — |
| S-007 | Raise branch coverage on `crypto.ts` (50%), `audit.ts` (67%), `rights.ts` (63%), `env.ts` (60%); `metrics.ts` 0% | Backend M-8, B2 | build item | not built | — | NOT COVERED | — |
| S-008 | Property-based tests for the pre-sort (spelling, SMS, code-switching; F-007 44/91) | Backend B2 | build item | not built | crisis path | COVERED (AMENDMENT §4a items 1–2: misspelling-proof matcher, property tests; Step 3c) | — |
| S-009 | Rate limits and metrics moved out of per-process `Map` into Postgres/shared cache (M-10) | Backend M-10, B3 | build item | not built | crisis path | COVERED (START Step 2 → MP §2.2 item 4 "shared rate limits with flood protection") | — |
| S-010 | Audit fallback queue is a local file (`audit-queue.ts:20`); make it survive machine loss before multi-server | Backend M-10 | build item | not built | — | NOT COVERED | — |
| S-011 | Background jobs run once (advisory-lock leader or worker), with a test that a crisis ticket is never broadcast twice | Backend M-11, B3 | build item | not built | crisis path | COVERED (START Step 2 → MP §2.2 item 5, E-09 transaction-level advisory locks) | — |
| S-012 | Connection pooler and fewer pools (M-12: 30 connections/server, ~3 servers max) | Backend M-12, B3; Open decision 3 | build item / open question | not built; pooler choice [OPERATOR] | §12.3 (not covered by 29 Sep approval) | NOT COVERED | — |
| S-013 | Transactional outbox for notifications | Backend B3 | build item | not built | crisis path; sender §12.3 | COVERED (START Step 2 → MP §2.2 item 7 "first job of the B3 notification outbox") | — |
| S-014 | Single server accepted for pilot only if multi-instance changes are built and tested behind a switch before scaling past one server | Backend Probe F patch | rule | proposal (spec) | — | NOT COVERED | — |
| S-015 | Read replicas later; CDN for static assets; capacity test at 100k-scale synthetic data | Backend B3 | build item | not built | §12.2 (CDN/hosting) | NOT COVERED (START Step 8 measures emergency targets with `tools/load.mjs`, not a 100k capacity test) | — |
| S-016 | `bookings.day`/`bookings.time` free text → `timestamptz` + his timezone | Backend M-13, B4 | build item | not built | crisis path (Step-up item) | COVERED (START Step 2 → MP §2.2 item 6 "booking times") | — |
| S-017 | Index the 15 foreign-key columns with no index starting on them (e.g. `posts.account_id`, `dm_messages.sender_id`) | Backend M-13, B4 | build item | not built | — | NOT COVERED | — |
| S-018 | Lineage columns (`source`, `captured_at`, `pipeline_version`) on every table (21 of 29 then; MP: 23 of 37) | Backend M-13, B4 | build item | partly built | — | PARTIAL: MP §2.5 only adds an audit printing the count (E-27); adding columns NOT COVERED | — |
| S-019 | Expand-and-contract migrations with a migration test; naming-convention check | Backend B4 | build item | not built | — | NOT COVERED (MP §2.4 only fixes migration numbering) | — |
| S-020 | Plan the Postgres 16 → 18 upgrade | Backend B5 | build item | not built | §12.2 if hosted | NOT COVERED | — |
| S-021 | PITR backups with scheduled restore tests | Backend B5 | build item / launch gate | not built | §12.2 (host) | COVERED-VIA-MASTER-PLAN (MP §11.1 item 18: backup-restore runbook waits on host) — no build step | — |
| S-022 | Key per record + KMS for field encryption | Backend B5 | build item | not built | §12.3 (KMS client) | COVERED (START Step 3b, DSD D2 keys outside the database) | — |
| S-023 | In-region encrypted object storage for documents and audio | Backend B5 | build item | not built | §12.2 | NOT COVERED | — |
| S-024 | Retention engine (pro spec P16) | Backend B5 | build item | not built | lawyer (periods) | NOT COVERED (MP §5 lists missing lifecycles only) | — |
| S-025 | Data quality: validation at every boundary, ISO/IEC 25012 dimensions as automated checks, Unicode normalisation in 5 languages, duplicate removal, quality dashboard, quarantine for bad records | Backend B6 | build item | not built (zod in 23 files) | — | NOT COVERED | — |
| S-026 | OpenTelemetry traces/metrics; structured logs (allow-list built); SLOs help path first; error budgets; alerting to a person; on-call runbooks | Backend B7 | build item | not built (except `log.ts` allow-list) | §12.3 (OTel; rework before install per canonical 31 Oct) | PARTIAL: SLO-like targets COVERED (START Step 8, emergency targets); OTel and runbooks NOT COVERED | — |
| S-027 | DORA five metrics; SLSA v1.2 provenance; CycloneDX 1.7 SBOM; Scorecard; pinned Actions; fix `continue-on-error` CI trust; image build+scan; automated dependency updates; release and rollback runbook | Backend B8 | build item | partly built (SBOM 1.5, Scorecard, SLSA L1 per MP §4) | §12.3 (scanners) | PARTIAL: pins + skip=fail COVERED (START Step 3 → MP §2.5 E-29, A2-13); image scan, dep updates, rollback runbook, DORA NOT COVERED | SLSA: MP §9 A1-15 (accepted 31 Oct) says stay at SLSA Level 1 — spec's v1.2 target yields |
| S-028 | OWASP ASVS 5.0 L2 app-wide, L3 on crisis/clinical/auth paths | Backend B9 | rule | mapped 2 Oct (MP §8) | — | COVERED-VIA-MASTER-PLAN (MP §8; no re-run scheduled) | — |
| S-029 | Security header and CSP review (M-17) | Backend M-17, B9 | build item | not built | — | NOT COVERED | — |
| S-030 | Security and privacy threat models | Backend B9 | build item | not built | — | NOT COVERED (PreMortem is the risk register, START "Throughout") | — |
| S-031 | Independent penetration test before launch | Backend B9; Open decision 4 | launch gate | budget PENDING (operator) | operator; §12.2 (paid) | NOT COVERED (MP §12.4: "no pen-test quote") | — |
| S-032 | Vulnerability disclosure policy and patch timelines per severity | Backend B9; Open decision 5 | open question | [OPERATOR] | operator | NOT COVERED | — |
| S-033 | Continuous AI-assisted scanning of our own code | Backend B9 | build item | not built | §12.3 | PARTIAL: Semgrep CE/gitleaks/security-audit-skill COVERED (START Step 1) | — |
| S-034 | Incident response to NIST SP 800-61 Rev. 3 | Backend B9 | build item | in risk plan (doc) | — | PARTIAL (AMENDMENT §4b S4 explainer, S6 evidence export) | — |
| S-035 | ISO 14971-style risk file; IEC 62304-style lifecycle with SOUP list and safety classes; safety requirements traced to tests; structured safety case | Backend B10 | build item | not built (STPA built L82) | — | NOT COVERED | — |
| S-036 | Named clinical safety officer role (DCB0129 model) | Backend B10 | launch gate | not built | clinician | NOT COVERED | — |
| S-037 | AI parts: import-graph isolation from crisis path, sign-off state machine, eval sets, prompt-injection defences, in-country/on-device, no content in logs, kill switch | Backend B11 | rule | isolation + `AI_MODE` built (MP §5) | lawyer (live mode) | COVERED-VIA-MASTER-PLAN (MP §5 AI boundary) | B11 names M10 (moderator AI) as a part to engineer; canonical 19 Oct "Moderator AI: none for now" wins |
| S-038 | Per-field data lifecycle (purpose → lawful basis → … → deletion); record of processing; PIA; consent/withdrawal; s23–24 rights; s21 sub-processor contracts; verify de-identification at capture | Backend B12 | build item | not built | lawyer | PARTIAL: MP §5 / §11.1 item 45 (lifecycles for seven data types); RoPA, PIA, s21 contracts NOT COVERED | — |
| S-039 | Upgrade TypeScript 6 → 7 now or later | Backend Open decision 2 | open question | [OPERATOR] | operator | NOT COVERED | — |
| S-040 | Node 22 vs 24 support status (not confirmed) | Backend Open decision 6 | open question | open | — | COVERED-VIA-MASTER-PLAN (MP §4 Node ≥22.20 proposal; §11.1 item 38) | — |
| S-041 | Must not change: crisis path, the two queues, store isolation | Backend X (build brief) | rule | decided (spec) | §12.5 | COVERED (START §3 rules; MP §5) | — |
### 2. MCSA_Permission_Layer_Spec_v1.md (3 Oct, v1 skeleton; "Nothing is built yet")

Handoff note: the Master Plan names this spec only as a doc-update target (MP §2.10 "B: … Permission Layer"); no unit of C1–C14 is scheduled in START, AMENDMENT or MP build tiers.

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-042 | C1: new `consent` store with its own Postgres role and migration (`grants`, `access_requests`, `contact_permissions`, `receipts`); grants are health-revealing so kept out of operational store | Perm §2, §3, §11 C1 | build item | not built (design spec) | — | NOT COVERED | Canonical 19 Oct "Data stores: six, verified in code" — a 7th store is a change to a recorded fact; operator to confirm |
| S-043 | C2: Decision Engine `decide()` gates every clinical read; no permit caching; build audit fails if any clinical read skips it | Perm §2, §10(a)1, §11 C2 | build item | not built | — | NOT COVERED | — |
| S-044 | C3: access-request state machine + API (draft→sent→approved/approved_less/declined/expired/reported/withdrawn/blocked) | Perm §4, §11 C3 | build item | not built | — | NOT COVERED | — |
| S-045 | Rules: silence is never consent; only the man approves; approve needs signed-in session + explicit tap; step-up for mental-health categories; approve-less always offered; grant ≤ request; offline decision never shown approved until server confirms | Perm §4 rules | rule | proposal | — | NOT COVERED | — |
| S-046 | No open-ended grants (`ends_at` required); `private_process_notes` never grantable; `copy` off by default | Perm §3, §10(a)9 | rule | proposal | — | NOT COVERED | — |
| S-047 | C4: man's request card (who/what/why/how long/what if no; Allow · Allow less · Say no · Something feels off) + "My permissions" + receipt download, 5 languages, read-aloud | Perm §6, §11 C4 | build item | not built; copy COPY-UNREVIEWED | clinician (wording) | NOT COVERED | Card says "Verified by MCSA (HPCSA checked on [date])"; canonical 24 Oct: badge must name the right council (HPCSA or SACSSP) — spec loses |
| S-048 | C5: pro "Request access" + shared view + consent badges (P-a, P-b); depends on pro records (P16) | Perm §8, §11 C5 | build item | not built | — | NOT COVERED | — |
| S-049 | C6: Contact Gate `mayContact()` wraps `notify()` and every future sender; audit "no sender bypasses"; gate denials counted without content | Perm §2, §5, §11 C6 | build item | not built | §12.3 for any new sender | NOT COVERED | — |
| S-050 | A request never depends on `notify()` succeeding; operational-store notification is generic text + `ref` only | Perm §2 consequences | rule | proposal | — | NOT COVERED | — |
| S-051 | Lock-screen rule: every push/SMS is content-free; requester/profession/topic shown only in-app after sign-in | Perm §5 | rule | proposal (binds first sender) | — | COVERED-VIA-MASTER-PLAN in part only via canonical 24 Oct reminders "nothing private on the lock screen"; no test scheduled → effectively NOT COVERED as a build test | consistent |
| S-052 | C7: pre-authorised MCSA-team check-in preference (M-b) | Perm §5, §8 M-b, §11 C7, §12 Q4 | do-not-build | proposal ⟦OPERATOR⟧⟦CLINICIAN⟧ | operator, clinician | NOT COVERED (correctly) | **Superseded:** canonical 19 Oct "Reaching a man" ask-first notice; MP §5 (A1-13) "Replaces … the old 'pre-authorised check-in'" — spec loses |
| S-053 | Care-team message pro→man when active grant/booking and channel preference allow (would replace "an expert never initiates") | Perm §5, §12 Q3 | open question | ⟦OPERATOR⟧ | operator | NOT COVERED | Canonical 19 Oct: pro reaches him only via a care thread opened by his yes (or his own "I'm not safe"); "No open DMs from men to pros" — spec's open DM-from-pro route loses |
| S-054 | Research invitation: ask once, respect refusal permanently; marketing only with s69 consent + stop link; recommendation: no marketing to men at all | Perm §5, §12 Q5 | rule / open question | proposal | operator | NOT COVERED | consistent with canonical 24 Oct "No ads at all" |
| S-055 | C8: ISO/IEC TS 27560-shaped, DPV-termed, hash-chained receipts + receipt verifier (A-a) | Perm §3, §8 A-a, §11 C8 | build item | not built | — | NOT COVERED | — |
| S-056 | "Who has seen my record" view (POPIA s23) | Perm §1, §6 | build item | not built | — | NOT COVERED | — |
| S-057 | C9: request-abuse queue (M-a); `note_to_man` screened against a human-written coercion list, no AI | Perm §7, §8 M-a, §11 C9 | build item | not built | — | NOT COVERED | — |
| S-058 | Only verified pros (T4) request, only for men with booking/referral/care relationship; per-pro rate limits, cooldown, velocity alerts | Perm §7 | rule | proposal ⟦OPERATOR⟧ | operator | NOT COVERED | consistent with canonical 25 Oct "care relationship" rule |
| S-059 | Emergencies: no automatic grants; statutory disclosures (NHA s14(2)(b)–(c), MHCA s13) by named humans offline | Perm §7 | rule | proposal | lawyer | NOT COVERED | — |
| S-060 | Layer off for 16–17-year-olds if `AGE_POLICY` ever widens; no proxy/guardian consent in v1 | Perm §7 | rule | proposal | lawyer | NOT COVERED | consistent (canonical: adults 18+) |
| S-061 | C10: consent health panel (aggregate counts, no names/content) | Perm §8 M-c, §11 C10 | build item | not built | — | NOT COVERED | — |
| S-062 | C11: POPIA requests queue (access/correction/deletion) with response clocks, on `rights.ts` | Perm §8 M-d, §11 C11 | build item | not built (`rights.ts` s23/s24 built) | lawyer (deadlines) | NOT COVERED | — |
| S-063 | C12: FHIR R5 `Consent` export (P-e) | Perm §3, §11 C12 | build item | not built | — | NOT COVERED | — |
| S-064 | P-f: AI-drafted summary → signed by pro → shareable; `ai_signed_summaries` grant category | Perm §3, §8 P-f | do-not-build | proposal | lawyer | NOT COVERED (MP §5 lists AI-drafted pro summary as "off until legally cleared") | Canonical 24 Oct: designed AI features "off until legally cleared. Not built now" — spec loses |
| S-065 | C13: white-label tenant model + public API (`/v1/access-requests`, contact-checks, receipts, webhooks, embeddable card); per-tenant keys and chains | Perm §9, §11 C13 | build item | "Later, after the pilot" | lawyer (s21 per tenant) | NOT COVERED | — |
| S-066 | C14: legal sign-off pack (e-consent as "writing" under NHA s14(2)/ECTA s12; s21 operator agreements) | Perm §11 C14, Limits | launch gate | not started | lawyer | NOT COVERED (lawyer list in MP §11.1 items 27–31 does not include it) | — |
| S-067 | Usability test of the request card with pilot men incl. read-aloud; clinician review of wording | Perm Probe G patch | launch gate | proposal | clinician | NOT COVERED | — |
| S-068 | Renewal by reminder before expiry, never open-ended | Perm Probe F patch | build item | proposal | — | NOT COVERED | — |
| S-069 | Product name for the layer; request expiry (72 h) and cooldown (30 days) values | Perm §12 Q1–Q2 | open question | ⟦OPERATOR⟧ | operator | NOT COVERED | — |
### 3. MCSA_Staff_Privilege_Lessons_v1.md (3 Oct; code facts from snapshot `0b0dd837`)

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-070 | Per-item logging on the distress queue: log each item actually opened (item id + account ref) so it appears in his access log (fixes P-5: one event for up to 50 posts) | Priv §2 P-5, §5 #1 | build item | not built; "Now" | crisis path | COVERED (START Step 2 → MP §2.2 item 11, B-40) | — |
| S-071 | Role-specific sessions: inactivity timeout pros/admins ≤15 min, moderators ≤1 h, all ≤12 h overall; sign out all sessions on role/status change | Priv P-1, §5 #2, §6 decision 4 | build item | decided by operator 3 Oct (timeouts accepted); not built | — | NOT COVERED (MP §2.4 notes session rotation only) | — |
| S-072 | Separation of duties in code: admin no longer implies `/review` or clinical access; a verifier can't verify a pro he recruited (record recruiter) | Priv P-3, §5 #3 | build item | not built; "Pilot" | — | PARTIAL: MP §2.4 C-19 narrows `/verify` to admin; recruiter rule NOT COVERED | Canonical 31 Oct: admins may open the distress queue by a logged break-glass with typed reason — the "admin never reaches /review" part must allow break-glass |
| S-073 | Two-person approval for role grants, bulk export, re-identification, key operations | Priv P-7, §5 #4 | build item | not built; "Pilot" | — | PARTIAL: AMENDMENT §4b S5 / DSD D6 two-person unlock of the key service only (START Step 3b/3c); role grants, bulk export, re-identification NOT COVERED | — |
| S-074 | Joiner/mover/leaver process and quarterly access review report (role, last use, verification date); scheduled HPCSA/SACSSP re-check with automatic suspension on failure | Priv P-6, §3, §5 #5 | build item | not built; "Pilot" | — | PARTIAL: MP §6 registration re-check every 6 months (C-52); JML/access review NOT COVERED | — |
| S-075 | Velocity alerts on decrypts and queue opens per shift; pause account at hard cap | Priv §3, §5 #6 | build item | not built; numbers ⟦CLINICIAN⟧/⟦OPERATOR⟧ | clinician, operator | COVERED (AMENDMENT §4b S1 EWMA/CUSUM on decryptions per staff member, START Step 3c) — hard-cap pause NOT COVERED | — |
| S-076 | Passkeys (WebAuthn) for staff, required for pros and admins, plus step-up before decrypt, export, role change, sanction approval, re-identification | Priv P-2, §3, §5 #7, §6 decision 5 | build item | passkey dep approved 3 Oct; library built beside code (L74 per MP); "required" not built | §12.3 (approved) | COVERED-VIA-MASTER-PLAN (MP §2.4 B-37, §6 "Passkeys to become required") — MP §2.4 is not in START's step list | — |
| S-077 | Sealed break-glass account (T7): credential split 2-of-3; every use alerts all admins and clinical lead; reviewed within 24 h; tested quarterly; documented ceremony | Priv §4 T7, §5 #8 | build item | not built; "Before real users" | §12.2 (key vault, maybe) | NOT COVERED (canonical 31 Oct names admin break-glass for the distress queue but no build unit exists) | — |
| S-078 | Purpose-bound code paths: moderator/admin code never imports clinical decrypt purposes; import-boundary audit like `monitor-boundary` | Priv §3 | build item | not built | — | NOT COVERED | — |
| S-079 | Scoped, time-limited, redacted, recipient-watermarked disclosure to outside parties (auditor, lawyer, Regulator, court) | Priv §3 | build item | not built | lawyer | PARTIAL (DSD D7 traceable exports, START Step 3b "after operator confirms") | — |
| S-080 | No god account: ≥2 admins; admin has no clinical access by default; clinical access only via T5 or T7 | Priv §3, §6 decision 2 | rule | decided 3 Oct (operator) | — | COVERED-VIA-MASTER-PLAN (MP §6 "Admins: the founders for now, with no clinical access") | Canonical 31 Oct adds admin break-glass for distress queue (consistent with T7 path) |
| S-081 | Clinical lead (T5) role in pilot | Priv §4 T5, §6 decision 3 | launch gate | decided 3 Oct; person not found | operator | COVERED-VIA-MASTER-PLAN (MP §11.1 items 24–26 clinical lead tasks) | — |
| S-082 | Privilege tier model T0–T7 + data-class × tier matrix | Priv §4 | rule | proposal (design) | operator, clinician | NOT COVERED | T4 row "distress queue: allowed" conflicts — see S-083 |
| S-083 | Verified pros keep access to the whole distress queue (operator 3 Oct) | Priv §5 #9, §6 decision 1 | rule | decided 3 Oct | — | n/a | **Superseded:** canonical 19 Oct "Distress queue: the on-call rota only. Supersedes 3 Oct 'all verified pros'"; canonical 31 Oct: rota + staff moderators + admins by break-glass — spec loses |
| S-084 | Document the limit that one app process holds all six store credentials (WP-8 `limits.md`); split services later | Priv P-8, §5 #10 | build item | not written | — | COVERED-VIA-MASTER-PLAN (MP §2.4 "no limits or key-rotation docs", WP-8) — §2.4 not in START steps | — |
| S-085 | SimpleWebAuthn mitigations: pin exact versions, commit lockfile, Scorecard, keep TOTP fallback for moderators, review each upgrade changelog | Priv §6 passkey check | rule | proposal | — | NOT COVERED | — |
| S-086 | Admin background check | Priv §4 T6 | open question | ⟦LAWYER⟧ | lawyer | NOT COVERED | — |
### 4. MCSA_APS_Security_Lessons_v1.md (2 Oct; code facts from `0b0dd837`)

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-087 | Associated data (`table:column:row-id`) on every encrypted field (L4) | APS L4; roadmap #1 "Now" | build item | not built (`setAAD` absent) | — | COVERED (START Step 3b → DSD D1; MP §2.4) | — |
| S-088 | Pseudonymise actors on health-revealing audit events; keyed HMAC in monitor view instead of `md5(actor)` (F-010) | APS L9; roadmap #2 | build item | not built | lawyer + clinician (event list) | COVERED (START Step 3b → DSD D4; MP §2.4 B-42/B-64) | — |
| S-089 | Key ID + version in the encrypted format, decrypt-old/encrypt-new rotation path; rotate on schedule and on suspicion | APS L3; roadmap #3 | build item | not built | — | COVERED (START Step 3b → DSD D1 settles MCS2 format; MP §2.4) — rotation runbook see S-101 | — |
| S-090 | Per-man HKDF-derived keys + crypto-shredding on deletion, recorded in audit chain (L1, L2) | APS L1–L2; roadmap #4 | build item | not built; "after lawyer sign-off on retention" | lawyer, clinician | COVERED (START Step 3b → DSD D3, "after the operator confirms") | — (but the Hardening brief marks it DO NOT BUILD — see S-106) |
| S-091 | Managed key vault + 2-of-3 split emergency recovery key (founder, partner, third party) | APS L5; roadmap #5 | build item | not built; "Before real users" | §12.3, §12.2 | PARTIAL (DSD D2 keys outside DB: demo env, production managed key service §12.2); 2-of-3 split NOT COVERED | — |
| S-092 | Test and require post-quantum TLS (X25519MLKEM768) on all public endpoints; make it a B9 requirement | APS L6; roadmap #6 | launch gate | not verified on any host | §12.2 (edge), operator test | COVERED-VIA-MASTER-PLAN (MP §4 Hosting; §11.1 item 18, 38) | — |
| S-093 | Confidential computing (enclave/confidential VM) for in-country AI transcription/summaries | APS L7; roadmap #7 | build item | roadmap | §12.3, §12.2 | NOT COVERED (roadmap) | Spec says pro-side AI transcription/summaries "approved on condition of POPIA compliance"; canonical 24 Oct: AI scribe out of date in specs; designed AI "off until legally cleared" — spec loses |
| S-094 | Keep default-deny store isolation and keep the `store-isolation` audit blocking | APS L8 | rule | built | §12.5 (store isolation LOCKED) | COVERED (START §3 rules; Hardening DoD) | — |
| S-095 | "What we don't protect against" section (device compromise, screenshots, timing, metadata) | APS L9; roadmap #8 | build item | not written | — | COVERED-VIA-MASTER-PLAN (MP §2.4 "no limits … docs", WP-8) | — |
| S-096 | Do not copy: no blockchain/ledger for men's data; no "enclaves solve everything"; never roll own crypto | APS "What NOT to copy" | do-not-build | decided (spec) | — | NOT COVERED explicitly (no handoff line) | consistent (Consolidation T70 "no blockchain", MP §9 A1-19) |
| S-097 | Judge line "designed to … per-record keys …" only once items 1–4 are built; until then "designed to" | APS "How to say this" | rule | proposal | — | NOT COVERED | consistent with canonical honesty rules |

### 5. CLAUDE_CODE_BRIEF_Security_Hardening_APS_Lessons.md (WP-1…WP-8; against `0b0dd837`)

Handoff note: MP §2.4 states "None of WP-1 to WP-8 is built at b467b27" and calls this brief "the only spec" for encryption and audit hardening, but START's build order (Steps 0–8) never cites MP §2.4; only the items folded into DSD D1/D2/D4 are scheduled (Step 3b).

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-098 | WP-1: `AUDIT_PSEUDONYM_KEY` (≠ `CLINICAL_FIELD_KEY`); `config/audit-pseudonymise.v0.json` event list (ticket.created, review.queued, checkin.recorded, booking.requested, booking.cancelled); actor stored as `p:`+HMAC; `rights.ts` export still complete; `tools/audit-reidentify.mjs` with required reason; never touch old rows | Brief WP-1 | build item | not built (MP §2.4) | lawyer + clinician sign the event list (LAWYER-AND-CLINICIAN-UNSIGNED) | COVERED (START Step 3b → DSD D4) | — |
| S-099 | WP-2: refuse to start in production if any secret matches SHA-256 denylist `config/known-test-secrets.v0.json` (CI secrets public in `ci.yml:40–41`); test that `ci.yml` changes force denylist update | Brief WP-2 | build item | not built | — | COVERED-VIA-MASTER-PLAN (MP §2.4 "None of WP-1 to WP-8 is built") — not scheduled in START | — |
| S-100 | WP-3: crypto v2 key ring (`FIELD_KEYS`, `FIELD_ACTIVE_KEY_ID`), HKDF per-purpose subkeys, closed purpose enum, envelope `MCS2‖keyId‖iv‖tag‖ct`, AD `mcsa:v2:purpose:rowRef`, `seal()/open()`, v1 fallback while `ALLOW_LEGACY_FIELD_FORMAT` ≠ false | Brief WP-3 | build item | not built (`crypto.ts` has no MCS2/`seal(`, MP §8) | — | COVERED (START Step 3b → DSD D1 "before any v2 row is written") | — |
| S-101 | WP-4: move every call site to v2 (4a tickets — crisis path must still fail open; 4b check-ins; 4c expert reg numbers; 4d TOTP + MFA pending; 4e seed tool); done when no `encryptField(` outside `crypto.ts` | Brief WP-4 | build item | not built | crisis path (4a: test-first) | COVERED-VIA-MASTER-PLAN (MP §2.4, P1-10b) — not an explicit START step | — |
| S-102 | WP-5: `tools/reencrypt-fields.mjs` (idempotent, batched, dry-run default, counts only, audit event); `docs/security/key-rotation.md` runbook; set `ALLOW_LEGACY_FIELD_FORMAT=false` after zero v1 rows | Brief WP-5 | build item | not built | operator runs `--apply` in production | COVERED-VIA-MASTER-PLAN (MP §2.4 "no … key-rotation docs") | — |
| S-103 | WP-6: Tier-1 test that no notification row reveals crisis/ticket/distress/review/flag/safe or any lexicon word after ticket, distress item, check-in | Brief WP-6 | build item (test) | not built | crisis path | COVERED-VIA-MASTER-PLAN (MP §2.4) — not scheduled in START | — |
| S-104 | WP-7: public no-JS `/official` page (domains, WhatsApp discovery number, handles, "We will never ask you for…") from `config/official-channels.v0.json`; null → "being confirmed"; no `tel:`/`wa.me` unless set; ≤2 taps from Help; 5 languages or marked incomplete | Brief WP-7 | build item | not built (MP §2.4 "no `/official` route") | operator supplies values; COPY-UNREVIEWED | COVERED-VIA-MASTER-PLAN (MP §2.4) — not scheduled in START | consistent (WhatsApp discovery-only) |
| S-105 | WP-8: `docs/security/limits.md` (phone compromise, screenshots, timing/metadata, malicious insider with DB+keys, MD5 monitor hashes, legacy raw-id rows, PQ transport unverified, no enclaves) | Brief WP-8 | build item | not written | — | COVERED-VIA-MASTER-PLAN (MP §2.4) | — |
| S-106 | Per-man keys and crypto-shredding: DO NOT BUILD until lawyer/clinician set retention per record type | Brief "Gated items" 1 | do-not-build | gated | lawyer, clinician | CONFLICT IN HANDOFF: START Step 3b schedules DSD D3 per-man keys "after the operator confirms" (DSD lists "the lawyer on retention" as a dependency) | No canonical line; handoff must keep the lawyer gate |
| S-107 | Key vault + 2-of-3 recovery key: DO NOT BUILD; meanwhile keys in host secret store and operator's password manager | Brief "Gated items" 2 | do-not-build | gated | §12.2, §12.3 | PARTIAL (DSD D2 production managed key service is §12.2) | — |
| S-108 | Post-quantum TLS operator test (`openssl s_client … -groups X25519MLKEM768`) | Brief "Gated items" 3 | launch gate | operator task | §12.2 | COVERED-VIA-MASTER-PLAN (MP §4 Hosting) | — |
| S-109 | Branch protection: required PR, passing checks, CODEOWNERS review on `triage.ts`, `api/crisis/**`, `service-worker.ts`, `help-card.html`, `config/triage*.json`, `config/lexicon*.json` | Brief "Gated items" 4 | build item (repo setting) | not done | operator (GitHub setting) | NOT COVERED | — |
| S-110 | Per-WP rules: one WP per session/PR; re-verify file:line and stop on mismatch; tests first; no new dependencies; never rewrite `audit.log` rows; report REAL/STUBBED/NOT BUILT | Brief §0 | rule | decided (brief) | §12.3, §12.5 | COVERED (START §3 "Synthetic data only. Never rewrite audit.log rows"; test-first) | — |
| S-111 | Definition of done: WPs 1–8 merged; `two-queues`, `store-isolation`, `staff-authz`, `log-scan`, `monitor-boundary` audits green; tier-1/unit/e2e green; operator has report + rotation runbook | Brief DoD | launch gate | not met | — | COVERED-VIA-MASTER-PLAN (MP §2.4) | — |
### 6. CLAUDE_CODE_BRIEF_slow_network_tests.md (against `0b0dd837`)

Handoff note: START/AMENDMENT/MP do not say whether this brief was built (MP §4: "Five network-fault specs exist"). The Toolchain doc §2 (read from `build/st5` b467b27) lists existing specs `slow-network`, `slow-response`, `offline-cold-open`, `offline-queue`, `crisis-path` and a `tools/netem.md`, so the brief appears built by b467b27. Which of its individual checks exist was **not verified** here (no repo access in this task).

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-112 | `config/network-profiles.v0.json`: `lighthouse-3g` (150 ms, 200,000 B/s down, 93,750 B/s up, sourced) and `harsh` (all null, NEEDS-SOURCE) | Slow §3 | build item | likely built by b467b27 (Toolchain §2 lists `slow-network` spec); config file itself not confirmed | operator supplies `harsh` values | PARTIAL: START Step 8 measures targets with "the Playwright fault specs"; this config not named | — |
| S-113 | A profile with any `null` skips visibly ("harsh profile NOT RUN — needs sourced values"); never invent values | Slow §3 | rule | proposal | — | NOT COVERED | — |
| S-114 | `tests/e2e/slow-network.spec.ts` (Chromium CDP throttling, prod build) hard checks: cold `/help` under 3G shows every number from `crisis-lines.json` as `tel:`; "I'm not safe" under 3G shows numbers straight after tap; connection dropped mid-request → numbers stay, no "sent"/"will contact" claim | Slow §4 checks 1–3 | build item (test) | spec exists at b467b27 per Toolchain §2; checks not verified | crisis path (tests only) | PARTIAL: START Step 2b guard test (JS off, offline, <50 KB) and Step 8; throttled checks not named | — |
| S-115 | First check and record whether CDP throttling applies to service-worker requests | Slow §4 | build item | not done | — | NOT COVERED | — |
| S-116 | Measured only: time-to-visible + bytes per profile for `/`, `/help`, signed-in home; whether a ticket reached the DB within the 12 s client timeout; `test-results/network-report.json` copied to CI output | Slow §4 items 4–5, §5 | build item | not built | — | PARTIAL (START Step 8 measurement of emergency targets) | — |
| S-117 | No time budgets until the operator sets them from the first real report | Slow §5 | open question | operator | operator | COVERED (START §5 "the emergency targets T1–T8 … waiting on the operator") | — |
| S-118 | `tools/netem.md` packet-loss documentation, local only, never in CI | Slow §6 | build item (doc) | exists at b467b27 per Toolchain §2 | — | COVERED (built; START Step 0 copies the repo as is) | — |
| S-119 | Tests must not read `EXPECTED_TELS` literals; no production code change; CI e2e must not become flaky | Slow §2 | rule | decided (brief) | — | COVERED (START §3 "Never type a phone number") | — |
| S-120 | F-009: "I'm not safe" ticket is fire-and-forget (`wire.js` ~453; `MockupApp.svelte` ~144, 12 s abort); keep on phone and retry; translated strings still need no-promise check | Slow "Finding F-009" | build item | not built; decided 17 Oct as A+B (canonical "Also in force") | crisis path (test-first, alone) | COVERED (START Step 2 → MP §2.2 item 3) — translated-string no-promise check NOT COVERED | — |

### 7. CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md (against `0b0dd837`)

Handoff note: MP §2.10 (A1-26, accepted 31 Oct) retires this brief and merges it into the distress-review-outcomes proposal (not in my read list); MP §5 lists the safeguards to carry over. No START step schedules the outcomes build.

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-121 | Every distress review ends in a recorded next step: five outcomes replace "Mark reviewed" (professional, invite, refer, wait, no action); no default; "No action" not first | F-008 §3b | build item | not built at `0b0dd837` | crisis path; clinician | NOT COVERED as a build step (MP §5 lists only the safeguards) | consistent with canonical 25 Oct Q45 "five outcomes, no default" |
| S-122 | Migration adds `outcome`, `outcome_reason`, `follow_up_at`, `ticket_ref`, `referral_ref`; status adds `waiting`; backfill `legacy`; DB constraints (reviewed ⇒ outcome ≠ waiting; no_action reason ≥10 chars; waiting ⇒ follow_up_at) | F-008 §3a | build item | not built | — | PARTIAL: MP §2.4/§9 A1-26 "next free migration" (0022 taken) | Brief's file name `0022_review_outcomes.sql` superseded (0022 is `0022_webauthn.sql`, MP §2.4) |
| S-123 | Code never writes `'legacy'` (test) | F-008 §3a, test 9 | rule | proposal | — | COVERED-VIA-MASTER-PLAN (MP §5 safeguards) | — |
| S-124 | "Bring in a professional": re-check `crisis_features` consent at action time; tier 1 "may be in danger now" / tier 2; `raiseTicket` gains `tier` honoured only for `source='manual'`; no text passed | F-008 §3b.1 | build item | not built; CLINICIAN-UNSIGNED (who may choose tier 1, wording) | clinician; crisis path | PARTIAL (MP §5 "consent re-checked at action time") | — |
| S-125 | "Invite him to talk": content-free `System` notification behind `inviteEnabled` (default false); no thread opened from `/review` | F-008 §3b.2 | build item | not built; operator open question | operator | PARTIAL (MP §5 "outreach behind a default-off switch") | Canonical 19 Oct "Reaching a man" replaces staff-outreach with the ask-first notice/care thread; whether it covers distress-review items is open (MP §11.1 item 7) — spec's invite nudge must yield |
| S-126 | "Refer to a service": only directory records with `numberState='dialled'` and `status='human-verified'`; empty-directory case hides button with fallback copy (test); GBV routing first for `legal_open` | F-008 §3b.3 | build item | not built (directory had 0 records) | — | PARTIAL (MP §5 "an empty-directory test") | — |
| S-127 | "Waiting, follow up at…" 1–72 h; waiting items reappear above new items after `follow_up_at` | F-008 §3b.4 | build item | not built | — | PARTIAL (MP §5 "a 1–72 h follow-up window") | — |
| S-128 | Race: two parallel outcomes → exactly one succeeds (`WHERE status IN ('open','waiting')`, rowCount) | F-008 §3b, test 10 | build item (test) | not built | — | COVERED-VIA-MASTER-PLAN (MP §5) | — |
| S-129 | Audit `review.outcome_recorded` carries `{ itemId }` only; invite/refer text has no lexicon word, flag/review/distress or post text; man never told he was flagged | F-008 §2.4–2.5, tests 6, 11 | rule | LOCKED-derived | §12.5 | NOT COVERED explicitly (WP-6 test S-103 is related) | — |
| S-130 | `/review` must never hide/remove/warn/report a post; `two-queues.mjs` stricter: `/review` must not import `dm.ts` or call `openThread` | F-008 §2.2, §4 Audits | rule / build item | LOCKED (two queues) | §12.5 | NOT COVERED (new audit rule not scheduled) | — |
| S-131 | Reviewer UI: real `<button>` per outcome ≥48 px, no gesture-only handlers, in-page confirmations (no `alert`/`confirm`), new header line | F-008 §3c | build item | not built | — | NOT COVERED | — |
| S-132 | E2E: moderator signs in → reason → queue → professional tier 1 → on-call expert sees the broadcast | F-008 §4 | build item (test) | not built | crisis path | NOT COVERED (depends on Tier-1 alert, MP §2.2 item 7) | — |
| S-133 | "Suggest a grootman" outcome: do not build | F-008 §3b | do-not-build | gated | §12.6 | COVERED (START Step 6: grootmen placeholders only) | — |
| S-134 | `REVIEWERS` reviewing the distress queue includes moderators (brief's actor) | F-008 §3b | rule | as built | — | CANONICAL-ONLY: 31 Oct (rota + staff moderators + admin break-glass); MP §2.2 item 10 still targets "on-call rota only" | MP §2.2 item 10 and §6 "No distress queue for moderators" are stale against canonical 31 Oct; canonical wins |
### 8. MCSA_Trust_Optimisation_and_Maintenance_v1.md (23 Sept; grounded in ledger L1–L28)

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-135 | Promise register: one row per in-app promise, in exact words; no row may read Backed without a named test/audit/code path; new promise may not ship without a row | Trust §2 rules | rule | proposal (doc) | — | NOT COVERED | consistent with canonical "Honest by default" |
| S-136 | A Conflict row blocks any public launch until the words or the system change | Trust §2 rules | launch gate | proposal | — | NOT COVERED | — |
| S-137 | Audit that fails when on-screen promise copy has no register row | Trust §2 "Future build item"; §7 item 8 | build item | not built | — | NOT COVERED | — |
| S-138 | Resolve copy conflicts: A2 consent "12 months" retention; A2 "hosting is in South Africa"; E2 credentials "reviewed … within five days, then deleted" | Trust §2, §7 item 2 | build item (copy) | trust debt (23 Sep) | lawyer, clinician (retention) | PARTIAL: MP §12.2 "Do not claim … hosting is in South Africa … data deleted after 12 months" (demo claims only); in-app copy fix NOT COVERED | — |
| S-139 | Round-trip audit of POPIA s23 access / s24 deletion endpoints | Trust §2 row "He can see and delete his data" | build item (test) | outstanding | — | NOT COVERED | — |
| S-140 | Dedicated test for "Your handle, never your name" composer promise | Trust §2 | build item (test) | no dedicated test | — | NOT COVERED | — |
| S-141 | E3 "name and registration stay off the profile" and E1 "A person reads this, not a model" — unbacked until built | Trust §2 | build item | unbuilt | — | NOT COVERED | E3 vs canonical 24 Oct: men see a pro's real name, profession and verified badge with registration number in profile detail — spec's E3 promise loses |
| S-142 | Decide whether declining crisis-features consent still allows human review of GBV disclosures; if not, say so plainly in consent wording | Trust §3, §7 item 3 | open question | open | operator, clinician, lawyer | COVERED-VIA-MASTER-PLAN (MP §5 B-44 "his wording must say so"; §11.1 item 46 F2-18 GBV-hold question) | — |
| S-143 | Lawyer-reviewed written protocol on mandatory reporting and duty to warn; no registered professional takes a real shift before it exists | Trust §3, §7 item 4 | launch gate | not commissioned | lawyer | PARTIAL: canonical 19 Oct "Mandatory-reporting and duty-to-warn rules are set with the lawyer (OPEN)"; START §5 lawyer items; no gate in START | — |
| S-144 | Staff-trust addendum (`OPERATOR_STAFF_TRUST_v1.md`): notice of what is recorded, detector page, read-only own audit record, signed clinical rules, staff status strip (ST4), claim leases (ST5), practice shifts before real ones | Trust §3, §6, §7 item 6 | build item | "none of it is built" (23 Sep); claim lease later present (Backend M-11 lease reclaim) | clinician (lease length) | PARTIAL: MP §6 ST1–ST7 approved 4 Oct and one "what the system watches about you" page; `claimLeaseSeconds` clinician item (MP §11.1 item 24); status strip, practice shifts, own-audit view NOT COVERED | — |
| S-145 | Name a clinician to sign the clinical rules; no unsigned clinical config reaches production | Trust §4, §5, §7 item 5 | launch gate | not named | clinician | COVERED-VIA-MASTER-PLAN (MP §12.3 pilot gate; §11.1 item 25 "Every triage value is CLINICIAN-UNSIGNED") | — |
| S-146 | Crisis numbers: dial the seven; source the police and ambulance lines from official pages rather than test calls | Trust §2 last row, §7 item 1 | launch gate | open (none dialled) | §12.4 | COVERED (START §3 numbers only from `crisis-lines.json`; canonical 31 Oct ruling) | Matches canonical 31 Oct (police/ambulance checked against official source); MP §0.1/§10/§11.w2 item 26 still "held" — MP is stale, canonical wins |
| S-147 | Before every release: re-verify crisis numbers, walk the promise register, run every audit, confirm no unsigned clinical config in production | Trust §4 | rule (cadence) | proposal | §12.4 | NOT COVERED | — |
| S-148 | Monthly: dial every crisis number and update checked date; game day (server down, DB down, roster empty, load-shedding); review every alert incl. false alarms, log threshold changes | Trust §4 | rule (cadence) | proposal | operator | NOT COVERED (game days exist in CI, MP §4) | Monthly dialling of police/ambulance conflicts with canonical 31 Oct (official-source check, not test-dialled) for those two lines |
| S-149 | Quarterly restore drill from backup and incident runbook re-read; six-monthly OWASP SAMM review and CIS CSAT re-run | Trust §4 | rule (cadence) | proposal | §12.2 (host) | NOT COVERED | — |
| S-150 | Copy change → promise-register review; changed consent wording creates a new version; staff notices need re-acknowledgement; clinical change → new signed version shown to staff | Trust §4 | rule | partly built (consent versioning L14) | clinician | NOT COVERED | — |
| S-151 | Crisis card cache hazard: on a number change publish at once, bump card version so phones re-cache, keep "checked on" date visible, CI confirms new card replaces old in cache | Trust §4 | build item | not built | crisis path | NOT COVERED | — |
| S-152 | Trust measured without watching people: promise coverage count, number freshness, time to claim Tier-1, rights-request times, consent withdrawals by purpose, directory "did this help?", reports/complaints, staff notice/practice/unsigned-rule counts; below 30 report count only | Trust §5 | build item | proposal | — | NOT COVERED | — |
| S-153 | Written emergency procedure to correct a wrong crisis number (override route cannot change a number); decide if a wrong row may be withdrawn at once | Trust §6, §7 item 7 | build item (procedure) / open question | not written | operator; §12.4 | NOT COVERED | — |
| S-154 | Suspected breach: evidence pack and s22 clock start automatically (resilience AD6, specified) | Trust §6 | build item | specified, not built | lawyer | COVERED (AMENDMENT §4b S6 evidence export + s22 template, START Step 3c) | — |
### 9. MCSA_Research_Programme_and_AI_DDIL_v1.md (19 Oct, Part D 20 Oct; "PROPOSAL. Nothing in it is built")

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-155 | No study starts before a registered REC approves (NHREC v3.2, POPIA s27(1)(d)); competition shows design + synthetic data only | Research §0 | launch gate | decided (canonical 19 Oct) | ethics committee | COVERED-VIA-MASTER-PLAN (MP §12.3 pilot gate) | — |
| S-156 | No model scores or predicts conditions in individual men (HealthLeap-style prediction removed) | Research §0 | do-not-build | decided 19 Oct (operator) | §12.5 | COVERED (AMENDMENT §4d "never … deciding anything about a man") | — |
| S-157 | Research questions R1–R8 (time to human, referral funnel, brotherhood & WHO-5 cohort, help-seeking change, offline help-seeking, equity, what men value, staff wellbeing) with consent tiers | Research §A2 | build item (instrumentation) | proposal | ethics committee; instruments "to choose with PhD partner" | NOT COVERED (no build step for research data capture) | — |
| S-158 | R9 optional clinician-governed validation sub-study; PHQ-8 unless a clinician runs the crisis route for PHQ-9 item 9; aggregates only; nothing shown or acted on automatically | Research §A2, §A4, §6 | build item | decided 19 Oct (kept) | clinician, ethics committee | PARTIAL: MP §2.2 item 16 (PHQ-9 item 9 rule, "when the PHQ-9 is built"); R9 study NOT COVERED | — |
| S-159 | Consent tiers A/B/C kept separate from POPIA consent; Tier B random research ID per study; account↔ID link held by a data custodian who is not the analyst; withdrawal stops use | Research §A3 | rule / build item | decided (tiers, canonical) | ethics committee, lawyer | PARTIAL (MP §5 per-study tokens are pseudonymous PI, F1-15); custodian separation NOT COVERED | — |
| S-160 | Output protection: suppress <10, round to 5, secondary suppression, no % on small denominators; two-person sign-off on every release; public release register; Five Safes tiers 0–2 | Research §A5 | rule / build item | decided (k≥10); release register proposal | — | PARTIAL: MP §5 automatic disclosure checks (B-50); two-person sign-off and public release register NOT COVERED | consistent (canonical 25 Oct adds dominance/zero checks + overlapping-query guard) |
| S-161 | Research console: synthetic twin (same schema), automatic disclosure check before human second check, every query logged in audit chain with purpose tag; demo shows a suppressed cell blocked and a release logged; DP noise later | Research §A6 | build item | proposal; canonical 31 Oct "build a non-AI research console on synthetic, aggregate data (k ≥ 10)" | — | COVERED-VIA-MASTER-PLAN (MP §9.w2 G1-57; AMENDMENT §3 row 6) — no build step in START or MP §2 tiers | "Run on real data behind the wall" conflicts with canonical 31 Oct synthetic/aggregate scope for now — spec loses until ethics + lawyer |
| S-162 | What men get back: "Your data helped" receipts, quarterly "you said, we did", incentives only if REC decides | Research §A7 | build item | proposal | ethics committee | NOT COVERED | — |
| S-163 | Learned models stay off the crisis path; statistics and fixed rules allowed elsewhere | Research Part B rule | rule | LOCKED | §12.5 | COVERED (START §3; AMENDMENT §4d) | — |
| S-164 | Signal-aware delivery: link-quality moving average picks batch size, retry timing, text-only mode | Research Part B table | build item | DEMO, decided | — | COVERED (AMENDMENT §4a item 3, Step 3c) | — |
| S-165 | Priority queue: crisis → consent → check-in → bookings → posts → reactions → media (DG3) | Research Part B, §D3 DG3 | build item | partly built; extend | crisis path | COVERED (START Step 2 → MP §2.2 item 2 "queue order") | consistent (canonical 20 Oct crisis → consent → check-in) |
| S-166 | Trained compression dictionary from public content | Research Part B | build item | ROADMAP; browser support unverified | — | NOT COVERED (roadmap) | — |
| S-167 | On-phone pre-sort + misspelling-proof matcher in 5 languages | Research Part B | build item | built (English); 5 languages planned | clinician + native speakers (word lists) | COVERED (AMENDMENT §4a item 1; MP §5 B-10, B-49) | — |
| S-168 | Offline BM25 search over saved lessons, directory, help | Research Part B | build item | DEMO | — | COVERED (AMENDMENT §4a item 5) | AMENDMENT says "public content"; directory/help fit |
| S-169 | Read-aloud with the phone's own voices offline | Research Part B | build item | DEMO; voices unverified | — | COVERED-VIA-MASTER-PLAN (MP §7 Voice: phone voices for long content, labelled) | — |
| S-170 | Spaced repetition (SM-2) on the phone | Research Part B | build item | DEMO | — | COVERED (AMENDMENT §4a item 5) | — |
| S-171 | "Get ready" prefetch before his booking, crew huddle, next lesson | Research Part B | build item | NEW, proposed | — | NOT COVERED | — |
| S-172 | His own dead-zone forecast from his phone's sync history (no location), on phone only, switch-off, explained in plain words | Research Part B, §6 | build item | approved 19 Oct (operator) | — | PARTIAL: setting ST-17 is a screen of record (Screens List line 3288 → START Step 5); the forecast logic NOT COVERED | — |
| S-173 | CRDT merging for goals, drafts, safety plan | Research Part B | build item | ROADMAP | §12.3 | NOT COVERED (roadmap) | consistent (canonical 20 Oct: sync stays our own code; PowerSync revisit later) |
| S-174 | Region outage detection (CUSUM on opt-in sync failures by province) → staff told, roster widens | Research Part B | build item | DEMO (synthetic) | — | PARTIAL (AMENDMENT §4a item 5 anomaly detection CUSUM/EWMA) | — |
| S-175 | Load-shedding awareness for pre-sync and roster: design now, build after; schedule source later | Research Part B, §6 | build item | decided 19 Oct: design only | §12.3/§12.2 (likely paid source) | NOT COVERED | — |
| S-176 | Failure-pattern clustering (device × failure) on telemetry; XGBoost sync-failure prediction (roadmap) | Research Part B | build item | DEMO / ROADMAP | §12.3 (XGBoost) | PARTIAL (AMENDMENT §4a item 5 "clustering of telemetry"); XGBoost NOT COVERED | — |
| S-177 | DDIL test rig: four network conditions in CI | Research Part B | build item | built (L88 + five-browser CI); extend | — | COVERED (START Step 8 Playwright fault specs) | — |
| S-178 | Research shown to judges (synthetic): console, R1/R2, R5, R3 labelled "association, not cause" | Research §6 | build item (demo) | decided 19 Oct | — | PARTIAL (console via MP §9.w2); R1/R2/R5/R3 demo views NOT COVERED | — |
| S-179 | Phone modes Best experience / Offline-ready / Battery saver, trade-off shown on every switch, fine-tuning, low-battery offer never auto-switches; "Help always works, in every mode" (help card, ticket + retry, queued words, status line) | Research Part C C1, C3 (N113) | build item | decided 19 Oct | — | COVERED (START Step 5: N113 is a screen of record, Screens List line 328; AMENDMENT §5 image pipeline per mode) | — |
| S-180 | Dark theme excluded as a §12.5 stop | Research Part C C1 "Not included" | do-not-build | 19 Oct | — | n/a | **Superseded:** canonical 6 Nov "dark by default, with a light option" — spec loses |
| S-181 | Measure battery/data per mode on the demo phone (data per session, requests/hour, CPU time); report only measured numbers | Research C4 | build item | not done | — | NOT COVERED | — |
| S-182 | No reverse-engineering or cloning of Palantir; build the patterns ourselves; no sync product | Research §D1, §D2 | do-not-build / rule | decided 20 Oct | — | CANONICAL-ONLY: 20 Oct (not restated in START) | — |
| S-183 | DG1 duplicate send → U1 DB column, U2 server ignores repeat and raises ticket once, U3 marker on live + queued check-ins | Research §D3–D4 | build item | not built | crisis path | COVERED (START Step 2 → MP §2.2 item 1) | — |
| S-184 | DG2 two tabs can flush the same queue → U4 one tab sends at a time (browser support checked first) | Research §D3 DG2, §D4 U4 | build item | not built | crisis path | NOT COVERED (MP §2.2's six items omit DG2; canonical 20 Oct lists it as a gap to fix) | — |
| S-185 | U5 consent sent before check-ins | Research §D4 U5 | build item | not built | crisis path | COVERED (MP §2.2 item 2 queue order) | — |
| S-186 | U6 visible sync line | Research §D4 U6 | build item | not built | — | COVERED (START Step 2c tick model; C07 status line) | — |
| S-187 | U7 REA audit of our own build, in Claude's cloud workspace only, never on laptop or as a dependency | Research §D1, §D4 U7 | build item | decided 20 Oct | §12.3 if ever a dependency | NOT COVERED | — |
| S-188 | DG4 / U8 design note for "only what changed" reads (feed, notifications reload in full) | Research §D3 DG4, §D4 U8 | build item (design note) | not done | — | NOT COVERED | — |
| S-189 | U9 F-009 offline crisis ticket after U1–U3, own brief, test first, alone, shown to operator; until U9 a help request is never queued | Research §D4 U9 | build item / rule | decided 17 Oct; not built | crisis path | COVERED (START Step 2 → MP §2.2 item 3) | — |
### 10. MCSA_USSD_Layer_Spec_v1.md (28 Oct, DRAFT; "Nothing here is built or tested")

Handoff note: START and AMENDMENT never mention USSD. MP mentions it only as copy rules (§3, §7), a "build P1-29 together with the USSD spec (DRAFT)" line (§5) and open items (§11.1 item 23; §11.w2 item 17). The canonical 28 Oct "Before building" list is the gate.

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-190 | USSD layer covering all four loop steps (Help now, Meet-ups near me, A small step today, Talk to a grootman, Language) | USSD menu | build item | DRAFT, nothing built (canonical 28 Oct) | §12.2 (paid provider), clinician, lawyer | COVERED-VIA-MASTER-PLAN as DRAFT only (MP §5 "together with the USSD spec (DRAFT)"); no build step | — |
| S-191 | Never linked to an app account; stored in the separate channel store | USSD rule 5 | rule | LOCKED (operator 28 Oct) | §12.5 | COVERED-VIA-MASTER-PLAN (MP §10 item 9) | — |
| S-192 | A doorway to people: every branch ends with a person or a verified number | USSD rule 1 | rule | proposed (canonical 28 Oct "to confirm") | — | NOT COVERED | — |
| S-193 | He never types anything about how he feels (menus only; clear-text network) | USSD rule 2 | rule | proposed | — | NOT COVERED | — |
| S-194 | Help first: "Help now" is option 1; verified numbers within 2 screens | USSD rule 3 | rule | proposed | crisis path | NOT COVERED | — |
| S-195 | Store only callback/SMS number, delete when done; menu taps as counts only (groups ≥10) | USSD rule 4, Data table | rule | proposed | lawyer (retention) | COVERED-VIA-MASTER-PLAN (MP §5 lifecycle missing for USSD callback, F1-15; §11.1 item 29, 41 B-56) | — |
| S-196 | No AI; callback is a human | USSD rule 6 | rule | LOCKED-derived | §12.5 | COVERED (START §3 no AI on crisis path) | — |
| S-197 | Neutral on shared phone: titles "MCSA" only; test whether the dialled code stays in call history on real handsets | USSD rule 7, Before-built 3 | rule / launch gate | proposed | — | PARTIAL (MP §3 copy rule: titles "MCSA" only); handset test NOT COVERED | — |
| S-198 | Five languages, each screen native-reviewed and re-counted; ≤160 chars; ≤5 options; "0 Back" everywhere (R17) | USSD rules 8–9 | rule | proposed | native speakers | PARTIAL (MP §7 160-char limit, H17) | — |
| S-199 | Start screen "MCSA. Free & private." | USSD menu Start | do-not-build (as worded) | DRAFT | — | MP §3/§5 (B-53): drop "Free & private"; never "free" until zero-rating contracted, never "private" | Conflicts with canonical 28 Oct (USSD "is plain text on the network") and honesty rules — spec loses |
| S-200 | 1.2 "A counsellor calls me": content-free request to the on-call rota (source "ussd"); no one free → told plainly + numbers | USSD 1.2 | build item | DRAFT | crisis path (test-first, alone); clinician | NOT COVERED (no build step) | consistent ("No counsellor free → numbers") |
| S-201 | 1.3 "Someone else is in danger" and 1.4 "Things are hard at home" (help-first, never perpetrator-framed; GBV lines) | USSD 1.3–1.4 | build item | DRAFT; wording needs clinician sign-off | clinician | NOT COVERED | — |
| S-202 | Meet-ups near me: province → town → staff-entered public events; opt-in SMS reminder | USSD 2 | build item | DRAFT | §12.3 (SMS sender) | NOT COVERED | — |
| S-203 | A small step today: steps ≤106 chars from the clinician-reviewed library; weekly SMS opt-in, stop by one reply, quiet hours | USSD 3 | build item | DRAFT | clinician | NOT COVERED | — |
| S-204 | Talk to a grootman: request to coordinator (founders); crews near me; crisis → Help now first | USSD 4 | build item | DRAFT | §12.6 | NOT COVERED (START Step 6: grootmen placeholders only) | — |
| S-205 | Callback opening line neutral ("Hi, it's MCSA returning your call…"), clinician-signed | USSD Risks | rule | proposed | clinician | NOT COVERED | — |
| S-206 | Grootman calls need masked calling or an MCSA line | USSD Risks | open question | open | §12.2 | NOT COVERED | — |
| S-207 | Competition shows USSD as a labelled design (screens as text), not working USSD | USSD Risks | rule | proposed | — | NOT COVERED | — |
| S-208 | Help branch should be free to him (zero-rated) or "Any man, any phone" breaks | USSD Cost | open question | Claude's view; cost skipped by operator | §12.2 | COVERED-VIA-MASTER-PLAN (MP §11.1 item 23 zero-rating; §11.w2 item 17 costs) | — |
| S-209 | Before building: survey remote men; two provider quotes; handset tests; clinician + lawyer sign-off; §12 decisions; callback path test-first and alone | USSD "Before it's built" | launch gate | canonical 28 Oct | clinician, lawyer, §12.2 | CANONICAL-ONLY: 28 Oct only; NOT in START/AMENDMENT/MP steps | — |

### 11. MCSA_AI_Placement_and_Net_v1.md (17 Oct; "PLAN. Nothing … built"; kept in force by canonical "Also in force")

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-210 | C1 rule-based two-axis triage, clinician-owned tier rules; reachability never lowers the tier | Placement §1A C1 | rule | built; CLINICIAN-UNSIGNED | clinician | COVERED-VIA-MASTER-PLAN (MP §11.1 item 25) | — |
| S-211 | C2 multilingual misspelling-proof matcher (edit distance, phonetic keys, SMS/kasi normaliser) raising only a human review item; clinician sign-off on variants; measured false-match rate | Placement C2 | build item | approved 17 Oct; not built | clinician; native speakers | COVERED (AMENDMENT §4a item 1, Step 3c) | — |
| S-212 | C3 property-based tests (fast-check) on claim/lease/fallback logic beside Alloy | Placement C3 | build item | Alloy built; property tests to add | crisis path | COVERED (AMENDMENT §4a item 2) | — |
| S-213 | C4 signal-aware ticket delivery: send now → retry → keep on phone → pre-filled SMS to a helpline he taps himself; numbers first | Placement C4 | build item | new (F-009 A+B + this) | crisis path | PARTIAL: F-009 A+B COVERED (MP §2.2 item 3); signal-aware COVERED (AMENDMENT §4a item 3); pre-filled self-tap SMS step NOT COVERED | — |
| S-214 | C5 Erlang C staffing + integer-programming rota + `roster-sim.mjs` | Placement C5 | build item | simulator built; Erlang C/optimiser new | §12.3 (solver) | COVERED (AMENDMENT §4a item 4) | — |
| S-215 | C6 deterministic alert routing order (same language → on-call status → backup); every on-call expert still gets the broadcast | Placement C6 | build item / rule | new; broadcast LOCKED | §12.3 (sender) | PARTIAL (MP §2.2 item 7 Tier-1 alert; MP §10 item 5); routing order NOT COVERED | — |
| S-216 | O1 demand forecasting from aggregate counts (≥10) | Placement §1B O1 | build item | plan | — | COVERED (AMENDMENT §4a item 5 Holt-Winters) | — |
| S-217 | O2 anomaly detection (isolation forest / CUSUM) on Block M system health | Placement O2 | build item | plan | — | COVERED (AMENDMENT §4a item 5; §4b S1–S2) | — |
| S-218 | O3 clustering on network telemetry only, never on members | Placement O3 | build item / rule | plan | — | COVERED (AMENDMENT §4a item 5) | — |
| S-219 | O4 near-duplicate detection (MinHash/SimHash) for spam and fake-distress floods; flags for humans; never on help route | Placement O4 | build item | plan | — | COVERED (AMENDMENT §4a item 5) | consistent (canonical 19 Oct rules-only near-duplicate detection) |
| S-220 | O5 OCR of registration numbers to pre-fill verification; human decides; no face matching | Placement O5 | do-not-build (for now) | plan | lawyer | COVERED as excluded (MP §2.7, §5 "credential OCR … off") | Canonical 24 Oct: pro verification pre-fill E2 "off until legally cleared. Not built now" — spec's placement loses for now |
| S-221 | O6 text-to-speech on-device where possible; no member text to a server | Placement O6 | build item | plan | — | COVERED-VIA-MASTER-PLAN (MP §7 Voice: native recordings + phone voices) | — |
| S-222 | O7(a) phone dictation for speaking instead of typing | Placement O7 | build item | voice input allowed everywhere (canonical 19 Oct) | lawyer (s72) | COVERED-VIA-MASTER-PLAN (MP §5 "No speech code is built"; first-use notice proposed) | — |
| S-223 | O7(b) professional session transcription behind the legal gate | Placement O7 | do-not-build | 30 Sep operator gate | lawyer | NOT COVERED (correctly) | Canonical 24 Oct: specs with "AI scribe … inside scope" are out of date — spec loses |
| S-224 | O8 semantic search (embeddings) over public content; queries not stored | Placement O8 | build item | plan | §12.3 (model) | PARTIAL (AMENDMENT §4a BM25 instead) | — |
| S-225 | O9 synthetic data generation with disclosure check before release | Placement O9 | build item | plan | — | NOT COVERED (demo is synthetic per canonical, but no generator/disclosure-check unit) | — |
| S-226 | O10 moderator assist on synthetic demo posts | Placement O10 | do-not-build | built L75, OFF | lawyer | COVERED (MP §2.8 keep OFF behind `AI_MODE`) | Canonical 19 Oct "Moderator AI: none for now" — spec's demo use loses |
| S-227 | 1C help-only probabilistic model on crisis path (page backup earlier) | Placement §1C | do-not-build | not lifted; recommendation: don't | §12.5 | COVERED (START §3 LOCKED rule) | — |
| S-228 | 1D excluded: recommender feeds, RL/bandits, sentiment/emotion classifiers on posts, machine translation, face recognition, image models on member content, GNNs | Placement §1D | do-not-build | decided (plan) | §12.5 | PARTIAL (AMENDMENT §4d "AI reading posts … never"); MT/face/RL not restated | — |
| S-229 | His Net: mutual consent by handle, either leaves silently, pseudonymous, up to 5 members + his grootman if both consent | Placement §2, §4 | build item | decided 17 Oct; not built | §12.6 (grootman part) | COVERED (START Step 6 → MP §2.3 "the Net"; Step 2a help card shows his Net) | — |
| S-230 | Net trigger: only his own "Call my net" button; no prompt after check-in or "I'm not safe" | Placement §4 | rule | decided 17 Oct | — | COVERED-VIA-MASTER-PLAN (MP §5 B-05) | §2 item 3's "Let your net know?" prompt is superseded within the same doc (§4) |
| S-231 | Net members receive handle + "asked for support" + optional line + "How to respond" card with numbers; no mood/post/crisis detail; no history; no pressuring read receipts | Placement §2 items 4–5, 8; §4 | build item / rule | decided 17 Oct | — | COVERED-VIA-MASTER-PLAN (MP §2.3 Net backend, unspecified detail) | — |
| S-232 | Net offline: request queues with one-time ID, screen says "not sent yet"; never replaces crisis path | Placement §2 items 6–7 | rule | proposed | crisis path | COVERED (START Step 2c status model) | — |
| S-233 | Net safeguards: abuse check (coercive control) with report route; net size/alerts never used in analytics; alert cap per member per week + pointer to their own support | Placement §2 items 8–9 | rule | proposed | — | NOT COVERED | — |
| S-234 | Our own safety plan (warning signs → coping → people/places → his Net → pros/lines → safer space); clinician reviews; never "Stanley-Brown" | Placement §4 | build item | decided 17 Oct; UNSIGNED | clinician | COVERED-VIA-MASTER-PLAN (MP §5 help path; START Step 2a shows safety plan on help card per canonical 20 Oct) | — |
| S-235 | Crisis alert backup: push first, SMS if unclaimed after N s; SMS gets the expert's number, never the man's | Placement §3 | build item | decided 17 Oct | §12.3 (sender) | COVERED-VIA-MASTER-PLAN (MP §2.2 item 7) | Canonical 31 Oct C-69 extends: push → SMS → escalation to clinical lead and operator; no automated voice call |
| S-236 | Free webinars without an account, audio by default with data warning on video, transcript + read-aloud | Placement §3 | build item | decided 17 Oct | — | NOT COVERED (no START/MP line) | consistent with canonical 24 Oct account-only-when-needed |
| S-237 | Data-free access via reverse-billing provider later; pitch never says "we are in talks" | Placement §3 | open question / rule | decided 17 Oct (later) | §12.2 | NOT COVERED | — |
| S-238 | Statutory-report route: build now; wording UNSIGNED until lawyer reviews | Placement §3 | build item | decided 17 Oct; not built | lawyer | NOT COVERED (canonical 25 Oct Q48 "Outside help with the statutory route behind it"; lawyer: who files statutory reports OPEN) | — |
| S-239 | Hybrid consultations (in-app + in-person referral); lawyer confirms HPCSA Booklet 10 | Placement §3 | build item / open question | decided 17 Oct | lawyer | COVERED-VIA-MASTER-PLAN (MP §11.1 item 31) | — |
| S-240 | Booking identity shared with consent, with that one professional only | Placement §3 | rule | decided 17 Oct | — | NOT COVERED | — |
| S-241 | Track 2/Track 3 pitch line "AI where it's safe, proof where life is at stake"; lexicon never presented as "AI clinical detection" | Placement §0, §1E | rule | decided | — | COVERED-VIA-MASTER-PLAN (MP §5 AI boundary; canonical 31 Oct Stage 3 AI) | — |
### 12. MCSA_NonLLM_AI_Register_v1.md (17 Oct, §20 added 19 Oct; operator decisions 17 Oct confirmed 31 Oct per AMENDMENT §4a)

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-242 | Matcher variants mechanical only (edit distance, sound-alikes, SMS/kasi rules), marked UNSIGNED; recall before/after on synthetic fixtures; shows why it matched | NonLLM "Operator decisions", §6, §18 item 1 | build item | decided 17 Oct; not built | clinician (sign-off later) | COVERED (AMENDMENT §4a item 1, Step 3c) | — |
| S-243 | Crisis-path proof: Alloy (built) + fast-check property tests | NonLLM §17, §18 item 2 | build item | Alloy built; property tests to add | crisis path | COVERED (AMENDMENT §4a item 2) | — |
| S-244 | Signal-aware delivery (moving averages / simple filter) | NonLLM §17, §18 item 3 | build item | decided; not built | crisis path | COVERED (AMENDMENT §4a item 3) | — |
| S-245 | Staffing maths: Erlang C + rota solver (hand-written or §12.3) + simulator (built) | NonLLM §17, §18 item 4 | build item | decided; simulator built | §12.3 (solver lib) | COVERED (AMENDMENT §4a item 4) | — |
| S-246 | Staffing outputs ship with plain-language formula, verified primary sources, labelled assumptions (operator/measured/UNSIGNED placeholder), worked synthetic example, known limits (Erlang C assumptions; simulator checks formula) | NonLLM §19 | rule | operator requirement 17 Oct | — | COVERED (AMENDMENT §4a item 4 "citing sources and explaining itself (register §19)") | — |
| S-247 | Off-path learned models on synthetic data, labelled: Holt-Winters forecasting, CUSUM/EWMA (+ optional isolation forest), telemetry clustering, MinHash/SimHash, BM25, SM-2, statistical synthetic data | NonLLM §5, §12, §14, §17, §18 item 5 | build item | decided 17 Oct | — | COVERED (AMENDMENT §4a item 5) — synthetic-data generator not named in AMENDMENT (see S-225) | — |
| S-248 | Read-aloud via browser's own speech + keyboard dictation, no new dependency | NonLLM §13, §18 item 6 | build item | DEMO | — | COVERED-VIA-MASTER-PLAN (MP §7 Voice) — not in AMENDMENT §4a list | — |
| S-249 | Credential OCR (tesseract.js) to pre-fill verification; human decides | NonLLM §1, §18 item 7 | do-not-build (for now) | DEMO in register; new dependency stop | §12.3, lawyer | COVERED as excluded (MP §2.7 "Not in the demo: credential OCR") | Canonical 24 Oct: verification pre-fill E2 off until legally cleared — register's DEMO verdict loses |
| S-250 | On-device room suggestion while typing (deterministic keyword match against room descriptions; nothing stored) | NonLLM §2, §18 item 8 | build item | DEMO | — | NOT COVERED | — |
| S-251 | Lesson/webinar "next up" from the lesson's own topic order + spaced repetition, not his behaviour | NonLLM §2 | build item | DEMO | — | PARTIAL (AMENDMENT §4a SM-2) | consistent (canonical 25 Oct next-lesson autoplay rules) |
| S-252 | Rule-based referral/expert matching (language, province, cost, availability) via plain graph algorithms | NonLLM §4, §18 item 8 | build item | DEMO | — | NOT COVERED | Canonical 20 Oct "Ask an expert: he picks the pro from the directory"; MP §11.w2 item 14 "no automated matching today" — matching may only filter/sort, he still picks |
| S-253 | Fraud-style sign-up detection as rules (velocity limits exist + duplicate detection) | NonLLM §11 | build item | DEMO as rules | — | NOT COVERED | — |
| S-254 | Excluded (NO): face match, medical scan/recognition, behavioural feed ranking, RL/bandits on reminders, GNNs, social-graph inference, classifying men's posts, VLMs, SAM, risk scores about men, learned spam classifier, member segmentation, diffusion stickers/art, deepfake/voice cloning, fuzzy logic on crisis path | NonLLM §1–§17 | do-not-build | decided (register) | §12.5 | PARTIAL (AMENDMENT §4d never-list covers reading posts / deciding about a man) | — |
| S-255 | Transcribing professional sessions: ROADMAP behind the legal gate (30 Sep) | NonLLM §13 | do-not-build | roadmap | lawyer | NOT COVERED (correctly) | Canonical 24 Oct: AI scribe out of scope in specs — loses |
| S-256 | Audio noise reduction on low-bandwidth audio consults (with call provider) | NonLLM §13 | build item | ROADMAP | §12.3 | NOT COVERED (roadmap) | — |
| S-257 | Bayesian "claimed in time?" model: NO for now (lock); ops roster-coverage Bayesian risk: ROADMAP | NonLLM §16 | do-not-build / build item | decided | §12.5 | COVERED (LOCKED, START §3); roster-risk roadmap NOT COVERED | — |
| S-258 | Privacy statistics: suppression + rounding now; differential privacy later | NonLLM §17 | build item | DEMO / ROADMAP | — | COVERED-VIA-MASTER-PLAN (MP §5 disclosure checks) | — |
| S-259 | Quiet hours: he chooses per type | NonLLM "Operator decisions" | rule | decided 17 Oct | — | COVERED (START Step 5 — Screens List N32 quiet hours) | Canonical 25 Oct pre-picks 22:00–07:00 editable in N32 — default comes from canonical |
| S-260 | "Did that help?": optional, one tap, never shown in a crisis | NonLLM "Operator decisions" | rule | decided 17 Oct | — | CANONICAL-ONLY: 25 Oct Q54 answer set (screens of record) | — |
| S-261 | Laya self-hosted: ROADMAP for sorting moderators' report queue (suggestion only, never distress queue) and directory records; not phone-side; not in demo | NonLLM §20 | do-not-build (now) | roadmap | §12.3, server cost | COVERED (AMENDMENT §4c "Not in the demo") | Register cites "the 29 Sep moderator-AI decision"; canonical 19 Oct "Moderator AI: none for now" supersedes it |
| S-262 | Jev: NO on any member data (offshore, no DPA, POPIA s72) | NonLLM §20 | do-not-build | decided | — | COVERED (AMENDMENT §4c) | — |
### 13. MCSA_AI_Helper_Proposals_v1.md (29 Oct; "BEST-ACHIEVED draft, not accepted"; canonical 29 Oct: proposal, not decided)

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-263 | Boundary table B1–B10: AI barred on help path/tickets, distress queue, worried flags, check-ins, held anger/harm posts, member & DM reports, mentor conversations, anything clinical; only B6 (reported posts) is even eligible, and on hold | Helper §U1 | rule | proposal restating LOCKED rules | §12.5 | COVERED (START §3; AMENDMENT §4d) | B2 says "Distress queue … On-call rota"; canonical 31 Oct adds staff moderators + admin break-glass (no AI either way) |
| S-264 | U3 rules-only organiser cards (no AI): on-call pro crisis tickets (source, tier, reachability, claim, lease, timeline), distress items (categories, lexicon version, legal_open, wait), worried flags, grouped reported-post cards, spam-burst card, coordinator queue with pre-filled match note, pro bookings | Helper §U3 | build item | proposal; waits for operator yes (G12) | operator (G12); regulatory adviser + clinician for B1–B3 cards (G10); §12.6 for grootman | NOT COVERED (canonical 29 Oct: "Waits for the operator's yes (G12)") | — |
| S-265 | Organiser never changes the decided queue order and never shows check-ins, journal, mentor conversations or counts of past reports about him | Helper §U3 | rule | proposal | — | NOT COVERED | — |
| S-266 | U4 AI summary on the organiser: not now | Helper §U4 | do-not-build | proposal | lawyer (s72) | COVERED (MP §3 "Keep moderation-assist OFF") | — |
| S-267 | U5 second opinion on B6 only, person-first, eight guarantees (person sees first; distress/GBV-marked posts never sent; two-queues unchanged; sensitive rooms never sent; removal never delayed; opt-in only on real posts; "your call" on screen; exact judged version) | Helper §U5 | do-not-build (until G0…G8b) | proposal with open serious findings | operator (G0 reopens "Moderator AI: none for now"), lawyer, ethics committee | COVERED as off (MP §2.8, §3) | Canonical 19 Oct "Moderator AI: none for now" and demo "AI spend $0" — any phase that calls paid AI loses until the operator reopens it |
| S-268 | Unsolved: how an earlier-version word-list flag and an "I'm worried" flag on the author block a post from AI; no sending phase may start until solved | Helper §U5 guarantee 2 | open question | unsolved (canonical 29 Oct) | — | COVERED-VIA-MASTER-PLAN (MP §5 "Known gap … AI Helper U5", B-62) | — |
| S-269 | G13: moderator's "needs a care person" escalation route (Q48 "On-call professional (care or risk to others)") that marks the post "never to AI", hands him to a person without touching the distress store, triggers the ask-first notice; needed with or without AI | Helper §U5 design 1, §U7 G13 | build item | decided Q48 (canonical 25 Oct); not built on `build/st5` | crisis path (test-first, alone); clinician | NOT COVERED (MP §2.2 item 10 names only the reverse route — held posts into the moderator queue) | — |
| S-270 | U6 silent-test plan phases 0–4 with measures (agreement, false removals, missed breaks, unsure rate, both switch kinds, per language) and stop rules | Helper §U6 | do-not-build (until gates) | proposal | G0–G8b | NOT COVERED (correctly gated) | Phases 1–2 use paid AI on test posts — conflicts with canonical "AI spend $0" |
| S-271 | Phase 0: review/sign the 44-post moderator-assistant answer key; native speakers write synthetic posts in the four other languages (no MT); `tools/ai-eval.mjs` split by language | Helper §U6 phase 0–1, G2 | build item | not done | operator + moderator; native speakers | NOT COVERED | — |
| S-272 | No AI for grootmen (mentor conversations) or pros (clinical; SAHPRA Class C/D); don't start a clinical second opinion before the pilot | Helper §U5, G9 | do-not-build | proposal (canonical 29 Oct: "no AI under current rules") | regulatory adviser, clinician | COVERED (AMENDMENT §4d) | — |
| S-273 | Remove the old "Ask for an AI suggestion" button; first/second call columns; blind second-moderator store (when U5 ever proceeds) | Helper §U5 code needs | build item | later | G8a | NOT COVERED (later) | — |
| S-274 | G10 regulatory adviser confirms organiser cards on crisis/distress/worried add no clinical decision support | Helper G10 | launch gate | open | regulatory adviser, clinician | NOT COVERED | — |
| S-275 | Silent test needs a note/amendment to "Every AI output is a suggestion a named person approves" (G8a) | Helper G8a | open question | open | operator | NOT COVERED | — |
### 14. MCSA_Pro_Experience_Spec_v1.md (29 Sept, SKELETON; only P16 filled)

Handoff note: canonical 24 Oct says this spec is out of date ("inner circles; open pro DMs; … AI scribe and assistant inside scope") and the canonical file wins. MP §2.3 Tier 2 covers crews, the Net, grootmen, Plans and Man Power — **no pro-side backend is scheduled**; MP §6 restates pro decisions only. START Step 5 reskins screens of record.

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-276 | P1 join and verify: register + number per profession, proof, pending state, human verification, periodic re-check, decline and appeal | Pro P1 | build item | partly built (credentials, `/verify`) | lawyer (screening basis) | COVERED-VIA-MASTER-PLAN (MP §6: person reads every document; re-check HPCSA/SACSSP/SANC every 6 months, Q56) — no build step | Canonical 24 Oct: badge names the right council (HPCSA or SACSSP); 26 Oct onboarding fork |
| S-277 | P2 passkeys first, TOTP fallback; shared-device safety; session length; recovery | Pro P2 | build item | passkeys built beside code (L74) | — | COVERED-VIA-MASTER-PLAN (MP §2.4 B-37) | Recovery: canonical 31 Oct H5 stands (recovery code alone opens a staff account) |
| S-278 | P3 practice profile: register type (no field today), focus areas, modes, flexible/fixed availability, load cap | Pro P3; Skeleton "no field for register type…" | build item | not built | — | PARTIAL (MP §6 caseload cap by clinical lead); profile fields NOT COVERED | — |
| S-279 | P4 "Today" single hub on phone and laptop (sessions, queue, on-call switch, tickets, status strip) | Pro P4; Probe G patch | build item | not built | — | NOT COVERED as backend; screens via START Step 5 if listed | — |
| S-280 | P5 bookings: real session timestamp + timezone, reminders, reschedule/cancel, no-show status, link to consent and note | Pro P5; Skeleton bookings | build item | not built (free-text day/time) | crisis path for times | PARTIAL: booking times COVERED (MP §2.2 item 6); reminders/no-show/links NOT COVERED | — |
| S-281 | P6 online walk-in queue (going online, next man, intake, wait times, crisis boundary) | Pro P6 | build item | not built | — | NOT COVERED | Not in canonical; canonical 25 Oct "Talk to a human now" raises the counsellor request — treat P6 as unconfirmed |
| S-282 | P7 consultation: pre-call check; Booklet 10 consent elements; verify location every session and identity in full at first session; emergency plan; audio-first; captions; text fallback; no recording | Pro P7; Booklet 10 rules | build item | not built (no calling code) | clinician (emergency plan wording); §12.3 (TURN) | PARTIAL: location/identity rule is canonical 25 Oct; MP §6; call build NOT COVERED | — |
| S-283 | WebRTC relay (TURN): self-hosted Johannesburg or vendor | Pro Open decision 4 | open question | [OPERATOR] | §12.3, §12.2 | NOT COVERED | — |
| S-284 | Live captions only on-device or in-country (no offshore clinical audio) + network-request test | Pro Risk 4; Open decision 5 | rule / open question | [OPERATOR + LAWYER] | lawyer (s72) | NOT COVERED | — |
| S-285 | P8a AI transcript + summary with human sign-off | Pro P8a; Open decisions 9–13 | do-not-build | "in scope" 29 Sep | lawyer, regulatory | NOT COVERED (correctly) | **Superseded:** canonical 24 Oct ("AI scribe … inside scope" out of date; designed AI off until legally cleared) — spec loses |
| S-286 | P15 AI practice assistant ("receptionist") | Pro P15; Open decision 14 | do-not-build | "in scope" 29 Sep | lawyer | NOT COVERED (correctly) | **Superseded** by canonical 24 Oct — spec loses |
| S-287 | P17 PHQ-9/GAD-7 before session, scored by rules not AI, trended; item 9 → human crisis path | Pro P17 | build item | not built | clinician; regulatory adviser (trend monitoring) | COVERED-VIA-MASTER-PLAN (MP §2.2 item 16; §6 C-10; §11.1 item 32) | Canonical 25 Oct: pro dashboards show facts/charts of consented data only, no auto "patterns" |
| S-288 | P18 C-SSRS assessment and Stanley-Brown plan built with the man; seek both licences | Pro P18 | open question / do-not-build (S-B) | [OPERATOR: seek licences] | operator, clinician | NOT COVERED | Canonical "Also in force" + 24 Oct: our own safety plan, not Stanley-Brown; licences for any copyrighted tool — Stanley-Brown part loses; C-SSRS licence check stands |
| S-289 | P19 phone-line fallback bridge with masked pro number | Pro P19 | build item | not built | §12.3 (paid), lawyer (encryption) | NOT COVERED | — |
| S-290 | P20 pro-to-pro advice (no man identity by default) and supervision with scoped logged access, intern co-signing | Pro P20 | build item | not built | lawyer | NOT COVERED | Canonical "Also in force": "supervision from launch" — gives P20 supervision a launch dependency |
| S-291 | P21 documentation toolkit: problem list, meds/allergies, ICD-10, treatment plans, templates, sick notes (Rule 16) | Pro P21 | build item | not built | lawyer (telehealth sick notes NOT CONFIRMED) | NOT COVERED | — |
| S-292 | P22 multi-party/group sessions with consent covering everyone | Pro P22 | build item | not built | lawyer | NOT COVERED | — |
| S-293 | P23 calendar free/busy sync; CPD tracking; NPR identity check only when needed | Pro P23 | build item | not built | §12.3 + POPIA check (calendar); paid (NPR) | NOT COVERED | Canonical 26 Oct: practice calendar sync "approved in principle; a §12 stop … plus a POPIA check" |
| S-294 | P9 referral and follow-up (to pro, psychiatrist, services, grootman) with NHA s14 consent | Pro P9 | build item | not built | §12.6 (grootman leg) | NOT COVERED | — |
| S-295 | P10 crisis on-call: broadcast → claim → lease → justify → view → progress → close/fallback; load limits; handover | Pro P10 | build item | partly built (`/expert`) | crisis path | COVERED (START Step 2 → MP §2.2 items 7, 11; MP §6 on-call rules) | — |
| S-296 | P11 who may start a conversation with a man | Pro P11; Open decision 1 | open question | open (29 Sep) | — | RESOLVED by canonical 19 Oct (care thread via his yes) — MP §6 | Spec's "open pro DMs" framing superseded (canonical 24 Oct) |
| S-297 | P12 contributing content (pinned posts, courses, hosting Indaba; ATAG 2.0) | Pro P12 | build item | not built | — | NOT COVERED | — |
| S-298 | P13 workload, wellbeing, trust (my record, what the system watches, exposure and breaks) | Pro P13 | build item | not built | clinician (caps) | COVERED-VIA-MASTER-PLAN (MP §6 Wellbeing P13; ST1–ST7) | — |
| S-299 | P14 leaving/suspension/lapsed registration: remove verified marker, records custody, handover of open patients | Pro P14 | build item | not built | lawyer | NOT COVERED | — |
| S-300 | X1 WCAG 2.2 AA for pros incl. screen reader, switch, voice control, Deaf/HoH pros, ATAG | Pro X1 | rule | proposal | — | NOT COVERED for staff screens | — |
| S-301 | X2 low data/offline for pros (audio-first, cached schedule) | Pro X2 | build item | proposal | — | PARTIAL (MP §2.6: staff screens say "needs signal") | MP §2.6 scope keeps staff screens online-only |
| S-302 | X3 pro notifications with lock-screen privacy | Pro X3 | rule | proposal | §12.3 (sender) | NOT COVERED | — |
| S-303 | Pro interface language: English only or all 5 | Pro Open decision 2 | open question | open (29 Sep) | — | RESOLVED by canonical 24 Oct: "pro, moderator and research side is English first" | — |
| S-304 | Who holds the clinical record (pro vs MCSA as s21 operator) and custody if a pro leaves or MCSA closes | Pro Open decision 3; P16 C11 | open question | [LAWYER] | lawyer | NOT COVERED (not in MP §11.1 lawyer list) | — |
| S-305 | Emergency-plan wording and who the pro calls if the man is in danger mid-call | Pro Open decision 6 | open question | [CLINICIAN] | clinician | NOT COVERED | — |
| S-306 | P16 C1 append-only record with signed, hash-chained amendments; signing locks an entry | Pro P16 C1 | build item | not built (records not built) | — | NOT COVERED | — |
| S-307 | P16 C2 identity kept apart from clinical content, joined server-side for an authorised person with logged reason | Pro P16 C2 | rule | partly built (no cross-store FKs) | §12.5 (store isolation) | COVERED (START §3/Hardening rules; built) | — |
| S-308 | P16 C3 treating pro sees own patients only; others need consent or logged emergency justification; every open/download/print logged | Pro P16 C3 | build item | partly built (justified decrypt) | — | PARTIAL (MP §2.2 item 11 per-item log for distress queue only) | — |
| S-309 | P16 C4 key per record + KMS in production | Pro P16 C4 | build item | not built | §12.3 | COVERED (START Step 3b DSD D2/D3) | — |
| S-310 | P16 C5 retention and destruction engine (HPCSA 6 years after dormant; lifetime if incapacitated; crypto-shred + purge; destruction certificate; legal hold) | Pro P16 C5 | build item | not built | lawyer, clinician | PARTIAL (DSD D3 crypto-shredding; D8 lifecycles); engine, certificates, legal hold NOT COVERED | — |
| S-311 | P16 C6 correction/restriction workflow (s24, s14(6)); notify prior recipients | Pro P16 C6 | build item | not built | lawyer | NOT COVERED | — |
| S-312 | P16 C7 man's view of his record incl. "who has seen my record" (s23(1)) | Pro P16 C7 | build item | not built | — | NOT COVERED (also Permission S-056) | Canonical 19 Oct: notes visible to "the man on request" — consistent |
| S-313 | P16 C8 AI in filing (tags, placement, draft summaries) only as signed-off drafts | Pro P16 C8 | do-not-build | proposal | lawyer | NOT COVERED (correctly) | Canonical 24 Oct AI off until legally cleared — loses |
| S-314 | P16 C9 uploads: PDF/JPEG/PNG with limits, EXIF/GPS stripped, malware scanning, encrypted, never public URL | Pro P16 C9 | build item | partly built (credential limits); EXIF not built | §12.3 (scanner) | NOT COVERED | Men upload no photos (canonical media rule) — applies to staff documents |
| S-315 | P16 C10 records shaped like FHIR R5 (Encounter, Composition, DocumentReference, Consent) | Pro P16 C10 | build item | design choice | — | NOT COVERED | — |
| S-316 | P16 C12 PAIA manual and named Information Officer | Pro P16 C12 | launch gate | [LAWYER, confirm] | lawyer | NOT COVERED | — |
| S-317 | P16 C13 clinical pages `no-store`; pro devices keep no offline clinical copies; man's download his choice with size shown | Pro P16 C13 | rule | partly built (`no-store` on feed/rooms/export) | — | NOT COVERED | — |
| S-318 | P16 C14 Tier-1 tests: no update/delete on entries; amendment keeps original; retention destroys key; legal hold blocks; access log lists every reader; unauthorised read refused + logged; AI draft unreadable until signed; EXIF stripped | Pro P16 C14 | build item (tests) | not built | — | NOT COVERED | — |
| S-319 | Consistent names "Majita, Inner circles, Grootman, Better Man, Indaba" | Pro "Global qualities" | rule | 29 Sep | — | n/a | **Superseded:** canonical names: Firesides, crews/crew huddle, Grootmen; Indaba inside Better Man → Courses — spec loses |
| S-320 | Payments, fees and no-show penalty stay off | Pro Open decision 8 | do-not-build | earlier decision | §12 | CANONICAL-ONLY: (optional extras "Coming soon" until payment route decided) | — |
| S-321 | Roadmap (after pilot): e-prescribing, SMART on FHIR (NHA s17(2)(i) approval), lab results, MHCA admission guidance (never gates crisis path) | Pro Roadmap | build item | roadmap | lawyer | NOT COVERED (roadmap) | — |
### 15. MCSA_Moderator_Experience_Spec_v1.md (29 Sept, SKELETON; canonical 24 Oct: out of date, canonical wins)

Handoff note: no moderator backend tier is scheduled (MP §2.3 omits moderators); MP §6 "Moderators" restates decisions.

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-322 | M1 join/screen/approve; SACSSP check for social workers; training finished before any live access | Mod M1 | build item | not built | lawyer (screening basis) | COVERED-VIA-MASTER-PLAN (MP §6: invite link after hiring screening → notice → role consents → customisation) | **Superseded in part:** M1's CHW/volunteer/peer types and "paid or volunteer: not decided" → canonical 19 Oct two paid tiers hired from outside; MP §9 C-15 |
| S-323 | M2 passkeys first, TOTP fallback, shared-device safety, session length | Mod M2 | build item | TOTP built | — | COVERED-VIA-MASTER-PLAN (MP §2.4); session timeouts NOT COVERED (see S-071) | — |
| S-324 | M3 shift hub: queue counts, status strip, exposure budget left, who else is on, on-call pro visible, help first | Mod M3 | build item | not built | — | PARTIAL (MP §6 / canonical 26 Oct exposure soft cap); hub NOT COVERED | — |
| S-325 | M4 enforcement queue: add warn, mute, time-limited suspension, posting-rights removal; rule link; evidence view; notice to the man with how to appeal | Mod M4 | build item | keep/remove built | moderation lead (thresholds, timeout length OPEN) | PARTIAL (MP §6 one-room timeouts with reason, bans go to staff; canonical 25 Oct rule-picked notice) | Canonical: room auto-rules only shape or hold, never remove or sanction |
| S-326 | M5 distress queue next steps (fixes F-008): bring in a professional, reach out, suggest a grootman, refer out; never an enforcement action | Mod M5 | build item | not built | crisis path; clinician + lawyer | NOT COVERED as a build step (see S-121) | "Reach out" superseded by canonical 19 Oct ask-first notice; "Suggest a grootman" is a §12.6 stop |
| S-327 | M6 "inner-circle" management: approve circle requests, circle health, pin expert content, rally/word requests | Mod M6 | build item | rally/word built | — | PARTIAL (MP §6 Fireside management: one screen, three tabs; staff assign room moderator; moderators approve names) | **Superseded naming/model:** inner circles → Firesides (canonical) |
| S-328 | M7 graduated sanctions; appeal by a different person; no sanction solely by automation; man can make representations | Mod M7 | build item / rule | not built | moderation lead | CANONICAL-ONLY: 19 Oct "Ask for a second look" (screens of record); backend NOT COVERED | consistent |
| S-329 | M8 escalation: on-call pro, safety team, outside services, admin for staff misconduct, GBV routing | Mod M8 | build item | not built | crisis path | NOT COVERED (see S-269 G13 care route; canonical 25 Oct Q48 names) | — |
| S-330 | M9 verification checklist (HPCSA iRegister status, SACSSP lookup, grootman/moderator screening, periodic re-check) | Mod M9 | build item | `/verify` built | — | COVERED-VIA-MASTER-PLAN (MP §2.4 C-19; §6) | Canonical: verification by admins (founders), not moderators — spec's moderator ownership loses |
| S-331 | M10 admin-only AI helper (sorts spam/scams, drafts replies, summarises threads) | Mod M10; Open decision 6 | do-not-build | proposal 29 Sep | lawyer | COVERED as off (MP §9 C-14: "rules only for now") | **Superseded:** canonical 19 Oct "Moderator AI: none for now" |
| S-332 | M11 wellbeing: training before live work, breaks/shorter shifts, counselling access, reveal-on-demand for distressing text, ST7 exposure limit never delaying Tier-1 | Mod M11 | build item | not built | clinical lead (number) | PARTIAL (MP §6 ST7, reflective round, confidential line); reveal-on-demand NOT COVERED | M11 "debriefs" conflicts with canonical 26 Oct "no forced or single-session debriefs" — spec loses |
| S-333 | M12 practice shifts on synthetic items, policy library, calibration exercises | Mod M12 | build item | not built | — | NOT COVERED | — |
| S-334 | M13 second-review sampling, reversal-on-appeal rate, time to decision, public "Numbers" (Santa Clara) | Mod M13; Open decision 7 | build item / open question | not built | operator (publish publicly or to funders) | PARTIAL (canonical 24 Oct sampled second reviews; 27 Oct G6 "time from a report to a human decision"; transparency report N69/N78) | — |
| S-335 | M14 transparency to moderator (ST1, ST2) | Mod M14 | build item | approved 4 Oct (MP §6) | — | COVERED-VIA-MASTER-PLAN (MP §6 one shared "what the system watches about you" page) | — |
| S-336 | M15 leaving/suspension: access removed at once, open items handed over, records kept | Mod M15 | build item | not built | — | PARTIAL (MP §6 stepping back: claims hand over at once) | — |
| S-337 | X2 moderators offline: cached policy and training only, no cached content from men; X3 queue alerts with no lock-screen content | Mod X2–X3 | rule | proposal | — | PARTIAL (MP §2.6 staff screens "needs signal"); lock-screen rule NOT COVERED | — |
| S-338 | Tests: no sanction row without `decided_by`; every reviewed distress item records an outcome; pre-sort-flagged item never enters AI input | Mod Risk register 1–4 | build item (tests) | not built | — | NOT COVERED | — |
| S-339 | Pre-sort runs only for men with `crisis_features` consent — confirm intended | Mod F-008 "Also" | open question | [CLINICIAN + LAWYER] | clinician, lawyer | COVERED-VIA-MASTER-PLAN (MP §5 B-44; §11.1 item 46 F2-18) | — |
| S-340 | Sanction ladder (warn → mute → suspend → remove) and durations | Mod Open decision 3 | open question | [OPERATOR] | moderation lead | NOT COVERED (canonical 25 Oct: default timeout length OPEN, moderation lead) | — |
### 16. MCSA_Grootman_Experience_Spec_v1.md (29 Sept, SKELETON; canonical 24 Oct: out of date; whole area is a §12.6 design stop)

Handoff note: START Step 6 says grootmen are "a §12.6 design stop: placeholders only until the operator decides"; MP §6 lists decided items to gather into one §12.6 approval request (C-29). Every G-unit below therefore carries §12.6.

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-341 | Grootman role (no privileges; `mentor_status` none/applied/active/paused set only by the mentor team); 403 on every staff route (test) | Groot "What exists" (bigbro proposal); Risk 4 | build item | not built; proposal awaits §12.6 | §12.6 | COVERED as placeholder only (START Step 6; MP §2.3, §6 C-29) | — |
| S-342 | G1 apply (member active for a while, lived experience; threshold [OPERATOR]); nothing clinical asked | Groot G1 | build item | not built | §12.6, operator | COVERED-VIA-MASTER-PLAN (MP §6; canonical 26 Oct fork: notice → screening → role consents) — placeholder only | — |
| S-343 | G2 screening (ID, references, interview, background checks [LAWYER], decision with note) | Groot G2; Open decision 6 | build item / open question | not built | §12.6, lawyer | COVERED-VIA-MASTER-PLAN (MP §6 "screened and trained"; canonical 26 Oct lawyer confirms screening basis) | Spec's "lawful basis for volunteers" moot: canonical 19 Oct grootmen are paid |
| S-344 | G3 training ~40–60 h benchmark, assessed completion (scenario questions), no mentee until finished; low-data modules | Groot G3; Probe G patch | build item | not built | §12.6, clinician (content sign-off) | NOT COVERED (MP §6 "trained" only) | — |
| S-345 | G4 written agreement / code of conduct (iNAPS values), notice of what is logged, signed in app | Groot G4 | build item | not built | §12.6 | NOT COVERED | — |
| S-346 | G5 matching: coordinator suggests; man agrees/declines/asks for another, no reason needed; why he asked never shown to grootman | Groot G5 | build item | not built | §12.6 | COVERED-VIA-MASTER-PLAN (MP §6 match note pre-filled, coordinator decides; waitlist) | Coordinator = founders for now (canonical 19 Oct) |
| S-347 | Cap per grootman (proposal 3) and supervisor ratio | Groot G5; Open decision 4 | open question | proposal | §12.6, operator | RESOLVED (cap) by canonical 31 Oct ("starts at 3 … coordinator can change"); ratio NOT COVERED | MP §6 still says "number OPEN; Q66's '3' superseded; config empty" — MP stale vs canonical 31 Oct |
| S-348 | G6 grootman phone home (mentees, next check-ins, reminders, supervisor contact, help first) | Groot G6 | build item | not built | §12.6 | PARTIAL (canonical 25 Oct "Your mentees" on Today card) — placeholder only | — |
| S-349 | G7 in-app messages (thread on mentee's behalf, DM limits); in-app voice calls via shared WebRTC, no numbers exchanged, never recorded or transcribed; scheduling (bookings widened beyond verified experts) | Groot G7 | build item | not built | §12.6; §12.2/§12.3 (calls) | PARTIAL (MP §6: messaging opens once both agree, either may start; voice calls later behind §12.2/§12.3); booking widening NOT COVERED | — |
| S-350 | G8 grootman-led group sessions "inside inner circles", moderator may join | Groot G8 | build item | not built | §12.6 | NOT COVERED | Naming superseded (Firesides/crews); canonical 25 Oct crew guide backup role differs |
| S-351 | G9 crisis hand-off: "Talk to someone" → A7 numbers first + consented Tier-1 ticket; grootman told what happened; never carries it alone; test produces A7 flow + supervisor notice | Groot G9; Risk 2 | build item | not built | §12.6, crisis path, clinician (wording) | PARTIAL (MP §6 hand-off: pre-filled clinician-signed message, one tap) | "Debrief is offered" conflicts with canonical 26 Oct "no forced or single-session debriefs" (MP §6: reflective round + outside line) — spec loses |
| S-352 | G10 supervision check-ins; logged, justified thread reads with mentee told | Groot G10 | build item / rule | not built | §12.6 | COVERED-VIA-MASTER-PLAN (MP §6: reads only after a report or safety concern) | Canonical 24 Oct narrows reads to "only after a report or a safety concern" — routine justified reads lose |
| S-353 | G11 wellbeing: breaks, peer support among grootmen, counselling access, messaging-hour limits | Groot G11 | build item | not built | §12.6 | PARTIAL (canonical 25 Oct grootman staff huddle; MP §6 outside support line) | — |
| S-354 | G12 AI helper from metadata only (reminders, scheduling, nudges) + accessibility AI | Groot G12; Open decision 1 | do-not-build | proposal | §12.6 | NOT COVERED (correctly) | Canonical 29 Oct: "Grootmen and pros: no AI under current rules" — spec loses |
| S-355 | Mentor conversations: no AI processing, not mined for research or ranking | Groot "Conflict found" (Decision Record 507, 510) | rule | LOCKED (Decision Record) | §12.5 | COVERED (AMENDMENT §4d) | — |
| S-356 | G13 peer-voted "Big Brother" award | Groot G13 | do-not-build | 29 Sep | — | n/a | **Superseded:** canonical 29 Oct "most likely to" awards, one per grootman, no winner — spec loses |
| S-357 | G14 ending/pausing/rematching: one tap either side; closure step; pause message to mentee | Groot G14 | build item | not built | §12.6 | COVERED-VIA-MASTER-PLAN (MP §6: may pause or end after coordinator hands the man over) | Canonical 25 Oct: coordinator hands the man over first — overrides "one tap" immediacy |
| S-358 | G15 man reports his grootman → immediate pause while a person reviews; outcome recorded; man told | Groot G15 | build item | not built | §12.6, safeguarding | COVERED-VIA-MASTER-PLAN (MP §6: pauses his whole role; coordinator re-pairs; reports first in queue) | — |
| S-359 | X2 a crisis hand-off is never shown as sent while offline; X3 no lock-screen content | Groot X2–X3 | rule | proposal | crisis path | COVERED (START Step 2c: "Sent to the on-call team" only after server confirms) | — |
| S-360 | Grooming/exploitation safeguards: rate limits, supervision, one-tap exit, immediate pause on report, U25 abuse cases | Groot Risk 3 | rule | proposal | §12.6 | PARTIAL (MP §6) | — |
| S-361 | Who is the mentor team; may a grootman message first in a pairing | Groot Open decisions 3, 5 | open question | open (29 Sep) | — | RESOLVED: canonical 19 Oct coordinator = founders; MP §9 A1-49 (accepted 31 Oct) "grootman may message first" | — |
| S-362 | In-person meetups out of scope | Groot Scope | rule | 29 Sep | — | n/a | Canonical 26 Oct approves link-ups with directions and USSD "meet-ups near me"; grootman-specific in-person scope unclear — flag for operator |
### 17. MCSA_Intelligence_Platform_Strategy_v1.md (3 Oct; strategy, "mostly judgment")

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-363 | "Bloomberg-style intelligence, without the ad-tech": sell intelligence never people; aggregates only; no advertisers | Intel §2, §3, §9 Q1 | rule / open question | decision for operator (3 Oct) | operator | CANONICAL-ONLY: ("Men's data is never sold. Institutions get aggregates only"; 24 Oct "No ads at all"); MP §12.1 | consistent |
| S-364 | Data dictionary and event taxonomy: every field has purpose, lawful basis, sensitivity, retention, and "may this ever leave as an aggregate? yes/no" (extends B12) | Intel §6.1; §9 Q4 | build item | proposal | lawyer | NOT COVERED (MP §5/§11.1 item 45 covers only seven missing lifecycles) | — |
| S-365 | Standards-shaped records: FHIR-shaped pro records, ICD-10 coding, HNSF alignment, published directory schema | Intel §6.2 | build item | proposal | — | NOT COVERED | — |
| S-366 | Separate, revocable, never-bundled consents for "help me", "research" and "sponsor reporting" | Intel §6.3 | rule / build item | partly built (`crisis_features`, `research` separate) | lawyer | PARTIAL (MP §3 copy rules: one consent screen with per-topic cards); sponsor-reporting consent NOT COVERED | — |
| S-367 | Aggregation guardrails in code (minimum cell size, small-count suppression, noise), tested and signed off by lawyer + ethics before any external report | Intel §6.4 | build item / launch gate | proposal | lawyer, ethics committee | COVERED-VIA-MASTER-PLAN (MP §5 disclosure checks B-50, k=10); sign-off gate NOT COVERED | Canonical uses suppression + rounding to 5; "noise" is extra |
| S-368 | Provenance and lineage on every table | Intel §6.5 | build item | 21 of 29 (then); 23 of 37 (MP §8) | — | PARTIAL (MP §2.5 E-27 counts only) — see S-018 | — |
| S-369 | Directory as a product: verification dates, source per field, "did this help?" signal | Intel §6.6 | build item | decided (directory verified on rotating slice) | — | NOT COVERED as build step | consistent |
| S-370 | Separate entity or data trust for the intelligence business | Intel §7, §9 Q2 | open question | open | operator, lawyer | NOT COVERED | Canonical "Also in force": the clinic vision is a "two-entity roadmap item only" (analogous, not decided for intelligence) |
| S-371 | Red lines: no individual-level data leaves; no advertising; no profiling for insurance/employment; crisis data never used commercially | Intel §7 | rule | proposal | — | PARTIAL (canonical never-sold / aggregates-only / no ads); insurance/employment and crisis-data lines not in handoff | — |
| S-372 | Independent ethics and data board with men's representatives; published transparency reports on data products | Intel §7, §8c | build item / launch gate | proposal | — | NOT COVERED (canonical transparency report N69/N78 is a moderation report) | — |
| S-373 | Never use SA ID numbers to link with scheme/NHI/other datasets without Regulator prior authorisation (POPIA s57(1)(a)); no offshore buyers/processors for health data without adequacy check | Intel §8a | rule | proposal | lawyer | NOT COVERED | — |
| S-374 | Intelligence layer never touches identifiable records; aggregates computed inside the clinical store | Intel §8a NHA row | rule | proposal | — | NOT COVERED | — |
| S-375 | Referral network never pays or charges per referral; pros with a stake in MCSA declare it | Intel §8a HPCSA row | rule | decided ("never per referral", canonical) | lawyer | CANONICAL-ONLY: (pros "never per referral"); declaration rule NOT COVERED | consistent |
| S-376 | Terminal stays at population/planning level; anything scoring individual patients needs a regulatory opinion | Intel §8a SAHPRA row | rule | proposal | regulatory adviser | COVERED (AMENDMENT §4d; Research §0 no individual prediction) | — |
| S-377 | Keep pharma out as a buyer until legal and ethics review | Intel §8a; §9 Q5 | open question | open | operator, lawyer | NOT COVERED | — |
| S-378 | First intelligence product: sponsor dashboards vs public "State of SA Men" report | Intel §5, §9 Q3 | open question | open | operator | COVERED-VIA-MASTER-PLAN (MP §12.1 G2-14 flags the Q73 "State of SA Men" line as not canonical) | Not decided in canonical |
| S-379 | Trust/compliance programme: ISO 27001/27701, ISO 42001 once AI touches records, ISO 8000/25012 data quality, published methods/limits, registered Information Officer, PIA per data product, annual transparency report | Intel §8c | launch gate (for data products) | proposal (judgment) | lawyer | NOT COVERED | — |
| S-380 | Sequence stages 0–6 (app → pro tools → referral network → sponsor dashboards → public data → terminal → research platform) | Intel §5 | open question (strategy) | proposal | operator | NOT COVERED | — |
### 18. MCSA_Independent_Practice_Network_Scope_v1.md (4 Oct; "scoping only. Build after the competition")

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-381 | Wedge: independent mental-health practitioners + GPs; free core (Rail chat, referrals, directory), paid premium later; never charged per referral; build after December | IPN "Operator decisions" | rule / build item (deferred) | decided 4 Oct; deferred | — | NOT COVERED (deferred by design) | consistent ("never per referral") |
| S-382 | Rail chat pro↔pro and care teams (Rail restructure, DECISIONS §S) | IPN offer 1, sequence 1 | build item (deferred) | after December | — | NOT COVERED (deferred) | — |
| S-383 | Referral network + live capacity shared with practice consent; men referred via consent and "Request access" (Permission Layer, F-011) | IPN offer 2–3 | build item (deferred) | after December | lawyer | NOT COVERED (deferred) | — |
| S-384 | Practice tools (P15/P16) as first premium; private benchmarks with DP; evidence library + CPD; billing convenience | IPN offer 4–6, 9 | build item (deferred) | premium later | §12.2 (payments) | NOT COVERED (deferred) | P15 AI assistant is off (canonical 24 Oct) |
| S-385 | Verified-only status with registration re-check every 6 months (Q56); FHIR export, NDoH conformity, CareConnect referrals | IPN offer 7–8 | build item | free core | — | PARTIAL (MP §6 6-month re-check) | — |
| S-386 | Guardrails: no per-referral fees, no ranking for money, no inducements (lawyer confirms HPCSA rules); pharma out; no marketing to men; adoption over intricacy | IPN Guardrails | rule | decided/proposal | lawyer | PARTIAL (canonical never per referral; no ads) | — |
| S-387 | Open: pilot practices (5–10), HPCSA rules on networks/directories/advertising, CPD route, premium prices | IPN Open | open question | open | operator, lawyer | NOT COVERED | — |

### 19. MCSA_Audit_U0_Build_and_Test_Reproduction.md (29 Sept; reproduction record of `0b0dd837`)

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-388 | Re-run CI's steps in order and re-count results from raw logs (summary block only; never count PASS lines by hand) | U0 Method, Verification block | rule | done 29 Sep (114/114, 16/16 audits, 93/93 e2e, 8/8 faults, 5/5 game days) | — | COVERED (START Step 0 baseline; MP §3 "Report the 'N of N' line that run-all prints") | — |
| S-389 | Docker image build step was not run (no daemon); image step must be verified | U0 Results "image" | build item (verification) | not run | — | NOT COVERED | — |
| S-390 | Sign-up rush p50 5.1 s / p95 6.6 s (argon2); judge acceptability on a low-end phone (U20) | U0 Results "load"; Note 5 | open question | cause not traced | — | NOT COVERED | — |
| S-391 | ~190 avatar part images needed for U20 were not copied | U0 Note 1 | build item | noted | — | n/a — avatar builder superseded | Canonical: "Describe your avatar" replaces the SVG builder (avatar parts obsolete) |
| S-392 | `npm audit`: 3 low (`cookie <0.7.0` via `@sveltejs/kit` / `adapter-node`) to resolve | U0 Results "install" | build item | open (29 Sep) | §12.3 if a dependency changes | NOT COVERED | — |
| S-393 | `secret-scan` needs real git history (a fresh `git init` only checks current files) | U0 Note 2 | rule | noted | — | COVERED (START Step 1 gitleaks full history; MP §4 E-03) | — |

### 20. MCSA_Data_Self_Defence_Spec_v1.md (7 Nov; PROPOSAL, "Nothing is decided or built")

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-394 | Rule above all: nothing in this spec may ever block or slow the help path; help card needs no key/server/network; "I'm not safe" and care threads work during lockdown via logged break-glass; each unit has a Tier-1 test proving it | DSD "The one rule" | rule | proposal | §12.5 | COVERED (START Step 3b "Rule: nothing in it may ever block the help path") | — |
| S-395 | D1 MCS2 format (AES-256-GCM, 4-byte marker, AD binds table + row id + purpose from a closed list); settle before any v2 row is written | DSD D1 | build item | proposal | — | COVERED (START Step 3b) | — |
| S-396 | D2 keys outside the database (demo: server env; production: managed key service); app refuses to start with missing key, without logging it | DSD D2 | build item | proposal | §12.2 (production KMS) | COVERED (START Step 3b) | — |
| S-397 | D3 per-man keys / crypto-shredding after the undo window | DSD D3 | build item | proposal | lawyer (retention); operator confirm | COVERED (START Step 3b, "after the operator confirms") | Hardening brief marks per-man keys DO NOT BUILD until retention ruling — see S-106 |
| S-398 | D4 keyed HMAC identifiers in logs (`triage.ts:56`, `posts.ts:129`, `0011_monitor.sql:49,51`) | DSD D4 | build item | proposal | — | COVERED (START Step 3b) | — |
| S-399 | D5 tripwires/honeytokens (synthetic men, records, staff creds, API keys) alerting operator + clinical lead; never in research outputs or exports; detection method to design | DSD D5 | build item | proposal | operator confirm | COVERED (START Step 3b; AMENDMENT §4b S1 tripwire hits) | — |
| S-400 | D6 lockdown, not destruction: key service stops releasing keys on bulk decrypts/odd hours/unknown machine/tripwire; break-glass for help and care; two staff unlock with typed reasons | DSD D6 | build item | proposal | operator confirm; §12.2 | COVERED (START Step 3b; AMENDMENT §4b S5) | — |
| S-401 | D7 traceable exports (per-person, per-export marker that survives a copy) | DSD D7 | build item | proposal | operator confirm | COVERED (START Step 3b) | — |
| S-402 | D8 less to steal: write the seven missing lifecycles, each with a deletion test | DSD D8 | build item | proposal | lawyer | COVERED (START Step 3b) | — |
| S-403 | Never build: automatic "destroy everything" trigger; lockdown touching help path or claimed ticket; keys with no recovery plan; "phone-home" code in data | DSD "Never build" | do-not-build | proposal | — | COVERED (START Step 3b; AMENDMENT §4d "Automatic destruction of data") | — |
| S-404 | Master key needs documented, tested two-person backup and recovery | DSD "Never build" item 3 | build item | proposal | §12.2 | NOT COVERED as a unit (implied by D2) | — |
| S-405 | Open: unit order (D1, D2, D4, D3, D5–D8); production key service; retention vs crypto-shredding; who holds the two unlock roles and the alert path | DSD Open 1–4 | open question | open | operator, lawyer, clinical lead | COVERED (START Step 3b order D1 → D2 + D4 → others) | — |
### 21. MCSA_Emergency_Targets_Research_v1.md (7 Nov; PROPOSAL, "Nothing here is decided")

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-406 | T1 help reachable in ≤3 taps, offline, every screen, 100% (e2e on every route) | Targets T1 | launch gate | LOCKED | §12.5 | COVERED (START Step 8; canonical 28 Oct fixed target) | — |
| S-407 | T2 help card <1 s p95 from cache offline; <2.5 s p95 throttled with nothing cached; <50 KB, no JS | Targets T2 | launch gate | proposal (numbers OPEN) | operator | COVERED (START Step 2b guard test + Step 8) | — |
| S-408 | T3 one tap from help card opens dialler; works with server down and no data | Targets T3 | launch gate | proposal | crisis path | COVERED (START Step 8; canonical 25 Oct Q32 one-tap dial) | — |
| S-409 | T4 app screens LCP ≤2.0 s, INP ≤100 ms, CLS ≤0.05 at p90 on throttled mid-range profile; field-data method OPEN | Targets T4 | launch gate | proposal | operator | COVERED (START Step 8) — privacy-safe field measurement NOT COVERED | — |
| S-410 | T5 tap → "Sent to the on-call team" ≤2 s 99% with signal; clock state at once offline; sends within 10 s of signal | Targets T5 | launch gate | proposal | operator | COVERED (START Step 8; Step 2c) | — |
| S-411 | T6 zero lost queued help requests and zero duplicate crisis tickets under fault injection (lost replies, two tabs, flaky network) | Targets T6 | launch gate | proposal | crisis path | COVERED (START Step 8) — note the "two tabs" case depends on DG2 (S-184), which no step builds | — |
| S-412 | T7 help-request service uptime 99.95%/month; synthetic checks every minute | Targets T7 | launch gate | proposal (no standard; Claude's) | §12.2 (hosting/monitor) | COVERED (START Step 8) — per-minute synthetic checks need hosting | — |
| S-413 | T8 AAA 7:1 contrast on help/crisis screens; AA elsewhere | Targets T8 | launch gate | proposal | operator | COVERED (START Step 2b "AAA contrast is proposed") | — |
| S-414 | H1 "I'm not safe" claimed median ≤30 s, 90% ≤60 s, 100% escalated (push → SMS → clinical lead) by 2 min | Targets H1 | launch gate | proposal; needs named rota | operator, clinical lead | COVERED (START Step 8 "need a named on-call rota first") | Escalation chain matches canonical 31 Oct C-69 |
| S-415 | H2 ≥95% claimed before escalation ends; 100% see numbers immediately | Targets H2 | launch gate | proposal | clinical lead | COVERED (START Step 8) | — |
| S-416 | H3 overnight/unanswered follow-up by first on-duty counsellor within 12 h; H4 check-in within 24 h after crisis contact if he agreed | Targets H3–H4 | launch gate | proposal | clinician | COVERED (START Step 8) | Canonical 19 Oct: follow-up timings "set with the clinical lead (OPEN)" |
| S-417 | Spike size to plan for (proposal 10× pilot's busiest hour, set after pilot) | Targets "decide" 3 | open question | open | operator | COVERED (START §5 "the size of the crisis spike to plan for") | — |
| S-418 | Measure with existing `load.mjs`, `gameday.mjs`, Playwright fault specs; add DB "stall" as ~30-line Node proxy; new tool only as §12.3 ask | Targets "decide" 4 | rule | proposal (corrected 7 Nov) | §12.3 | COVERED (START Step 8; MP §2.2 item 9 E-36) | consistent (Toxiproxy not installed) |
### 22. MCSA_PreMortem_v1.md (7 Nov; PROPOSAL; START "Throughout": keep as risk register, close its "ten to do first")

Coverage convention for this doc: every row is at least tracked by START "Throughout" (register). "COVERED (register only)" means no START/AMENDMENT/MP build step implements the mitigation.

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-419 | A1 Help-first e2e on every route, in every new screen's definition of done | PM A1 | rule | built (`help-first.spec`); extend | §12.5 | COVERED (START Step 2b; ten-to-do #6) | — |
| S-420 | A2 guard test before restyle: numbers render JS-off, offline, <50 KB | PM A2 | build item | planned | crisis path | COVERED (START Step 2b) | — |
| S-421 | A3 fixed re-check schedule for crisis numbers (proposal: every 3 months, named person); provenance fields | PM A3 | rule | proposal | §12.4 | COVERED (register only); GBV provenance and WhatsApp relabel COVERED (MP §2.2 #14–15) | — (Trust doc proposed monthly, S-148) |
| S-422 | A4 heavy-tap help card | PM A4 | build item | decided 20 Oct; not built | crisis path | COVERED (START Step 2a) | — |
| S-423 | A5 alert a person for every "I'm not safe" (outbox; push → SMS → escalation; one alert per on-call expert) | PM A5 | build item | missing | §12.3 (sender) | COVERED (START Step 2 → MP §2.2 #7) | — |
| S-424 | A6 claimed-then-silent: lease returns ticket, backup roster alerted (gameday) | PM A6 | build item | planned | crisis path | COVERED-VIA-MASTER-PLAN (MP §5 A2-18) — not in MP §2.2 list | — |
| S-425 | A7 honest copy; "no counsellor free → numbers"; tour never promises a person | PM A7 | rule | decided | — | COVERED-VIA-MASTER-PLAN (MP §5, §6 C-42) | — |
| S-426 | A8–A13 DG1, F-009, queue order, never-shed, flood rate limits, run-once jobs | PM A8–A13 | build item | not built / planned | crisis path | COVERED (START Step 2 → MP §2.2 #1–5, #8) | — |
| S-427 | A14 distress items reach only the 31 Oct roles (rota + staff moderators with exposure limits + logged admin break-glass); narrow code test-first | PM A14 | build item | code doesn't match | crisis path | COVERED (START Step 2 → MP §2.2 #10) | MP §2.2 #10 text still says "on-call professional rota only"; PreMortem uses canonical 31 Oct — canonical wins, MP item must be read against it |
| S-428 | A15 anger/harm-at-home posts held until a human looks, jump the queue, risk to others → on-call | PM A15 | build item | decided; not all built | crisis path | COVERED-VIA-MASTER-PLAN (MP §6 Moderators) — no build step | — |
| S-429 | A16 human-sourced word lists per language; never claim coverage we lack | PM A16 | build item | English only | clinician, native speakers | COVERED-VIA-MASTER-PLAN (MP §5 B-10, §11.1 item 25) | — |
| S-430 | A17 PIN, quick exit, merged "Is this you?" screen, neutral notifications | PM A17 | build item | decided; partly built | clinician + lawyer (merged screen) | COVERED (START Step 5 screens of record) — backend NOT COVERED | — |
| S-431 | A18 `ai-boundary` audit in CI; AI off | PM A18 | rule | built | §12.5 | COVERED (START §3) | — |
| S-432 | A19 PHQ-9 item 9 rule | PM A19 | build item | when PHQ-9 built | clinician | COVERED (MP §2.2 #16) | — |
| S-433 | A20/E5 launch gate: no live crisis features without named clinician, staffed rota, ethics approval; who does safety work named before live | PM A20, E5 | launch gate | decided for hallway test; launch gate proposal | clinician, ethics committee, operator | COVERED-VIA-MASTER-PLAN (MP §12.3 pilot gate) | — |
| S-434 | B1 R17 checked by watching first-time users (hallway test) | PM B1 | launch gate | decided 27 Oct | — | COVERED-VIA-MASTER-PLAN (MP §6 C-43 journeys with tour declined) | — |
| S-435 | B2 tick model; "sent" only after server confirms | PM B2 | build item | decided 7 Nov | crisis path | COVERED (START Step 2c) | — |
| S-436 | B3 bind queued items to the account; wipe on account change | PM B3 (W R2) | build item | proposed | crisis path | COVERED (register only) | — |
| S-437 | B4 offline logout "finishes when signal returns" | PM B4 (W R3) | build item | decided (W R3) | — | COVERED (register only) | — |
| S-438 | B5 `navigator.storage.persist()`, install prompt, card re-cached every visit | PM B5 (W R4) | build item | proposed | — | COVERED (register only) | — |
| S-439 | B6 first install on flaky line: card first, then shell in parts | PM B6 (W R5) | build item | proposed | — | COVERED (register only) | — |
| S-440 | B7 WebKit offline proof path plus a real iPhone run | PM B7 (W R6) | launch gate | open | §12.2 (iPhone rehearsal needs a tunnel/host, MP §2.6) | COVERED (register only); MP §4 notes WebKit cache-level proof only | — |
| S-441 | B8 neutral lock-screen text; quiet hours | PM B8 | rule | decided | — | COVERED (register only) — see S-051 | — |
| S-442 | B9 native reviewers; no MT; incomplete strings marked "· EN" | PM B9 | rule | decided | native speakers | COVERED-VIA-MASTER-PLAN (MP §2.5 D-30, §7) | — |
| S-443 | B10 OPEN/UNSIGNED items built only as labelled placeholders and listed in every report | PM B10 | rule | decided (UI build prompt) | — | COVERED (START Step 5 via UI build prompt) | — |
| S-444 | B11 booking times: server time authority, double-booking guard, tests | PM B11 | build item | not built | crisis path | COVERED (START Step 2 → MP §2.2 #6) — double-booking guard not named there | — |
| S-445 | B12 deletion/download: re-confirm, one tap, undo window (lawyer), per-store deletion tests | PM B12 | build item | partly decided 31 Oct | lawyer | COVERED (register only) — canonical 31 Oct C-67 | — |
| S-446 | B13–B16 auto-rules never remove; grootman placeholders; 7 Nov no-doubt rules; crisis help never limited by pools | PM B13–B16 | rule | decided | §12.6 (B14) | COVERED (START Steps 5–6; canonical) | — |
| S-447 | B17 watch challenge-scoring fairness for new Firesides in pilot | PM B17 | open question | known trade-off | — | COVERED (register only) | — |
| S-448 | C1 per-route JavaScript and font budget checked in CI | PM C1 | build item | proposed | — | COVERED (register only) | — |
| S-449 | C2 photos only in Best experience; 0 KB images in Battery saver; size budget | PM C2 | build item | decided 6 Nov | — | COVERED (AMENDMENT §5 image pipeline) | — |
| S-450 | C3 reduced motion respected; little or no blur; calm screen | PM C3 | rule | decided | — | COVERED (START Step 5) | — |
| S-451 | C4–C5 spike load at set size; DB stall scenario | PM C4–C5 | build item | spike size OPEN; stall planned | crisis path | COVERED (START Step 8; MP §2.2 #9) | — |
| S-452 | C6 backups, restore drill, written recovery time | PM C6 (W R9) | build item | partly built | §12.2 | COVERED (register only) | — |
| S-453 | C7 AWS free plan: never the only copy; export routine; reminder before end (6 months; erased 90 days after) | PM C7 | rule / build item | proposed | §12.2 | COVERED (register only); canonical 31 Oct records the plan terms | — |
| S-454 | C8 GitHub budget stop on; full browser matrix nightly; Chromium on every push | PM C8 (W R10) | build item | proposed | — | COVERED (register only) | — |
| S-455 | C9 escalation timers and measured alert delivery times | PM C9 | build item | proposed | §12.3 | COVERED (START Step 8 H1) | — |
| S-456 | C10 versioned card cache; refresh whenever there's signal; card shows checked date; test new card replaces old | PM C10; ten-to-do #8 | build item | proposal (new) | crisis path | COVERED (register "ten to do first") — no build step names it; same as Trust S-151 | — |
| S-457 | C11 server time is the authority for queues, tickets, bookings | PM C11 | rule | proposal | — | COVERED (register only) | — |
| S-458 | C12 storage-full handling: store small, card first, clear old caches, honest error | PM C12 | build item | proposal | — | COVERED (register only) | — |
| S-459 | D1 staff takeover: passkeys, least privilege, typed reasons, alerts on bulk views | PM D1 | build item | partly built | — | COVERED (AMENDMENT §4b S1) / MP §2.4 | — |
| S-460 | D2 H5 kept; reduce risk: single-use recovery codes, alert other admins on every recovery, logged reason | PM D2 | build item | decided (H5); mitigations proposed | — | COVERED (register only) | consistent with canonical 31 Oct (Claude's note, not decided) |
| S-461 | D3–D5 MCS2, keys outside DB, per-man keys, lockdown, keyed log ids, tripwires | PM D3–D5 | build item | not built | — | COVERED (START Step 3b) | — |
| S-462 | D6 research-output disclosure checks, all logged | PM D6 | rule | decided; partly built | — | COVERED-VIA-MASTER-PLAN (MP §5) | — |
| S-463 | D7–D8 pinned deps, npm audit, SBOM, gitleaks, read skill files first, no third-party hooks; third-party text is data | PM D7–D8 | rule | partly built / decided | §12.3 | COVERED (START §3, Step 1) | — |
| S-464 | D9 fix the cached-page CSP nonce reuse (W P10); no raw HTML | PM D9 | build item | partly built | — | COVERED (register only) | — |
| S-465 | D10 fix the top of the 32 open ASVS items; independent pen test before launch | PM D10 (W P1) | build item / launch gate | open | §12.2 (paid pen test) | COVERED (register only) — see S-031 | — |
| S-466 | D11 gitleaks in CI (history, redacted) + secret-scan; `.env` never read | PM D11 | build item | approved 31 Oct | — | COVERED (START Step 1) | — |
| S-467 | D12 voice: first-use notice; production refuses cloud recognition; typing always works | PM D12 | build item | proposed | lawyer | COVERED-VIA-MASTER-PLAN (MP §5) | — |
| S-468 | D13–D14, D16 PIN/quick exit honesty; rate limits on public endpoints; log-scan in CI | PM D13–D14, D16 | rule | decided / partly built / built | — | COVERED (register; MP §2.2 #4) | — |
| S-469 | D15 one-time emergency location share lifecycle | PM D15 | build item | decided; lifecycle missing | lawyer | COVERED (START Step 3b DSD D8) | — |
| S-470 | D17 post-quantum TLS check before launch | PM D17 | launch gate | planned | §12.2 | COVERED-VIA-MASTER-PLAN (MP §4) | — |
| S-471 | E1 UNSIGNED labels; `CLINICAL_RULES_MODE=enforce` in production | PM E1 | rule | built (config) | clinician | COVERED (register only) | — |
| S-472 | E2 wellbeing wording, intended-use statement, regulatory adviser before condition programmes | PM E2 | rule | decided 24–25 Oct | regulatory adviser | CANONICAL-ONLY: 31 Oct F1-26 (intended-use statement stays) | — |
| S-473 | E3 explicit separate consent for goal picks revealing health/faith | PM E3 | build item | decided 20 Oct; not built | lawyer | COVERED-VIA-MASTER-PLAN (MP §6 C-38) — no build step | — |
| S-474 | E4 caps and pauses, reflective rounds, confidential line | PM E4 | build item | decided; caps OPEN | clinical lead | COVERED-VIA-MASTER-PLAN (MP §6) | — |
| S-475 | E6 two-person key recovery; runbook; a second admin | PM E6 | build item | proposal | — | COVERED (register only) | — |
| S-476 | E7 launch checklist of every ⟦LAWYER⟧ item (deletion window, reporting duties, terms, consent wording) | PM E7 | launch gate | proposal | lawyer | COVERED (register only) | — |
| S-477 | F1–F7 build-process guards (Step 0a folder/branch/commit check; never write frozen original; generators only; Stryker weekly; precedence; 489 baseline + ratchet; MrsNqobiG identity, no co-author lines) | PM F1–F7 | rule | decided / planned | — | COVERED (START §2, §3, Step 0a, Step 0; MP §2.5) | — |
### 23. MCSA_Build_Toolkit_v1.md (29 Oct; addenda 29–31 Oct)

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-478 | Method: operator harness R1–R6 + superpowers test-first skill; crisis fixes test-first and alone | Toolkit "Method" | rule | decided 29 Oct; skill copy approved 31 Oct | — | COVERED (START §3, Step 1 skill copies) | Canonical 30 Oct: harness v2 changes apply where a repo has better advice; honesty rules, LOCKED rules and §12 stops unchanged |
| S-479 | Design tools impeccable (Apache-2.0, laptop only) and ui-skills (MIT) | Toolkit "Design" | build item (tooling) | not approved | §12.3 | NOT COVERED — waiting (START §5 Tools: impeccable, ui-skills) | — |
| S-480 | ponytail skill files only, hooks and band off; CLAUDE.md wins (crisis test-first; limits first) | Toolkit "Writing code"; Addendum 30 Oct | rule / build item | approved 31 Oct (skill copies) | §12.3 | COVERED (START Step 1 approved skill copies) | — |
| S-481 | Code guardrails on every PR: TypeScript, svelte-check, ESLint, Prettier, Semgrep CE, gitleaks, osv-scanner | Toolkit "Code guardrails"; order step 1 | build item | svelte-check, Semgrep CE, gitleaks approved; ESLint/Prettier approved but "reworked before install"; osv-scanner not approved | §12.3 | PARTIAL: svelte-check, Semgrep, gitleaks COVERED (START Step 1); ESLint/Prettier NOT COVERED; osv-scanner waiting (START §5) | Canonical 31 Oct: ESLint/Prettier rows reworked before install — toolkit's "approved, install" loses |
| S-482 | Security review: Trail of Bits skills with OWASP ASVS checklist; one ASVS review on the result (toolkit order step 3) | Toolkit "Security review"; order step 3 | build item | ToB skill copies approved 31 Oct | — | PARTIAL: skill copies COVERED (START Step 1); the review run itself NOT COVERED as a step | — |
| S-483 | `/ponytail-review` on each change and one `/ponytail-audit` of the whole repo | Toolkit order step 3 | build item | proposal | — | NOT COVERED as a step | — |
| S-484 | Playwright CLI and MCP for every-role journeys, keyboard-only and screen-reader checks, random "monkey" run | Toolkit "Journey and accessibility tests"; order step 4 | build item | not approved | §12.3 | NOT COVERED — waiting (START §5 Tools: Playwright CLI/MCP); journeys per role via existing `@playwright/test` COVERED-VIA-MASTER-PLAN (MP §4 C-43) | — |
| S-485 | chaos-maker (browser) and Toxiproxy (server–DB) for anti-fragility | Toolkit "Breaking things"; order step 2 | do-not-build (now) | canonical 29 Oct toolkit line | §12.3 | n/a | **Superseded:** MP §9 E-08 (accepted 31 Oct): install neither; use Playwright faults + ~30-line Node stall proxy — toolkit loses |
| S-486 | Run-once jobs via Postgres advisory locks (no trigger.dev) | Toolkit "Run-once" | rule | decided | — | COVERED (MP §2.2 #5, E-09) | — |
| S-487 | OpenTelemetry self-hosted for errors and slow paths; no third-party crash tools | Toolkit "Monitoring" | build item | "approved 29 Sept"; canonical 31 Oct: OTel row reworked before install | §12.3 | NOT COVERED (not in START Step 1) | Canonical 31 Oct requires rework before install |
| S-488 | Post-quantum: no library; Node 22.20+ and an X25519MLKEM768 host | Toolkit "Post-quantum" | rule / launch gate | decided (canonical 29 Oct) | §12.2 | COVERED-VIA-MASTER-PLAN (MP §4 Node, Hosting) | — |
| S-489 | repomix with `.env` and secrets excluded | Toolkit "Context" | build item (tooling) | approved 31 Oct | §12.3 | COVERED (START Step 1; MP §3 E-13 flags) | — |
| S-490 | Native-speaker recordings of fixed messages (help card, tour, key lines) in all 5 languages | Toolkit "Spoken help"; Hugging Face addendum | build item | decided 29 Oct | native speakers; §12.2 (studio cost) | COVERED-VIA-MASTER-PLAN (MP §7 Voice; §11.1 item 34) — no build step | — |
| S-491 | Simba-TTS (CC BY 4.0) as best free TTS candidate for af/st/xh/tn if ever needed, after data-licence check and native review; no isiZulu voice | Toolkit HF addendum | open question | candidate | §12.3 | NOT COVERED | — |
| S-492 | Online gatherings: owncast (audio-first, directory listing off); small huddles via browser P2P audio (TURN costs money) | Toolkit "Gatherings online" | build item | repo adopted 29 Oct (canonical); server is §12 | §12.2, §12.3 | NOT COVERED | — |
| S-493 | Paid → free routes (Semgrep CE, osv-scanner, ASVS + own tests, advisory locks, own offline store, OTel, owncast/mediamtx); independent pen test stays | Toolkit "Paid things" | rule | decided 29 Oct (operator) | — | PARTIAL (START Step 1 tools); pen test NOT COVERED (S-031) | — |
| S-494 | Legal "reverse engineer": study public docs/open code, clean-room; no decompiling, non-public code, licence bypass; CC-BY-SA duties accepted; assume MCSA is "commercial" | Toolkit "Reverse engineer" | rule | decided 29 Oct (canonical) | lawyer (edge cases) | NOT COVERED in START (canonical only) | — |
| S-495 | Offline help card CI size check "worth adding" | Toolkit "Why not the rest" | build item | stale | — | n/a | MP §4: already built (5,732 bytes, build fails >50 KB or any `<script>`) — toolkit line out of date |
| S-496 | Rejected repos: chisel, spy-debugger, surveillance/defence, blockchain, unlicensed, AGPL video with paid APIs, agent OSes; triage repos (triage-flow, rakshai, MentalLLaMA, CPsyCoun, wp-triage) | Toolkit "Rejected"; triage addendum | do-not-build | decided (toolkit) | — | NOT COVERED explicitly (START "Nothing unapproved is installed") | — |
| S-497 | ReproSchema for research questionnaires only (R9, ethics-gated; instrument terms checked) | Toolkit triage addendum | build item | candidate | §12.3, lawyer, ethics committee | NOT COVERED | — |
| S-498 | aipoch/medical-research-skills: selected research-design skills only, never in app; no medical-translation | Toolkit aipoch addendum | rule | §12.3 yes 31 Oct on conditions (canonical) | — | COVERED (START Step 1 approved skill copies) | — |
| S-499 | sscisubagent-skills not needed (its LLM "suicide type" analyser must never touch MCSA data); EDSL no; research-plugins and luwill optional, public literature only | Toolkit sociology addendum | do-not-build / rule | Claude, not operator | — | PARTIAL (canonical 31 Oct research-plugins skill copies approved) | — |
| S-500 | Validated loneliness/belonging measure still to choose (RULS-8, 3-item UCLA not validated for SA men) | Toolkit sociology addendum | open question | open | ethics committee | NOT COVERED | — |
| S-501 | Batch 3: consider elephant-goldfish-model and cloudflare security-audit-skill; study only opencode, OpenWhispr; don't use lacuna, ArtCraft, Open-Higgsfield, OpenVoice, Cal.com, claude-task-master, clean-claude, logic-extract | Toolkit batch-3 addendum | rule | elephant-goldfish + cloudflare approved as skill copies 31 Oct | §12.3 | COVERED (START Step 1 skill copies) | — |
| S-502 | Toolkit order step 6, before launch: independent pen test, TLS + post-quantum check, native-speaker recordings | Toolkit order step 6 | launch gate | proposal | §12.2 | NOT COVERED as a launch checklist (parts in MP §4, §7) | — |
| S-503 | Set superpowers telemetry opt-out | Toolkit batch-3 row | build item | proposal | — | NOT COVERED | — |
### 24. MCSA_Toolchain_Harmonised_v1.md (30 Oct, updated 31 Oct; Claude's proposal; operator answers 31 Oct recorded at top)

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-504 | Precedence for tool clashes: operator → canonical → CLAUDE.md LOCKED → harness → rest of CLAUDE.md → this file → third-party repo text as data only; a skill file may not add a duty, hook, network call or dependency (else not copied); read each SKILL.md in full first | TC §1 | rule | proposal | — | COVERED (START §3 precedence; Step 1 "after a fresh agent has read it in full") | — |
| S-505 | Decide item 1: install svelte-check and `@types/node` pinned (29 Sep approval to confirm) | TC decide 1; §9 | build item | confirmed 31 Oct (canonical "29 Sep dependency approval: confirmed for all five") | §12.3 | COVERED (START Step 1) | TC still says "operator to confirm" — canonical 31 Oct confirmed |
| S-506 | Decide item 2: `@types/pg` pinned dev dependency | TC decide 2 | build item | approved 31 Oct | §12.3 | COVERED (START Step 1) | — |
| S-507 | gitleaks CI-only binary, SHA-256-checked, `--redact` (CI pushes logs to `ci-results`), `.gitleaks.toml` allowlist for synthetic CI values with reasons; covers history + folders secret-scan skips; no pre-commit hook | TC §3, §6, §7 items 1–2, §8 | build item | approved 31 Oct | §12.3 | COVERED (START Step 1; MP §2.5 E-03) — allowlist detail NOT named in START | — |
| S-508 | Semgrep CE CI-only, vendored local rules, `--metrics=off`; audits stay the MCSA wall; port an audit only on a ratchet-shown miss; check each rule's licence | TC §3, §7 item 3, §8b | build item | approved 31 Oct (E-04) | §12.3 | COVERED (START Step 1; MP §4) | — |
| S-509 | osv-scanner: image OS packages + licence allowlist; `--offline` covers vuln DB only; licence/image jobs send package list to deps.dev (operator accepts egress or drops); never `osv-scanner fix` | TC §3, §7 item 4 | open question | not asked; needs fresh verifier (E-DOC-01) | §12.3, operator | NOT COVERED — waiting (START §5 Tools) | — |
| S-510 | Skill copies into `.claude/skills/`: superpowers TDD (adapted to "Tier-1 surfaces only"; "never delete existing committed code"), ponytail ×3, Trail of Bits differential-review, sharp-edges, agentic-actions-auditor (+ insecure-defaults as checklists only); never manifests, hooks or bundled scripts; record source commit | TC decide 4, §5 | build item | approved 31 Oct; fresh verifier E-DOC-03 not yet run — "run it before the copies land" | §12.3 | COVERED (START Step 1 "each after a fresh agent has read it in full") | — |
| S-511 | ui-skills skill copy | TC decide 4 | build item | not asked | §12.3 | NOT COVERED — waiting (START §5) | — |
| S-512 | Trail of Bits `supply-chain-risk-auditor` not used (runs bundled Python calling osv.dev, npm, GitHub; needs `uv`) | TC §3 | do-not-build | proposal | §12.3 | NOT COVERED explicitly (START "Nothing unapproved is installed") | — |
| S-513 | Playwright CLI pinned, laptop/localhost only, never CI, never `--persistent`, never `attach`; MCP only as fallback with `--isolated`, own §12.3 ask | TC §3, §7 items 6–6b, §8 | build item (tooling) | not asked; needs fresh verifier (E-DOC-02) | §12.3 | NOT COVERED — waiting (START §5) | — |
| S-514 | repomix pinned `npx` on laptop; Secretlint/gitignore on; ignore `.env*`, `.certs/**`, `data/**`, `docs/consolidation/**`, `test-results/**`, `reports/**`; scratch output; never `--remote`; never commit | TC §7 item 5 | build item | approved 31 Oct | §12.3 | COVERED (START Step 1; MP §3 E-13) | — |
| S-515 | impeccable: scan from source before the §12.3 ask; laptop only (downloads native binary) | TC decide 6, Limits | build item | not scanned | §12.3 | NOT COVERED — waiting (START §5) | — |
| S-516 | Remove unused `@stryker-mutator/vitest-runner`, ledger entry | TC decide 8 | build item | approved 31 Oct | — | COVERED (START Step 1) | — |
| S-517 | Every loop: SPEC (grep every caller) → RED (Tier-1 failing test first; Playwright spec; faults via route/setOffline/throttling/gameday) → BUILD smallest change → SELF-AUDIT (`npm run check` once installed, run-all, specs, Alloy `--check` if ticket table changed, `/ponytail-review`, ToB differential-review on crisis/consent/audit/store files by a fresh agent) → LEDGER `GUARD:` line | TC §4 "Every loop" | rule | proposal | — | PARTIAL (START §3 test-first; MP §3 ledger rules); ponytail/ToB steps not in START | — |
| S-518 | No crisis fix waits for a new tool's approval; gated items skipped and reported | TC §4 | rule | proposal | — | NOT COVERED explicitly | — |
| S-519 | Add `npm run check` script (none today) | TC §2 "Missing", §4 | build item | not built | — | PARTIAL (svelte-check install, START Step 1) | — |
| S-520 | CI order: … Docker image → build + provenance → type check only after recorded baseline/ratchet → audits → Alloy → Tier-1 → e2e (5 browsers) + skip gate → load → gameday + stall → gitleaks, Semgrep, osv (each after yes) → Scorecard → report gate | TC §4 "Every push" | build item | proposal | §12.3 | PARTIAL (MP §4, §11.1 item 44 baseline first) | — |
| S-521 | Each new CI step gets an `id`, `continue-on-error: true`, an outcome echo in the "record this job's outcomes" block, and the report gate's `-ge 27` count raised by one | TC §4 | build item | proposal | — | NOT COVERED (MP §2.5 only "skipped audit is a failure") | — |
| S-522 | Weekly: add `node tools/mutation-check.mjs` (20 safety mutants, not run in any workflow) to `mutation.yml` | TC §2, §4, §8 | build item | proposal | — | COVERED (START Step 3 → MP §2.5 E-34) | — |
| S-523 | Each milestone: `/ponytail-audit`; ToB `agentic-actions-auditor` on `.github/workflows/`; refresh ASVS map; one repomix pack for fresh-agent review | TC §4 "Each milestone" | build item | proposal (gated) | §12.3 | NOT COVERED as a cadence | — |
| S-524 | Extend `ci-pins.mjs`: service images (`postgres:16`) pinned by digest; every downloaded binary followed by `sha256sum -c` | TC §7 item 7 | build item | proposal | — | COVERED (START Step 3 → MP §2.5 E-29) | — |
| S-525 | No third-party hooks in MCSA sessions (superpowers SessionStart, ponytail hooks/band, ToB fp-check/gh-cli/modern-python, agent-skills sdd-cache, sscisubagent chat.message refused); no git hooks | TC §6 | rule | proposal | — | COVERED (START §3 "No third-party hooks") | — |
| S-526 | No repo-wide Prettier (would move `mutation-check.mjs` exact strings, touch generated files); ESLint only for a rule no audit covers | TC §8, §12 | rule | proposal; E-02 refuted, not offered | operator | NOT COVERED (open) | Canonical 31 Oct: ESLint/Prettier approved but rows "reworked before install" — this is the rework, still unverified |
| S-527 | OpenTelemetry deferred: Block M monitor now; OTel only after hosting exists, through `monitor-boundary` and `log-scan` | TC §8 | open question | E-10 unconfirmed | §12.2, §12.3 | NOT COVERED | Canonical 29 Oct names OTel for monitoring; 31 Oct says rework before install — open |
| S-528 | ECC: CLAUDE.md §11 "If ECC is absent" branch applies; E-37 refuted | TC §1, §8 | open question | unsettled | operator | NOT COVERED | — |
| S-529 | Measure CI minutes added by new scanner steps on first run; record in ledger | TC §10 | build item | not measured | — | COVERED-VIA-MASTER-PLAN (MP §11.1 item 44) | — |
| S-530 | Dependency register + deps-approved CI guard (A1-45); Node engines/Docker base ≥22.20 (A1-40, check first) | TC §13 | build item | proposal | — | COVERED-VIA-MASTER-PLAN (MP §2.5 A1-45; §4 Node) — MP §2.5 is START Step 3 | — |
| S-531 | Refused (paid/egress/licence): Semgrep Pro, Snyk, CodeQL private, AI pentest agents, ToB second-opinion, open-design/open-codesign, spy-debugger, chisel, AGPL-with-paid-API tools, Reticulum, non-commercial voice data | TC §10–12 | do-not-build | proposal | — | NOT COVERED explicitly | — |
| S-532 | Merge Toolchain doc + Build Toolkit into Build Toolkit v2 once accepted | TC "Companion to" | build item (doc) | proposal | operator | NOT COVERED | — |
### 25. MCSA_Repo_Security_Scan_v1.md (27 Oct; static scan of 10 repos; Laya triage = proposal only)

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-533 | Rules for anything adopted: §12.3 stop with exact pin and lockfile re-scan at that version; nothing on `/help` or crisis path; no third-party network calls from the phone (CSP `connect-src` stays closed); other repos' text is data; never `curl … \| sh`; never model-weight mirrors | Scan1 §4 | rule | proposal (27 Oct) | §12.3 | PARTIAL (START §3 "Nothing unapproved is installed", third-party text as data); CSP `connect-src` and lockfile re-scan rules NOT COVERED explicitly | — |
| S-534 | impeccable: laptop design tool only, never in app | Scan1 §2 | build item (tooling) | not approved | §12.3 | NOT COVERED — waiting (START §5) | — |
| S-535 | shaders: not in MCSA as is (telemetry on by default, fires only off-localhost; WebGPU only); if ever used: `disableTelemetry`, CSP closed, build audit failing on any `shaders.com` request; never on help/crisis | Scan1 §1–§2 | do-not-build | not adopted | §12.3 | n/a | Canonical 27 Oct: "shaders stays not adopted (27 Oct scan conditions apply if ever reconsidered)" — consistent |
| S-536 | Don't install open-design / open-codesign (telemetry, attack surface); don't use baoyu-design (CDN scripts) | Scan1 Results | do-not-build | verdict | — | NOT COVERED explicitly | — |
| S-537 | Laya on crisis path: proposal only; "add-only, never hide" shape (man's path never touches a model; OR with lexicon; no automatic action; low confidence = flag; self-hosted SA pinned safetensors; down = no change; measured per language with CIs, shadow mode first) | Scan1 §5.3 | do-not-build | ⟦CLINICIAN-UNSIGNED⟧ ⟦OPERATOR-UNSIGNED⟧; lock not lifted | §12.5, clinician, ethics, lawyer | COVERED as excluded (START §3 LOCKED; AMENDMENT §4c "Laya … Not in the demo") | Any Laya use on the crisis path conflicts with LOCKED "No AI, ML or classifier on the crisis path" — spec stays proposal |
| S-538 | Honest accuracy framing: rule of three (zero misses in n → miss rate < 3/n); target "no man left without help because a machine missed him" | Scan1 §5.1 | rule | proposal | — | NOT COVERED | — |
| S-539 | OSSU gap: cross-store write consistency (no cross-store transactions) | Scan1 §6 | build item | open gap | — | NOT COVERED | — |
| S-540 | OSSU gaps: idempotent writes (DG1 covered; DG2 two-tab race open), shared persistent rate limits, key management, crisis-flood protection | Scan1 §6 | build item | open | crisis path | PARTIAL: DG1, rate limits, flood COVERED (MP §2.2); KMS COVERED (DSD D2); DG2 NOT COVERED (S-184) | — |
### 26. MCSA_Repo_Scan_Batch2_v1.md (29 Oct; 102 repos, static scan)

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-541 | Never copy repos with committed keys (Sign-Language-Recognition, HandyVoice); replace mirotalkbro's shipped TLS key before any use; no-licence repos are read-only | Batch2 "Safety findings" 1–3 | do-not-build / rule | verdict | — | NOT COVERED explicitly | — |
| S-542 | AGPL tools (mirotalkbro, VoiceStudio, OpenMontage, OpenViking, Orodruin) bind us if run modified as a service; Reticulum bars AI-dataset use | Batch2 "Safety findings" 4 | rule | verdict | lawyer | NOT COVERED explicitly | — |
| S-543 | Post-quantum: no library; confirm server Node ≥22.20 and TLS terminator offers X25519MLKEM768; don't use PQClean; liboqs/mlkem-native only if app-level PQ ever needed | Batch2 "Post-quantum" | launch gate / rule | operator task not done | §12.2 | COVERED-VIA-MASTER-PLAN (MP §4) | — |
| S-544 | Run pqc-tools' scanner once on our code (no key needed) | Batch2 "Post-quantum" | build item | suggestion | §12.3 | NOT COVERED | — |
| S-545 | Use now (dev-time): Playwright CLI/MCP journeys incl. keyboard-only, screen-reader and monkey runs; Trail of Bits skills; superpowers/agent-skills; repomix with `.env` excluded | Batch2 "Use now" | build item (tooling) | ToB, superpowers, repomix approved 31 Oct; Playwright CLI/MCP not | §12.3 | PARTIAL (START Step 1); Playwright CLI/MCP waiting (START §5) | — |
| S-546 | Live gatherings: owncast or mediamtx, audio-first, low-bitrate, recordings in Courses; skip plugNmeet and mirotalkbro | Batch2 "Consider"; Combination 2 | build item | adopted 29 Oct (canonical "online gatherings") | §12.2, §12.3 | NOT COVERED (MP §11.w2 item 17 notes owncast server cost unlisted) | — |
| S-547 | Postgres-based job queue inside our DB as a lighter alternative to trigger.dev (not scanned) | Batch2 "Consider" | open question | suggestion | — | COVERED (MP §2.2 #5 advisory locks) | — |
| S-548 | VoiceStudio as an offline studio tool to pre-record fixed messages (commercial voices only, native review, no cloning) | Batch2 "Consider"; Combination 3 | do-not-build | suggestion | §12.3 | n/a | Canonical 29 Oct: fixed messages "are recorded by native speakers"; Toolchain §11 refuses VoiceStudio (AGPL + non-commercial weights) — spec loses |
| S-549 | rxdb only if our own offline sync proves too weak (paid storage noted) | Batch2 "Consider" | open question | suggestion | §12.3 | n/a | Canonical 20 Oct: sync stays our own code |
| S-550 | Accessibility lessons: on-device/offline first; screen reader and switch access first-class; work with phone's head-tracking/dwell services; vibration + visual alerts and captions for Deaf men | Batch2 "Study only" | build item | study only | — | NOT COVERED (vibration/visual alerts, captions) | — |
| S-551 | SASL needs its own data and Deaf community involvement (repos are ASL only) | Batch2 "Study only" | rule | verdict | Deaf-led partner | COVERED-VIA-MASTER-PLAN (MP §7, §11.1 item 34 D-20) | consistent (canonical "the Deaf-led SASL partner") |
| S-552 | Don't copy facial emotion recognition or cloud-AI camera apps | Batch2 "Study only" | do-not-build | verdict | — | COVERED (AMENDMENT §4d) | — |
| S-553 | Web equivalents for low data (B7): SW caching, right-sized images, throttled testing | Batch2 "Debugging and low-data" | build item | proposal | — | COVERED (AMENDMENT §5 image pipeline; START Step 8) | — |
| S-554 | Don't use: chisel, Orodruin, OpenFoundry, TacticalMesh, Palantir SDK, awesome-edge-ai, Reticulum, 7 blockchain repos, Supabase, Expo, course-video-manager, OpenMontage, agent OSes; pentest agents not now (paid keys; only own staging with written scope later); they don't replace the independent pen test | Batch2 "Don't use" | do-not-build | verdict | §12.2 | PARTIAL (canonical 20 Oct "No copying Palantir"); rest NOT COVERED explicitly | — |
### 27. MCSA_TTS_Provider_Research_v1.md (22 Sept; build-time audio for static copy)

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-555 | Build-time TTS only: audio generated once for a fixed set of static strings (consent, crisis card, onboarding), shipped cached; no user content sent at runtime | TTS intro "Use case constraints" | rule | research (22 Sep) | — | COVERED-VIA-MASTER-PLAN (MP §7: fixed messages cached so the help card can be heard with no signal) | — |
| S-556 | Recommendation: Azure AI Speech (South Africa North, $15/1M chars) for isiZulu, Afrikaans, SA English now; isiXhosa/Setswana open | TTS "Bottom line" | do-not-build | recommendation (22 Sep) | §12.2 (paid), §12.3 | n/a | **Superseded:** canonical 29 Oct "fixed messages are recorded by native speakers"; MP §11.w2 item 11 flags TIA v6 still budgeting Azure TTS — spec loses |
| S-557 | Azure af/zu/en-ZA voices don't support phonemes/custom lexicon (SSML pronunciation overrides for numbers won't work) | TTS §1 | rule (constraint) | fact (22 Sep) | — | n/a (Azure not used) | — |
| S-558 | Re-check Lelapa AI Vulavula TTS periodically (isiZulu/isiXhosa "Coming Soon"; Setswana not available) | TTS §4 | open question | open | — | NOT COVERED | — |
| S-559 | Lwazi/NCHLT academic route is non-commercial as packaged; licensing conversation with SADiLaR/CSIR/NWU-MuST needed before commercial use | TTS §5 | open question | open | lawyer | NOT COVERED | Later toolkit (29 Oct) records CC BY-SA 4.0 Google/NWU data for af, st, tn, xh — this doc's "no isiXhosa/Setswana TTS found" is superseded by later research |
| S-560 | Fallback: professionally recorded human voice-over for languages without a usable voice | TTS "Bottom line" | build item | option | native speakers; cost | COVERED-VIA-MASTER-PLAN (canonical 29 Oct native-speaker recordings for all 5; MP §7, §11.1 item 34) — no build step | consistent (became the decision) |
### 28. MCSA_SOTA_Benchmark_Register_v1.md (v1.1, 29 Sept; yardstick for audit units U15–U22)

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-561 | Low/no-data and low-storage first: where "newest" and "cheap phone" conflict, the phone wins; newer features only on top; help path works on the oldest supported device | SOTA Limits (operator rule 29 Sep) | rule | decided 29 Sep (operator) | — | COVERED (START Step 5 mobile-first; Step 2b) | — |
| S-562 | Move `tokens.json` to W3C Design Tokens Format 2025.10 (colour, type, spacing, motion, themes, Oklch) | SOTA §1 | build item | proposal | — | PARTIAL (START Step 5 tokens via `tools/gen-tokens.mjs`; DTCG format not named) | — |
| S-563 | Don't copy Apple Liquid Glass; copy its Reduce Transparency / Increase Contrast / Reduce Motion modes; heavy blur not needed | SOTA §1 | rule | recommendation | — | COVERED (canonical 6 Nov Claude's note "blur … sparingly or not at all"; START Step 5) | SOTA's reason ("conflicts with a locked decision: no backdrop blur, flat tonal depth") is superseded by canonical 6 Nov (gradients and shadows allowed) — the advice stands, its reason does not |
| S-564 | Every animation respects `prefers-reduced-motion` (WCAG 2.2 SC 2.3.3) | SOTA §1 | rule | proposal | — | COVERED (canonical 24 Oct calm screen; PreMortem C3) | — |
| S-565 | Measure Core Web Vitals on a low-end device profile and slow network | SOTA §2 | rule | proposal | — | COVERED (START Step 8, T4) | — |
| S-566 | Usability per ISO 9241-11; SUS for real-user tests (U30) | SOTA §2 | build item (test) | proposal | — | NOT COVERED | — |
| S-567 | WCAG 2.2 AA everywhere, AAA where feasible; targets ≥24×24 CSS px (SC 2.5.8) | SOTA §3 | rule | proposal | — | COVERED (MP §2.5/§3 touch targets ≥48 dp; START Step 2b AAA on help) | MP §3 sets ≥48 dp (stricter) — 24 px is only the floor |
| S-568 | EN 301 549 V4.1.1, cognitive accessibility ("Making Content Usable"), WAI-ARIA 1.2, WAI Input guidance (keyboard/switch, label = name, large targets, enough time) | SOTA §3 | rule | proposal | — | NOT COVERED explicitly | — |
| S-569 | Deaf users: text-first help, captions and transcripts; SASL video for key content | SOTA §3 | build item | SASL decided 17 Oct (canonical "Also in force") | Deaf-led partner | COVERED-VIA-MASTER-PLAN (MP §7, §11.1 item 34) | — |
| S-570 | Safety/clinical benchmarks for audit: ISO/IEC 25010, IEC 62304, ISO 14971 (U16 hazard log), IEC 82304-1, DCB0129/0160, STPA, SAHPRA MD08, Samaritans safe-messaging for U19 content policy | SOTA §4 | rule | proposal | — | PARTIAL (STPA built; others NOT COVERED — see S-035) | — |
| S-571 | AI governance yardsticks (NIST AI RMF + AI 600-1, ISO 42001, OWASP GenAI Top 10); don't cite an SA AI policy in funding docs (draft withdrawn 26 Apr 2026) | SOTA §5 | rule | proposal | — | NOT COVERED | — |
| S-572 | DevOps: DORA metrics from CI; SLSA v1.2; CycloneDX 1.7 or SPDX 3.0.1 SBOM every build; Scorecard; OTel server-side | SOTA §6 | build item | partly built (SBOM 1.5, Scorecard) | §12.3 (OTel) | PARTIAL (see S-027) | MP §9 A1-15 (accepted 31 Oct): stay at SLSA Level 1 |
| S-573 | Security: ASVS 5.0.0 Level 2; Top 10:2025; NIST CSF 2.0; passkeys with fallback kept; NIST SP 800-63-4 | SOTA §7 | rule | proposal | — | COVERED-VIA-MASTER-PLAN (MP §8 ASVS map; §2.4 passkeys) | — |
| S-574 | Data quality: ISO/IEC 25012, ISO 8000-1, DAMA NL 12 dimensions as checks in the directory verification cadence | SOTA §8 | build item | proposal | — | NOT COVERED (see S-025) | — |
| S-575 | Stay on latest Postgres 16.x minor (16.15) meanwhile; upgrade to 18 available, not urgent; PITR + restore tests (U18); NIST SP 800-88 Rev 2 for deletion | SOTA §9 | build item | proposal | §12.2 | NOT COVERED | — |
| S-576 | Offline core on Baseline-Widely tech (SW + Cache, IndexedDB, OPFS, `storage.persist()`, `storage.estimate()`, Compression Streams, Navigation Preload, Push, Wasm); Limited-availability APIs (Background Sync etc.) only as extras | SOTA §10 | rule | proposal | — | PARTIAL (PreMortem B5 `persist()` register only; built SW/IndexedDB) | — |
| S-577 | An in-app "Data saver" switch the man controls (not `saveData`/`prefers-reduced-data`) | SOTA §10 | build item | proposal | — | COVERED (START Step 5 — phone modes N113, Battery saver) | Became the three phone modes (canonical 19 Oct) |
| S-578 | Safari 7-day script-storage eviction: help must also exist as a phone-number fallback that needs no app (e.g. a saved contact) | SOTA §10 Risk 2 | build item | proposal | crisis path; numbers only from `crisis-lines.json` | NOT COVERED | — |
| S-579 | An offline help request is never shown as sent ("Not sent: no connection") and shows the numbers; queued non-crisis writes sent on next online open, never relying on Background Sync | SOTA §10 Risk 3 | rule | B-judgment rule (29 Sep) | crisis path | COVERED (START Step 2c) | consistent with canonical 7 Nov tick model |
| S-580 | What each crisis line costs from a prepaid phone (checked in U27) | SOTA §10 Risk 3 | open question | NOT CONFIRMED | §12.4 | COVERED-VIA-MASTER-PLAN (MP §12.2 "do not claim … a call connects on an empty prepaid balance") — check not scheduled | — |
| S-581 | Low-storage rules: text first; media only on request with size shown; AVIF with fallback; lessons downloadable one at a time; storage screen with per-category size + delete; size budget for everything cached | SOTA §10 | build item | proposal | — | PARTIAL (AMENDMENT §5 image pipeline + CI size budget); storage screen and per-lesson download NOT COVERED | — |
| S-582 | Staff tools meet WCAG 2.2 AA; authoring tools meet ATAG 2.0 | SOTA §11 | rule | proposal (our rule) | — | NOT COVERED for staff/authoring | — |
| S-583 | Ambient AI scribes "not state of the art for MCSA yet" | SOTA §11a | do-not-build | recommendation | operator | COVERED (canonical 24 Oct AI off) | consistent |
| S-584 | Moderators: reveal-on-demand for distressing text with exposure counter per shift; per-moderator exposure limit and handover | SOTA §11b | build item | proposal | clinical lead | PARTIAL (canonical 26 Oct soft cap + pause); reveal-on-demand NOT COVERED | Samaritans "end-of-shift debriefs" conflicts with canonical 26 Oct "no forced or single-session debriefs" |
| S-585 | Grootman full lifecycle: apply → screening → training tracked → matching → supervision → report path → ending | SOTA §11c | build item | proposal | §12.6 | COVERED as placeholder only (START Step 6) | — |
| S-586 | Back office: four incident roles, one live incident doc, explicit handover (SRE); 24/7 single-team cover ≈ 8 people with a per-shift cap (staffing question) | SOTA §11d | open question | inference | operator | NOT COVERED (staffing maths AMENDMENT §4a item 4 is related) | — |
### 29. MCSA_Ecosystem_Audit_Plan_v1.md (plan v3, 29 Sept; 33 audit units, 1 done)

Handoff note: the handoff schedules none of U1–U32. MP §2.10 lists only doc updates to this plan (A2-30, A2-31) and an operator-words status note (A1-55, §11.1 item 14).

| ID | Statement | Source | Type | Status as recorded | Stops | Coverage | Canonical conflict |
|---|---|---|---|---|---|---|---|
| S-587 | U0 add-on: production-mode start (`CLINICAL_RULES_MODE=enforce`) to capture exactly what refuses, and runs under both `AGE_POLICY` values | Eco U0 | build item (audit) | not done | — | NOT COVERED (START Step 0 baseline is demo mode per CI) | — |
| S-588 | Part I system audits: U1 ontology (6 schemas, all migrations), U2 state machines, U3 action register, U4 role × action permissions incl. live DB grants vs docs, U6 screen inventory build vs prototype, U13 per-role walkthrough in demo and production-like modes, U7 traceability decision → node → screen → route → test | Eco Part I | build item (audit) | not started | — | NOT COVERED | — |
| S-589 | U5 hand-offs inside and outside the system (helplines, emergency services, NGOs, GBV shelters, hospitals): agreement/MOU, warm transfer, man told what happens next; family and worried-friend referrals | Eco U5 | launch gate (audit) | not started | operator (MOUs) | NOT COVERED | — |
| S-590 | U31 test effectiveness: mutation / deliberate breakage of crisis-path and permission logic, incl. F-001 | Eco U31 | build item (audit) | not started | — | PARTIAL (MP §2.5 mutation-check weekly); F-001 NOT COVERED (S-006) | — |
| S-591 | U23 measured crisis-detection performance: re-run red team, catch rate by language, style, category as counts; check the two pre-sort functions agree (F-001) | Eco U23 | build item (audit) | not started | clinician | PARTIAL (AMENDMENT §4a item 1 recall before/after on fixtures); two-function agreement NOT COVERED | — |
| S-592 | U16 clinical hazard log (hazard → control → test → residual risk → signer) incl. release-blocker register of all 121 CLINICIAN-UNSIGNED / NEEDS-SOURCE / UNREVIEWED marker lines (F-003) | Eco U16 | launch gate | not started | clinician | NOT COVERED (PreMortem is a risk register, not the marker register) | — |
| S-593 | U24 GBV: partner and victim as stakeholders, routing checks, `gbv_own_behaviour` legal-open issue, GBV-sector review | Eco U24 | launch gate (audit) | not started | lawyer, GBV sector | NOT COVERED | — |
| S-594 | U25 platform-abuse cases (grooming mentors, sextortion, scams, extremist recruitment, doxxing, brigading, fake accounts, ban evasion, moderator abuse) → control → test vs `threat-model.md` | Eco U25 | build item (audit) | not started | — | NOT COVERED | — |
| S-595 | U26 shared phones and coercive control: lock-screen, browser history, installed app name/icon, quick exit, what stays on device, session length | Eco U26 | build item (audit) | not started | — | PARTIAL (canonical PIN + quick exit, neutral icon; screens via START Step 5) | — |
| S-596 | U27 live checks of crisis resources: test contact, hours, languages, cost on prepaid airtime, province coverage, re-check cadence, owner; no test calls to the police or ambulance lines | Eco U27 | launch gate | not started | §12.4 | PARTIAL (START §3 numbers via generator; MP §2.2 #14–15) | Consistent with canonical 31 Oct (police/ambulance checked against official source, not test-dialled) |
| S-597 | U28 staffing capacity and 24/7 coverage: roster by hour and language, time to claim, the 03:00 case, load-shedding, cost per man; audit `roster-sim` | Eco U28 | open question / audit | not started | operator, clinical lead | PARTIAL (AMENDMENT §4a item 4 staffing maths) | — |
| S-598 | U29 clinical governance: who is clinically accountable, Information Officer, PAIA manual, ethics approval for any pilot, outcome measurement, harm signals (dependency, contagion, delayed care), staff supervision | Eco U29 | launch gate | not started | clinician, lawyer, ethics committee | PARTIAL (MP §12.3 pilot gate covers ethics + named clinician); IO/PAIA/harm signals NOT COVERED | — |
| S-599 | U17 legal map (POPIA s72 + special info, NHA, HPCSA, Protected Disclosures, ECTA; confirm MHCA, Children's Act, Sexual Offences, Domestic Violence Amendment 2021, Cybercrimes Act; duty to warn, mandatory reporting, police/court data requests) | Eco U17 | launch gate | not started | lawyer | PARTIAL (lawyer items in MP §11.1 items 27–31; AMENDMENT §4c Cybercrimes Act) | — |
| S-600 | U9 data map: 6 stores, lawful basis, retention, who sees what, every third-party service receiving data (speech, fonts, email/SMS/push, host, backups) and whether it has a contract | Eco U9 | launch gate | not started | lawyer | PARTIAL (DSD D8 lifecycles); third-party contract map NOT COVERED | — |
| S-601 | U14 claims audit (honesty report, ledger, session state vs code and runs) | Eco U14 | build item (audit) | first entry done (U0) | — | COVERED-VIA-MASTER-PLAN (MP §12.2 honesty-report fixes G1-50/54; §3 honest status words) | — |
| S-602 | U8 notification matrix incl. lock-screen exposure | Eco U8 | build item (audit) | not started | — | NOT COVERED | — |
| S-603 | U10 failure modes (fault + game-day evidence plus gaps) | Eco U10 | build item (audit) | partly (gameday built) | — | COVERED (START "Throughout" PreMortem; Step 8) | — |
| S-604 | U15 security and supply chain incl. key management for `CLINICAL_FIELD_KEY` (rotation, storage, loss), audit chain vs right to erasure, CI evidence trust (`continue-on-error`, gate, pins, force-pushed results branch) | Eco U15 | build item (audit) | not started | lawyer (erasure vs chain) | PARTIAL (DSD D1–D2; MP §2.5 E-29, A2-13); chain-vs-erasure NOT COVERED | — |
| S-605 | U18 infrastructure: image build and scan (needs Docker host), non-root, health checks, backups and restore, backup host, data in-country | Eco U18 | launch gate | not started | §12.2 | NOT COVERED (see S-389) | — |
| S-606 | U32 maintainability and key-person risk (single developer, single host) | Eco U32 | open question / audit | not started | operator | PARTIAL (PreMortem E6 register only) | — |
| S-607 | U19 copy/language/names: marker coverage, safe-messaging anchor, native-speaker quality in 5 languages, one glossary | Eco U19 | build item (audit) | not started | native speakers, clinician | PARTIAL (MP §2.5 glossary audit D-28; canonical H17 copy audit) | — |
| S-608 | U20 real-device/browser matrix from sourced SA market data (Samsung Internet, Opera Mini, Huawei, WhatsApp/Facebook in-app browsers, Android Go); CWV on low-end profile; memory, battery, storage; sign-up latency F-005 | Eco U20 | build item (audit) | not started | — | PARTIAL (START Step 8 T4); device matrix NOT COVERED | — |
| S-609 | U21a accessibility state of the art (WCAG version, cognitive guidance, EN 301 549, SASL status, help without speaking, low literacy per language, real assistive tech) | Eco U21a | build item (audit) | not started | — | PARTIAL (MP §5 help without speech P1-29; MP §7) | — |
| S-610 | U21b: is browser speech input feeding the pre-sort inside the "no AI on the crisis path" rule? plus accuracy for SA-accented English and isiZulu | Eco U21b | open question | decision needed (29 Sep) | — | RESOLVED by canonical 19 Oct "Voice input: allowed everywhere … transcribes and decides nothing" (MP §5) | — |
| S-611 | U21c engineering benchmark (ASVS, SBOM/provenance, SLOs); U21d product benchmark incl. cultural safety and PWA vs store packaging | Eco U21c–d | build item (audit) | not started | — | PARTIAL (MP §8 ASVS map) | — |
| S-612 | U22 use cases × SOTA tech incl. other channels to help (SMS, USSD, WhatsApp, zero-rating) and offline help requests | Eco U22 | build item (audit) | not started | — | PARTIAL (USSD DRAFT; START Step 2c) | — |
| S-613 | U30 validation with people (target men, disabled men on own assistive tech, native speakers, co-design) → protocol + ethics decision | Eco U30 | launch gate | not started | ethics committee | PARTIAL (canonical hallway test; R17 watched first-time users) | — |
| S-614 | U11 gap register for new scope (Hilda's requirements, navigation changes, Revenue Strategy exposure: payments, consumer protection); U12 prioritised gap list with severity, owner type and go-live gate | Eco U11–U12 | launch gate | not started | operator | NOT COVERED | — |
| S-615 | F-004: Indaba is not built (no "indaba"/"webinar" in `src`) | Eco F-004 | build item | not built | — | NOT COVERED as a build step (canonical: Indaba under Better Man → Courses; screens via START Step 5) | — |
| S-616 | Ask the operator for read access to the GitHub remote for git history | Eco "Source freeze" | open question | open (29 Sep) | operator | MOOT for v2 (START §2: v2 is a full git working copy) | — |

---

# NOT COVERED index (generated from the tables above)

| ID | Statement | Source | Type |
|---|---|---|---|
| S-003 | Replace all 26 swallowed `catch(() => {})` sites with logged, user-visible failures (M-4; 19 in `MockupApp.svelte`) | Backend M-4, B1 | build item |
| S-004 | Split the mock-up monolith by screen (`Phone.svelte` 1,120 lines etc., M-6); add a file-size/complexity rule | Backend M-6, B1 | build item |
| S-006 | Fix F-001: the crisis test exercises a function production doesn't use | Backend "Plus earlier findings", B2 | build item |
| S-007 | Raise branch coverage on `crypto.ts` (50%), `audit.ts` (67%), `rights.ts` (63%), `env.ts` (60%); `metrics.ts` 0% | Backend M-8, B2 | build item |
| S-010 | Audit fallback queue is a local file (`audit-queue.ts:20`); make it survive machine loss before multi-server | Backend M-10 | build item |
| S-012 | Connection pooler and fewer pools (M-12: 30 connections/server, ~3 servers max) | Backend M-12, B3; Open decision 3 | build item / open question |
| S-014 | Single server accepted for pilot only if multi-instance changes are built and tested behind a switch before scaling past one server | Backend Probe F patch | rule |
| S-015 | Read replicas later; CDN for static assets; capacity test at 100k-scale synthetic data | Backend B3 | build item |
| S-017 | Index the 15 foreign-key columns with no index starting on them (e.g. `posts.account_id`, `dm_messages.sender_id`) | Backend M-13, B4 | build item |
| S-019 | Expand-and-contract migrations with a migration test; naming-convention check | Backend B4 | build item |
| S-020 | Plan the Postgres 16 → 18 upgrade | Backend B5 | build item |
| S-023 | In-region encrypted object storage for documents and audio | Backend B5 | build item |
| S-024 | Retention engine (pro spec P16) | Backend B5 | build item |
| S-025 | Data quality: validation at every boundary, ISO/IEC 25012 dimensions as automated checks, Unicode normalisation in 5 languages, duplicate removal, quality dashboard, quarantine for bad records | Backend B6 | build item |
| S-029 | Security header and CSP review (M-17) | Backend M-17, B9 | build item |
| S-030 | Security and privacy threat models | Backend B9 | build item |
| S-031 | Independent penetration test before launch | Backend B9; Open decision 4 | launch gate |
| S-032 | Vulnerability disclosure policy and patch timelines per severity | Backend B9; Open decision 5 | open question |
| S-035 | ISO 14971-style risk file; IEC 62304-style lifecycle with SOUP list and safety classes; safety requirements traced to tests; structured safety case | Backend B10 | build item |
| S-036 | Named clinical safety officer role (DCB0129 model) | Backend B10 | launch gate |
| S-039 | Upgrade TypeScript 6 → 7 now or later | Backend Open decision 2 | open question |
| S-042 | C1: new `consent` store with its own Postgres role and migration (`grants`, `access_requests`, `contact_permissions`, `receipts`); grants are health-revealing so kept out of operational store | Perm §2, §3, §11 C1 | build item |
| S-043 | C2: Decision Engine `decide()` gates every clinical read; no permit caching; build audit fails if any clinical read skips it | Perm §2, §10(a)1, §11 C2 | build item |
| S-044 | C3: access-request state machine + API (draft→sent→approved/approved_less/declined/expired/reported/withdrawn/blocked) | Perm §4, §11 C3 | build item |
| S-045 | Rules: silence is never consent; only the man approves; approve needs signed-in session + explicit tap; step-up for mental-health categories; approve-less always offered; grant ≤ request; offline decision never shown approved until server confirms | Perm §4 rules | rule |
| S-046 | No open-ended grants (`ends_at` required); `private_process_notes` never grantable; `copy` off by default | Perm §3, §10(a)9 | rule |
| S-047 | C4: man's request card (who/what/why/how long/what if no; Allow · Allow less · Say no · Something feels off) + "My permissions" + receipt download, 5 languages, read-aloud | Perm §6, §11 C4 | build item |
| S-048 | C5: pro "Request access" + shared view + consent badges (P-a, P-b); depends on pro records (P16) | Perm §8, §11 C5 | build item |
| S-049 | C6: Contact Gate `mayContact()` wraps `notify()` and every future sender; audit "no sender bypasses"; gate denials counted without content | Perm §2, §5, §11 C6 | build item |
| S-050 | A request never depends on `notify()` succeeding; operational-store notification is generic text + `ref` only | Perm §2 consequences | rule |
| S-052 | C7: pre-authorised MCSA-team check-in preference (M-b) | Perm §5, §8 M-b, §11 C7, §12 Q4 | do-not-build |
| S-053 | Care-team message pro→man when active grant/booking and channel preference allow (would replace "an expert never initiates") | Perm §5, §12 Q3 | open question |
| S-054 | Research invitation: ask once, respect refusal permanently; marketing only with s69 consent + stop link; recommendation: no marketing to men at all | Perm §5, §12 Q5 | rule / open question |
| S-055 | C8: ISO/IEC TS 27560-shaped, DPV-termed, hash-chained receipts + receipt verifier (A-a) | Perm §3, §8 A-a, §11 C8 | build item |
| S-056 | "Who has seen my record" view (POPIA s23) | Perm §1, §6 | build item |
| S-057 | C9: request-abuse queue (M-a); `note_to_man` screened against a human-written coercion list, no AI | Perm §7, §8 M-a, §11 C9 | build item |
| S-058 | Only verified pros (T4) request, only for men with booking/referral/care relationship; per-pro rate limits, cooldown, velocity alerts | Perm §7 | rule |
| S-059 | Emergencies: no automatic grants; statutory disclosures (NHA s14(2)(b)–(c), MHCA s13) by named humans offline | Perm §7 | rule |
| S-060 | Layer off for 16–17-year-olds if `AGE_POLICY` ever widens; no proxy/guardian consent in v1 | Perm §7 | rule |
| S-061 | C10: consent health panel (aggregate counts, no names/content) | Perm §8 M-c, §11 C10 | build item |
| S-062 | C11: POPIA requests queue (access/correction/deletion) with response clocks, on `rights.ts` | Perm §8 M-d, §11 C11 | build item |
| S-063 | C12: FHIR R5 `Consent` export (P-e) | Perm §3, §11 C12 | build item |
| S-064 | P-f: AI-drafted summary → signed by pro → shareable; `ai_signed_summaries` grant category | Perm §3, §8 P-f | do-not-build |
| S-065 | C13: white-label tenant model + public API (`/v1/access-requests`, contact-checks, receipts, webhooks, embeddable card); per-tenant keys and chains | Perm §9, §11 C13 | build item |
| S-066 | C14: legal sign-off pack (e-consent as "writing" under NHA s14(2)/ECTA s12; s21 operator agreements) | Perm §11 C14, Limits | launch gate |
| S-067 | Usability test of the request card with pilot men incl. read-aloud; clinician review of wording | Perm Probe G patch | launch gate |
| S-068 | Renewal by reminder before expiry, never open-ended | Perm Probe F patch | build item |
| S-069 | Product name for the layer; request expiry (72 h) and cooldown (30 days) values | Perm §12 Q1–Q2 | open question |
| S-071 | Role-specific sessions: inactivity timeout pros/admins ≤15 min, moderators ≤1 h, all ≤12 h overall; sign out all sessions on role/status change | Priv P-1, §5 #2, §6 decision 4 | build item |
| S-077 | Sealed break-glass account (T7): credential split 2-of-3; every use alerts all admins and clinical lead; reviewed within 24 h; tested quarterly; documented ceremony | Priv §4 T7, §5 #8 | build item |
| S-078 | Purpose-bound code paths: moderator/admin code never imports clinical decrypt purposes; import-boundary audit like `monitor-boundary` | Priv §3 | build item |
| S-082 | Privilege tier model T0–T7 + data-class × tier matrix | Priv §4 | rule |
| S-085 | SimpleWebAuthn mitigations: pin exact versions, commit lockfile, Scorecard, keep TOTP fallback for moderators, review each upgrade changelog | Priv §6 passkey check | rule |
| S-086 | Admin background check | Priv §4 T6 | open question |
| S-093 | Confidential computing (enclave/confidential VM) for in-country AI transcription/summaries | APS L7; roadmap #7 | build item |
| S-096 | Do not copy: no blockchain/ledger for men's data; no "enclaves solve everything"; never roll own crypto | APS "What NOT to copy" | do-not-build |
| S-097 | Judge line "designed to … per-record keys …" only once items 1–4 are built; until then "designed to" | APS "How to say this" | rule |
| S-109 | Branch protection: required PR, passing checks, CODEOWNERS review on `triage.ts`, `api/crisis/**`, `service-worker.ts`, `help-card.html`, `config/triage*.json`, `config/lexicon*.json` | Brief "Gated items" 4 | build item (repo setting) |
| S-113 | A profile with any `null` skips visibly ("harsh profile NOT RUN — needs sourced values"); never invent values | Slow §3 | rule |
| S-115 | First check and record whether CDP throttling applies to service-worker requests | Slow §4 | build item |
| S-121 | Every distress review ends in a recorded next step: five outcomes replace "Mark reviewed" (professional, invite, refer, wait, no action); no default; "No action" not first | F-008 §3b | build item |
| S-129 | Audit `review.outcome_recorded` carries `{ itemId }` only; invite/refer text has no lexicon word, flag/review/distress or post text; man never told he was flagged | F-008 §2.4–2.5, tests 6, 11 | rule |
| S-130 | `/review` must never hide/remove/warn/report a post; `two-queues.mjs` stricter: `/review` must not import `dm.ts` or call `openThread` | F-008 §2.2, §4 Audits | rule / build item |
| S-131 | Reviewer UI: real `<button>` per outcome ≥48 px, no gesture-only handlers, in-page confirmations (no `alert`/`confirm`), new header line | F-008 §3c | build item |
| S-132 | E2E: moderator signs in → reason → queue → professional tier 1 → on-call expert sees the broadcast | F-008 §4 | build item (test) |
| S-135 | Promise register: one row per in-app promise, in exact words; no row may read Backed without a named test/audit/code path; new promise may not ship without a row | Trust §2 rules | rule |
| S-136 | A Conflict row blocks any public launch until the words or the system change | Trust §2 rules | launch gate |
| S-137 | Audit that fails when on-screen promise copy has no register row | Trust §2 "Future build item"; §7 item 8 | build item |
| S-139 | Round-trip audit of POPIA s23 access / s24 deletion endpoints | Trust §2 row "He can see and delete his data" | build item (test) |
| S-140 | Dedicated test for "Your handle, never your name" composer promise | Trust §2 | build item (test) |
| S-141 | E3 "name and registration stay off the profile" and E1 "A person reads this, not a model" — unbacked until built | Trust §2 | build item |
| S-147 | Before every release: re-verify crisis numbers, walk the promise register, run every audit, confirm no unsigned clinical config in production | Trust §4 | rule (cadence) |
| S-148 | Monthly: dial every crisis number and update checked date; game day (server down, DB down, roster empty, load-shedding); review every alert incl. false alarms, log threshold changes | Trust §4 | rule (cadence) |
| S-149 | Quarterly restore drill from backup and incident runbook re-read; six-monthly OWASP SAMM review and CIS CSAT re-run | Trust §4 | rule (cadence) |
| S-150 | Copy change → promise-register review; changed consent wording creates a new version; staff notices need re-acknowledgement; clinical change → new signed version shown to staff | Trust §4 | rule |
| S-151 | Crisis card cache hazard: on a number change publish at once, bump card version so phones re-cache, keep "checked on" date visible, CI confirms new card replaces old in cache | Trust §4 | build item |
| S-152 | Trust measured without watching people: promise coverage count, number freshness, time to claim Tier-1, rights-request times, consent withdrawals by purpose, directory "did this help?", reports/complaints, staff notice/practice/unsigned-rule counts; below 30 report count only | Trust §5 | build item |
| S-153 | Written emergency procedure to correct a wrong crisis number (override route cannot change a number); decide if a wrong row may be withdrawn at once | Trust §6, §7 item 7 | build item (procedure) / open question |
| S-157 | Research questions R1–R8 (time to human, referral funnel, brotherhood & WHO-5 cohort, help-seeking change, offline help-seeking, equity, what men value, staff wellbeing) with consent tiers | Research §A2 | build item (instrumentation) |
| S-162 | What men get back: "Your data helped" receipts, quarterly "you said, we did", incentives only if REC decides | Research §A7 | build item |
| S-166 | Trained compression dictionary from public content | Research Part B | build item |
| S-171 | "Get ready" prefetch before his booking, crew huddle, next lesson | Research Part B | build item |
| S-173 | CRDT merging for goals, drafts, safety plan | Research Part B | build item |
| S-175 | Load-shedding awareness for pre-sync and roster: design now, build after; schedule source later | Research Part B, §6 | build item |
| S-181 | Measure battery/data per mode on the demo phone (data per session, requests/hour, CPU time); report only measured numbers | Research C4 | build item |
| S-184 | DG2 two tabs can flush the same queue → U4 one tab sends at a time (browser support checked first) | Research §D3 DG2, §D4 U4 | build item |
| S-187 | U7 REA audit of our own build, in Claude's cloud workspace only, never on laptop or as a dependency | Research §D1, §D4 U7 | build item |
| S-188 | DG4 / U8 design note for "only what changed" reads (feed, notifications reload in full) | Research §D3 DG4, §D4 U8 | build item (design note) |
| S-192 | A doorway to people: every branch ends with a person or a verified number | USSD rule 1 | rule |
| S-193 | He never types anything about how he feels (menus only; clear-text network) | USSD rule 2 | rule |
| S-194 | Help first: "Help now" is option 1; verified numbers within 2 screens | USSD rule 3 | rule |
| S-200 | 1.2 "A counsellor calls me": content-free request to the on-call rota (source "ussd"); no one free → told plainly + numbers | USSD 1.2 | build item |
| S-201 | 1.3 "Someone else is in danger" and 1.4 "Things are hard at home" (help-first, never perpetrator-framed; GBV lines) | USSD 1.3–1.4 | build item |
| S-202 | Meet-ups near me: province → town → staff-entered public events; opt-in SMS reminder | USSD 2 | build item |
| S-203 | A small step today: steps ≤106 chars from the clinician-reviewed library; weekly SMS opt-in, stop by one reply, quiet hours | USSD 3 | build item |
| S-204 | Talk to a grootman: request to coordinator (founders); crews near me; crisis → Help now first | USSD 4 | build item |
| S-205 | Callback opening line neutral ("Hi, it's MCSA returning your call…"), clinician-signed | USSD Risks | rule |
| S-206 | Grootman calls need masked calling or an MCSA line | USSD Risks | open question |
| S-207 | Competition shows USSD as a labelled design (screens as text), not working USSD | USSD Risks | rule |
| S-223 | O7(b) professional session transcription behind the legal gate | Placement O7 | do-not-build |
| S-225 | O9 synthetic data generation with disclosure check before release | Placement O9 | build item |
| S-233 | Net safeguards: abuse check (coercive control) with report route; net size/alerts never used in analytics; alert cap per member per week + pointer to their own support | Placement §2 items 8–9 | rule |
| S-236 | Free webinars without an account, audio by default with data warning on video, transcript + read-aloud | Placement §3 | build item |
| S-237 | Data-free access via reverse-billing provider later; pitch never says "we are in talks" | Placement §3 | open question / rule |
| S-238 | Statutory-report route: build now; wording UNSIGNED until lawyer reviews | Placement §3 | build item |
| S-240 | Booking identity shared with consent, with that one professional only | Placement §3 | rule |
| S-250 | On-device room suggestion while typing (deterministic keyword match against room descriptions; nothing stored) | NonLLM §2, §18 item 8 | build item |
| S-252 | Rule-based referral/expert matching (language, province, cost, availability) via plain graph algorithms | NonLLM §4, §18 item 8 | build item |
| S-253 | Fraud-style sign-up detection as rules (velocity limits exist + duplicate detection) | NonLLM §11 | build item |
| S-255 | Transcribing professional sessions: ROADMAP behind the legal gate (30 Sep) | NonLLM §13 | do-not-build |
| S-256 | Audio noise reduction on low-bandwidth audio consults (with call provider) | NonLLM §13 | build item |
| S-264 | U3 rules-only organiser cards (no AI): on-call pro crisis tickets (source, tier, reachability, claim, lease, timeline), distress items (categories, lexicon version, legal_open, wait), worried flags, grouped reported-post cards, spam-burst card, coordinator queue with pre-filled match note, pro bookings | Helper §U3 | build item |
| S-265 | Organiser never changes the decided queue order and never shows check-ins, journal, mentor conversations or counts of past reports about him | Helper §U3 | rule |
| S-269 | G13: moderator's "needs a care person" escalation route (Q48 "On-call professional (care or risk to others)") that marks the post "never to AI", hands him to a person without touching the distress store, triggers the ask-first notice; needed with or without AI | Helper §U5 design 1, §U7 G13 | build item |
| S-270 | U6 silent-test plan phases 0–4 with measures (agreement, false removals, missed breaks, unsure rate, both switch kinds, per language) and stop rules | Helper §U6 | do-not-build (until gates) |
| S-271 | Phase 0: review/sign the 44-post moderator-assistant answer key; native speakers write synthetic posts in the four other languages (no MT); `tools/ai-eval.mjs` split by language | Helper §U6 phase 0–1, G2 | build item |
| S-273 | Remove the old "Ask for an AI suggestion" button; first/second call columns; blind second-moderator store (when U5 ever proceeds) | Helper §U5 code needs | build item |
| S-274 | G10 regulatory adviser confirms organiser cards on crisis/distress/worried add no clinical decision support | Helper G10 | launch gate |
| S-275 | Silent test needs a note/amendment to "Every AI output is a suggestion a named person approves" (G8a) | Helper G8a | open question |
| S-279 | P4 "Today" single hub on phone and laptop (sessions, queue, on-call switch, tickets, status strip) | Pro P4; Probe G patch | build item |
| S-281 | P6 online walk-in queue (going online, next man, intake, wait times, crisis boundary) | Pro P6 | build item |
| S-283 | WebRTC relay (TURN): self-hosted Johannesburg or vendor | Pro Open decision 4 | open question |
| S-284 | Live captions only on-device or in-country (no offshore clinical audio) + network-request test | Pro Risk 4; Open decision 5 | rule / open question |
| S-285 | P8a AI transcript + summary with human sign-off | Pro P8a; Open decisions 9–13 | do-not-build |
| S-286 | P15 AI practice assistant ("receptionist") | Pro P15; Open decision 14 | do-not-build |
| S-288 | P18 C-SSRS assessment and Stanley-Brown plan built with the man; seek both licences | Pro P18 | open question / do-not-build (S-B) |
| S-289 | P19 phone-line fallback bridge with masked pro number | Pro P19 | build item |
| S-290 | P20 pro-to-pro advice (no man identity by default) and supervision with scoped logged access, intern co-signing | Pro P20 | build item |
| S-291 | P21 documentation toolkit: problem list, meds/allergies, ICD-10, treatment plans, templates, sick notes (Rule 16) | Pro P21 | build item |
| S-292 | P22 multi-party/group sessions with consent covering everyone | Pro P22 | build item |
| S-293 | P23 calendar free/busy sync; CPD tracking; NPR identity check only when needed | Pro P23 | build item |
| S-294 | P9 referral and follow-up (to pro, psychiatrist, services, grootman) with NHA s14 consent | Pro P9 | build item |
| S-297 | P12 contributing content (pinned posts, courses, hosting Indaba; ATAG 2.0) | Pro P12 | build item |
| S-299 | P14 leaving/suspension/lapsed registration: remove verified marker, records custody, handover of open patients | Pro P14 | build item |
| S-300 | X1 WCAG 2.2 AA for pros incl. screen reader, switch, voice control, Deaf/HoH pros, ATAG | Pro X1 | rule |
| S-302 | X3 pro notifications with lock-screen privacy | Pro X3 | rule |
| S-304 | Who holds the clinical record (pro vs MCSA as s21 operator) and custody if a pro leaves or MCSA closes | Pro Open decision 3; P16 C11 | open question |
| S-305 | Emergency-plan wording and who the pro calls if the man is in danger mid-call | Pro Open decision 6 | open question |
| S-306 | P16 C1 append-only record with signed, hash-chained amendments; signing locks an entry | Pro P16 C1 | build item |
| S-311 | P16 C6 correction/restriction workflow (s24, s14(6)); notify prior recipients | Pro P16 C6 | build item |
| S-312 | P16 C7 man's view of his record incl. "who has seen my record" (s23(1)) | Pro P16 C7 | build item |
| S-313 | P16 C8 AI in filing (tags, placement, draft summaries) only as signed-off drafts | Pro P16 C8 | do-not-build |
| S-314 | P16 C9 uploads: PDF/JPEG/PNG with limits, EXIF/GPS stripped, malware scanning, encrypted, never public URL | Pro P16 C9 | build item |
| S-315 | P16 C10 records shaped like FHIR R5 (Encounter, Composition, DocumentReference, Consent) | Pro P16 C10 | build item |
| S-316 | P16 C12 PAIA manual and named Information Officer | Pro P16 C12 | launch gate |
| S-317 | P16 C13 clinical pages `no-store`; pro devices keep no offline clinical copies; man's download his choice with size shown | Pro P16 C13 | rule |
| S-318 | P16 C14 Tier-1 tests: no update/delete on entries; amendment keeps original; retention destroys key; legal hold blocks; access log lists every reader; unauthorised read refused + logged; AI draft unreadable until signed; EXIF stripped | Pro P16 C14 | build item (tests) |
| S-321 | Roadmap (after pilot): e-prescribing, SMART on FHIR (NHA s17(2)(i) approval), lab results, MHCA admission guidance (never gates crisis path) | Pro Roadmap | build item |
| S-326 | M5 distress queue next steps (fixes F-008): bring in a professional, reach out, suggest a grootman, refer out; never an enforcement action | Mod M5 | build item |
| S-329 | M8 escalation: on-call pro, safety team, outside services, admin for staff misconduct, GBV routing | Mod M8 | build item |
| S-333 | M12 practice shifts on synthetic items, policy library, calibration exercises | Mod M12 | build item |
| S-338 | Tests: no sanction row without `decided_by`; every reviewed distress item records an outcome; pre-sort-flagged item never enters AI input | Mod Risk register 1–4 | build item (tests) |
| S-340 | Sanction ladder (warn → mute → suspend → remove) and durations | Mod Open decision 3 | open question |
| S-344 | G3 training ~40–60 h benchmark, assessed completion (scenario questions), no mentee until finished; low-data modules | Groot G3; Probe G patch | build item |
| S-345 | G4 written agreement / code of conduct (iNAPS values), notice of what is logged, signed in app | Groot G4 | build item |
| S-350 | G8 grootman-led group sessions "inside inner circles", moderator may join | Groot G8 | build item |
| S-354 | G12 AI helper from metadata only (reminders, scheduling, nudges) + accessibility AI | Groot G12; Open decision 1 | do-not-build |
| S-364 | Data dictionary and event taxonomy: every field has purpose, lawful basis, sensitivity, retention, and "may this ever leave as an aggregate? yes/no" (extends B12) | Intel §6.1; §9 Q4 | build item |
| S-365 | Standards-shaped records: FHIR-shaped pro records, ICD-10 coding, HNSF alignment, published directory schema | Intel §6.2 | build item |
| S-369 | Directory as a product: verification dates, source per field, "did this help?" signal | Intel §6.6 | build item |
| S-370 | Separate entity or data trust for the intelligence business | Intel §7, §9 Q2 | open question |
| S-372 | Independent ethics and data board with men's representatives; published transparency reports on data products | Intel §7, §8c | build item / launch gate |
| S-373 | Never use SA ID numbers to link with scheme/NHI/other datasets without Regulator prior authorisation (POPIA s57(1)(a)); no offshore buyers/processors for health data without adequacy check | Intel §8a | rule |
| S-374 | Intelligence layer never touches identifiable records; aggregates computed inside the clinical store | Intel §8a NHA row | rule |
| S-377 | Keep pharma out as a buyer until legal and ethics review | Intel §8a; §9 Q5 | open question |
| S-379 | Trust/compliance programme: ISO 27001/27701, ISO 42001 once AI touches records, ISO 8000/25012 data quality, published methods/limits, registered Information Officer, PIA per data product, annual transparency report | Intel §8c | launch gate (for data products) |
| S-380 | Sequence stages 0–6 (app → pro tools → referral network → sponsor dashboards → public data → terminal → research platform) | Intel §5 | open question (strategy) |
| S-381 | Wedge: independent mental-health practitioners + GPs; free core (Rail chat, referrals, directory), paid premium later; never charged per referral; build after December | IPN "Operator decisions" | rule / build item (deferred) |
| S-382 | Rail chat pro↔pro and care teams (Rail restructure, DECISIONS §S) | IPN offer 1, sequence 1 | build item (deferred) |
| S-383 | Referral network + live capacity shared with practice consent; men referred via consent and "Request access" (Permission Layer, F-011) | IPN offer 2–3 | build item (deferred) |
| S-384 | Practice tools (P15/P16) as first premium; private benchmarks with DP; evidence library + CPD; billing convenience | IPN offer 4–6, 9 | build item (deferred) |
| S-387 | Open: pilot practices (5–10), HPCSA rules on networks/directories/advertising, CPD route, premium prices | IPN Open | open question |
| S-389 | Docker image build step was not run (no daemon); image step must be verified | U0 Results "image" | build item (verification) |
| S-390 | Sign-up rush p50 5.1 s / p95 6.6 s (argon2); judge acceptability on a low-end phone (U20) | U0 Results "load"; Note 5 | open question |
| S-392 | `npm audit`: 3 low (`cookie <0.7.0` via `@sveltejs/kit` / `adapter-node`) to resolve | U0 Results "install" | build item |
| S-404 | Master key needs documented, tested two-person backup and recovery | DSD "Never build" item 3 | build item |
| S-479 | Design tools impeccable (Apache-2.0, laptop only) and ui-skills (MIT) | Toolkit "Design" | build item (tooling) |
| S-483 | `/ponytail-review` on each change and one `/ponytail-audit` of the whole repo | Toolkit order step 3 | build item |
| S-484 | Playwright CLI and MCP for every-role journeys, keyboard-only and screen-reader checks, random "monkey" run | Toolkit "Journey and accessibility tests"; order step 4 | build item |
| S-487 | OpenTelemetry self-hosted for errors and slow paths; no third-party crash tools | Toolkit "Monitoring" | build item |
| S-491 | Simba-TTS (CC BY 4.0) as best free TTS candidate for af/st/xh/tn if ever needed, after data-licence check and native review; no isiZulu voice | Toolkit HF addendum | open question |
| S-492 | Online gatherings: owncast (audio-first, directory listing off); small huddles via browser P2P audio (TURN costs money) | Toolkit "Gatherings online" | build item |
| S-494 | Legal "reverse engineer": study public docs/open code, clean-room; no decompiling, non-public code, licence bypass; CC-BY-SA duties accepted; assume MCSA is "commercial" | Toolkit "Reverse engineer" | rule |
| S-496 | Rejected repos: chisel, spy-debugger, surveillance/defence, blockchain, unlicensed, AGPL video with paid APIs, agent OSes; triage repos (triage-flow, rakshai, MentalLLaMA, CPsyCoun, wp-triage) | Toolkit "Rejected"; triage addendum | do-not-build |
| S-497 | ReproSchema for research questionnaires only (R9, ethics-gated; instrument terms checked) | Toolkit triage addendum | build item |
| S-500 | Validated loneliness/belonging measure still to choose (RULS-8, 3-item UCLA not validated for SA men) | Toolkit sociology addendum | open question |
| S-502 | Toolkit order step 6, before launch: independent pen test, TLS + post-quantum check, native-speaker recordings | Toolkit order step 6 | launch gate |
| S-503 | Set superpowers telemetry opt-out | Toolkit batch-3 row | build item |
| S-509 | osv-scanner: image OS packages + licence allowlist; `--offline` covers vuln DB only; licence/image jobs send package list to deps.dev (operator accepts egress or drops); never `osv-scanner fix` | TC §3, §7 item 4 | open question |
| S-511 | ui-skills skill copy | TC decide 4 | build item |
| S-512 | Trail of Bits `supply-chain-risk-auditor` not used (runs bundled Python calling osv.dev, npm, GitHub; needs `uv`) | TC §3 | do-not-build |
| S-513 | Playwright CLI pinned, laptop/localhost only, never CI, never `--persistent`, never `attach`; MCP only as fallback with `--isolated`, own §12.3 ask | TC §3, §7 items 6–6b, §8 | build item (tooling) |
| S-515 | impeccable: scan from source before the §12.3 ask; laptop only (downloads native binary) | TC decide 6, Limits | build item |
| S-518 | No crisis fix waits for a new tool's approval; gated items skipped and reported | TC §4 | rule |
| S-521 | Each new CI step gets an `id`, `continue-on-error: true`, an outcome echo in the "record this job's outcomes" block, and the report gate's `-ge 27` count raised by one | TC §4 | build item |
| S-523 | Each milestone: `/ponytail-audit`; ToB `agentic-actions-auditor` on `.github/workflows/`; refresh ASVS map; one repomix pack for fresh-agent review | TC §4 "Each milestone" | build item |
| S-526 | No repo-wide Prettier (would move `mutation-check.mjs` exact strings, touch generated files); ESLint only for a rule no audit covers | TC §8, §12 | rule |
| S-527 | OpenTelemetry deferred: Block M monitor now; OTel only after hosting exists, through `monitor-boundary` and `log-scan` | TC §8 | open question |
| S-528 | ECC: CLAUDE.md §11 "If ECC is absent" branch applies; E-37 refuted | TC §1, §8 | open question |
| S-531 | Refused (paid/egress/licence): Semgrep Pro, Snyk, CodeQL private, AI pentest agents, ToB second-opinion, open-design/open-codesign, spy-debugger, chisel, AGPL-with-paid-API tools, Reticulum, non-commercial voice data | TC §10–12 | do-not-build |
| S-532 | Merge Toolchain doc + Build Toolkit into Build Toolkit v2 once accepted | TC "Companion to" | build item (doc) |
| S-534 | impeccable: laptop design tool only, never in app | Scan1 §2 | build item (tooling) |
| S-536 | Don't install open-design / open-codesign (telemetry, attack surface); don't use baoyu-design (CDN scripts) | Scan1 Results | do-not-build |
| S-538 | Honest accuracy framing: rule of three (zero misses in n → miss rate < 3/n); target "no man left without help because a machine missed him" | Scan1 §5.1 | rule |
| S-539 | OSSU gap: cross-store write consistency (no cross-store transactions) | Scan1 §6 | build item |
| S-541 | Never copy repos with committed keys (Sign-Language-Recognition, HandyVoice); replace mirotalkbro's shipped TLS key before any use; no-licence repos are read-only | Batch2 "Safety findings" 1–3 | do-not-build / rule |
| S-542 | AGPL tools (mirotalkbro, VoiceStudio, OpenMontage, OpenViking, Orodruin) bind us if run modified as a service; Reticulum bars AI-dataset use | Batch2 "Safety findings" 4 | rule |
| S-544 | Run pqc-tools' scanner once on our code (no key needed) | Batch2 "Post-quantum" | build item |
| S-546 | Live gatherings: owncast or mediamtx, audio-first, low-bitrate, recordings in Courses; skip plugNmeet and mirotalkbro | Batch2 "Consider"; Combination 2 | build item |
| S-550 | Accessibility lessons: on-device/offline first; screen reader and switch access first-class; work with phone's head-tracking/dwell services; vibration + visual alerts and captions for Deaf men | Batch2 "Study only" | build item |
| S-558 | Re-check Lelapa AI Vulavula TTS periodically (isiZulu/isiXhosa "Coming Soon"; Setswana not available) | TTS §4 | open question |
| S-559 | Lwazi/NCHLT academic route is non-commercial as packaged; licensing conversation with SADiLaR/CSIR/NWU-MuST needed before commercial use | TTS §5 | open question |
| S-566 | Usability per ISO 9241-11; SUS for real-user tests (U30) | SOTA §2 | build item (test) |
| S-568 | EN 301 549 V4.1.1, cognitive accessibility ("Making Content Usable"), WAI-ARIA 1.2, WAI Input guidance (keyboard/switch, label = name, large targets, enough time) | SOTA §3 | rule |
| S-571 | AI governance yardsticks (NIST AI RMF + AI 600-1, ISO 42001, OWASP GenAI Top 10); don't cite an SA AI policy in funding docs (draft withdrawn 26 Apr 2026) | SOTA §5 | rule |
| S-574 | Data quality: ISO/IEC 25012, ISO 8000-1, DAMA NL 12 dimensions as checks in the directory verification cadence | SOTA §8 | build item |
| S-575 | Stay on latest Postgres 16.x minor (16.15) meanwhile; upgrade to 18 available, not urgent; PITR + restore tests (U18); NIST SP 800-88 Rev 2 for deletion | SOTA §9 | build item |
| S-578 | Safari 7-day script-storage eviction: help must also exist as a phone-number fallback that needs no app (e.g. a saved contact) | SOTA §10 Risk 2 | build item |
| S-582 | Staff tools meet WCAG 2.2 AA; authoring tools meet ATAG 2.0 | SOTA §11 | rule |
| S-586 | Back office: four incident roles, one live incident doc, explicit handover (SRE); 24/7 single-team cover ≈ 8 people with a per-shift cap (staffing question) | SOTA §11d | open question |
| S-587 | U0 add-on: production-mode start (`CLINICAL_RULES_MODE=enforce`) to capture exactly what refuses, and runs under both `AGE_POLICY` values | Eco U0 | build item (audit) |
| S-588 | Part I system audits: U1 ontology (6 schemas, all migrations), U2 state machines, U3 action register, U4 role × action permissions incl. live DB grants vs docs, U6 screen inventory build vs prototype, U13 per-role walkthrough in demo and production-like modes, U7 traceability decision → node → screen → route → test | Eco Part I | build item (audit) |
| S-589 | U5 hand-offs inside and outside the system (helplines, emergency services, NGOs, GBV shelters, hospitals): agreement/MOU, warm transfer, man told what happens next; family and worried-friend referrals | Eco U5 | launch gate (audit) |
| S-592 | U16 clinical hazard log (hazard → control → test → residual risk → signer) incl. release-blocker register of all 121 CLINICIAN-UNSIGNED / NEEDS-SOURCE / UNREVIEWED marker lines (F-003) | Eco U16 | launch gate |
| S-593 | U24 GBV: partner and victim as stakeholders, routing checks, `gbv_own_behaviour` legal-open issue, GBV-sector review | Eco U24 | launch gate (audit) |
| S-594 | U25 platform-abuse cases (grooming mentors, sextortion, scams, extremist recruitment, doxxing, brigading, fake accounts, ban evasion, moderator abuse) → control → test vs `threat-model.md` | Eco U25 | build item (audit) |
| S-602 | U8 notification matrix incl. lock-screen exposure | Eco U8 | build item (audit) |
| S-605 | U18 infrastructure: image build and scan (needs Docker host), non-root, health checks, backups and restore, backup host, data in-country | Eco U18 | launch gate |
| S-614 | U11 gap register for new scope (Hilda's requirements, navigation changes, Revenue Strategy exposure: payments, consumer protection); U12 prioritised gap list with severity, owner type and go-live gate | Eco U11–U12 | launch gate |
| S-615 | F-004: Indaba is not built (no "indaba"/"webinar" in `src`) | Eco F-004 | build item |
