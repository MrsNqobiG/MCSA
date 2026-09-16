<!-- Converted from docs/MCSA-Master-Decision-Record.docx by tools/convert-docs.mjs. The source .docx is authoritative; this file exists so build loops can grep and cite it. -->

ManCaveSA

The Master Decision Record

Every feature, every decision, every place AI could have sat — and what we chose instead. Structured as the user journey, front-end knitted to back-end, for the men first and the experts second.

Internal + committee-facing · prepared by the technical founder · built from the project's own source documents

### How to read this document

This is a decision record, not a pitch. Its job is to show that every choice in the build was made deliberately — that we know where AI could have done the work, what the alternative is, and why we chose what we chose. Nothing is presented as settled that isn't.

Four tags recur, and they never blur:

■ VERIFIED — quoted or drawn directly from our own project documents (UX spec, scoping, crisis brief, data-governance, risk-mitigation). High confidence.

■ SOURCED — external research done for this project, links included; retrieved earlier and to be re-verified before this document is relied on externally.

■ JUDGMENT — our design reasoning. Defensible, but opinion, not proven fact.

■ OPEN — awaits a lawyer, clinician, or a partner decision. Named honestly rather than resolved in-house.

The running motif. At each journey step where intelligence does work, a marked block asks the same three questions: where AI could have sat, what we chose instead, and the cost of the non-AI path. Read down those blocks alone and you have the whole AI-replacement story.

The headline. After this audit, ManCaveSA uses no generative or machine-learning AI at launch. The one feature originally specified as an LLM — the daily mentor — has been replaced by a human peer-mentorship (“big brother”) programme. Every other function is rules-based, human-curated, or human-delivered. Where a future classical-ML option exists, it is named, gated, and optional.

One honesty note carried from preparation: our project files still contain one un-synced line — the UX spec's §5 previously read “an AI layer pre-screens.” That has been corrected in a separate copy and is reflected correctly below; the original project file still needs updating.

Not legal or clinical advice. This records decisions; it does not certify the ones only a professional can close.

### The two rules that govern every decision below

The two-jobs rule (VERIFIED, from the UX spec). Every feature serves exactly one of two jobs. Indirect: brotherhood, recognition, learning — the side door that gets a man in and keeps him coming back. Direct: crisis detection routed to staffed human services — the safety net underneath. The direct layer is never gamified, never decorated, never gated.

The Siyabonga heuristic (VERIFIED). Every screen must pass: would this work for a man on a low-cost three-year-old Android, on prepaid data, on an unstable connection, in a township or rural area? If a surface needs heavy media or a live connection to function, it fails. This is the reason nearly every decision below leans light, cached, and offline-tolerant.

## Part A · The man's journey, step by step

This follows a man from the moment he arrives to the moment he may be in crisis. Each step names what he engages with, the decision we made, the options we could have chosen, why we chose ours, and what happens on the back-end at that exact moment across five lenses: data collected, data security, data safety, system safety, and cybersecurity.

A note on the back-end architecture (VERIFIED, from the data-governance doc). Underneath every step sits one decision that shapes all the others: we separate operational data from research/analytics data and de-identify at the point of capture, because genuinely de-identified data falls outside POPIA entirely (s1, s6). Health/mood/crisis data is special personal information (s26); our 16–17-year-old users are children (s34). The default legal position is that processing is prohibited unless a statutory authorisation plus the eight Chapter 3 conditions are met. That is why minimisation appears at every step below, not as caution but as the core design.

■ VERIFIED — quoted from our project documents

### Step 1 · Arrival

##### What the man engages with

He arrives via a link — a PWA, no app-store download, no heavy install. He can look before committing. (VERIFIED, UX spec §3.1.)

##### The decision, and the options

We chose a PWA-first entry over a native-app-first entry.

- Option A — native Android app first. Richer device features, but requires an app-store download over expensive data, storage on a full cheap phone, and a heavier install before a man has any reason to trust us.

- Option B (chosen) — PWA first. Loads from a link, installable, tiny storage footprint, works on shared school/NGO computers. Then a lightweight Android app follows.

Why we chose it (VERIFIED, scoping §4.2 + UX §1.4). The PWA is the cheapest path to validate and the only entry that passes the Siyabonga heuristic on day one — no download cost, no storage cost, no commitment before trust. Native follows once there's a reason to install.

WHERE AI COULD HAVE SAT:  Nothing — arrival is a static load. (No AI was ever proposed here; noted to show the audit is exhaustive, not selective.)  
WHAT WE CHOSE INSTEAD:  A plain, cached, data-light landing.  
COST OF THE NON-AI PATH:  None. This step was never a candidate for AI.

##### What happens on the back-end at this moment

| Data collected | Effectively nothing yet — an anonymous page load. No account, no personal data. |
|---|---|
| Data security | TLS 1.3 in transit for the page load (SOURCED). No data at rest yet. |
| Data safety | No personal data collected, so nothing to expose. The most privacy-preserving state is the default. |
| System safety | The landing must render from cache and degrade gracefully if signal drops (VERIFIED, UX §1.4). |
| Cybersecurity | Static assets served with Subresource Integrity to defend against supply-chain tampering (SOURCED, risk-mitigation doc). |

### Step 2 · Getting in — account and handle

##### What the man engages with

Account creation as light as possible. He is given a cool, uplifting, masculine handle (Reddit-style, re-rollable within bounds). He is never required to expose his real name to the community. (VERIFIED, UX §3.1.)

##### The decision, and the options

We chose an assigned pseudonymous handle with real identity held only on the backend.

- Option A — real-name / social-login identity. Familiar, but catastrophic for this audience: confidentiality fear is a documented top barrier to male help-seeking (VERIFIED, UX §8.2). A man will not disclose under his real name.

- Option B (chosen) — assigned handle, real identity backend-only. He shows the world a handle and an avatar; what real identity exists is minimised and separated.

Why (VERIFIED, scoping §1.3 — “trust above all”). Pseudonymity is the precondition for disclosure, which is the precondition for the whole platform working.

WHERE AI COULD HAVE SAT:  An AI could have generated novel handles per user.  
WHAT WE CHOSE INSTEAD:  A curated word-list combined by rule (adjective + noun from vetted, uplifting, masculine pools).  
COST OF THE NON-AI PATH:  Trivially more work — authoring the word pools once. In return: zero generation cost, zero chance of an AI producing an inappropriate handle for a vulnerable user, fully auditable.

##### What happens on the back-end at this moment

