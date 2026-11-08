# MCSA — TIA HEI Pre-Seed application: money sections (draft v6, 22 Oct 2026)

**Supersedes v5 (22 Oct 2026).** Two cost lines come out, three go in, and every dollar line is re-priced at a freshly fetched exchange rate. **Two variants are given** — one on Manus Standard, one on Manus Extended — differing only in that single line.

**Operator instruction (22 Oct):** drop the avatar builder (generative image API instead), drop the UX/UI expert (Manus instead), stickers stay in-house, add a Grok subscription, price both Manus tiers, and list the contingency honestly after recalculation rather than padding back to R1,000,000.

---

## Limitations first

1. **The call closed 1 October 2026** and the submitted application predates v4.1. Whether CPUT/TIA will take any revised budget is **unconfirmed**. Treat v6 as the corrected internal budget.
2. **The 80/20 rule now breaks in every honest-ask scenario.** This is the headline finding and it is new — see §A below. Asking for *less* money is what breaks it.
3. **Manus prices are the weakest numbers here — LOW confidence.** Manus's own pricing page would not render (it is JavaScript-built and returned no figures). The prices used come from PricingSaaS, a third-party aggregator, captured **9 June 2026** — over four months stale, and its own page warns the Extended figures are internally inconsistent ($166.67/mo annual in the table vs $200/mo in the change note). **Replace these with your actual invoice amount before submitting.**
4. **Personnel is still the biggest eligibility risk, and it got worse.** R394,476 was 39.4% of a R1m ask; against the recalculated smaller ask it is **50.2%** (Standard) or **48.0%** (Extended). UNISA's framework lists "investigators on the project" as not fundable. CPUT's own guidelines have still not been seen.
5. **Image-API volume is an ASSUMPTION.** 5,000 images over 12 months — pilot, retries, the do-over appeal, and development testing. Nobody has measured this. The price is the *dearest* verified option, deliberately, so the line is robust if volume runs over.
6. **POPIA: generative avatars send a man's self-description offshore.** Every provider priced below processes outside South Africa. The project's own standing concern about offshore processing applies directly here, and the avatar feature is **not** on the crisis path, so it is a consent-and-s72 question, not a safety one. **Add it to the legal scope in M0.** It is not separately costed because legal is already a 45-hour block.
7. **VAT is applied inconsistently in this budget, inherited from v4.1.** Claude carries 15% VAT; ChatGPT, Mobbin, hosting, Manus, Grok and the image API do not. South African VAT on imported digital services may apply to several of these. Unresolved; flagged rather than silently fixed.
8. **Unchanged and still unverified from earlier drafts:** the R24,000 security test (a v3 carry-over, still no pen-test quote), Fly Managed Postgres availability in Johannesburg, and the Mobbin monthly price.
9. **Rounding convention:** every dollar line is converted and rounded to the rand individually, then the lines are summed. Summing first and rounding once gives totals R1–2 different; the per-line figures below are the authoritative ones.
10. **Exchange rate: R16.4796 per US$**, USD/ZAR fetched 22 October 2026 from Barchart via Pound Sterling Live, ~15-minute delayed. v4.1/v5 used R16.38. **Every dollar line below is re-priced at the new rate**, so small rand differences from v5 are the rate, not a scope change.

---

## A. The 80/20 problem (read before deciding the ask)

The rule — 80% project activities, at most 20% enabling — comes from UNISA's version of the TIA framework. **CPUT has not confirmed it applies, nor how it classifies each line.**

Removing the avatar builder and the UX/UI expert removes **R198,650 of project activity**. The enabling side (legal, clinician, AI governance workshop, plus the M4 tools and admin block) barely moved. So the ratio gets worse even though nothing wasteful was added.

| Scenario | Ask | Enabling | % | Verdict |
|---|---|---|---|---|
| v5 (before this change) | R1,000,000 | R175,859 | 17.6% | OK |
| **Standard, honest ask** | R785,410 | R191,495 | **24.4%** | breach by R34,413 |
| **Extended, honest ask** | R821,006 | R227,091 | **27.7%** | breach by R62,890 |
| Standard, full R1m ask | R1,000,000 | R191,495 | 19.1% | OK |
| Extended, full R1m ask | R1,000,000 | R227,091 | **22.7%** | breach by R27,091 |

