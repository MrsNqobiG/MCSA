# MCSA — CPUT Invention Disclosure Form: innovation section answers

**v3 · 22 September 2026.** Updated against build ledger L16–L28 (22 Sept): the gender-based-violence pathway is now implemented, the crisis card carries seven lines, the label defect is corrected, the privacy centre and data-subject rights endpoints exist, and the bundle figure is current. Every factual claim is traced to the project documents, the build ledger, the code in the repo, or a citation checked at source in `MCSA_Citation_Verification_v1.md`. Square brackets mark facts only the operator holds.

---

## Title

Men's Conference SA — offline-first crisis triage and referral for men

## Give a brief description of your innovation.

Men's Conference SA is a social-impact mobile platform addressing men's mental health in South Africa: stress, anxiety, depression, isolation, suicide risk, and gender-based violence in the three ways men encounter it — as someone being harmed, as someone close to a person being harmed, and as a man worried about his own behaviour. It is built as a progressive web app for low-cost Android phones on prepaid data, so it installs from a link with no app-store download. The platform pairs a peer community with a crisis-referral layer that routes men to staffed human services. It is aligned with South Africa's National Mental Health Policy Framework and Strategic Plan 2023–2030, and focuses on destigmatising help-seeking, challenging harmful masculine norms, addressing the socio-economic drivers of distress, and providing accessible, culturally relevant support in local languages.

## What will your innovation be used for? What problem does it solve?

Men's mental health is a growing public-health problem in South Africa, and the burden falls hardest where services reach least. Men are considerably less likely than women to seek professional support; stigma, expectations of masculinity and harmful gender norms keep many silent until a condition is severe, which is reflected in disproportionately high suicide rates among men. Socio-economic pressure — unemployment, financial insecurity, poverty — compounds the risk, and affordable, accessible, culturally relevant services remain scarce for men in townships and rural areas. Workforce data illustrates the gap: a peer-reviewed study recorded 850 psychiatrists actively practising in South Africa in April 2019, a ratio of 1.53 per 100,000 people. Compounding all of this is a shortage of localised evidence to guide interventions and policy.

The platform is used to close the distance between a man in difficulty and a human who can help. It provides early support, peer connection, mental-health education, and a referral path into staffed professional services, while generating de-identified, consented evidence about what men in this segment actually need. It is designed to work for a man on a three-year-old Android phone, on prepaid data, with an unstable connection — the user every existing product assumes away.

## What are the existing solutions for this problem?

Existing solutions fall into three groups, and each leaves the same man unserved.

**Helplines.** SADAG and LifeLine are the established crisis route in South Africa and remain the destination our platform routes to — we connect men to them rather than competing with them. Their limitation is reach, not quality: a man needs to know the number, have airtime, and be willing to phone a stranger cold.

**Employer and insurer platforms.** October Health (formerly Panda) is the domestic market leader — anonymous sign-in, audio peer support, counsellor chat, distributed through employers and medical schemes, with Bonitas the first medical aid to offer it. It is strong where it sits, but it reaches people through a workplace or a medical-aid membership, which excludes the unemployed, informally employed and uninsured men we are built for.

**Self-guided therapeutic apps.** Vimbo Health is South African, low-data, and supports English, Zulu, Sesotho and Afrikaans. It is among the small minority of mental-health apps with published evidence — one review found only 3.41% of apps had research justifying their effectiveness claims, and just 1.02% had independent research. Its pilot in *JMIR Formative Research* (2025) reports 69% two-week retention falling to 5% at twelve weeks, which is the honest shape of self-guided app engagement and part of why we build around human connection rather than self-guided content. It delivers CBT rather than crisis triage and referral, and does not support isiXhosa. International apps used in the region, such as Wysa, are AI-led conversational tools — the approach we deliberately rejected on the crisis path. Men-specific resources exist abroad, such as Canada's HeadsUpGuys, but are not localised to South Africa.

Across all three: none is offline-first, none works on an empty prepaid balance, none is built around a human-gated referral spine, and none is designed for South African men in townships and rural areas. The gap is not therapy content. It is culturally relevant help that still reaches a man when the data runs out.

## What are the advantages of your innovation and how does it improve on the present situation?

Five advantages, each a design decision rather than a feature.