| Data collected | Minimal account credentials; whatever real identifier the auth method needs. Tagged 🟠 personal (🔴 if age <18 is captured). Optional fields deferred (VERIFIED, governance §5.3). |
|---|---|
| Data security | Credentials never stored in plaintext; field-level encryption on the identified operational store; keys managed separately (SOURCED, risk-mitigation). |
| Data safety | The handle–real-identity link lives only in the operational store, never in analytics. De-identification at capture keeps identity out of any research data (VERIFIED, governance). |
| System safety | Auth must tolerate poor connectivity and queue gracefully; it can degrade but must never lock a man out of the always-on help path (VERIFIED, UX §6). |
| Cybersecurity | Deny-by-default access control; MFA on any privileged/admin role; no credentials in client code (SOURCED, OWASP MASVS / risk-mitigation). |

### Step 3 · Building the avatar

##### What the man engages with

He assembles a square avatar from a small set of choices: a generic cutely-styled figure, an accent colour that threads through his identity, an optional superhero-style mask, and a mood-coloured background set later by the daily check-in. (VERIFIED, UX §3.2.)

##### The decision, and the options

We chose client-side vector assembly over per-user image generation or downloads.

- Option A — AI-generated or photographic avatars. Richer, but each is an image download (fails Siyabonga) and AI generation risks producing something off-tone or inappropriate.

- Option B (chosen) — SVG parts assembled on-device. Each choice is one variable, not an asset download. The accent colour personalises the whole experience for the cost of a single stored value.

Why (VERIFIED, UX §3.2). SVG-cheap is exactly why it survives the Siyabonga heuristic — no per-user image download, renders instantly on a slow phone.

WHERE AI COULD HAVE SAT:  Generative avatars (an image model producing a unique character per man).  
WHAT WE CHOSE INSTEAD:  A fixed library of vector parts the man combines himself.  
COST OF THE NON-AI PATH:  More up-front design work (drawing the parts once) and slightly less uniqueness per user. In return: near-zero data, no generation cost, no risk of an inappropriate generated image, and it works offline.

##### What happens on the back-end at this moment

| Data collected | A handful of small enumerated choices (figure, colour, mask). Low-sensitivity 🟢. No image is stored — only the recipe. |
|---|---|
| Data security | Stored as ordinary low-risk profile fields; standard encryption in transit and at rest. |
| Data safety | None of these choices are sensitive; no special-information exposure. |
| System safety | Avatar renders fully client-side, so it works with no connection at all. |
| Cybersecurity | No new attack surface — enumerated values, validated on input (SOURCED, OWASP input-validation). |

### Step 4 · Picking an aspiration

##### What the man engages with

He picks a career or goal he's reaching for — a vehicle, a graduation cap, a home, a trade symbol, a money symbol — shown as a small token on his profile. It is self-expression, and it quietly signals “this is a place about where you're going.” (VERIFIED, UX §3.3.)

##### The decision, and the options

We chose a fixed set of selectable aspiration tokens that also seed what content he sees.

- Option A — free-text aspiration. More expressive, but free text is unbounded personal data, harder to act on, and a moderation/PII surface.

- Option B (chosen) — a curated symbol set. Bounded, cheap, and directly usable as the seed for rules-based content matching (Step 5, and the feed).

Why (VERIFIED, UX §3.3). It is identity and motivation and a genuine signal of how the man sees himself — and being a fixed set, it doubles as the clean input to hard-coded personalisation with no free-text risk.

WHERE AI COULD HAVE SAT:  An AI could infer goals from behaviour, or parse a free-text aspiration.  
WHAT WE CHOSE INSTEAD:  The man declares his goal from a fixed list; we act on the declaration.  
COST OF THE NON-AI PATH:  Slightly less nuance than free text. In return: declared-over-inferred data (POPIA-cleaner, since we hold what he told us, not a profile we built), and it feeds rules directly — no model needed.

##### What happens on the back-end at this moment

| Data collected | One structured choice on an identifiable user, some of them minors. Tagged as consented personal data, not free data (VERIFIED, UX §3.3 OPEN flag). |
|---|---|
| Data security | Stored in the operational store with the man's profile; standard encryption. |
| Data safety | Lower-sensitivity than crisis data, but it lives in the same POPIA consent surface — treated as consented, flagged for the POPIA-literate advisor (VERIFIED). |
| System safety | Selection persists locally and syncs when able; no live dependency. |
| Cybersecurity | Enumerated input, validated; no injection surface. |

### Step 5 · Consent (a first-class step, not a checkbox)

##### What the man engages with

A consent step designed as part of the product: plain and specific, not a buried link. Crisis help is never gated behind data-sharing consent. (VERIFIED, UX §3.4.)

##### The decision, and the options

We chose purpose-by-purpose opt-in over a single bundled “I agree.”

- Option A — one bundled consent / long terms link. Standard industry practice, and precisely the pattern that made the Crisis Text Line / Loris.ai scandal “legal” but fatal. POPIA requires consent to be voluntary, specific, and informed; a blanket authorisation is not valid (VERIFIED, governance §1.3).

- Option B (chosen) — specific, layered opt-in per purpose. Each use of data is consented separately; crisis help sits outside consent entirely.

