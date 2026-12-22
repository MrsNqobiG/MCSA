# MCSA build plan v2: from the current code (ledger L87) to app + backbone (3 Oct 2026)

**Replaces:** `MCSA_Master_Build_Plan_v1.md`, which was written against the old snapshot.
**Read with:** `MCSA_Consolidation_v1.md` (service catalogue B1–B16, register T1–T70, audit).

## Limitations first
- **Units are ordered by dependency and safety, not dated.** There's no measured build speed and no shortlist date.
- **"Gate" means the unit can't merge (or can't go live) until that person or decision exists.** Under the existing practice, code may still be built with UNSIGNED config.
- **Hardware rule (3 Oct):** nothing here needs new hardware. Paid services and partners are marked **⟦§12.2⟧**; new libraries are marked **⟦§12.3⟧**.
- **Confidence:** high on dependencies, medium on the demo cut-line.

## Rules for every unit (from CLAUDE.md §6, unchanged)
- One unit per loop and PR: SPEC → RED tests → BUILD → SELF-AUDIT → LEDGER with a `GUARD:` line.
- Structural changes travel alone.
- **CLAUDE.md §2 [LOCKED] and §12 stop points override this plan.**
- Backbone code lives in `src/lib/server/backbone/<service>/` with a typed interface. App code calls the interface, never the tables.
- New stores follow the existing pattern: own schema, own role, `store-isolation` and `db-grants` audits extended.

---

## Phase 0: unblock (yours, not code)
| ID | Action | Why |
|---|---|---|
| P0-01 | Answer the **Tier 1 questions** in `MCSA_Open_Questions_v2.md` | Several units are waiting on them |
| P0-02 | **Merge `main`** to the last green commit (`8c95a56` or later); decide the CI matrix (Q-list) | The builder can't push to `main` |
| P0-03 | Let Claude Code write **`operator/OPERATOR_DECISIONS_2026-10-03.md`** from your answers, and refresh `SESSION_STATE.md` | Decisions in chat never reached the repo |
| P0-04 | **Dial the 7 crisis numbers** (§12.4), plus zero-airtime tests (Please Call Me and 0800 on all four networks) | Not one has been dialled |
| P0-05 | Dial the directory's 3 fetched records | Directory n = 0 |
| P0-06 | Approve the **AI evaluation spend** (44 synthetic calls) and have a moderator review the expected answers | Accuracy is unmeasured |
| P0-07 | Email the CSIR (shortlist date, format, rubric, s4.7) | Sets the demo cut-line |

## Phase 1: harden what exists (now; small; high value)
| ID | Unit | Evidence it's needed | Depends on | Gate |
|---|---|---|---|---|
| P1-01 | **F-009 Option A:** in-app retry (6 bounded attempts, consent re-read each time) plus server idempotency (`client_ref uuid UNIQUE`, `ON CONFLICT`); "never shown as sent until confirmed" | L76 brief; `wire.js` fire-and-forget | — | **Your approval** (crisis path) |
| P1-02 | **F-008 distress outcomes** (bring in a professional / waiting / refer / no action with reason; invite stays off) | `docs/proposals/distress-review-outcomes.md` | P1-03 | **Your approval** |
| P1-03 | **F-010 pseudonymise actors** on health-revealing events (HMAC with `AUDIT_PSEUDONYM_KEY`, distinct from the field key); `rights.ts` export still complete | `triage.ts:56`, `checkin.ts:29`, `bookings.ts:26` | — | Event list ⟦LAWYER⟧⟦CLINICIAN⟧ (code can merge marked UNSIGNED) |
| P1-04 | **`Cache-Control: no-store`** on every authenticated response, the decrypted ticket view first | ASVS item 9 | — | — |
| P1-05 | **Staff idle timeout:** 15 min for pros and admins, 1 h for moderators, 12 h overall; sign out everywhere on a role change | `auth.ts:12`; **decided 3 Oct** | — | — |
| P1-06 | **Re-authenticate for security changes** (add a passkey, regenerate recovery codes) | ASVS item 2 | P1-05 | — |
| P1-07 | **Correct client address behind Fly** (`ADDRESS_HEADER`) plus logging of refused staff access and rate-limit hits | ASVS items 4 and 7 | — | — |
| P1-08 | **Breached-passphrase check** at sign-up, recovery and change | `identity.ts:37` | — | Mode: in-country list or range API (Q-list) |
| P1-09 | **Surface/deep split:** `robots.txt`, `noindex` on every private route, one indexable public help page (safe-messaging wording) | none present | — | Help-page wording ⟦CLINICIAN⟧ |
| P1-10 | **Crypto v2 API:** version byte, key ID, associated data `table:column:row`, per-purpose keys (new API only). Then **P1-10b** moves call sites (one module per PR), then **P1-10c** re-encrypts legacy rows and switches legacy off | `crypto.ts` | — | P1-10c: you run it on the live database |
| P1-11 | **Change control for crisis settings:** a timelock (announce → wait → apply, clinical lead alerted) plus app-level two-person approval | L54 signed rules exist | — | Delay length (Q-list) |
| P1-12 | **Signed audit checkpoints:** a periodic Merkle root over `audit.log`, signed with Ed25519, published to a file and the CI results; an inclusion-proof function | `0002_audit_chain.sql` | — | — |
| P1-13 | **Per-item distress logging:** opening an item logs that item, feeding the man's "who has seen my data" | privilege gap P-5 | P1-02, P1-03 | — |
| P1-14 | **Mutation survivors:** passkeys (41%) and MFA (62%) Tier-1 tests | L85 | — | — |
| P1-15 | **Small fixes:** `SESSION_SECRET` (use or remove); upload cap 1 MB vs 5 MB made consistent | ASVS map | — | — |
| P1-16 | **Look-alike handle blocking** for staff and grootman handles (Unicode confusables) | — | — | — |

