<!-- Converted from docs/MCSA-Business-Audit.docx by tools/convert-docs.mjs. The source .docx is authoritative; this file exists so build loops can grep and cite it. -->

ManCaveSA

The Whole-Business Audit & Optimisation

Every dimension of the business — revenue, sustainability, acquisition, retention, data value & quality, the five security/safety lenses, brand, and cost — audited against our own documents and decisions, with concrete optimisations, prioritised.

Prepared from the project's source documents plus this project's sourced research. Not a substitute for an accountant, attorney, or security auditor — those gates are named, not closed.

### Executive summary — the honest picture in six findings

1. The business is more settled than it feels. The architecture, the legal analysis, the safety design, the AI story, the revenue portfolio, and the security plan all exist, are internally consistent, and are documented to committee grade. Most of what remains is not design work — it is decisions, execution, and specialist sign-offs.

2. The single biggest structural fact: the AI-free decision converted a variable API cost into a human operating cost. Moderation queue, lexicon maintenance, expert verification, mentor vetting and supervision, content curation, webinar moderation — the recurring cost of this business is people. That is a defensible, fundable cost (grants and B2B sponsors pay for human safety), but it is currently unquantified, and quantifying it is the highest-value piece of analysis not yet done.

3. Everything revenue-side queues behind unlocked partner decisions. The north-star metric, MVP scope, mentor-programme ratification, and channel direction are open. No further strategy document moves the business until those close.

4. The security position is strong on paper and unbuilt in practice. The four-store architecture, framework backbone (NIST CSF 2.0, CIS v8.1, OWASP), and 9-phase implementation megaprompt are ready. The gap is execution plus the human-gate register — and the pen-test, which cannot be self-certified.

5. The acquisition asset is the reframe itself. Men do not share mental-health apps; they share opportunity and brotherhood. The 'development platform' framing plus the opportunity feed plus a PWA link that costs nothing to try is the growth engine — and zero-rating, if pursued, is its force multiplier.

6. One genuine blind spot found: operational resilience. Backup/restore drills, an incident runbook, and load-shedding resilience (a South African reality for both servers and on-call humans) are scaffolded in the megaprompt but nowhere treated as a business risk. This audit adds them.

■ JUDGMENT — our reasoning

## 1 · Revenue

WHERE WE STAND

A full revenue architecture exists (Revenue & Sustainability Strategy, 2 July 2026), ranked by durability: B2B sponsored access as the base (with the Skills Development Levy accelerant — employers reclaim 40% of SDL from 2026, so a workforce development track draws on a mandated budget); corporate-sponsored summits/workshops as the spike engine; grants/DFI as non-dilutive fuel; free-floor/paid-ceiling content; brand engine; products; insight-as-asset; outcomes-based finance. Three non-negotiables are fixed: crisis never monetised; user data never sold; data-adjacent products need lawyer + ethics sign-off. The domestic proof is October Health (Bonitas-backed) running almost exactly this model. (VERIFIED, revenue doc.)

WHAT'S STRONG

- Decouple-who-pays-from-who-benefits is the right organising principle for this demographic — the Vimbo precedent (R99.99/month → ~500 installs) shows the consumer-pay ceiling.

- The SDL/B-BBEE lever turns 'please sponsor us' into 'reclaim your mandated levy through us' — a materially easier sale.

- The portfolio is diversified across cycles: recurring (B2B), lumpy-high-margin (events), non-dilutive (grants).

WHAT'S WEAK OR MISSING

- No price. No PEPM (per-employee-per-month) figure is set; unit economics are undone. Comparator anchor exists — Spring Health's public contract at ~$5 PEPM — but an SA-market price is a decision, not a document.

- No pipeline. Zero named pilot-sponsor conversations. The strategy is real; the funnel is empty.