Why (VERIFIED, governance §5 + scoping risk #2). Our data set shares all four risk factors that sank Crisis Text Line — crisis data, vulnerable users, potential reuse, buried consent — and adds a fifth: minors. Specific opt-in is the structural defence. The lawful basis for 16–17-year-olds is an OPEN ethics-committee item.

■ OPEN — awaits a lawyer / clinician / partner decision

WHERE AI COULD HAVE SAT:  No AI here — but this is where an “AI-native” product would quietly harvest for later model training.  
WHAT WE CHOSE INSTEAD:  Explicit, purpose-scoped consent with a real opt-out, and de-identification at capture so the research store never holds identifiable special/children's data.  
COST OF THE NON-AI PATH:  Considerably more engineering — consent state as a first-class, queryable property of every sensitive record, and a genuine deletion path. This is the single most consequential back-end decision, and it is deliberate.

##### What happens on the back-end at this moment

| Data collected | Consent state per purpose, bound to the record. This is metadata that governs all later processing (VERIFIED, scoping §4.2). |
|---|---|
| Data security | Consent records in the operational/audit layer; append-only audit log that never contains health data (SOURCED, risk-mitigation). |
| Data safety | This step is the POPIA firewall's control panel — it determines what may ever flow to analytics. De-identification at capture is enforced here. |
| System safety | Consent must be recorded reliably even offline (queued) and never block the crisis floor. |
| Cybersecurity | Tamper-evident audit logging; least-privilege access to consent records. |

### Step 6 · The home feed

##### What the man engages with

His home surface and the centre of the app: a single stream of what's happening in his rooms, interleaved with expert content as native cards. It is the reason the place feels alive even at low user numbers. (VERIFIED, UX §4.1.)

##### The decision, and the options — this is the one that most tempts AI

We chose deterministic, transparent feed ordering over an engagement-optimising algorithm. This is the single place where an “AI-native” pattern could most easily have crept in, and closing it deliberately is central to the whole story.

- Option A — engagement-ranked feed (the Meta/TikTok model). Maximises time-on-app. Explicitly rejected: it is the attention-maximising model the founder ruled out (“growth, not addiction”, VERIFIED scoping §1.3), and optimising engagement on vulnerable users is the exact harm the committee fears.

- Option B — classical collaborative-filtering ranking. Statistical, not generative, but still machine learning, needs data volume to work, and raises the transparency bar. Held in reserve, not used at launch.

- Option C (chosen) — deterministic rules. Reverse-chronological, or “joined rooms first, then recency, with expert content interleaved at fixed intervals.” Surfacing weights recency, relevance, and supportiveness — explicitly not popularity or controversy (VERIFIED, UX §4.1).

Why (VERIFIED + JUDGMENT). The harm in Meta-style feeds is the objective, not the maths. A deterministic feed is cheaper (Siyabonga-friendly), fully explainable to the committee, and forecloses the last route by which an engagement algorithm could enter. Our own UX spec already points here; we lock it in as the launch rule rather than leaving ranking to “early data.”

■ JUDGMENT — our design reasoning, not a settled fact

WHERE AI COULD HAVE SAT:  An engagement-prediction model ranking every post per user — the definitive “AI-native” feature.  
WHAT WE CHOSE INSTEAD:  Deterministic ordering: recency and joined-rooms-first, expert content interleaved by rule. No prediction, no per-user behavioural ranking.  
COST OF THE NON-AI PATH:  We give up 'smart' ordering and some relevance as the community grows. In return: no engagement manipulation, trivial compute on a cheap phone, one-sentence explainability, and the committee's central fear is designed out. If we ever add relevance, it's classical CF, gated behind volume + a lawyer sign-off — never generative.

##### What happens on the back-end at this moment

| Data collected | Which rooms he's joined; read state. Crucially, engagement signals are NOT collected for ranking — a deliberate data-minimisation choice. |
|---|---|
| Data security | Feed content served over TLS; cached client-side for offline reads. |
| Data safety | Because ranking uses only declared/structural signals, no behavioural profile is built — nothing sensitive accumulates here. Post text, reactions, and dwell are walled off from any recommender forever. |
| System safety | Reads from cache when offline; loads light; media never auto-pulled in a way that silently spends data (VERIFIED, UX §4.1). |
| Cybersecurity | Standard content-delivery hardening; SRI on any third-party scripts. |

### Step 7 · The rooms (and support groups)

##### What the man engages with

Topic-based spaces, Reddit-style, spanning three orientations — support (going through it, recovery, fatherhood under strain), goal (money & work, fitness, studying), and interest (cars, sport, gaming, music). Support groups live inside rooms; expert content is pinned per room. (VERIFIED, UX §4.2.)

##### The decision, and the options

We chose browse-and-join topic rooms with human-curated expert pinning over algorithmic room recommendation.

- Option A — AI recommends rooms to join. Would require behavioural profiling of a vulnerable user.

- Option B (chosen) — he browses a directory; a rules-based match can surface rooms tied to his declared aspiration. Expert content is pinned to rooms by a human curator.

Why (VERIFIED, UX §4.2). Side-door entry (topic, then brotherhood) is the recurring pattern for engaging men in the literature. Human-pinned expert content is what keeps education alive rather than dying in a separate library.

WHERE AI COULD HAVE SAT:  AI room-suggestions and AI content-pinning.  
WHAT WE CHOSE INSTEAD:  Rules-based room matching from the declared aspiration + human curation of which expert pieces are pinned where.  
COST OF THE NON-AI PATH:  Ongoing human curation cost (someone keeps the pinned content fresh). In return: no profiling, full editorial control over what a man sees, and no model server.

##### What happens on the back-end at this moment

| Data collected | Room membership. Support-oriented room membership is more revealing than interest-room membership — treated with care. |
|---|---|
| Data security | Membership in the operational store; standard encryption. |
| Data safety | Membership of a support room (e.g. recovery) can imply health status, so it is kept out of analytics unless de-identified, and never used to profile. |
| System safety | Room lists cache; joining queues offline. |
| Cybersecurity | Access controls so private room content isn't exposed cross-room; input validation on posts. |

### Step 8 · The post-and-triage moment (the most careful screen)

##### What the man engages with

When he writes a post or comment, a screening layer pre-sorts it for human attention. He never sees a tier number or the word “flagged” — he experiences warmth, or for harmful content, a calm boundary. (VERIFIED, UX §5, as corrected.)

The asymmetry that governs this screen (VERIFIED): Block the harmful. Never block the hurting. Removing an abusive comment costs, at worst, a slightly sterile feed. Blocking a man's disclosure of pain tells the most vulnerable user his pain is unspeakable here — the worst possible outcome. The two are never on the same path.

##### The decision, and the options — the hardest AI question in the app

We chose a staged, human-first screening model that uses no AI at launch.

- Option A — a production AI safety classifier (Perspective, OpenAI Moderation, etc.). Every production-grade classifier is machine learning (SOURCED). They exist and work — but they are weakest in isiXhosa/isiZulu, exactly our users' languages, and would make the app “AI-native” on its most sensitive surface.

- Option B (chosen) — the staged model from our own crisis brief. Phase 1: crisis floor + manual expert triage (no AI). Phase 2: keyword-assisted queue ordering with full human review. Phase 3 (only if validated): isiXhosa/isiZulu NLP assist, evaluated against held-out local data with published sensitivity/specificity before it touches any tiering. (VERIFIED, crisis brief.)

Why (VERIFIED). Keyword-only screening has documented failure modes and is weaker in our languages — but so is a classifier, and a classifier also concedes the AI-reliance point. So at launch, screening is a maintained, clinically-built isiXhosa/isiZulu distress-idiom lexicon (including “thinking too much”/kufungisisa, somatic, and economic finality) that only pre-sorts, sitting on a human-owned review queue and an always-visible human REPORT button. The screening never blocks a disclosure and never makes the safety decision; the always-on help path catches what it misses.

■ VERIFIED — quoted from our project documents

WHERE AI COULD HAVE SAT:  An AI classifier scoring every post for crisis/abuse — the surface most likely to make the app 'AI-native.'  
WHAT WE CHOSE INSTEAD:  A human-curated vernacular keyword/lexicon that pre-sorts only, plus a human review queue and a one-tap human report button. AI is admitted only at Phase 3, and only after clinician-validated sensitivity on local data.  
COST OF THE NON-AI PATH:  Real ongoing cost: building and maintaining the lexicon with native-speaker clinicians, and staffing the human review queue. In return: no AI at launch on the most sensitive surface, arguably higher accuracy in our actual languages, and a design the committee can trust because a human owns every judgment.

##### What happens on the back-end at this moment (the crisis two-axis model, VERIFIED)

Behind the scenes, content runs the two-axis triage model from our crisis brief: Axis A = clinical severity (grounded in C-SSRS, the 988 constructs, IPTS warning signs) sets urgency and time-to-response and is clinician-owned; Axis B = reachability (contactable / anonymous) sets outreach method and is ops-owned. Reachability never lowers the severity tier. Tier 1 (imminent) immediately surfaces SA crisis lines with click-to-call and broadcasts a top-priority ticket to all on-call experts (first-to-claim, timeout fallback). Every numeric threshold is a clinician sign-off item.

■ OPEN — awaits a lawyer / clinician / partner decision

| Data collected | Post text; a logged flag and, for higher severity, a crisis ticket. Post text is treated as potentially special information and is walled off from analytics and from any recommender forever. |
|---|---|
| Data security | Field-level encryption on anything sensitive; crisis tickets in the clinical store, separate key management (SOURCED, risk-mitigation). |
| Data safety | The clinically-governed firewall around crisis data is strongest here. Crisis interactions never feed research, never feed ranking, never feed a commercial product (VERIFIED, governance §3.3 — commercial reuse of crisis data fails POPIA s15 compatibility). |
| System safety | The help path fires regardless of screening, backend, or connection (VERIFIED, UX §6). If the screening layer is down, the human report button and the crisis floor still work. |
| Cybersecurity | Append-only audit log (never containing health data); deny-by-default access to crisis tickets; MFA on the on-call expert role. |

### Step 9 · The recognition layer (reactions, awards, badges, streaks)

##### What the man engages with

An additive-only “respect” signal (no downvote, ever, no public zeros); peer-voted awards (Man of the Month, Big Brother, Caped Hero) that are many, frequent, rotating, and weighted to support given; course badges tied to his own effort; and streaks that are forgiving and optional. (VERIFIED, UX §7.)

##### The decision, and the options

We chose rule-based, contribution-weighted recognition over engagement-optimised or ML-personalised gamification.

- Option A — ML-personalised gamification / variable-reward loops. Maximises compulsion. Explicitly rejected — it contradicts “growth, not addiction” and the JMIR finding that gamification adds no clinical benefit (VERIFIED, UX §7).

- Option B (chosen) — deterministic rules. Earn X → badge Y; awards voted by peers, contribution-weighted with anti-brigading guardrails; streaks with automatic repair and “never miss twice” logic.

Why (VERIFIED, UX §7). Self-determination theory (autonomy, competence, relatedness) is the operative framework, not engagement-for-its-own-sake. Streaks are the highest-risk mechanic for this population, so they are gentle by construction — a missed day is information, not failure.

WHERE AI COULD HAVE SAT:  ML-driven personalised nudges, variable rewards, and optimally-timed streak reminders.  
WHAT WE CHOSE INSTEAD:  Pure counting and fixed rules. Badges are deterministic; awards are peer-voted; streaks are forgiving and never require spending data.  
COST OF THE NON-AI PATH:  Almost none — this was never hard. The discipline is in what we refuse to build (compulsion loops), not in extra work.

##### What happens on the back-end at this moment

| Data collected | Counts: respect signals, award votes, badge progress, streak state. Low-sensitivity 🟢, all derived from public actions. |
|---|---|
| Data security | Ordinary encrypted storage; nothing special-category here. |
| Data safety | No sensitive data; recognition is computed from public contributions. |
| System safety | Counters compute locally where possible; streak repair tolerates missed syncs. |
| Cybersecurity | Anti-brigading rules server-side; rate limits to prevent vote manipulation. |

### Step 10 · The daily mood check-in

##### What the man engages with

A one-tap daily ritual that colours his avatar background — tying identity to the ritual without a word of clinical framing. Skippable, never gamified, visibly private. (VERIFIED, UX §8.)

##### The decision, and the options

We chose a gentle, skippable, rule-routed check-in — its dual role (returning ritual + crisis routing signal) is exactly why the anti-pressure design matters.

- Option A — AI mood inference / sentiment tracking over time. A “worry engine” that increases symptom focus (VERIFIED, UX §8.2), and profiling of health data.

- Option B (chosen) — he taps a mood; a rule routes acute distress to the crisis layer. No penalty for skipping, no reward for reporting a good mood over a bad one.

Why (VERIFIED, UX §8.2). Constant mood-monitoring can worsen symptom focus, so the ritual is gentle and skippable; SA confidentiality evidence requires mood data to be visibly private.

WHERE AI COULD HAVE SAT:  AI tracking mood trajectories to predict decline.  
WHAT WE CHOSE INSTEAD:  A single declared mood, routed by a fixed rule; acute distress triggers the crisis layer.  
COST OF THE NON-AI PATH:  Minimal. We forgo predictive insight (which was also the highest-risk, most-sensitive profiling) for a simple, private, rule-routed tap.

##### What happens on the back-end at this moment

| Data collected | A daily mood value — health/special information (s26), on users who may be minors (s34). Among the most protected data we hold. |
|---|---|
| Data security | Field-level encryption; stored in the clinical/operational store, never analytics unless de-identified. |
| Data safety | Visibly private and locally controllable; the firewall keeps mood out of research and any commercial use. A distress check-in routes to crisis, which is itself walled. |
| System safety | One tap, offline, minimal data; routing to the crisis floor never depends on connection. |
| Cybersecurity | Least-privilege access; mood data never enters the audit log; encrypted at rest and in transit. |

### Step 11 · The always-on help path (the direct job — sacred)

##### What the man engages with

A persistent “I need help now” affordance on every screen, above the navigation. One tap surfaces validated SA crisis lines with click-to-call — SADAG 0800 567 567, SMS 31393; GBV 0800 428 428. It works offline, on an empty balance. (VERIFIED, UX §6.)

##### The decision, and the options

We chose AI-independent, human-staffed connect-out over any in-app AI crisis handling — and over the founder's own “premium crisis care / transport” idea.

- Option A — an AI crisis chatbot / in-house crisis care. An AI as the last line of defence is explicitly rejected (VERIFIED, scoping §2.2). Arranging transport/admission is the highest-liability idea in the whole project and is a lawyer+clinician decision, not a v1 feature (VERIFIED, scoping risk #1).

- Option B (chosen) — detect-and-route to staffed human services. The app is the front door; humans do the intervention.

Why (VERIFIED, UX §6 + scoping §2.2). Crisis-services consensus is that software pre-sorts and a human owns the urgency call. This path is the one part of the product that exists purely to reduce the suicide rate directly, so it is the most reliable, most tested, least decorated thing in the app — never gamified, never gated, never AI-dependent.

■ VERIFIED — quoted from our project documents

WHERE AI COULD HAVE SAT:  An AI crisis counsellor — the most dangerous possible place for generative AI.  
WHAT WE CHOSE INSTEAD:  Static, cached crisis-line numbers with click-to-call, plus broadcast to on-call human experts. Zero AI on the safety net.  
COST OF THE NON-AI PATH:  None that we'd ever trade away. The numbers must be re-verified with SADAG before launch and on a schedule (VERIFIED OPEN). This is a deliberate refusal, not a limitation.

##### What happens on the back-end at this moment

| Data collected | Ideally nothing new to reach help — numbers are cached on-device. If a crisis ticket is raised, it goes to the clinical store. |
|---|---|
| Data security | Crisis tickets: TLS + at-rest + field-level encryption, separate key management (SOURCED). |
| Data safety | The clinically-governed firewall is absolute here: crisis data never feeds research, ranking, or any commercial product. Retention of crisis tickets is an OPEN ethics item. |
| System safety | AI-independent, backend-independent, connection-independent (tel:/SMS). The single most-tested path (VERIFIED, UX §6). Duty-to-warn / mandatory-reporting interaction is an OPEN legal item. |
| Cybersecurity | Deny-by-default; MFA on on-call roles; append-only audit that never contains the health content itself. |

### Step 12 · The learning platform

##### What the man engages with

Duolingo-esque in functionality — progressive 5–10 minute single-objective modules, an XP-style currency, badges — not in tone. Offline-first: download over Wi-Fi once, complete offline, sync later. (VERIFIED, UX §9.1.)

##### The decision, and the options

We chose a fixed pedagogical path with rules-based course matching over adaptive/AI-tutored learning.

- Option A — an AI tutor / adaptive learning engine. Generative and expensive per use; unnecessary for structured microlearning.

- Option B — classical collaborative filtering for course suggestions. “Brothers with similar goals took this” — statistical, non-generative; held in reserve behind a volume gate.

- Option C (chosen) — fixed sequencing + tag-match from declared goals. Which lesson follows which is a fixed path; courses are tagged and filtered by the man's stated aspiration.

Why (VERIFIED + JUDGMENT). Offline-first microlearning is the single most important low-resource adaptation. Fixed sequencing needs no AI and works offline; tag-matching surfaces relevant courses transparently. Any future adaptivity is classical CF, gated — never generative.

WHERE AI COULD HAVE SAT:  An adaptive AI tutor personalising the learning path per man.  
WHAT WE CHOSE INSTEAD:  A fixed, human-authored module sequence, with rules-based tag-matching from his declared goal.  
COST OF THE NON-AI PATH:  More up-front instructional-design work (authoring paths once) and less per-man adaptivity. In return: fully offline, no inference cost, no generation risk, and it passes Siyabonga.

##### What happens on the back-end at this moment

| Data collected | Course progress, module completion, XP. Low-sensitivity 🟢, derived from his own activity. |
|---|---|
| Data security | Ordinary encrypted storage; content cached client-side. |
| Data safety | Progress is not sensitive; kept out of any profile used for ranking. |
| System safety | Download-once-complete-offline is the core design; sync tolerates long gaps (VERIFIED, UX §9.1). |
| Cybersecurity | Content integrity (SRI) on downloaded modules; input validation on any quiz responses. |

### Step 13 · Direct messaging (the heaviest safeguarding load)

##### What the man engages with

Two kinds, different risk: expert→user DM (lower risk, vetted expert, naturally first) and user↔user DM (higher risk — private 1:1 messaging on a platform with minors is invisible to moderation and to the crisis layer). (VERIFIED, UX §4.3.)

##### The decision, and the options

We chose expert-first DMs, with user-to-user shipping only with its safety design — and reporting built into every thread.

- Option A — AI-monitored private DMs. Would mean scanning private messages of minors — a serious privacy intrusion, and the classifier is weak in our languages anyway.

- Option B (chosen) — human safeguarding by design: one-tap reporting in every thread, constraints on DMs to/from under-18 accounts, rate limits, easy block, and the crisis floor reachable from inside a DM.

Why (VERIFIED, UX §4.3 + scoping §3.3). DMs carry the heaviest safeguarding load in the product; user-to-user ships with its safety design or not at all. Moderation is not a v2 feature for a platform with minors.

■ OPEN — awaits a lawyer / clinician / partner decision

WHERE AI COULD HAVE SAT:  AI scanning private DMs for grooming/crisis — the most invasive possible surveillance of minors.  
WHAT WE CHOSE INSTEAD:  Human-report-driven safety: one-tap reporting, age-based DM constraints, rate limits, block, and the crisis floor inside every thread.  
COST OF THE NON-AI PATH:  More product and policy work (building the reporting, the constraints, the human review) and less automated detection. In return: we don't surveil private messages of children, and safety rests on tools the man controls.

##### What happens on the back-end at this moment

| Data collected | DM content and metadata. High safeguarding sensitivity; user↔user especially, given minors. |
|---|---|
| Data security | Encryption in transit and at rest; strict access controls; DM content never used for analytics. |
| Data safety | DMs are invisible to the crisis layer by design (a known trade-off), which is exactly why the in-thread report button and crisis floor are mandatory (VERIFIED, UX §4.3). |
| System safety | Report and crisis paths inside a DM must work even when the rest is degraded. |
| Cybersecurity | Rate limits and abuse controls to stop the private channel being weaponised at volume; block enforced server-side. |

### Step 14 · Webinars (brotherhood, gathered)

##### What the man engages with

A traditional webinar with hidden identities: the host is visible/audible; attendees appear only as their avatar-and-handle, participate via reactions and typed Q&A, and never share camera or mic. (JUDGMENT — designed this session; not yet in the source specs.)

##### The decision, and the options

We chose live audio as the primary format, plus a recording afterward, over live video or recording-only.

- Option A — live video. Highest presence, but ~150–500+ MB/hour and the least reliable on cheap phones — the option that most betrays Siyabonga. Reserved for marquee moments, always with an audio-only way in.

- Option B — recording only. Cheapest, but loses the liveness that makes a webinar a gathering rather than a video.

- Option C (chosen) — live audio (~15–30 MB/hour) + a recording. Live audio delivers affordable liveness; the recording means a man who couldn't attend live isn't excluded.

Why (JUDGMENT). Liveness serves community; the recording serves inclusion. Community comes from real-time synchrony — other men reacting and asking at once — which audio delivers at a data cost a prepaid user can afford. Data figures are planning-grade, to be confirmed by testing.

■ JUDGMENT — our design reasoning, not a settled fact

WHERE AI COULD HAVE SAT:  AI transcription, AI moderation of the live Q&A, or an AI co-host.  
WHAT WE CHOSE INSTEAD:  A human host/co-host moderates the live room; optional human-made captions on the recording.  
COST OF THE NON-AI PATH:  A human moderator must be present for every live session. In return: no AI on a live surface where harm could surface in real time, and no AI processing of what men say in a vulnerable setting.

##### What happens on the back-end at this moment

| Data collected | Attendance and any typed Q&A. Attendance at a wellbeing-adjacent session is potentially health-related special information — minimise; do not build attendance-by-topic profiles. |
|---|---|
| Data security | Stream over TLS; recordings encrypted at rest with controlled access. |
| Data safety | A recording of a wellbeing session is sensitive content: who appears, who accessed it, and retention are POPIA questions for the lawyer (OPEN), not just engineering. If attendees are promised anonymity, identifying attendance data behind that promise would break both POPIA fairness and trust. |
| System safety | Live audio must degrade gracefully to slides-only; the crisis floor remains reachable during a session. |
| Cybersecurity | Access controls on recordings; a live room needs a human moderator, not just technical controls. |

■ OPEN — awaits a lawyer / clinician / partner decision

### Step 15 · The daily mentor — the one decision that made the app AI-free

##### What the man engages with

A daily point of contact for goal-setting, reflection, and signposting — described in our scoping document as “the core daily loop.” This was the single most important AI decision in the entire project.

##### The decision, and the options

The scoping doc originally specified this as “An LLM with a tightly-governed system prompt and… a hard escalation rule… The AI must never present as a therapist or claim a diagnosis” (VERIFIED). We have chosen to replace the AI mentor with a human peer-mentorship (“big brother”) programme.

- Option A — keep the governed LLM mentor. A generative assistant that meets a man in his own words at any hour. But it is generative AI — it makes the app “AI-native” on its core loop, carries a running inference cost, and is the highest-risk surface for saying something wrong to a man in a fragile moment.

- Option B — a rules-based guided loop. Tappable check-ins, pre-written prompts from his declared goals, hard-coded signposting, a rotating library of human-written “brother's words.” Fully AI-free, cheap, auditable — but a guided tool, not a conversation.

- Option C (chosen) — a human “big brother” peer-mentorship programme. Another man who has walked a similar road, vetted and trained, is the daily human point of contact. The structural jobs (goal-setting, progress, signposting) are handled by the rules-based tools in Steps 4, 9, and 12.

Why we chose the human programme (JUDGMENT). An LLM was always a proxy for human connection. For men dealing with isolation and “no one gets it,” another man who genuinely gets it is not a downgrade — it is the point, and it is the most literal expression of the brotherhood the platform is built on. It also makes the honest claim clean: with a human mentor, the app is completely AI-free and machine-learning-free, no caveats. And it removes our single biggest safety and liability exposure — open-ended AI conversation with a vulnerable man.

■ JUDGMENT — our design reasoning, not a settled fact

WHERE AI COULD HAVE SAT:  A generative LLM as the man's named first point of contact and 'core daily loop' — the definitive AI-native feature.  
WHAT WE CHOSE INSTEAD:  A vetted, trained human 'big brother' as the daily point of contact, with the structural jobs handled by rules-based tools.  
COST OF THE NON-AI PATH:  This is the honest heavy trade: we move the hard problem from 'how do we govern an AI' to 'how do we safeguard human relationships with vulnerable people.' That means vetting (possibly background checks), training and boundaries, a clear crisis-handoff protocol, safe matching, and ongoing supervision — all OPEN items for the safeguarding lead, clinician, and lawyer. It is more human work, but it is well-trodden ground with established safeguarding playbooks, and it is squarely the territory the committee cares about.

■ OPEN — awaits a lawyer / clinician / partner decision

##### What happens on the back-end at this moment

| Data collected | Mentor–mentee pairing; whatever a man shares with his big brother. No AI processing of any of it. |
|---|---|
| Data security | Pairing and any logged interaction in the operational/clinical store as appropriate; encrypted. |
| Data safety | A mentor is not a clinician and never carries a man's crisis alone — the crisis-handoff routes to the staffed crisis layer (Step 11). Mentor conversations are not mined for research or ranking. |
| System safety | The mentoring relationship must have the crisis floor reachable throughout; a mentor escalates, never handles crisis solo. |
| Cybersecurity | Vetting records access-controlled; a reporting path for a man to report a mentor; the ability to leave a pairing. |

## Part B · The expert's journey, step by step

The expert side is simpler than the men's side in features, but higher-stakes in safeguarding, because an unvetted person presenting as a professional to vulnerable men is a real harm vector. The expert experience is largely still to be designed (VERIFIED, UX §9.4 lists it as the next pass); what follows is the decided structure and the options at each step, with open items flagged rather than invented. The whole journey is governed by one principle: verification is human, never an algorithm auto-approving credentials — a deliberate example of keeping AI out of a safety-critical decision.

■ JUDGMENT — our design reasoning, not a settled fact

### Expert Step 1 · The role fork at onboarding

##### What the expert engages with

The first onboarding question forks the whole experience: “are you here for support, or as a professional?” One app, one backend, two role-based experiences. (JUDGMENT — the merge decision.)

##### The decision, and the options

We chose one app with a role fork over two separate apps.

- Option A — two separate apps. Double the codebase and maintenance for a solo developer (fails Siyabonga on his own time), and every cross-side interaction has to bridge two systems.

- Option B (chosen) — one app, role fork, shared backend. The standard two-sided-marketplace pattern; experts and men share the same rooms and messaging natively.

Why (JUDGMENT). It's less maintenance, and the interaction between experts and men is native rather than bridged — which matters because that interaction is the point.

WHERE AI COULD HAVE SAT:  AI could route a person to the right experience by inference.  
WHAT WE CHOSE INSTEAD:  The person self-declares their role; the expert path is then human-verification-gated.  
COST OF THE NON-AI PATH:  None — a self-declared fork is trivial. The real work is the verification gate that follows, which must be human.

### Expert Step 2 · The pending state (a safety-critical boundary)

##### What the expert engages with

Between declaring “expert” and passing verification, the person is in a limited holding state: they can complete their profile, upload credentials, and see how the expert experience works, but they cannot yet interact with users — no DMs to men, no posting in support rooms, no “verified” markers.

##### The decision, and the options

We chose a third ‘pending’ state over the two obvious extremes.

- Option A — no access until verified. Safe, but a locked door loses qualified professionals to drop-off.

- Option B — full user-level access while reviewed. Dangerous: an unverified person is inside the space with vulnerable men, able to build rapport under a professional guise — the grooming/impersonation vector.

- Option C (chosen) — a limited pending state. They set up their side of the house; the door to the users' side stays shut until a human opens it.

Why (JUDGMENT). It separates ‘can this person set themselves up’ (low risk, allow immediately, keeps them engaged) from ‘can this person reach a vulnerable man as an authority’ (high risk, gate behind human verification). Whether a pending expert may even read user/support content is an OPEN item for the ethics committee — our instinct is no read access to user content until verified.

■ OPEN — awaits a lawyer / clinician / partner decision

### Expert Step 3 · Credentials and verification (the highest-risk step)

##### What the expert engages with

The expert submits credentials; a human verifies them before any “verified” marker or user contact is granted. What exactly must be submitted, and what standard applies (e.g. HPCSA registration; how lay counsellors or peer specialists are treated; scope of practice), is a governance decision.

##### The decision, and the options

We chose human verification, explicitly not algorithmic auto-approval.

- Option A — automated credential checking / AI document verification. Fast, but auto-approving who may counsel vulnerable men is exactly the safety-critical decision that must not be automated.

- Option B (chosen) — a human verifies every expert. Slower, auditable, accountable.

Why (JUDGMENT + OPEN). This is the model example of deliberately keeping AI out of a safety-critical decision — a strong point for the committee. The credential rules themselves (who qualifies, what scope) are a clinical/legal governance decision, not ours to set.

■ OPEN — awaits a lawyer / clinician / partner decision

WHERE AI COULD HAVE SAT:  AI document/credential verification auto-approving experts.  
WHAT WE CHOSE INSTEAD:  A human checks and approves every expert; no auto-approval, ever.  
COST OF THE NON-AI PATH:  Real ongoing human cost (someone verifies every applicant) and slower onboarding. In return: no unqualified person is ever auto-granted authority over vulnerable men — and a concrete demonstration to the committee that we keep AI out of safety-critical calls.

### Expert Step 4 · The verified expert experience and conduct layer

##### What the expert engages with

A verified expert posts content (pinned to relevant rooms), responds to men who reach out, manages availability and load, carries the “turned to by” reputation, and receives broadcast crisis tickets (first-to-claim). A conduct/safety layer governs what happens if an expert behaves badly.

##### The decisions, and the options

- Expert→user contact. Chosen: experts respond within the platform, DMs badged and lower-risk than user-to-user. Whether an expert may initiate contact with a man is an OPEN safety decision.

- Reputation (“turned to by”). Chosen: a positive, additive signal — consistent with the no-negative-counter rule — sorted transparently, never a popularity ranking that buries newer experts.

- Crisis routing to experts. Chosen (VERIFIED, crisis brief): Tier-1 tickets broadcast to all on-call experts simultaneously, first-to-claim, with a timeout fallback to a backup roster and a stronger external-helpline prompt.

- Conduct. Chosen: a man can report an expert from any thread; supervision and accountability for experts; the ability to remove a verified marker. Details are OPEN for the safeguarding lead.

Why (VERIFIED + JUDGMENT + OPEN). The expert side inherits the same principles as the men's side — positive-only signals, human-owned crisis routing, safeguarding by design — with load-balancing (fewest active conversations first) protecting both experts and the men waiting.

■ OPEN — awaits a lawyer / clinician / partner decision

WHERE AI COULD HAVE SAT:  AI matching men to experts by predicted fit; AI ranking experts by engagement.  
WHAT WE CHOSE INSTEAD:  Rules-based matching from declared presenting issue → expert focus-area tags, ordered by availability/load; positive reputation signal, transparently sorted.  
COST OF THE NON-AI PATH:  Less 'optimised' matching than an ML recommender. In return: explainable matching ('we showed you experts tagged for what you told us'), no profiling of a man's health issues to feed a model, and no black box the committee would distrust.

##### What happens on the back-end across the expert journey

| Data collected | Expert identity and credentials (verified, sensitive); expert content; the man's presenting issue for matching (🔴 health, s26/s27, specific consent — VERIFIED governance §5.3). |
|---|---|
| Data security | Credentials and clinical-contact data encrypted; separate access controls for the expert role. |
| Data safety | The man's presenting issue is special information — specific consent, collect only what matching needs, walled from analytics. |
| System safety | Crisis-ticket broadcast and claim must be reliable; timeout fallback ensures no ticket is silently dropped. |
| Cybersecurity | MFA on the verified-expert role; deny-by-default; audit of verification decisions; rate-limited expert actions. |

## Part C · The algorithm, stated plainly

Every 'algorithm' in ManCaveSA is one of two things: a deterministic rule, or (held in reserve, gated) classical collaborative filtering. Neither is generative; neither is an LLM. This section states the whole logic in one place.

■ JUDGMENT — our design reasoning, not a settled fact

#### The governing objective (the thing that actually answers the committee's fear)

The harm in Meta-style algorithms is the objective, not the maths. Our algorithm optimises match-to-stated-goals and completion — never engagement, never time-on-app, never anything derived from vulnerability. Everything below follows from that.

#### Stage 0 — deterministic rules (launch; this tier never goes away)

- Inputs, exhaustively: declared aspiration, rooms joined, courses started/completed, language. Nothing inferred.

- Matching: set-intersection between the man's declared goals and human-authored tags on rooms, courses, and experts.

- Ordering: transparent signals only — recency and activity for rooms; completion rate for courses; tag-match then load (fewest active conversations first) for experts. Feed is reverse-chronological within joined rooms.

- Cold start: solved by design — the hand-authored aspiration→content mapping is the default, so a brand-new man always gets an editorially-chosen, safe experience. The algorithm degrades gracefully to human judgment.

- Performance: array intersection over tags — computable client-side on a three-year-old Android, no network round-trip, no model server to fail.

#### Stage 1 — classical collaborative filtering (gated, later, optional)

When volume justifies it, add item-item co-occurrence (“brothers who completed X also took Y”): counting, precomputed offline server-side, shipped as tiny static lists. The canonical reference is Koren, Bell & Volinsky (IEEE, 2009); the classical-vs-deep-learning distinction is documented in arXiv 2107.12677 (SOURCED). Two gates before it activates: a minimum-volume threshold, and the lawyer's sign-off on lawful basis.

■ SOURCED — external research this project; re-verify before submission

#### The properties that make it defensible (stated as properties, never as ‘perfect’)

- Bounded influence. The adaptive layer only re-ranks within the human-approved, tag-matched set — worst case is a suboptimal ordering of vetted content, never an unvetted recommendation.

- Hard data walls. Crisis usage, help-button touches, mood/struggle disclosures, DM content, post text, and reactions to hardship posts are architecturally excluded from all recommender inputs, forever.

- Declared over inferred. Personalises from what he told us, never inferred psychology — the POPIA-cleaner choice.

- Anti-feedback-loop quota. A fixed share (~20%) of every list is reserved for newest/least-shown items, rotated deterministically — the standard rich-get-richer mitigation.

- Explainability. Every ranking reduces to one sentence a man could read.

- Honest metrics. Success is measured by goal-progress and completions, not daily-active-users or dwell-time — because what you optimise is what the product becomes.

#### Known limitations we will not hide

Match quality at launch is modest — a handful of declared signals can't do more, and claiming otherwise would be false. Human tagging of content in three languages is an ongoing operating cost. Co-occurrence in a small community is sparse — which is exactly why Stage 1 is gated rather than promised. No recommender is 'airtight' or 'perfectly matched'; those don't exist, and claiming them would cost us credibility.

## Part D · What gets built when — the four stages

Everything above, re-sorted into four stages of need. These are defined to make this build's story cohere — what the app needs to exist at all, to survive (be lawful, safe, and trusted), to thrive (grow and retain), and to dominate (lead its category). The ordering is deliberately safety-first: the dangerous 5% is built before the enhancements.

■ JUDGMENT — our design reasoning, not a settled fact

### Stage 1 · Needed to EXIST

Without these, there is no product and no safe way to open the doors.

- The always-on crisis floor (Step 11). Built and tested before anything else — AI-independent, offline, cached SA numbers. The most-tested thing in the system.

- PWA entry + light account + pseudonymous handle (Steps 1–2). The data-light front door that passes Siyabonga.

- Onboarding: avatar, aspiration, first-class consent (Steps 3–5). Identity that feels his, and the consent firewall that makes everything downstream lawful.

- The feed + rooms + the post/triage surfacing (Steps 6–8). The core loop and the brand-carrying surfaces — with the human-first screening and the two-axis crisis routing.

### Stage 2 · Needed to SURVIVE

Without these, the product exists but is unlawful, unsafe, or untrusted — and dies.

- The POPIA firewall and four-store data architecture. Operational / clinical / de-identified analytics / append-only audit; de-identification at capture; consent state as a first-class property (VERIFIED, governance).

- The clinical governance of the crisis layer. Clinician sign-off on every tier threshold, the isiXhosa/isiZulu distress lexicon, and the minimum validated sensitivity before any classifier is ever used (OPEN).

- The legal basis for minors and special data. POPIA ss26/27/34/35 and the NHA/ethics consent route for 16–17-year-olds (OPEN, lawyer + REC).

- Security baseline. Encryption in transit and at rest, field-level encryption on the clinical store, deny-by-default access, MFA on privileged roles, and an independent penetration test before launch (SOURCED, risk-mitigation).

- Moderation + the daily check-in (Steps 9–10, safety parts). Community ships with moderation or not at all; the check-in routes distress.

- Expert verification (Expert Steps 2–3). Human-gated; no unverified person reaches a vulnerable man.

### Stage 3 · Needed to THRIVE

Without these, the product survives but doesn't grow or retain.

- The human big-brother mentorship programme (Step 15). The daily human point of contact that replaces the AI mentor — with its safeguarding, training, and crisis-handoff design.

- The recognition layer in full (Step 9). Awards and badges, once a community exists to recognise.

- The learning platform (Step 12). Offline-first microlearning, led by feed-native content, grown deliberately.

- The opportunity feed. Human-curated bursaries/learnerships/jobs — the clearest differentiator and the word-of-mouth engine (VERIFIED, scoping).

- Direct messaging (Step 13). Expert-first, then user-to-user with its safeguarding design.

- A CI security pipeline. Brought early because it protects every later phase (SOURCED, risk-mitigation).

### Stage 4 · Needed to DOMINATE

Without these, the product thrives but doesn't lead its category.

- Webinars (Step 14). Live-audio brotherhood gatherings plus recordings — community at Siyabonga-friendly data cost.

- Classical collaborative filtering (Stage 1 of the algorithm). Gated relevance improvements, once volume and legal sign-off allow — still non-generative.

- Governance and B2B artifacts. The sponsored-seats revenue model and the aggregate-reporting products, each behind lawyer + ethics sign-off (the defensible, non-data-selling path).

- Deeper language coverage and reach. Sesotho, Setswana, Afrikaans, Sepedi and beyond — built on the i18n architecture laid from day one.

- The optional, committee-gated AI capacity. If the ethics committee ever approves it, AI enters only through the same staged, validated path as the crisis classifier — never as the launch default, never on the safety net, always with a human able to override.

### Addendum · The accountability machinery (adopted after the original record)

Five measures adopted from a Palantir-derived accountability review, spanning the data-security, data-safety, system-security, system-safety and cybersecurity lenses: a hash-chained audit log (tampering detectable, not just discouraged); justification checkpoints on privileged actions — viewing a clinical record, exports, role changes, decryption — each with a logged 'why'; provenance columns on every record (source, captured-at, derived-from, pipeline-version), which make de-identification-at-capture provable and cascade-deletion possible; gated, rate-limited, logged decryption on the clinical store, so bulk decryption is alertable; and documented cascade-deletion behind a legal-eligibility check, because deletion eventually becomes irreversible. Alongside these, an operational-resilience layer: restore drills, an incident runbook, a load-shedding on-call protocol, and scheduled re-verification of the cached crisis numbers.

The framing that belongs in the committee room: this is the machinery of provable protection, pointed deliberately at minimisation — take the accountability engineering, refuse the data-maximising purpose. (SOURCED — vendor-authored engineering documentation, an input to the PIA and the pen-test, not a certification. Thresholds and the deletion-eligibility rules are OPEN specialist items.)

■ SOURCED — external research this project; re-verify before submission

### Closing note

Read as a whole, the through-line is one discipline: use the simplest mechanism that does the job, keep AI off every consequential surface, and let humans do the human work. The app is AI-free at launch not by accident but by a chain of deliberate choices, each recorded above with what it cost and why we paid it. Where something is still open — the minors' lawful basis, the crisis thresholds, the mentorship safeguarding, the penetration test — it is named as open, because a decision record that hid its open questions would be worthless to the people who have to close them.
