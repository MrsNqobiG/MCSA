# MCSA v2 tracker (generated — do not edit; edit config/plan-tracker.v0.json status/evidence/note)

Rows: 378 (Amendment 02 Phase 1 items: 41; Annex B rows: 337).

| Phase | todo | in-progress | done | parked | never/rule |
|---|---|---|---|---|---|
| Phase 0 | 4 | 0 | 0 | 0 | 0 |
| Phase 1 | 21 | 6 | 15 | 0 | 0 |
| Phase 2 | 17 | 0 | 0 | 0 | 0 |
| Phase 3 | 33 | 2 | 0 | 0 | 0 |
| Phase 4 | 24 | 4 | 6 | 0 | 0 |
| Phase 5 | 14 | 0 | 0 | 0 | 0 |
| Phase 6 | 68 | 1 | 0 | 0 | 0 |
| Phase 7 | 6 | 0 | 0 | 0 | 0 |
| Phase 8 | 23 | 0 | 0 | 0 | 0 |
| Phase 9 | 54 | 0 | 0 | 0 | 0 |
| Phase 10 | 57 | 0 | 0 | 0 | 0 |
| Track D | 8 | 0 | 0 | 0 | 0 |
| rule | 0 | 0 | 0 | 0 | 2 |
| never | 0 | 0 | 0 | 0 | 13 |

## Phase 0

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| S-039 | todo | Upgrade TypeScript 6 → 7 now or later | MCSA_Backend_Security_Safety_Spec_v1.md (Backend Open decision 2) |  |
| E-284 | todo | Semantic red? | VS |  |
| G-051 | todo | CIPC beneficial ownership "within 10 Business Days of incorporation" and of any change | SHA 3.4 |  |
| G-120 | todo | Podcast launch "1 November 2026" | WEB; (memory) |  |

## Phase 1

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| A2-P1-01 | in-progress | Guard tests: help-first every route; /help JS off + offline + <50 KB; stale-cache card replacement + checked date; record whether CDP throttling reaches service-worker requests (S-115) | AMENDMENT_02 §5 Phase 1 | `tests/e2e/help-guard.spec.ts`; `tests/unit/crisis-card-pin.test.ts`; `scripts/audit/no-typed-numbers.mjs`; L90: stale-card replacement, plain card, JS-off links, byte pin. S-115 throttle probe exists (tests/e2e/slow-network.spec.ts, L71: the worker is NOT throttled by CDP). Checked-date wording is its own unit (MP #13).; L136: property tests on queue order, pre-sort and Tier 1 (tests/unit/triage-properties.test.ts, tests/tier1/triage-properties.test.ts) |
| A2-P1-02 | done | MCS2 encryption format (WP-3 / DSD D1), built alone just before the first unit that writes a new encrypted field | AMENDMENT_02 §5 Phase 1 | `src/lib/server/crypto.ts`; `tests/tier1/mcs2-format.test.ts`; L160: format and API built, Tier-1 tests; shown to the operator 9 Nov, acceptance not yet recorded; every call site moved in L942 (not merged yet), and the server writes the format only once FIELD_WRITE_FORMAT=mcs2 |
| A2-P1-03a | done | Step-up 1: DG1 duplicate guard (client_ref) | AMENDMENT_02 §5 Phase 1 | `tests/tier1/dg1-idempotency.test.ts`; `db/migrations/0024_client_ref.sql`; L91 |
| A2-P1-03b | done | Step-up 2: queue order crisis → consent → check-in | AMENDMENT_02 §5 Phase 1 | `tests/unit/queue-order.test.ts`; `tests/e2e/offline-queue.spec.ts`; L92 |
| A2-P1-03c | done | Step-up 3: F-009 A+B offline crisis ticket | AMENDMENT_02 §5 Phase 1 | `tests/e2e/crisis-retry.spec.ts`; `tests/tier1/f009-late-ticket.test.ts`; `src/lib/help-request.js`; L93 (schedule = proposal; status lines + max age = clinician) |
| A2-P1-03d | done | Step-up 4: shared rate limits and flood protection (never refuse a crisis ticket) | AMENDMENT_02 §5 Phase 1 | `tests/tier1/shared-limits.test.ts`; `tests/e2e/no-limit-on-help.spec.ts`; L95 (flood threshold = proposal) |
| A2-P1-03e | done | Step-up 5: run-once jobs (advisory xact locks) | AMENDMENT_02 §5 Phase 1 | `tests/tier1/run-once.test.ts`; `src/lib/server/run-once.ts`; L96 |
| A2-P1-03f | done | Step-up 6: booking times | AMENDMENT_02 §5 Phase 1 | `tests/tier1/booking-times.test.ts`; `db/migrations/0026_booking_times.sql`; L97 (leadMinutes = proposal; real dates on screen = Phase 5/6) |
| A2-P1-04 | in-progress | Tier-1 alert outbox (push → SMS → escalation; senders are §12.3 asks) | AMENDMENT_02 §5 Phase 1 | `tests/tier1/alert-outbox.test.ts`; `src/lib/server/alert-outbox.ts`; L101, L103, L108: outbox built with a fake sender (real push and SMS are §12.3 asks). L129: escalation now proven (exactly once, mutation-tested); the escalation role is a placeholder (config/alerting.v0.json OPEN), timings are proposals |
| A2-P1-04b | done | NEVER_SHED: the /expert prefix and GET /api/me (method-aware; /api/me/export still sheds) | AMENDMENT_02 §5 Phase 1 | `tests/unit/load-shed.test.ts`; `src/lib/server/load-shed.js`; L137 |
| A2-P1-04c | done | Game day "database stalls" (a socket that accepts and never answers; one that resets) | AMENDMENT_02 §5 Phase 1 | `tools/gameday.mjs`; `docs/demo/gameday-report.md`; L138: stall and reset scenarios; health bounded to 1 s on the monitor store |
| A2-P1-05 | todo | Help card right after the heaviest-face tap (C31) | AMENDMENT_02 §5 Phase 1 |  |
| A2-P1-06 | todo | DG2: one tab sends at a time (S-184) | AMENDMENT_02 §5 Phase 1 |  |
| A2-P1-07 | todo | WP-1 pseudonymisation of audit actors (before item 8) | AMENDMENT_02 §5 Phase 1 |  |
| A2-P1-08 | todo | Per-item typed reason (MP #11) and F-008 distress outcomes (S-121, S-129–S-132) | AMENDMENT_02 §5 Phase 1 |  |
| A2-P1-09 | todo | Distress queue narrowed to the 31 Oct ruling; first the held anger/harm-at-home route and "needs a care person" escalation | AMENDMENT_02 §5 Phase 1 |  |
| A2-P1-10 | todo | Worried-flag routing and ticket closing/outcomes | AMENDMENT_02 §5 Phase 1 |  |
| A2-P1-11 | todo | Ask-first notice and care thread; gameday "claimed, then silent" and "database restart" | AMENDMENT_02 §5 Phase 1 |  |
| A2-P1-12 | in-progress | Honest copy (MP #12–#15, "Supervised weekly", softened consent line) | AMENDMENT_02 §5 Phase 1 | `tests/e2e/honest-copy.spec.ts`; L122: eight lines removed; "Numbers checked 4 September 2026", "Gone in 30 days", the 12-month and hosting lines remain (HONESTY_REPORT §0) |
| A2-P1-13 | todo | WhatsApp tick model for send status (no "Seen by a counsellor") | AMENDMENT_02 §5 Phase 1 |  |
| A2-P1-14 | in-progress | Queued writes bound to the account; offline logout finishes on signal; staff claim double-submit guard | AMENDMENT_02 §5 Phase 1 | `tests/tier1/claim-repeat.test.ts`; `tests/e2e/claim-repeat.spec.ts`; `tests/unit/queued-by.test.ts`; L94 account-bound queue items; L127 staff claim double-submit guard; offline log-out (PM-B4) remains |
| A2-P1-15 | done | Lock-screen notification matrix: nothing reveals a pending crisis | AMENDMENT_02 §5 Phase 1 | `tests/unit/notification-lines.test.ts`; `tests/tier1/notification-privacy.test.ts`; `docs/security/lock-screen-matrix.md`; L143 |
| A2-P1-16 | todo | Help outside the app: hand-off/GBV routing checks; wrong-number procedure; "This number didn't work"; no-app fallback (proposal) | AMENDMENT_02 §5 Phase 1 |  |
| A2-P1-17 | todo | STPA rows (UCA-21) and the misspelling-proof matcher (English first) | AMENDMENT_02 §5 Phase 1 |  |
| A2-P1-18 | todo | Rule: PHQ-9 item 9 > 0 goes straight to a human, whenever the PHQ-9 is built | AMENDMENT_02 §5 Phase 1 |  |
| S-115 | done | First check and record whether CDP throttling applies to service-worker requests | CLAUDE_CODE_BRIEF_slow_network_tests.md (Slow §4) | `tests/e2e/slow-network.spec.ts`; L71: measured — CDP throttling does NOT reach service-worker requests (3,010 ms direct vs 33 ms worker-served) |
| S-121 | todo | Every distress review ends in a recorded next step: five outcomes replace "Mark reviewed" (professional, invite, refer, wait, no action); no default; "No action" not first | CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md (F-008 §3b) |  |
| S-129 | todo | Audit `review.outcome_recorded` carries `{ itemId }` only; invite/refer text has no lexicon word, flag/review/distress or post text; man never told he was flagged | CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md (F-008 §2.4–2.5, tests 6, 11) |  |
| S-130 | todo | `/review` must never hide/remove/warn/report a post; `two-queues.mjs` stricter: `/review` must not import `dm.ts` or call `openThread` | CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md (F-008 §2.2, §4 Audits) |  |
| S-131 | todo | Reviewer UI: real `<button>` per outcome ≥48 px, no gesture-only handlers, in-page confirmations (no `alert`/`confirm`), new header line | CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md (F-008 §3c) |  |
| S-132 | todo | E2E: moderator signs in → reason → queue → professional tier 1 → on-call expert sees the broadcast | CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md (F-008 §4) |  |
| S-151 | in-progress | Crisis card cache hazard: on a number change publish at once, bump card version so phones re-cache, keep "checked on" date visible, CI confirms new card replaces old in cache | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §4) | `tests/e2e/help-guard.spec.ts`; L90: replacement on next visit proven; number-change publish procedure and checked date still to do; L132: the number-change procedure is docs/runbooks/crisis-number-change.md; the checked date still waits on the §12.4 dial |
| S-153 | done | Written emergency procedure to correct a wrong crisis number (override route cannot change a number); decide if a wrong row may be withdrawn at once | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §6, §7 item 7) | `docs/runbooks/crisis-number-change.md`; `tests/unit/crisis-withdraw.test.ts`; `scripts/audit/crisis-override.mjs`; L132: written procedure; a wrong row is withdrawn at once only on a recorded failed check, never automatically; the card can never be empty (operator, 8 Nov, decision 9) |
| S-184 | todo | DG2 two tabs can flush the same queue → U4 one tab sends at a time (browser support checked first) | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research §D3 DG2, §D4 U4) |  |
| S-269 | todo | G13: moderator's "needs a care person" escalation route (Q48 "On-call professional (care or risk to others)") that marks the post "never to AI", hands him to a person without touching the distress store, triggers the ask-first notice; needed with or without AI | MCSA_AI_Helper_Proposals_v1.md (Helper §U5 design 1, §U7 G13) |  |
| S-326 | todo | M5 distress queue next steps (fixes F-008): bring in a professional, reach out, suggest a grootman, refer out; never an enforcement action | MCSA_Moderator_Experience_Spec_v1.md (Mod M5) |  |
| S-329 | todo | M8 escalation: on-call pro, safety team, outside services, admin for staff misconduct, GBV routing | MCSA_Moderator_Experience_Spec_v1.md (Mod M8) |  |
| S-578 | in-progress | Safari 7-day script-storage eviction: help must also exist as a phone-number fallback that needs no app (e.g. a saved contact) | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §10 Risk 2) | `docs/proposals/no-app-fallback.md`; L151: proposal written, waiting on the operator; nothing built |
| S-602 | done | U8 notification matrix incl. lock-screen exposure | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U8) | `tests/unit/notification-lines.test.ts`; `tests/tier1/notification-privacy.test.ts`; `docs/security/lock-screen-matrix.md`; L143 |
| E-124 | done | F3 account-bound queue items | SR | `tests/e2e/offline-queue.spec.ts`; `tests/unit/queued-by.test.ts`; L94 |
| E-133 | done | F15 staff double-submit | SR | `tests/tier1/claim-repeat.test.ts`; `tests/e2e/claim-repeat.spec.ts`; L127 |
| E-295 | todo | "Number didn't work" button; daily check | FW |  |

