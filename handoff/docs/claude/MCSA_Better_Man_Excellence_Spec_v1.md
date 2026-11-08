# MCSA Better Man Excellence Spec v1 (7 Nov 2026)

**Status:** PROPOSAL. The operator asked for this spec (7 Nov). Nothing in it is decided until the operator confirms it. Where it touches a LOCKED rule, the rule stands. Canonical decisions win over this doc.

**Goal (operator):** the self-improvement side of MCSA (Better Man: My plans · Tools · Journal · Courses · Pros) should be "flawless, highly rewarding, hyper-personalised, effective" and "best in market".

## 0. Limits (read first)
- **Nobody can guarantee "flawless" or "best in market".** This spec turns both into things we can measure and beat in the pilot, then report honestly.
- **Benchmarks aren't like-for-like.** The figures below come from different populations, definitions and study designs. Several were written by the companies themselves. They show what bars exist, not a fair league table.
- **Several sources were only partly read:**
  - the Vimbo paper: about 40% verbatim; later retention points from a summary;
  - Baumel 2019: abstract and early results verbatim;
  - Flett (Headspace and Smiling Mind) and Man Therapy: press releases only;
  - October Health: no outcome source could be read;
  - Finch: a quick search found no peer-reviewed data.
- **Older evidence** (Brown 2016, Six 2021, Furukawa 2021, Tong 2024, Baykoca 2026, Gollwitzer & Sheeran 2006, Wang et al. 2021) comes from the project's evidence docs. It was not re-opened for this spec.
- **AI personalisation is OPEN** (§4.4). The operator reopened it on 7 Nov.

## 1. What the market achieves (benchmarks to beat)

