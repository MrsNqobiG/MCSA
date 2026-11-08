# MCSA — Running costs (tech + AI) and "Man Power" (19 Oct 2026)

Status: ESTIMATE + PROPOSAL. Prices come from the sources linked, fetched 19 Oct 2026. The volumes are **placeholders** (labelled ASSUMPTION), not measurements. Amounts are in USD because no exchange rate was verified; SMS is in rand as quoted.

## 0. Limits, stated first
- **Technology only.** People cost far more: on-call professionals, moderators, the lawyer, the pen-test. The staffing maths with cited sources is still outstanding.
- **Pilot scale is assumed at 1,000 men** (ASSUMPTION). Every line scales from that.
- **Not costed:**
  - session transcription (behind the legal gate);
  - voice calls;
  - power-cut schedule data;
  - a pen-test;
  - Fly's Managed Postgres in Johannesburg (whether it's offered there is **not checked**).
- **Johannesburg machine prices are my calculation:** the US list price × Fly's regional multiplier, which the docs give as about 1.30× for jnb. They aren't listed prices.

## 1. Monthly running cost, pilot of 1,000 men
| Item | Basis | Per month |
|---|---|---|
| App servers: 2 × shared-cpu-1x 512 MB, Johannesburg | $3.69 × 1.30 × 2 ([Fly](https://docs.fly.io/about/pricing)) | **≈ $9.59** |
| Database, option A: self-run Postgres on a 1 GB machine + 10 GB volume | $6.70 × 1.30 + 10 × $0.15 | **≈ $10.21** (we run backups ourselves) |
| Database, option B: Fly Managed Postgres, Basic | from $38 ([Fly](https://docs.fly.io/about/pricing)); jnb availability not checked | **≥ $38** |
| Data out to phones | 5 GB × $0.12 (Africa); 5 MB per man per month = ASSUMPTION | **≈ $0.60** |
| Statistical and rule methods: matcher, forecasts, outage detection, BM25, spaced repetition, dead-zone forecast, disclosure checks, synthetic data | Run on the servers above or on phones | **≈ $0 extra** |
| Read-aloud | The phone's own voices | **$0** |
| Moderator AI (report summaries): **NOT USED for now** (19 Oct: no cash; rules only). Kept for reference if chosen later: Claude Haiku 4.5: $1/M input, $5/M output ([finout, verified 28 May 2026](https://finout.io/blog/anthropic-api-pricing)). 1,500 in + 200 out per call = $0.0025; 2,000 calls = ASSUMPTION | **≈ $5** ($2.50 with the 50% batch discount) |
| Course-outline drafting for pros | Sonnet 4.6: $3/M input, $15/M output; about $0.135 per paper | **cents** |
| Booking reminders by SMS (optional) | R0.14 excl. VAT per SMS (cheapest provider in [ITWeb, 30 Jul 2026](https://www.itweb.co.za/article/new-price-comparison-reveals-sas-cheapest-bulk-sms-provider/xA9POvNE6a9qo4J8)). 300 bookings × 3 messages × 2 people = ASSUMPTION | **≈ R252** excl. VAT |
| Push / in-app reminders | No per-message charge known to me (**unverified**) | ≈ $0 |
| Laya (roadmap only) | 1–2 GB machine, Johannesburg | $8.71–$16.51 |

**One-off per new man: the generated avatar** (2 attempts + about 10% do-overs ≈ 2,200 images per 1,000 men, ASSUMPTION; [OpenAI image prices](https://pricepertoken.com/gpt-image-pricing)):
- gpt-image-1-mini, low quality: $0.005 each → **≈ $11**;
- gpt-image-1.5, low: $0.009 → **≈ $20**;
- gpt-image-1.5, medium: $0.034 → **≈ $75**.
- Note: gpt-image-1 retires 23 Oct 2026 per that page. Any OpenAI option is likely a **cross-border transfer (POPIA s72)**; no SA region was found on 4 Oct.

**Ballpark for the tech at 1,000 men:** about **$25–$60 a month**, plus about $11–$75 once for avatars, plus SMS if used. The range depends mostly on the database choice.

**The competition demo costs about $0 in AI.** Avatars are pre-made, the moderator AI runs on synthetic data, and everything else is statistics and rules.

## 2. What would make costs jump (watch list)
1. **Putting a large AI model in an everyday path** (every post, every message). This is ruled out already for safety, and it also protects cost.
2. **SMS as the default** instead of push and in-app.
3. **Unlimited avatar re-rolls.** The cap matters for both cost and energy.
4. **Session transcription** (not costed; legal gate).
5. **Managed database tiers** as data grows.
6. **Human staffing**, which is the real cost driver (staffing maths outstanding).

**Controls:** a monthly AI spend cap in config; per-feature cost logging; a rule that the AI switches off when the cap is hit, with **help and the crisis path never affected** because they use no AI.

---

## 3. "Man Power": the MCSA reward currency (proposal)
> **Superseded 29 Oct (operator):** Man Power is never spent. Its only use is a man's share of his Fireside's challenge score: no discounts, codes, rand value, wallet or partner rewards. The earning rules here were also replaced on 25 Oct (four kinds, once a day each). The brother's fund stays, sponsor-funded. Without redemption, the Consumer Protection Act s35 note below may no longer apply (lawyer to confirm). Current rules: `claude/MCSA_CANONICAL_DECISIONS.md`.

**Idea (operator, 19 Oct):** men earn "Man Power" and spend it on discounts for conference tickets and merch, with partner rewards later.

### Earn: only for things he chose that build him up
- a **co-signed** SMART goal completed with its reflection (self-approved goals earn none; Better Man tab spec §3.2);
- the weekly look-back reflection (19 Oct, Q-C2b);
- a course or webinar finished;
- a crew huddle attended;
- attending a conference or link-up (checked in on the day);
- a shoutout received;
- a "pass it down" answer that brothers marked helpful.

### Never earn for (keeps it inside our rules)
- **Daily check-ins.** Rewards would push men to tap a mood they don't feel, which spoils the check-in and the research data (R3).
- **Using help, a rally, "I'm worried", a booking or the crisis path.** Help is never a game.
- **Time in the app, streaks, number of posts, or reactions given.**
- **Answering research questionnaires.** Research thank-yous are separate, and the ethics committee decides them.

### Rules
- No loss, no streaks, no countdowns. **Never expires** (operator, 19 Oct).
- **Can't be bought, sold or transferred.** This stops scams, bot farming and pressure between men.
- A weekly earning cap. Earning comes from **verified** actions (an event check-in, a finished course), so bots can't farm it.
- His balance is private. No leaderboard.
- **The law:** SA's Consumer Protection Act s35 treats loyalty credits as "a legal medium of exchange" in the programme. The offer must clearly state the programme's nature, the goods, how to earn and redeem, and where and when. Supply must be sufficient. Any blackout needs 20 business days' notice and can't total more than 90 days a year ([CPA s35](https://www.acts.co.za/consumer-protection/35_customer_loyalty_programmes)). Whether it applies to MCSA's exact set-up is a lawyer question.
- **Partners later** (data bundles, retailers): they fund rewards and only ever see group totals.

## 4. The "safe HealthLeap" proposal
Already back in, as **R9** in `MCSA_Research_Programme_and_AI_DDIL_v1.md` (kept on 19 Oct):
- a voluntary questionnaire (PHQ-8, or PHQ-9 only with a clinician-run crisis route for question 9);
- a later diagnosis he chooses to share, linked by research ID only;
- results reported as group totals;
- never shown to him or acted on automatically;
- clinician-governed and approved by the ethics committee first.

## 5. Operator decisions
(filled in as answered)
- **Man Power earn rules: as proposed.** Earn for goals, courses, huddles, events, shoutouts received and helpful pass-it-downs. Never for check-ins, help, time in the app, posts or research answers.
- **Man Power never expires.** The lawyer checks the accounting side later.
- **Database / hosting: "we have no cash rn."** Nothing paid is chosen. Fly.io has **no free tier** for new organisations, only a trial of up to 2 hours of machine time or 7 days ([Fly](https://docs.fly.io/about/pricing)). Zero-cost options are in §6.
- **Avatar model after the competition:** the cheapest model that matches the house style, tested first. Likely offshore, so the lawyer checks s72 before go-live.

## 6. Zero-cash path (until funding arrives)
- **The demo needs no paid hosting.** The app runs on the laptop, and the demo phone is mostly **offline** by design.
- **One snag:** the phone must install the app once from a secure (HTTPS) address. Options, none chosen:
  - (a) a free secure tunnel from the laptop (a third-party tool: dependency stop);
  - (b) a free hosting tier elsewhere (current terms **not checked**);
  - (c) hosting credits from CPUT, the incubator or a startup programme (terms **not checked**).
- **Synthetic data only means no personal information is involved,** so hosting outside SA for the demo raises no POPIA s72 issue. Real users need SA hosting and a paid plan.
- **AI spend for the demo: $0.** Avatars are pre-made, the AI runs in synthetic mode, and everything else is rules and statistics.