## Phase 2

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| S-029 | todo | Security header and CSP review (M-17) | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-17, B9) |  |
| S-030 | todo | Security and privacy threat models | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B9) |  |
| S-032 | todo | Vulnerability disclosure policy and patch timelines per severity | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B9; Open decision 5) |  |
| S-071 | todo | Role-specific sessions: inactivity timeout pros/admins ≤15 min, moderators ≤1 h, all ≤12 h overall; sign out all sessions on role/status change | MCSA_Staff_Privilege_Lessons_v1.md (Priv P-1, §5 #2, §6 decision 4) |  |
| S-077 | todo | Sealed break-glass account (T7): credential split 2-of-3; every use alerts all admins and clinical lead; reviewed within 24 h; tested quarterly; documented ceremony | MCSA_Staff_Privilege_Lessons_v1.md (Priv §4 T7, §5 #8) |  |
| S-078 | todo | Purpose-bound code paths: moderator/admin code never imports clinical decrypt purposes; import-boundary audit like `monitor-boundary` | MCSA_Staff_Privilege_Lessons_v1.md (Priv §3) |  |
| S-082 | todo | Privilege tier model T0–T7 + data-class × tier matrix | MCSA_Staff_Privilege_Lessons_v1.md (Priv §4) |  |
| S-085 | todo | SimpleWebAuthn mitigations: pin exact versions, commit lockfile, Scorecard, keep TOTP fallback for moderators, review each upgrade changelog | MCSA_Staff_Privilege_Lessons_v1.md (Priv §6 passkey check) |  |
| S-253 | todo | Fraud-style sign-up detection as rules (velocity limits exist + duplicate detection) | MCSA_NonLLM_AI_Register_v1.md (NonLLM §11) |  |
| S-317 | todo | P16 C13 clinical pages `no-store`; pro devices keep no offline clinical copies; man's download his choice with size shown | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C13) |  |
| S-373 | todo | Never use SA ID numbers to link with scheme/NHI/other datasets without Regulator prior authorisation (POPIA s57(1)(a)); no offshore buyers/processors for health data without adequacy check | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §8a) |  |
| S-374 | todo | Intelligence layer never touches identifiable records; aggregates computed inside the clinical store | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §8a NHA row) |  |
| S-404 | todo | Master key needs documented, tested two-person backup and recovery | MCSA_Data_Self_Defence_Spec_v1.md (DSD "Never build" item 3) |  |
| S-539 | todo | OSSU gap: cross-store write consistency (no cross-store transactions) | MCSA_Repo_Security_Scan_v1.md (Scan1 §6) |  |
| S-544 | todo | Run pqc-tools' scanner once on our code (no key needed) | MCSA_Repo_Scan_Batch2_v1.md (Batch2 "Post-quantum") |  |
| S-594 | todo | U25 platform-abuse cases (grooming mentors, sextortion, scams, extremist recruitment, doxxing, brigading, fake accounts, ban evasion, moderator abuse) → control → test vs `threat-model.md` | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U25) |  |
| E-306 | todo | Backup retention + purge on restore | FW |  |

