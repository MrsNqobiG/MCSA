# MCSA consolidation v1: architecture, technology register, code audit and gaps (3 Oct 2026)

**Operator (3 Oct):** "a consolidated build plan and Claude Code prompt that builds from what we've already built… check everything against the existing code… a consolidation of technologies, recommended implementation… all the questions… MCSA the app is like our Amazon… a backend product like Amazon Web Services… the communication and information infrastructure for the medical industry… give me everything you've got."

**This pack has four documents:**
1. **This one:** architecture, technology register, code audit, gaps.
2. `MCSA_Build_Plan_v2.md`: what to build, in order, from the current code.
3. `CLAUDE_CODE_MASTER_PROMPT_v2.md`: the prompt to paste into Claude Code.
4. `MCSA_Open_Questions_v2.md`: every decision waiting on you, in priority order.

---

## Limitations first
- **Code basis.** The current repo on your computer (`build/st5`; ledger to **L87**; `SESSION_STATE.md` dated 2 Oct 09:52 UTC).
  - I read these files directly: 29 of the 30 files in `src/lib/server/` (not `monitor-core.js`) plus the 3 in `ai/`, the key routes, the migrations listing (0001–0023), the configs, `CLAUDE.md`, `OPERATOR_AI_v1.md`, the ASVS map, the honesty report and the proposals.
  - **I did not run the code or the tests.** "Built" means the code and the ledger say so, with the CI runs the ledger cites.
- **Not checked:**
  - unpushed commits after 2 Oct;
  - anything outside the files listed;
  - GitHub CI results after run 36984205762.
- **Not legal, clinical or regulatory advice.** ⟦LAWYER⟧ ⟦CLINICIAN⟧ ⟦REGULATORY⟧ mark what professionals must decide.
- **Confidence:**
  - **High:** the audit table (each line cites a file or ledger entry).
  - **Medium:** the architecture and ordering (judgment).
  - **Low:** commercial uptake of the backbone (no market test yet).

---

## Part 1: The architecture, "Amazon + AWS"

### 1.1 The idea in one picture
```
                       ┌───────────────────────────────────────────────────────┐
 MCSA APP ("Amazon")   │  Men · Grootmen · Moderators · Professionals · Admins  │  ← the first and best customer
                       └───────────────▲───────────────────────────────────────┘
                                       │ uses only documented internal APIs
 ┌─────────────────────────────────────┴─────────────────────────────────────────────────┐
 │  MCSA BACKBONE ("AWS"): health communication and information infrastructure          │
 │                                                                                        │
 │  Trust & identity        Consent & contact        Communication          Information  │
 │  · Pseudonym Service     · Consent Service        · Reach Engine         · Records    │
 │  · Verify Service        · Contact Gate           · Messaging (E2EE)     · Insight    │
 │  · Anonymous Tokens      · Receipts & Ledger      · Bundle Sync          · Directory  │
 │                                                                                        │
 │  Safety & assurance: Audit Chain + Checkpoints · Key Service · Policy/Timelock · AI    │
 │  Assist (sign-off) · Conformance Suite                                                 │
 └─────────────────────────────────────▲─────────────────────────────────────────────────┘
                                       │ later: public API, SDKs, per-tenant keys
                 Clinics · Schemes · NGOs · Other apps · Department of Health (aggregates only)
```

### 1.2 Rules that make it work
1. **The app eats its own cooking.** Every app feature calls a backbone module through an internal API. A tenant later uses the same API. This is how AWS grew out of Amazon *(well known; not fetched)*.
2. **Build it inside the current app now; split it out later.** The modules live in `src/lib/server/backbone/<service>/` behind typed interfaces, each with its **own database store and role** (the existing six-store pattern). Splitting into separate services is a deployment step, not a rewrite (master plan S59; privilege gap P-8).
3. **The man owns his data. MCSA is the switch, not the owner.** Records stay where they were written. The backbone moves **permissions, proofs and messages**.
4. **Privacy is the default, everywhere** (Q94):
   - anonymous by default;
   - pseudonymous to act;
   - identified only by his choice, for clinical care.
5. **The crisis path is never "infrastructure for sale".** It stays human-gated, numbers first, and is never rate-limited for a tenant.

