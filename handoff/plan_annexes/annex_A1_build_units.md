# Annex A1: findings returned by a review agent on 7 Nov 2026

> Saved verbatim from the agent's reply (the agent could not write files itself). Agent output is model-written; source quotes inside it are from the pack's documents.

I couldn't write `/home/claude/plan/findings_A1_build_units.md`: this agent session is blocked from creating report files. I created the folder `/home/claude/plan/`, but it is empty. The full inventory is in the Appendix below, ready to save to that path as it stands. Because there is no file, this reply runs well over 1,200 words: the full NOT COVERED list alone has 218 entries.

## Limits
- **Read in full:** START, AMENDMENT_01, Build Plan v2, Master Prompt v2 (all 891 lines), Master Plan v1 (all 854 lines), Fix Register, Consolidation, Master Build Plan v1, the Data Self-Defence spec (40 lines), and the PreMortem's register tables and "ten to do first".
- **Skimmed (grep and targeted reads):**
  - Revision Register: the summary, W1.0, the A1 refuted list, the DDIL block, and every hit for "not built", "held", "refuted", "DG" and "18 units".
  - Canonical decisions: lines 809–810 and 893–990 only.
  - DDIL D3–D4, the Offline Demo Plan unit table, the emergency-target rows, and the Screens List and both prompts (grep only).
- **Not read:** the code, the Better Man spec, the Permission Layer, Pro, Moderator and Grootman specs, the Security Hardening brief itself (I took WP-1 to WP-8 from Master Build Plan v1 and register A1-23), and the Ecosystem Audit Plan. Statuses below are what the documents record; I checked nothing against the code.
- **How I scored coverage:**
  - START points to Master Plan **§2.2 (Step 2), §2.5 (Step 3) and §2.3 (Step 6) only**.
  - **Neither START nor AMENDMENT mentions Build Plan v2 or Master Prompt v2 at all** (grep: no hits). Master Plan §2.9 says both "stay in use with the verified fixes".
  - Master Plan appearing in START's precedence list is a ranking rule, so I did not count it as coverage.
- **Confidence:**
  - High that every ID in Build Plan v2 (63 units plus 2 follow-ons) and Master Prompt v2 §K (61 units) is in the inventory.
  - Medium on how I split the Master Plan's prose into items, and on PARTIAL calls, which are judgement.
  - Low wherever a row says "unclear".

## (1) Counts
Items from the plans: **366 rows**. Separately, 18 more items start in START or AMENDMENT themselves, and all 18 are COVERED.

| Status | Count |
|---|---|
| COVERED | 19 |
| COVERED-PARTIAL (part named, or the screen only via the Step 5 scope) | 33 |
| COVERED-VIA-MASTER-PLAN | 47 |
| **NOT COVERED** | **218** |
| Superseded or do-not-build | 30 |
| Done or built (as recorded) | 10 |
| Held, unconfirmed, or "proposed, not approved" | 9 |

Of the 218 NOT COVERED items:
- 20 are Build Plan v2 Phase 4–5 pilot or later units.
- About 45 are document-update or operator/outside-person items.
- The rest are near-term code, test or CI work.

## (2) NOT COVERED items (ID, a few words, source)

**Master Plan §2.4, security (START never points to this section):**
- WP-2: refuse known test secrets in production (MBP1 S11)
- WP-5 / P1-10c: re-encrypt legacy rows, then switch legacy reading off (BP2 L44)
- WP-6: no notification reveals a pending crisis state (MBP1 S7)
- WP-7: `/official` page and signed links (MBP1 S19)
- WP-8: `limits.md` and `key-rotation.md` (MP L132)
- Gated item 2 / P4-09: key vault and 2-of-3 recovery (BP2 L91)
- Gated item 3: post-quantum TLS check on the host
- Gated item 4: branch protection and CODEOWNERS
- A2-14: read-only monitor view, migration 0024 (MP L135)
- B-37: staff passkeys required, plus step-up (L136)
- H5 mitigations: single-use codes, alert, logged reason (L136; PM D2)
- B-60: regenerating recovery codes should end sessions (L137)
- C-31: Interaction Rules code holes, including men's DMs to experts (L138; §11.w2 #6)
- C-19: `/verify` admin-only (L139)

**Master Plan §2.6–§2.7, offline demo and competition demo:**
- Offline Demo Plan U3 write-endpoint inventory; U4 posts queued offline; U5 other queueable writes; U7 last-seen data offline; U9 manifest and neutral icon; U10 offline sweep on all five browser profiles; U11 USB rehearsal; U12 demo script v2
- Merge the Offline Demo Plan into Showcase Readiness (MP L158)
- One perfect path per role (A1-14, L161)
- G1-46: cut the demo script to about 6 minutes (it runs 9 min 45 s)
- G1-50 / G1-54: list the false lines in the honesty report

**Master Plan §2.9–§2.10, §3, documents:**
- §2.9: a new reviewed build-order document
- §2.10: document-update groups A1, A2, B, C, D (including Design System v2), E, F1 and F2
- The operator-words items
- CLAUDE.md changes other than the visual bullet (A1-29, -30, -33, -35, -37, -32, -34, and the 31 Oct crisis-number text)