## Phase 3

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| S-003 | todo | Replace all 26 swallowed `catch(() => {})` sites with logged, user-visible failures (M-4; 19 in `MockupApp.svelte`) | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-4, B1) |  |
| S-004 | todo | Split the mock-up monolith by screen (`Phone.svelte` 1,120 lines etc., M-6); add a file-size/complexity rule | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-6, B1) |  |
| S-006 | todo | Fix F-001: the crisis test exercises a function production doesn't use | MCSA_Backend_Security_Safety_Spec_v1.md (Backend "Plus earlier findings", B2) |  |
| S-007 | todo | Raise branch coverage on `crypto.ts` (50%), `audit.ts` (67%), `rights.ts` (63%), `env.ts` (60%); `metrics.ts` 0% | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-8, B2) |  |
| S-019 | todo | Expand-and-contract migrations with a migration test; naming-convention check | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B4) |  |
| S-025 | todo | Data quality: validation at every boundary, ISO/IEC 25012 dimensions as automated checks, Unicode normalisation in 5 languages, duplicate removal, quality dashboard, quarantine for bad records | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B6) |  |
| S-109 | todo | Branch protection: required PR, passing checks, CODEOWNERS review on `triage.ts`, `api/crisis/**`, `service-worker.ts`, `help-card.html`, `config/triage*.json`, `config/lexicon*.json` | CLAUDE_CODE_BRIEF_Security_Hardening_APS_Lessons.md (Brief "Gated items" 4) |  |
| S-113 | todo | A profile with any `null` skips visibly ("harsh profile NOT RUN — needs sourced values"); never invent values | CLAUDE_CODE_BRIEF_slow_network_tests.md (Slow §3) |  |
| S-135 | todo | Promise register: one row per in-app promise, in exact words; no row may read Backed without a named test/audit/code path; new promise may not ship without a row | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §2 rules) |  |
| S-137 | todo | Audit that fails when on-screen promise copy has no register row | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §2 "Future build item"; §7 item 8) |  |
| S-139 | todo | Round-trip audit of POPIA s23 access / s24 deletion endpoints | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §2 row "He can see and delete his data") |  |
| S-140 | todo | Dedicated test for "Your handle, never your name" composer promise | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §2) |  |
| S-141 | todo | E3 "name and registration stay off the profile" and E1 "A person reads this, not a model" — unbacked until built | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §2) |  |
| S-187 | todo | U7 REA audit of our own build, in Claude's cloud workspace only, never on laptop or as a dependency | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research §D1, §D4 U7) |  |
| S-389 | todo | Docker image build step was not run (no daemon); image step must be verified | MCSA_Audit_U0_Build_and_Test_Reproduction.md (U0 Results "image") |  |
| S-392 | todo | `npm audit`: 3 low (`cookie <0.7.0` via `@sveltejs/kit` / `adapter-node`) to resolve | MCSA_Audit_U0_Build_and_Test_Reproduction.md (U0 Results "install") |  |
| S-479 | todo | Design tools impeccable (Apache-2.0, laptop only) and ui-skills (MIT) | MCSA_Build_Toolkit_v1.md (Toolkit "Design") |  |
| S-483 | todo | `/ponytail-review` on each change and one `/ponytail-audit` of the whole repo | MCSA_Build_Toolkit_v1.md (Toolkit order step 3) |  |
| S-484 | todo | Playwright CLI and MCP for every-role journeys, keyboard-only and screen-reader checks, random "monkey" run | MCSA_Build_Toolkit_v1.md (Toolkit "Journey and accessibility tests"; order step 4) |  |
| S-503 | todo | Set superpowers telemetry opt-out | MCSA_Build_Toolkit_v1.md (Toolkit batch-3 row) |  |
| S-509 | todo | osv-scanner: image OS packages + licence allowlist; `--offline` covers vuln DB only; licence/image jobs send package list to deps.dev (operator accepts egress or drops); never `osv-scanner fix` | MCSA_Toolchain_Harmonised_v1.md (TC §3, §7 item 4) |  |
| S-511 | todo | ui-skills skill copy | MCSA_Toolchain_Harmonised_v1.md (TC decide 4) |  |
| S-513 | todo | Playwright CLI pinned, laptop/localhost only, never CI, never `--persistent`, never `attach`; MCP only as fallback with `--isolated`, own §12.3 ask | MCSA_Toolchain_Harmonised_v1.md (TC §3, §7 items 6–6b, §8) |  |
| S-515 | todo | impeccable: scan from source before the §12.3 ask; laptop only (downloads native binary) | MCSA_Toolchain_Harmonised_v1.md (TC decide 6, Limits) |  |
| S-521 | todo | Each new CI step gets an `id`, `continue-on-error: true`, an outcome echo in the "record this job's outcomes" block, and the report gate's `-ge 27` count raised by one | MCSA_Toolchain_Harmonised_v1.md (TC §4) |  |
| S-523 | todo | Each milestone: `/ponytail-audit`; ToB `agentic-actions-auditor` on `.github/workflows/`; refresh ASVS map; one repomix pack for fresh-agent review | MCSA_Toolchain_Harmonised_v1.md (TC §4 "Each milestone") |  |
| S-526 | todo | No repo-wide Prettier (would move `mutation-check.mjs` exact strings, touch generated files); ESLint only for a rule no audit covers | MCSA_Toolchain_Harmonised_v1.md (TC §8, §12) |  |
| S-534 | todo | impeccable: laptop design tool only, never in app | MCSA_Repo_Security_Scan_v1.md (Scan1 §2) |  |
| S-587 | todo | U0 add-on: production-mode start (`CLINICAL_RULES_MODE=enforce`) to capture exactly what refuses, and runs under both `AGE_POLICY` values | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U0) |  |
| S-588 | todo | Part I system audits: U1 ontology (6 schemas, all migrations), U2 state machines, U3 action register, U4 role × action permissions incl. live DB grants vs docs, U6 screen inventory build vs prototype, U13 per-role walkthrough in demo and production-like modes, U7 traceability decision → node → screen → route → test | MCSA_Ecosystem_Audit_Plan_v1.md (Eco Part I) |  |
| S-605 | todo | U18 infrastructure: image build and scan (needs Docker host), non-root, health checks, backups and restore, backup host, data in-country | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U18) |  |
| E-119 | in-progress | V3 test accounts shown VERIFIED | SR | `tools/demo-preflight.mjs`; `tests/unit/demo-preflight.test.ts`; L125: test experts on A22 — the preflight refuses such a DB (a manual runbook step). Remaining from Showcase V3: every expert on A22 shows the same face; one badge spills out of its card |
| E-149 | todo | Code minor F17–F29 | SR |  |
| E-164 | in-progress | U1b re-check offline tests | ODP | `tests/e2e/offline.ts`; L130: crisis-path, offline-cold-open and the rehearsal abort every request and prove it with an uncached request; slow-network.spec.ts unchanged |
| E-392 | todo | Verdict 5 | VER |  |

