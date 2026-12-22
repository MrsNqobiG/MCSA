# MCSA — Research programme + AI for offline/DDIL (19 Oct 2026)

Status: PROPOSAL. Nothing in it is built. Operator decisions are in §6.

## 0. Limits, stated first
- **HealthLeap-style prediction is removed** (operator, 19 Oct). No model scores or predicts conditions in individual men.
- **No ethics approval yet.** Every study here needs a registered research ethics committee (REC) first, e.g. CPUT's, under the NHREC guidelines v3.2 (May 2026, cited in Experience Excellence I4), plus POPIA s27(1)(d). Until then the competition shows **design + synthetic data only**.
- **"Palantir DDIL requirements":** no requirement list from Palantir is in the project, and my search found none. Part B maps to the four general DDIL conditions — **D**enied, **D**isconnected, **I**ntermittent, **L**imited — not to a Palantir document.
- **Instruments:** only free-to-use measures are named: WHO-5 (verified earlier via CORC) and PHQ-9 (no permission required, per Healthify; a screening tool, not a diagnosis). Everything else is "to choose with the PhD partner", with no instrument named from memory.

---

## Part A — The research programme

### A1. One sentence
> MCSA is a **research platform about how South African men find help**: consented, offline-inclusive, multilingual, and disclosure-safe. Researchers ask questions; the data stays behind the wall; only checked results come out.

### A2. Research questions
| # | Question | Data | Design | Consent tier |
|---|---|---|---|---|
| R1 | **Time to a human.** How long from reaching out to reaching a person, by province, language and time of day? | Operational timestamps (ticket, rally, booking) | Descriptive, aggregate | Tier A |
| R2 | **The referral pathway.** Of men referred, how many book, attend and return? Where do they drop off? | Referral tracker (sent → booked → seen) | Funnel, aggregate | Tier A |
| R3 | **Brotherhood and wellbeing.** Do crews, the Net, rallies and grootman matches go with better wellbeing over 12 weeks? | WHO-5 at weeks 0/4/8/12 + participation | Observational cohort. **Association, not cause**, stated in every output | Tier B |
| R4 | **Help-seeking change.** Does willingness to seek help change after joining? | A validated help-seeking measure (to choose with the PhD partner) at weeks 0 and 12 | Pre/post cohort | Tier B |
| R5 | **Offline and limited connectivity (unique to MCSA).** How much help-seeking happens with no or weak signal? Does saving on the phone stop lost attempts? | Opt-in sync telemetry: queue sizes, time to sync, failures. No content | Descriptive + engineering | Tier A (research switch, decided) |
| R6 | **Equity.** Who is reached and who isn't, by language, province and phone class? | Aggregate counts | Descriptive | Tier A |
| R7 | **What men value and why they leave.** | "Did that help?", goodbye survey, interviews | Mixed methods | Tier B / Tier C |
| R8 | **Staff wellbeing.** Moderators', grootmen's and pros' load and secondary stress | Shift data + a validated staff measure (to choose) | Cohort | Separate staff consent |
| R9 *(optional; kept, 19 Oct)* | **How well a standard questionnaire matches later professional judgement.** PHQ-9 (or PHQ-8) taken voluntarily, compared with a diagnosis the man **chooses** to share later | Questionnaire + consented diagnosis link via research ID | Validation study; aggregate sensitivity/specificity only; **nothing shown to him or acted on automatically** | Tier B + a clinician governs the sub-study |

### A3. Consent tiers (POPIA consent kept separate from research consent; decided)
- **Tier A: de-identified aggregate.** Recorded under the existing research switch. Published only under the disclosure policy (A5).
- **Tier B: consented longitudinal cohort.** A separate, plain-language research consent.
  - He gets a **random research ID** per study. The link between his account and the research ID is held by a **data custodian** who is not the analyst (separation of duties).
  - He can withdraw at any time, and his data stops being used from then on. Whether already-published aggregates can be recalled is a REC question.
- **Tier C: interviews and focus groups.** Consent per session. Transcripts are de-identified before analysis and stored in SA.

### A4. How the R9 diagnosis link works, if kept (anonymous to researchers)
1. He takes the questionnaire voluntarily in a "check yourself" lesson. It is scored by fixed rules, with no AI.
   - **Question 9 of PHQ-9 asks about self-harm. A "yes" goes straight to the human crisis path.** Alternatively, use the version without that question (PHQ-8; its licence is still to be checked).