**Partial fix — reclassification.** Manus and the image API are arguably *project activity*: Manus produces the designs, the image API is a shipped product feature. Both sat in M4 above only because they are subscriptions. Moving them into M2 does not change any total, but it changes the ratio:

| Scenario, reclassified | Ask | Enabling | % | Verdict |
|---|---|---|---|---|
| Standard, honest ask | R785,410 | R182,019 | 23.2% | still breaches by R24,937 |
| Extended, honest ask | R821,006 | R182,019 | 22.2% | still breaches by R17,818 |
| Either, full R1m ask | R1,000,000 | R182,019 | 18.2% | OK |

**The arithmetic, stated plainly:** with enabling at R182,019 reclassified, the ask must be **at least R910,095** to stay inside 20%. Below that, the budget breaches the rule no matter which Manus tier you pick.

**So there are three honest routes, and the choice is yours:**

- **Route 1 — ask R785,410 / R821,006 and declare the breach.** Most honest about what the project now costs. Carries both a 80/20 breach and a ~50% personnel share.
- **Route 2 — ask the full R1,000,000, reclassify Manus and the image API, and name the unallocated balance as contingency.** Compliant on 80/20 for both tiers. Requires defending a R179k–R215k contingency, which is large.
- **Route 3 — put real project activity back in.** The budget lost R198,650 of design and build work; spending some of it on things previously squeezed out (SA Sign Language video, legal above 45 h, a real pen-test quote, more pilot men, translation) restores the ratio honestly rather than through a contingency line. **This is the route I would take**, because it fixes the ratio with work rather than with reserve — but it needs you to say what that work is, and I have not invented it.

**Ask Halimah Rabiu two questions:** does the 80/20 rule apply at CPUT, and is a contingency line counted as enabling?

---

## B. Price research behind the new lines

All figures fetched 22 October 2026. Primary-source prices are marked; the Manus line is not one.

**Image generation, per image at about 1024×1024 (1 MP):**

| Provider / model | Price | Source quality |
|---|---|---|
| OpenAI `gpt-image-1.5`, Low | $0.009 | OpenAI developer docs — **but the page labels the model deprecated**, so treat as unstable |
| OpenAI `gpt-image-1.5`, Medium | $0.034 | same page, same caveat |
| OpenAI `gpt-image-1.5`, High | $0.133 | same page, same caveat |
| FLUX.2 [klein] 4B (Black Forest Labs) | $0.014 | BFL help page — cheapest credible |
| fal.ai `flux/dev` | $0.025 | fal.ai pricing docs |
| FLUX.2 [pro] | $0.03 | BFL help page |
| **Gemini Nano Banana 2.1, 1K** | **$0.0336** ($0.0168 batch) | **Google's own pricing page — the best-sourced figure here** |
| FLUX.2 [max] | $0.07 | BFL help page |
| Gemini 3.1 Flash Image, 1K | $0.067 ($0.034 batch) | Google's own pricing page |
| FLUX.2 [dev] | free | BFL help page — self-hosted; infrastructure cost not counted |

**Costed at $0.067 — the dearest 1K option found — deliberately.** At 5,000 images the entire spread between cheapest and dearest is about $290 (≈R4,800). Budgeting at the top makes the line robust to both volume overrun and a provider switch, and it is cheap insurance at this scale. **You are not committed to a provider by this line.** My recommendation on the merits is Gemini Nano Banana 2.1: best-sourced price, batch mode halves it, and it is a third of the budgeted rate.

**Grok:** SuperGrok **$30/month**, from x.ai's own pricing page. The page also names SuperGrok Lite, SuperGrok Heavy and Business without listing prices, so if you want one of those I need a figure from you.

**Manus:** Standard $20/mo monthly ($16.67/mo annual); Extended ~$200/mo monthly ($166.67/mo annual). Third-party, June 2026 — see limitation 3. Both variants below are costed on **monthly** billing, the dearer of the two, since the grant pays monthly.

---

## C. Variant 1 — Manus Standard

**Total: R785,410. Unallocated headroom to the R1m ceiling: R214,590.**