## Phase 4

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| A2-P4-U3 | todo | Offline demo U3: write-endpoint inventory (queue / needs signal / staff online-only) | AMENDMENT_02 §5 Phase 4 |  |
| A2-P4-U4 | todo | Offline demo U4: posts queued offline (after F-009) | AMENDMENT_02 §5 Phase 4 |  |
| A2-P4-U5 | todo | Offline demo U5: other writes queued offline | AMENDMENT_02 §5 Phase 4 |  |
| A2-P4-U7 | todo | Offline demo U7: last-seen data kept encrypted on the phone | AMENDMENT_02 §5 Phase 4 |  |
| A2-P4-U9 | done | Offline demo U9: manifest and a neutral install icon | AMENDMENT_02 §5 Phase 4 | `tests/unit/icons.test.ts`; `static/manifest.webmanifest`; L118 |
| A2-P4-U10 | in-progress | Offline demo U10: five-browser offline sweep | AMENDMENT_02 §5 Phase 4 | `tests/e2e/offline.ts`; `tests/e2e/offline-cold-open.spec.ts`; L130: each engine alone — Mobile Chrome 178/178; Firefox 6 offline failures were the test harness (fixed; 52/52 offline specs); WebKit and Mobile Safari 177 + 1 skip, offline legs unproven (test-tool limit) |
| A2-P4-U11 | in-progress | Offline demo U11: USB rehearsal (runbook; the rehearsal and the backup video are for the operator) | AMENDMENT_02 §5 Phase 4 | `docs/runbooks/demo-usb-rehearsal.md`; L123 runbook, L125 preflight; not yet rehearsed on the operator's phone; the backup video is the operator's |
| A2-P4-HOME | done | Signed-in men land on Home, not the landing page (L88) | AMENDMENT_02 §5 Phase 4 | `tests/e2e/onboarding.spec.ts`; L117 |
| A2-P4-MERGE | todo | Merge the plan into Showcase Readiness v2 | AMENDMENT_02 §5 Phase 4 |  |
| A2-P4-PATHS | in-progress | One perfect path per role (about 5 screens each) plus the help path and failure handling, defined first (A1-14, E-011) | AMENDMENT_02 §5 Phase 4 | `docs/submission/DEMO_PATHS.md`; `tests/e2e/demo-rehearsal.spec.ts`; L116 defined the paths. L128 check: expert, moderator and reporter paths are 1–4 screens, not about 5; some steps run through the API or deep links (room post, sign-ups, ?why=); failure handling 5.2 is not rehearsed |
| A2-P4-SCRIPT | done | Cut the demo script to about 6 minutes (G1-46) | AMENDMENT_02 §5 Phase 4 | `docs/submission/DEMO_SCRIPT.md`; L123: 5 min 45 s running order and a 3-minute version |
| A2-P4-FALSE | done | Honesty report of the false lines on screen (G1-50, G1-54), and the lines removed | AMENDMENT_02 §5 Phase 4 | `docs/submission/HONESTY_REPORT.md`; `tests/e2e/honest-copy.spec.ts`; L122 (removed), L123 (HONESTY_REPORT §0 table of what is still on screen) |
| A2-P4-AI | todo | AI showcase, the 17 Oct set: matcher, crisis-path proof and property tests, signal-aware delivery, staffing maths, off-path models (no LLM) | AMENDMENT_02 §5 Phase 4 |  |
| A2-P4-SEC | todo | Security units S1–S6, if approved (Amendment 01 §4b) | AMENDMENT_02 §5 Phase 4 |  |
| A2-P4-RCON | todo | Non-AI research console on synthetic aggregate data (G1-57; 31 Oct) | AMENDMENT_02 §5 Phase 4 |  |
| A2-P4-RTOPIC | todo | Off-app research-topic demo on synthetic aggregates (31 Oct) | AMENDMENT_02 §5 Phase 4 |  |
| S-097 | done | Judge line "designed to … per-record keys …" only once items 1–4 are built; until then "designed to" | MCSA_APS_Security_Lessons_v1.md (APS "How to say this") | `docs/submission/DEMO_SCRIPT.md`; `tests/e2e/demo-rehearsal.spec.ts`; L123: "Do not claim" per-record keys; FALSE_LINES regex |
| S-207 | todo | Competition shows USSD as a labelled design (screens as text), not working USSD | MCSA_USSD_Layer_Spec_v1.md (USSD Risks) |  |
| S-225 | todo | O9 synthetic data generation with disclosure check before release | MCSA_AI_Placement_and_Net_v1.md (Placement O9) |  |
| S-538 | done | Honest accuracy framing: rule of three (zero misses in n → miss rate < 3/n); target "no man left without help because a machine missed him" | MCSA_Repo_Security_Scan_v1.md (Scan1 §5.1) | `docs/submission/DEMO_SCRIPT.md`; `docs/submission/HONESTY_REPORT.md`; `docs/submission/TECHNICAL_SUMMARY.md`; L123 rule of three; L128: the target "no man left without help because a machine missed him" with the measured red-team counts (44 of 91; 0 of the misspelt, SMS and indirect lines) in HONESTY_REPORT §0 and the technical summary |
| E-064 | todo | Data per session shown; demo bytes counter | EE M6; HS H11 |  |
| E-145 | todo | Resilience panel | SR §4 |  |
| E-162 | in-progress | U12 demo script + claim reconciliation | ODP | `docs/submission/DEMO_SCRIPT.md`; `tests/unit/presenter-docs.test.ts`; L119, L123; L128 removed a stale on-screen line from §3 and the false "unchanged and still true" header, with a guard. Remaining: check outside documents (deck, invention disclosure, applications) against what is built |
| E-322 | todo | Coping demo path | CT §4 |  |
| E-336 | todo | Partner demo | CP |  |
| G-004 | todo | Is there a scoring rubric or weighting? (T&Cs: none; "including but not limited to") | TC |  |
| G-009 | todo | Due-diligence folder: CIPC; SARS tax compliance; CPUT institutional confirmation; technical spec; test evidence; ethics status; POPIA summary; NDA and advisor agreements | WIN §4; GL p.6 |  |
| G-010 | todo | 10-slide deck, 2-page technical summary, 3-min video with offline backup | WIN §2; WT C9; EVAL §5 |  |
| G-014 | todo | Demo-day guards: Wi-Fi failure, clean phone, a judge taps "I'm not safe" (2nd device claims it), open the app twice beforehand, 3-min timed rehearsal, honest "real man?" answer | WT §14 Y1–Y6 |  |
| G-017 | todo | Keep TRL 4 everywhere; TIA target G = 6: "Confirm with CPUT before committing to G" | WT C8; TIA6 §I |  |
| G-018 | todo | Mark confidential information (s12.2); media consent separate (s14.5–14.7) | TC |  |
| G-019 | todo | Hallway test: 5–8 men, synthetic accounts, "before Stage 3"; script and consent note; also the R17 test | WT §18 U7; CAN 19 Oct, 25 Oct |  |
| G-022 | todo | Letters of support: SADAG, a clinician, CPUT, a provincial health contact | WT D1; IDA; SEB |  |
| G-102 | todo | Name who does the safety work for the demo and hallway test | CAN 19 Oct |  |

## Phase 5

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| S-300 | todo | X1 WCAG 2.2 AA for pros incl. screen reader, switch, voice control, Deaf/HoH pros, ATAG | MCSA_Pro_Experience_Spec_v1.md (Pro X1) |  |
| S-491 | todo | Simba-TTS (CC BY 4.0) as best free TTS candidate for af/st/xh/tn if ever needed, after data-licence check and native review; no isiZulu voice | MCSA_Build_Toolkit_v1.md (Toolkit HF addendum) |  |
| S-550 | todo | Accessibility lessons: on-device/offline first; screen reader and switch access first-class; work with phone's head-tracking/dwell services; vibration + visual alerts and captions for Deaf men | MCSA_Repo_Scan_Batch2_v1.md (Batch2 "Study only") |  |
| S-568 | todo | EN 301 549 V4.1.1, cognitive accessibility ("Making Content Usable"), WAI-ARIA 1.2, WAI Input guidance (keyboard/switch, label = name, large targets, enough time) | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §3) |  |
| S-582 | todo | Staff tools meet WCAG 2.2 AA; authoring tools meet ATAG 2.0 | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §11) |  |
| E-126 | todo | F5 surface 4xx refusals | SR |  |
| E-147 | todo | Showcase §2c serious visual list | SR |  |
| E-148 | todo | Showcase §2d minor visual list | SR |  |
| E-166 | todo | Voice and tone guide, one joke max | WMO §1 |  |
| E-213 | todo | "What works here" line | IRA B1 |  |
| E-286 | todo | Motion ≤200 ms | VS |  |
| E-287 | todo | Staff surfaces separated | VS |  |
| E-288 | todo | Verified date same size | VS |  |
| E-310 | todo | TalkBack/switch tests; Please Call Me | FW |  |