**It works when nothing else does.** The help path needs no account, no data and no server. The offline crisis card is under 6 KB, contains no JavaScript, is cached on the device and offers click-to-call, so it works on an empty prepaid balance and with scripting disabled. It is reachable in three taps from every screen — a claim tested automatically in continuous integration across all thirty-seven prototype screens, with the offline leg genuinely executed rather than skipped.

**A person makes every escalation decision.** When a man asks for help, a structured capture sets a severity tier from fixed, clinician-owned rules. A Tier-1 case broadcasts to the on-call expert roster, first to claim, with a timeout fallback to a backup roster, and every step is written to a tamper-evident log. There is no model, no classifier and no scoring anywhere in that path. A clinician-built list of distress phrases can raise a post's place in a human queue; it never blocks a post, never assigns a tier and never decides anything — and the database itself refuses any automated action on a review item, so the rule cannot be bypassed by code. This is a deliberate regulatory position, not a capability gap: SAHPRA's September 2025 guidance places software that influences clinical decisions directly in its higher-risk classes, and a 2023 evaluation of a large language model on mental-health tasks reported an F1 of 0.37 for suicidality against 0.86 for depression — weakest at exactly the task that matters most, and weaker still in isiZulu and isiXhosa, which are documented low-resource languages.

**Privacy is architectural, not promised.** Five separate data stores with database-level role separation, de-identification at the point of capture, field-level AES-256-GCM encryption on clinical data, a hash-chained append-only audit log, and hosting inside South Africa. Store separation is enforced at the database level and verified automatically: cross-store reads are denied, the audit log refuses updates, and tampering through an owner-level trigger bypass is still detected by the chain verifier. The WhatsApp entry point carries no join key to a platform identity, so a phone number can never be linked to an account — the single most damaging record in this domain does not exist in our systems, and its absence is auditable rather than asserted.

**The platform cannot optimise for engagement.** The feed is ordered by fixed rules — rooms joined, then recency — with no behavioural profile and no ranking model. Recognition is built on autonomy, competence and relatedness rather than compulsion loops, following a meta-analysis finding that gamification was not a significant moderator of either symptom reduction or adherence in depression apps. A product serving men in distress should not be able to trade their attention for its own growth, so that capability is designed out rather than governed.

**Gender-based violence is treated as three different needs, not one topic.** The platform distinguishes a man being harmed, a man close to someone being harmed, and a man worried about his own behaviour. Each is routed to a human review queue and never to an automated response; a man worried about his own behaviour is flagged for a human with an explicit note that the legal duties involved are unresolved, rather than pre-empted in software. A dedicated support room exists, the GBV Command Centre line is on the crisis card, and no automatic report to any outside party exists anywhere in the code. The wording of the routing categories is a placeholder awaiting clinical sign-off, and the report control on posts is not yet wired.

## What is new about your innovation?

Three things, none of which the existing products do.

1. A crisis path that works with no data, no account and no connection: a sub-6 KB cached card that functions with JavaScript disabled, sitting above a human referral network rather than an automated responder.
2. A referral spine where a person owns every escalation, with the decision recorded in a tamper-evident audit chain — designed to stay outside the software-as-a-medical-device net precisely because no software makes a clinical judgment.
3. A deliberate non-linkage boundary between the discovery channel and the platform identity, so the most sensitive record in this domain — a phone number tied to a mental-health account — does not exist in our systems.

Around these sits a men-specific product framed as self-development rather than clinical treatment, in local languages, and built to a data budget: the application's compressed JavaScript was 86.8 KB for the entire forty-screen interface on 22 September 2026.

## How and why does it work? What is the science behind the innovation? Are there any other uses of the innovation?

The design rests on four bodies of evidence.

**Help-seeking.** Men are less likely to seek help, and fear about confidentiality is a documented barrier, so identity is pseudonymous and entry is through interest and goal topics rather than a clinical front door — the side-door pattern in the men's-engagement literature, and the model behind men-specific resources such as HeadsUpGuys.

**Risk assessment.** Triage runs on two axes: clinical severity, built on the constructs used in the Columbia Suicide Severity Rating Scale, the 988 crisis-line framework and the interpersonal theory of suicide; and reachability, which sets outreach method only. Reachability can never lower a severity tier, and every threshold is a clinician sign-off item.

