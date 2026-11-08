# MCSA — Weaknesses and threats, with solutions (17 Oct 2026)

Status: ANALYSIS. It builds on `MCSA_SWOT_v1.md` (4 Oct) and `MCSA_Competition_Evaluation_v1.md` (4 Oct), and does not repeat their strengths. The sources are:
- today's code audit (F1–F29);
- the screenshots (V1–V5);
- the gap matrix;
- four research passes;
- the project documents.

## 0. Limits, stated first
- **Severity is judgement; likelihood is a rough estimate.** Nothing here is a probability. Severity: **S1** could end MCSA or harm a man · **S2** loses the competition or a key user group · **S3** degrades quality.
- **Some code findings come from reading the code, not from running it.** Each is marked *(read)* or *(tested)*.
- **Competitor facts are their public claims** (from `MCSA_Competing_Technologies_v1.md`). I did not re-verify them today.
- **Finding: the track.** `MCSA_Competition_Evaluation_v1.md` (4 Oct) records the entry as **Category A, Track 3 (Secure Workflow and Referral), TRL 4, Applicant CPUT**. Today you said you weren't sure. Please confirm against the submitted form; this document assumes Track 3 is primary.
- **"Exhaustive" is the aim, not a guarantee.** §17 lists what this analysis could not check.

---

## 1. Competition and eligibility
| # | Weakness / threat | Sev | Solution | Owner / status |
|---|---|---|---|---|
| C1 | **One-entry rule (s4.7).** Both entries name CPUT as Applicant. Disqualification can happen "including after winner selection" | S1 | Written confirmation from info@satechchallenge.co.za | You (handling) |
| C2 | Contact person on the acceptance email (Zandisile Mkubukeli) is unknown to the team; competition mail may be missed or go to someone else | S2 | Confirm who Zandisile is; ask SATIC to add your address | You |
| C3 | Stage 2/3 dates and format are unknown, so rehearsal can't be timed | S2 | Ask SATIC; prepare live + recorded demo | You + me |
| C4 | **Device component is thin.** The guidelines want hardware + AI + workflow; MCSA's "device" is the man's phone | S2 | Frame the low-end phone as the device; show the offline demo on a real low-end Android; native Android shell is roadmap | Me (framing), you (phone) |
| C5 | **AI-framed challenge vs an AI-free crisis path** | S2 | "AI where it's safe, proof where life is at stake" + live non-LLM register items | Decided 17 Oct |
| C6 | **Due diligence catching an overclaim.** It checks TRL claims, regulatory status and IP (s10.18). Live risks: "works on an empty balance"; "hosting in South Africa"; "12 months retention"; "verified helplines" | S1 | Claims register: every pitch sentence linked to evidence; remove or rephrase the four claims | Me (register), you (approve) |
| C7 | **Prize money goes to CPUT, which decides the allocation (s10.33)** | S2 | Written allocation agreement with CPUT before Stage 3 | You |
| C8 | **TRL mismatch.** The TIA draft speaks of TRL 5–6 while the entry is TRL 4 | S2 | Keep TRL 4 everywhere in competition material | Me (check docs) |
| C9 | **No deck, video or technical summary seen yet** | S2 | 10-slide deck, 2-page technical summary, 3-min video with offline backup | Me + you |
| C10 | **Scope sprawl.** Many new units decided today. Judges reward one thing working end to end | S2 | Demo set frozen: crisis spine + offline + Net + 4 AI items; everything else on roadmap slides | Me (propose freeze) |