## Phase 6

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| S-024 | todo | Retention engine (pro spec P16) | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B5) |  |
| S-042 | todo | C1: new `consent` store with its own Postgres role and migration (`grants`, `access_requests`, `contact_permissions`, `receipts`); grants are health-revealing so kept out of operational store | MCSA_Permission_Layer_Spec_v1.md (Perm §2, §3, §11 C1) |  |
| S-043 | todo | C2: Decision Engine `decide()` gates every clinical read; no permit caching; build audit fails if any clinical read skips it | MCSA_Permission_Layer_Spec_v1.md (Perm §2, §10(a)1, §11 C2) |  |
| S-044 | todo | C3: access-request state machine + API (draft→sent→approved/approved_less/declined/expired/reported/withdrawn/blocked) | MCSA_Permission_Layer_Spec_v1.md (Perm §4, §11 C3) |  |
| S-045 | todo | Rules: silence is never consent; only the man approves; approve needs signed-in session + explicit tap; step-up for mental-health categories; approve-less always offered; grant ≤ request; offline decision never shown approved until server confirms | MCSA_Permission_Layer_Spec_v1.md (Perm §4 rules) |  |
| S-046 | todo | No open-ended grants (`ends_at` required); `private_process_notes` never grantable; `copy` off by default | MCSA_Permission_Layer_Spec_v1.md (Perm §3, §10(a)9) |  |
| S-047 | todo | C4: man's request card (who/what/why/how long/what if no; Allow · Allow less · Say no · Something feels off) + "My permissions" + receipt download, 5 languages, read-aloud | MCSA_Permission_Layer_Spec_v1.md (Perm §6, §11 C4) |  |
| S-048 | todo | C5: pro "Request access" + shared view + consent badges (P-a, P-b); depends on pro records (P16) | MCSA_Permission_Layer_Spec_v1.md (Perm §8, §11 C5) |  |
| S-049 | todo | C6: Contact Gate `mayContact()` wraps `notify()` and every future sender; audit "no sender bypasses"; gate denials counted without content | MCSA_Permission_Layer_Spec_v1.md (Perm §2, §5, §11 C6) |  |
| S-050 | todo | A request never depends on `notify()` succeeding; operational-store notification is generic text + `ref` only | MCSA_Permission_Layer_Spec_v1.md (Perm §2 consequences) |  |
| S-053 | todo | Care-team message pro→man when active grant/booking and channel preference allow (would replace "an expert never initiates") | MCSA_Permission_Layer_Spec_v1.md (Perm §5, §12 Q3) |  |
| S-054 | todo | Research invitation: ask once, respect refusal permanently; marketing only with s69 consent + stop link; recommendation: no marketing to men at all | MCSA_Permission_Layer_Spec_v1.md (Perm §5, §12 Q5) |  |
| S-055 | todo | C8: ISO/IEC TS 27560-shaped, DPV-termed, hash-chained receipts + receipt verifier (A-a) | MCSA_Permission_Layer_Spec_v1.md (Perm §3, §8 A-a, §11 C8) |  |
| S-056 | todo | "Who has seen my record" view (POPIA s23) | MCSA_Permission_Layer_Spec_v1.md (Perm §1, §6) |  |
| S-057 | todo | C9: request-abuse queue (M-a); `note_to_man` screened against a human-written coercion list, no AI | MCSA_Permission_Layer_Spec_v1.md (Perm §7, §8 M-a, §11 C9) |  |
| S-058 | todo | Only verified pros (T4) request, only for men with booking/referral/care relationship; per-pro rate limits, cooldown, velocity alerts | MCSA_Permission_Layer_Spec_v1.md (Perm §7) |  |
| S-059 | todo | Emergencies: no automatic grants; statutory disclosures (NHA s14(2)(b)–(c), MHCA s13) by named humans offline | MCSA_Permission_Layer_Spec_v1.md (Perm §7) |  |
| S-060 | todo | Layer off for 16–17-year-olds if `AGE_POLICY` ever widens; no proxy/guardian consent in v1 | MCSA_Permission_Layer_Spec_v1.md (Perm §7) |  |
| S-061 | todo | C10: consent health panel (aggregate counts, no names/content) | MCSA_Permission_Layer_Spec_v1.md (Perm §8 M-c, §11 C10) |  |
| S-062 | todo | C11: POPIA requests queue (access/correction/deletion) with response clocks, on `rights.ts` | MCSA_Permission_Layer_Spec_v1.md (Perm §8 M-d, §11 C11) |  |
| S-068 | todo | Renewal by reminder before expiry, never open-ended | MCSA_Permission_Layer_Spec_v1.md (Perm Probe F patch) |  |
| S-069 | todo | Product name for the layer; request expiry (72 h) and cooldown (30 days) values | MCSA_Permission_Layer_Spec_v1.md (Perm §12 Q1–Q2) |  |
| S-233 | todo | Net safeguards: abuse check (coercive control) with report route; net size/alerts never used in analytics; alert cap per member per week + pointer to their own support | MCSA_AI_Placement_and_Net_v1.md (Placement §2 items 8–9) |  |
| S-236 | todo | Free webinars without an account, audio by default with data warning on video, transcript + read-aloud | MCSA_AI_Placement_and_Net_v1.md (Placement §3) |  |
| S-238 | todo | Statutory-report route: build now; wording UNSIGNED until lawyer reviews | MCSA_AI_Placement_and_Net_v1.md (Placement §3) |  |
| S-240 | todo | Booking identity shared with consent, with that one professional only | MCSA_AI_Placement_and_Net_v1.md (Placement §3) |  |
| S-250 | todo | On-device room suggestion while typing (deterministic keyword match against room descriptions; nothing stored) | MCSA_NonLLM_AI_Register_v1.md (NonLLM §2, §18 item 8) |  |
| S-252 | todo | Rule-based referral/expert matching (language, province, cost, availability) via plain graph algorithms | MCSA_NonLLM_AI_Register_v1.md (NonLLM §4, §18 item 8) |  |
| S-264 | todo | U3 rules-only organiser cards (no AI): on-call pro crisis tickets (source, tier, reachability, claim, lease, timeline), distress items (categories, lexicon version, legal_open, wait), worried flags, grouped reported-post cards, spam-burst card, coordinator queue with pre-filled match note, pro bookings | MCSA_AI_Helper_Proposals_v1.md (Helper §U3) |  |
| S-265 | todo | Organiser never changes the decided queue order and never shows check-ins, journal, mentor conversations or counts of past reports about him | MCSA_AI_Helper_Proposals_v1.md (Helper §U3) |  |
| S-273 | todo | Remove the old "Ask for an AI suggestion" button; first/second call columns; blind second-moderator store (when U5 ever proceeds) | MCSA_AI_Helper_Proposals_v1.md (Helper §U5 code needs) |  |
| S-279 | todo | P4 "Today" single hub on phone and laptop (sessions, queue, on-call switch, tickets, status strip) | MCSA_Pro_Experience_Spec_v1.md (Pro P4; Probe G patch) |  |
| S-281 | todo | P6 online walk-in queue (going online, next man, intake, wait times, crisis boundary) | MCSA_Pro_Experience_Spec_v1.md (Pro P6) |  |
| S-289 | todo | P19 phone-line fallback bridge with masked pro number | MCSA_Pro_Experience_Spec_v1.md (Pro P19) |  |
| S-290 | todo | P20 pro-to-pro advice (no man identity by default) and supervision with scoped logged access, intern co-signing | MCSA_Pro_Experience_Spec_v1.md (Pro P20) |  |
| S-291 | todo | P21 documentation toolkit: problem list, meds/allergies, ICD-10, treatment plans, templates, sick notes (Rule 16) | MCSA_Pro_Experience_Spec_v1.md (Pro P21) |  |
| S-293 | todo | P23 calendar free/busy sync; CPD tracking; NPR identity check only when needed | MCSA_Pro_Experience_Spec_v1.md (Pro P23) |  |
| S-294 | todo | P9 referral and follow-up (to pro, psychiatrist, services, grootman) with NHA s14 consent | MCSA_Pro_Experience_Spec_v1.md (Pro P9) |  |
| S-297 | todo | P12 contributing content (pinned posts, courses, hosting Indaba; ATAG 2.0) | MCSA_Pro_Experience_Spec_v1.md (Pro P12) |  |
| S-299 | todo | P14 leaving/suspension/lapsed registration: remove verified marker, records custody, handover of open patients | MCSA_Pro_Experience_Spec_v1.md (Pro P14) |  |
| S-302 | todo | X3 pro notifications with lock-screen privacy | MCSA_Pro_Experience_Spec_v1.md (Pro X3) |  |
| S-306 | todo | P16 C1 append-only record with signed, hash-chained amendments; signing locks an entry | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C1) |  |
| S-311 | todo | P16 C6 correction/restriction workflow (s24, s14(6)); notify prior recipients | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C6) |  |
| S-312 | todo | P16 C7 man's view of his record incl. "who has seen my record" (s23(1)) | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C7) |  |
| S-314 | todo | P16 C9 uploads: PDF/JPEG/PNG with limits, EXIF/GPS stripped, malware scanning, encrypted, never public URL | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C9) |  |
| S-318 | in-progress | P16 C14 Tier-1 tests: no update/delete on entries; amendment keeps original; retention destroys key; legal hold blocks; access log lists every reader; unauthorised read refused + logged; AI draft unreadable until signed; EXIF stripped | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C14) | `tests/tier1/access-log.test.ts`; `tests/e2e/access-log.spec.ts`; L350: "access log lists every reader" built for today's staff reads (help-request words, distress queue, reports and reporters, rallies, bookings, expert files) as N33 /privacy/access; the record itself (P16 entries, amendments, retention, legal hold, AI drafts, EXIF) is not built |
| S-333 | todo | M12 practice shifts on synthetic items, policy library, calibration exercises | MCSA_Moderator_Experience_Spec_v1.md (Mod M12) |  |
| S-338 | todo | Tests: no sanction row without `decided_by`; every reviewed distress item records an outcome; pre-sort-flagged item never enters AI input | MCSA_Moderator_Experience_Spec_v1.md (Mod Risk register 1–4) |  |
| S-344 | todo | G3 training ~40–60 h benchmark, assessed completion (scenario questions), no mentee until finished; low-data modules | MCSA_Grootman_Experience_Spec_v1.md (Groot G3; Probe G patch) |  |
| S-345 | todo | G4 written agreement / code of conduct (iNAPS values), notice of what is logged, signed in app | MCSA_Grootman_Experience_Spec_v1.md (Groot G4) |  |
| S-350 | todo | G8 grootman-led group sessions "inside inner circles", moderator may join | MCSA_Grootman_Experience_Spec_v1.md (Groot G8) |  |
| S-369 | todo | Directory as a product: verification dates, source per field, "did this help?" signal | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §6.6) |  |
| S-574 | todo | Data quality: ISO/IEC 25012, ISO 8000-1, DAMA NL 12 dimensions as checks in the directory verification cadence | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §8) |  |
| S-615 | todo | F-004: Indaba is not built (no "indaba"/"webinar" in `src`) | MCSA_Ecosystem_Audit_Plan_v1.md (Eco F-004) |  |
| E-043 | todo | Huddle live transport (SSE/polling; audio later) | AN |  |
| E-152 | todo | On-device room suggestion | SR §5 |  |
| E-169 | todo | Common-ground line N108 | WMO |  |
| E-177 | todo | Shoutout daily cap | WMO |  |
| E-211 | todo | Server sticker categories | IRA A3 |  |
| E-302 | todo | "What we hold" readable view | FW U13 |  |
| E-303 | todo | De-identify, don't cascade | FW U13 |  |
| E-304 | todo | Complete export + audit | FW |  |
| E-305 | todo | Correction request → IO | FW |  |
| E-324 | todo | Sticker do-not-use list | STK |  |
| E-325 | todo | Sticker imagery rules | STK |  |
| E-327 | todo | Sticker open decisions | STK |  |
| E-344 | todo | Pros' hours | BA |  |
| E-349 | todo | Consultation online queue | HF; CC |  |
| E-361 | todo | Feed order, pro content intervals | CC |  |

