# MCSA — Experience Excellence Plan v1: men → moderators → professionals → admins → institutions (17 Oct 2026)

Status: PLAN, research-backed. Nothing here is built yet. It comes from four research passes with web sources (URLs inline), checked against the repo's locked rules. It extends `MCSA_Showcase_Readiness_v1.md`. It has not yet been reconciled line by line with the existing `MCSA_Moderator_Experience_Spec_v1.md`, `MCSA_Pro_Experience_Spec_v1.md` and `MCSA_Grootman_Experience_Spec_v1.md`, which is the next step.

## 0. Limits, stated first
- **"Assistive technologies stream" is not in the published rules.** The official challenge page and the verified Pre-Application Guidelines list **three tracks**: (1) Diagnostics/Therapeutics and Devices, (2) AI-Enabled Care and Triage, (3) Secure Workflow and Referral. "Assistive" appears only in the challenge's focus wording ("…diagnostic, therapeutic and **assistive** systems…") ([challenge page](https://innovationbridge.info/ibportal/content/2026-south-africa-medtech-innovation-challenge)). **Where did "assistive technologies stream" come from?** The answer changes how we frame the pitch (§1).
- **"The best experience ever offered" can't be proven by anyone.** What we *can* do is define best-in-class as published numbers and beat them in a pilot, then report honestly. The benchmarks below are real. Our targets are judgement, not standards.
- **Evidence specific to South African men is thin and qualitative.** Much of the evidence on men comes from Australia, Canada and the UK. Every design-to-outcome link for MCSA needs our own pilot data.
- **Legal points are flagged for a lawyer**, not settled: HPCSA telehealth, reporting duties, POPIA health regulations, research use.
- **Some sources were only partly readable** (paywalls, captchas). The research reports say which.

## 1. One principle that reconciles "retention" with MCSA's promise
MCSA's own submission says **"the platform cannot optimise for engagement."** Retention must therefore be **value-based**: he comes back because the last visit helped, never because a streak, a guilt notification or an infinite feed pulled him. This is also the strongest pitch:

- **Published reality:** real-world mental-health apps keep a **median 3.3% of users at day 30** (day 1: 69.4%; day 15: 3.9%). Peer-support apps did best: 8.9% at day 30 and a 17% daily open rate, though from only 2 apps ([Baumel 2019, JMIR](https://www.jmir.org/2019/9/E14567/)).
- **What helps retention in trials:** reminders and **human contact**. Gamification did not help across 79 trials (Liu 2025, via [HCPLive](https://www.hcplive.com/view/mental-health-apps-gain-high-uptake-struggle-adherence-retention)).
- **What to measure** is "effective engagement": enough use to reach the outcome ([Yardley 2016](https://ueaeprints.uea.ac.uk/id/eprint/62088/)). Almost nobody reports real-world implementation data ([Fleming 2018](https://jmir.org/2018/6/e199)), so reporting it is itself a differentiator.

**The assistive framing for judges, whichever track we are actually in:** *MCSA is assistive technology for help-seeking.* It turns a phone with no data, low literacy, a disability or a shared handset into a working route to a human, in the man's own language. What's already built or measured backs this up:
- help as the first focusable element on every screen;
- measured scan steps to help;
- axe checks on all 49 targets at 320 px;
- five languages, with incomplete ones marked;
- a crisis card that works offline, with JavaScript off, in under 50 KB;
- the help-without-speech route (E6, proposed);
- read-aloud (G4, proposed).

---

## 2. The men (first priority)
**What "best" means, measurably** (targets are judgement):
- time from first open to first useful action: **under 2 minutes**;
- day-30 return **above 8.9%** (the best published peer-support figure);
- the share of returning men who come back *after a check-in or help action*, reported against the medians above;
- **zero** dark patterns (FTC list).

| # | Mechanism | Evidence | Status in MCSA | Effort | Demo moment |
|---|---|---|---|---|---|
| M1 | **Value before an account.** First open → check-in, a 90-second lesson or reading a fireside, all before sign-up. The account is asked for only to post or book | Anonymity is men's top preference ([Ellis 2013](https://bmcpsychiatry.biomedcentral.com/track/pdf/10.1186/1471-244X-13-119)); online sign-up raised drop-out ([Linardon 2020](https://dro.deakin.edu.au/articles/journal_contribution/Attrition_and_adherence_in_smartphone-delivered_interventions_for_mental_health_problems_a_systematic_and_meta-analytic_review/20730262)); HeadsUpGuys: 550k+ self-checks, no account ([HUG](https://headsupguys.org/?p=3091)) | Help needs no account. Check-in and lessons need one | Low–med | Stopwatch: a judge reaches a useful action in under 2 min |
| M2 | **Action and strength language, carried by role models.** "Check the engine", not "depression screening"; short stories from real men in 5 languages; grootmen as role models | Review of 9 studies: role models, symptom recognition, problem-solving, strength framing ([Sagar-Ouriaghli 2019](https://doaj.org/article/fe5b9f878b844dd68f8e43a7cff35ee6)); men prefer everyday, sport and "mental fitness" words ([UTS 2024](https://www.uts.edu.au/news/2024/11/mens-preferences-language-and-communication-mental-health-promotion-qualitative-study)); SA men find clinical framing Western and feminised ([Sikweyiya 2025](https://doaj.org/article/51736fddb31649c7bf2938a5c6a163d1); [Bateman 2021](https://repository.up.ac.za/handle/2263/81331)) | Kasi voice exists; no story videos | Low (copy), med (video) | Side-by-side copy |
| M3 | **Supportive accountability: an opt-in weekly grootman check-in** | Human contact cuts drop-out (Liu 2025); peer-mentor calls in SA's Kuamsha pilot ([Pozuelo 2023](https://formative.jmir.org/2023/1/e51423)); model: [Mohr 2011](https://www.jmir.org/2011/1/E30) | A25 mentorship is a **§12.6 stop point** (design needs approval) | High (people) | A grootman's weekly flow, with opt-out shown |
| M4 | **Few reminders, opt-in, at a time he chooses**, with nothing private on the lock screen | A push lifted next-day engagement by only 3.9%; 62% had pushes off ([Bidargaddi 2018](https://mhealth.jmir.org/2018/11/e10123)); iOS web push only works once the app is installed to the home screen ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)); Android is 81.4% of SA mobile ([StatCounter](https://gs.statcounter.com/os-market-share/mobile/south-africa)) | No push | Low–med (new dependency = stop point) | Permission screen + time picker |
| M5 | **No streaks.** A forgiving "days you showed up" with no loss framing. *The design's "5 days" bar on Home needs checking against this.* | Broken streaks reduce later engagement through self-blame ([Silverman & Barasch 2023](https://udspace.udel.edu/items/42ce576b-8e1f-429a-8541-e29e48dbcfbb/full)); dependency ([Renfree 2016](https://researchportal.northumbria.ac.uk/en/publications/dont-kick-the-habit-the-role-of-dependency-in-habit-formation-app/)) | Check | Low | One slide: the evidence-based principle |
| M6 | **Data cost.** Offline-first (in progress), plus **reverse-billed ("data-free") access** | 1 GB prepaid averaged R79 in 2025 ([AllAfrica](https://allafrica.com/stories/202602170116.html)); Datafree MoyaApp reverse-bills on all 4 networks, and TEARS (GBV) partnered Nov 2025 ([Bizcommunity](https://www.bizcommunity.com/article/an-african-solution-for-an-african-crisis-tearsmoyaapp-partnership-174526a)); Vodacom ConnectU zero-rates 1,400+ URLs (2022, [Vodafone](https://www.vodafone.com/news/newsroom/digital-society/vodacom-helps-keep-south-africans-connected-essential-services)). How to get listed and cost: **unverified** | Offline: L88 + next units | Biz dev | Flight mode on + bytes-per-session counter |
| M7 | **Shared-phone protection:** app PIN, quick exit, nothing private in notifications | Kuamsha added passwords because of phone sharing ([Pozuelo 2023](https://formative.jmir.org/2023/1/e51423)) | "Is this you?" decided 17 Oct; no PIN or quick exit | Low | Hand the phone to a "family member" mid-session |
| M8 | **Assistive by default (WCAG 2.2 AA):** 24 px targets (2.5.8), no memory or puzzle login (3.3.8), help in the same place everywhere (3.2.6), read-aloud in 5 languages, icons with labels, **SASL video** on key flows | [W3C WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/); SA adult disability 4.8%, rising to 15.1% at ages 70–79 (Census 2022, [Washington Group](https://www.washingtongroup-disability.com/fileadmin/uploads/wg/Documents/Country_Disability_Reports/WG_Country_Disability_Report_-_South_Africa__WG_07.09.2026_.pdf)); low-literacy users rely on voice ([Medhi Thies 2015](https://nowpublishers.com/article/Details/HCI-047)) | axe on all 49 targets, help-first and scan steps done; read-aloud and SASL not built | Med | Live screen-reader run + read-aloud + SASL clip |
| M9 | **WhatsApp as a one-way front door**, never a room | 68% of South Africans use WhatsApp ([Outlier](https://theoutlier.co.za/surprise-me/2024-07-01/88000/social-media-usage-south-africa-2024)); MomConnect saw higher opt-in on WhatsApp ([WhatsApp](https://business.whatsapp.com/resources/success-stories/momconnect)). **WhatsApp exposes phone numbers**, hence our LOCKED no-join-key rule | Channel work is last per CLAUDE.md | Med (API cost) | QR → app |
| M10 | **His own trend, shown back to him** ("3 rough weeks — here are your options"), stored with him, shared only with consent | "Insight into one's health" and "sense of control" drive engagement (208 articles, [Borghouts 2021](https://www.jmir.org/2021/3/e24387)) | Check-in exists; no trend view | Low–med | 4-week trend |
| M11 | **A weekly fireside ritual**: same time, same three opening questions | Andy's Man Club structure ([Wikipedia](https://en.wikipedia.org/wiki/Andy%27s_Man_Club)); no outcome evaluation exists | Rooms exist | Low | Live mock fireside |
| M12 | **Offline-to-online bridge**: braais and sport watch-togethers, with a QR code to the app (no account) | Men's Sheds: best evidence is for wellbeing, but no causal proof ([Kelly 2019](https://pure.qub.ac.uk/en/publications/mens-sheds-a-conceptual-exploration-of-the-causal-pathways-for-he/)) | Website copy done | Partner-led | 1 Nov podcast launch |
| M13 | **Invites that keep pseudonymity**: a share card with no sender data and no per-person counts | Peer recommendation plus anonymity ([Ellis 2013](https://bmcpsychiatry.biomedcentral.com/track/pdf/10.1186/1471-244X-13-119)) | None | Low | Share card |

**Fact correction for all copy:** South Africa has **12** official languages since **SASL** was added by the Constitution Eighteenth Amendment Act (signed July 2023, [gov.za](https://www.gov.za/speeches/president-cyril-ramaphosa-signing-ceremony-south-african-sign-language-bill-19-jul-2023)). The exact commencement date is unverified. Website copy saying "11" should change.

**Don't use:**
- the "80% of suicides are men" statistic (no primary dataset found);
- loss-framed streaks;
- gamification for retention;
- default-on pushes;
- engagement-ranked feeds.

---

## 3. Moderators
**Best, measurably:**
- median and 90th-percentile time to first human review of distress items, against an SLA set with a clinician;
- QA agreement (Reddit's baseline: about 1 in 7 cases disputed, [ICWSM](https://ojs.aaai.org/index.php/ICWSM/article/view/42625));
- every removal explained;
- ProQOL tracked quarterly ([ProQOL](https://proqol.org/proqol-manual));
- 3- and 6-month moderator retention.

**What the evidence says:**
- Volunteer moderators share crisis-line volunteers' distress ([U-M](https://news.umich.edu/online-content-moderators-likely-to-experience-burnout-u-m-study-suggests/)).
- The biggest organisational demand on a Dutch crisis line was **"having no time for a break"** ([Willems 2021](https://public-pages-files-2025.frontiersin.org/journals/public-health/articles/10.3389/fpubh.2021.699116/text)).
- Supervision and colleagues protect ([Willems 2020](https://mdpi-res.com/d_attachment/ijerph/ijerph-17-01641/article_deploy/ijerph-17-01641.pdf); [Spence 2023](https://tsjournal.org/index.php/jots/article/download/91/44/336)).
- "Resilience training" as armour has a **null RCT** ([Cyberpsychology 2025](https://cyberpsychology.eu/article/view/43077)).

| # | Mechanism | Evidence | Effort |
|---|---|---|---|
| D1 | **Distress text collapsed by default.** He sees a category and a word count; the full text appears only after the "why" step, and is absent from the page code until revealed (so a screen reader doesn't read it early). Any images are grayscale and blurred | Blur and grayscale reduce impact for images ([Das 2020](https://ojs.aaai.org/index.php/HCOMP/article/view/7461); [Karunakaran](https://ojs.aaai.org/index.php/HCOMP/article/view/5270)); experts' counterpoint ([Spence 2023](https://tsjournal.org/index.php/jots/article/download/91/44/336)). Applying this to text is inference | 2–3 d |
| D2 | **Exposure counter + break prompt; shifts capped at 4 h** (SADAG's shift length). Visible to the moderator only; staff see aggregates | [Willems 2021](https://public-pages-files-2025.frontiersin.org/journals/public-health/articles/10.3389/fpubh.2021.699116/text); [SADAG briefing](https://www.sadag.org/images/2024/PDFS/SADAG_COUNSELLOR_BRIEFING_2025.pdf). Threshold is configurable, not sourced | 1–2 d |
| D3 | **3-tap end-of-shift check-in, optional debrief, private moderators' room** | Practice (Samaritans); peer communities ([NSF](https://par.nsf.gov/biblio/10528246-custodian-online-communities-how-moderator-mutual-support-communities-help-fight-hate-harassment-online)) | 1 d |
| D4 | **Monthly group supervision** by a contracted HPCSA clinician | [Bell 2025](https://public-pages-files-2025.frontiersin.org/journals/public-health/articles/10.3389/fpubh.2024.1515264/text) | Budget |
| D5 | **Queue by lexicon tier, then age; SLA timers; claim locks** (no collisions) | [Bajpai 2025](https://arxiv.org/html/2509.07314v1) | 2–4 d |
| D6 | **Context pane limited to the thread only** (no member history; profiling is locked out) | 84% leave the queue to find context ([Bajpai 2025](https://arxiv.org/html/2509.07314v1)) | 2 d |
| D7 | **Reason presets that auto-send a plain explanation to the member** | Explanations reduce repeat removals ([Jhaver 2019](https://meta.discourse.org/t/transparency-in-moderation-really-matters/133261)); [Santa Clara Principles](https://www.santaclaraprinciples.org/open-consultation) | 1–2 d |
| D8 | **Structured appeal form** (humans decide; crisis items exempt) | [AppealMod field RCT](https://arxiv.org/abs/2301.07163) | 2 d |
| D9 | **Sampled blind second review**; disagreements become training cases | [ICWSM](https://ojs.aaai.org/index.php/ICWSM/article/view/42625) | 2 d |
| D10 | **Keyboard flow meeting WCAG 2.1.4 / 2.4.11**: no one-key approve on a distress item | [W3C](https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts.html) | 2–3 d |
| D11 | **Recruit people already SADAG- or LifeLine-trained; QPR for all; mentor-led probation; peer "thanks"; a path from volunteer → senior → trainer** | [SADAG](https://www.sadag.org/images/2024/PDFS/SADAG_COUNSELLOR_BRIEFING_2025.pdf) (72 h course, R300); [QPR](https://sprc.org/bpr-programs/qpr-gatekeeper-training-for-suicide-prevention/); barnstars made recipients about 60% more productive ([Restivo 2012](https://doaj.org/article/efc89d60a74943a5b81c9aae8c4d12f7)). MHFA in SA: **unverified, don't claim** | Ops |
| D12 | **Statutory-report route (lawyer-reviewed).** Moderator flags; staff decide; audit-logged. Covers the Domestic Violence Act s2B, the Sexual Offences Act s54 and the Films and Publications Act s24B, which put **individual** reporting duties on people, possibly including moderators | [Acts Online s2B](https://www.acts.co.za/domestic-violence-act-199/2b__obligation_to_report_domes), [s54](https://www.acts.co.za/criminal/54__obligation_to_report_commi.php), [s24B](https://www.acts.co.za/films/24b__offences_and_penalties_in_respect). **Lawyer** | 1 d + legal |

---

## 4. Professionals
**Best, measurably:**
- median and 90th-percentile time to claim a ticket;
- share of tickets claimed before the fallback fires;
- booking completion and no-show rates;
- notes completed within 24 h;
- verification turnaround;
- retention of professionals at 30 and 90 days.

Benchmarks for reference: **crisis lines answer within 30 s** ([WA HCA](https://www.hca.wa.gov/assets/program/cris-bh-performance-metrics-20240401.pdf)); [988 KPI definitions](https://988lifeline.org/wp-content/uploads/2025/03/988-In-State-KPI-Report_2024-12-01_to_2024-12-31.pdf).

**⚠ Possible blocker (lawyer, urgent):** a secondary source says the **HPCSA telehealth guideline (Booklet 10, Dec 2021) prohibits providing services *exclusively* by telehealth** ([MPS 2026](https://www.medicalprotection.org/southafrica/casebook-and-resources/medicolegal-articles-and-features/view/telehealth-and-professional-indemnity--a-progressive-approach-to-modern-healthcare)). If confirmed, the planned in-app consultations need an in-person component. The original PDF couldn't be read from here.

| # | Mechanism | Evidence | Effort |
|---|---|---|---|
| P1 | **Verification bound to the person:** register entry (HPCSA iRegister or SACSSP) + ID + live selfie + one reference, re-checked monthly | A woman practised under her deceased father's still-active registration ([Mercury 2025](https://themercury.co.za/2025-06-24-mpumalanga-woman-arrested-for-practising-medicine-under-deceased-fathers-name/)) | Low (manual) |
| P2 | **Pseudonymous to peers, identified to the treating clinician.** At booking he consents to share his name, location and an emergency contact with that one clinician | APA telepsychology: identity and location checks + emergency plan ([APA 2024](https://www.apa.org/practice/guidelines/telepsychology-revision.pdf)); HPCSA written consent (2020 amendments, [summary](https://www.mediclinic.co.za/content/dam/mc-sa-corporate/telehealth-pages/HPCSA%20SUMMARY%20TELEHEALTH.pdf)); counsellors see anonymity as a barrier ([Higuera-Lozano 2026](https://doi.org/10.1016/j.invent.2026.100902)). **Lawyer** | Med |
| P3 | **Crisis alerts that can't silently fail.** Auto-refresh while on call (decided 17 Oct) **+ a fallback alert** (web push for installed apps, or SMS/voice), a visible countdown to the backup roster, and a structured handover note | iOS push only once installed ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)) | Med |
| P4 | **Shift caps, supervision, optional (not compulsory) debriefs** | Single-session debriefing did not prevent PTSD ([Cochrane](https://doi.org/10.1002/14651858.cd000560)); helpline burnout is driven by service demands ([Čopková 2026](https://doi.org/10.3390/healthcare14121680)) | Policy |
| P5 | **Light notes:** templates beside the session, a gap between consults, no re-typing | Burden is the top barrier (81 studies, [Berardi 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10898174)) | Low–med |
| P6 | **Optional PHQ-9 / GAD-7 trends for clinicians** (free to use; SA validations exist, though interviewer-run). Item 9 (self-harm) routes to a human only, never an automatic decision | [CORC licence](https://www.corc.uk.net/outcome-experience-measures/patient-health-questionnaire-phq/); [Bhana 2015](https://doi.org/10.1186/s12888-015-0503-0) (75% female sample) | Med |
| P7 | **SMS appointment reminders** (attendance 67.8% → 78.6%) | [Cochrane 2013](https://doi.org/10.1002/14651858.cd007458.pub3) | Low |
| P8 | **Audio-first fallback on low bandwidth** (Opus codec from 6 kbit/s) | [RFC 6716](https://www.rfc-editor.org/info/rfc6716); data cost is a barrier in SA ([Goldschmidt 2021](https://journals.sagepub.com/doi/10.1177/0081246321993281)) | Med |
| P9 | **CPD as a recruitment hook:** accredit MCSA's onboarding course (crisis protocol + ethics) via PsySSA (apply 30 days ahead) and SACSSP (6 weeks ahead) | [PsySSA](https://www.psyssa.com/membership/cpd-accreditation/); [SACSSP policy](https://www.sacssp.co.za/sites/default/files/content-files/Policy%20%26%20Publications/Policy%20%26%20Guidelines/Qualifications%20%26%20CPD%20policies/PBSW%20CPD%20Policy%202021.pdf) | Low–med |
| P10 | **Accessibility on both sides:** live captions (WCAG 1.2.4), a SASL interpreter option at booking, screen-reader-ready console, read-aloud questionnaires | [W3C](https://www.w3.org/WAI/WCAG21/Understanding/captions-live.html); Deaf access barriers ([Pratte 2026](https://doi.org/10.1111/hex.70554)) | Med |
| P11 | **Payment:** on-call stipends kept separate from booking income; medical-aid billing deferred until P2 and the legal gates clear | Design judgement; no evidence found | — |

---

## 5. Administrators (the MCSA team)
| # | Mechanism | Evidence | Effort |
|---|---|---|---|
| A1 | **A two-person cockpit with three queues: incidents, rights requests, audit review.** Incident roles collapse to two (command+comms / ops), each with a live incident doc | [Google SRE](https://sre.google/sre-book/incident-response/) | 1–2 wk |
| A2 | **Breach flow.** A "suspected" timestamp starts the clock; the flow pre-fills the **eServices** report (mandatory since 1 Apr 2025; "as soon as reasonably possible"; no need to confirm before reporting), writes the member notice and records the reason for any delay | [Regulator fact sheet](https://inforegulator.org.za/wp-content/uploads/2025/08/Fact-Sheet-on-security-compromises-2.pdf); [CDH](https://www.cliffedekkerhofmeyr.com/en/news/publications/2025/Sectors/Technology-Communications/Technology-and-Communications-Alert-21-May-Important-POPIA-amendments-to-note) | in A1 |
| A3 | **Rights requests on the POPIA forms** (Form 1 objection, Form 2 correction or deletion; free; **30-day** timer); deletion fans out across all six stores; PAIA annual-report counts generated automatically; **register the Information Officer** | [Michalsons](https://www.michalsons.com/blog/popia-amendment-regulations-commence/77824); [forms](https://inforegulator.org.za/popia-forms/) | 1 wk |
| A4 | **Honest hours.** Publish admin response hours; the crisis path never depends on admins | Judgement | — |

---

## 6. Institutions (DoH, SAMRC, universities, NGOs, employers and EAPs, medical aids, funders)
**Selling point:** the POPIA health-information regulations (in force **6 Mar 2026**, GG 54268) cover medical schemes, insurers and employers ([Bowmans](https://bowmanslaw.com/insights/south-africa-popia-health-information-regulations-cross-the-finish-line/)). **They never receive person-level data from MCSA**, which keeps their compliance burden low.

| # | Mechanism | Evidence | Effort |
|---|---|---|---|
| I1 | **A published disclosure-control policy, stronger than "n ≥ 10" alone:** suppress cells under 10 (CDC), round other counts to the nearest 5 (NHS), suppress secondary cells (so hidden numbers can't be worked out by subtraction), no percentages on small denominators, no crisis or clinical data in any institutional product, and a limit on how many dimensions can be combined | [CDC](https://www.cdc.gov/Pcd/issues/2019/18_0441.htm); [NHS HES](https://nhsd-proxy.openprescribing.net/data-and-information/data-tools-and-services/data-services/hospital-episode-statistics/disclosure-control-methodology-for-hospital-episode-statistics-and-emergency-care-data-set); [Sweeney](https://dataprivacylab.org/projects/kanonymity/index.html) | 3–5 d |
| I2 | **Two-person sign-off on every data release + a public release register** | OpenSAFELY output checking ([Bennett Institute](https://www.bennett.ox.ac.uk/blog/2025/02/output-checking-helps-to-keep-private-data-safe/)) | 3–5 d |
| I3 | **Tiered access by the Five Safes:** Tier 0 open indicators; Tier 1 a sponsor's own-cohort dashboard; Tier 2 (later) researchers send code, only checked outputs come back, no row export. Synthetic data for demos | [ONS Five Safes](https://blog.ons.gov.uk/2017/01/27/the-five-safes-data-privacy-at-ons); [UKSA](https://uksa.statisticsauthority.gov.uk/publication/ethical-considerations-relating-to-the-creation-and-use-of-synthetic-data/pages/5) | 2–3 wk (T0–1) |
| I4 | **Research package:** partner REC under **NHREC v3.2 (May 2026)** + POPIA s27(1)(d) + a data-use agreement template. POPIA consent kept separate from research consent | [NDoH NHREC](https://www.health.gov.za/wp-content/uploads/2026/06/NDoH-2024-v3.2-master-signed.pdf); [s27](https://www.acts.co.za/protection-of-personal-information-act-2013/27__general_authorisation_conc.php). **Lawyer** | 1 wk |
| I5 | **Speak DHIS now, FHIR later:** a NIDS-style indicator dictionary (help-seeking contacts, time-to-human, referral completion, language by district); directory aligned to NHIE **FHIR R4 + IHE mCSD** when a partner asks | [NDoH DHIS SOP](https://www.health.gov.za/wp-content/uploads/2026/07/DHIS-SOP-District-level.pdf); [NHIE](https://hie.meraka.csir.co.za/) | 2–3 d |
| I6 | **Outcomes mapped to the 9 HTA domains** (the challenge aligns with HTA). Measures: WHO-5 (free), GHSQ help-seeking, referral completion, time-to-human. PHQ-9 change only under clinical governance. Self-classify against the NICE evidence framework; claim *contribution* to SDG 3.4.2 only | [EUPATI](https://learning.eupati.eu/mod/page/view.php?id=956); [NICE ESF](https://www.nice.org.uk/corporate/ecd7/resources/evidence-standards-framework-for-digital-health-technologies-user-guide-9024813901/chapter/how-to-use-the-framework); [WHO-5](https://www.corc.uk.net/outcome-experience-measures/the-world-health-organisation-five-well-being-index-who-5) | 1 wk |
| I7 | **Business model: aggregate-only, no advertising, no data sales** (sponsored seats, EAP licences). Publish our threshold, which Headspace and Wysa don't | Cautions: Crisis Text Line / Loris.ai ([PopSci](https://www.popsci.com/technology/crisis-text-line-stops-sharing-data-loris-ai/)); BetterHelp $7.8M FTC order ([FTC](https://www.ftc.gov/news-events/news/press-releases/2023/07/ftc-gives-final-approval-order-banning-betterhelp-sharing-sensitive-health-data-advertising?)) | — |
| I8 | **WCAG 2.2 AA dashboards:** every chart has a data table, 3:1 contrast, suppressed cells shown as "*" with the reason | [W3C](https://www.w3.org/WAI/EO/Drafts/tutorials/images/complex) | 3–5 d |
| I9 | **Transparency report** (Santa Clara "Numbers" + breaches, rights requests, releases) + an **independent privacy and security audit** before launch | [Santa Clara](https://www.santaclaraprinciples.org/open-consultation) | 2–3 d |
| I10 | **Defer differential privacy.** Suppression plus rounding is the health-statistics norm at our size; OpenDP when releases go public at scale | [Census DP](https://www.census.gov/library/working-papers/2022/adrm/CED-WP-2022-002.html); [OpenDP](https://opendp.org/tools) | — |

---

## 7. What to show judges (one slide per audience)
- **Men:**
  - first useful action in under 2 min, offline;
  - a value-based return metric shown against the 3.3% day-30 median;
  - the assistive run: screen reader + read-aloud + SASL clip.
- **Moderators:** collapsed distress view → "why" → reveal; claim lock; break prompt; explanation sent to the member.
- **Professionals:** live drill where the primary ignores the ticket → backup claims it at timeout → handover note; the verification queue.
- **Admins:** a simulated breach, from the clock starting to a pre-filled eServices draft.
- **Institutions:** a query for a cohort of 9 → suppressed; a differencing attempt → fails; the release register.

All on synthetic data, labelled as such.

## 8. Build placement
Showcase Readiness §7 stays first (visual fixes → offline → crisis ticket). Then, in order:
1. M1, M5, M7, M10;
2. D1, D2, D5, D7;
3. P3 fallback, P1;
4. A3, A2;
5. I1, I2, I8;
6. M8 read-aloud and SASL;
7. the rest by decision.

**Each is a ledger loop, test first. Stop points:** A25 (§12.6), new dependencies (§12.3), deploy (§12.2), anything weakening a LOCKED item (§12.5).

## 9. Operator decisions, 17 Oct
- **Tracks:** design for both Track 2 (AI-Enabled Care & Triage) and Track 3 (Secure Workflow & Referral). The application's track is unknown.
- **M1:** no account-free lessons or check-ins. **Free webinars need no account** (audio or video, his choice).
- **M5:** the streak bar is replaced by a no-loss "days you showed up" history.
- **P3:** crisis alert backup is **push + SMS** (push first, SMS if still unclaimed). The push dependency is a §12.3 stop.
- **M6:** data-free access comes after the competition. The pitch states we **will approach** a reverse-billing provider, and what that enables.
- **P (consultations):** hybrid, with an in-person referral option; the lawyer confirms the HPCSA Booklet 10 position. **P2:** identity is shared with consent, with that one professional only.
- **D12:** the statutory-report route is built now; wording stays UNSIGNED until the lawyer reviews it.
- **D4:** monthly clinical supervision for moderators is **budgeted from launch**.
- **M7:** an optional **app PIN** + a **quick-exit** button on every screen. The help card never needs the PIN.
- **M8:** **SASL video** for key flows, made with a **Deaf-led partner**; never auto-generated signing.
- **P9 (updated):** apply for **CPD accreditation after the competition** (PsySSA: 30 days ahead; SACSSP: 6 weeks ahead). During the competition, the pitch states it as our **intention**: "we intend to accredit our onboarding course for CPD with PsySSA and SACSSP". Never "accredited" or "applied". I draft the course outline and application notes when it's time.
- **New:** His Net and our own safety plan (see `MCSA_AI_Placement_and_Net_v1.md` §2–4).