## 2. Clinical safety and governance
| # | Weakness / threat | Sev | Solution | Owner / status |
|---|---|---|---|---|
| K1 | **None of the 7 crisis numbers has been dialled** (§12.4); 10111/10177 have no primary source | S1 | A human dials each, records date, hours and cost; card shows "checked on" | You / partner |
| K2 | **No clinician** has signed the triage rules, word list, thresholds, timeouts or copy. Judges' 2nd tie-break is Clinical Utility | S1 | Name a clinician (Hilda?); sign via `tools/sign-clinical.mjs`; until then demo mode + spoken caveat (decided) | You |
| K3 | **The word list misses misspelt and SMS-style posts (0%)**; overall recall 48% on synthetic posts | S1 | Misspelling-proof matcher (decided, mechanical) + measured false matches; never presented as detection | Me |
| K4 | **A Tier-1 ticket can go unseen.** No push today; alerts are log lines | S1 | Auto-refresh + push + SMS fallback (decided) | Me |
| K5 | **A claimed ticket has no way back to the man (F-011)** — the counsellor can't reach him through the app | S1 | Design the reply channel (consented, his choice of route) | Me (proposal) |
| K6 | **Nothing closes a ticket**, so deletion can be held forever | S2 | Expert outcome + 30-day cap (decided, UNSIGNED) | Me |
| K7 | **Shared phone: a ticket could carry the wrong man's identity** | S1 | "Is this you?" after the numbers (decided) | Me |
| K8 | **Peer harm.** Bad advice, pile-ons, glorifying self-harm, contagion after a death | S1 | Safe-messaging guidelines in the moderator runbook; post-death protocol; room rules | Me (draft) + clinician |
| K9 | **His Net** could put the burden of a crisis on untrained peers, or be misused for control | S2 | "How to respond" card; numbers always first; alert caps; easy leave; abuse route (designed) | Me |
| K10 | **No youth line** in the verified list; under-18 disclosures happen | S2 | Source and dial one (§12.4); moderator protocol (decided) | You |
| K11 | **The PHQ-9's validity in SA men is not established** (validation sample 75% female) | S3 | Use only as a clinician tool; no clinical claims | Me |
| K12 | **A death on the platform.** The worst event. There's no incident plan for it | S1 | Critical-incident protocol: family/police contact rules, staff debrief, comms, lawyer, regulator | Me (draft) + lawyer |

## 3. Legal and regulatory
| # | Weakness / threat | Sev | Solution | Owner / status |
|---|---|---|---|---|
| L1 | **No lawyer yet** (affordability) | S1 | Pro-bono routes: university law clinics, the incubator's legal partners (to explore); prioritise 5 questions | You |
| L2 | **HPCSA Booklet 10 may forbid telehealth-only services** (secondary source) | S2 | Hybrid design (decided); lawyer reads the original | Lawyer |
| L3 | **SAHPRA medical-device classification** if we say "triage" or "decision support" | S1 | Intended-use statement: "referral and community, no diagnosis"; wording audit; written regulatory opinion | Me (draft) + lawyer |
| L4 | **Individual reporting duties for moderators** (DVA s2B, SOA s54, FPA s24B) | S2 | Statutory-report route (decided, UNSIGNED) | Me + lawyer |
| L5 | **POPIA health-information regulations (in force 6 Mar 2026)** — whether they reach MCSA is unknown | S2 | Lawyer question; institutional products stay aggregate-only | Lawyer |
| L6 | **Information Officer not registered**; PAIA manual; breach process | S2 | Register on eServices; PAIA manual; breach runbook (A2) | You + me |
| L7 | **Retention periods undecided**, while the consent screen promises "12 months" | S2 | Remove the promise until the lawyer sets the periods | Me (copy) |
| L8 | **Cross-border transfer (s72)**: AI providers, SMS and push providers, any non-SA host | S2 | Inventory of processors + data location; SA hosting (Fly jnb) | Me |
| L9 | **Defamation and illegal content** posted by members | S3 | Takedown process + reporting (exists) + terms of use | Lawyer |
| L10 | **IP.** Stickers commissioned (contract needed); Stanley-Brown template is copyrighted (decided: our own); logo ownership | S3 | Commission contract with IP assignment; founder IP assignment (drafted) | You |
| L11 | **Terms of use, privacy notice and age attestation** not lawyer-reviewed | S2 | Lawyer review | Lawyer |
| L12 | **Moderators' and grootmen's status** (volunteer vs worker; background checks) | S3 | Volunteer agreement; checks policy | Lawyer |

## 4. The men's experience
| # | Weakness / threat | Sev | Solution | Owner / status |
|---|---|---|---|---|
| U1 | **Offline, he's treated as signed out**: check-ins look saved but aren't (F1, read) | S1 | Offline session snapshot (approved) | Me (next) |
| U2 | **Typed words lost**: rally and DM text cleared before saving (F9, read) | S2 | Hospitality H3 | Me |
| U3 | **Silent failures** on posts, reactions and 4xx refusals (F5, F25, read) | S2 | H2 + H4 status line | Me |
| U4 | **Visual flaws a judge would see**: placeholder stickers, squashed button, test experts, cut-off card, broken avatars offline (tested by screenshots) | S2 | Visual fix loop (next) | Me |
| U5 | **A returning man lands on the landing page**, not Home | S3 | Auto-route a signed-in man to Home | Me |
| U6 | **Only 5 strings translated**; Setswana/Afrikaans none; no native-speaker review | S2 | Native-speaker partners; say "English + partial" honestly | You |
| U7 | **No real man has used it** (no usability test) | S2 | 5–8 man hallway test before Stage 3 (synthetic accounts) | You + me |
| U8 | **Language may feel clinical or Western** to some men (SA studies) | S3 | Strength/action language (M2) + tester feedback | Me |
| U9 | **Data cost**: first visit ~0.9 MB build + avatar art | S2 | Measure bytes; lighter avatars (WebP); data-free later (decided) | Me |
| U10 | **Stigma of being seen at an event or with the app on a shared phone** | S2 | PIN + quick exit (decided); neutral notifications | Me |
| U11 | **Returning men find little new**: demo content only | S2 | Content calendar: webinars, firesides, lessons | You |
| U12 | **Account recovery** needs codes men will lose; no recovery e-mail | S3 | Optional recovery e-mail (designed) or a grootman-assisted reset (design) | Me |