## Phase 7

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| S-067 | todo | Usability test of the request card with pilot men incl. read-aloud; clinician review of wording | MCSA_Permission_Layer_Spec_v1.md (Perm Probe G patch) |  |
| S-566 | todo | Usability per ISO 9241-11; SUS for real-user tests (U30) | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §2) |  |
| E-054 | todo | R17 hallway test with first-time men | CAN 27 Oct |  |
| E-057 | todo | Measure <2 min first action, day-30, return after help | EE §2; HS; WMO |  |
| E-250 | todo | Hospitality audit loops | HS §5 |  |
| G-096 | todo | Hilda 20-min walk-through (Q54) | OQ2 |  |

## Phase 8

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| S-010 | todo | Audit fallback queue is a local file (`audit-queue.ts:20`); make it survive machine loss before multi-server | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-10) |  |
| S-012 | todo | Connection pooler and fewer pools (M-12: 30 connections/server, ~3 servers max) | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-12, B3; Open decision 3) |  |
| S-014 | todo | Single server accepted for pilot only if multi-instance changes are built and tested behind a switch before scaling past one server | MCSA_Backend_Security_Safety_Spec_v1.md (Backend Probe F patch) |  |
| S-015 | todo | Read replicas later; CDN for static assets; capacity test at 100k-scale synthetic data | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B3) |  |
| S-017 | todo | Index the 15 foreign-key columns with no index starting on them (e.g. `posts.account_id`, `dm_messages.sender_id`) | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-13, B4) |  |
| S-020 | todo | Plan the Postgres 16 → 18 upgrade | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B5) |  |
| S-147 | todo | Before every release: re-verify crisis numbers, walk the promise register, run every audit, confirm no unsigned clinical config in production | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §4) |  |
| S-148 | todo | Monthly: dial every crisis number and update checked date; game day (server down, DB down, roster empty, load-shedding); review every alert incl. false alarms, log threshold changes | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §4) |  |
| S-149 | todo | Quarterly restore drill from backup and incident runbook re-read; six-monthly OWASP SAMM review and CIS CSAT re-run | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §4) |  |
| S-150 | todo | Copy change → promise-register review; changed consent wording creates a new version; staff notices need re-acknowledgement; clinical change → new signed version shown to staff | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §4) |  |
| S-152 | todo | Trust measured without watching people: promise coverage count, number freshness, time to claim Tier-1, rights-request times, consent withdrawals by purpose, directory "did this help?", reports/complaints, staff notice/practice/unsigned-rule counts; below 30 report count only | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §5) |  |
| S-171 | todo | "Get ready" prefetch before his booking, crew huddle, next lesson | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research Part B) |  |
| S-175 | todo | Load-shedding awareness for pre-sync and roster: design now, build after; schedule source later | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research Part B, §6) |  |
| S-181 | todo | Measure battery/data per mode on the demo phone (data per session, requests/hour, CPU time); report only measured numbers | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research C4) |  |
| S-188 | todo | DG4 / U8 design note for "only what changed" reads (feed, notifications reload in full) | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research §D3 DG4, §D4 U8) |  |
| S-390 | todo | Sign-up rush p50 5.1 s / p95 6.6 s (argon2); judge acceptability on a low-end phone (U20) | MCSA_Audit_U0_Build_and_Test_Reproduction.md (U0 Results "load"; Note 5) |  |
| S-487 | todo | OpenTelemetry self-hosted for errors and slow paths; no third-party crash tools | MCSA_Build_Toolkit_v1.md (Toolkit "Monitoring") |  |
| S-527 | todo | OpenTelemetry deferred: Block M monitor now; OTel only after hosting exists, through `monitor-boundary` and `log-scan` | MCSA_Toolchain_Harmonised_v1.md (TC §8) |  |
| S-575 | todo | Stay on latest Postgres 16.x minor (16.15) meanwhile; upgrade to 18 available, not urgent; PITR + restore tests (U18); NIST SP 800-88 Rev 2 for deletion | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §9) |  |
| S-586 | todo | Back office: four incident roles, one live incident doc, explicit handover (SRE); 24/7 single-team cover ≈ 8 people with a per-shift cap (staffing question) | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §11d) |  |
| E-171 | todo | Silent-switch test | WMO F-R4 |  |
| E-294 | todo | Second server | FW |  |
| G-158 | todo | Real iPhone/Safari offline run | WT R6 |  |

## Phase 9

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| S-031 | todo | Independent penetration test before launch | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B9; Open decision 4) |  |
| S-035 | todo | ISO 14971-style risk file; IEC 62304-style lifecycle with SOUP list and safety classes; safety requirements traced to tests; structured safety case | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B10) |  |
| S-036 | todo | Named clinical safety officer role (DCB0129 model) | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B10) |  |
| S-066 | todo | C14: legal sign-off pack (e-consent as "writing" under NHA s14(2)/ECTA s12; s21 operator agreements) | MCSA_Permission_Layer_Spec_v1.md (Perm §11 C14, Limits) |  |
| S-086 | todo | Admin background check | MCSA_Staff_Privilege_Lessons_v1.md (Priv §4 T6) |  |
| S-136 | todo | A Conflict row blocks any public launch until the words or the system change | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §2 rules) |  |
| S-157 | todo | Research questions R1–R8 (time to human, referral funnel, brotherhood & WHO-5 cohort, help-seeking change, offline help-seeking, equity, what men value, staff wellbeing) with consent tiers | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research §A2) |  |
| S-274 | todo | G10 regulatory adviser confirms organiser cards on crisis/distress/worried add no clinical decision support | MCSA_AI_Helper_Proposals_v1.md (Helper G10) |  |
| S-288 | todo | P18 C-SSRS assessment and Stanley-Brown plan built with the man; seek both licences | MCSA_Pro_Experience_Spec_v1.md (Pro P18) |  |
| S-304 | todo | Who holds the clinical record (pro vs MCSA as s21 operator) and custody if a pro leaves or MCSA closes | MCSA_Pro_Experience_Spec_v1.md (Pro Open decision 3; P16 C11) |  |
| S-305 | todo | Emergency-plan wording and who the pro calls if the man is in danger mid-call | MCSA_Pro_Experience_Spec_v1.md (Pro Open decision 6) |  |
| S-316 | todo | P16 C12 PAIA manual and named Information Officer | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C12) |  |
| S-340 | todo | Sanction ladder (warn → mute → suspend → remove) and durations | MCSA_Moderator_Experience_Spec_v1.md (Mod Open decision 3) |  |
| S-500 | todo | Validated loneliness/belonging measure still to choose (RULS-8, 3-item UCLA not validated for SA men) | MCSA_Build_Toolkit_v1.md (Toolkit sociology addendum) |  |
| S-502 | todo | Toolkit order step 6, before launch: independent pen test, TLS + post-quantum check, native-speaker recordings | MCSA_Build_Toolkit_v1.md (Toolkit order step 6) |  |
| S-589 | todo | U5 hand-offs inside and outside the system (helplines, emergency services, NGOs, GBV shelters, hospitals): agreement/MOU, warm transfer, man told what happens next; family and worried-friend referrals | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U5) |  |
| S-592 | todo | U16 clinical hazard log (hazard → control → test → residual risk → signer) incl. release-blocker register of all 121 CLINICIAN-UNSIGNED / NEEDS-SOURCE / UNREVIEWED marker lines (F-003) | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U16) |  |
| S-593 | todo | U24 GBV: partner and victim as stakeholders, routing checks, `gbv_own_behaviour` legal-open issue, GBV-sector review | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U24) |  |
| E-078 | todo | D4 monthly supervision budgeted | EE §9 |  |
| E-112 | todo | I9b independent audit | EE |  |
| E-209 | todo | Brotherhood pilot measures, WHO-5 | BG §7 |  |
| E-249 | todo | Hospitality pilot measures | HS §4 |  |
| E-307 | todo | Next-of-kin process | FW |  |
| E-328 | todo | 70 flagged sticker rows | STK |  |
| E-354 | todo | Restorative bans, probation | CC |  |
| E-381 | todo | Count abandoned drafts | CAN 29 Oct |  |
| G-021 | todo | Advisory board (clinical, legal/privacy, tech/security, lived experience) with credentials | WT T3, §18; CAUD §N |  |
| G-035 | todo | Manus price LOW confidence: "Replace these with your actual invoice amount before submitting" | TIA6 limit 3 |  |
| G-036 | todo | VAT on imported digital services applied inconsistently | TIA6 limit 7 |  |
| G-041 | todo | TIA 3.1f "[confirm — none known]"; 3.1g | TIA6 §H |  |
| G-044 | todo | Export dated git history, tags and originals; email them to self | BIP |  |
| G-045 | todo | Pipeline of 3+ funders; milestone budget | WT B3 |  |
| G-046 | todo | AI Fluency Company workshop R5,000 ("scope and VAT unconfirmed") | TIA6 M0 |  |
| G-047 | todo | Accessibility audit and re-audit, DevOps consultant, code review, test phones | TIA6 M1, §F |  |
| G-060 | todo | Indigenous-knowledge question to CPUT (vernacular idioms) | IDA |  |
| G-062 | todo | Sticker commission IP, logo ownership, trade mark (2 classes R1,180), domain, email | WT L10; TIA6 M4 |  |
| G-070 | todo | Information Officer (eServices), impact assessment (Reg 4(1)(b)), s22 breach procedure, PAIA manual: "BEFORE any real user data" | DOCX-RMAP §3.1 #7; DOCX-DL; WT L6; IDA |  |
| G-083 | todo | Licences: fonts (OFL); Stanley-Brown (own plan used); stigma scale; voice data (no commercial isiZulu) | AMD §5; CAN 24, 29 Oct |  |
| G-093 | todo | Directory verified core (about 50–80 entries, dialled); "not yet checked" label; substance-use services | IDA; CAUD §H; CAN 25, 29 Oct; OQ2 Q8 |  |
| G-097 | todo | Postvention and critical-incident protocol; media comms protocol | WT K12, G6, §18 |  |
| G-098 | todo | Safe-messaging guidelines and room rules | WT K8 |  |
| G-108 | todo | GBV reviewer sign-off on framing | WT E3 |  |
| G-114 | todo | Pen test before launch; top ASVS items (32 gaps) | WT P1; DOCX-DL; DOCX-MDR |  |
| G-117 | todo | Indemnity, liability and cyber insurance: "Quote before launch" (est. R23,255) | WT B5; TIA6 |  |
| G-119 | todo | Founding-cohort invite-only launch; content calendar | CAN 26 Oct; WT U11 |  |
| G-121 | todo | Website before a real waitlist: legal identity, privacy contact, retention; verified helpline links only | WEB |  |
| G-122 | todo | Official-channels list and impersonation guard around the podcast and events | ARC lesson 7 |  |
| G-125 | todo | Launch dates and report period "operator's to decide" | FRV |  |
| G-150 | todo | OQ2 to confirm: Q39, Q44/47, Q94, Q59 | OQ2 |  |
| G-151 | todo | 4 Oct opens: sign-up limit, flood proposal, deception-layer review, 2-of-2 recovery, push at all, synthetic-call cap, avatar reviewer, Tier B status, feelings consent, sanctions data | OQ2 |  |
| G-152 | todo | Items only in OQ1 (Q7–Q10, Q14, Q24, Q48); resolution unverified | OQ1; OQ2 header |  |
| G-155 | todo | Key-person risk: second technical person, handover | WT T1 |  |
| G-156 | todo | Founders' time split | WT T2 |  |
| G-157 | todo | Test the name with men | WT G4 |  |

