# MCSA — TIA HEI Pre-Seed application: money sections (draft v4.1, 30 Sept 2026)

**Call:** TIA Pre-Seed Fund, 2026/27 FY, via CPUT. Closes **1 October 2026, close of business**. Up to R1 million, TRL 3–4, 12–18 months. Contact: Halimah Rabiu, rabiuh@cput.ac.za.

**Operator instruction (30 Sept):** redo with the new figures, verified, total **≤ R1,000,000**.

## Limitations first (read before submitting)
1. **The application was already submitted.** Whether CPUT/TIA accepts a revised budget is **unconfirmed**. Ask Halimah Rabiu before close of business on 1 Oct.
2. **Personnel may be ineligible.** UNISA's version of the TIA pre-seed framework lists "investigators on the project" as not fundable. Personnel is R394,476, which is **39.4% of this draft**. CPUT's own guidelines have not been seen, so confirm this with Halimah.
3. **The 80/20 rule** (80% project activities, at most 20% enabling) comes from the same UNISA framework. If enabling means legal + clinician + AI governance workshop + M4, it is **R175,859 = 17.6%**, which is within the limit. CPUT decides what counts as enabling.
4. **Many figures are estimates, marked *estimate*.** The hours for the avatar builder, stickers, UX/UI, DevOps, legal and clinician are mine. **Get 2–3 quotes each.**
5. **Marketing, ads, the launch event, the brand partnership and the hyperautomation workshop are not in this budget.** Marketing isn't a listed pre-seed activity, so they go in a separate budget (see the end).
6. **Exchange rate:** R16.38 per US$, Wise mid-market, fetched 30 Sept 2026 (no timestamp shown). v3 used R16.2149.

## Table 1 (money fields)
- **Duration to complete the project:** 12 months
- **Total Funds Requested:** **R1,000,000** (exactly at the ceiling; no headroom, no contingency line)

## Table 3 — activities (mark with X)
- [X] Initial product, process and prototype development: hardening, security test, accessibility audits, DevOps, voice features
- [X] Sourcing of intellectual property opinions: novelty search and opinion
- [X] Refining and implementing designs: UX/UI expert, avatar builder, stickers, languages, voice-overs, transcripts, accessibility fixes
- [ ] Support specification sheet development
- [X] Detailed primary market research: micro-pilot with **30 men** on low-end phones, including disabled users
- **Enabling activities:**
  1. Legal and regulatory: POPIA lawful basis, consent wording, operator agreements, reporting protocol, AI governance (workshop + legal review of AI features: s71 automated decisions, s72 cross-border)
  2. Clinical sign-off of the crisis rules, phrase lists, sticker phrases, and hand-off and training wording

## Section 3.1a — milestones and costs
No real user is involved before clinical and legal sign-off.

| Milestone | Activities | Duration | Responsibility | Cost (R) | Deliverables | TRL |
|---|---|---|---|---|---|---|
| **M0: Clinical, legal and ethics readiness** | Lawyer: POPIA basis, consent, operator agreements, reporting protocol, AI features (s71, s72). Registered clinician: signs crisis rules, phrase lists, sticker phrases, hand-off wording. Ethics application. AI governance workshop | Months 1–3 | Applicant; attorney; clinician; The AI Fluency Company | **190,619** | Signed clinical configuration; written legal opinions; ethics application submitted; AI governance notes | 4 |
| **M1: Technical and usability validation** | Security test; accessibility audit and re-audit; independent code review; DevOps hardening; UX/UI redesign for cross-role cohesion; 4 low-end test phones | Months 4–6 | Applicant; security tester; accessibility auditor; DevOps consultant; UX/UI expert | **318,905** | Security, accessibility and DevOps reports, with findings fixed or listed; redesigned flows; app passing on all 4 phones | 5* |
| **M2: Designs, languages and accessible content** | Avatar builder; stickers phase 1 (50); named-translator strings; Azure neural audio for English, isiZulu and Afrikaans; studio voice-overs for isiXhosa and Setswana; transcripts | Months 7–9 | Applicant; illustrator; translators; voice artists | **294,708** | Avatar builder; 50 clinician-cleared stickers; all 5 languages complete; audio for crisis card, consent and onboarding | 5* |
| **M3: User validation (micro-pilot)** | Pilot with 30 men on the test phones; paid test sessions with disabled men | Months 10–12 | Applicant | **111,909** | Pilot report with counts (task completion, time to reach a human), failures included | 6* |
| **M4: Enabling services** | Build tools (Claude, ChatGPT Plus), design references (Mobbin, 6 months), Johannesburg hosting + second machine, email, domain, trade mark, company registration, IP opinion, insurance | Months 1–12 | Applicant | **83,859** | — | — |
| **Total** | | 12 months | | **1,000,000** | | |

