# MCSA — TIA HEI Pre-Seed application: money sections (draft v5, 22 Oct 2026)

**Supersedes draft v4.1 (30 Sept 2026).** Only one change was made: the sticker illustration line is removed and the freed money becomes a contingency line. Every other figure is carried over unchanged from v4.1 and keeps v4.1's sourcing and caveats.

**Call:** TIA Pre-Seed Fund, 2026/27 FY, via CPUT. Closed **1 October 2026, close of business**. Up to R1 million, TRL 3–4, 12–18 months. Contact: Halimah Rabiu, rabiuh@cput.ac.za.

**Operator instruction (22 Oct):** take the stickers out — the founder will make them himself. Freed R31,875 moves to a contingency line; total stays at R1,000,000.

## Limitations first (read before using this)

1. **The call closed on 1 October 2026 and the application was submitted before v4.1 existed.** Whether CPUT/TIA will accept *any* revised budget is **unconfirmed**, and this revision is three weeks past the close. Treat v5 as the corrected internal budget. Whether it can replace what was submitted is a question for Halimah Rabiu, and I have no record of her answer.
2. **The 80/20 rule is now at risk — this is the one new risk v5 introduces.** The rule (80% project activities, at most 20% enabling) comes from UNISA's version of the framework. If CPUT counts the contingency line as *enabling*, enabling becomes R175,859 + R31,875 = **R207,734 = 20.8%**, which **breaches the 20% cap by R7,734**. If the contingency is counted as project activity, enabling stays at **17.6%** and the budget is compliant. **Ask Halimah which way a contingency is classified.** If the answer is "enabling", lower the ask to R968,125 instead of carrying a contingency.
3. **Personnel may be ineligible.** UNISA's framework lists "investigators on the project" as not fundable. Personnel is R394,476, which is **39.4%** of this draft. CPUT's own guidelines have not been seen.
4. **Many figures are estimates, marked *estimate*.** The hours for the avatar builder, UX/UI, DevOps, legal and clinician are mine. **Get 2–3 quotes each.**
5. **Marketing, ads, the launch event, the brand partnership and the hyperautomation workshop are not in this budget.** Marketing isn't a listed pre-seed activity, so they go in a separate budget (see the end).
6. **Exchange rate:** R16.38 per US$, Wise mid-market, fetched 30 Sept 2026 (no timestamp shown). **Not re-checked for v5** — the rate has had three weeks to move, and every dollar line below is still priced at R16.38.
7. **The avatar builder line may be stale and is larger than the line just removed.** It is costed at R126,650 for "124 parts + base rig", which is the layered-SVG builder. The 19 October decision replaced that builder with generative avatars made from a man's description. **Nobody has re-priced this line against that decision.** It is left untouched here because the instruction was about stickers only, but it is the next thing to look at.

## Table 1 (money fields)

- **Duration to complete the project:** 12 months
- **Total Funds Requested:** **R1,000,000**

## Table 3 — activities (mark with X)

- [X] Initial product, process and prototype development: hardening, security test, accessibility audits, DevOps, voice features
- [X] Sourcing of intellectual property opinions: novelty search and opinion
- [X] Refining and implementing designs: UX/UI expert, avatar builder, languages, voice-overs, transcripts, accessibility fixes *(stickers removed — produced in-house at no cost to the grant)*
- [ ] Support specification sheet development
- [X] Detailed primary market research: micro-pilot with **30 men** on low-end phones, including disabled users
- **Enabling activities:**
  1. Legal and regulatory: POPIA lawful basis, consent wording, operator agreements, reporting protocol, AI governance (workshop + legal review of AI features: s71 automated decisions, s72 cross-border)
  2. Clinical sign-off of the crisis rules, phrase lists, **sticker phrases**, and hand-off and training wording

**Note on stickers.** Removing the illustration line removes the *drawing* cost only. The clinician still rules on every sticker phrase before use, and that review is already paid for inside M0's clinician line — it does not change in price, because the number of phrases (190, of which 70 rows are flagged) is unchanged by who draws them.

## Section 3.1a — milestones and costs

No real user is involved before clinical and legal sign-off.