## Phase 10

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| S-023 | todo | In-region encrypted object storage for documents and audio | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B5) |  |
| S-063 | todo | C12: FHIR R5 `Consent` export (P-e) | MCSA_Permission_Layer_Spec_v1.md (Perm §3, §11 C12) |  |
| S-065 | todo | C13: white-label tenant model + public API (`/v1/access-requests`, contact-checks, receipts, webhooks, embeddable card); per-tenant keys and chains | MCSA_Permission_Layer_Spec_v1.md (Perm §9, §11 C13) |  |
| S-093 | todo | Confidential computing (enclave/confidential VM) for in-country AI transcription/summaries | MCSA_APS_Security_Lessons_v1.md (APS L7; roadmap #7) |  |
| S-162 | todo | What men get back: "Your data helped" receipts, quarterly "you said, we did", incentives only if REC decides | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research §A7) |  |
| S-166 | todo | Trained compression dictionary from public content | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research Part B) |  |
| S-173 | todo | CRDT merging for goals, drafts, safety plan | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research Part B) |  |
| S-192 | todo | A doorway to people: every branch ends with a person or a verified number | MCSA_USSD_Layer_Spec_v1.md (USSD rule 1) |  |
| S-193 | todo | He never types anything about how he feels (menus only; clear-text network) | MCSA_USSD_Layer_Spec_v1.md (USSD rule 2) |  |
| S-194 | todo | Help first: "Help now" is option 1; verified numbers within 2 screens | MCSA_USSD_Layer_Spec_v1.md (USSD rule 3) |  |
| S-200 | todo | 1.2 "A counsellor calls me": content-free request to the on-call rota (source "ussd"); no one free → told plainly + numbers | MCSA_USSD_Layer_Spec_v1.md (USSD 1.2) |  |
| S-201 | todo | 1.3 "Someone else is in danger" and 1.4 "Things are hard at home" (help-first, never perpetrator-framed; GBV lines) | MCSA_USSD_Layer_Spec_v1.md (USSD 1.3–1.4) |  |
| S-202 | todo | Meet-ups near me: province → town → staff-entered public events; opt-in SMS reminder | MCSA_USSD_Layer_Spec_v1.md (USSD 2) |  |
| S-203 | todo | A small step today: steps ≤106 chars from the clinician-reviewed library; weekly SMS opt-in, stop by one reply, quiet hours | MCSA_USSD_Layer_Spec_v1.md (USSD 3) |  |
| S-204 | todo | Talk to a grootman: request to coordinator (founders); crews near me; crisis → Help now first | MCSA_USSD_Layer_Spec_v1.md (USSD 4) |  |
| S-205 | todo | Callback opening line neutral ("Hi, it's MCSA returning your call…"), clinician-signed | MCSA_USSD_Layer_Spec_v1.md (USSD Risks) |  |
| S-206 | todo | Grootman calls need masked calling or an MCSA line | MCSA_USSD_Layer_Spec_v1.md (USSD Risks) |  |
| S-223 | todo | O7(b) professional session transcription behind the legal gate | MCSA_AI_Placement_and_Net_v1.md (Placement O7) |  |
| S-237 | todo | Data-free access via reverse-billing provider later; pitch never says "we are in talks" | MCSA_AI_Placement_and_Net_v1.md (Placement §3) |  |
| S-255 | todo | Transcribing professional sessions: ROADMAP behind the legal gate (30 Sep) | MCSA_NonLLM_AI_Register_v1.md (NonLLM §13) |  |
| S-256 | todo | Audio noise reduction on low-bandwidth audio consults (with call provider) | MCSA_NonLLM_AI_Register_v1.md (NonLLM §13) |  |
| S-270 | todo | U6 silent-test plan phases 0–4 with measures (agreement, false removals, missed breaks, unsure rate, both switch kinds, per language) and stop rules | MCSA_AI_Helper_Proposals_v1.md (Helper §U6) |  |
| S-271 | todo | Phase 0: review/sign the 44-post moderator-assistant answer key; native speakers write synthetic posts in the four other languages (no MT); `tools/ai-eval.mjs` split by language | MCSA_AI_Helper_Proposals_v1.md (Helper §U6 phase 0–1, G2) |  |
| S-275 | todo | Silent test needs a note/amendment to "Every AI output is a suggestion a named person approves" (G8a) | MCSA_AI_Helper_Proposals_v1.md (Helper G8a) |  |
| S-283 | todo | WebRTC relay (TURN): self-hosted Johannesburg or vendor | MCSA_Pro_Experience_Spec_v1.md (Pro Open decision 4) |  |
| S-284 | todo | Live captions only on-device or in-country (no offshore clinical audio) + network-request test | MCSA_Pro_Experience_Spec_v1.md (Pro Risk 4; Open decision 5) |  |
| S-292 | todo | P22 multi-party/group sessions with consent covering everyone | MCSA_Pro_Experience_Spec_v1.md (Pro P22) |  |
| S-315 | todo | P16 C10 records shaped like FHIR R5 (Encounter, Composition, DocumentReference, Consent) | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C10) |  |
| S-321 | todo | Roadmap (after pilot): e-prescribing, SMART on FHIR (NHA s17(2)(i) approval), lab results, MHCA admission guidance (never gates crisis path) | MCSA_Pro_Experience_Spec_v1.md (Pro Roadmap) |  |
| S-364 | todo | Data dictionary and event taxonomy: every field has purpose, lawful basis, sensitivity, retention, and "may this ever leave as an aggregate? yes/no" (extends B12) | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §6.1; §9 Q4) |  |
| S-365 | todo | Standards-shaped records: FHIR-shaped pro records, ICD-10 coding, HNSF alignment, published directory schema | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §6.2) |  |
| S-370 | todo | Separate entity or data trust for the intelligence business | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §7, §9 Q2) |  |
| S-372 | todo | Independent ethics and data board with men's representatives; published transparency reports on data products | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §7, §8c) |  |
| S-377 | todo | Keep pharma out as a buyer until legal and ethics review | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §8a; §9 Q5) |  |
| S-379 | todo | Trust/compliance programme: ISO 27001/27701, ISO 42001 once AI touches records, ISO 8000/25012 data quality, published methods/limits, registered Information Officer, PIA per data product, annual transparency report | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §8c) |  |
| S-380 | todo | Sequence stages 0–6 (app → pro tools → referral network → sponsor dashboards → public data → terminal → research platform) | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §5) |  |
| S-381 | todo | Wedge: independent mental-health practitioners + GPs; free core (Rail chat, referrals, directory), paid premium later; never charged per referral; build after December | MCSA_Independent_Practice_Network_Scope_v1.md (IPN "Operator decisions") |  |
| S-382 | todo | Rail chat pro↔pro and care teams (Rail restructure, DECISIONS §S) | MCSA_Independent_Practice_Network_Scope_v1.md (IPN offer 1, sequence 1) |  |
| S-383 | todo | Referral network + live capacity shared with practice consent; men referred via consent and "Request access" (Permission Layer, F-011) | MCSA_Independent_Practice_Network_Scope_v1.md (IPN offer 2–3) |  |
| S-384 | todo | Practice tools (P15/P16) as first premium; private benchmarks with DP; evidence library + CPD; billing convenience | MCSA_Independent_Practice_Network_Scope_v1.md (IPN offer 4–6, 9) |  |
| S-387 | todo | Open: pilot practices (5–10), HPCSA rules on networks/directories/advertising, CPD route, premium prices | MCSA_Independent_Practice_Network_Scope_v1.md (IPN Open) |  |
| S-492 | todo | Online gatherings: owncast (audio-first, directory listing off); small huddles via browser P2P audio (TURN costs money) | MCSA_Build_Toolkit_v1.md (Toolkit "Gatherings online") |  |
| S-497 | todo | ReproSchema for research questionnaires only (R9, ethics-gated; instrument terms checked) | MCSA_Build_Toolkit_v1.md (Toolkit triage addendum) |  |
| S-546 | todo | Live gatherings: owncast or mediamtx, audio-first, low-bitrate, recordings in Courses; skip plugNmeet and mirotalkbro | MCSA_Repo_Scan_Batch2_v1.md (Batch2 "Consider"; Combination 2) |  |
| S-558 | todo | Re-check Lelapa AI Vulavula TTS periodically (isiZulu/isiXhosa "Coming Soon"; Setswana not available) | MCSA_TTS_Provider_Research_v1.md (TTS §4) |  |
| S-559 | todo | Lwazi/NCHLT academic route is non-commercial as packaged; licensing conversation with SADiLaR/CSIR/NWU-MuST needed before commercial use | MCSA_TTS_Provider_Research_v1.md (TTS §5) |  |
| S-571 | todo | AI governance yardsticks (NIST AI RMF + AI 600-1, ISO 42001, OWASP GenAI Top 10); don't cite an SA AI policy in funding docs (draft withdrawn 26 Apr 2026) | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §5) |  |
| E-063 | todo | M6 data-free access after competition | EE §9 |  |
| E-107 | todo | I5 DHIS/FHIR | EE |  |
| E-108 | todo | I6 HTA, WHO-5, NICE | EE |  |
| E-230 | todo | Voice notes later | IRA Q19 |  |
| E-290 | todo | Anonymous reach-back | FW U3 |  |
| E-355 | todo | Sealed envelope | CC |  |
| E-356 | todo | Decliner follow-up research | CC |  |
| E-357 | todo | Opportunity hubs | CC |  |
| E-358 | todo | Divorce circle | CC |  |
| G-118 | todo | CPD accreditation "applied for after the competition" | CAN |  |

