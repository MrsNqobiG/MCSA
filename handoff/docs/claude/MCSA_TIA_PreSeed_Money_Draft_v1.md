# MCSA — TIA HEI Pre-Seed application: money sections (draft v3, 28 Sept 2026)

**Call:** TIA Pre-Seed Fund, 2026/27 FY (via CPUT; closes 1 October 2026, close of business). Up to R1 million, TRL 3–4, 12–18 months. Contact: Halimah Rabiu, rabiuh@cput.ac.za.

**Limitations first.**
- The "TIA Seed Fund Application General Guidelines" the declaration mentions were not supplied. So it is **unconfirmed whether personnel (your salary), subscriptions, VAT or company registration are eligible costs**. Personnel is 72% of this draft; confirm with Halimah Rabiu before submitting.
- Every rate comes from the budget page (sources checked 23 Sept 2026). Quantities marked *estimate* are mine.
- Items with no quote yet are **excluded** from the total (see the end).

## Table 1 (money fields)
- **Duration to complete the project:** 12 months
- **Total Funds Requested:** R652,394 (v3: the six previously unquoted items are now estimates from published rates; no contingency; ceiling R1,000,000)

## Table 3 — activities (mark with X)
- [X] Initial product, process and prototype development — hardening, security test, accessibility audit, voice features
- [X] Sourcing of intellectual property opinions — novelty search and opinion, estimated at the top of a patent firm’s published range
- [X] Refining and implementing designs — languages, voice-overs, transcripts, accessibility fixes
- [ ] Support specification sheet development
- [X] Detailed primary market research — micro-pilot with men on low-end phones, including disabled users
- **Enabling activities:**
  1. Legal and regulatory: POPIA lawful basis, consent wording, operator agreements, reporting protocol
  2. Clinical sign-off of the crisis rules and phrase lists

## Section 3.1a — milestones and costs (v2: reordered so no real user is involved before clinical and legal sign-off)

| Milestone | Activities | Duration | Responsibility | Cost (R) | Deliverables | TRL |
|---|---|---|---|---|---|---|
| **M0: Clinical, legal and ethics readiness** | Lawyer reviews POPIA basis, consent wording, operator agreements and the reporting protocol; a registered clinician reviews and signs the crisis rules and phrase lists; ethics application for the pilot | Months 1–3 | Applicant; appointed attorney; registered clinician | **139,619** | Signed clinical configuration; written legal opinions; ethics application submitted | 4 |
| **M1: Technical validation** | Buy 4 low-end test phones; independent security test; expert accessibility audit; independent human review of the AI-written code; fix findings | Months 4–6 | Applicant; security tester; accessibility auditor | **178,841** | Security and accessibility reports, findings fixed or listed; app passing on all 4 phones | 5 |
| **M2: Languages and accessible content** | Named-translator strings for 4 languages; native-speaker voice-overs recorded in a studio; transcripts | Months 7–9 | Applicant; translators; voice artists | **147,295** | All 5 languages complete; audio for the crisis card, consent and onboarding; transcripts | 5 |
| **M3: User validation (micro-pilot)** | Pilot with 10 men (*estimate*) on the test phones, plus paid test sessions with disabled men | Months 10–12 | Applicant | **105,329** | Pilot report with counts (task completion, time to reach a human), failures included | 6 |
| **M4: Enabling services** | Build tools, hosting in Johannesburg, business email, domain, trade mark, company registration, IP opinion, insurance | Months 1–12 | Applicant | **81,310** | — | — |
| **Total** | | 12 months | | **652,394** | | |

**Stage gates:**
- **M0:** clinical rules signed and legal opinions received. No real user until both exist.
- **M1:** no open critical or high security findings; accessibility findings fixed or listed.
- **M2:** every language complete from a named source; no machine translation.
- **M3:** pilot report delivered, with failures reported.

### Line items behind each milestone
- **M0 (139,619):**
  - personnel, 3 months × R32,873: 98,619
  - legal, 25 h × R1,200 (*estimate*): 30,000
  - clinician, 10 sessions × R1,100 (*estimate*): 11,000
- **M1 (178,841):**
  - personnel: 98,619
  - security test: 24,000
  - accessibility audit, $1,500 at R16.2149: 24,322
  - 4 test phones (Samsung A06 R2,499, Hisense U608 R549, Redmi A7 R1,699, Huawei Y63 R2,999): 7,746
  - 4 SIMs: 4
  - data, 12 phone-months × R85: 1,020
  - human code review, 40 h (*estimate*) × R578.26 (OfferZen senior average ÷ 173.3 h — an employee-equivalent rate; contractors may charge more): 23,130
- **M2 (147,295):**
  - personnel: 98,619
  - translation, 20,000 words × R0.90 (*estimate*): 18,000
  - voice-overs, 10 h × R205.58 (*estimate*): 2,056
  - transcripts, 360 min × R10 (*estimate*): 3,600
  - studio time, 15 h (*estimate*: 10 recording + 5 editing) × R1,600 excl. VAT (Bigmouth Studios): 24,000
  - data: 1,020
- **M3 (105,329):**
  - personnel: 98,619
  - pilot data vouchers, 10 × R89: 890
  - paid test sessions with disabled men, 12 sessions (*estimate*: 6 men × 2) × R400 (SAHPRA TIE guideline minimum per standard visit, applied by analogy): 4,800
  - data: 1,020
- **M4 (81,310):**
  - Claude Max 5x, 12 × $100 + 15% VAT: 22,377
  - ChatGPT Plus, 12 × R399: 4,788
  - business email, 12 × R99: 1,188
  - domain: 49
  - trade mark, 2 classes × R590: 1,180
  - CIPC registration: 325
  - hosting, Fly.io Johannesburg: app machine $12.66/month (1GB shared CPU, jnb price) + Managed Postgres Basic $38 + 10GB storage $2.80 = $53.46/month × 12 at R16.2149: 10,403 (Managed Postgres in jnb **unconfirmed**)
  - IP novelty search and opinion (Smit & Van Wyk published range R6,000–R16,000; top used): 16,000
  - insurance, cyber/professional (*estimate*; MBFS indicative band R8,000–R25,000 a year is for firms with R5m–R20m revenue, so a poor fit; top used): 25,000
  - ethics committee: R0 (operator confirmed no fee)

## Still excluded
- **South African Sign Language video:** no current published South African rate was found, so it cannot be estimated honestly. Ask CPUT's disability unit (in kind) or an interpreter agency for a quote. Room left under the R1m ceiling: R347,606.

## Section 3.1 f and g
- **f. Prior funding:** *[confirm — none known]*
- **g. Other funders approached:** SA MedTech Innovation Challenge 2026 (DSTI Innovation Bridge), Category A — *[state: submitted / not submitted; result pending]*

## Table 4 — TRL (keep consistent with the MedTech entry)
- **Suggested X = 4:** validated in a laboratory environment. The working prototype passes automated tests in CI, with no users yet.
- **Suggested G = 6:** prototype demonstrated in a relevant environment, via the pilot on real low-end phones.
- Both are judgment. TRL 6 depends on the pilot actually running.
