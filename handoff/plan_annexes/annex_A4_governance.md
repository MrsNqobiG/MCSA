# Annex A4: findings returned by a review agent on 7 Nov 2026

> Saved verbatim from the agent's reply (the agent could not write files itself). Agent output is model-written; source quotes inside it are from the pack's documents.

I couldn't create `/home/claude/plan/findings_A4_governance.md`. The write tool refused it ("Subagents should return findings as text, not write report files"). The full file content is in the appendix below, ready to save as is. That makes this reply much longer than 1,200 words; the summary above the appendix is the short version.

**What I couldn't read fully** (confidence medium on completeness, high on the quotes):
- Not read: `CLAUDE_CODE_MASTER_PROMPT_v2.md`, so I can't confirm whether the questions that appear only in Open Questions v1 were resolved; `MCSA_PreMortem_v1.md`.
- Read in part: canonical lines 180–855 (keyword search), the Shareholders' Agreement and IP Assignment clauses, TIA v1/v4/v5, the six `.docx.txt` files, the Resource Catalogue.
- "Covered" was judged by keyword search plus reading. The handoff and Amendment never use the word "launch", so launch gates are covered only through the Master Plan.

## Counts
- **127 items**, G-001 to G-158 with gaps between sections:
  - competition 24
  - funding 18
  - company and legal 13
  - regulatory 16
  - clinical 19
  - launch 17
  - money and tools 11
  - other open questions 9
- **Coverage:**
  - covered by a handoff, Amendment or ACCOUNTS step: 23, of which 7 rely only on the handoff's general line about the clinician, lawyer and moderation lead;
  - covered through the Master Plan: 62, about 12 of them only partly;
  - not covered: 42.
- **Time-critical:** 2 with a date inside the 8 weeks, 20 tied to the undated Stage 2/3, and 2 with dates that have passed.
- **Contradictions:** 26.