| Milestone | Cost (R) | Change from v5 |
|---|---|---|
| M0: Clinical, legal and ethics readiness | 190,619 | — |
| M1: Technical and usability validation | 247,203 | −71,702 (UX/UI expert out; audits re-priced) |
| M2: Designs, languages and accessible content | 136,184 | −126,649 (avatar builder out; Azure re-priced) |
| M3: User validation (micro-pilot) | 111,909 | — |
| M4: Enabling services | 99,495 | +15,636 (Manus, Grok, image API; dollar lines re-priced) |
| **Subtotal** | **785,410** | |
| Unallocated / contingency | **214,590** | if asking the full R1,000,000 |

## D. Variant 2 — Manus Extended

**Total: R821,006. Unallocated headroom to the R1m ceiling: R178,994.**

| Milestone | Cost (R) | Change from v5 |
|---|---|---|
| M0 | 190,619 | — |
| M1 | 247,203 | −71,702 |
| M2 | 136,184 | −126,649 |
| M3 | 111,909 | — |
| M4: Enabling services | 135,091 | +51,232 (Manus Extended is R35,596 dearer than Standard) |
| **Subtotal** | **821,006** | |
| Unallocated / contingency | **178,994** | if asking the full R1,000,000 |

**The only difference between the two variants is Manus: R3,955/yr (Standard) vs R39,551/yr (Extended).** Everything else is identical. Extended costs R35,596 more and, as §A shows, is the variant that breaches 80/20 even at a full R1m ask unless Manus is reclassified as project activity.

---

## E. Line items

**M0 — R190,619** (unchanged, all rand)