2. Later, if he sees a professional, the app asks him once: "Would you share what your professional told you, for research?" The answer is a yes/no list he picks from, or the professional records it with his permission (Permission Layer "pull request").
3. Only the research ID travels. The analyst never sees an account or a name.
4. The output is aggregate only: "the questionnaire agreed with professionals X% of the time (n ≥ 10)".

### A5. Protecting the outputs (already decided, applied here)
- Suppress cells under 10, round to 5, secondary suppression, no percentages on small denominators.
- Two-person sign-off on every release, plus a **public release register**.
- Five Safes tiers: Tier 0 open indicators → Tier 1 a sponsor's own cohort → Tier 2 later, where researchers send code and only checked results return, with no row export.

### A6. The research console: the researcher-side showcase
- **A synthetic twin of the data** with the same schema, statistically similar and labelled synthetic. Researchers build and test their analysis on it.
- **Run on real data behind the wall.** The result goes through an **automatic disclosure check** (rules from A5: cells under 10, rounding, secondary suppression) before a human second check.
- **Every query is logged** in the hash-chained audit log, with its purpose tag.
- **Later:** differential-privacy noise for published statistics.
- **Demo:** the console running on synthetic data, showing a suppressed cell being blocked and a release logged. This shows that MCSA is useful to researchers without exposing a single man.

### A7. What men get back
- "Your data helped" receipts: which studies used his research ID (he sees it; nobody else does).
- A plain-language findings summary each quarter ("you said, we did").
- Possible thank-you incentives (e.g. data bundles). **The REC decides whether and how much.**

---

## Part B — AI and smart methods for offline / DDIL

**Rule carried over:** learned models stay off the crisis path. Statistical estimates and fixed rules are fine anywhere, because they decide nothing about him.

**Verified in code (cloud copy, 2 Oct):** the same heavy-words pre-sort runs **on the phone** in the composer (`wire.js` → `lexicon.js`). Help therefore appears with no signal. **Limit:** the word list is English only today; the five-language misspelling-proof matcher is planned.

| DDIL condition | Method | AI or rules? | Where it runs | What it does | Status |
|---|---|---|---|---|---|
| **Limited** | **Link-quality estimate** (moving average / simple filter) | Statistics | Phone | Picks batch size, retry timing and a text-only mode; skips images on a weak link | DEMO (signal-aware delivery, decided) |
| **Limited** | **Priority queue:** crisis → consent → check-in → bookings → posts → reactions → media | Rules | Phone + server | The most important things go first when there's a little signal | Partly built; extend |
| **Limited** | **Trained compression dictionary** built from our own public content, not men's | Learned from public data | Server + phone | Smaller sync payloads | ROADMAP; browser support **unverified** |
| **Disconnected** | **On-phone pre-sort + misspelling-proof matcher** | Rules | Phone | Help card at once with no signal | Built (English); 5 languages planned |
| **Disconnected** | **Offline search** (BM25 over saved lessons, directory, help) | Classic ranking | Phone | Find things with no signal | DEMO |
| **Disconnected** | **Read-aloud** with the phone's own voices | On-device speech | Phone | Works offline where the phone has voices (varies, unverified) | DEMO |
| **Disconnected** | **Spaced repetition** (SM-2) on the phone | Rules | Phone | Lessons come back even offline | DEMO |
| **Intermittent** | **"Get ready" prefetch** before known events: his booking, his crew huddle, his next lesson | Rules (his calendar) | Phone | Everything needed is saved before he goes quiet | NEW, proposed |
| **Intermittent** | **His own dead-zone forecast**: learns from his phone's own sync history *what time of day* signal usually drops (no location) and syncs just before | Statistics on the phone; never leaves the phone | Phone | Fewer "not sent yet" moments | NEW; approved (§6) |
| **Intermittent** | **Conflict-free merging** (CRDTs) for goals, drafts and the safety plan across devices | Rules | Phone + server | No lost edits when two copies change offline | ROADMAP |
| **Denied** | **Region outage detection** (CUSUM on opt-in sync failures by province) | Statistics | Server | Spots a tower or area going dark. Staff are told, and the on-call roster widens | DEMO (synthetic) |
| **Denied** | **Load-shedding awareness** (power-cut schedules) for pre-sync and the on-call roster | Rules | Server | Prepare before a scheduled outage | NEW. Needs a schedule source (likely a third party: dependency stop). Whether cuts are still frequent in 2026 is **not checked** |
| **All** | **Failure-pattern grouping** (clustering device class × failure) | Learned, telemetry only | Server | Find which phones or networks struggle | DEMO (synthetic) |
| **All** | **Predicting sync failure** per device class (XGBoost) | Learned, telemetry only | Server | Fix the worst cases first | ROADMAP (needs pilot data) |
| **All** | **The DDIL test rig:** the four network conditions, run in CI | Test automation | CI | Proof, not claims | Built (L88 + five-browser CI); extend |