### 1.3 Backbone service catalogue
| # | Service | What it does | Built today? (code evidence) | Phase |
|---|---|---|---|---|
| B1 | **Pseudonym Service** | Gives each man different IDs for each relationship, study or tenant (HMAC-derived), so no one can join datasets | **No.** `audit.log` actor is the raw account ID (`triage.ts:56`, `checkin.ts:29`, `bookings.ts:26`) | Now |
| B2 | **Consent Service** | Grants (who, what, why, how long), `decide()` on every clinical read, no caching of permits | **Partly.** Purpose switches only (`consent-wording.ts`, `identity.ts:63–85`); no grants, no `decide()` | Now |
| B3 | **Contact Gate** | `mayContact()` before any message, on any channel | **No.** `notify()` writes in-app rows only (`notifications.ts`) | Now |
| B4 | **Receipts & Ledger** | ISO/IEC 27560-shaped receipts, hash-chained, with **signed Merkle checkpoints** (RFC 9162 style) | **Partly.** Hash-chained `audit.log` (`0002_audit_chain.sql`); no receipts or checkpoints | Now |
| B5 | **Reach Engine** | One routing engine with a fixed rule per message type, choosing among the rungs; "pending until confirmed" | **Partly.** Encrypted offline queue for consent and check-ins only (`offline-queue.js`, L61); crisis ticket has no retry (F-009, L76) | Now: rungs 0–1. Pilot: rungs 2–5 |
| B6 | **Bundle Sync** | Store-carry-forward model (Bundle Protocol v7, RFC 9171): priority, expiry, end-to-end encryption; QR transfer | **No** | Now (model + QR); pilot (native transports) |
| B7 | **Verify Service** | Verified pros and services as credentials (W3C VC 2.0), revocation via **Bitstring Status List**, periodic re-check, multi-source directory verification | **Partly.** Human verification of experts (`experts.ts`, `/verify`); directory loop with **0 dialled** (honesty report) | Now (internal); pilot (credentials) |
| B8 | **Anonymous Tokens** | Privacy-Pass-style tokens (RFC 9576) for rate limits and anonymous actions; nullifiers for one-response-per-man | **No.** Per-IP in-memory limits (`auth/signup`); `ADDRESS_HEADER` unset (ASVS item 4) | Pilot (needs an audited library) |
| B9 | **Messaging** | E2EE pro-to-pro and care messages (MLS, RFC 9420), filed into the record under practice keys | **No.** DMs exist (`dm.ts`) with the "expert never initiates" rule; not E2EE | Pilot |
| B10 | **Records** | Event-sourced, append-only clinical records with signed amendments, FHIR-shaped (pro spec P16) | **No** (no record objects) | Pilot (demo stub possible) |
| B11 | **Insight** | Trusted research environment, Five Safes, differential privacy, minimum group sizes, re-identification red team, Oblivious HTTP (RFC 9458) | **No.** Analytics store receives network telemetry only (`telemetry/net`) | Pilot |
| B12 | **Key Service** | Crypto v2: versioned envelope, key IDs, associated data, per-purpose keys; later per-man keys, KMS, witnessed key ceremony | **No.** One key, no key ID, no associated data (`crypto.ts`) | Now (v2); pilot (vault, ceremony) |
| B13 | **Policy & Timelock** | Two-person approval (later FROST, RFC 9591); delayed, announced changes to crisis settings | **No** | Now (timelock, app-level two-person); pilot (FROST) |
| B14 | **AI Assist** | AI drafts, code checks, a human signs. Off the crisis path; legal gate | **Partly.** Moderator assistant built and gated (L75: `ai/moderation-assist.ts`, `ai-governance.v0.json`, `ai-boundary` audit) | Now: Verified Consult checker. Pilot: providers |
| B15 | **Conformance Suite** | Our audits packaged as "MCSA Compatible" tests for tenants | **Partly.** 21 audit scripts + STPA + Alloy + ASVS map (L82–L84) | Later |
| B16 | **Billing Rail** | Claim pre-checker, PMB counter, switch-house partner, rejection desk | **No** (payments off) | Pilot |

---

## Part 2: The technology register (everything from the ideation, in one place)
**Status key:**
- **B** = built;
- **P** = partly built;
- **N** = not built;
- **D** = decided not to do.

**Phase key:**
- **Now** = software, no new hardware (your 3 Oct rule);
- **Pilot** = needs a paid service, partner, approval or library;
- **Later** = new hardware or market scale.

