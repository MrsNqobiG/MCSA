# MCSA — Where every kind of non-LLM AI goes, and "His Net" (17 Oct 2026)

Status: PLAN. Nothing in this document is built. It extends `MCSA_Experience_Excellence_v1.md`.

## 0. Limits, stated first
- **The crisis-path rule decides placement.** CLAUDE.md §2 [LOCKED]: *"No AI, no ML model, no classifier anywhere on the crisis path."* Every method below is placed on one of three sides:
  - **Permitted on the crisis path.** Deterministic or symbolic, explainable, and it decides nothing about him.
  - **Off the crisis path only.** Learned models, under governance, with synthetic data for the demo.
  - **Excluded.** It conflicts with a locked rule (profiling, engagement optimisation, machine translation, experimenting on vulnerable users).
- **Lifting the lock would be a §12.5 stop: your decision, in writing.** I recommend keeping it. The reasons are SAHPRA's 2025 position on software that influences clinical decisions, and the 0.37 F1 for suicidality noted in your Invention Disclosure answers. One narrow option is set out in §1C so you can decide with the facts.
- **Calling rules "AI".** Rule-based expert systems, automated reasoning and optimisation are classical AI. That is a fair, accurate label for Track 2 if we say "rule-based / symbolic". Your Feature Walkthrough already ruled that the lexicon must **never** be presented as "AI clinical detection". Both can be true: *explainable, clinician-owned rules — classical AI that regulators can audit — and no learned model decides about a man.*
- **Reliability claims below are qualitative** unless a number is cited. Each method is proven only when its test exists in the repo.

---

## 1. The map

### 1A. On the crisis path: deterministic and symbolic methods (decide nothing about him)
| # | Method (AI family) | Exactly where | Why it's the most reliable choice there | Status |
|---|---|---|---|---|
| C1 | **Rule-based expert system** (classical AI) | Two-axis triage: clinician-owned tier rules (`config/triage.v0.json`). Reachability never lowers the tier | Every decision traces to a signed rule; no statistical drift; auditable | Built; CLINICIAN-UNSIGNED |
| C2 | **Multilingual misspelling-proof matcher** (fuzzy string matching: edit distance + phonetic keys + an SMS/kasi spelling normaliser) | The pre-sort that raises a **human** review item, never a decision. Built against the clinician's word list in 5 languages | Lifts the measured **0% recall on misspelt and SMS-style posts** (RS2) while staying explainable: "matched 'kil myslf' → 'kill myself' (edit distance 2)" | Proposal exists (G1); needs clinician sign-off on the variants plus a measured false-match rate |
| C3 | **Automated reasoning / model checking** (symbolic AI, using SAT solving) | The crisis ticket's state machine (Alloy model, L82–83), plus **property-based tests** (fast-check, already a dev dependency) on the claim/lease/fallback logic | Proves for *all* cases that a ticket can't be lost, double-claimed or silently dropped. Tests only show some cases | Alloy built and run in CI; property tests to add |
| C4 | **State estimation** (signal processing: moving averages and a simple filter over response times and failures) | Signal-aware ticket delivery: **send now → retry → keep on the phone → a pre-filled SMS to a helpline that he taps himself** | Picks the fastest route without guessing about him; the numbers are always shown first | New (F-009 A+B + this) |
| C5 | **Queueing theory** (Erlang C) + **constraint optimisation** (integer programming for the rota) + **discrete-event simulation** (`tools/roster-sim.mjs`) | How many experts are on call per hour so a ticket is claimed within N seconds; the rota is built to meet it | Decades-old maths used by call centres; outputs a staffing plan, never a judgement about a man | Simulator built; Erlang C and the optimiser are new |
| C6 | **Deterministic alert routing** (rules) | Order of the fallback alert: same language first, then on-call status, then backup roster. **Every on-call expert still gets the broadcast** (LOCKED); only the push/SMS *order* is ruled | Explainable; can only add speed, never remove anyone | New |