## Track D

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| S-528 | todo | ECC: CLAUDE.md §11 "If ECC is absent" branch applies; E-37 refuted | MCSA_Toolchain_Harmonised_v1.md (TC §1, §8) |  |
| S-532 | todo | Merge Toolchain doc + Build Toolkit into Build Toolkit v2 once accepted | MCSA_Toolchain_Harmonised_v1.md (TC "Companion to") |  |
| S-614 | todo | U11 gap register for new scope (Hilda's requirements, navigation changes, Revenue Strategy exposure: payments, consumer protection); U12 prioritised gap list with severity, owner type and go-live gate | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U11–U12) |  |
| E-073 | todo | Website: 12 official languages | EE §2 |  |
| E-279 | todo | Naming sweep | SDS |  |
| E-382 | todo | Verdict 1 | VER |  |
| E-383 | todo | Verdict 2 | VER |  |
| G-126 | todo | Outside human cold read of the Foundations doc | FRV #3 |  |

## rule

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| S-494 | rule | Legal "reverse engineer": study public docs/open code, clean-room; no decompiling, non-public code, licence bypass; CC-BY-SA duties accepted; assume MCSA is "commercial" | MCSA_Build_Toolkit_v1.md (Toolkit "Reverse engineer") |  |
| S-518 | rule | No crisis fix waits for a new tool's approval; gated items skipped and reported | MCSA_Toolchain_Harmonised_v1.md (TC §4) |  |

## never

| ID | Status | What | Source | Evidence / note |
|---|---|---|---|---|
| S-052 | never | C7: pre-authorised MCSA-team check-in preference (M-b) | MCSA_Permission_Layer_Spec_v1.md (Perm §5, §8 M-b, §11 C7, §12 Q4) |  |
| S-064 | never | P-f: AI-drafted summary → signed by pro → shareable; `ai_signed_summaries` grant category | MCSA_Permission_Layer_Spec_v1.md (Perm §3, §8 P-f) |  |
| S-096 | never | Do not copy: no blockchain/ledger for men's data; no "enclaves solve everything"; never roll own crypto | MCSA_APS_Security_Lessons_v1.md (APS "What NOT to copy") |  |
| S-285 | never | P8a AI transcript + summary with human sign-off | MCSA_Pro_Experience_Spec_v1.md (Pro P8a; Open decisions 9–13) |  |
| S-286 | never | P15 AI practice assistant ("receptionist") | MCSA_Pro_Experience_Spec_v1.md (Pro P15; Open decision 14) |  |
| S-313 | never | P16 C8 AI in filing (tags, placement, draft summaries) only as signed-off drafts | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C8) |  |
| S-354 | never | G12 AI helper from metadata only (reminders, scheduling, nudges) + accessibility AI | MCSA_Grootman_Experience_Spec_v1.md (Groot G12; Open decision 1) |  |
| S-496 | never | Rejected repos: chisel, spy-debugger, surveillance/defence, blockchain, unlicensed, AGPL video with paid APIs, agent OSes; triage repos (triage-flow, rakshai, MentalLLaMA, CPsyCoun, wp-triage) | MCSA_Build_Toolkit_v1.md (Toolkit "Rejected"; triage addendum) |  |
| S-512 | never | Trail of Bits `supply-chain-risk-auditor` not used (runs bundled Python calling osv.dev, npm, GitHub; needs `uv`) | MCSA_Toolchain_Harmonised_v1.md (TC §3) |  |
| S-531 | never | Refused (paid/egress/licence): Semgrep Pro, Snyk, CodeQL private, AI pentest agents, ToB second-opinion, open-design/open-codesign, spy-debugger, chisel, AGPL-with-paid-API tools, Reticulum, non-commercial voice data | MCSA_Toolchain_Harmonised_v1.md (TC §10–12) |  |
| S-536 | never | Don't install open-design / open-codesign (telemetry, attack surface); don't use baoyu-design (CDN scripts) | MCSA_Repo_Security_Scan_v1.md (Scan1 Results) |  |
| S-541 | never | Never copy repos with committed keys (Sign-Language-Recognition, HandyVoice); replace mirotalkbro's shipped TLS key before any use; no-licence repos are read-only | MCSA_Repo_Scan_Batch2_v1.md (Batch2 "Safety findings" 1–3) |  |
| S-542 | never | AGPL tools (mirotalkbro, VoiceStudio, OpenMontage, OpenViking, Orodruin) bind us if run modified as a service; Reticulum bars AI-dataset use | MCSA_Repo_Scan_Batch2_v1.md (Batch2 "Safety findings" 4) |  |