## 5. Offline and reliability
| # | Weakness / threat | Sev | Solution |
|---|---|---|---|
| R1 | **Duplicate sends on a flaky line**; no one-time IDs (read) | S2 | U13 one-time IDs (approved) |
| R2 | **A queued item can land in another account** (F3, read) | S1 | Bind queue items to an account; wipe on account change |
| R3 | **Logout with no signal leaves the session alive** (F4, read) | S1 | "Finish when signal returns" (decided) |
| R4 | **Storage eviction** (Safari 7-day, low storage) can remove the card and queue (platform claim) | S2 | `navigator.storage.persist()` + install prompt + icon |
| R5 | **All-or-nothing install** on a flaky first visit (F14, read) | S2 | Resilient install: card first, shell in parts |
| R6 | **No proof on iPhone/Safari offline** (tests block the worker there) | S2 | Find a WebKit proof path + a real iPhone run |
| R7 | **Tests that pass for the wrong reason** (slow-network drop test; setOffline alone) | S2 | Fix the specs (T1) |
| R8 | **Not deployed**; real-host behaviour unknown | S2 | Fly trial deploy → phone rehearsal (approved in principle) |
| R9 | **Single region, single database**; no failover | S3 | Backups + restore drill (exists); document the RTO |
| R10 | **CI minutes on a private repo**; 5-browser matrix is costly | S3 | Nightly full matrix, Chromium on push |

## 6. Security and privacy
| # | Weakness / threat | Sev | Solution |
|---|---|---|---|
| P1 | **No penetration test or external review**; 32 open ASVS gaps | S2 | Fix the top ASVS items; pen-test before launch (budget) |
| P2 | **Clinical encryption key in an environment variable** | S2 | Managed secret store / KMS before launch |
| P3 | **Recovery code bypasses staff 2FA** (open decision H5) | S2 | Require the second factor, or a staff-assisted reset |
| P4 | **Crisis API is unthrottled by design** → flood risk | S2 | Flood design: per-session soft limits + humans see grouped floods; never block the numbers |
| P5 | **Bots and fake-distress floods** burying the human queue | S2 | Near-duplicate hashing + velocity rules (register) |
| P6 | **Staff account takeover** exposes disclosures | S1 | Passkeys for staff (built), least privilege, the "why" log, alerts on bulk views |
| P7 | **Phone at rest**: anyone holding his unlocked phone can open the app | S2 | PIN (decided); be honest about the limit |
| P8 | **Re-identification from institutional outputs** (small cohorts, differencing) | S1 | I1 disclosure control (k ≥ 10 + rounding + secondary suppression) |
| P9 | **Supply chain**: AI-written code, npm dependencies | S3 | SBOM, pinned deps, Scorecard (built); dependency review on every add |
| P10 | **CSP nonce reuse** in the cached app page (read) | S3 | Hash-based CSP for the cached page, or accept with justification |
| P11 | **WhatsApp channel exposes phone numbers** | S2 | No join key (LOCKED); one-way door only |

## 7. Moderators, grootmen, professionals
| # | Weakness / threat | Sev | Solution |
|---|---|---|---|
| M1 | **Moderator burnout and vicarious trauma** | S1 | D1–D4 (collapsed content, breaks, debriefs, supervision budgeted) |
| M2 | **Who moderates at 2am?** No roster of volunteers yet | S1 | Recruit SADAG/LifeLine-trained volunteers; honest hours; numbers always on screen |
| M3 | **Grootman model undecided** (§12.6 stop) | S2 | Design proposal + safeguarding |
| M4 | **Professionals: no recruitment pipeline, no payment model** | S2 | CPD intention (decided), stipends for on-call, booking fees later |
| M5 | **Verification fraud** (impersonation of a registered person) | S2 | P1 verification (register + ID + selfie + reference, re-check) |
| M6 | **On-call fatigue / alert fatigue** | S2 | Shift caps; alert caps; fair rota (staffing maths) |
| M7 | **Staff pages fall over under load** (shed) | S2 | Never shed `/expert` (decided) |
| M8 | **Staff tools not tested for accessibility beyond axe** | S3 | Screen-reader pass on staff flows |