- personnel, 3 months × R32,873: 98,619
- legal, 45 h × R1,200 (*estimate*): 54,000 — **add the offshore-image-API POPIA question to this scope (limitation 6)**
- clinician, 30 sessions × R1,100 (*estimate*): 33,000 — includes ruling on all 190 sticker phrases
- AI governance workshop, The AI Fluency Company: 5,000 (operator's quote; scope and VAT unconfirmed)

**M1 — R247,203**

- personnel: 98,619
- independent security test: 24,000 (v3 carry-over; **still no pen-test quote**)
- accessibility audit, $1,500: 24,719
- accessibility re-audit after fixes, $1,500: 24,719
- 4 test phones (Samsung A06 R2,499, Hisense U608 R549, Redmi A7 R1,699, Huawei Y63 R2,999; v3 prices): 7,746
- 4 SIMs: 4
- data, 12 phone-months × R85: 1,020
- human code review, 40 h × R578.26 (OfferZen senior developer rate as an hourly equivalent, v3): 23,130
- DevOps consultant, 80 h × R540.57 (OfferZen senior DevOps average R93,680/month ÷ 173.3 h, 24 Jun 2026) (*estimate*): 43,246
- ~~UX/UI expert, 120 h × R600: 72,000~~ — **removed 22 Oct; Manus instead**

**M2 — R136,184**

- personnel: 98,619
- ~~avatar builder, 298 h × R425: 126,650~~ — **removed 22 Oct; generative image API instead**
- translation, 20,000 words × R0.90 (*estimate*): 18,000
- voice-overs, 10 h × R205.58 (*estimate*): 2,056
- transcripts, 360 min × R10 (*estimate*): 3,600
- studio time, 8 h × R1,600 excl. VAT (Bigmouth Studios, v3), isiXhosa and Setswana only: 12,800
- Azure neural text-to-speech, en-ZA, zu-ZA, af-ZA: ~360,000 characters (*estimate*) × $15/1M: 89
- data: 1,020
- ~~stickers phase 1: 31,875~~ — removed in v5; produced in-house

**M3 — R111,909** (unchanged)

- personnel: 98,619
- pilot data vouchers, 30 × R89: 2,670
- paid test sessions with disabled men, 24 sessions (*estimate*) × R400 (SAHPRA guideline minimum per standard visit, by analogy, v3): 9,600
- data: 1,020

**M4 — R99,495 (Standard) / R135,091 (Extended)**

- Claude Max 5x, 12 × $100 + 15% VAT: 22,742
- **Manus — Standard $20/mo × 12: 3,955** *(LOW confidence, limitation 3)*
- **Manus — Extended $200/mo × 12: 39,551** *(LOW confidence; use instead of the line above in Variant 2)*
- **Grok SuperGrok, $30/mo × 12: 5,933** *(x.ai official)*
- **Image generation API, 5,000 images × $0.067: 5,521** *(ASSUMPTION on volume; dearest verified rate)*
- ChatGPT Plus, 12 × R399 (OpenAI rand price Oct 2025; confirm the 2026 price in your account): 4,788
- Mobbin Pro, 6 months × $15 (monthly price **unconfirmed**): 1,483
- business email, 12 × R99: 1,188
- domain: 49
- trade mark, 2 classes × R590: 1,180
- CIPC registration: 325
- hosting, Fly.io Johannesburg: app machine $12.66 + Managed Postgres Basic $38 + 10 GB storage $2.80 = $53.46/month × 12: 10,572 (jnb Managed Postgres **unconfirmed**)
- second app machine (backup and multi-server readiness), $12.66/month × 12: 2,504
- IP novelty search and opinion (top of Smit & Van Wyk's published R6,000–R16,000 range): 16,000
- insurance, cyber and professional (*estimate*): 23,255
- ethics committee: R0 (operator confirmed no fee)

---

## F. What this change does to the project, beyond money

- **The avatar builder line is gone, and with it 298 hours of illustration work.** The generative route costs about R5,521 instead of R126,650 — but it adds a runtime cost that never ends, an offshore data-processing question, and a dependency on a third-party model that can be deprecated (OpenAI's own page already marks one of the models above as deprecated). The builder was a one-off spend that then cost nothing to run. **This is a genuine trade, not a free saving.**
- **Removing the UX/UI expert removes the only outside design eye in the budget.** Manus is a tool, not a reviewer. The accessibility audit and re-audit (R49,438) survive and are now the only external design-quality check funded.
- **Three of the four things the operator removed or replaced were project activity; none of the enabling side moved.** That is the whole of the 80/20 problem in §A.

---

## G. Still excluded (not costed, or outside TIA)

- **Stickers.** Drawn in-house, zero cost to the grant. Only the clinician's review of the phrases remains, inside M0.
- **South African Sign Language video:** no published SA rate found. Ask CPUT's disability unit or an interpreter agency. **A strong candidate for Route 3 in §A.**
- **AI features' running costs** (pro transcripts and summaries): approved by the operator conditional on POPIA compliance. Azure speech-to-text is available in South Africa North for en-ZA, zu-ZA and af-ZA only; its price was not shown on Microsoft's pricing page, and the free tier gives 5 audio hours a month. No in-country hosted summarising model has been confirmed. **Unpriced.**
- **Voice and video call relay, WhatsApp Business API, SMS, payments, ID-check APIs, key management, off-site backups:** each depends on an open operator decision. Unpriced.
- **Separate business and marketing budget, not TIA:** Meta and Google ads, the launch event and brand partnership (e.g. Men's Health SA), and the hyperautomation workshop.

## H. Section 3.1 f and g

- **f. Prior funding:** *[confirm — none known]*
- **g. Other funders approached:** SA MedTech Innovation Challenge 2026 (DSTI Innovation Bridge), Category A, entered at TRL 4, result pending.

## I. Table 4 — TRL

- **X = 4** (current). Consistent with the MedTech entry.
- **G:** v3 suggested 6. On TIA's scale that is a judgement call; on the MedTech device scale it is not reachable without a regulator review. **Confirm with CPUT before committing to G.**

---

## Sources for the new prices (all fetched 22 October 2026)

- [Google Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) — Nano Banana 2.1, Gemini 3.1 Flash Image
- [OpenAI GPT Image 1.5 model page](https://developers.openai.com/api/docs/models/gpt-image-1.5)
- [Black Forest Labs FLUX.2 pricing guide](https://help.bfl.ai/articles/7686530342-flux-2-pricing-guide)
- [fal.ai model API pricing](https://fal.ai/docs/documentation/model-apis/pricing)
- [x.ai pricing](https://x.ai/pricing) — SuperGrok $30/month
- [PricingSaaS: Manus](https://pricingsaas.com/companies/manus) — third-party, June 2026, LOW confidence
- [Pound Sterling Live USD/ZAR](https://www.poundsterlinglive.com/data/currencies/usd-pairs/USDZAR-exchange-rate) — R16.4796, 22 Oct 2026