| Milestone | Activities | Duration | Responsibility | Cost (R) | Deliverables | TRL |
|---|---|---|---|---|---|---|
| **M0: Clinical, legal and ethics readiness** | Lawyer: POPIA basis, consent, operator agreements, reporting protocol, AI features (s71, s72). Registered clinician: signs crisis rules, phrase lists, sticker phrases, hand-off wording. Ethics application. AI governance workshop | Months 1–3 | Applicant; attorney; clinician; The AI Fluency Company | **190,619** | Signed clinical configuration; written legal opinions; ethics application submitted; AI governance notes | 4 |
| **M1: Technical and usability validation** | Security test; accessibility audit and re-audit; independent code review; DevOps hardening; UX/UI redesign for cross-role cohesion; 4 low-end test phones | Months 4–6 | Applicant; security tester; accessibility auditor; DevOps consultant; UX/UI expert | **318,905** | Security, accessibility and DevOps reports, with findings fixed or listed; redesigned flows; app passing on all 4 phones | 5* |
| **M2: Designs, languages and accessible content** | Avatar builder; named-translator strings; Azure neural audio for English, isiZulu and Afrikaans; studio voice-overs for isiXhosa and Setswana; transcripts | Months 7–9 | Applicant; illustrator; translators; voice artists | **262,833** | Avatar builder; all 5 languages complete; audio for crisis card, consent and onboarding | 5* |
| **M3: User validation (micro-pilot)** | Pilot with 30 men on the test phones; paid test sessions with disabled men | Months 10–12 | Applicant | **111,909** | Pilot report with counts (task completion, time to reach a human), failures included | 6* |
| **M4: Enabling services** | Build tools (Claude, ChatGPT Plus), design references (Mobbin, 6 months), Johannesburg hosting + second machine, email, domain, trade mark, company registration, IP opinion, insurance | Months 1–12 | Applicant | **83,859** | — | — |
| **Contingency** | Unallocated reserve against estimates that come in above quote — the security test, UX/UI, DevOps and legal lines are the most likely to move | Months 1–12 | Applicant | **31,875** | Drawn only against a quote that exceeds its budgeted line; every draw recorded | — |
| **Total** | | 12 months | | **1,000,000** | | |

\*TRL targets use TIA's scale, carried from v3. **Under the MedTech Challenge guidelines' device scale, MCSA is TRL 4**; there, TRL 5 needs "review by the regulatory body". Confirm which scale TIA uses, and don't let the two applications contradict each other.

**Stage gates:**

- **M0:** clinical rules signed and legal opinions received. No real user until both exist.
- **M1:** no open critical or high security findings; accessibility findings fixed or listed.
- **M2:** every language complete from a named source; no machine translation.
- **M3:** pilot report delivered, with failures reported.
- **Stickers (outside the grant):** every sticker phrase cleared by the clinician before use, whoever drew it. This gate survives the budget cut.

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
- **M2 (262,833):**
  - personnel: 98,619
  - avatar builder: 124 parts + base rig + revisions ≈ 298 h × R425 (mid-level freelance rate, same source) (*estimate*): 126,650 — **see limitation 7**
  - ~~stickers phase 1: 50 × 1.5 h × R425: 31,875~~ — **removed 22 Oct; produced in-house**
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
- **Contingency (31,875):** unallocated.

## Changes from v4.1 (total unchanged at R1,000,000)

- **Removed:** stickers phase 1 (50 stickers, R31,875). The founder produces the sticker set in-house, so the grant carries no illustration cost for it.
- **Added:** a contingency line of R31,875 — the same amount, so the total is unchanged and no other line moves.
- **Unchanged and still true:** the clinician review of sticker phrases (inside M0), the 226 text stickers already produced at no cost, and the rule that no sticker is used until the clinician has cleared its phrase.
- **No longer true:** v4.1's note that the budget has "no headroom, no contingency line". It now has R31,875 of headroom, subject to limitation 2.
- **Not re-checked for v5:** the exchange rate, every v3-carried price, and the avatar builder scope.

## Still excluded (not costed, or outside TIA)

- **Stickers (all of them).** Drawn in-house. Zero cost to the grant. The only sticker cost left anywhere in this budget is the clinician's review of the phrases.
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