## 8. Institutions and data
| # | Weakness / threat | Sev | Solution |
|---|---|---|---|
| D1 | **No institutional partner yet** (no letters of support) | S2 | Ask SADAG, a clinician, CPUT for letters; one provincial health contact |
| D2 | **Trust collapse if data is ever sold or shared badly** (Crisis Text Line/Loris; BetterHelp FTC) | S1 | Aggregate-only, no ads, no data sales; public release register |
| D3 | **DHIS2/FHIR integration unverified** | S3 | Indicator dictionary now; ask one provincial team |
| D4 | **Research use needs ethics + separate consent** | S2 | Partner REC (NHREC v3.2) + DUA template |

## 9. Business model and finance
| # | Weakness / threat | Sev | Solution |
|---|---|---|---|
| B1 | **No revenue model proven**; free to men | S2 | Sponsored seats, EAP licences, aggregate insights subscriptions, grants; test one paying partner |
| B2 | **Human-ops cost is unmodelled** (moderators, on-call, supervision) | S1 | Cost model per 1,000 men from the staffing maths; show it to judges |
| B3 | **Funding dependency** (competition, TIA) | S2 | Pipeline of 3+ funders; milestone-based budget |
| B4 | **Recurring costs**: hosting, SMS, push, TTS, supervision, insurance | S3 | Monthly budget sheet; free tiers where safe |
| B5 | **Professional indemnity and liability insurance** not in place | S2 | Quote before launch |
| B6 | **Unit economics of EAP/medical-aid sales** unknown | S3 | Market test after pilot |

## 10. Team, founders and governance
| # | Weakness / threat | Sev | Solution |
|---|---|---|---|
| T1 | **Key-person risk**: one builder, AI-assisted; the knowledge lives in documents and one laptop | S1 | Repo pushed; runbooks (exist); a second technical person; documented handover (`SESSION_STATE.md`) |
| T2 | **Founders' time is split** across other ventures and work | S2 | Weekly time budget; cut scope to the demo set; a named owner per area |
| T3 | **No named clinician, lawyer, UX or DevOps advisor** (Team criterion) | S2 | Advisory board of 3–5 with one-line credentials |
| T4 | **60/40 shareholding**: deadlock or majority control | S3 | MOI Majority Consent (75%) for reserved matters + the shareholders' agreement (drafted for signing) |
| T5 | **Company registration lodged 6/7 Oct; name/number not yet confirmed** | S3 | Use the registered details once issued; never invent them |
| T6 | **Founder wellbeing**: building a crisis service is heavy | S2 | The same supervision/debrief offer as staff |

## 11. Market, adoption and brand
| # | Weakness / threat | Sev | Solution |
|---|---|---|---|
| G1 | **WhatsApp convenience** — men already talk there (Hospify lesson) | S2 | WhatsApp as a one-way front door; offline-first speed |
| G2 | **Vula, CareConnect** (referral scale), **SADAG/LifeLine** (trusted brands) | S2 | Partner, not compete: MCSA as the men's front door that refers into them |
| G3 | **Men don't seek help**; mental-health apps keep a median 3.3% at day 30 | S1 | Value-based retention plan (M1–M13), measured honestly |
| G4 | **Brand overlap**: "Men's Conference" may read as a church/event brand; the old shield-with-cross logo (being replaced) | S3 | Your logo (decided); test the name with men |
| G5 | **Cultural range**: one voice may not fit every language group | S3 | Native-speaker content partners |
| G6 | **A bad media moment** (a death, a leak, a harmful post) | S1 | Incident and comms protocol (K12) |

## 12. AI positioning
| # | Weakness / threat | Sev | Solution |
|---|---|---|---|
| A1 | **Calling rules "AI" could look like spin; not using AI could look weak** | S2 | Precise words: "explainable, clinician-owned rules and verified logic"; learned models only off the crisis path (register) |
| A2 | **Learned models on synthetic data prove little** | S3 | Say so; show the method, not results |
| A3 | **Moderator-assist AI behind the legal gate**: provider and s72 | S3 | Gate stays; synthetic only |