**Language.** Distress in South African men often surfaces as idiom — "thinking too much" (kufungisisa), somatic complaints, or talk of economic finality — so a clinician-built phrase list, currently placeholder phrases pending clinical sign-off, raises matching posts in a human review queue. It performs no classification, blocks nothing, and makes no safety decision.

**Motivation and engagement.** Recognition is built on self-determination theory — autonomy, competence, relatedness — rather than compulsion loops, following evidence that gamification adds no measurable clinical benefit. Daily check-ins are gentle and skippable, because constant mood monitoring can worsen symptom focus. Learning content is offline-first microlearning, the single most important adaptation for low-resource users.

**Matching.** Practitioner matching is designed on the mechanism established by Constantino et al. (2021) in *JAMA Psychiatry*, a randomised trial of measurement-based therapist matching reporting an effect size of d = 0.75. Our implementation is instrumented and pre-data; no matching signal exists yet, and we make no efficacy claim.

**Other uses.** The referral spine — offline crisis card, human-gated triage, separated data stores, hash-chained audit log — is not specific to men. It could be reused by any service handling stigma-sensitive disclosures in low-connectivity settings.

## When and where was the innovation first conceived?

Conceived in June 2026 in [your city]. The earliest written records are project research and analysis documents dated 29–30 June 2026.

## When was the innovation first reduced to practice?

[Date — a defensible one is 21 September 2026, when the crisis spine passed end-to-end automated tests against a real database in continuous integration. An interactive prototype covering the full screen set preceded it. Choose the date you can evidence and keep it consistent across the form.]

## What practical work has been done to date on the innovation?

A working application exists and its safety-critical paths are verified by automated tests.

**Verified.** The crisis spine, the consent model, the gender-based-violence routing and the data architecture pass end-to-end automated testing against a real PostgreSQL database in continuous integration — twenty-two Tier-1 tests and fifty-one end-to-end browser tests at commit `21c842d` on 22 September, with further tests added and the pipeline green in every later loop that day. Those tests prove, by execution rather than by assertion: that the distress phrase list never blocks a post; that a gender-based-violence disclosure creates exactly one human-review item and nothing else, with the database refusing any automated action; that clinical fields are encrypted with no plaintext at rest; that a Tier-1 case broadcasts and times out to a backup roster; that exactly one of two concurrent claims wins; that the audit chain detects tampering even through an owner-level database trigger bypass; that consent records are written with verbatim wording and that withdrawing consent immediately refuses the health path; and that the crisis numbers are reachable within three taps from every screen, at 320-pixel width, with JavaScript disabled, and while offline.

**Built.** A progressive web app in SvelteKit and TypeScript with three pinned runtime dependencies and no third-party analytics; five database schemas with separate database roles; a hash-chained append-only audit log; a zero-JavaScript offline crisis card carrying seven lines, including the GBV Command Centre; onboarding that creates a real pseudonymous account with recovery codes, seven consent records and an avatar; a privacy centre with working access and deletion endpoints under POPIA sections 23 and 24; an encrypted daily check-in; a real feed, rooms with explicit join and leave, reactions, and a dedicated gender-based-violence support room; structured crisis capture with broadcast, claim and timeout fallback; an expert claim view that logs a stated justification before any clinical record is viewed; and infrastructure monitoring whose detectors are prevented, at the database level and by a build-failing audit, from reading any user content. The interface is the operator's prototype itself, mechanically converted to application code so the design is carried across rather than reinterpreted. Age policy for the prototype is set to 18 and over.

**Two findings worth recording.** Automated testing discovered that seven screens in the original design — including three onboarding screens — offered no route to the crisis numbers within three taps. This contradicted a locked safety requirement, was escalated rather than silently patched, and was resolved by adding a persistent help control to those screens. Separately, source verification found one crisis line mislabelled in the design; the correction was applied through a provenance-carrying override that cannot alter a phone number, and is enforced by a build-failing audit.

**Not yet done, and stated plainly.** The innovation has not been tested with users; a micro-pilot with 10 to 20 men on their own phones is planned. The clinical content is unsigned: the distress and gender-based-violence phrase lists, the tier thresholds and the escalation timeout are placeholders awaiting a clinician, and the demo conversation threads are synthetic and unreviewed. All seven crisis numbers require verification by telephone before any public use, and two of them have no primary source in the project documents. The report control on posts, expert-role multi-factor authentication and the moderator console remain outstanding. The system has not been load-tested.