## Phase 2: backbone core (now; the "AWS" primitives inside the app)
| ID | Unit | Service | Depends on | Gate |
|---|---|---|---|---|
| P2-01 | **Pseudonym Service:** `pseudonym(account, context)`, an HMAC per context (audit, study, tenant, relationship); a token vault for identifiers | B1 | P1-03 | — |
| P2-02 | **`consent` store plus `decide()`**, with a build audit that every clinical read uses it; no permit caching | B2 | P2-01 | — |
| P2-03 | **Contact Gate:** `mayContact()` wrapping `notify()` and any future sender, with an audit that nothing bypasses it; lock-screen content-free test | B3 | P2-02 | — |
| P2-04 | **Receipts:** 27560-shaped, DPV terms, hash-chained, with Merkle inclusion from P1-12; man can download; a verifier | B4 | P1-12, P2-02 | — |
| P2-05 | **Reach Engine v1:** a message-type rule table (urgent gets more rungs, sensitive fewer); rungs 0–1; one "pending / sent / confirmed" state model; **the F-009 retry becomes rung 1 of the engine** | B5 | P1-01, P2-03 | — |
| P2-06 | **"May we help you?" plus F-011 ticket channel:** offer card for tickets he didn't ask for; choices (now / by text / grootman / later / no thanks); refusal record; a ticket thread opens on "yes"; numbers always visible | B3/B5 | P2-03, P2-05, P1-02 | Wording ⟦CLINICIAN⟧; Q-list items |
| P2-07 | **Access requests:** state machine (72 h expiry, 30-day cooldown, approve-less), man's request card, "My permissions" | B2 | P2-02, P2-04, P1-06 | Defaults (Q-list) |
| P2-08 | **Bundle Sync model:** unify `offline-queue.js` into bundles (priority, expiry, E2EE, `client_ref`); add **QR transfer** for content-free help and receipts | B6 | P2-05 | — |
| P2-09 | **Verify Service (internal):** registration re-check scheduler, multi-source directory verification, **signed official links and QR codes** (WP-7) | B7 | — | Official channel details (you) |
| P2-10 | **Leave-no-trace mode plus quick exit** (no history or cache; wipe on exit; works with screen readers) | App | P1-04 | G3 neutral-icon decision |
| P2-11 | **Pre-agreed check-ins** (switches on F-008's "invite"; caring contacts) | B3 | P2-03, P1-02 | Wording ⟦CLINICIAN⟧ |

## Phase 3: pro and moderator value (now; mostly demo-facing)
| ID | Unit | Depends on | Gate |
|---|---|---|---|
| P3-01 | **Pro "Request access" plus shared view plus consent badges** (shows only data the man created himself until records exist; Q-list) | P2-07 | Q-list |
| P3-02 | **Verified Consult checker:** sign-off state machine; grounding check; omissions checklist (Booklet 10 items, medicines named); crisis tripwire to the human path; **runs on synthetic typed transcripts, no AI provider** | P2-02 | Checklist ⟦CLINICIAN⟧ |
| P3-03 | **Pro-to-pro consults:** de-identified by default (blocks names, IDs, phone numbers), identified only through a grant; structured referral form; images stay in the app | P2-02, P2-03 | — |
| P3-04 | **"Where's my referral?" tracking plus daily reconciliation** (sent = received; raised = claimed) | P3-03 | — |
| P3-05 | **Moderator:** request-abuse queue; consent health panel (counts only); sanctions and appeals with clocks | P2-07 | Sanction ladder (Q-list) |
| P3-06 | **Staff-trust screens ST1–ST7** | — | Proposal approval (Q-list) |
| P3-07 | **"Today" hub for pros and moderators**; templates; offline-safe drafts | — | — |

**Competition demo set** (if the shortlist is soon): P1-01, P1-02, P1-04, P1-05, P1-12, P2-02, P2-03, P2-04, P2-06, P2-07, P3-01, P3-02, P2-10. Rehearse on a real low-end phone (S36 hardware item: do you own one?).

## Phase 4: pilot (needs partners, services, libraries or people)
| ID | Unit | Gate |
|---|---|---|
| P4-01 | Anonymous tokens (Privacy Pass-style) replace per-IP limits; nullifier for one-response research | ⟦§12.3⟧ audited library |
| P4-02 | Oblivious HTTP for analytics, research and the concern channel | ⟦§12.2⟧ relay partner |
| P4-03 | Insight: trusted research environment, differential privacy, minimum group sizes, re-identification red team, measurement plan | ⟦§12.3⟧ OpenDP (Python job); ethics ⟦LAWYER⟧ |
| P4-04 | Records (event-sourced, FHIR-shaped, P16 core) | Custody ⟦LAWYER⟧ |
| P4-05 | Consultations: real timestamps, walk-in queue, audio and video calls | ⟦§12.2⟧ call relay (TURN); captions ⟦LAWYER⟧ |
| P4-06 | Verified Consult providers: in-country speech-to-text; summariser | s72 gate ⟦LAWYER⟧ |
| P4-07 | MLS messaging for pros and care threads | ⟦§12.3⟧ |
| P4-08 | Credentials plus Bitstring Status List; SD-JWT proofs | ⟦§12.3⟧ |
| P4-09 | Key vault plus witnessed 2-of-3 ceremony; break-glass; FROST two-person signing | ⟦§12.2⟧⟦§12.3⟧ |
| P4-10 | Reach rungs 2–4: data-free partner, Please Call Me callback line, USSD/SMS (content-free) | ⟦§12.2⟧; staffing |
| P4-11 | Native Android shell plus Wi-Fi Aware / Nearby relay (rung 5); CRDT sync | ⟦§12.3⟧ |
| P4-12 | Billing rail: claim pre-checker, PMB counter, switch partner, rejection desk with AI drafts | Payments decision; ⟦§12.2⟧ |
| P4-13 | Grootman (bigbro proposal), Indaba, avatar builder, stickers, Setswana and Afrikaans strings | §12.6; illustrators; translators |
| P4-14 | Anonymous concern channel (code names); anonymous verified reviews (services only) | ⟦LAWYER⟧ |
| P4-15 | Deployment, post-quantum TLS check, signed provenance (SLSA L2) | §12.2; Sigstore privacy decision |

## Phase 5: backbone productisation (later)
| ID | Unit |
|---|---|
| P5-01 | Tenant model (per-tenant keys, receipt chains, isolation tests) |
| P5-02 | Public API gateway, versioning, per-tenant keys, rate limits that never touch the crisis path |
| P5-03 | Developer portal, **sandbox with synthetic data**, SDKs, status page, SLA |
| P5-04 | Conformance suite ("MCSA Compatible"), from the existing audits plus STPA and Alloy |
| P5-05 | FHIR exports (Consent, Bulk Data), IHE-style document sharing *(profiles to be researched)* |
| P5-06 | Split services so no single process holds all store credentials |
| P5-07 | Community meshes and LoRa beacons (hardware), with partners |

## Unit count
- Phase 0: 7
- Phase 1: 16 (P1-10 has two follow-ons, P1-10b and P1-10c)
- Phase 2: 11
- Phase 3: 7
- Phase 4: 15
- Phase 5: 7
- **Total: 63 IDs, plus 2 follow-ons**