## 13. Process and technical debt
| # | Weakness / threat | Sev | Solution |
|---|---|---|---|
| X1 | **L88 work is uncommitted on the laptop** | S2 | Commit + push (you, or give me delete permission for git locks) |
| X2 | **The mock-up is converted, not native.** A large generated `Phone.svelte`, logic carried verbatim from the design | S3 | Accept for the competition; refactor after |
| X3 | **Demo data mixes with live data** (the experts list) | S2 | A clean demo database seeded per run; tests never touch it |
| X4 | **Many documents, risk of contradiction** (60+ project docs) | S3 | One "source of truth" index; supersede old versions |
| X5 | **Laptop resources** (7.6 GB RAM noted earlier) | S3 | Cloud builds (working now) |

## 14. Demo-day risks
| # | Risk | Solution |
|---|---|---|
| Y1 | Venue Wi-Fi fails | Offline is the demo; second phone hotspot; recorded backup |
| Y2 | The phone shows notifications or personal data | Clean demo phone profile; Do Not Disturb |
| Y3 | A judge taps "I'm not safe" | Demo expert on a second device claims it live (decided) |
| Y4 | The cold start fails on the day (worker not installed) | Open the app twice beforehand; a checklist |
| Y5 | Time overrun | 3-minute scripted path; rehearsed with a timer |
| Y6 | A judge asks "has a real man used it?" | Honest answer + hallway-test results (U7) |

## 15. Ethical and reputational
- **E1 (S1).** Wrongly promising help that isn't there (e.g. a counsellor at 2am). *Solution:* honest copy everywhere ("a counsellor may not be free; the numbers always work").
- **E2 (S2).** Data-free/reverse-billing partners shaping content. *Solution:* no editorial control in partner terms.
- **E3 (S2).** Gender framing: a men's platform discussing GBV must never excuse abuse. *Solution:* GBV reviewer sign-off (open).
- **E4 (S3).** Research on vulnerable men. *Solution:* ethics approval before any study.

## 16. The ten that matter most right now (my ranking, judgement)
1. C1 the one-entry rule.
2. K1 dial the numbers.
3. K2 a named clinician.
4. U1/R2/R3 the offline identity bugs.
5. K4 + K5 tickets that can't go unseen, and a way back to him.
6. U4 the visual flaws.
7. C6 the claims register.
8. T3 the advisory board.
9. B2 the ops cost model.
10. C9 deck, video and technical summary.

## 17. What this analysis could not check
- The competition's other entries and the judges.
- Real phones and real men.
- The HPCSA original text.
- Current competitor features.
- Your partner's and CPUT's positions.
- Costs (hosting, SMS, insurance, pen-test) — none quoted yet.

---

## 18. Operator decisions, 17 Oct (answers to this analysis)
- **C2:** **Zandisile Mkubukeli is the partner.** The acceptance email reached the team; nothing more to do.
- **C3:** SATIC dates are not chased. **Build as much as possible, as soon as possible, using the 80/20 principle** (output over input).
- **C7:** CPUT prize-money allocation is not a priority now.
- **C10:** the demo set is **frozen to all four groups**:
  - crisis spine + offline + His Net + the 4 AI items;
  - safety plan + PIN / quick exit + status line;
  - moderator + professional consoles;
  - admin + institution views.

  Everything else goes on roadmap slides.
- **K2:** the operator has a clinician option in hand ("don't worry about that, just focus on building a killer product"). It is not named here.
- **K5:** a claimed ticket opens an **in-app secure chat with the counsellor**, plus **his chosen call-back** (a number given for that one ticket only).
- **K12:** a postvention (death) protocol, adapted and **improved from an existing recognised guideline**. I find and verify the source; clinician and lawyer review.
- **L1:** the lawyer comes **after the competition**. Until then, UNSIGNED labels and honest wording stay.
- **L3:** **both.**
  - An intended-use statement ("referral and community; no diagnosis, no treatment recommendation").
  - **And** lean into "triage" for Track 2, defined narrowly as "urgency ordering of a **human** queue by clinician-owned rules".
  - Residual risk: SAHPRA may still read "triage" as clinical decision support. The written regulatory opinion waits for the lawyer.
- **T3:** advisory board: clinical, legal/privacy, tech/security, and lived-experience advisors.
- **X1:** I commit and push finished loops myself, with delete permission limited to git's own lock files, **on condition that nothing valuable is lost**. Untracked user files (e.g. `docs/consolidation/`) are never staged or touched.
- **P3:** staff recovery now needs the second factor or an admin reset. This replaces operator decision H5.
- **U7:** a hallway test with 5–8 men on synthetic accounts before Stage 3. I write the 20-min script and consent note.
- **B2:** a cost model per 1,000 men, built from the staffing maths; every assumption labelled; rates from the operator.
