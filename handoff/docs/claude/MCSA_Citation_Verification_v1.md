# MCSA — Citation Verification v1

**18 September 2026.** Every citation used across the MCSA documents, checked against its original source on the web. Verdicts rest on pages retrieved during the check, not on recall. Where a source could not be opened, that is stated.

## Corrections that must be made

| Claim as recorded in our docs | Verdict | Correction |
|---|---|---|
| Marshall, Dunstan & Bartik, "The Digital Psychiatrist", **JMIR** | Wrong journal | *Frontiers in Psychiatry* 10:831 (2019), DOI 10.3389/fpsyt.2019.00831. The 3.41% figure is verbatim correct; the paper adds that only 1.02% had *independent* research. |
| Constantino et al. 2021, d = 0.75, **"larger effect for minority patients"** | Half unsupported | d = 0.75 confirmed (JAMA Psychiatry 78(8):960–969). The minority-patient claim is **not in the paper**: the sample was 88.5% White and the authors flag this as a limitation, with no subgroup analysis. Drop the claim. |
| arXiv 2107.12677 as "the classical-vs-deep-learning distinction" | Wrong paper | 2107.12677 is Bobadilla et al., *Deep Variational Models for Collaborative Filtering*, which argues the opposite. The paper we likely meant is Dacrema, Cremonesi & Jannach, arXiv:1907.06902 — **not yet verified**. Remove the citation until checked. |
| "Steyn et al." (Vimbo pilot) | Author count wrong | Two authors: Steyn, S. & Slabbert, M. (2025), *JMIR Formative Research* 9:e54216, 30 January 2025, DOI 10.2196/54216. |
| Lamichhane 2023, F1 ≈ 0.37 suicidality | Right number, wrong framing | It is an **arXiv preprint** (2303.15727) evaluating **ChatGPT** on mental-health tasks — F1 0.73 stress, 0.86 depression, 0.37 suicidality. It is not a general measure of the field. Cite it as a ChatGPT evaluation. |
| Illinois HB 1806 signed 1 August 2025 | Date wrong | Signed **4 August 2025** (IDFPR press release). Everything else — Public Act 104-0054, the prohibition, $10,000 per violation — confirmed. |
| "Nevada enacted an outright ban" on AI therapy | Overstated | Nevada AB 406 prohibits AI providing services constituting professional mental-health practice and bars marketing an AI as a therapist, but permits administrative use. Not an outright ban. |
| Information Regulator health regulations "draft, September 2025" | Out of date | The draft was published 26 September 2025; **final regulations now exist** (reported March 2026), with the dual-authorisation, written-agreement and cross-border-notification provisions removed. Re-read before relying on the old analysis. |
| National Mental Health Policy Framework and Strategic Plan **2030** | Title incomplete | "National Mental Health Policy Framework and Strategic Plan **2023–2030**", National Department of Health. |
| WCAG **2.1** contrast criteria | Imprecise | 4.5:1 (AA) and 7:1 (AAA) originate in WCAG **2.0** and are carried into 2.1 unchanged. |
| SDL: employers reclaim **40%** from 2026 | Not supported | HWSETA's current page still states a **20%** mandatory grant. The 40% claim traces to one blog with no gazette or DHET source. Do not use it in funder conversations until sourced. |
| Vimbo consumer price R99.99/month | Not found | Not shown on the ASAIPA page, the App Store listing or Google Play. Remove or source it. |
| "Fewer than 1,000 psychiatrists for 62 million people" | Stitched from two sources | **850** psychiatrists actively practising in April 2019, a ratio of 1.53 per 100,000 against the 2016 census population of 55.6 million (*Health Policy and Planning*). Stats SA's mid-2024 estimate is just over 63 million. Cite the two separately or not at all. |
| "SADAG takes 600+ calls a day" | Unverified | Found only in a SADAG Facebook post, not on sadag.org. LifeLine's own site states roughly 200 calls a day on its national counselling line — that one is citable. |

## Crisis numbers — safety-critical finding

The mock-up, and therefore the extracted `crisis-lines.json` in the build, labels **0800 456 789** as the "SADAG Mental Health Line". On SADAG's own emergency-numbers page that number is the **Cipla Mental Health Helpline**, and the SMS line **31393** belongs to it too. SADAG separately lists its own **Mental Health Line as 011 262 6396** (8am–8pm, 365 days a year). The number may dial correctly; the label is wrong, and a wrong label on a crisis card is a safety defect. Fix the label, then re-dial under CLAUDE.md §12.4.

