# MCSA master build plan: everything pending, in one sequence (v1, 3 Oct 2026)

**Operator (3 Oct):** "propose the build plan". Scope chosen: **everything, one sequence**.
**Sources merged:**
- safety findings F-001, F-002, F-007, F-008, F-009, F-010;
- the security hardening brief (WP-1 to WP-8 and the gated items);
- staff privilege build order (#1 to #10);
- Permission Layer units (C1 to C14);
- backend spec units (B1 to B12);
- the Win Plan build order and demo;
- the slow-network brief;
- the TIA milestones (M0 to M4);
- the decisions record.

## Limitations first
- **Written against the repo snapshot `0b0dd837`.** I tried to check your computer for newer commits, but it wasn't reachable. If anything has been merged since, some units may already be done. **Claude Code must check the current branch before each brief** (rule 3 below).
- **No dates or durations.** I don't know the shortlist date or format (FAQ 11.8 lists interviews, presentations, demonstrations and due diligence), and I have no measured build speed. So this plan gives **order and gates**, not a calendar. Dates would be invented.
- **Human-gated items aren't in our control:** the clinician, lawyer, translators, pen tester, admins and clinical lead. The plan keeps code moving around them, but some units cannot finish without them.
- **Confidence:**
  - **High** on dependencies I traced in the code. Examples: `notify()` is in-app only and never retries; per-item distress logging would put the man's ID next to a health-revealing event unless WP-1 lands first; there is no speech code in the snapshot (searched for `SpeechRecognition` and `speechSynthesis`; only two operator docs mention them).
  - **Medium** on the cut-line for the demo. It depends on the shortlist date.

## Rules for every unit (unchanged from the existing briefs)
1. **One unit = one Claude Code brief = one PR.** Don't start the next until the previous one is merged and green. Structural changes travel alone.
2. **Tests first.** Watch them fail for the right reason.
3. **Re-verify every file:line** against the current branch. On a mismatch, **stop and report**.
4. **CLAUDE.md §12 stop points override everything.**
   - Approved dependencies so far: `@types/node`, ESLint, Prettier, svelte-check, OpenTelemetry, SimpleWebAuthn.
   - Any other dependency, or anything paid or in the cloud, stops the work.
5. **LOCKED items are never weakened:**
   - human-gated crisis path;
   - numbers first;
   - two queues;
   - store isolation;
   - append-only, hash-chained audit log;
   - no AI on the crisis path.
6. **Never type a crisis number** (import from `docs/extracted/crisis-lines.json`). **Synthetic data only.**
7. **Each report states REAL, STUBBED or NOT BUILT.** A stub is labelled as one, never presented as working.

---

## Phase 0: Diagnostic
- **D1 Ground truth.**
  - **Checkable:** every pending item appears exactly once; no unit comes before something it depends on; every gate is marked.
  - **Judgment:** what to put in front of judges first.
- **D2 Grain.** One unit = one brief. Big source units (B3, B9, WP-4) are split, or marked "split when briefed".
- **D3 Coupling.** The global qualities are ordering and dependency edges. Each unit's local check lives in its own brief.
- **D4 Silent failures.**
  - (a) A unit listed before something it depends on (**blind-risk**). Detection: the dependency table in §3, re-traced against the code.
  - (b) A pending item dropped while merging seven sources (**blind-risk**). Detection: the coverage check in the verification log, by recount.
  - (c) A gated item scheduled as if it were free.
- **D5 Anchor.** The existing briefs' own orders (security WP order, privilege §5, Win Plan §3), which this plan must not contradict without saying why.
- **Class C.** Ordering and coverage get the A treatment (checkable); the demo cut-line gets the B treatment (judgment).

---

## 1. The sequence

### Wave 0: make the safety nets trustworthy (before any feature)
Why first: until type checks, lint and CI actually block a merge, every later "green" result is weaker than it looks. F-001 means the crisis test doesn't test the code production runs.

| # | Unit | Source | Gate |
|---|---|---|---|
| S1 | Add Node type definitions; clear the type errors (M-1); remove implicit `any` | B1 | Dependency approved |
| S2 | `tsc`, `svelte-check`, ESLint and Prettier become **blocking** CI steps | B1 | Dependencies approved |
| S3 | Fix CI trust: no `continue-on-error` on real checks; stop force-pushing results to a branch; pin GitHub Actions | B8 (part) | — |
| S4 | **F-001:** the crisis test exercises the function production actually uses | F-001, B2 (part) | Crisis path: operator review of the PR |

### Wave 1: the crisis path and the safety findings
| # | Unit | Source | Depends on | Gate |
|---|---|---|---|---|
| S5 | Slow-network test harness and profiles (`lighthouse-3g`; `harsh` stays NEEDS-SOURCE) | Slow-network brief (ready) | S2 | — |
| S6 | **F-009:** a help request is never lost on a bad network (`raiseTicket` is fire-and-forget today). Queue and retry; **never shown as sent until the server confirms** | F-009 (brief **to write**) | S5 (its tests prove the fix) | Crisis path: operator review |
| S7 | **WP-6:** no notification reveals a pending crisis state | Security WP-6 | — | — |
| S8 | **WP-1 / F-010:** pseudonymise the man on health-revealing audit events | Security WP-1 | — | Event list ⟦LAWYER⟧⟦CLINICIAN-UNSIGNED⟧; code can merge with the list marked unsigned |
| S9 | **F-008:** distress posts get real outcomes in `/review` | F-008 brief (ready) | S8 (its "bring in a professional" outcome creates `ticket.created`, which WP-1 pseudonymises; old rows can't be rewritten, so the order matters) | Invite outcome stays off until C7 (S30) |
| S10 | Per-item logging when a reviewer opens a distress item, feeding the man's "who has seen my data" | Privilege #1 | S8, S9 | Mandatory because pros keep queue access (decided 3 Oct) |

### Wave 2: security foundations
| # | Unit | Source | Depends on | Gate |
|---|---|---|---|---|
| S11 | Refuse known test secrets in production | WP-2 | — | — |
| S12 | Role-specific sessions: idle timeout of 15 min (pros, admins) and 1 h (moderators); 12 h overall; sign out everywhere on a role change | Privilege #2 | — | Decided 3 Oct |
| S13 | Passkeys for staff: required for pros and admins, TOTP kept as the moderators' fallback | Privilege #7, B9 (part) | S12 | SimpleWebAuthn approved; pin exact versions |
| S14 | Step-up re-authentication before decrypt, export, role change and opening a distress item | Privilege #7 (second half) | S13, S10 | — |
| S15 | Crypto v2 API: versioned envelope, key ring, per-purpose keys, associated data | WP-3 | — | — |
| S16 | Move every call site to crypto v2, **one module per sub-PR** | WP-4 | S15 | — |
| S17 | Re-encrypt legacy rows, then switch legacy reading off | WP-5 | S16 | Operator runs it on the live database |
| S18 | `docs/security/limits.md`, including "one process holds all six store credentials" | WP-8, privilege #10 | S8, S17 | — |
| S19 | "Official channels" page against impersonation | WP-7 | — | `COPY-UNREVIEWED`; contact details from you |

### Wave 3: what judges see (the "tips of the iceberg")
**Accessibility AI** (decided 23 Sep: built before submission; browser's own speech recogniser).

| # | Unit | Source | Depends on | Gate |
|---|---|---|---|---|
| S20 | Read-aloud of screens, crisis card included | Win Plan #5 | S2 | **Check where the speech is processed** (POPIA s72) before claiming "on the phone" |
| S21 | Voice commands for navigation | Win Plan #5 | S20 | Same s72 check: the browser's recogniser may send audio to the browser maker's servers (well known; **not re-verified this session**) |
| S22 | Dictation in composers | Win Plan #5 | S21 | Same |

**Permission Layer.** Order changed from the spec's C-numbers so nothing sends before the Contact Gate exists.

| # | Unit | Source | Depends on | Gate |
|---|---|---|---|---|
| S23 | `consent` store, role and migration | C1 | — | — |
| S24 | Decision Engine + build audit "every clinical read uses `decide()`" | C2 | S23 | — |
| S25 | Contact Gate wrapping `notify()` + audit "no sender bypasses it" | C6 | S23 | — |
| S26 | Access-request state machine + API | C3 | S24, S25, S8 (request events must be pseudonymised) | 72 h / 30 days ⟦OPERATOR⟧ (defaults used until you decide) |
| S27 | The man's request card, "My permissions" and receipt download | C4 | S26 | `COPY-UNREVIEWED` |
| S28 | Receipts (27560-shaped, DPV terms) + receipt verifier | C8 | S26 | — |
| S29 | Pro "Request access", shared view and consent badges | C5 | S27, S14 | **Decision 2 below:** what data the shared view shows before the pro-records units exist |
| S30 | Pre-authorised check-ins (switches on F-008's "invite") | C7 | S25, S9 | ⟦OPERATOR⟧⟦CLINICIAN⟧ wording |
| S31 | Request-abuse queue for moderators | C9 | S27 | — |
| S32 | Consent health panel (counts only) | C10 | S26 | — |
| S33 | FHIR R5 `Consent` export | C12 | S28 | — |

**Pro-side AI** (approved 30 Sep, on the POPIA condition).

| # | Unit | Source | Depends on | Gate |
|---|---|---|---|---|
| S34 | Sign-off state machine + an import-graph test proving isolation from the crisis path; **no provider wired** (reported as NOT BUILT for the AI part) | Win Plan #6, B11 (part) | S2 | — |
| S35 | Transcription and summary provider integration, plus the rest of B11: evaluation sets before release, prompt-injection defences, no content in logs, a kill switch | Win Plan #6, B11 (rest) | S34 | ⟦LAWYER⟧ s72; provider choice (Azure STT South Africa North covers en/zu/af only; no in-country summariser confirmed) |

**The demo itself.**

| # | Unit | Source | Depends on | Gate |
|---|---|---|---|---|
| S36 | Demo path end to end on the real low-end phone + offline video backup | Win Plan #7 | Everything you choose to show | Rehearsal is yours |

### Wave 4: pilot readiness (the funded M0–M3 period)
| # | Unit | Source | Gate |
|---|---|---|---|
| S37 | Separation of duties: admin no longer implies `/review` or clinical access; no verifying a pro you recruited | Privilege #3 | — |
| S38 | Two-person approval for role grants, bulk export, re-identification and key operations | Privilege #4 | — |
| S39 | Joiner/mover/leaver process + quarterly access review + scheduled HPCSA/SACSSP re-check | Privilege #5 | — |
| S40 | Velocity alerts on decrypts and queue opens | Privilege #6 | Numbers ⟦CLINICIAN⟧ |
| S41 | Break-glass account | Privilege #8 | Maybe §12.2 (key vault) |
| S42 | POPIA requests queue with response clocks (builds on `rights.ts`) | C11 | Deadlines ⟦LAWYER⟧ |
| S43 | **F-002:** crisis wording in the other four languages | F-002 | Named translators + clinician sign-off; **no machine translation** |
| S44 | Test strength: mutation testing; branch coverage on `crypto.ts`, `audit.ts`, `rights.ts`, `env.ts`; property tests for the pre-sort (**F-007**) | B2 | — |
| S45 | Scale (split when briefed): shared rate limits, run-once background jobs **with a no-double-broadcast test**, a pooler, a notification outbox | B3 | — |
| S46 | Data model: `timestamptz` bookings, foreign-key indexes, migration tests | B4 | — |
| S47 | Data quality: validation at every boundary, Unicode normalisation, quarantine | B6 | — |
| S48 | Observability: OpenTelemetry, SLOs with the help path first, alerting to a person | B7 | OpenTelemetry approved |
| S49 | Supply chain: SBOM, SLSA provenance, OpenSSF Scorecard, image scanning | B8 (rest) | — |
| S50 | Cybersecurity (split when briefed): ASVS 5.0 mapping, threat models, CSP review, disclosure policy, **independent pen test** | B9 (rest) | Pen test quote pending your form |
| S51 | Systems safety: STPA of the crisis path, risk file, safety case | B10 | Clinical safety officer ⟦CLINICIAN⟧ |
| S52 | Data handling register + privacy impact assessment | B12 | ⟦LAWYER⟧ |
| S53 | Avatar builder | TIA M2 | Funded; illustrator |
| S54 | Stickers phase 1 (50), with AI-drafted alt text that a person checks (accessibility decision, 23 Sep) | TIA M2 | Every phrase cleared by the clinician; the alt-text model needs the same POPIA check as S35 |

**Covered without a unit of its own:**
- **Privilege #9** (pros keep access to the distress queue) is decided, so there's nothing to build. Its mandatory safeguards are S10, S14 and S40.
- **C14 legal sign-off pack** is lawyer work, so it sits in H2. **No real man or pro uses the Permission Layer until it's done.**

### Wave 5: after the pilot, or blocked on a ruling
| # | Unit | Source | Gate |
|---|---|---|---|
| S55 | Tenant model + public API (white-label) | C13 | After the pilot |
| S56 | Storage: Postgres 18 upgrade plan, PITR restore tests, KMS, a key per record | B5 | §12.2 |
| S57 | Per-man keys and crypto-shredding | Security gated item 1 | **DO NOT BUILD** until the retention ruling ⟦LAWYER⟧⟦CLINICIAN⟧ |
| S58 | Key vault + 2-of-3 recovery key | Security gated item 2 | §12.2 / §12.3 |
| S59 | Split the app into services so one process doesn't hold every store credential | Privilege #10 (long-term) | — |

**Operator tasks (not code):**
- post-quantum TLS check (security gated item 3);
- branch protection + CODEOWNERS on the crisis files (gated item 4).

### The role specs and other findings, slotted into the waves
**Why this section exists:** the first draft missed four project docs. They were caught in verification and added here. Numbers continue from S59 so the earlier ones don't move.
- **Pro spec:** 28 units; only P16 (records) is filled.
- **Moderator spec:** 19 units; skeleton only.
- **Grootman spec:** 19 units; skeleton only.
- **Ecosystem audit plan:** 33 units; U0 done.

The skeleton specs **must have their units filled before they can be briefed**. That filling is spec work, not code, so it's listed as such.

| # | Unit | Source | Wave | Depends on | Gate |
|---|---|---|---|---|---|
| S60 | Clear the `npm audit` low finding (`cookie <0.7.0` via `@sveltejs/kit` 2.70.3). Re-run `npm audit` first; it may have changed | F-006 | 0 | — | An upgrade of an existing package, not a new one |
| S61 | **Pro records core:** append-only entries with signed amendments; identity kept apart from content; access rules (P16 units C1–C3; **not** the Permission Layer's C-numbers) | Pro P16 | 3 if decision 2 = (b), otherwise 4 | S24 (reads go through `decide()`) | Custody ⟦LAWYER⟧ |
| S62 | P16's remaining controls: retention engine, correction and restriction, "my record" view, uploads with hidden photo data stripped, FHIR-shaped records, tests | Pro P16 (C4–C14) | 4 | S61 | Crypto-shredding needs the same retention ruling as S57; malware scanner §12.3 |
| S63 | **Consultations:** bookings with real timestamps and reminders, the online walk-in queue, and audio/video calls | Pro P3, P5–P7; Hilda's requirements ("build now") | 3 (Win Plan demo step 5 needs it) | S46 (bookings `timestamptz`), **which moves up to Wave 3, just before S63** | Call relay (TURN) server: §12.2/§12.3 decision; live captions s72 ⟦LAWYER⟧ |
| S64 | AI practice assistant ("receptionist"), drafts only | Pro P15 | 4 | S34, S35 | Same POPIA condition as S35 |
| S65 | Measurement-based care (PHQ-9/GAD-7, rules-scored; item 9 goes to the human crisis path) | Pro P17 | 4 | S4 | Touches the crisis path; ⟦CLINICIAN⟧ |
| S66 | Safety planning (Stanley-Brown) and C-SSRS | Pro P18 | 4 | S61 | Both licences ⟦OPERATOR⟧ |
| S67 | Phone-line fallback for failed data calls | Pro P19 | 5 | S63 | Paid dependency (§12.2/§12.3) |
| S68 | Remaining pro journeys (split when filled): P1, P2 rest, P4, P8, P9–P14, P20–P23, X1–X3 | Pro spec | 4–5 | Spec filling | Per-journey tags in the spec |
| S69 | Sanctions and appeals: warn, mute, suspend, remove; appeal decided by a different person | Moderator M4, M7 | 4 | — | Sanction ladder ⟦OPERATOR⟧ |
| S70 | Moderator AI helper (never sees the distress queue) | Moderator M10 | 4 | S34 (isolation pattern) | AI scope ⟦OPERATOR⟧ |
| S71 | Staff-trust screens ST1–ST7: what the system watches, my record, breaks and exposure | Moderator M3, M11, M12, M14 | 4 | — | The proposals need your approval |
| S72 | Remaining moderator journeys (split when filled): M1, M6, M8, M9, M13, M15, X1–X3 | Moderator spec | 4 | Spec filling; M9 overlaps S39 | — |
| S73 | **Grootman, whole spec** (split when filled): apply, screen, train, match, stay in touch, supervision, AI from metadata only, ending | Grootman G1–G15 | 4 | Spec filling; S63 for voice calls | **CLAUDE.md §12.6:** the bigbro proposal needs your approval; background checks ⟦LAWYER⟧ |
| S74 | Indaba (live and recorded audio webinars): not built, no spec yet | F-004 | 5 | A spec | — |
| S75 | Sign-up latency under a rush (5.1 s p50, 6.6 s p95 with 40 people at once): measure and fix | F-005 | 4 (with S45) | — | — |

**The audit plan is a verification track, not build work.** Units U1–U32 check the build. They run alongside, and their findings become new S-units.
- U31 overlaps S4 and S44.
- U23 re-runs F-007.
- U16 turns the 121 unsigned-marker lines (F-003) into the release-blocker list that H1 (clinician) works through.

---

## 2. The human track (runs alongside; this is what actually blocks units)
| # | Who or what | Unblocks | Funded in |
|---|---|---|---|
| H1 | **Named clinician:** signs crisis rules, the WP-1 event list, check-in wording, velocity numbers, sticker phrases | S8 (sign-off), S30, S40, S43, S51, S54 | M0 |
| H2 | **Lawyer:** in-app consent as "writing" (NHA s14(2) via ECTA s12), s72 cross-border, POPIA deadlines, operator agreements, retention | S8, S35, S42, S52, S57, C14 legal pack | M0 |
| H3 | **Named translators** (isiZulu, isiXhosa, Setswana, Afrikaans) | S43, the copy in S27 | M2 |
| H4 | **Pen tester:** quote, pending your form | S50 | M1 |
| H5 | **Two admins + a clinical lead** | S37–S39 operate for real | — |
| H6 | **Four low-end test phones** | S36 rehearsal, S5 on real devices | M1 |
| H7 | **Organisers:** shortlist date and format | The demo cut-line | — |

---

## 3. Dependency edges I traced (the ones that change the order)
1. **WP-1 (S8) before F-008 (S9), per-item logging (S10) and access requests (S26).** Each writes events that tie a man to a health state or a care relationship. Audit rows can't be rewritten, so anything logged before WP-1 stays un-pseudonymised forever.
2. **The Contact Gate (S25) before access requests (S26).** Requests notify the man; otherwise the first sender bypasses the gate.
3. **Slow-network tests (S5) before F-009 (S6).** The tests are what prove the fix.
4. **Passkeys (S13) before step-up (S14), and step-up before "Request access" (S29).** The pro-side approval path needs it.
5. **Type and CI gates (S1–S3) before everything.** Otherwise later "green" results aren't trustworthy.
6. **The F-008 invite (S9) stays off until pre-authorised check-ins (S30) exist**, as the F-008 brief already says (`inviteEnabled=false`).

---

## 4. The demo cut-line (judgment, for your call)
- **If the shortlist is soon, the minimum convincing set is:**
  - S1–S10 and S60 (trustworthy and safe);
  - S12–S14 (staff security you can show);
  - S20–S21 (accessibility);
  - S23–S29 (the Permission Layer "Request access" story);
  - S34 (sign-off state machine, honestly labelled with no provider);
  - S36 (the demo).
- **Win Plan demo step 5** (a live consultation) also needs **S63** and its call-relay decision. Without it, step 5 is shown as a specified design, not a working call. That keeps the demo honest.
- **Everything else** is pilot work, and the plan says so to the judges, which supports the honest TRL 4 claim.

---

## 5. Decisions for you
1. **Shortlist date:** do you know it, or can you ask Jayde Barends? It sets the cut-line in §4.
2. **What "Request access" shows before the pro-records units exist:**
   - (a) data the man created himself (his check-ins and bookings), clearly labelled;
   - (b) build the pro-records units first, which delays P-a.
3. **Start now:** shall I write the first brief (S1, types) and the missing F-009 brief, one at a time?
4. **Permission Layer §12** (name, 72 h / 30 days, pros messaging men, check-ins, no marketing) is still open. S26 uses the proposed defaults until you decide; S30 waits.

---

## Verification log (3 Oct, a separate block after drafting)
**Coverage, recounted against each source list:**

| Source | Items | Placed | Note |
|---|---|---|---|
| Findings | F-001 to F-010 (10) | 10 | F-003 sits in the audit track |
| Security brief | WP-1 to WP-8 (8) + gated items 1–4 | 12 | — |
| Privilege build order | #1 to #10 (10) | 10 | #9 is decided, no unit |
| Permission Layer | C1 to C14 (14) | 14 | C13 → S55; C14 → H2 |
| Backend spec | B1 to B12 (12) | 12 | B1, B8, B9, B11 split across units |
| Win Plan build order | #1 to #7 (7) | 7 | — |
| TIA M2 | Avatar builder, stickers (2) | 2 | — |
| Role specs + audit plan | Pro, Moderator, Grootman, audit (4) | 4 | **Missed in the first draft. REAL defect, fixed** with the S60–S75 section |

**Defects found and fixed:**
1. The four role specs and the audit plan were missing (REAL, blocking). Added S60–S75.
2. The rest of B11 had no home. Now in S35.
3. AI-drafted sticker alt text was missing. Now in S54.
4. Privilege #9 and C14 weren't accounted for. Now stated.
5. The demo cut-line ignored the call that Win Plan step 5 needs. Now stated.
6. A script check found S63 (Wave 3) depending on S46 (Wave 4). Fixed: S46 moves up to Wave 3, just before S63.

**Script check:**
- 75 units, S1–S75, none missing and none duplicated.
- The only reference to a later unit is S9 → S30, which is intentional: the invite stays off until S30.

**Dependency edges re-traced in the code:**
- WP-1's event list (`ticket.created`, `review.queued`, …) is what F-008's "bring in a professional" outcome writes (via `raiseTicket`). So S8 comes before S9.
- `notify()` inserts into `operational.notifications` with no gate, so S25 comes before S26.
- Speech code: none in `src`; S20–S22 are new.
- Migrations end at `0021`; F-008 adds `0022`, so later migrations number from there.

**Not checked:**
- the current branch beyond `0b0dd837` (your computer wasn't reachable);
- whether F-006 still applies.

**[inspection-only]:** the demo cut-line in §4 is a judgment call.

## Sources (all project docs or the snapshot)
- `MCSA_Win_Plan_v1.md`
- `CLAUDE_CODE_BRIEF_Security_Hardening_APS_Lessons.md`
- `MCSA_Staff_Privilege_Lessons_v1.md`
- `MCSA_Permission_Layer_Spec_v1.md`
- `MCSA_Backend_Security_Safety_Spec_v1.md`
- `CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md`
- `CLAUDE_CODE_BRIEF_slow_network_tests.md`
- `MCSA_TIA_PreSeed_Money_Draft_v4.md`
- the decisions record
- snapshot `0b0dd837`: `notifications.ts`, `package.json`, `db/migrations`, `operator/OPERATOR_ACCESSIBILITY_AI_PRESUB_v1.md`

---

## Addendum (3 Oct 2026): the operator's rule for "now" vs "later"
**Operator:** "I want us to build as much as we can without needing new hardware… that's how I want you to determine what gets built now vs later."

**Classification of all 75 units** (script-checked: each unit appears exactly once):

| Bucket | Units | Count |
|---|---|---|
| **Now:** software only, no new hardware | S1–S34, S37–S49, S51–S55, S58–S62, S65, S68–S69, S71–S73, S75 | 64 |
| **Now in code; production needs a paid or cloud service** (not hardware) | S35 (AI provider), S50 (pen-test service; the rest is software), S56 (KMS, PITR), S63 (production call relay; build and test without it), S64 (AI provider), S67 (telecom provider), S70 (AI provider), S74 (audio host; no spec yet) | 8 |
| **Needs new hardware → later** | S36 (rehearsal on a real low-end Android), unless one is already owned | 1 |
| **Blocked by a rule, not hardware** | S57 (DO NOT BUILD until the lawyer rules on retention); S66 (written licences needed for Stanley-Brown and C-SSRS) | 2 |

**The hardware rule doesn't override these** (code can be built; some stays switched off):
- CLAUDE.md stop points: §12.2 paid or cloud resources, §12.3 new dependencies, §12.5 LOCKED items, §12.6 the bigbro proposal (S73);
- clinician or lawyer sign-off before real users (config ships marked UNSIGNED, as now);
- named translators (S43) and illustrators (S53, S54).

**Hardware items outside the unit list, all "later":**
- the four low-end test phones (H6), which can be emulated meanwhile;
- the "second machine" in the TIA budget;
- any GPU for local AI models;
- Proxmox or own servers;
- hardware security keys.

**Software stand-ins for missing hardware:**
- browser device emulation with CPU and network throttling (S5);
- a virtual WebAuthn authenticator for passkey tests (S13);
- two browser profiles on one machine for call tests (S63).

**Effect:** almost everything is now buildable. **The real limits become build capacity, approvals and human sign-offs, not hardware.** The order within "Now" stays as in §1: safety first, then the demo set.
