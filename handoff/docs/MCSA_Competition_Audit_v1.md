# Men's Conference SA — Project Audit Against the Competition Goal

**Version 1 · 3 September 2026 · 22 days to deadline (25 Sept, 23:59 SAST)**

**The goal audited against:** win one of the three Category A (TRL 4–7) awards in the 2026 SA MedTech Innovation Challenge — R650k / R350k / R200k — and place the project on a credible path to the long-term care-network vision.

---

## Limitations first

- **The scoring rubric, submission artefacts and track structure are unverified.** The Pre-Application Guidelines PDF could not be retrieved. The three "tracks" come from your own Competition_Prep note, not from any source I could open. Every finding that mentions scoring is therefore against the *public framing* of the challenge, not its actual rubric. Read the PDF before acting on anything scoring-related.
- **Nine research documents (~65 scan pages) were not read.** The audit covers the six core strategy documents in full, the triage brief's first page, the screen map, the home mockup, and the Competition_Prep note. Documents still say "ManCaveSA"; I have not silently renamed them in quotes.
- **Effort estimates are judgment.** I have not seen your code or your team's velocity. "Days" below means calendar days of one focused person and should be re-priced by whoever is building.
- **Legal and regulatory statements are reasoned readings, not opinions of counsel.**
- Verdict scale: **ALIGNED** (helps the goal as-is) · **MISALIGNED** (actively hurts) · **GAP** (missing, and the panel will notice) · **OVER-BUILT** (good design, wrong investment for 22 days).

---

## Summary verdict

The design is unusually complete and, on its own terms, sound — your Business Audit's own line that the estate is "finished to committee grade" is fair. **The problem is not the design. It is that the project was designed to be a good product, and it now has to be re-presented as a medtech entry, in 22 days, to a device-and-diagnostics panel, in an AI-framed competition.** Five things dominate: no named clinician; minors and ethics both OPEN; a prototype whose specified hero is the social feed rather than the referral path; an AI position that reads as absence; and an eligibility route that is unconfirmed and shared with a second entry.

Every one of these is fixable inside 22 days. None of them requires new design. They require decisions, three phone calls, and a re-ordering of what gets built first.

---

## A. Positioning and framing

**Finding.** Every document presents MCSA as a men's development platform with a clinical safety net — a community product. The competition's own words are "diagnostic, therapeutic, and assistive technologies," "resource-constrained healthcare environments," and its partners are MDMSA, SALDA, SAMED, UCT MedTech Labs and MeDDIC — device and diagnostics bodies. A panel drawn from those bodies will read "community app" as consumer, not medtech.

**Verdict: MISALIGNED** (for this audience; the product itself is fine).