**The DDIL showcase for judges:** one phone, data off. He types something heavy and help appears instantly, on the phone. He books a session and it's saved. Signal returns and everything syncs in priority order, with a visible status line. On a laptop, the outage detector lights up a province (synthetic).

---

## 6. Operator decisions
(filled in as answered)
- **R9 · Kept, as described.** An optional, clinician-governed sub-study, approved by the REC first. Uses PHQ-8 (no self-harm question) unless a clinician runs the crisis route for PHQ-9 question 9. Group totals only; nothing shown to him or acted on automatically.
- **Research shown to judges (synthetic data):** all four. The research console; time-to-human + the referral pathway (R1/R2); offline help-seeking (R5); the wellbeing cohort (R3), labelled "association, not cause".
- **His own dead-zone forecast: yes.** On the phone only, using only his phone's own sync times, no location. He can switch it off, and settings explain it in plain words.
- **Load-shedding: design now, build after.** Document the pre-sync and roster plan. The schedule source is chosen later (likely a paid third party: dependency stop).

---

## Part C — Phone modes: his choice of best experience, offline-ready or battery saver (operator, 19 Oct)
**Limit:** the app's battery use has not been measured. The savings below are expected, not proven, until we measure (C4).

### C1. He chooses the mode; nothing is imposed (operator, 19 Oct: "no set rules for anyone")
Three modes. **Every time he switches, he sees in plain words what he gains and what he trades off.** He can change mode at any time, from Settings or the status line.

| Mode | What he gets | What he trades off (shown on every switch, ⟦COPY-UNREVIEWED⟧) |
|---|---|---|
| **Best experience** (proposed default) | Animations, the walk-out cheer, sound, the freshest updates | "Uses more battery and data." |
| **Offline-ready** (DDIL-optimised) | Saves more to the phone before signal drops (dead-zone forecast + "get ready" prefetch, widened); syncs the moment signal returns; priority order kept | "Uses more storage, and more data and battery while you have signal, so you're covered when you don't." |
| **Battery saver** | No animations or sound; syncs only when he opens the app; still images; only the essentials saved ahead | "Things may be a little out of date until you open the app. Celebrations are quiet." |

**Fine-tuning:** each mode can be adjusted in one place, e.g. "sound on, everything else saver". The trade-off line updates as he changes things.

**Low battery:** where the browser can report it (unverified which browsers), the app **offers** Battery saver with its trade-off line. It never switches by itself. He can say "don't ask again".

**The one promise that holds in every mode.** This is a safety promise, not a rule about his comfort, and the app says so: *"Help always works, in every mode."* That covers:
- the help card always saved on the phone;
- the crisis ticket and its retry;
- his queued words never dropped;
- the status line.

**Not included:** a dark theme would change the LOCKED visual system, so it's a §12.5 written-decision stop.

### C3. Screen
- **N113 · Phone mode** (Best experience / Offline-ready / Battery saver, with a trade-off line on every switch; fine-tuning; status-line shortcut; low-battery offer).

### C4. Measuring it
On the demo phone, in each of the three modes, measure:
- data used per session;
- network requests per hour;
- CPU time.

Report only measured numbers.

---

## Part D — Palantir alternatives, REA, and DDIL gaps found in code (20 Oct 2026)

### D0. Limits
- I didn't check the Palantir write-up the operator pasted, or its links. Nothing below relies on it.
- Product facts come from the pages linked, opened on 20 Oct. Some are vendor blogs, and those are marked. Licences for PowerSync and Zarf, and for the Yjs/Automerge merge libraries, were **not checked**.