- Blocked upstream: the north-star metric (partner's call) defines what sponsors buy — outcome reporting can't be designed until it's locked.

OPTIMISATIONS

- Sequence, don't parallel: grants fund the SURVIVE gates → one pilot B2B sponsor (target a SETA-registered employer with a blue-collar workforce) → use the pilot's outcome data to price and scale. One sponsor is a case study; a case study is a sales engine.

- Set an anchor price now, refine later: a placeholder PEPM anchored to comparators, tiered by workforce size, beats no price in every funder conversation.

- Pilot one small summit before scaling events — the revenue doc itself flags event economics as unverified.

■ SOURCED — external research, links included; re-verify before external use

## 2 · Sustainability & cost structure

WHERE WE STAND

Build cost is low (solo developer, AI-assisted build, PWA single codebase — 40–60% cheaper than dual-native, SOURCED). Recurring costs are: hosting; specialist fees (POPIA attorney, clinician sign-offs, independent pen-test — real, one-time-to-periodic); and above all human operations — the moderation queue, lexicon upkeep with native-speaker clinicians, expert verification, mentor vetting/training/supervision, opportunity-feed curation, webinar moderation.

WHAT'S STRONG

- No per-user API cost that scales with success — the AI-free architecture made the marginal cost of a new user near-zero on the compute side (SOURCED pricing analysis: good reasoning models run $5–$50 per million tokens and recur forever).

- The cost profile matches the funding profile: grants and sponsors fund human safety work far more readily than they fund API bills.

WHAT'S WEAK OR MISSING

- The human-ops cost is unquantified — nobody has modelled moderation-hours, verification-hours, or mentor-supervision load per 1,000 active users. This is the number every grant application and B2B price depends on.

- Hosting collision: current deployment is Netlify — but the zero-rating pathway requires SA hosting with a static IP (SOURCED: Cloudflare-style IPs explicitly not onboarded). If zero-rating is pursued, the free-tier hosting assumption breaks and an SA host becomes a budget line.

- Key-person risk: one builder holds the entire technical estate. No continuity plan exists.

OPTIMISATIONS

- Build the human-ops model (highest-value single analysis remaining): estimate hours/1,000 users for each human function, at three growth points. It prices the B2B contract, sizes the grant asks, and tells you when you must hire.

- Design lean human workflows now: first-to-claim queues, batch verification windows, mentor-cohort supervision (one supervisor : N mentors) — the difference between human-ops scaling linearly or sub-linearly.

- Mitigate key-person risk cheaply: the repo, HUMAN-ACTIONS register, and credentials in a documented, partner-accessible state; the megaprompt's documentation discipline already does most of this — finish it.

■ JUDGMENT — our reasoning

## 3 · User acquisition

WHERE WE STAND

No channel plan exists yet; the app-vs-USSD/WhatsApp-first question awaits the primary survey (VERIFIED, open item). But the assets are unusually strong: a PWA that costs nothing to try (a link, no install), the human-curated opportunity feed (bursaries/learnerships/jobs — scoping calls it the clearest differentiator and word-of-mouth engine), the gift-a-course peer-sponsorship loop, and the mapped-but-undecided zero-rating pathway.

WHAT'S STRONG

- The reframe is the growth engine. Men do not share a mental-health app with friends; they share 'this got me a learnership.' The development-platform framing isn't just committee positioning — it is what makes the product shareable in male social networks.

- A link that opens instantly on prepaid data is the lowest-friction acquisition unit possible in this market.

WHAT'S WEAK OR MISSING

- No named partnership pipeline (NGOs, schools, churches, SETAs, sports clubs) — the institutions that already hold trust with the target demographic.

- The channel decision is survey-blocked — correct sequencing, but it means acquisition work can't start in earnest yet.

- Zero-rating (the reach superweapon) is OPEN with unmet prerequisites: PBO registration, SA hosting, static IP.

OPTIMISATIONS

- Acquire through trust-holders, not ads: a partnership motion targeting NGOs/schools/churches/SETA-linked employers — institutions distribute the link; the opportunity feed gives them a concrete reason to.

- Community radio: still the deepest-reach medium for township and rural men; cheap, vernacular, and brand-fit for a brotherhood.

- Make the opportunity feed shareable outward: each opportunity as a public, zero-login, data-light page a man can WhatsApp to a friend — the feed becomes the top of the funnel, not just a retention feature.

- Bundle the zero-rating decision (PBO question + SA-hosting quote + DGMT contact) into one package for the partner/lawyer — it's one decision, not three.

■ JUDGMENT — our reasoning

## 4 · User retention

WHERE WE STAND

The retention system is designed and documented: the feed with expert content interleaved, rooms across support/goal/interest orientations, the forgiving streak/check-in ritual (avatar-mood tie), the additive recognition layer (respect, awards, badges), offline-first learning, and — since this session — the human big-brother pairing. Explicitly rejected: compulsion loops and engagement optimisation ('growth, not addiction', VERIFIED).

WHAT'S STRONG

- The mentor pairing is the strongest retention mechanism in the product — a real human relationship outperforms every gamification mechanic ever built, and it can't be copied by a competitor's feature team.

- Recognition is built on self-determination theory rather than variable reward — slower-burning but non-toxic, and committee-safe.

WHAT'S WEAK OR MISSING

- Cold start: a deterministic feed with few users is honestly quiet. The design (expert cards interleaved) mitigates but does not solve it — early rooms need seeding.

- No content cadence exists — who publishes expert content, how often, in which languages, is undefined; the deterministic feed lives or dies on it.

- Mentor-programme capacity will bound retention at scale — pairing demand may exceed vetted supply.

OPTIMISATIONS

- An editorial calendar is a retention feature: commit to a fixed expert-content rhythm per room per week, in all three languages — predictability is what makes a quiet feed feel alive.

- Webinars as appointment viewing: a fixed weekly live-audio slot creates a communal heartbeat — the recurring reason to come back that doesn't rely on algorithmic pull.

- Founding-cohort strategy: recruit the first 50–100 men deliberately (via the trust-holder partners) with the explicit role of seeding rooms — founding brothers, named and recognised as such.

- Stage mentor demand: open pairing waitlists per region as mentor supply is vetted, rather than promising a big brother to every signup on day one.

■ JUDGMENT — our reasoning

## 5 · Data value

WHERE WE STAND

Data-selling is off the table (the Crisis Text Line / FTC-enforcement pattern; small-community re-identification; POPIA s15 incompatibility — VERIFIED). What remains is the lawful value stack: Tier-1 aggregate outcome reporting to a sponsor about its own large cohort (cell-suppression thresholds, opt-in consent, crisis data excluded — defensible, sign-off-gated); the university research partnership (the de-identified analytics store is a lawful research asset); and the evidence base itself as a grant-winning moat.

WHAT'S STRONG

- The four-store architecture makes lawful data value possible at all — de-identified-at-capture analytics can be used where competitors' entangled data cannot.

- An independent acceptability study (grant-funded) is both research output and commercial credibility — one asset, two buyers.

WHAT'S WEAK OR MISSING

- The product sponsors actually buy — outcome metrics — is undefined, because it depends on the unlocked north-star metric. 'Insight-as-asset' is a strategy line without a metric sheet.

- No measurement plan: which events, aggregated how, reported at what cadence, with what suppression thresholds.

OPTIMISATIONS

- Define the 3–5 outcome metrics once, use them three times: goal-progress, course completions, opportunity-feed conversions (applications/placements), retention-in-programme. The same sheet powers sponsor reports, grant applications, and the partner's research — design it as one artifact.

- Pre-agree suppression rules with the lawyer (minimum cell sizes, no small-cohort cuts) so Tier-1 reporting is born compliant instead of retrofitted.

■ OPEN — needs a decision or specialist

## 6 · Data quality

WHERE WE STAND

Quality is strong by design: declared-over-inferred signals, enumerated inputs validated at capture, no free-text profiling, minimal onboarding (progressive profiling). POPIA Condition 5 (s16 — information quality: complete, accurate, not misleading, updated) is the legal hook (VERIFIED, governance doc).

WHAT'S STRONG

- Enumerated, validated inputs mean low-noise data from day one — most startups' data-quality debt simply cannot accrue here.

WHAT'S WEAK OR MISSING

- Declared data goes stale — a man's aspiration changes; nothing prompts refresh, which is both a quality and an s16 issue.

- The distress-idiom lexicon's quality IS a safety property — it's specified as a 'living, audited list' but no review cadence or owner is set.

- Three-language parity: content and tags authored in English first risk quality skew in isiXhosa/isiZulu — the languages of the core user.

OPTIMISATIONS

- Gentle annual refresh prompt ('still chasing this goal, brother?') — satisfies s16, keeps matching sharp, zero pressure.

- Give the lexicon an owner and a cadence: quarterly native-speaker-clinician review, versioned, with additions from moderator observations — the audit trail doubles as committee evidence.

- Author vernacular-first for support-room content and lexicon entries; translate to English second, not the reverse.

■ JUDGMENT — our reasoning

## 7 · Data security, data safety, system safety, system security, cybersecurity

Audited together because they share one architecture and one honest finding. The full detail lives in the Master Risk Mitigation Plan, the Data Lifecycle document, and the 9-phase Security Implementation Megaprompt — this section audits the business posture, not the controls line-by-line.

WHERE WE STAND

- Data security (VERIFIED design): four separated stores with DB-level role separation; TLS + at-rest + field-level AES-256-GCM on the clinical store; separate key management; deny-by-default RBAC with MFA on privileged roles; append-only audit log that never contains health data.

- Data safety (VERIFIED design): de-identify at capture; consent as a first-class property; the clinical firewall — crisis data never feeds research, ranking, or commerce; PIIA is a mandatory Information Officer duty (POPIA Reg 4(1)(b)); breach notification via the eServices portal (mandatory channel since 1 April 2025).

- System safety (VERIFIED design): the AI-independent offline crisis floor; two-axis triage with clinician-owned thresholds; first-to-claim with timeout fallback; human gates at every consequential decision.

- System security / cybersecurity (VERIFIED design): framework backbone locked — NIST CSF 2.0, CIS Controls v8.1, OWASP Top 10:2025 / ASVS 5.0.0; SRI treated as critical (2025–26 npm supply-chain worms); a CI security pipeline pulled early (megaprompt Phase 3); a complete human-gate register.

WHAT'S STRONG

- The posture is coherent: one architecture serves POPIA, the ethics committee, and the funder's cybersecurity requirement simultaneously — no contradictory promises anywhere in the estate.

- Scale-controls-to-sensitivity (the borrowed principle) keeps the solo builder's effort where the risk is — the clinical store gets the vault; the avatar recipe does not.

WHAT'S WEAK OR MISSING

- The honest headline: designed, not built, not validated. Every control above is paper until the megaprompt phases execute and an independent pen-test passes — and the funder's requirement is demonstrated standards, not documented intentions.

- Operational resilience is the blind spot: backups exist as a megaprompt scaffold (Phase 6) but no restore-drill discipline, no incident runbook rehearsal, and — SA-specific — no load-shedding plan for either servers or the on-call human roster (a Tier-1 crisis broadcast during Stage 6 load-shedding is a scenario the current design has never been asked about).

- The crisis-line numbers (SADAG, GBV) are static cached data with no re-verification schedule — a stale number on the help button is a catastrophic small failure.

OPTIMISATIONS

- Execute before elaborating: run megaprompt Phases 0–3 now (baseline, hardened prototype, offline crisis card, CI pipeline) — they need no backend, no lawyer, and convert paper posture into demonstrable artefacts for the funder.

- Book the pen-test window early — independent testers have lead times; the SURVIVE gate shouldn't wait on scheduling.

- Add the resilience layer: quarterly restore drill; a one-page incident runbook (who calls whom, eServices notification steps); an on-call fallback protocol for load-shedding windows; and a scheduled (e.g. monthly + pre-release) re-verification of every cached crisis number.

- Adopt the five accountability additions (from the Palantir-derived review — vendor-authored source, an input to PIA and pen-test, not a certification): hash-chained audit log; justification checkpoints on privileged actions; provenance columns on every record (making de-identification provable); gated, rate-limited, logged clinical-store decryption; and documented cascade-deletion behind an eligibility check. The strategic point for the committee: take the accountability machinery, refuse the data-maximising purpose — the same tooling that enables surveillance elsewhere is what lets us prove minimisation here.

■ VERIFIED — from our project documents

## 8 · Branding & marketing

WHERE WE STAND

The brand core is decided and strong: a men's development and brotherhood platform (never a clinic); warm, characterful visual identity on the real palette (clay #c9462c signature, steel-blue counterpoint) with the clay reserved for the help affordance; vernacular-first voice; recognition language ('Salute', 'Standing with you', 'brother') that carries the brand in-product.

WHAT'S STRONG

- The reframe does triple duty — destigmatises for users, differentiates in market, and de-risks with the committee. Few brands get one move that does all three.

- Data-light ≠ visually austere is now proven in the warm-UI direction — the brand can feel alive on a prepaid phone.

WHAT'S WEAK OR MISSING

- The mdaka risk is live: the brown-family palette shares a lexeme with 'dirty/mud' in isiXhosa/isiZulu — unresolvable by research; only community testing with target-community men settles it (VERIFIED open item).

- No trademark/name search has been done on 'ManCaveSA' — cheap now, expensive later.

- No brand-voice guide exists across three languages — tone drift is inevitable once anyone besides the founder writes copy.

OPTIMISATIONS

- Fold brand validation into the primary survey already running with the partner: palette reaction (the mdaka question), name reaction, and message framing — one instrument, three answers.

- Run the trademark search now (attorney or CIPC search) — an hour of work that protects everything built on the name.

- Write the one-page voice guide (what we say / never say, per language, with the recognition vocabulary) so every future writer, mentor, and expert stays on-brand.

- Let mentor and member stories be the content engine (consented, pseudonymous): brotherhood stories are the most credible marketing this brand can ever produce.

■ OPEN — needs a decision or specialist

## The optimisation list, prioritised

Everything above, collapsed into the ten moves that matter most, in order:

- 1 · Close the partner decisions. North-star metric, MVP scope, mentor-programme ratification, channel direction. Everything else queues behind these — this is the true critical path.

- 2 · Build the human-ops cost model. Hours per 1,000 users for moderation, verification, lexicon upkeep, mentor supervision — the number that prices the B2B contract and sizes every grant ask.

- 3 · Define the outcome-metric sheet (3–5 metrics) once the north-star locks — it powers sponsor reports, grants, and research simultaneously.

- 4 · Execute megaprompt Phases 0–3. Demonstrable security artefacts for the funder; no backend or lawyer required to start.

- 5 · Sequence revenue: grant applications now (they fund the SURVIVE gates) → one pilot B2B sponsor → price from pilot data.

- 6 · Bundle the zero-rating decision (PBO registration question + SA-hosting quote + DGMT contact) as one package for partner + lawyer.

- 7 · Add the resilience layer: restore drills, incident runbook, load-shedding on-call protocol, crisis-number re-verification schedule.

- 8 · Start the trust-holder partnership pipeline (NGOs, schools, churches, SETA employers) and make opportunity-feed items outward-shareable.

- 9 · Fold brand validation (mdaka, name, framing) into the running survey and do the trademark search.

- 10 · Set the editorial + webinar cadence — the retention heartbeat the deterministic feed depends on.

■ JUDGMENT — our reasoning

## Already settled — carried, done, stop re-litigating

For the exhausted founder: these are finished to committee grade and do not need another pass. The AI story (AI-free at launch, human mentor, staged gates — documented in the decision record and evaluation). The POPIA architecture (four stores, de-identify at capture, consent design, the firewall). The crisis design (two-axis, human-first, offline floor). The monetisation ethics (three non-negotiables). The platform reframe (development platform, clinical safety net). The evaluation honesty system (VERIFIED/SOURCED/JUDGMENT/OPEN). The remaining work is decisions, execution, and sign-offs — not more design.

■ JUDGMENT — our reasoning