## Time-critical items
**Dated, inside the window:**
- **G-005:** a winner's representative must attend Science Forum SA, "between 2 – 4 December 2026 at the CSIR ICC" (Competition T&Cs s14.4; Master Plan §12.2).
- **G-051:** the company must file its beneficial-ownership details with CIPC "within 10 Business Days of incorporation" (Shareholders' Agreement cl. 3.4). Registration was "lodged 6/7 Oct" (Weaknesses T5), but no incorporation date is recorded, so this may already be due or overdue.

**Dates passed, outcome not recorded:**
- **G-120:** podcast launch, "Your records give the launch date as 1 November 2026" (Website Copy v2; also in memory).
- **G-138:** "gpt-image-1 retires 23 Oct 2026" (Running Costs). This affects which avatar model is chosen.

**Tied to Stage 2/3, which has no recorded date.** My inference only: Stage 3 probably comes before the 2–4 Dec ceremony.
- G-001: the one-entry rule. Disqualification is possible "including after winner selection but prior to payment".
- G-003: shortlist date and format are unknown.
- G-006: if MCSA wins, written acceptance within 14 days, then documents within 14 days.
- G-008: due diligence checks the TRL claims.
- G-009: the due-diligence folder.
- G-010: deck, 2-page technical summary and demo video.
- G-011 and G-012: the demo set, and a script that runs 9 min 45 s against "about 6 minutes".
- G-013: which AI to show at Stage 3.
- G-014: demo-day guards.
- G-015: which demo phone.
- G-018: marking confidential information.
- G-019: the hallway test, "before Stage 3".
- G-020: a named clinician "before the shortlist stage".
- G-021: the advisory board.
- G-022: letters of support.
- G-023: the cost model per 1,000 men.
- G-077: the SAHPRA intended-use statement and written regulatory opinion.
- G-102: naming who does the safety work for the demo.
- G-158: a real iPhone offline run.

## Not covered (42)
- **Competition:**
  - G-004: is there a scoring rubric?
  - G-009: due-diligence folder.
  - G-010: deck, technical summary, video.
  - G-014: demo-day guards.
  - G-017: keep TRL 4 everywhere; confirm the TIA target with CPUT.
  - G-018: mark confidential information; media consent.
  - G-019: hallway test.
  - G-021: advisory board.
  - G-022: letters of support.
- **Funding:**
  - G-035: replace the Manus price with the real invoice.
  - G-036: VAT treatment.
  - G-041: TIA form 3.1f/g.
  - G-044: export the dated git history as background-IP evidence.
  - G-045: a pipeline of 3+ funders.
  - G-046: AI Fluency workshop quote.
  - G-047: accessibility audits, DevOps consultant, code review, test phones.
- **Company and legal:**
  - G-051: CIPC beneficial-ownership filing.
  - G-060: the indigenous-knowledge question to CPUT.
  - G-062: trade mark, domain, logo and sticker IP.
  - G-070: Information Officer registration, impact assessment, breach procedure and PAIA manual, all "BEFORE any real user data".
- **Clinical and safety:**
  - G-093: verify the directory (about 50–80 entries dialled).
  - G-096: the Hilda walk-through.
  - G-097: death and critical-incident protocol.
  - G-098: safe-messaging runbook.
  - G-102: who does the demo and hallway-test safety work.
  - G-108: GBV reviewer sign-off.
- **Launch:**
  - G-114: pen test before launch.
  - G-117: indemnity, liability and cyber insurance.
  - G-118: CPD accreditation.
  - G-119: founding-cohort launch plan.
  - G-120: podcast status.
  - G-121: website privacy page and helplines before it goes live.
  - G-122: impersonation guard.
  - G-125: launch dates and report period.
  - G-126: an outside cold read of the Foundations doc.
- **Other open questions:**
  - G-150: Open Questions v2 "to confirm" items.
  - G-151: the 4 Oct open items.
  - G-152: items only in Open Questions v1 (unverified).
  - G-155: key-person risk.
  - G-156: founders' time split.
  - G-157: test the name with men.
  - G-158: iPhone offline run.
- **Partly uncovered:** G-083, the licences for copyrighted scales and voice data.

## Contradictions (the canonical file wins)
- **C-01 Police and ambulance lines:** the Master Plan's §12.3 pilot gate says every line is dialled. Canonical 31 Oct says they are checked against the official published source instead. The Master Plan gate is stale.
- **C-02 Distress queue:** "on-call rota only" (canonical 19 Oct, Master Plan §2.2 item 10). Canonical 31 Oct widens it to the rota plus staff moderators plus an admin break-glass.
- **C-03 Staff recovery:** the 17 Oct answer said recovery needs the second factor (Weaknesses §18 P3). Canonical 31 Oct says H5 stands.
- **C-04 Staff alerting:** open in the Master Plan; decided 31 Oct as push, then SMS, then escalation, with no voice call.
- **C-05 Deployment:** the 23 Sep Fly `jnb` approval, then canonical 19 Oct (laptop only), then AWS staging only (31 Oct). The handoff still says "Never deploy".
- **C-06 Track:** "Track 3" (Competition Evaluation, Weaknesses) vs OPEN in the canonical file.
- **C-07 Deadline:** 23 Sep vs 25 Sep; 25 Sep is the verified date.
- **C-08 TRL:** 5–6 and a target of 6 vs TRL 4.
- **C-09 Applicant:** the small-company fallback vs CPUT.
- **C-10 Moderators:** volunteers vs "All paid".
- **C-11 Man Power:** spendable (Running Costs) vs "never spent" (29 Oct).
- **C-12 AI at Stage 3:** the Master Plan says "no AI to show" vs the canonical file and Amendment §4a (the 17 Oct set stands).
- **C-13 Lawyer:** before submission vs after the competition.
- **C-14 Hosting cost:** $9.59 vs $66.12 a month; not settled.
- **C-15 Spoken help:** Azure text-to-speech vs native-speaker recordings.
- **C-16 Tools:** the Resource Catalogue says "Adopted" vs the handoff's "waiting".
- **C-17 CPUT allocation agreement:** "before Stage 3" vs after the competition.
- **C-18 Visual rules:** locked white + brown vs the 6 Nov change; the look choice is still open.
- **C-19 Retention:** the "12 months" consent promise vs periods undecided.
- **C-20 Shareholders' Agreement summary vs its clause 5.1** on who appoints a director.
- **C-21 Inventorship:** "did all of the work" vs OPEN.
- **C-22 Commits:** Claude commits and pushes itself (17 Oct) vs only when asked (handoff, 7 Nov).
- **C-23 Help reach:** "One tap" on the website vs 3 taps or fewer.
- **C-24 Data sale (memory only):** the podcast note "plans to sell data insights" vs "Men's data is never sold".
- **C-25 Entity:** NPC vs (Pty) Ltd.
- **C-26 Crisis card size:** "under 6 KB" vs the 50 KB limit.

## From memory (not the pack)
- **C-24:** the podcast data-sale note.
- **C-02:** "verified pros keep access" (3 Oct).
- **C-05:** "deploy approved" (17 Oct).
- **G-120:** the 1 Nov podcast date, which is also in the website copy.

Nothing in memory tried to direct the work.

---

## Appendix: full content for /home/claude/plan/findings_A4_governance.md

# MCSA v2: governance, legal, money, people and launch dependencies outside the code (findings A4, 7 Nov 2026)

## Limits (read first)
- **Sources are the local pack only** (`/home/claude/pack/`), read on 7 Nov 2026. Nothing was checked on the web. No statute, price or date was re-verified. Every date below is quoted from a document; none is invented. Where an item is tied to an event with no recorded date, it says so.
- **Read in full:** handoff (`00_START_HERE.md`), Amendment 01, Competition T&Cs, MedTech Guidelines, Win Plan, Competition Evaluation, Weaknesses & Threats, Invention Disclosure, TIA v6, Running Costs, Foundations Verdict, Coherence Review, Open Questions v1 and v2, Citation Verification, SWOT, Competing Technologies, Platform Playbook, Arc fact-check, MOI, Background IP record, every CORRECTION and SUPERSEDED notice, the Competition Audit, the Build & Platform Plan, the Strategic Entry Brief, Master Plan §2 and §11–§13, and the canonical file lines 1–180 and 855–993. `ACCOUNTS.md` was also read, although it wasn't on the list.
- **Read in part:** canonical lines 180–855 (keyword search on owner, legal, date and gate terms); Shareholders' Agreement and Founders' IP Assignment (the limits sections, the open choices and a keyword scan of the clauses); TIA v1/v4/v5 (limits and stage gates only); the six `*.docx.txt` files (searched for OPEN items, pre-launch items and gates); Website Copy v2 (keyword scan plus the podcast, join and privacy sections); Resource Catalogue ("Adopted" rows only).
- **Not read:** `CLAUDE_CODE_MASTER_PROMPT_v2.md` (its DECISIONS block holds the 3–4 Oct answers to Q1–Q95, so items only in OQ v1 are unverified); `MCSA_PreMortem_v1.md` (the handoff's risk register).
- **How coverage was judged:** by keyword search plus reading the handoff, the Amendment and Master Plan §2/§11/§12. "COVERED (START §5, generic)" means the source marks the item ⟦LAWYER⟧, UNSIGNED or "clinician", so it falls under the handoff's catch-all line "People outside the team: the clinician, the lawyer and the moderation lead, for everything marked UNSIGNED or ⟦LAWYER⟧". That line names no action or date, so it is weak coverage. The handoff and the Amendment never use the word "launch". Launch gates are covered only through the Master Plan.
- **Time-critical window:** 7 Nov 2026 to 2 Jan 2027. Flags used:
  - **TC**: an explicit date falls inside the window.
  - **TC-INF**: tied to Stage 2/3, which has no recorded date. My inference only: winners attend 2–4 Dec, so Stage 3 probably falls before that.
  - **PAST**: a dated item has passed and no outcome is recorded.
  - **CONTRA**: the documents conflict (see the contradictions section; the canonical file wins).
- **Memory-sourced items** are marked "(memory)".
- **Confidence:** high on the quotes. Medium on completeness and on the coverage column.

**Source keys:**
- **CAN:** `docs/claude/MCSA_CANONICAL_DECISIONS.md` (dated section)
- **MP:** Master Plan v1
- **START:** `00_START_HERE.md`
- **AMD:** Amendment 01
- **ACC:** `ACCOUNTS.md`
- **TC:** Competition T&Cs Verified
- **GL:** MedTech Guidelines Verified
- **WIN:** Win Plan
- **EVAL:** Competition Evaluation
- **WT:** Weaknesses & Threats
- **IDA:** Invention Disclosure Answers
- **TIA1/4/5/6:** TIA money drafts
- **RC:** Running Costs
- **FRV:** Foundations Review Verdict
- **COH:** Coherence Review
- **OQ1/OQ2:** Open Questions v1/v2
- **CIT:** Citation Verification
- **ARC:** Arc fact-check
- **PPB:** Platform Playbook
- **MOI / SHA / FIP / BIP:** the MOI, the Shareholders' Agreement, the Founders' IP Assignment and the Background IP record
- **WEB:** Website Copy v2
- **CN-F13 / CN-REM:** correction notices
- **CAUD:** Competition Audit
- **BPP:** Build & Platform Plan
- **SEB:** Strategic Entry Brief
- **DOCX-RMAP / DL / BA / MDR:** old Word texts (Risk-Mitigation Plan, Data-Lifecycle, Business Audit, Master Decision Record)
- **RCAT:** Resource Catalogue

### A. Competition
| ID | Item | Source | Type | Owner | Status as recorded | Coverage | Flags |
|---|---|---|---|---|---|---|---|
| G-001 | One-entry rule s4.7: both entries name CPUT. Get written confirmation from info@satechchallenge.co.za. Disqualification possible "including after winner selection but prior to payment of Prize funds" | TC; WT C1; EVAL §1; OQ2 Q1 | legal prerequisite | operator ("You (handling)") | "No answer … recorded anywhere as of 30 Oct" (MP §11.w2 #4) | COVERED-VIA-MASTER-PLAN (§11.w2 #4; §12.7 step 7) | TC-INF |
| G-002 | Confirm which primary track the submitted form names (FAQ 11.4: one) | CAN 19 Oct; CAN 31 Oct; GL Q1 | open question | operator | OPEN | COVERED-VIA-MASTER-PLAN (§11.w2 #3) | CONTRA C-06 |
| G-003 | Shortlist date, Stage 2/3 format and length, live demo allowed: unknown | TC "Still unknown"; WT C3; MP §12.2 | open question | operator | "SATIC dates are not chased" (17 Oct) | COVERED-VIA-MASTER-PLAN (§11.w2 #4) | TC-INF |
| G-004 | Is there a scoring rubric or weighting? (T&Cs: none; "including but not limited to") | TC | open question | operator | unknown | NOT COVERED | — |
| G-005 | Winner's representative attends Science Forum SA "between 2 – 4 December 2026 at the CSIR ICC" (s14.4) | TC; MP §12.2 | deadline | Applicant / operator | result pending | COVERED-VIA-MASTER-PLAN (§12.2) | **TC 2–4 Dec 2026** |
| G-006 | If a winner: acceptance within 14 days; documents within 14 days; funding agreement before payment (s10.19); payment about 45 days after documents approved; SA account of the named Applicant | TC "Prize mechanics" | deadline | Applicant (CPUT) / operator | not triggered | COVERED-VIA-MASTER-PLAN (partial) | TC-INF |
| G-007 | Prize paid to CPUT, which decides allocation (s10.33); WT: allocation agreement "before Stage 3" | TC; WT C7 | owner action | operator | "not a priority now" (17 Oct); CAN: sign after the competition | COVERED-VIA-MASTER-PLAN (§12.5) | CONTRA C-17 |
| G-008 | Due diligence s10.18 (IP, TRL claims, regulatory approvals); a claims register linking each pitch sentence to evidence | TC; WT C6; EVAL §4 | risk | Claude (register), operator (approve) | register not built | COVERED-VIA-MASTER-PLAN (partial: §12.2 "Do not claim") | TC-INF |
| G-009 | Due-diligence folder: CIPC; SARS tax compliance; CPUT institutional confirmation; technical spec; test evidence; ethics status; POPIA summary; NDA and advisor agreements | WIN §4; GL p.6 | deliverable | not recorded | no record | NOT COVERED | TC-INF |
| G-010 | 10-slide deck, 2-page technical summary, 3-min video with offline backup | WIN §2; WT C9; EVAL §5 | deliverable | "Me + you" | "No deck, video or technical summary seen yet" (17 Oct) | NOT COVERED (backup video only, MP §2.6 U11) | TC-INF |
| G-011 | Demo: one perfect path per role, plus help and failure handling; synthetic data; AI $0; demo set frozen to four groups | CAN 26 Oct; WT §18 C10; MP §2.7 | deliverable | Claude | decided | COVERED-VIA-MASTER-PLAN | TC-INF |
| G-012 | Demo script "about 6 minutes" vs sections that add up to 9 min 45 s: cut it | MP §12.2 G1-46 | deliverable | Claude | not done | COVERED-VIA-MASTER-PLAN | TC-INF |
| G-013 | Which AI to show at Stage 3 (readiness item 7) | GL #7; MP §11.w2 #1; AMD §4; CAN 31 Oct | open question | operator | 17 Oct set stands; S1–S6 a proposal | COVERED (AMD §4a/§4b, Step 3c) | CONTRA C-12; TC-INF |
| G-014 | Demo-day guards: Wi-Fi failure, clean phone, a judge taps "I'm not safe" (2nd device claims it), open the app twice beforehand, 3-min timed rehearsal, honest "real man?" answer | WT §14 Y1–Y6 | risk | not recorded | decided or proposed | NOT COVERED | TC-INF |
| G-015 | Demo phone model, Android or iPhone; USB rehearsal; logo source file | OQ2 Q9; MP §2.6, §11.1 #17 | owner action | operator | open | COVERED-VIA-MASTER-PLAN | TC-INF |
| G-016 | False lines in the app: "All current", "NPC", "three languages", "Numbers checked 4 September 2026" | CAN 19 Oct; MP §2.2 #12–13 | deliverable | Claude | not done | COVERED (START Step 2 via MP §2.2) | — |
| G-017 | Keep TRL 4 everywhere; TIA target G = 6: "Confirm with CPUT before committing to G" | WT C8; TIA6 §I | owner action | Claude / operator | open | NOT COVERED | — |
| G-018 | Mark confidential information (s12.2); media consent separate (s14.5–14.7) | TC | legal prerequisite | operator | no record | NOT COVERED | TC-INF |
| G-019 | Hallway test: 5–8 men, synthetic accounts, "before Stage 3"; script and consent note; also the R17 test | WT §18 U7; CAN 19 Oct, 25 Oct | deliverable | "You + me" | not run | NOT COVERED | TC-INF |
| G-020 | Named clinician "before the shortlist stage" | WIN §5; WT K2 | owner action | operator | "option in hand … not named" | COVERED (START §5, generic) | TC-INF |
| G-021 | Advisory board (clinical, legal/privacy, tech/security, lived experience) with credentials | WT T3, §18; CAUD §N | owner action | operator | no names | NOT COVERED | TC-INF |
| G-022 | Letters of support: SADAG, a clinician, CPUT, a provincial health contact | WT D1; IDA; SEB | owner action | not recorded | none | NOT COVERED | TC-INF |
| G-023 | Ops cost model per 1,000 men for judges | WT §18 B2 | deliverable | Claude / operator rates | rows, no numbers | COVERED-VIA-MASTER-PLAN (§12.4) | TC-INF |
| G-024 | Merge the Win Plan into the Competition Evaluation | MP §11.w2 #5 | deliverable | Claude | not done | COVERED-VIA-MASTER-PLAN | — |

### B. Funding (TIA via CPUT)
| ID | Item | Source | Type | Owner | Status as recorded | Coverage | Flags |
|---|---|---|---|---|---|---|---|
| G-030 | Which budget draft CPUT/TIA holds (closed 1 Oct; submitted before v4.1) | MP §11.w2 #7; TIA6 limit 1 | open question | operator | "Not recorded in any doc" | COVERED-VIA-MASTER-PLAN | — |
| G-031 | Four questions for Halimah Rabiu (revised budget, 80/20, contingency, personnel) | MP §11.w2 #8; OQ2 Q91; CAN 31 Oct | owner action | operator | "no reply" | COVERED-VIA-MASTER-PLAN | — |
| G-032 | Choose Route 1, 2 or 3 | TIA6 §A; MP #9 | owner action | operator | open | COVERED-VIA-MASTER-PLAN | — |
| G-033 | 80/20 breach at the honest asks (24.4% / 27.7%); minimum compliant ask R910,095 if reclassified | TIA6 §A | risk | CPUT / operator | unresolved | COVERED-VIA-MASTER-PLAN | — |
| G-034 | Personnel 50.2% / 48.0%; "investigators on the project" not fundable (UNISA) | TIA6 limit 4 | risk | CPUT | unconfirmed | COVERED-VIA-MASTER-PLAN | — |
| G-035 | Manus price LOW confidence: "Replace these with your actual invoice amount before submitting" | TIA6 limit 3 | owner action | operator | open | NOT COVERED | — |
| G-036 | VAT on imported digital services applied inconsistently | TIA6 limit 7 | open question | not recorded | unresolved | NOT COVERED | — |
| G-037 | No pen-test quote (R24,000 carry-over); Q84 no reply | TIA6 limit 8; OQ2 | money/cost | operator | open | COVERED-VIA-MASTER-PLAN (§12.4) | — |
| G-038 | Quote for pilot on-call cover (clinician plus paid moderator) | MP §11.w2 #10 | money/cost | operator | unpriced | COVERED-VIA-MASTER-PLAN | — |
| G-039 | SASL video rate: ask CPUT's disability unit or an agency | TIA6 §G | money/cost | operator | unpriced | COVERED-VIA-MASTER-PLAN (partial) | — |
| G-040 | Azure TTS line vs native recordings: recompute | MP #11, #17; CAN 29 Oct | money/cost | Claude / operator | open | COVERED-VIA-MASTER-PLAN | CONTRA C-15 |
| G-041 | TIA 3.1f "[confirm — none known]"; 3.1g | TIA6 §H | owner action | operator | open | NOT COVERED | — |
| G-042 | Stage gates M0 ("No real user until both exist"), M1 (no critical/high findings), M2 (named-source languages; sticker phrases cleared), M3 | TIA4/TIA5 | launch gate | operator / clinician / lawyer | not met | COVERED-VIA-MASTER-PLAN (partial, §12.3) | — |
| G-043 | IPR-PFRD Act and CPUT IP policy: ask CPUT's tech-transfer office about background IP | BIP; FIP §6 | legal prerequisite | operator | not asked | COVERED-VIA-MASTER-PLAN (§12.5) | — |
| G-044 | Export dated git history, tags and originals; email them to self | BIP | owner action | operator | not recorded | NOT COVERED | — |
| G-045 | Pipeline of 3+ funders; milestone budget | WT B3 | risk | not recorded | proposal | NOT COVERED | — |
| G-046 | AI Fluency Company workshop R5,000 ("scope and VAT unconfirmed") | TIA6 M0 | money/cost | operator | quote | NOT COVERED | — |
| G-047 | Accessibility audit and re-audit, DevOps consultant, code review, test phones | TIA6 M1, §F | money/cost | operator | unfunded | NOT COVERED | — |

### C. Company and legal documents
| ID | Item | Source | Type | Owner | Status as recorded | Coverage | Flags |
|---|---|---|---|---|---|---|---|
| G-050 | (Pty) Ltd lodged 6/7 Oct; name/number blank; app says "NPC" | WT T5; CAN 19 Oct | owner action | operator | blank | COVERED-VIA-MASTER-PLAN | — |
| G-051 | CIPC beneficial ownership "within 10 Business Days of incorporation" and of any change | SHA 3.4 | legal prerequisite | Company | no record | NOT COVERED | **TC: may be due or overdue** (incorporation date not recorded) |
| G-052 | MOI: relabel as DRAFT; never sign alone; adopt with the SHA after an attorney reviews both; CoR15.2; 10-business-day effect; *Coria*: lodge before signing | MOI; SHA §2.3; CN-F13; MP G2-21 | legal prerequisite | operator, partner, lawyer | relabel not done | COVERED-VIA-MASTER-PLAN (§12.8) | — |
| G-053 | SHA and MOI blanks and choices: shares, roles, thresholds, restraint, seat, 7.2(q), death tick-box | SHA; MOI | owner action | operator + partner | open | COVERED-VIA-MASTER-PLAN (partial) | — |
| G-054 | Crisis clause MOI 10.2(s) / SHA 7.2(q) vs voice input; keep the LOCKED wording | MP #18; CAN 31 Oct | legal prerequisite | operator + lawyer | open | COVERED-VIA-MASTER-PLAN | — |
| G-055 | "The Business" definition too narrow | CN-F13; MP #19 | legal prerequisite | lawyer | open | COVERED-VIA-MASTER-PLAN | — |
| G-056 | SHA summary director error | CN-F13; MP G2-23 | owner action | Claude / lawyer | not fixed | COVERED-VIA-MASTER-PLAN | CONTRA C-20 |
| G-057 | IP Assignment: sign with the SHA; CPUT disclosures; AI-assisted authorship; accountant on tax; wet ink or AES; Schedule 1 update | FIP; MP §12.5 | legal prerequisite | operator, partner, lawyer, accountant | draft | COVERED-VIA-MASTER-PLAN (partial) | — |
| G-058 | Inventorship OPEN (Q-D1); CPUT filing and background-IP creator line on hold | CAN 19 Oct; CN-F13 | open question | operator + partner | OPEN | COVERED-VIA-MASTER-PLAN | CONTRA C-21 |
| G-059 | Invention disclosure: [city], reduced-to-practice date, who was told (Jayde Barends 18 Sep); pre-filing fixes | IDA; OQ2 Q92; MP §12.3 | owner action | operator / Claude | open | COVERED-VIA-MASTER-PLAN | — |
| G-060 | Indigenous-knowledge question to CPUT (vernacular idioms) | IDA | open question | operator | not asked | NOT COVERED | — |
| G-061 | CPUT agreement (IP, prize, licence back): draft questions now, sign after the competition | CAN 19 Oct; CN-F13 | legal prerequisite | operator + lawyer | none | COVERED-VIA-MASTER-PLAN | — |
| G-062 | Sticker commission IP, logo ownership, trade mark (2 classes R1,180), domain, email | WT L10; TIA6 M4 | legal prerequisite | operator | open | NOT COVERED | — |

### D. Regulatory and legal
| ID | Item | Source | Type | Owner | Status as recorded | Coverage | Flags |
|---|---|---|---|---|---|---|---|
| G-070 | Information Officer (eServices), impact assessment (Reg 4(1)(b)), s22 breach procedure, PAIA manual: "BEFORE any real user data" | DOCX-RMAP §3.1 #7; DOCX-DL; WT L6; IDA | launch gate | "You + me" | "not registered" | NOT COVERED (AMD S6 has a template only) | — |
| G-071 | Lawyer "after the competition"; pro-bono routes | CAN; WT L1 | owner action | operator | not engaged | COVERED (START §5, generic) | — |
| G-072 | s72 cross-border: voice audio, image API, AI, SMS/push, hosting, backups; s21 operator agreements | CAN 19 Oct; TIA6 limit 6; WT L8; MP #27, #29 | legal prerequisite | lawyer | open | COVERED-VIA-MASTER-PLAN | — |
| G-073 | Retention undecided vs the "12 months" promise; undo window lawyer-set (30 days stays) | WT L7; CAN 31 Oct; MP #20, #30 | legal prerequisite | lawyer | OPEN | COVERED-VIA-MASTER-PLAN | CONTRA C-19 |
| G-074 | Mandatory reporting and duty to warn (DVA s2B, SOA s54, FPA s24B); who files | CAN 19, 25 Oct; WT L4 | legal prerequisite | lawyer | OPEN | COVERED (START §5, generic) | — |
| G-075 | Terms of use, privacy notice and age attestation; 7 Nov legal line and 26 Oct wall wording UNSIGNED | CAN 7 Nov, 26 Oct; WT L11 | legal prerequisite | lawyer | UNSIGNED | COVERED (START Step 2c/5; §5) | — |
| G-076 | POPIA health-information regulations (WT "in force 6 Mar 2026"): do they apply? | WT L5; CIT | open question | lawyer | unknown | COVERED (START §5, generic) | — |
| G-077 | SAHPRA intended-use statement, wording audit, written opinion, appendix (Q93); narrow "triage" | WT L3; CAN 31 Oct; EVAL §1 ("not done") | legal prerequisite | Claude + lawyer | not done | COVERED-VIA-MASTER-PLAN (§9 note only) | TC-INF |
| G-078 | Regulatory adviser before: condition programmes, PHQ-9/GAD-7 trends, "Your week in check-ins" (MHRA flag), pro activity plans; PHQ-9 validity in SA men | CAN 24–26 Oct; MP #32; WT K11 | legal prerequisite | regulatory adviser | none named | COVERED-VIA-MASTER-PLAN (partial) | — |
| G-079 | HPCSA: Booklet 10, Rule 3(2), ratings staff-only, council badge, re-check frequency | WT L2; CAN; MP #31 | legal prerequisite | lawyer | open | COVERED-VIA-MASTER-PLAN | — |
| G-080 | Ethics approval received before study, on-call and pilot; partner REC and DUA; protocol for the CPUT ethics application (OQ1 Q14); fee R0 | CAN; WT D4, E4; MP §12.3; TIA6 | launch gate | operator / researcher | application status not recorded | COVERED-VIA-MASTER-PLAN (filing not covered) | — |
| G-081 | CPA s35 may not apply now | CAN 29 Oct | open question | lawyer | ⟦LAWYER⟧ | COVERED (START §5, generic) | — |
| G-082 | Cybercrimes Act; s22 breach-notice template wording | AMD §4b S6, §4c | legal prerequisite | lawyer | UNSIGNED | COVERED (AMD Step 3c) | — |
| G-083 | Licences: fonts (OFL); Stanley-Brown (own plan used); stigma scale; voice data (no commercial isiZulu) | AMD §5; CAN 24, 29 Oct | legal prerequisite | Claude / operator | open | COVERED for fonts; NOT COVERED for scales and voice data | — |
| G-084 | Zero-rating prerequisites (PBO, SA host, static IP); Datafree enquiry Q45; contract before USSD says "free" | DOCX-BA; OQ2 Q45; MP #23 | legal prerequisite | operator, partner, lawyer | OPEN | COVERED-VIA-MASTER-PLAN (partial) | — |
| G-085 | s57 prior authorisation; never link on SA ID | PPB §3; OQ2 | legal prerequisite | lawyer | design rule | COVERED (START §5, generic) | — |

### E. Clinical and safety governance
| ID | Item | Source | Type | Owner | Status as recorded | Coverage | Flags |
|---|---|---|---|---|---|---|---|
| G-090 | Dial the five helplines before launch; police and ambulance checked against the official source, with source and date recorded | CAN 31 Oct; CAN line 61; WT K1; CIT | launch gate | operator / partner | none dialled; Cipla re-dial "pending since 22 Sep" | COVERED-VIA-MASTER-PLAN (§11.w2 #26, stale) | CONTRA C-01 |
| G-091 | Cipla vs "SADAG WhatsApp" label and hours; GBV provenance from the 18 Sep check | MP §2.2 #14–15, §11.1 #5–6 | owner action | operator | open | COVERED (START Step 2) | — |
| G-092 | Youth line; define "youth help" | WT K10; MP #35 | open question | operator / clinician / lawyer | OPEN | COVERED-VIA-MASTER-PLAN | — |
| G-093 | Directory verified core (about 50–80 entries, dialled); "not yet checked" label; substance-use services | IDA; CAUD §H; CAN 25, 29 Oct; OQ2 Q8 | launch gate | operator | 0 verified (COH K8) | NOT COVERED | — |
| G-094 | Clinician sign-off on all UNSIGNED items (thresholds, lexicons, timeouts, status lines, alert lines, hand-off, 190 sticker phrases, item 9, "Seen by a counsellor", caps) | CAN; MP #24–26; TIA6 M0 | launch gate | clinician / clinical lead | UNSIGNED | COVERED-VIA-MASTER-PLAN; START §5 | — |
| G-095 | Named clinician and clinical lead before live on-call | CAN 19 Oct; WT K2 | launch gate | operator | not named | COVERED (START §5, generic; MP §12.3) | — |
| G-096 | Hilda 20-min walk-through (Q54) | OQ2 | owner action | operator | open | NOT COVERED | — |
| G-097 | Postvention and critical-incident protocol; media comms protocol | WT K12, G6, §18 | deliverable | Claude + clinician + lawyer | decided 17 Oct; not done | NOT COVERED | — |
| G-098 | Safe-messaging guidelines and room rules | WT K8 | deliverable | Claude + clinician | not done | NOT COVERED | — |
| G-099 | Moderation lead: auto-rule thresholds, timeout; sanction ladder | CAN 25 Oct Q55; OQ2 Q59 | owner action | moderation lead | OPEN | COVERED (START §5) | — |
| G-100 | T1–T8, H1–H4 (need a named rota), spike size | START Step 8, §5 | open question | operator | waiting | COVERED (START Step 8) | — |
| G-101 | 24/7 rota staffing and budget (Q81) | OQ2; WT M2; COH K7 | owner action | operator | open | COVERED-VIA-MASTER-PLAN (partial) | CONTRA C-10 |
| G-102 | Name who does the safety work for the demo and hallway test | CAN 19 Oct | owner action | operator | not named | NOT COVERED | TC-INF |
| G-103 | Supervision from launch; staff and founder wellbeing | CAN; WT M1, T6 | launch gate | operator | unfunded | COVERED-VIA-MASTER-PLAN (§6) | — |
| G-104 | Screening and background checks; volunteer vs worker status; lawful basis | WT L12; MP #31 | legal prerequisite | lawyer | open | COVERED-VIA-MASTER-PLAN | — |
| G-105 | Grootman §12.6 stop; approval C-29 | CAN; MP #19 | owner action | operator | in force | COVERED (START Step 6) | — |
| G-106 | Named translators; crisis screens in 5 languages at launch after native review; recordings; slang check | CAN 25 Oct; MP #34; WEB | launch gate | operator | none named | COVERED-VIA-MASTER-PLAN | — |
| G-107 | Deaf-led SASL partner | CAN; MP #34 | owner action | operator | not found | COVERED-VIA-MASTER-PLAN | — |
| G-108 | GBV reviewer sign-off on framing | WT E3 | owner action | not recorded | open | NOT COVERED | — |

### F. Launch and pilot gates, hosting
| ID | Item | Source | Type | Owner | Status as recorded | Coverage | Flags |
|---|---|---|---|---|---|---|---|
| G-110 | Pilot gate: ethics received, named clinician on the rota, numbers checked, rules signed, legal opinions; help never off | MP §12.3; CN-F13; CAN | launch gate | operator | not met | COVERED-VIA-MASTER-PLAN | CONTRA C-01 |
| G-111 | Real users: SA host on a paid plan (§12.2 later); X25519MLKEM768; backup-restore runbook | RC §6; CAN 31 Oct; MP #18 | launch gate | operator | not chosen | COVERED-VIA-MASTER-PLAN | — |
| G-112 | AWS free plan, af-south-1, staging and synthetic only; confirm region and services; 6 months / $200; erased 90 days after | CAN 31 Oct; ACC | owner action | operator | not opened | COVERED (ACC; START §3) | CONTRA C-05 |
| G-113 | Is the 23 Sep Fly lift still valid? | MP #25 | open question | operator | §12 stop | COVERED-VIA-MASTER-PLAN | CONTRA C-05 |
| G-114 | Pen test before launch; top ASVS items (32 gaps) | WT P1; DOCX-DL; DOCX-MDR | launch gate | not recorded | no quote | NOT COVERED | — |
| G-115 | KMS / secret store before launch (Q83 open) | WT P2; OQ2 | launch gate | operator | open | COVERED (START Step 3b D2) | — |
| G-116 | Staff passkeys required and step-up before real users | MP §2.4 | launch gate | build | not done | COVERED-VIA-MASTER-PLAN | — |
| G-117 | Indemnity, liability and cyber insurance: "Quote before launch" (est. R23,255) | WT B5; TIA6 | launch gate | not recorded | not in place | NOT COVERED | — |
| G-118 | CPD accreditation "applied for after the competition" | CAN | owner action | operator | not applied | NOT COVERED | — |
| G-119 | Founding-cohort invite-only launch; content calendar | CAN 26 Oct; WT U11 | launch gate | operator | not planned | NOT COVERED | — |
| G-120 | Podcast launch "1 November 2026" | WEB; (memory) | deadline | operator / partner | outcome not recorded | NOT COVERED | PAST |
| G-121 | Website before a real waitlist: legal identity, privacy contact, retention; verified helpline links only | WEB | launch gate | operator | open | NOT COVERED | — |
| G-122 | Official-channels list and impersonation guard around the podcast and events | ARC lesson 7 | risk | not recorded | proposal | NOT COVERED | — |
| G-123 | Payment route for extras (§12 stop); ticket pricing OPEN | MP §12.1; CAN | open question | operator | OPEN | COVERED-VIA-MASTER-PLAN | — |
| G-124 | Sponsor sessions per man (OPEN); a paying B2B test | CAN 19 Oct; WT B1 | owner action | operator | OPEN | COVERED-VIA-MASTER-PLAN | — |
| G-125 | Launch dates and report period "operator's to decide" | FRV | open question | operator | not set | NOT COVERED | — |
| G-126 | Outside human cold read of the Foundations doc | FRV #3 | owner action | operator / partner | not done | NOT COVERED | — |

### G. Money, accounts, tools
| ID | Item | Source | Type | Owner | Status as recorded | Coverage | Flags |
|---|---|---|---|---|---|---|---|
| G-130 | No cash; how paid roles are funded (Q-D3) | CAN | open question | operator | OPEN | COVERED-VIA-MASTER-PLAN | — |
| G-131 | One hosting basis ($9.59 vs $66.12/month); Postgres in `jnb` unchecked | MP #15; RC; TIA6 | owner action | operator | open | COVERED-VIA-MASTER-PLAN | CONTRA C-14 |
| G-132 | People-cost rates and volumes | MP #16 | money/cost | operator + clinical lead | none | COVERED-VIA-MASTER-PLAN | — |
| G-133 | owncast, huddle relay, USSD uncosted | MP #17 | money/cost | Claude | open | COVERED-VIA-MASTER-PLAN | — |
| G-134 | USSD prerequisites (remote men, 2 quotes, handsets, sign-offs) | CAN 28 Oct | launch gate | operator | skipped | COVERED-VIA-MASTER-PLAN (partial) | — |
| G-135 | Push/SMS senders each §12.3; alerting push → SMS → escalation | CAN 31 Oct; MP #4, #12 | owner action | operator | senders not approved | COVERED-VIA-MASTER-PLAN | CONTRA C-04 |
| G-136 | GitHub Free 2,000 min / 500 MB a month; set the spend stop | ACC | owner action | operator | not recorded | COVERED (ACC) | monthly cap |
| G-137 | Claude Code needs a paid plan | ACC | money/cost | operator | in use | COVERED (ACC) | — |
| G-138 | Avatar model; s72 before go-live; "gpt-image-1 retires 23 Oct 2026" | RC; CAN; MP §12.4 | open question | operator + lawyer | open | COVERED-VIA-MASTER-PLAN | PAST |
| G-139 | Manus and Mobbin vs free alternatives | MP #12 | owner action | operator | open | COVERED-VIA-MASTER-PLAN | — |
| G-140 | osv-scanner, Playwright CLI/MCP, impeccable, ui-skills awaiting a yes | START §5; RCAT | owner action | operator | waiting | COVERED (START §5) | CONTRA C-16 |

### H. Other open questions
| ID | Item | Source | Type | Owner | Status as recorded | Coverage | Flags |
|---|---|---|---|---|---|---|---|
| G-150 | OQ2 to confirm: Q39, Q44/47, Q94, Q59 | OQ2 | open question | operator | to confirm | NOT COVERED | — |
| G-151 | 4 Oct opens: sign-up limit, flood proposal, deception-layer review, 2-of-2 recovery, push at all, synthetic-call cap, avatar reviewer, Tier B status, feelings consent, sanctions data | OQ2 | open question | operator / lawyer | open | NOT COVERED (flood: START Step 2) | — |
| G-152 | Items only in OQ1 (Q7–Q10, Q14, Q24, Q48); resolution unverified | OQ1; OQ2 header | open question | operator | unverified | NOT COVERED | — |
| G-153 | Screens-list questions; look; AI personalisation; Better Man aims | START §5 | open question | operator | waiting | COVERED (START §5) | — |
| G-154 | AMD §6 questions | AMD §6 | open question | operator | waiting | COVERED (AMD §6) | — |
| G-155 | Key-person risk: second technical person, handover | WT T1 | risk | operator | open | NOT COVERED | — |
| G-156 | Founders' time split | WT T2 | risk | operator + partner | open | NOT COVERED | — |
| G-157 | Test the name with men | WT G4 | open question | operator | open | NOT COVERED | — |
| G-158 | Real iPhone/Safari offline run | WT R6 | deliverable | not recorded | not done | NOT COVERED | TC-INF |

### Contradictions
- **C-01 Police and ambulance lines:** MP §11.w2 #26 and the §12.3 gate say every line is dialled (IDA says all seven). Canonical 31 Oct says they are checked against the official source. **Canonical 31 Oct wins.**
- **C-02 Distress queue:** canonical 19 Oct and MP §2.2 #10 say rota only; memory (3 Oct) says all pros. Canonical 31 Oct says rota plus staff moderators plus admin break-glass. **Canonical 31 Oct wins.**
- **C-03 Staff recovery:** WT §18 P3 (second factor required) vs canonical 31 Oct "H5 stands". **Canonical wins.**
- **C-04 Staff alerting:** open in MP #4; decided 31 Oct (no voice call). **Canonical wins.**
- **C-05 Deployment:** ledger L36 and memory (17 Oct) "deploy approved"; canonical 19 Oct laptop only; canonical 31 Oct AWS staging only; START "Never deploy". **Canonical 31 Oct wins for staging; the handoff binds Claude Code.**
- **C-06 Track:** EVAL and WT "Track 3" vs canonical OPEN. **Canonical wins.**
- **C-07 Deadline:** "23 Sep" vs 25 Sep, 23:59 SAST (CN-F13). **25 Sep.**
- **C-08 TRL:** SEB 5–6 and TIA G = 6 vs TRL 4. **TRL 4.**
- **C-09 Applicant:** CAUD/BPP small-company fallback vs CPUT. **Canonical wins.**
- **C-10 Moderators:** WT M2 volunteers vs "All paid". **Canonical wins.**
- **C-11 Man Power:** RC spendable vs canonical 29 Oct "never spent". **Canonical wins.**
- **C-12 Stage 3 AI:** MP "no AI to show" vs canonical 31 Oct and AMD §4a. **Canonical wins.**
- **C-13 Lawyer:** CAUD/SEB before submission vs "after the competition". **Canonical wins.**
- **C-14 Hosting cost:** $9.59 vs $66.12. **Not settled.**
- **C-15 Spoken help:** Azure TTS vs native recordings. **Canonical 29 Oct wins.**
- **C-16 Tools:** RCAT "Adopted" vs START "waiting". **START wins (§12.3).**
- **C-17 CPUT agreement:** "before Stage 3" vs after the competition. **Canonical wins.**
- **C-18 Visual rules:** LOCKED white + brown (CN-REM, canonical 19 Oct) vs 6 Nov superseded; START asks flat vs softer. **6 Nov wins; the look stays OPEN.**
- **C-19 Retention:** the "12 months" promise vs undecided. **Remove the promise.**
- **C-20 SHA summary vs clause 5.1.** **Clause 5.1 wins.**
- **C-21 Inventorship:** IDA "did all of the work" vs OPEN. **Canonical wins.**
- **C-22 Commits:** WT §18 X1 (Claude pushes) vs START (only when asked, 7 Nov). **START wins.**
- **C-23 Help reach:** "One tap" on the website vs LOCKED 3 taps. **LOCKED wins.**
- **C-24 (memory) Data sale:** podcast note "sell data insights" vs "Men's data is never sold". **Canonical wins.**
- **C-25 Entity:** NPC vs (Pty) Ltd. **Canonical wins.**
- **C-26 Card size:** "under 6 KB" vs the ≤ 50 KB limit. **The limit is the rule.**

### Counts
- **127 rows:** A 24, B 18, C 13, D 16, E 19, F 17, G 11, H 9.
- **Coverage:**
  - COVERED: 23 (7 only through the generic START §5 line);
  - COVERED-VIA-MASTER-PLAN: 62 (about 12 partial);
  - NOT COVERED: 42.
- **Time-critical:** TC 2 (G-005; G-051 if incorporated), TC-INF 20, PAST 2 (G-120, G-138).
- **Contradictions:** 26.
agentId: aa4e5de274b672fd7 (use SendMessage with to: 'aa4e5de274b672fd7', summary: '<5-10 word recap>' to continue this agent)
<usage>subagent_tokens: 383265
tool_uses: 42
duration_ms: 660784</usage>