## Who did what in the development of the innovation?

[Your full name] conceived the innovation and did all of the work: research, product and system architecture, the POPIA and safety design, the interface design and the software build. AI assistants were used as tools throughout, for literature gathering, drafting documentation and generating code under direction. No other person contributed to the inventive step.

## What are your future plans for developing the innovation?

Near term: submit to the 2026 SA MedTech Innovation Challenge, obtain ethics clearance, and secure clinician sign-off on the triage thresholds and the distress phrase lists, which are deliberately unsigned until then. Next twelve months: complete the working platform; verify a resource directory of roughly 50 to 80 entries with every number dialled by a person; run the micro-pilot, including men who use a screen reader, a switch or large text; complete the POPIA preconditions — Information Officer registration, a personal information impact assessment, and a breach-notification procedure; commission an independent penetration test; and pursue a first business-to-business sponsored-access pilot so that men are never asked to pay. No funding is in place; work to date has been self-funded. Structured data collection is expected from mid-2027, with publication from 2028.

## Are you aware of any companies who have an interest in the area?

Yes, though none has been approached. In South Africa: October Health (formerly Panda), the employer and insurer-channel market leader; Vimbo Health, a self-guided CBT app with a published pilot; and Epione Health Villages, which has partnered with Vimbo. The South African Depression and Anxiety Group is a potential collaborator rather than a competitor — we route to its helplines, and a letter of support has been identified as a priority. On the research side, UCT MedTech Labs and the SAMRC's MeDDIC cluster are partners of the innovation challenge we are entering. No agreements, discussions or approaches have taken place with any of them.

## Do you know of any published literature (including patents) relevant to your innovation?

*[Use the full literature list from `MCSA_Citation_Verification_v1.md`, which carries the corrected citations. Summary categories: men's help-seeking and digital men's health; risk assessment constructs; therapist matching; engagement and gamification; automated detection accuracy; comparable products with published evidence; South African and international regulatory instruments; privacy precedent; technical standards; language and cultural sources; national mental-health policy.]*

Patents: no patent or prior-art search has been conducted, and no patent application has been filed.

## Have you done any literature/patent searches? Briefly describe the results.

A structured literature review is in progress, covering the causes and effects of men's mental health, digital mental-health intervention evidence in South Africa, and the accuracy of automated detection of suicidality. All citations relied on in this disclosure have been verified against their original published sources, and errors found in our own working documents have been corrected. Key results: South African digital mental-health products with published evidence are rare; retention in self-guided apps falls steeply after the first fortnight; and automated detection of suicidality performs materially worse than detection of depression, particularly in low-resource languages such as isiZulu and isiXhosa. These findings shaped the decision to keep automated classification off the crisis path. No patent or prior-art search has been done.

## Have you published anything relevant to the innovation?

No.

## Who have you told about the innovation? When did you do this and where?

[Needs your correction — the current answer says "No" but the next field names a person.] Suggested form: the innovation has not been described in detail outside the project. It was discussed with Jayde Barends, Senior Officer: Commercialisation at CPUT, on 18 September 2026. [Add anyone else — the PhD partner, the competition organisers, anyone who has seen the prototype.]

## When did you first describe the innovation in writing or electronically?

Project research and design documents date from 29–30 June 2026. Records exist as dated documents and a version-controlled repository with a build ledger, rather than a laboratory notebook.

## Do you have plans to publish or present the work?

Yes. Papers are planned from 2028, as structured data collection begins in mid-2027. The innovation is being submitted to the 2026 SA MedTech Innovation Challenge before its 25 September 2026 deadline; that submission is not a publication.

## What funds supported the work leading to this innovation?

Personal funds only, covering research, travel to meetings, and the cost of building the application. No grant, institutional or third-party funding has been received.

## Are you a party to any other agreement(s) pertaining to the innovation?

No.

## Does the invention relate to an indigenous biological resource, or does any indigenous knowledge relate to the invention?

No indigenous biological resource is involved. One point to raise with the university: the platform's screening layer uses South African vernacular distress idioms in isiXhosa and isiZulu, and its interface language draws on township English. These are everyday language rather than held traditional knowledge, but we would welcome guidance on whether they engage the university's indigenous-knowledge provisions.