**Optimal alternative.** Invert the framing for the entry without changing the product: **MCSA is offline-first crisis triage and referral infrastructure for the segment the health system cannot reach, with a peer community as its front door.** The feed becomes the acquisition mechanism for the referral layer, not the product. Every slide, the video, and the first paragraph of the application lead with the crisis-to-care path and the treatment gap (fewer than 1,000 psychiatrists for 62 million people; SADAG's line taking 600+ calls a day).

**Cost:** 0 build days; 1–2 days of narrative rework. **Confidence:** high that the reframe is right; unknown how the actual rubric weights it.

---

## B. Eligibility and entity structure

**Finding.** Eligibility runs through one PhD partner who has a second, separate entry in the same competition. Whether one supervisor or institution may back two entries, and whether an incubated company attached to a lecturer counts as a "university-based research team," are both unconfirmed in any public material.

**Verdict: GAP — binary and unresolved.** If the answer is no, nothing else in this audit matters.

**Optimal alternative.** Written confirmation from the organisers this week (Jayde Barends, CPUT, per your note) on both questions. In parallel, establish a fallback: the eligibility list includes "SMMEs registered in South Africa" — if MCSA has or can quickly get a CIPC registration, that is a second, independent route that does not depend on the partner's entry count. Decide the route by 10 September.

**Cost:** 1 day of correspondence; CIPC registration if needed is days, not weeks. **Confidence:** high that this is the first thing to do.

---

## C. The AI position

**Finding.** "AI-free at launch" is your most carefully argued decision and, against SAHPRA's September 2025 guidance and the 2025–26 regulatory climate, it is the *correct* clinical position. But as presented it reads as an absence in a competition whose banner says "leverage AI." The documents argue why AI was removed; they do not show where algorithms legitimately live.

**Verdict: MISALIGNED in presentation, ALIGNED in substance.**

**Optimal alternative.** The hybrid position, stated in one sentence and then proven: *AI and algorithms where they are safe; humans where the stakes are life.* Concretely, three algorithmic components, all off the crisis path:

1. **Measurement-based practitioner matching** — anchored on Constantino et al., *JAMA Psychiatry* 2021 (d = 0.75; larger effect for minority patients). At submission: the outcome instrumentation is built and the matching design is specified; you are honestly pre-data.
2. **Trust-weighted community verification signal** for the resource directory (see H).
3. **The lexicon pre-sort** you already have, re-described accurately as a rules-based routing aid with a human owning every outcome.

And the crisis path stays exactly as designed — human-gated, AI-free, framed as a deliberate SaMD-risk decision with the SAHPRA guidance cited.

Do **not** add a chatbot, a classifier on crisis text, or personality profiling. Each one moves you toward Class C/D SaMD and destroys finding F.

**Cost:** 2–4 build days for instrumentation stubs; 1 day narrative. **Confidence:** high on the substance; moderate that it satisfies an unseen rubric.

---

## D. Prototype scope and the demo

**Finding.** The screen map specifies 18 screens with the home feed as the completed Tier-1 hero. The Master Decision Record's feature ordering follows product logic (onboarding → feed → rooms → experts). For a 22-day build judged by a medtech panel, that ordering builds the least differentiated thing first.

**Verdict: OVER-BUILT in the wrong direction.**

**Optimal alternative.** Build the **crisis-to-care spine end to end, and build nothing else properly.** In order:

1. Offline crisis card (sub-50KB, JS-off, click-to-call) — you already have this specified and it is your single most memorable demo moment.
2. "I need help now" → Axis A/B triage capture → Tier-1 broadcast → first-to-claim by an on-call expert → timeout fallback. Real, working, with a second phone playing the expert.
3. Free-resource directory with verified crisis tier, freshness dates, and the "did this help?" signal.
4. Practitioner directory with structured disclosure and the outcome-instrumentation stubs.
5. Home feed and one room — as context, using the existing mockup, with demo-data banner.

Everything else on the screen map becomes a labelled wireframe. **The demo video shows a three-year-old Android on an empty prepaid balance reaching a human in under three taps.** That is the whole pitch in twenty seconds.

**Cost:** this *is* the 22 days. **Confidence:** high that spine-first is right; effort is your call.

---

## E. Clinical authority

**Finding (verified by reconstruction).** Across all six strategy documents there is no named clinician, psychologist, psychiatrist or clinical advisor. The triage brief was "prepared for a PhD-in-entrepreneurship partner and a university ethics committee." Your closest domestic comparator, October Health, has a clinical psychologist co-founder who also co-founded a psychiatric hospital group.

**Verdict: GAP — the largest single credibility gap for this panel.**

**Optimal alternative.** One named clinical advisor by 15 September — a registered psychologist or psychiatrist who will let their name appear on the entry and, ideally, sign a short letter saying they have reviewed the triage model. Routes: the PhD partner's university health-sciences faculty; SADAG's clinical network; the university's student counselling service. It does not need to be a co-founder. It needs to be a name with an HPCSA number.

**Cost:** 0 build days; several conversations. **Confidence:** high that this moves the score more than any feature.

---

## F. Minors, ethics clearance and safeguarding

**Finding (verified by reconstruction).** Users include 16–17-year-olds. Your own documents mark the lawful basis for minors as "OPEN, lawyer + REC" and the ethics-committee route as open. Retention of crisis tickets is an OPEN ethics item. A clinical panel will find these before they find anything else.

**Verdict: GAP.**

**Optimal alternative — two options, you choose:**

- **Option F1 (recommended for the entry): 18+ for the prototype and the competition; minors as a roadmap phase explicitly gated on ethics clearance.** This removes every OPEN item from the safeguarding column in one move, is honest, and is what a panel would advise anyway. It costs you nothing at TRL 4–7 because you have no minor users yet.
- **Option F2: keep 16–17 in scope and submit the ethics application now.** Even a submitted-and-pending application is worth showing. But you carry every OPEN item into the judging room.

Either way, add a one-page **safeguarding protocol** to the submission pack: who is a competent person, mandatory-reporting handling under the Children's Act, and the DM moderation stance you already decided.

**Cost:** F1 ≈ 0.5 day; F2 ≈ 3–5 days plus committee timelines you don't control. **Confidence:** high that F1 is the better competition move; you know the mission trade-off better than I do.

---

## G. Regulatory posture

**Finding.** The "not a medical device" position is strong — the triage pre-sorts, humans decide, the product signposts and connects. But some screen and feature names undercut it. "Post + triage moment" and "screening" language read as assessment. The lexicon is described in places as detecting distress.

**Verdict: ALIGNED, with wording risk.**

**Optimal alternative.** (1) Write the **intended-use statement** now — one paragraph, stating the product provides information, peer support and connection to human services, makes no diagnosis, assessment or treatment claim, and that all clinical judgments are made by humans outside the software. (2) Rename anything that says screen, detect, assess or triage-as-verb to route, sort, flag, connect. (3) Ask the clinical advisor from E, or a regulatory consultant, for a two-page written opinion. (4) Put the SAHPRA September 2025 guidance in the appendix and show you designed against it.

**Cost:** 1 day. **Confidence:** medium-high that the position holds; SAHPRA decides, not you or me.

---

## H. Free-resource directory and verification network

**Finding.** Not in the current documents; added in this conversation. Directly addresses "resource-constrained healthcare environments." Live check found SADAG contact numbers disagreeing across seven sources — the staleness risk is real, not theoretical.

**Verdict: ALIGNED — strongest addition available.**

**Optimal alternative.** For 25 September: a verified core (crisis tier plus three or four domains at national level, every number dialled by a human, ~50–80 entries), visible verified-on dates, the "did this help?" signal, and the rotating-slice verification protocol documented with **one pilot cycle actually run** and its mismatch rate reported. Crisis-tier entries are never mutable by crowd signal — human review only. Federate to SADAG's referral list and HealthSites rather than owning records. Recruit verifiers as service-learning students through the PhD partner's faculty — this also strengthens the university-based claim in B.

**Cost:** 3–4 build days; ~10 hours of dialling; 1 pilot cycle. **Confidence:** high.

---

## I. Evidence and validation

**Finding.** Zero users, zero outcome data, no usability testing recorded. Vimbo Health, the domestic comparator most likely to be cited against you, has a peer-reviewed pilot in *JMIR Formative Research* with 69% two-week retention.

**Verdict: GAP.**

**Optimal alternative.** A **micro-pilot**: 10–20 men from the target segment, real cheap phones, the crisis spine and directory, structured observation, one week. Report task completion, time-to-human, and what broke — honestly, including the failures. Ten real users with real numbers beats a hundred projected ones. Run it days 12–19 so results make the submission.

**Cost:** 2 days to run, 1 to write up. **Confidence:** high that any real data changes the read; low confidence on what the data will say.

---

## J. Data architecture versus the 22-day build

**Finding.** Four separated stores, field-level AES-256-GCM, hash-chained audit log, cascade-deletion, in-country hosting. This is your genuine differentiator and it is more than a solo developer should build to production grade in three weeks alongside everything above.

**Verdict: OVER-BUILT for the prototype; ALIGNED as a claim.**

**Optimal alternative.** Prototype demonstrates the *separation* — distinct schemas or namespaces, de-identification at capture visibly working, provenance columns present — and documents the encryption, audit chain and hosting design as architecture, not as shipped hardening. Say so plainly in the TRL evidence. A panel would rather see a working referral path plus an honest architecture document than a half-implemented hash chain.

**Cost:** saves 4–6 days. **Confidence:** high.

---

## K. Revenue and commercialisation narrative

**Finding.** The Revenue Strategy is durable and ethically fenced: B2B sponsored access as base, Skills Development Levy accelerant (employers reclaim 40% of SDL from 2026), summits, grants, with crisis never monetised and data never sold. October Health is the domestic proof of the model. This is stronger than most entries will have.

**Verdict: ALIGNED.**

**Optimal alternative.** Re-order the pitch for a medtech panel: lead with **institutional referral infrastructure** — universities, employers, provincial health departments and NGOs paying for a referral layer that routes into existing public capacity — because that is where health-system money and impact framing sit. The community subscription story goes second. Keep the three non-negotiables on a slide; they are a differentiator against every competitor whose model touches user data.

**Cost:** 0.5 day. **Confidence:** high.

---

## L. The care-network vision

**Finding.** Rehab clinics for men, with users able to request assisted admission through the app. As a vision it explains why the architecture matters. As a claimed capability it would end the entry on safeguarding.

**Verdict: ALIGNED as roadmap; MISALIGNED as feature.**

**Optimal alternative.** Two entities: the platform, and a separately incorporated, separately licensed provider that owns assessment, consent, transport and duty of care. The app captures and routes an *assisted-admission request* to a licensed intake clinician; it never dispatches. In the entry: one roadmap slide, labelled phase 3, gated on licensing. Never the word "extraction." Not in the prototype except as an architectural placeholder.

**Cost:** 0 build days. **Confidence:** high.

---

## M. Naming

**Finding.** "Men's Conference SA" signals gatherings and events. For a medtech panel it does not signal health infrastructure, and the acronym collides with a well-known Microsoft certification in search.

**Verdict: neutral — noted, not urgent.**

**Optimal alternative.** No rename in 22 days. Use a descriptive subtitle on every artefact: *Men's Conference SA — offline-first crisis triage and referral for men.* Revisit naming after the competition with the events line in mind.

**Cost:** 0. **Confidence:** moderate; this is taste and search hygiene, not score.

---

## N. Team and advisors

**Finding.** Solo founder plus PhD-in-entrepreneurship partner. No named clinical, legal or technical advisors.

**Verdict: GAP.**

**Optimal alternative.** Three names by 18 September: clinical (from E), legal/POPIA (a privacy practitioner willing to be named; the Information Regulator's 2025 health-information regulations make this timely), and one technical or product advisor. Unpaid, advisory, named. Panels score teams, and "solo" is the word they are trained to worry about.

**Cost:** conversations. **Confidence:** high.

---

## The 22-day critical path (ranked by score impact per day)

| # | Move | By | Blocks |
|---|------|----|--------|
| 1 | Written eligibility confirmation + fallback route decided (B) | 6 Sept | everything |
| 2 | Read the Pre-Application Guidelines PDF; re-plan against actual rubric | 6 Sept | narrative |
| 3 | Decide F1 vs F2 on minors (F) | 6 Sept | safeguarding pack |
| 4 | Crisis spine build starts (D §1–2) | 6 Sept | demo, pilot |
| 5 | Clinical advisor secured and named (E) | 15 Sept | opinion, letter |
| 6 | Directory verified core + one pilot verification cycle (H) | 15 Sept | demo |
| 7 | SADAG letter of support requested (E, H) | 8 Sept | credibility |
| 8 | Intended-use statement + wording sweep (G) | 10 Sept | regulatory pack |
| 9 | Micro-pilot run (I) | 12–19 Sept | evidence |
| 10 | Demo video recorded on a real cheap phone (D) | 20 Sept | submission |
| 11 | Narrative re-framed, revenue re-ordered, advisors named (A, K, N) | 21 Sept | submission |
| 12 | Submit — not on the last night | 23 Sept | — |

---

## Decisions required from you

1. **Eligibility route** — partner-only, or register an SMME as fallback?
2. **Minors** — Option F1 (18+ for the entry) or F2 (keep, submit ethics now)?
3. **Spine-first build order** — accept the re-ordering in D, or keep the screen-map order?
4. **Two-entity structure** for the clinics — accept as roadmap framing?
5. **Who dials the numbers** — students via the partner's faculty, peer mentors, or you?

---

*Certificate strength.* Findings E and F are verified by reconstruction against the project documents. Findings B, C and the scoring implications throughout are reasoned against public framing only — the rubric is unseen. Effort estimates are judgment and should be re-priced by the builder.