Confirmed at source: SADAG Suicide Crisis Helpline **0800 567 567**; LifeLine **0861 322 322**; GBV Command Centre **0800 428 428** (Department of Justice, which also lists USSD \*120\*7867# and SMS 31531 for persons with disabilities). **10111 and 10177 were not verified** — no primary source was retrieved.

The GBV number being confirmed at source removes one obstacle to adding a GBV row to the crisis card. The human re-dial requirement still stands.

## Confirmed as recorded

- Ogrodniczuk, Beharry & Oliffe (2021), HeadsUpGuys five-year web analytics, *American Journal of Men's Health* 15(6), DOI 10.1177/15579883211063322.
- Mindu, Mutero, Ngcobo, Musesengwa & Chimbari (2023), *IJERPH* 20(2):1453, DOI 10.3390/ijerph20021453.
- Steyn & Slabbert (2025) retention figures: 69% (77/112) at two weeks, 31% (35/112) dropping out before the second measurement, English-only, HSRC approved, recruited via SADAG. The paper also reports **5% (6/112) retained at 12 weeks** — worth knowing before we cite their retention as a strength.
- Trelles, Fontaines Ruiz & Ponce Rojo (2025), *Behavioral Sciences* 15(11):1476 — XGBoost F1 0.86, AUC-ROC 0.84, **with differences between algorithms not statistically significant (p > 0.05)**.
- The gamification claim now has a source: Six, Byrne, Tibbett & Pericot-Valverde (2021), *JMIR Mental Health* 8(11):e32199 — apps reduced depressive symptoms overall (g = −0.27), but gamification was not a significant moderator of symptom reduction or adherence. Best match for an uncited claim, so treat provenance as probable rather than certain.
- SAHPRA Communication MD08-2025/2026, 26 September 2025, signed by Dr Boitumelo Semete-Makokotlela, containing verbatim: "Mobile apps that meet the definition above are considered SaMD", and that software intended to drive or influence clinical decisions directly "will likely fall into Class C or D (higher risk)".
- SAHPGL-MD-04 v5, dated 27 February 2025. The "16 IMDRF-aligned rules, Classes A–D" structure is corroborated only by a secondary regulatory guide; SAHPRA's own PDF could not be opened.
- Medicines and Related Substances Act 101 of 1965 with the Medical Devices Regulations published in Government Gazette 40480, 9 December 2016.
- POPIA section numbers as we use them — 11, 15, 22, 23, 24, 26, 34–35, 72 — all correct, with the R10 million administrative-fine cap at s109 and penalties at s107.
- FDA Digital Health Advisory Committee, 6 November 2025, on generative-AI-enabled digital mental health devices (docket FDA-2025-N-2338). No generative-AI mental-health device has FDA authorisation.
- Utah HB 452, signed 25 March 2025, AI chatbot disclosure. New York S03008, effective 5 November 2025, requiring a protocol to detect and refer expressions of suicidal ideation.
- FTC v BetterHelp: proposed order 2 March 2023, final approval 14 July 2023, **$7.8 million** in consumer refunds; the FTC treated ordinary identifiers as health data because of the service's therapeutic purpose.
- Crisis Text Line / Loris.ai: reported by Politico 28 January 2022; data sharing ended and deletion requested within days.
- Rocher, Hendrickx & de Montjoye (2019), "Estimating the success of re-identifications in incomplete datasets using generative models", *Nature Communications*, DOI 10.1038/s41467-019-10933-3 — 99.98% of Americans correctly re-identifiable from 15 demographic attributes.
- NIST CSF 2.0 (CSWP 29, 26 February 2024); NIST SP 800-61r3 (3 April 2025, superseding Rev. 2); NIST Privacy Framework 1.0 current, 1.1 still draft; CIS Controls v8.1 IG1 = 56 safeguards; OWASP Top 10:2025 final; OWASP ASVS 5.0.0 (May 2025); ISO/IEC 27001:2022 with the 2013 transition closed 31 October 2025.
- Koren, Bell & Volinsky, "Matrix Factorization Techniques for Recommender Systems", *IEEE Computer* 42(8):42–49, August 2009.
- October Health (formerly Panda): Alon Lits, first GM of Uber in sub-Saharan Africa; Allan Sweidan, co-founder of the Akeso psychiatric group, described as a clinical psychologist on a lighter source; Bonitas the first medical aid to offer it. The "15% month-on-month improvement" line is a September 2023 company statement in a rewards-programme announcement, with no methodology.
- Vimbo Health: self-guided CBT app adapted for African context, supporting English, Zulu, Sesotho and Afrikaans.

## Method and limits

Four checks ran in parallel, each restricted to sources retrieved during the check. Publisher pages for several PMC and JMIR articles blocked automated retrieval, so those verdicts rest on mirrors — PDF hosts, Semantic Scholar, PubMed metadata — as noted per item above. Nothing here was confirmed from memory. The five research PDFs in `/docs` are page scans with no text layer and were not part of this check; their contents remain unverified.