**Master Plan §4, toolchain:**
- B-25: SBOM including dev dependencies
- A1-40: Node ≥ 22.20 and a pinned Dockerfile
- C-44: 48 px touch-target audit
- C-43: one journey per role with the tour declined, plus Help reachability from every tour stop
- Choosing a host

**Master Plan §5–§7, safety, roles, design:**
- Held anger and harm-at-home posts routed to the moderator queue (L361; MP makes this a precondition of §2.2 #10)
- Worried-flag routing (C-32)
- Ticket closing and outcome (B-20 and related)
- Gameday "claimed, then silent" and "database restart" (A2-18)
- Ask-first notice and care thread (A1-13)
- USSD layer (B-53, B-55)
- Research-output disclosure checks (B-50)
- Account deletion and download, ruled 31 Oct (C-67)
- ST1–ST7 (A1-50)
- Public page for the people who love him (B12)
- Native-speaker recordings (B-08)
- SASL video (D-20)
- Translators and word lists

**Master Plan §11–§12, open items Claude owns and business work:**
- Re-draft #40, which includes the moderator distress-queue runbook and **code fixes A2-15 to -17**
- Re-draft #41: STPA rows for the missing alert and duplicate tickets (B-58; the UCA-21 row Master Prompt v2 P1-28 asks for)
- Re-drafts #42 and #46
- E-32: `ci-cancel-stuck` cancels other branches' runs
- E-DOC fresh verifiers
- #45: record the 3–4 Oct decisions in canonical "Also in force"
- §11.w2 #23: website "Help one tap" claim not checked against the build
- Competition and funding document fixes
- **G2-17:** a correction notice types two emergency numbers (safety)
- **G2-21:** MOI needs a DRAFT, not-legal-advice header (safety)
- G1-26 / G2-20 pilot-gate wording
- The remaining §12 business documents
- **G1-57 non-AI research console** (canon 31 Oct: build it)
- **Off-app research-topic AI demo** (canon 31 Oct)
- A quote for pilot on-call cover

**Build Plan v2:**
- Operator items: P0-02 merge main; P0-03 decisions file and SESSION_STATE (never written, register A1-12); P0-04 and P0-05 dialling; P0-07 CSIR email
- **P1-02 F-008 distress outcomes** (approved, not built, named nowhere in the handoff)
- P1-04 no-store; P1-05 idle timeout; P1-06 re-authentication; P1-07 `ADDRESS_HEADER`; P1-08 breached passphrases; P1-09 robots.txt and noindex; P1-11 change-control timelock; P1-12 signed audit checkpoints; P1-14 mutation survivors; P1-15 `SESSION_SECRET` and upload cap; P1-16 look-alike handles
- P2-01 to P2-04, P2-06 to P2-09
- P3-01 to P3-07
- P4-01 to P4-12 and P4-14
- P5-01 to P5-07
- The backbone-boundary rule and audit

**Master Prompt v2:**
- §1.4 SESSION_STATE refresh
- P1-19 TypeScript 7; P1-20 SECURITY.md and VDP
- §N: soften "Nothing you agree to here can be used against you"
- P2-00 F-011 ticket thread; P2-14; P2-15; P2-17; P2-18; P2-19
- P3-08; P3-09; Q93 intended-use statement and SAHPRA items; P3-12; P3-13
- P2-25; P2-27; P2-28; P2-30; P2-31; P4-16; the §P Data-Lifecycle note
- P1-22 R9 audits; R11 per-feature rule; P2-36
- P1-25 hidden text; P1-26 `ai-boundary`; P2-40; P0-08 proof pack
- P2-41; P2-42; P1-29 card text route; P2-43; P2-46
- P0-11; P1-32 research flags; P3-14
- P1-33; P2-47; P2-48; P1-34 s23 export; P2-49
- P0-12; P0-09; P1-30 daily number watch
- §L access reviews; R10 single transport module; Rail; IPN
- §N push; §N language reviewers; §W `gbv.v0.json` banner
- Q94 Orca/TalkBack testing; Q83; Q45/Q53/Q79/Q95 drafts

**Fix Register:**
- Remaining sweeps (F2/F4/F10/F11 in newer documents, F9, F14, F5)
- F3 TIA v4 avatar line; F8 track wording
- Committing the pointer files (whether they were ever committed is unclear)
- The "Supervised weekly" line in `Phone.svelte`

**Consolidation:**
- B1–B16 (they follow their mapped units) and the mapped T-rows
- **T-rows with no plan unit anywhere:** T24 content addressing; T53 safe URLs; T54 signed expiring links; T67 separate view/act keys; T12, T22, T25, T34, T48 (pilot); T7, T16, T32, T33, T35 (later)
- §3.3 items; §4 gaps #15 (accessibility of privacy features), #4 (RPO/RTO) and the strategic gaps

**DDIL:**
- DG2 / U4 two-tab flush (Step 8 target T6 measures duplicates but no step fixes them)
- DG4 / U8 design note
- U7 REA audit

**Master Build Plan v1 units no later plan carries:**
- S3 CI trust; S21 voice navigation; S22 dictation
- S37 "no verifying a pro you recruited"; S38 two-person approvals
- S39 joiner/mover/leaver process; S42 POPIA requests queue
- S44 branch coverage; S46 foreign-key indexes and migration tests; S47 data quality
- S56 Postgres 18 and PITR tests; S60 `npm audit` cookie finding
- S74 Indaba webinars; S75 sign-up latency under a rush
- Audit track U1–U32; human track H1–H7

**Revision Register:** A1-33 parenthetical wording.

## (3) Contradictions
1. **The Master Plan's header and body disagree.** The header records the 31 Oct rulings:
   - police and ambulance lines checked at their official source instead of test-dialled;
   - distress queue = on-call rota + staff moderators (exposure limits) + admin logged break-glass;
   - H5 stands;
   - AWS staging allowed.

   The body (§0.1, §0.4, §2.2 #10, §10, §11.1 #1–3, §11.w2 #25–26, the §12.3 pilot gate) still treats all of these as held or open. **START Step 2 sends Claude Code to §2.2 #10, whose target "on-call professional rota only" is stale.** The register also still holds A1-06 and A2-08.
2. **Police and ambulance lines:** canonical line 61 and the Master Plan's pilot gate ("every line dialled") conflict with the canonical 31 Oct ruling (line 899). Master Prompt v2 also contradicts itself: Q8 "dials all 7" against P0-09 "never dial [the police and ambulance lines]" (digits removed by Claude, 7 Nov). START says nothing on dialling.
3. **Staff recovery:** Master Prompt v2 Q14 / P1-18 ("require the second factor") against canonical 31 Oct "H5 stands" (line 901). Register A1-44 still says "Q14, not yet built".
4. **Deployment:** START says "Never deploy". Canonical 31 Oct gives a §12.2 yes for AWS staging only. AMENDMENT §4b's demo is "synthetic staging only". Master Prompt v2 §N says Fly was lifted 23 Sep, and Master Plan §11.w2 #25 asks whether deployment is authorised at all.
5. **Build order:**
   - Master Prompt v2 §2 says Build Plan v2 Phase 1 → 2 → 3, with the demo set first (Q15).
   - Canonical 29 Oct says crisis path first, then the Tier 2 backend.
   - START puts tooling (Step 1) before the crisis path, and the front-end refresh (Step 5) before Tier 2 (Step 6).
   - Master Plan §2.9 keeps Master Prompt v2 and Build Plan v2 "in use", but START never names them, so their units outside Master Plan §2 have no route.
6. **Order risk:** Master Build Plan v1 §3 says WP-1 pseudonymisation must land before per-item logging and F-008, because audit rows can't be rewritten. START has per-item logging in Step 2 (§2.2 #11) and keyed log ids in Step 3b (D4). Data self-defence D3 needs the lawyer's retention ruling; START Step 3b says only "after the operator confirms" (Master Build Plan v1 S57 said "DO NOT BUILD" until that ruling).
7. **Encryption format:** Master Prompt v2 P1-10 (`0x02||keyId…`) against WP-3 and data self-defence D1 (the MCS2 marker). The Master Plan resolves this in favour of MCS2, but Master Prompt v2 was never updated.
8. **F-009:** Build Plan v2 P1-01 and Master Prompt v2 Q4 say Option A; the canonical 17 Oct decision is A+B.
9. **Distress queue:** four versions exist: Master Prompt v2 Q10, Master Prompt v2 P1-31, Master Plan A1-09, and canonical 31 Oct.
10. **Staff alerting:**
    - Master Prompt v2 P1-28 has four layers, including a voice call.
    - 17 Oct narrowed it to push and SMS.
    - Canonical 31 Oct says push, then SMS, then escalation, with no voice call.
    - Master Plan §5 (L314) still asks whether the voice call stands.
11. **Caps:**
    - Grootman: Q66 "3", then A1-49 "OPEN, config empty", then canonical 31 Oct "3, configurable".
    - "Ask an expert": Master Plan §6 says OPEN; canonical 31 Oct sets 3.
12. **Research console and off-app research AI:** AMENDMENT §3 says both are covered by the Master Plan and "listed again in §4". Neither is in AMENDMENT §4, and the Master Plan has G1-57 only as a proposal.
13. **Smaller conflicts:**
    - Moderators: Q62 "paid core plus volunteers" against C-15 "two paid tiers".
    - Track: Q2 "Track 3" against Fix Register F8 "blocked" against canonical 31 Oct "both, emphasise Track 3".
    - The 29 Sep dependencies: the Master Plan says "operator to confirm"; canonical 31 Oct says confirmed.
    - Screen counts: 523 (Fix Register), 524 (Master Plan), 612 (START).
14. **ID collisions:**
    - U: Offline Demo Plan U0–U12, DDIL U1–U9 (the Fix Register says "U1–U8 approved"), Feature Walkthrough U1–U18, Ecosystem audit U0–U32.
    - T: Consolidation T1–T70 against emergency targets T1–T8.
    - S: Master Build Plan v1 S1–S75 against AMENDMENT S1–S6.
    - D: data self-defence D1–D8 against D-xx change IDs.
    - H: Master Build Plan v1 H1–H7, emergency targets H1–H4, the H5 recovery decision and Hospitality H1–H17.
    - B: Consolidation B1–B16, B-xx change IDs and the Backend spec's B1–B12.

---

## Appendix: full inventory (content for `/home/claude/plan/findings_A1_build_units.md`)

**Legend:**
- **Cov:** COVERED · COVERED-PARTIAL · COVERED-VIA-MASTER-PLAN (shortened to CVMP in some notes) · NOT COVERED · SUPERSEDED · DONE · HELD.
- **Kind tag:** [code] [test] [CI] [doc] [ops] (operator or outside person) [demo] [rule].
- **Sources:** START; AM = AMENDMENT_01; BP2 = Build Plan v2; MPr2 = Master Prompt v2; MP = Master Plan v1; FR = Fix Register; CON = Consolidation; MBP1 = Master Build Plan v1; RR = Revision Register; DSD = Data Self-Defence spec; PM = PreMortem; canon = canonical decisions; DDIL = Research Programme D3–D4; ODP = Offline Demo Plan. L = line.

### 1. Items that start in the handoff (all COVERED)
| ID | Item | Source | Status | Deps/stops | Cov | Note |
|---|---|---|---|---|---|---|
| H-0a | [ops] Make/verify MCSA-v2 copy (b467b27, build/v2-refresh); check frozen original vs freeze/; copy pack to handoff/ + exclude | START Step 0a | not done | AM §6.3 keep Cowork copy? | COVERED | Step 0a |
| H-0 | [test] npm ci; audits, Tier-1, e2e, Alloy; baseline incl. 489 type errors | START Step 0 | not done | — | COVERED | Step 0 |
| H-1 | [CI] svelte-check, @types/node, @types/pg; remove stryker vitest-runner; gitleaks + Semgrep in CI; repomix; skill copies after fresh read | START Step 1; canon L905–906 | approved 31 Oct | §12.3 recorded | COVERED | Step 1 |
| H-2a | [code][test] Help card straight after heaviest-face tap (C31) | START 2a; PM A4 | decided 20 Oct; not built | crisis rule | COVERED | Step 2a |
| H-2b | [test] /help guard: numbers with JS off, offline, <50 KB; no test code in SW | START 2b; PM A2 | not written | — | COVERED | also covers D-24 |
| H-2c | [code][test] WhatsApp tick status; "Sent to the on-call team" only after server confirms; no "Seen by a counsellor" | START 2c; canon 7 Nov | not built | clinician (Seen) | COVERED | Step 2c |
| H-3b | [code] DSD D1–D8 | START 3b | proposal | D1 first | COVERED | rows in §2.3 |
| H-PM | [code][test] PreMortem ten to do first | START Throughout; PM L130–141 | proposal | — | COVERED | **C10 stale-cache numbers appears nowhere else** |
| H-4 | [doc] CLAUDE.md visual-bullet rewrite proposal | START Step 4 | not done | operator words | COVERED | |
| H-5 | [code] Front-end refresh (tokens, components, fonts via seams; ask look first; help plain; 612 entries + U2 components; Antonio ref) | START Step 5 | not started | operator: look | COVERED | |
| H-5f | [code] Fix measured prototype failures when porting | START §6 | measured 7 Nov | — | COVERED | |
| H-7 | [code] Better Man, confirmed parts only | START Step 7 | drafts | operator | COVERED | spec not read |
| H-8 | [test] Measure T1–T8; H1–H4 after rota | START Step 8 | proposed | operator; rota | COVERED | |
| AM-2 | [doc] Don't add 6/7 Nov sections to repo decisions file until yes | AM §2 | waiting | operator | COVERED | |
| AM-4a | [code][test] 17 Oct AI set: matcher, crisis property tests, signal-aware delivery, staffing maths, off-path models | AM §4a | decided; not built | §12.3 if package | COVERED | Step 3c |
| AM-4b | [code][demo] Security S1–S6 + demo | AM §4b | proposal | operator accept; lawyer S6 | COVERED | Step 3c |
| AM-5a | [code] Font licences, full OFL, source per file | AM §5 | still to do | — | COVERED | no step number |
| AM-5b | [code][CI] Image pipeline + CI size budget | AM §5 | still to do | tooling §12.3 | COVERED | |

### 2. Master Plan v1
**2.1 Tier 1 (§2.2; START Step 2)**
| ID | Item | Source | Status | Deps/stops | Cov | Note |
|---|---|---|---|---|---|---|
| #1 | [code][test] DG1 duplicate tickets, client_ref | MP L107 | not built | crisis rule | CVMP | |
| #2 | [code][test] Queue order | MP L108; canon L809 | not checked | read canon first | CVMP | unclear; PM A10 = crisis→consent→check-in (DG3) |
| #3 | [code][test] F-009 A+B | MP L109 | not built | clinician max age, 3 status lines | CVMP | |
| #4 | [code][test] Shared rate limits + flood protection | MP L110 | not built | B-58 refuted | CVMP | |
| #5 | [code][test] Run-once jobs, xact advisory lock | MP L111 | not built | — | CVMP | |
| #6 | [code][test] Booking times (+F2-24/25) | MP L112 | not built | — | CVMP | |
| #7 | [code][test] Tier-1 alert via B3 outbox, one per expert | MP L115 | missing | sender §12.3; canon 31 Oct no voice | CVMP | |
| #8 | [code][test] NEVER_SHED GET /api/me exact + /expert | MP L116 | planned | crisis rule | CVMP | |
| #9 | [test] Gameday "database stalls" | MP L117 | planned | no package | CVMP | |
| #10 | [code][test] Distress queue access narrowed | MP L118 | code admits mod/expert/admin | canon 31 Oct L900 ruling | CVMP | **MP text stale** |
| #11 | [code][test] Typed reason in body; log item id for his access log | MP L119 (=P1-13) | not built | — | CVMP | |
| #12 | [code] Remove "All current", "NPC", "three languages" via seam | MP L120 | not built | — | CVMP | |
| #13 | [code] Honest card copy; fresh wording for "Numbers checked 4 Sep" | MP L121 | wordings refuted | own crisis unit | CVMP | |
| #14 | [code] GBV row provenance file; gbvLine fails loudly | MP L122 | proposed | approved brief; operator data | CVMP | |
| #15 | [code] Relabel SADAG WhatsApp row via override | MP L123 | proposed | operator checks sadag.org | CVMP | |
| #16 | [code][test] PHQ-9 item 9 → human path | MP L124 | when PHQ-9 built | clinician | CVMP | |

**2.2 Tier 2 (§2.3; START Step 6)**: crews (CVMP); Net incl. "Call my net" only (CVMP); grootmen placeholders, §12.6 (CVMP, MP §6 cap text stale); Plans (CVMP); Man Power challenge-only (CVMP); retired wallet parts F1-39 (SUPERSEDED); Inventory updated before build (COVERED via Screens List v1).

**2.3 Security (§2.4; START does not point here)**
| ID | Item | Source | Status | Deps/stops | Cov | Note |
|---|---|---|---|---|---|---|
| WP-1 (=P1-03) | [code] Pseudonymise health-revealing audit actors; event-list config; export test; reidentify tool | MP L132; MPr2 L78 | not built | ⟦LAWYER⟧⟦CLINICIAN⟧; before F-008/per-item log | COVERED-PARTIAL | D4 only; order risk |
| WP-2 | [code] Refuse known test secrets in prod | MBP1 S11; RR L499 | not built | — | NOT COVERED | |
| WP-3 (=P1-10) | [code] Crypto v2, MCS2 | MP L133; DSD D1 | not built | before any v2 row | COVERED | |
| WP-4 (=P1-10b) | [code] Call sites per module | BP2 L44 | not built | D1 | COVERED-PARTIAL | |
| WP-5 (=P1-10c) | [ops][code] Re-encrypt legacy rows | BP2 L44 | not built | operator on live DB | NOT COVERED | |
| WP-6 | [code] No notification reveals pending crisis | MBP1 S7 | not built | — | NOT COVERED | PM B8 register only |
| WP-7 | [code] /official page, signed links/QR | MBP1 S19 | not built | operator contacts | NOT COVERED | |
| WP-8 | [doc] limits.md, key-rotation.md | MP L132 | not written | — | NOT COVERED | |
| gated-1 | [code] Per-man keys / crypto-shred | MBP1 S57 | "DO NOT BUILD until retention ruling" | lawyer | COVERED | DSD D3; START omits lawyer gate |
| gated-2 | [code] Key vault + 2-of-3 (=P4-09) | MBP1 S58 | not built | §12.2/§12.3 | NOT COVERED | |
| gated-3 | [ops] PQ TLS host check | MBP1; MP L280 | planned | host | NOT COVERED | |
| gated-4 | [ops] Branch protection + CODEOWNERS | MBP1 | not done | operator | NOT COVERED | |
| DSD D1–D8 | [code][test] MCS2; keys outside DB; per-man keys; keyed log ids; tripwires; lockdown; traceable exports; lifecycles | DSD L21–28 | proposal | per spec | COVERED (8 rows) | |
| monitor-view | [code] Migration 0024 read-only; db-grants flag; regen U4 | MP L135 [A2-14] | not built | — | NOT COVERED | |
| passkeys | [code] Required for pros/admins; step-up before decrypt/export/role change | MP L136 [B-37] | not built | before real users | NOT COVERED | |
| H5 | [code] Keep H5; mitigations (single-use, alert admins, logged reason) | MP L136; canon L901; PM D2 | decided keep; mitigations proposed | operator | NOT COVERED | |
| rotation | [code] Recovery-code regen ends sessions | MP L137 [B-60] | not built | — | NOT COVERED | |
| C-31 | [code] Interaction Rules holes (createPost checks, reply notice, dm_blocks, metIn, deleted_at, dm.ts:66/dm.ts:8 expert DMs, minors:true) | MP L138; §11.w2 #6 | unfixed | — | NOT COVERED | |
| verify | [code] /verify admin-only | MP L139 [C-19] | not built | operator; admin staffed | NOT COVERED | |

**2.4 Audits/CI (§2.5; START Step 3):**
- **CVMP (13):** A2-12/13 run-all skip=fail and "N of N"; A2-12 ledger L89; E-34 mutation-check header + weekly; E-29 ci-pins; D-27 remove A5 photo button via seam; D-30 i18n completeness; D-28 glossary audit + ratchet; D-29 "five languages"; D-39 KwaZulu-Natal match; D-08 rem type, 13 px floor (screenshot sign-off; unclear vs 6 Nov look); D-17 spacing gaps; A1-45 deps-approved check; E-27 provenance count.
- **COVERED (3):** E-33 Stryker runner removal; E-03 gitleaks; E-04 Semgrep (all via Step 1).

**2.5 Offline demo (§2.6; START does not point here):**
- DONE: U0–U2 (L88).
- NOT COVERED: U3 write-endpoint inventory (ODP L70); U4 posts queued offline (L71; after F-009); U5 other writes (L72); U7 last-seen data offline (approved 17/25 Oct); U9 manifest + neutral icon (operator art); U10 offline sweep; U11 USB rehearsal (operator phone); U12 demo script v2; merge into Showcase Readiness (MP L158).
- COVERED-PARTIAL: U6 "needs signal" state (UI prompt no-spinner rule).
- CVMP: U8 (= F-009).

**2.6 Competition demo (§2.7):**
- NOT COVERED: one perfect path per role + failures (A1-14, L161; AM §4b covers security story only); G1-46 cut the script; G1-50/54 honesty report.
- SUPERSEDED (do not show): OCR, AI pro summary, moderator AI, expert DMs.

**2.7 Do-not-build and build-order doc:**
- SUPERSEDED: L75 moderation-assist stays off (C-14); Screen Inventory v1.
- NOT COVERED: §2.9 new build-order document.

**2.8 Documents (§2.10, §3), all NOT COVERED:**
- Operator-words items (A1-55, A2-23, A2-54, B-69, D-20, D-21, D-24, D-35, F1-32)
- A1 changes; A2 changes (+ retire OPERATOR_SHOWCASE_v1)
- B (43); C (51); D (Design_System_v2, tokens, i18n); E; F1; F2
- CLAUDE.md non-visual changes (A1-29, -30, -33, -35, -37, -39, -32 and -34 ruled 31 Oct, the 31 Oct crisis-number text)

**2.9 Toolchain (§4):**
- COVERED-PARTIAL: ESLint/Prettier/OTel (tools prompt rules; not installed); CI type check after baseline/ratchet; gitleaks-once + CI time; A2-10 image tooling §12.3.
- COVERED: osv-scanner, Playwright CLI, impeccable, ui-skills (as waiting, START §5).
- NOT COVERED: B-25 SBOM incl. dev; A1-40 Node ≥22.20 + Dockerfile pin; C-44 48 px audit; C-43 per-role journeys + Help from every tour stop; host choice (§12.2; staging ruled 31 Oct).

**2.10 Safety/roles/design (§5–§7):**
- NOT COVERED (13): held-anger route to moderator queue (A2-36; precondition of §2.2 #10); worried-flag routing (C-32); ticket closing/outcome/UCA-20 (B-20…); gameday "claimed then silent" + "DB restart" (A2-18); ask-first notice/care thread (A1-13); USSD layer DRAFT (B-53/55; zero-rating; lawyer/clinician); research disclosure checks (B-50); deletion/download re-confirm + one tap + undo (C-67, ruled 31 Oct); ST1–ST7 (A1-50); loved-ones page B12; native recordings (B-08); SASL (D-20); translators/word lists.
- COVERED-PARTIAL (7; screens via Step 5, backend not named): man features (L336–346); pro features (Ask-an-expert cap 3, End shift, PHQ-9/GAD-7, P13, re-check, no announcements); moderator features (invite, Fireside tabs, step back, typed reason per shift); awards/Flexes; tour (C-41–43); community partners; boundaries settings (C-45).
- HELD (1): voice first-use notice (proposed, not decided).

**2.11 §11–§12:**
- NOT COVERED (16): #40 re-drafts incl. A2-15–17 code; #41 incl. B-58 STPA rows; #42; #44 E-32 ci-cancel-stuck; E-DOC verifiers; #45 record 3–4 Oct block in canon; #46; §11.w2 #23 website "one tap" check; §11.w2 #5/13/14/20/22/24 doc redos; G2-17 numbers typed in notice (safety); G2-21 MOI DRAFT header (safety); G1-26/G2-20 pilot gate (predates 31 Oct dial ruling); other §12 business docs; G1-57 non-AI research console (ruled 31 Oct); off-app research AI demo (ruled 31 Oct); pilot on-call quote.
- CVMP (1): §11.w2 #21 privacy notice Phone.svelte:77 (contact/domain placeholder part not named).
- COVERED (1): §11.w2 #1 Stage 3 AI (17 Oct set via AM §4a).

### 3. Build Plan v2
| ID | Item | Status | Deps/stops | Cov | Note |
|---|---|---|---|---|---|
| P0-01 | [ops] Tier 1 answers | answered 3–4 Oct | — | DONE | |
| P0-02 | [ops] Merge main; CI matrix | matrix decided Q6; merge operator; A2-02 unconfirmed | — | NOT COVERED | |
| P0-03 | [doc] Decisions file + SESSION_STATE | never written (RR A1-12) | operator words | NOT COVERED | |
| P0-04 | [ops] Dial numbers + zero-airtime | not done; canon 31 Oct rule | §12.4 | NOT COVERED | START silent |
| P0-05 | [ops] Dial 3 directory records | not done | — | NOT COVERED | |
| P0-06 | [ops] AI eval spend | MP §2.8 Q7 | — | SUPERSEDED | |
| P0-07 | [ops] Email CSIR | operator handles; no answer | — | NOT COVERED | |
| P1-01 | F-009 | A→A+B (A1-04) | crisis | CVMP | §2.2 #3 |
| P1-02 | [code][test] F-008 outcomes + safeguards | approved; not built | after P1-03; A1-48 | NOT COVERED | |
| P1-03 | F-010 | not built | — | COVERED-PARTIAL | D4 |
| P1-04 | no-store | not built | — | NOT COVERED | |
| P1-05 | idle timeout 15m/1h/12h | decided; not built | — | NOT COVERED | |
| P1-06 | re-auth security changes | not built | P1-05 | NOT COVERED | |
| P1-07 | ADDRESS_HEADER + logging | not built | — | NOT COVERED | |
| P1-08 | breached passphrase, local list | mode (a) decided | — | NOT COVERED | |
| P1-09 | robots/noindex/public help + audit | not built | ⟦CLINICIAN⟧ | NOT COVERED | |
| P1-10 | crypto v2 | not built | — | COVERED | D1 |
| P1-10b | call sites | not built | — | COVERED-PARTIAL | |
| P1-10c | re-encrypt | not built | operator | NOT COVERED | |
| P1-11 | timelock 24h + 2-person + CI audit | delay decided | — | NOT COVERED | |
| P1-12 | signed Merkle checkpoints | not built | migration | NOT COVERED | |
| P1-13 | per-item logging | not built | P1-02, P1-03 | CVMP | §2.2 #11 |
| P1-14 | mutation survivors | not done | — | NOT COVERED | |
| P1-15 | SESSION_SECRET; upload cap | not done | — | NOT COVERED | |
| P1-16 | look-alike handles | not built | §12.3 maybe | NOT COVERED | |
| P2-01–P2-04 | Pseudonym svc; consent+decide(); Contact Gate; Receipts | not built | chain | NOT COVERED ×4 | |
| P2-05 | Reach Engine v1 | not built | — | COVERED-PARTIAL | 2c status model only |
| P2-06 | May we help you + F-011 | changed A1-13 | clinician | NOT COVERED | |
| P2-07–P2-09 | Access requests; Bundle Sync+QR; Verify Service | not built | — | NOT COVERED ×3 | |
| P2-10 | leave-no-trace + quick exit | not built | — | COVERED-PARTIAL | Screens ST-21/X-31 |
| P2-11 | pre-agreed check-ins | replaced by ask-first (MP L305) | — | SUPERSEDED | |
| P3-01–P3-07 | request access; Verified Consult checker; pro consults; referral tracker; moderator queues/sanctions; ST1–ST7; Today hub | not built | gates per unit | NOT COVERED ×7 | |
| demo set | 13 units | A1-14 | — | SUPERSEDED | |
| P4-01–P4-12, P4-14 | pilot units | pilot | §12.2/§12.3/lawyer | NOT COVERED ×13 | |
| P4-13 | grootman/Indaba/avatar builder/stickers | A1-15 | — | SUPERSEDED | grootman → Step 6 |
| P4-15 | deploy, PQ TLS, SLSA L2 | A1-15 L1 | §12.2 | SUPERSEDED | |
| P5-01–P5-07 | later | later | — | NOT COVERED ×7 | |
| rule | backbone dir + backbone-boundary audit | not built | — | NOT COVERED | |

### 4. Master Prompt v2 (units not in §3)
- **CVMP (5):** P1-17 rota-gated queue (§2.2 #10); P1-23 flood defence and P1-24 persistent limits (§2.2 #4); P1-28 staff alerting (§2.2 #7; UCA-21 not named); P1-31 (access only; ordering and queue-age detector not named).
- **SUPERSEDED (18):** P1-18 (H5 stands, canon L901); P2-12, P2-21, P2-22, P2-23, P2-32, P2-33, P2-34, P2-35, P2-44, P2-38 and P2-39 in demo, §N deploy, Q62/Q66 (MP §2.8); P2-13 (A1-13); P3-10 (canon 31 Oct F1-26); P2-45 (RR L4694 "no replies on heavy-words posts"); §M no safety data in sanctions (do-not-build).
- **COVERED-PARTIAL (10):** P1-21 notice truth (NPC and three languages via §2.2 #12; 12-month deletion, SA hosting and notice hash not named); P2-16 (D3 only); P3-11 (UI prompt H17); P2-20 (Screens List L826; consent-wording re-map not named); P2-24; P2-26; P2-29 (Screens List A3; synthetic mapping and recipe retirement not named); P1-27 (START data-not-instructions; CI review check not named); P2-37 (D5 only); P0-10 (AM matcher; clinician list and nurses not named).
- **HELD (1):** §Q course engine, opportunity hubs, separation support (proposed, not approved).
- **NOT COVERED (55):** §1.4 SESSION_STATE; P1-19; P1-20; §N "Nothing you agree to…" (Phone.svelte:68); P2-00; P2-14; P2-15 (unclear vs 19 Oct care-thread rule); P2-17; P2-18; P2-19; P3-08; P3-09; Q93 intended-use/SAHPRA; P3-12; P3-13; P2-25; P2-27; P2-28; P2-30; P2-31; P4-16; §P Data-Lifecycle note; P1-22; R11 rule; P2-36; P1-25; P1-26; P2-40; P0-08 (incl. Claude-written measurement script); P2-41; P2-42; P1-29; P2-43; P2-46; P0-11; P1-32; P3-14; P1-33; P2-47; P2-48; P1-34; P2-49; P0-12; P0-09; P1-30; §L access reviews; R10 transport module; §S Rail; §U IPN; §N push; §N language reviewers; §W gbv banner; Q94; Q83; Q45/Q53/Q79/Q95 drafts.

### 5. Fix Register
- **DONE (7):** F1/F4/F6/F10 old-doc notices; F15; F16; F11 website; F7/F13 notices; F12; F17.
- **NOT COVERED (5):** remaining sweeps (F2/F4/F10/F11 newer docs, F9, F14, F5); F3 TIA v4 avatar line; F8 track wording; commit pointer files (unclear whether done); "Supervised weekly" copy in Phone.svelte (FR L122).
- **CVMP (1):** "All current" false claim (§2.2 #12).
- **COVERED (2):** help card after heavy tap (2a); one font/token set (AM §5a, Step 5).

### 6. Consolidation
- **NOT COVERED (13):** B1–B16 (follow mapped units); mapped T-rows (only T2/T3/T4/T20 covered via D1/D3/§2.2); T24; T53; T54; T67; T12/T22/T25/T34/T48; T7/T16/T32/T33/T35; §3.3 #1–2 (=P0-03); §3.3 #4–5 (=P1-15); §4 #15 accessibility of privacy features; §4 #4 RPO/RTO/SLA + s21; §4 strategic gaps.
- **DONE (1):** T1/T18/T19 built.
- **SUPERSEDED (1):** T70 blockchain (decided not to use).
- **COVERED-PARTIAL (1):** §4 #16 measurement plan (Step 8 tests only).

### 7. DDIL
- CVMP: DG1 (U1–U3); DG3/U5 (if it is "queue order", unclear); DG5/U9 (F-009).
- NOT COVERED: DG2/U4 one tab; DG4/U8 design note; U7 REA audit.
- COVERED-PARTIAL: U6 sync line (2c).

### 8. Master Build Plan v1, uncarried units only
The mapping of carried units (S1, S2, S4–S6, S8–S10, S12–S17, S19, S20, S23–S36, S40, S41, S43, S45, S49, S50, S52–S55, S57–S59, S61–S65, S67, S69–S71, S73) is in my working notes; each has a later home in BP2, MP, DSD, AM or START, or was superseded.
- **NOT COVERED (16):** S3 CI trust (continue-on-error, force-push results, pin Actions); S21 voice navigation; S22 dictation; S37 no verifying a pro you recruited; S38 two-person approvals for role grants, bulk export, re-identification, keys; S39 joiner/mover/leaver + quarterly review; S42 POPIA requests queue; S44 branch coverage; S46 foreign-key indexes + migration tests; S47 data quality; S56 Postgres 18 plan + PITR tests; S60 npm audit cookie (F-006); S74 Indaba webinars; S75 sign-up latency; audit track U1–U32; human track H1–H7.
- **COVERED-PARTIAL (3):** S48 SLOs/alerting; S51 safety case; S68/S72 remaining journeys.
- **SUPERSEDED (1):** S66 Stanley-Brown (C-SSRS unclear; source: "Safety planning (Stanley-Brown) and C-SSRS … Both licences ⟦OPERATOR⟧").

### 9. Revision Register
- **HELD (7):** A1-06 and A2-08 (both since decided by canon 31 Oct L899, but the Master Plan and register were not updated); A1-48; A2-02; E-10; F2-16; B-62.
- **NOT COVERED (1):** A1-33 parenthetical wording.
- **SUPERSEDED (1):** A1-10 (tsc blocking, refuted).

Nothing from memory was used, and nothing new needs saving.
agentId: aed3379c907ec9b22 (use SendMessage with to: 'aed3379c907ec9b22', summary: '<5-10 word recap>' to continue this agent)
<usage>subagent_tokens: 363588
tool_uses: 31
duration_ms: 1008353</usage>