| Product / study | What was measured | Figure | Strength of evidence |
|---|---|---|---|
| Mental-health apps in the wild (Baumel et al. 2019, JMIR 21(9):e14567; 93 apps, SimilarWeb panel) | Retention | Median day-15 3.9%, day-30 3.3%; open rate 4.0% a day | Real-world usage data. Peer-support apps were best (day-30 8.9%, open rate 17%), but from only 2 apps; trackers 6.1%; breathing apps 0.0% |
| Vimbo, South Africa (Steyn & Slabbert 2025, JMIR Form Res 9:e54216) | Retention and use, 12 weeks | 69% (77/112) entered a second set of measures; 5% (6/112) retained at 12 weeks; on average 30% of prescribed content completed | Single-arm pilot, English only, authors linked to Vimbo |
| Wysa for Chronic Pain (Sinha, Cheng & Kadaba 2022, JMIR Form Res 6(5):e37302) | Retention | Median 51 days; 70% at 30 days; about 4 sessions a week (n = 49) | Single arm, no comparison group; two authors are Wysa employees with equity |
| Headspace and Smiling Mind (Flett et al., Mindfulness; Otago news release, 2018) | Use and outcomes | Use "dropped markedly" once it was voluntary; "modest improvements" vs control | RCT, n = 208 students; release only, no figures |
| HeadsUpGuys (Ogrodniczuk, Beharry & Oliffe 2021, Am J Men's Health 15) | Web analytics, 5 years | 1.67 million users; about 1 in 10 sessions lasted 3 minutes or more; 73% on mobile | Analytics only, no outcomes |
| Man Therapy (Univ. of Maryland and Grit Digital Health release, Dec 2022) | RCT, 554 men aged 25–64 | Reported reductions in depression and suicidal ideation, and better help-seeking (no figures in the release) | Press release; journal not named |
| Woebot (STAT, 2 Jul 2025) | — | Consumer app shut down in 2025. The founder cited the cost of meeting FDA requirements, and LLMs the FDA "hasn't yet figured out how to regulate". | Founder's account. The lesson: AI therapy claims carry regulatory risk |
| October Health | — | No independent outcome data found. The project's earlier note records only a company statement ("15% month-on-month improvement"). | Company claim |

**Reading:** the published bar for keeping men engaged is low. Day-30 retention in the wild is about 3–9%, and Vimbo kept 5% at 12 weeks. The best results come with **people in the loop** (peer support, guided programmes). No product has published independent, long-term evidence for South African men. That gap is MCSA's opportunity, and it can only be claimed with our own pilot data.

## 2. What "best in market" means for MCSA (measures)

Targets are set after the pilot baseline (canonical, 28 Oct). The "bar to beat" column is the best comparable published figure; the "aim" column is judgement, not a standard.

| Measure | Bar to beat | Aim (judgement) |
|---|---|---|
| Men still active at day 30, all men | 8.9% (best published peer-support figure) | 20% or more |
| Men who start a Plan, still active at 12 weeks | 5% (Vimbo) | 25% or more |
| Men who finish a Plan with at least one confirmed real-life action | none published | set after pilot |
| "Did that help?" = Yes or A bit, after tools and lessons | none published | 70% or more |
| Time from first open to first useful action | under 2 minutes (Experience Excellence plan) | under 2 minutes |
| A validated wellbeing or symptom change (ethics-approved, opt-in) | Vimbo reported recovery, but its figures aren't confirmed | set after pilot; reported with method, group size and hidden cells |

Every measure comes from confirmed events, never ranks men, and is never shown to a man as a score of his mind (canonical, 27 Oct).

## 3. Built on what works (design rules)
1. **People plus nudges, not points.**
   - Combining human and automated encouragement cut dropout (Furukawa 2021).
   - Guided programmes kept more people than automated ones: 77.5% vs 67.9% (Brown 2016).
   - Gamification showed no link to results or adherence (Six 2021).

   So every Plan offers, once and opt-in, a person to check in: his grootman weekly, a crew-mate or a co-signer. Man Power stays out of Plans (29 Oct).
2. **Beat the week-2 cliff.**
   - Planned, warm touchpoints at day 3, day 7 and day 14 of a Plan.
   - A person first where he opted in; otherwise one reminder at a time he picked.
   - Quiet hours apply. No "about to break" messages.
3. **If–then planning in every Plan.** Implementation intentions (d = .65) and WOOP (g = .34) are already decided (24 Oct).
4. **A check before programmes.** Self-guided programmes did better with a human screen first: g .59 vs .41 (Tong 2024). Structured programmes start after the existing screening and consent steps.
5. **Competence first.** Ease and "I can do this" matter most for engagement (Baykoca 2026). That means:
   - steps small enough to finish today;
   - visible progress;
   - no learning curve (R17).
6. **The Plan shrinks instead of breaking.** If he misses steps, the app offers a smaller step ("Make it smaller?"), never a broken streak or a lost Plan.
7. **"Effective engagement", not more engagement.** We measure enough use to reach the outcome (Yardley 2016), never time in the app (24 Oct).
8. **Honest claims.** "Evidence-based" or "inspired by", never "proven"; wellbeing, never treatment (SAHPRA and MHRA line, 24–25 Oct).

## 4. Personalisation, in four layers

| Layer | What it uses | Status |
|---|---|---|
| 4.1 His choices | goals, "steady me / get me going", level, language, lesson length, reminder times, interests ("Make it work better for me", 26 Oct) | decided |
| 4.2 His own record, worked out on his phone | rules such as "because you finished X, try Y"; the Plan shrinks; tool suggestions from his "Did that help?" answers. Explainable, resettable, never guessing his state | decided (24 Oct, "good host") |
| 4.3 People | grootman check-ins, crew, co-signers, pro-set tasks, "Try this too" from brothers | decided |
| 4.4 AI | see the options below | **OPEN (operator, 7 Nov)** |

### 4.4 AI personalisation: options (operator to choose)
**The operator's idea (7 Nov):** "the ai can deal with individual men as data points rather than using identifiable metrics".

**A limit to know first (Claude, not legal advice):**
- Personalisation acts on one man. A record used to change *his* app can be linked back to him by design.
- Under POPIA, information only stops being personal if it **can't be re-identified**. A pseudonymous per-man record usually can be, and it's likely health-related, which makes it special personal information. The lawyer confirms.
- Re-identification is easier than it looks: 99.98% of Americans could be correctly re-identified from 15 demographic attributes (Rocher et al. 2019, Nature Communications).
- The FTC treated ordinary identifiers as health data in BetterHelp's case (2023).

| Option | How it works | Fits the LOCKED rules? | Feasibility |
|---|---|---|---|
| **B. Learn from the group, apply on his phone** (recommended) | AI looks only at de-identified group totals (k ≥ 10, opt-in, ethics-approved). A person reviews what it finds, and the findings become suggestion rules or content (e.g. "men who picked this goal often found this tool helped"). His phone matches the rules to his own data locally, so he is never an individual record in the AI. | Yes, if opt-in, ethics-approved and lawyer-cleared (24 Oct) | High; it is the existing research route (31 Oct) feeding layer 4.2 |
| **A. AI on his phone** | A small model runs on the phone; nothing leaves it | Yes (his data stays with him) | Unknown: model download size, cheap-phone speed and battery all need testing. Best experience mode only. Conflicts with "light on data" unless the model is very small |
| **C. Server AI on a pseudonymous per-man record** | Each man is an AI record under a code instead of his name | Only with opt-in, ethics, the lawyer and an s72 check if the model is offshore; probably still personal and special information | Possible technically; highest legal and trust risk. Not recommended now |

Under every option: **no AI on the crisis path (LOCKED)**, never guessing his state, every suggestion explainable ("because…") and resettable, and synthetic data until cleared.

## 5. Highly rewarding (self-determination theory, applied)
- **Competence:** "Your week" (actions only), days showed up, finished Plan steps, celebrations for real wins only (staged loaders only there).
- **Autonomy:** he picks goals, pace, reminders and who sees what; everything can be reset.
- **Relatedness:** crew, co-signers, shoutouts, "Try this too", grootman check-ins.
- **Not used:** random rewards, streak pressure, leaderboards of men, Man Power for Plans (all decided earlier).

## 6. Showing it works
- Pilot with the founding cohort, under ethics approval. Opt-in measures within the micro-survey limits.
- Report effects with method, group size and hidden cells (k ≥ 10). Report "not measured" rather than substitute an unvalidated measure (29 Oct).
- Compare against the §1 bars, and say plainly where the comparison isn't like-for-like.

## 7. "Flawless" in practice (quality gates per Better Man screen)
1. **State table:** loading, empty, error, offline, success; plus the 7 Nov "no doubt" rules (honest success, specific errors, no spinner without words, a way out of every empty state).
2. **R17 hallway test** with first-time men, without the tour.
3. **Copy audit:** H17 courtesy, plain words, five languages by native reviewers.
4. **Mobile checks:** 320 / 360 / 390 px, and the performance targets (emergency targets doc, T4).
5. **Weekly pilot fixes;** A/B tests on growth screens only, aggregate only (24 Oct).

## 8. Decisions for the operator
1. **AI personalisation:** option B (recommended), A, C, or none for now?
2. **Aims in §2:** accept as working aims until the pilot baseline?
3. **Week-2 touchpoints (day 3/7/14):** accept? Grootman time is part of the grootman role, which is still a §12.6 design stop.
4. **"The Plan shrinks instead of breaking":** accept?

## Sources (opened for this spec)
- [Baumel et al. 2019, JMIR](https://www.jmir.org/2019/9/e14567/XML)
- [Steyn & Slabbert 2025, JMIR Formative Research (Vimbo)](https://formative.jmir.org/2025/1/e54216)
- [Sinha, Cheng & Kadaba 2022, JMIR Formative Research (Wysa)](https://formative.jmir.org/2022/5/e37302/)
- [Ogrodniczuk, Beharry & Oliffe 2021 (HeadsUpGuys), DOAJ record](https://doaj.org/article/6adcfb785f814531bfdcc5b7ad465fbb)
- [Otago news release on Flett et al. (Headspace, Smiling Mind)](https://www.otago.ac.nz/news/newsroom/otago-study-finds-mindfulness-apps-can-improve-mental-health)
- [HLTH: Man Therapy research release, Dec 2022](https://hlth.com/insights/news/university-of-maryland-and-grit-digital-health-announce-new-research-on-man-therapy-2022-12-07)
- [Movember: Ahead of the Game release, 2021](https://movember.com/news/movember-program-proven-to-boost-the-mental-health-of-young-men) (no figures given)
- [STAT: Woebot shuts down, 2 Jul 2025](https://www.statnews.com/2025/07/02/woebot-mental-health-chatbot-shuts-down-founder-says-ai-moving-faster-than-regulators/)