\*TRL targets use TIA's scale, carried from v3. **Under the MedTech Challenge guidelines' device scale, MCSA is TRL 4**; there, TRL 5 needs "review by the regulatory body". Confirm which scale TIA uses, and don't let the two applications contradict each other.

**Stage gates:**
- **M0:** clinical rules signed and legal opinions received. No real user until both exist.
- **M1:** no open critical or high security findings; accessibility findings fixed or listed.
- **M2:** every language complete from a named source; no machine translation; every sticker phrase cleared by the clinician.
- **M3:** pilot report delivered, with failures reported.

### Line items behind each milestone
- **M0 (190,619):**
  - personnel, 3 months × R32,873: 98,619
  - legal, 45 h × R1,200 (*estimate*): 54,000
  - clinician, 30 sessions × R1,100 (*estimate*): 33,000
  - AI governance workshop, The AI Fluency Company: 5,000 (operator's quote; scope and VAT unconfirmed)
- **M1 (318,905):**
  - personnel: 98,619
  - independent security test: 24,000 (v3 figure; **get a pen-test quote**)
  - accessibility audit, $1,500 × 16.38: 24,570
  - accessibility re-audit after fixes, $1,500 × 16.38: 24,570
  - 4 test phones (Samsung A06 R2,499, Hisense U608 R549, Redmi A7 R1,699, Huawei Y63 R2,999; v3 prices): 7,746
  - 4 SIMs: 4
  - data, 12 phone-months × R85: 1,020
  - human code review, 40 h × R578.26 (OfferZen senior developer rate as an hourly equivalent, v3): 23,130
  - DevOps consultant, 80 h × R540.57 (OfferZen senior DevOps average R93,680/month ÷ 173.3 h, 24 Jun 2026; contractors may charge more) (*estimate*): 43,246
  - UX/UI expert, 120 h × R600 (mid-point of R500–700/h senior freelance design, Sean Viljoen, Jan 2026) (*estimate*): 72,000
- **M2 (294,708):**
  - personnel: 98,619
  - avatar builder: 124 parts + base rig + revisions ≈ 298 h × R425 (mid-level freelance rate, same source) (*estimate*): 126,650
  - stickers phase 1: 50 × 1.5 h × R425 (*estimate*): 31,875
  - translation, 20,000 words × R0.90 (*estimate*): 18,000
  - voice-overs, 10 h × R205.58 (*estimate*): 2,056
  - transcripts, 360 min × R10 (*estimate*): 3,600
  - studio time, 8 h × R1,600 excl. VAT (Bigmouth Studios, v3), isiXhosa and Setswana only: 12,800
  - Azure neural text-to-speech for en-ZA, zu-ZA and af-ZA: about 360,000 characters (*estimate*) × $15 per 1M characters (Azure retail price in South Africa North, from the project's TTS research): 88
  - data: 1,020
- **M3 (111,909):**
  - personnel: 98,619
  - pilot data vouchers, 30 × R89: 2,670
  - paid test sessions with disabled men, 24 sessions (*estimate*: 12 men × 2) × R400 (SAHPRA guideline minimum per standard visit, applied by analogy, v3): 9,600
  - data: 1,020
- **M4 (83,859):**
  - Claude Max 5x, 12 × $100 + 15% VAT × 16.38: 22,604
  - ChatGPT Plus, 12 × R399 (OpenAI rand price at launch, Oct 2025; confirm the 2026 price in your account): 4,788
  - Mobbin Pro, 6 months (M1–M2 design work) × $15 × 16.38 (top of a reported $10–15/month range for annual billing; the monthly price is **unconfirmed** and may be higher): 1,474
  - business email, 12 × R99: 1,188
  - domain: 49
  - trade mark, 2 classes × R590: 1,180
  - CIPC registration: 325
  - hosting, Fly.io Johannesburg: app machine $12.66 + Managed Postgres Basic $38 + 10GB storage $2.80 = $53.46/month × 12 × 16.38: 10,508 (Managed Postgres in jnb **unconfirmed**, as in v3)
  - second app machine (backup and multi-server readiness), $12.66/month × 12 × 16.38: 2,488
  - IP novelty search and opinion (top of Smit & Van Wyk's published R6,000–R16,000 range): 16,000
  - insurance, cyber and professional (*estimate*; trimmed from R25,000 to fit ChatGPT Plus and Mobbin, operator choice 30 Sept): 23,255
  - ethics committee: R0 (operator confirmed no fee)

## Changes from v3 (R652,394 → R1,000,000)
- **Added:** UX/UI expert; DevOps consultant; avatar builder; stickers phase 1; accessibility re-audit; AI governance workshop; second app machine; Azure TTS.
- **Increased:**
  - legal 25 → 45 h, for the AI features, records custody, ID storage, grootman checks and partner contracts;
  - clinician 10 → 30 sessions, for sticker phrases, hand-off and training wording, and crisis wording in other languages;
  - pilot 10 → 30 men;
  - disabled-user test sessions 12 → 24.
- **Reduced:** studio time 15 → 8 h. Azure's neural voices cover English, isiZulu and Afrikaans in-country; no provider covers isiXhosa or Setswana, so human voice-overs stay for those two.
- **v4.1 (operator, 30 Sept):** ChatGPT Plus kept for 12 months (R4,788). Mobbin added for 6 months of design work (R1,474). Insurance estimate trimmed by R1,745 to R23,255, bringing the total to exactly R1,000,000.
- **Re-priced** all dollar items at R16.38 (was R16.2149).
- **Considered but not included, to stay under R1m:**
  - stickers above 50 (the other 140 go to phase 2);
  - legal above 45 h;
  - a translation increase.

## Still excluded (not costed, or outside TIA)
- **South African Sign Language video:** no published SA rate found. Ask CPUT's disability unit or an interpreter agency for a quote.
- **AI features' running costs** (pro transcripts and summaries): approved by the operator on condition they are POPIA-compliant.
  - Azure speech-to-text is available **in South Africa North**, for en-ZA, zu-ZA and af-ZA only. Its price wasn't shown on Microsoft's pricing page, but the free tier gives 5 audio hours a month.
  - No in-country hosted summarising model has been confirmed.
  - At pilot volume these costs are small but **unpriced**.
- **Voice and video call relay, WhatsApp Business API, SMS, payments, ID-check APIs, key management, off-site backups:** each depends on an open operator decision. Unpriced.
- **Separate business and marketing budget, not TIA:** Meta and Google ads, the launch event and brand partnership (e.g. Men's Health SA), and the hyperautomation workshop.

## Section 3.1 f and g
- **f. Prior funding:** *[confirm — none known]*
- **g. Other funders approached:** SA MedTech Innovation Challenge 2026 (DSTI Innovation Bridge), Category A, **entered at TRL 4**, result pending.

## Table 4 — TRL
- **X = 4** (current). Consistent with the MedTech entry.
- **G:** v3 suggested 6 (demonstrated in a relevant environment via the pilot). On TIA's scale that's a judgement call. On the MedTech device scale it isn't reachable without a regulator review. **Confirm with CPUT before committing to G.**