| # | Technique (origin) | Use in MCSA | Service | Status | Phase |
|---|---|---|---|---|---|
| T1 | Default-deny isolation (Arc APS) | Six stores, one role each | Core | **B** (`0001_stores.sql`, `store-isolation` audit) | — |
| T2 | Per-record keys plus key IDs (APS L1, L3) | Crypto v2 envelope | B12 | N | Now |
| T3 | Associated data binding (APS L4) | `table:column:row` associated data | B12 | N (`crypto.ts`, no `setAAD`) | Now |
| T4 | Crypto-shredding (APS L2) | Real deletion, backups included | B12 | N, **blocked by the retention ruling** ⟦LAWYER⟧ | Later |
| T5 | Threshold or split keys (APS L5) | 2-of-3 recovery key; witnessed ceremony | B12 | N | Pilot |
| T6 | Post-quantum TLS (APS L6) | Test the live domain; require it | Core | N (not deployed) | At deploy |
| T7 | Confidential computing (APS L7) | In-country AI in an enclave | B14 | N | Later |
| T8 | Name leaks; pseudonymise actors (APS L9, F-010) | HMAC actor on health-revealing events | B1 | N | Now |
| T9 | Signed Merkle checkpoints (Certificate Transparency) | Tamper-evident even against us | B4 | N | Now |
| T10 | Timelock (smart contracts) | Delayed crisis-setting changes | B13 | N | Now |
| T11 | Threshold signatures (FROST) | Two-person approval enforced by cryptography | B13 | N | Pilot |
| T12 | Capability tokens (UCAN, macaroons) | Grants as signed, narrowing tokens | B2 | N | Pilot |
| T13 | Pairwise identifiers (peer DIDs, stealth addresses) | A different ID per relationship | B1 | N | Now |
| T14 | Verifiable credentials plus status list (W3C, 15 May 2025) | Pro and service credentials, revocation | B7 | N | Pilot |
| T15 | Selective disclosure (SD-JWT, RFC 9901) | "6 sessions with a verified pro", no diagnosis | B7 | N | Pilot |
| T16 | Zero-knowledge age proof (Google longfellow-zk) | Replace the 18+ checkbox | B7 | N | Later (needs SA ID wallets) |
| T17 | Reproducible builds plus signed provenance | Prove deploy = audited code | Core | **P** (SLSA L1 unsigned, L86) | Pilot (signing is a privacy decision) |
| T18 | Invariant and fuzz testing (smart-contract practice) | Crisis-ticket invariants | Core | **B** (fast-check L80, Alloy L83, Stryker L85) | — |
| T19 | Circuit breaker | AI kill switch | B14 | **B** (`AI_MODE=off` default, L75) | — |
| T20 | Idempotency or nonce (crypto transactions) | No duplicate tickets on retry | B5 | N (F-009 brief L76, Option A) | Now ⟦approval⟧ |
| T21 | Event sourcing (ledger state replay) | Records rebuilt from signed events | B10 | N | Pilot |
| T22 | Light-client proofs (Bitcoin SPV) | Verify a receipt or consent offline with a small proof | B4 | N | Pilot |
| T23 | Oracles, multi-source attestation | Directory "verified" only when sources agree plus a human dial | B7 | P (dial loop exists, n = 0) | Now |
| T24 | Content addressing | Hash-named assets; cheap caching | Core | P (service-worker cache) | Now |
| T25 | Hierarchical key derivation (wallets) | Org → practice → man → record keys | B12 | N | Pilot |
| T26 | Double-entry plus daily reconciliation (finance) | Referral sent equals received; tickets raised equals claimed | B5/B10 | N | Now |
| T27 | Tokenisation (card industry) | Identifiers as tokens; only the vault maps back | B1 | N | Now |
| T28 | Payment tracking ("where's my transfer") | "Where's my referral?" | B5 | N | Pilot |
| T29 | Open-banking-style consent | The Permission Layer | B2 | N | Now |
| T30 | Privacy Pass anonymous tokens (RFC 9576) | Rate limits without IP; fixes the township shared-address problem | B8 | N | Pilot |
| T31 | Semaphore-style proofs plus nullifiers | One anonymous answer per man | B8 | N | Pilot |
| T32 | Group signatures with an opener | Anonymity with accountability | B8 | N | Later |
| T33 | Ring signatures | Blind peer review | B9 | N | Later |
| T34 | Viewing keys (Zcash) | Scoped auditor or regulator read keys | B12 | N | Pilot |
| T35 | Private proofs of innocence (Railgun) | Prove "not banned", "not revoked", "no withdrawn consents" without identity | B8 | N | Later |
| T36 | Privacy by default, not optional (Monero lesson) | Anonymous modes look like normal use | Design rule | — | Now |
| T37 | Shield and unshield boundary leaks | No automatic anonymous-to-identified linking | Design rule | — | Now |
| T38 | Re-identification red team (Monero traceability study) | Test before any data release | B11 | N | Pilot |
| T39 | Differential privacy plus minimum group sizes | Safe published numbers | B11 | N | Pilot |
| T40 | Five Safes trusted research environment | Researchers never get rows | B11 | N | Pilot |
| T41 | Per-study pseudonyms | Studies can't be joined | B1 | N | Now (with B1) |
| T42 | Oblivious HTTP (RFC 9458) | Analytics, research and the concern channel can't be linked to IP | B11 | N | Pilot (relay partner) |
| T43 | Amnesic sessions (Tails) | "Leave no trace" mode on shared phones | App | N | Now |
| T44 | Quick exit, neutral identity | Shared-phone safety (G3 pending) | App | N | Now ⟦G3 decision⟧ |
| T45 | Duress PIN | Coercive control | App | N | Explore ⟦CLINICIAN⟧⟦LAWYER⟧ |
| T46 | Self-authenticating names (onion services) | Signed official links and QR codes | B7 | N (WP-7 official channels not built) | Now |
| T47 | Anonymous, fake-proof reviews (market escrow) | Services and directory only, not pros ⟦LAWYER⟧ | B8 | N | Pilot |
| T48 | Disappearing messages | Man-to-man DMs only | B9 | N | Pilot |
| T49 | Breached-password check (NIST 800-63B) | Sign-up and passphrase change | Core | N (`identity.ts:37`, length ≥ 8 only) | Now |
| T50 | Code names (SecureDrop) | Anonymous concern channel | B8 | N | Pilot |
| T51 | Threat-intelligence monitoring | Leaked credentials, fake "MCSA" | Ops | N | After launch |
| T52 | Surface vs deep split | Indexable help page; `noindex` everything private | App | N (no `robots.txt` or `noindex` in `src` or `static`) | Now |
| T53 | Safe URLs | No sensitive words in links (browser history) | App | Unchecked (audit U26) | Now |
| T54 | Signed, expiring links | Exports and credential files | Core | Unconfirmed | Now |
| T55 | Live query of authoritative registers | HPCSA/SACSSP at verification time | B7 | P (human `/verify`) | Now |
| T56 | Bundle Protocol store-carry-forward | All offline sync | B6 | N | Now (model) |
| T57 | QR-code transfer | Content-free help or receipt phone-to-phone | B6 | N | Now |
| T58 | Wi-Fi Aware / Nearby / Bluetooth mesh | Rung 5 relay (native Android shell) | B5 | N | Pilot |
| T59 | Babel / OLSRv2 / BATMAN community mesh | Clinic or township Wi-Fi meshes | B5 | N | Later (hardware) |
| T60 | LoRa (Meshtastic) | Community help beacons | B5 | N | Later (hardware) |
| T61 | Reverse-billed data (Datafree) | Rung 2: zero-data app | B5 | N | Pilot (partner) |
| T62 | Please Call Me plus callback line | Rung 3: zero airtime | B5 | N | Pilot (staffing) |
| T63 | USSD/SMS menu (proposal E6) | Rung 4: content-free only | B5 | N (proposal `help-without-speech.md`) | Pilot (paid provider) |
| T64 | MLS group E2EE (RFC 9420) | Pro-to-pro and care messaging | B9 | N | Pilot |
| T65 | Conflict-free merging (CRDTs) | Offline posts and notes | B6 | N | Pilot |
| T66 | Payment-trail hiding (relayers) | No channel forces a payment trail linking him to MCSA | Design rule | — | Now |
| T67 | Separate view and act keys | Read-only vs action credentials | B12 | N | Now |
| T68 | What-you-see-is-what-you-sign | Every approval shows exactly what happens | App | P (consent wording is versioned) | Now |
| T69 | Look-alike handle blocking (Unicode UTS #39) | Anti-impersonation for staff handles | Core | N | Now |
| T70 | Blockchain itself | — | — | **D: not used** (recommended; your answer pending, Q-list) | — |

---

## Part 3: Audit of the current code against the ideation
### 3.1 Already built, so don't rebuild (evidence)
- **Safety and testing:**
  - F-001 fixed (L58);
  - 20/20 deliberate faults caught (L68);
  - STPA (L82);
  - Alloy formal model (L83);
  - fast-check model tests (L80);
  - Stryker mutation testing with a ratchet (L85);
  - interaction latency 160 ms (L87).
- **Network:** slow and bad-network tests with a sourced harsh profile (L71, L78); encrypted offline queue for consent and check-ins (L61).
- **Security:**
  - staff passkeys (L74, migration 0022);
  - TOTP MFA;
  - CSP (L63);
  - pinned CI, SBOM (L73), SLSA L1 provenance and Scorecard (L86);
  - devalue HIGH fixed (L81);
  - ASVS 5.0 map with 272 rows (L84);
  - live database-grant audit (L69);
  - backup and restore drill (L65).
- **AI:** moderator assistant behind a legal gate (L75, migration 0023, `ai-boundary` audit, `AI_MODE=off`).
- **Crisis:**
  - claim leases (L53);
  - signed clinical-rules gate (L54);
  - numbers first;
  - Tier-1 broadcast with timeout fallback;
  - "I'm not safe" waits for the sign-in check (L67).
- **CI:** five browsers over HTTPS (L77, L79).

### 3.2 Not built, but the ideation depends on it
| Item | Evidence | Plan unit |
|---|---|---|
| F-008: distress posts lead nowhere | Proposal `docs/proposals/distress-review-outcomes.md` (STOP); no outcome code in `review/` | P1-02 |
| F-009: lost "I'm not safe" ticket | Proposal `crisis-ticket-retry.md` (STOP, L76); `wire.js` "fire-and-forget" | P1-01 |
| F-010: audit actor reveals health state | `triage.ts:56` `auditEvent(opts.raisedBy…,'ticket.created')`; `checkin.ts:29` | P1-03 |
| **F-011: a claimed ticket has no channel to the man** | `dm.ts:68–70` "staff_never_initiates"; no ticket thread | P2-06 |
| No idle timeout | `auth.ts:12` `SESSION_TTL_MS` 12 h only; ASVS item 5 says "operator decision" | P1-05 (**you decided 15 min / 1 h on 3 Oct**) |
| Decrypted ticket view cacheable | ASVS item 9; no `no-store` in `expert/` or `review/` | P1-04 |
| One key, no key ID, no associated data | `crypto.ts` | P1-10 |
| Recovery code bypasses staff second factor | ASVS item 1, `identity.ts:153–156` (H5 kept) | Q-list |
| Session-only security changes | ASVS item 2 | P1-06 |
| Rate limits blind behind proxy | ASVS item 4; `ADDRESS_HEADER` absent | P1-07 |
| No breached-password check | `identity.ts:37` length only | P1-08 |
| No `robots.txt` or `noindex` | none in `src` or `static` | P1-09 |
| Permission Layer, Contact Gate, receipts | no `decide`, `mayContact` or receipts | P2-02 to P2-04 |
| Not deployed; no public URL | Honesty report §7 | Ops (you) |
| **7 crisis numbers never dialled by a human** | Honesty report item 3 | Ops (you), §12.4 |
| Directory: 0 verified entries | Honesty report M3 row | Ops (you) |
| Setswana and Afrikaans: 0 strings | `SESSION_STATE.md` | Translators |
| AI accuracy not measured | L75 "NOT MEASURED YET" | Your spend approval |

### 3.3 Discrepancies found
1. **Decisions made in this chat never reached the repo.** For example, ASVS item 5 still calls the idle timeout an operator decision, although you decided it on 3 Oct. **Fix:** an operator decisions file (the master prompt creates it from your answers).
2. **`SESSION_STATE.md` mixes current and 23 Sep text**, e.g. "Submission is 23 Sep" in the §12.4 list. Stale state misleads future sessions. **Fix:** P0-03 (doc hygiene).
3. **My Master Build Plan v1 was written against the old snapshot.** Units S4, S5, S13, S49 (partly), S44 (partly), S51 (partly), S70 and others are already built. **v2 replaces it.**
4. **`SESSION_SECRET` is validated but never used** (ASVS "found while mapping"). Small, but auditors notice.
5. **Production upload cap is 1 MB, while the code says 5 MB** (ASVS map). Make them agree.

---

## Part 4: Gaps in our thinking (everything I've got)
1. **Legal structure for the backbone.** Selling infrastructure to clinics and schemes makes MCSA an **operator** (POPIA s21) for each tenant, possibly a **responsible party** too.
   - Cross-organisation linking of identifiers may need the Information Regulator's **prior authorisation** (POPIA s57(1)(a)) ⟦LAWYER⟧.
   - Likely needed: a **separate entity or data trust** for the backbone (intelligence strategy Q46).
2. **Who runs 24/7 human operations?** The roster simulation shows 243.7 s expected time-to-human (221.0 s with the proposed roster), worse for English-speaking men (L25). No staffing model, cost or rota exists. **This is the biggest operational hole.** Infrastructure can't fix an empty rota.
3. **No named clinician.** Every crisis threshold, wording and lexicon entry is unsigned. It blocks real users, the clinical safety case, and the "Team" criterion.
4. **Hosting and data residency.** Fly.io's `jnb` region is in Johannesburg *(not fetched)*, but Fly is a foreign company, so it needs an s21 operator agreement ⟦LAWYER⟧.
   - A single region means no in-country failover.
   - The backbone needs stated recovery targets (RPO/RTO) and an SLA.
5. **A developer platform is missing from the plan.** An "AWS" needs:
   - a public API gateway;
   - versioned APIs;
   - a **sandbox with synthetic data**;
   - SDKs;
   - API keys per tenant;
   - a status page;
   - an SLA;
   - a conformance badge.
   
   These are phased in Plan v2 (Phase 5).
6. **Integration with existing practice software.** We haven't mapped SA's practice-management and EHR vendors, or how they'd connect (FHIR, existing switch formats). Without this, the backbone has no customers.
7. **The identity bridge.** National systems (HPRS) use the SA ID; we're pseudonymous. We need a **man-controlled bridge**: link only when he chooses, for a stated purpose, with a receipt, and with prior authorisation where required.
8. **Pricing and business model for the backbone:**
   - per-tenant subscription, never per referral (HPCSA);
   - who pays for data-free reach;
   - free use for NGOs?
9. **Abuse of anonymity.** It must be accountable: anonymous tokens with revocation, an opener process, and minimum group sizes.
10. **Minors.** `AGE_POLICY=18_PLUS` is an attestation only; anonymous modes make it weaker. ZK age proofs are later; for now, rely on clear reporting and removal.
11. **Key-person and machine risk.** One builder, one 7.6 GB-RAM laptop, a private repo with limited CI minutes. A second machine is in the TIA budget, and CI matrix economics need a decision.
12. **Evidence for judges and funders:**
    - **zero real users, zero dialled numbers, unmeasured AI accuracy.**
    - Even a 10-man usability test and 7 dialled numbers change the story more than any new feature.
13. **Change control for crisis settings.** Already signed rules (L54); add a timelock and two-person approval (P1-11).
14. **Incident and breach response for tenants.** Today's breach runbook covers MCSA only. Tenants need breach-notification flows (POPIA s22) through the backbone.
15. **Accessibility of the new privacy features.** Quick exit, leave-no-trace and permission cards must work with screen readers, voice and switch control, in all five languages.
16. **Measurement plan.** Nothing records time-to-human, "may we help" acceptance or referral completion in a privacy-safe way. **Without it, we can't prove impact.** That's Insight (B11), plus a measurement plan ⟦CLINICIAN⟧⟦LAWYER⟧.

---

## Part 5: How it serves the competition and the long game
- **Competition (Stage 3, "Final presentations"):**
  - show the app working;
  - show **three backbone primitives** live: Consent and Contact Gate, Receipts with checkpoints, Reach (retry plus offline);
  - one slide of the service catalogue.
- **The tie-break order** (Innovation, then Clinical Utility, then Scalability) matches this story: novel consent-and-reach infrastructure, useful to pros, built to be the national layer.
- **Long game:** each backbone service becomes a product line. The app stays the flagship customer, which keeps the backbone honest.

## Sources
- Repo files as cited (`build/st5`, ledger L53–L87).
- Project docs: Permission Layer spec, Staff Privilege lessons, APS lessons, Intelligence Strategy, Platform Brainstorm, Master Build Plan v1, the T&Cs verified doc.
- Standards cited in this session: RFC 9162, 9171, 9420, 9458, 9576, 9591, 9901; W3C VC 2.0 family (15 May 2025); NIST SP 800-63B.