### D1. Decisions (operator, 20 Oct)
- **No reverse-engineering or cloning of Palantir.** We build the patterns ourselves.
- **"Our own DDIL build"** fixes the gaps in D3 (plan in D4).
- **REA on our own app only.** It runs in Claude's cloud workspace via `npx`, never on the laptop and never as an app dependency. REA's README says it is for "lawful research, education, interoperability" on software you own or may examine.

### D2. Palantir pieces and what we use instead
| Palantir piece | Alternatives checked | MCSA choice |
|---|---|---|
| Ontology + sync (offline queue, delta sync, conflict handling) | [PowerSync](https://powersync.com/blog/electricsql-electric-next-vs-powersync) (vendor blog: local SQLite, upload queue, server copy wins, no CRDTs, Postgres). [Replicache](https://replicache.dev/): "in maintenance mode", free, open-sourced, makers say migrate to Zero. [Zero](https://bugs.rocicorp.dev/issue/4019): "For beta, Zero will not support offline writes"; current status not confirmed. ElectricSQL: per PowerSync's 2024 post, read-path only and "Electric Cloud has shut down" (may have changed) | **Our own encrypted queue**, gaps fixed (D3–D4). Revisit PowerSync after the competition if goals or the safety plan ever sync |
| OSDK | Our typed API on Postgres | Already covered |
| Apollo (edge deployment) | [Zarf](https://openssf.org/?p=9197) (OpenSSF open-source project for air-gapped delivery) | Not needed: the "edge" is his phone; the service worker updates the app there |
| Workshop (no-code) | not checked | Not needed: staff screens are our own pages |
| Gaia (offline map) | [MapLibre + PMTiles](https://docs.protomaps.com/pmtiles/maplibre) (site footer: BSD and ODbL) | Not needed: the Majita map is province totals; a simple drawing of the 9 provinces is enough. No live map of men |

### D3. Gaps found in the code (laptop branch build/st5, 940f9af; read, not yet run)
| # | Gap | Evidence | Effect |
|---|---|---|---|
| DG1 | **A sent item can be sent again** | `MockupApp.svelte:104–109`: aborts after 12 s and returns 'retry'. `offline-queue.js` resends. `checkin.ts` inserts and calls `raiseTicket` with no duplicate check (no client id anywhere in `src/`) | On a slow line, a duplicate check-in, a duplicate audit event and, for a heavy face, a **duplicate on-call ticket** |
| DG2 | **Two tabs can flush the same queue** | `flushing` guard is per tab (`MockupApp.svelte:115–117`) | Same duplicates as DG1 |
| DG3 | **Send order is first-in, first-out** | `flush()` sends `getAll()` in insertion order | Decided order (B, "priority queue") not applied; consent first would always honour his latest consent |
| DG5 | **The offline crisis ticket (F-009) is decided but not built** | Operator, 17 Oct (`BUILD_LEDGER.md` line 1492: "queue a crisis ticket offline (F-009)"); `BUILD_LEDGER.md` line 1525: "F-009 is not built"; `offline-queue.js` still says a help request "is never queued"; brief `docs/proposals/crisis-ticket-retry.md` (1 Oct) | On a bad link the "I'm not safe" ticket can be lost (`BUILD_LEDGER.md` line 959). When built it **must** use the U1–U3 marker, or a lost reply creates duplicate crisis tickets |
| DG4 | **No "only what changed" reads** | Feed and notifications reload in full | More data on prepaid; design note first (U8) |

### D4. Plan (one job per step; tests first-class)
U1 database column so the server can recognise a repeat · U2 server ignores a repeat and raises the ticket once (test: same check-in twice → 1 row, 1 ticket; two different heavy check-ins → 2 tickets) · U3 the app attaches the marker to live and queued check-ins · U4 one tab sends at a time (browser support checked online first) · U5 consent before check-ins · U6 visible sync line · U7 REA audit of our own build (cloud workspace) · U8 design note for "only what changed" reads. · **U9 F-009: the offline crisis ticket**, built from its own brief, test first, after U1–U3 (crisis path, so it goes alone and every step is shown to the operator).
**Locked rules untouched:** until U9, a help request is still never queued; no AI on the crisis path; the fix removes duplicates only.