### 1B. Off the crisis path: learned models (governed; synthetic data in the demo)
| # | Method (AI family) | Exactly where | Guardrail |
|---|---|---|---|
| O1 | **Forecasting** (gradient-boosted trees, e.g. XGBoost, or seasonal time series) | Predict busy hours (month-end, holidays, after big matches) from **aggregate, de-identified counts** to feed C5 | No individual data; only cohorts of 10 or more (decided) |
| O2 | **Anomaly detection** (isolation forest / CUSUM on top of the existing 10 Block M detectors) | System health: sync-failure spikes, queue backlogs, unclaimed-ticket trends, offline-delivery delays | Watches the system, never members |
| O3 | **Clustering** (k-means) | **Network telemetry only** (device class × failure pattern) to find where the app breaks on bad signal | **Never on members or their content** (profiling is locked out) |
| O4 | **Near-duplicate detection** (MinHash/SimHash) + **rate statistics** | Spam floods, fake-distress floods, directory dedupe; bot heuristics on sign-ups | Flags for humans; never on the help route |
| O5 | **Computer vision: OCR** | Professional verification: read the registration number off an uploaded certificate to pre-fill the HPCSA iRegister / SACSSP lookup. **A human decides** | No face matching: biometrics are special personal information (POPIA s26). A human compares the selfie with the ID |
| O6 | **Text-to-speech** (neural or the phone's own voices) | Read-aloud of lessons, webinars, the help card and the composer, in 5 languages | On-device where possible; no member text sent to a server; your TTS provider research doc applies |
| O7 | **Speech recognition** (ASR) | (a) He speaks instead of types, using the phone's own dictation; (b) professional session transcription stays **behind the existing legal gate** (operator decision, 30 Sep) | (b) needs the AI addendum; never on crisis content |
| O8 | **Semantic search** (BERT-type embeddings) | Search across **public** content: lessons, webinars, directory | Public content only; his queries are not stored |
| O9 | **Synthetic data generation** (statistical or GAN-based) | Demo datasets and an institutional sandbox | UK Statistics Authority: check synthetic data for disclosure before release |
| O10 | **Moderator assist** (already built, L75) | Suggestions on **synthetic demo posts only**, labelled; the moderator decides | Existing legal gate; `ai-boundary` audit |

### 1C. The one narrow option that would need you to lift the lock in writing (§12.5)
**A "help-only" probabilistic model.** For example, a Bayesian estimate of whether a ticket will be claimed in time, used **only to page the backup roster *earlier***.
- It can only **add** help. It never lowers a tier, delays anything or withholds the numbers.
- **For:** it could shorten time-to-human.
- **Against:**
  - it is still a model on the crisis path, which is what judges, regulators and your own pitch say you refused;
  - C4 to C6 deliver most of the same gain deterministically.
- **My recommendation:** don't lift the lock for the competition; revisit with a clinician after the pilot. Confidence medium: it's a judgement about framing and risk, not a measured fact.

### 1D. Excluded (they conflict with a locked rule or the evidence)
- **Behavioural recommender feeds** (TikTok/Netflix style): profiling, and engagement optimisation.
- **Reinforcement learning or bandits** tuning reminders or content: experimenting on vulnerable men to maximise engagement.
- **Sentiment or emotion classifiers on posts:** ML on crisis-adjacent content.
- **Machine translation of men's words or UI strings:** CLAUDE.md §9.
- **Face recognition:** biometrics, POPIA s26.
- **Image models** (diffusion, segmentation) on member content: MCSA allows no photos.
- **Graph neural networks:** no graph problem that simple graph algorithms don't solve. Referral routing uses deterministic matching.

### 1E. The Track 2 / Track 3 pitch line
> **Track 2 — AI where it's safe, proof where life is at stake.** Learned models forecast demand, watch system health, read credentials for human checkers and read lessons aloud. On the crisis path, only explainable, clinician-owned rules and mathematically verified logic run. Nothing learned decides about a man.
>
> **Track 3 — a referral pathway that works on no signal and can't lose a ticket.** Formally verified, POPIA-native, measured time-to-human.

---

## 2. "His Net": people on MCSA who can catch him

**Operator request (17 Oct):** *"give an option for the man to add people to his 'net' (people on the app who can catch him when he's falling… they can get notified when he needs support)".*

**Evidence anchor.** Step 4 of the Stanley-Brown Safety Plan is *"People whom I can ask for help"* ([template](https://dbhds.ar.virginia.gov/assets/doc/bh/msmvf/brown_stanleysafetyplantemplate.pdf)). In Stanley et al., *JAMA Psychiatry* 2018;75(9):894–900 (about 1,200 patients, VHA emergency departments), the safety-planning intervention with follow-up calls was linked to **about half the suicidal behaviour** of usual care, and about twice the mental-health appointment attendance ([SPRC summary](https://sprc.org/?p=11015)). The SPRC page does not say the study was randomised.
- **Copyright:** the template is ©2008 Stanley & Brown — *"No portion… may be reproduced without their express permission."* We can design our own net, inspired by the evidence, without copying the template. A full safety-plan feature needs their permission.
- **Scope of the evidence:** it supports safety *planning* as a clinical intervention. A peer-notification feature has **no direct evidence**, so it must be evaluated in the pilot.

**Design (proposed; decisions in §3):**
1. **Mutual consent.** He invites a member by handle and the member accepts. Either can leave at any time, silently. Pseudonymous: no phone numbers, no location.
2. **Size cap:** a small number (proposed 5 — judgement, not sourced).
3. **He triggers it, never an algorithm.** A "Call my net" button. After a "heavy" check-in or "I'm not safe", he is **asked** "Let your net know?" and he decides. Nothing is inferred and nothing is sent automatically (consistent with the crisis-path rule).
4. **What net members receive:** "<handle> asked for support — check in with him", plus an optional line he writes. No mood, no post, no crisis detail.
5. **Every notification carries a "How to respond" card**: listen, don't judge, the help numbers, "if he's in danger, call…".
6. **The net never replaces the crisis path.** The numbers show first, and the ticket path runs as designed. The net is *in addition*.
7. **Offline:** the request queues like other writes (one-time ID), and his screen says "not sent yet".
8. **Safeguards:**
   - no read receipts that pressure him;
   - net members see no history;
   - anyone can be removed;
   - an abuse check (coercive control is possible), with the moderators' report route available;
   - net size and alerts are **never** used in analytics about him.
9. **Net members' wellbeing:** a gentle cap on alerts per member per week, and a pointer to their own support.

---

## 3. Decisions recorded today
- **Tracks:** design and build for **both Track 2 and Track 3** (the application's track is unknown).
- **No-account access:** none for lessons or check-ins. **Free webinars without an account**, in **audio or video, his choice** (audio by default with a data warning on video, plus a transcript and read-aloud).
- **Streaks:** replaced by a no-loss "days you showed up" history.
- **Crisis alert backup:** **both** push and SMS fallback (push first, SMS if still unclaimed after N seconds). Push needs a dependency (§12.3 stop: shown before install). SMS needs a provider (cost; it gets the expert's number, never the man's).
- **Data-free access:** later, after the competition. The pitch says **we will approach a reverse-billing provider**, and says what it enables. Never "we are in talks".
- **Non-LLM AI:** all four crisis-path methods (C2–C5) approved, plus "all the most useful and reliable methods in their most reliable places" → this document.
- **Consultations:** hybrid (in-app plus an in-person referral option), with the lawyer to confirm HPCSA Booklet 10. **New feature: His Net** (§2).
- **Booking identity:** shared with consent, with that one professional only.
- **Statutory-report route:** build now; wording UNSIGNED until the lawyer reviews.

## 4. His Net and safety-plan decisions (17 Oct, second batch)
- **What net members receive:** his handle + "asked for support" + an optional line he writes, plus the "How to respond" card with the numbers. No mood, no post, no crisis detail.
- **Trigger:** **only his own "Call my net" button.** No prompts after a check-in or after "I'm not safe".
- **Members:** other MCSA members, mutual acceptance, **up to 5**, plus **his grootman if both consent**. Grootman features are a §12.6 design stop, so that part is designed and shown to you before it's built.
- **Safety plan:** **we design our own**, inspired by the evidence (warning signs → his own coping steps → people and places → people to ask (his Net) → professionals and lines → making his space safer). Our own wording; a clinician reviews it (UNSIGNED until then). It is not called or presented as "Stanley-Brown", and no part of their template is reproduced.
