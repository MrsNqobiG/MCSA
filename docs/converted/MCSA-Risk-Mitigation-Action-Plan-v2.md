<!-- Converted from docs/MCSA-Risk-Mitigation-Action-Plan-v2.docx by tools/convert-docs.mjs. The source .docx is authoritative; this file exists so build loops can grep and cite it. -->

ManCaveSA

Risk Mitigation & Security Action Plan

Exist · Survive · Thrive · Dominate

Status: Final plan, v2.0, 3 July 2026. Supersedes the 1 July master plan by restructuring it around the four-tier hierarchy and folding in the 3 July review-and-optimise findings. All load-bearing facts verified against primary sources 1–3 July 2026 (links inline). Companion artifact: the Claude Code implementation mega-prompt.

What this is not: a security audit, a legal opinion, or a clinical sign-off. Specialist-gated items are named as such throughout. This plan demonstrates competence and a credible path; it does not claim finished security.

## 1. The honest assessment: where this posture actually stands

Asked directly whether this constitutes one of the best and most safe data and cyber environments in the world, the honest answer is no — not yet, and no plan alone can make it so. World-class security is earned through operational history under attack: dedicated security teams, 24/7 monitoring, years of penetration tests, audited certifications, and bug-bounty scrutiny. Those are structurally unavailable to a pre-funding solo project, and any document claiming otherwise would be overclaiming.

What is honestly claimable, with reasons: this posture is plausibly best-in-class for its stage and context — a South African digital-health platform pre-funding. The architecture decisions (AI-independent crisis path, de-identification at capture, database-level data firewall, in-country residency) are stronger than most funded competitors' publicly visible postures; the plan is built on current versions of the right frameworks; and the discipline of marking specialist-gated items honestly is itself a maturity signal reviewers rarely see.

The verified path from here to world-class runs through the Dominate tier: professional penetration testing, SIEM monitoring, clinical sign-off, then SOC 2 / ISO 27001:2022 when B2B demand justifies the cost — plus operational time. Every step is named, sequenced, and costed below. The claim this plan supports today: "implemented per plan, tested, evidenced, and honestly scoped — on a verified trajectory."

## Contents

## 2. The four-tier structure

| Tier | Definition | Gate to next tier |
|---|---|---|
| EXIST | The absolute minimum for the app to be defensible at all: hardened prototype, offline crisis card, POPIA preconditions, zero real data until gates close | All Tier-1 controls implemented + evidenced; IO registered; PIA written |
| SURVIVE | The first production backend able to hold special personal information lawfully and safely | Backend deployed in-country; s21 operator contract signed; breach runbook live |
| THRIVE | Mid-maturity: continuous scanning, disclosure programme, ASVS L2 self-assessment, offline-first resilience | Clean ASVS L2 self-assessment; VDP live; CI green 90 days |
| DOMINATE (a) | Stage-leadership trust signals: the strongest posture demonstrable at each stage | Pentest passed; clinical sign-off; certification when justified |
| DOMINATE (b) | B2B/enterprise enablers: what unlocks multi-institution, insurer and employer deals | CAIQ-ready; SSO/DPA-ready; SOC 2 Type I → II when a contract demands it |

The 14-risk register from the 1 July master plan remains the underlying risk map (R1–R14, unchanged and incorporated by reference); this plan is its action layer, reorganised for execution. The companion mega-prompt implements every technical item below and creates explicit human-gate placeholders (HG-1a…HG-9+) for everything software cannot do.

## 3. Tier 1 — EXIST

Objective: a prototype that is supply-chain-hardened, XSS-resistant, honest about holding no real data, and carrying the one feature that must never fail: the offline crisis card. Everything here is solo-achievable now at zero cost. Mega-prompt Phases 0–3.

### 3.1 Steps

- 1. Baseline & threat model — inventory every dependency and localStorage key; STRIDE data-flow diagram of prototype + planned backend. (Phase 0)

- 2. Supply-chain hardening — Subresource Integrity hashes + exact version pins on all CDN assets (Tabler Icons, jsPDF).

- 3. Content Security Policy — strictest survivable CSP, no script unsafe-inline; hosting headers documented (HSTS 2yr, nosniff, referrer & permissions policies).

- 4. Data hygiene — demo-namespace all localStorage; visible non-dismissable 'PROTOTYPE — no real personal data' banner; one-click demo-data clear.

- 5. The offline crisis card — self-contained static page: tel: links + large plain-text numbers + SMS option, three languages, works with JS off, cache-first service worker, <50KB, zero external requests, reachable from every screen without login. (Phase 2 — the most important build in the plan)

- 6. security.txt + CI scanners — RFC 9116 disclosure file; Dependabot, CodeQL, Semgrep, gitleaks wired to fail the build. (Phase 3)

- 7. POPIA preconditions — register the Information Officer on the eServices portal; write the PIA; write the s22 breach procedure. All three BEFORE any real user data.

### 3.2 Verified basis and new findings

✔ VERIFIED  Framework versions: NIST CSF 2.0 (CSWP 29, 26 Feb 2024) csrc.nist.gov; CIS Controls v8.1, IG1 = 56 safeguards cisecurity.org; OWASP Top 10:2025 owasp.org; ASVS 5.0.0 ASVS.

● NEW (3 Jul review)  The npm supply-chain worm family (Sept 2025 'Shai-Hulud': 500+ packages, self-replicating, secret-harvesting; '2.0' Nov 2025: 25,000+ repos; continuations into 2026) makes SRI + pinning existential for a CDN-dependent prototype, not cosmetic — CISA's 23 Sept 2025 alert explicitly recommends SRI for CDN assets. CISA alert.

● NEW (3 Jul review)  The PIA is a mandatory Information Officer duty under POPIA Regulation 4(1)(b) — a legal obligation, not a best practice. Confirm sub-lettering against the 17 April 2025 amended Regulations. inforegulator.org.za.

● NEW (3 Jul review)  Information Officer registration and ALL breach notifications now run through the Regulator's eServices portal (mandatory channel since 1 April 2025; email no longer accepted). eservices.inforegulator.org.za.

● RE-VERIFY BEFORE LAUNCH  SADAG numbers (Suicide Crisis Helpline 0800 567 567; SMS 31393; office 011 234 4837; Substance Abuse 0800 12 13 14) verified on sadag.org 1–3 July 2026 — but MUST be phone-verified before launch and on a recurring schedule; the mega-prompt renders every number with a verification-pending marker a human flips (HG-2a). sadag.org.

## 4. Tier 2 — SURVIVE

Objective: a production backend that can lawfully and safely hold special personal information. Fully scaffolded now by the mega-prompt (Phases 4–7); deployed at the funding milestone.

### 4.1 Steps

- 1. Data architecture — four DB schemas with four mutually-excluded roles (operational / research / analytics / clinical); de-identification at capture enforced by a tested deny-list module; layered POPIA consent schema incl. competent-person structure for 16–17s. (Phase 4)

- 2. Identity & access — Argon2id hashing; OWASP-aligned sessions; TOTP MFA mandatory for admin and clinical-reviewer roles; deny-by-default RBAC incl. the three-state expert model. (Phase 5)

- 3. Crypto — TLS 1.2+/1.3 only (Mozilla Intermediate profile); AES-256-GCM field-level encryption on clinical fields; keys from env/KMS only. (Phase 5)

- 4. Audit, incident, backup — append-only audit log whose entries never contain health data (tested); NIST SP 800-61 Rev. 3 runbook with the POPIA s22 eServices branch; encrypted backups with automated restore-tests. (Phase 6)

- 5. In-country deployment — IaC for AWS af-south-1 (Cape Town) with substitution blocks for Azure SA North / GCP africa-south1; production boot refuses to start with missing secrets or TBD placeholders. (Phase 7)

- 6. Legal wiring — signed s21 operator/DPA contract with the chosen cloud host (mandatory written contract); attorney + REC resolution of minors' consent basis; retention periods set. (Human gates HG-4a/4b/6c)

### 4.2 Verified basis and new findings

✔ VERIFIED  SA regions current: AWS af-south-1 (Apr 2020), Azure South Africa North (Mar 2019 — reference Johannesburg, NOT the access-restricted Cape Town/West region), Google africa-south1 (GA Jan 2024). In-country hosting sidesteps POPIA s72 cross-border restrictions. POPIA s72.

✔ VERIFIED  POPIA sections: s19 safeguards; s20–21 operator duties (s21 written contract MANDATORY); s22 dual notification (Regulator + data subjects, 'as soon as reasonably possible'); s26–27 special personal information; s34–35 children; penalties s107 with R10m cap at s109. popia.co.za.

● NEW (3 Jul review)  NIST SP 800-61 Rev. 3 (finalised 3 April 2025) supersedes Rev. 2 and reorganises incident response around CSF 2.0 — the runbook uses Rev. 3. SP 800-61r3.

● NEW (3 Jul review)  Enforcement is now a private-sector reality: at the Regulator's 13 Nov 2025 briefing — Lancet Laboratories fined R100,000 for s22 notification failures (a private, health-adjacent company; directly on point), plus Blouberg Municipality R500,000 and FT Rams R100,000; 2,374 breaches reported in 2024/25 (~198/month), rising ~40% year-on-year. The two R5m state fines (DoJ 2023, DBE 2024/25) still stand as the ceiling markers.

## 5. Tier 3 — THRIVE

Objective: sustained mid-maturity — the difference between having controls and living them. Mostly solo-achievable; mega-prompt Phase 8 plus operating discipline.

- 1. Continuous scanning as habit — CI scanners green as a standing condition; weekly full scans; suppressions always justified in writing.

- 2. Vulnerability disclosure — public VDP page + monitored security contact (HG-1a); this is the no-budget bug-bounty.

- 3. ASVS 5.0.0 Level 2 self-assessment — with full source access (which v5 itself says meaningful verification requires); documented as the stated method until the funded external assessment.

- 4. Privacy engineering — PIA maintained as a living document; NIST Privacy Framework 1.0 as the guide (v1.1 is DRAFT only — do not cite as final).

- 5. Offline-first resilience — cache-first service worker patterns extended beyond the crisis card so core content survives zero-data days (the Siyabonga constraint as an availability control).

- 6. Self-assessment cadence — OWASP SAMM v2.0 review (1–2 days, free) and CIS CSAT re-run every 6 months; deltas recorded.

## 6. Tier 4 — DOMINATE

### 6.1 Dominate (a) — stage-leadership trust signals

- Now (free): written PIA + published privacy posture + security.txt + IO registration — the strongest signals available to any pre-funding project, and rarer than certifications at this stage.

- At funding: professional penetration test (scoped web app + API + auth); SIEM/monitoring; independent clinical sign-off of the crisis pathway (ISO 14971-style hazard analysis).

- When B2B demand justifies it: SOC 2 Type I (~$15–40k, weeks) then Type II (~$25–100k+, 9–15 months incl. observation) — vendor-sourced ranges, MEDIUM-HIGH confidence; ISO/IEC 27001:2022 if institutional buyers demand it (the 2013→2022 transition closed 31 Oct 2025 — only :2022 is valid). HITRUST is US-oriented and low-priority for SA.

- Legal determinations to obtain: SAHPRA medical-device classification opinion for the crisis feature (the AI-independent, non-diagnostic design supports a 'not a medical device' position, but this is a lawyer's call, not this plan's); confirmation that no POPIA health-sector Code of Conduct yet exists to join (verified: only Banking and Credit Bureau codes issued, both 7 Oct 2022).

### 6.2 Dominate (b) — B2B / enterprise-scale enablers

- Questionnaire-readiness: pre-draft CAIQ-Lite (~124 questions; CAIQ v4 = 261, mapped to CCM v4) now from the codebase trace table; SIG Lite (~126) when a specific buyer requires it.

- Contract-readiness: POPIA s21 operator/DPA terms as standard paper; multi-tenant isolation design notes; SSO (SAML) + SCIM on the roadmap as deal-unlockers, funding-gated.

- Not publicly verifiable: specific SA insurer/employer (Discovery/Momentum/scheme) vendor security requirements — expect at minimum DPA terms, s19 evidence, breach commitments, often SOC 2/ISO 27001. Marked LOW confidence; obtain each buyer's actual questionnaire.

## 7. User-experience impact: the calibration principle

Why this section exists. A security posture this thorough could, if implemented carelessly, degrade the experience for the very users ManCaveSA exists to reach — men on cheap phones and prepaid data who are often ambivalent about seeking help at all. For this audience, friction at the wrong moment is not an annoyance; it is a reason to close the app and not return. This section states the governing rule so that whoever builds it does not accidentally impose bank-grade friction on a vulnerable user's path.

The governing rule: calibrate intrusive controls to where the risk actually is. Strict, aggressive verification on privileged accounts (admin, clinical-reviewer), where the threat model justifies it. The lightest possible touch on the ordinary user's path — a man logging a mood or reading a lesson should almost never be interrupted by security. Copying national-model or financial-sector friction uniformly onto the user path would harm the mission; those threat models justify friction that yours, on the user side, does not.

### 7.1 What is invisible to the user (most of it)

Assume-breach architecture, microsegmentation, blast-radius design, immutable audit logs, provenance/integrity checks, detection-in-depth, and kill-chain analysis are all backend properties. A user never sees a database-role boundary or an append-only log. Implemented well, these are simply the plumbing being sound — if the user notices them, something has gone wrong. For the bulk of the doctrine, the correct UX outcome is: no effect, by design.

### 7.2 Where it could hurt UX — and how the plan avoids it

- Continuous verification / short token lifetimes. Done badly, this means constant logouts and repeated MFA prompts. Mitigation: aggressive re-verification only on privileged roles; near-invisible session handling for ordinary users. Re-authentication is calibrated to sensitivity, never applied uniformly.

- Least-data / minimisation. Collecting less means personalising less — a hoarding app can feel eerily tailored. But for men who distrust institutions with their private struggles, "we ask for as little as possible and keep nothing we don't need" is not a cost — it is a trust feature. The experience of not being surveilled is part of the product. Minimisation trades a little convenience for a lot of trust, which is the right trade for this cohort.

### 7.3 Where it directly helps UX

- Graceful failure is a gift on prepaid, low-connectivity phones. The same doctrine that contains a breach — assume components fail, degrade gracefully, keep the critical path alive — is exactly what makes the app usable on a patchy network on a three-year-old device. The crisis card working offline, the app not white-screening when the backend hiccups, core features surviving a dropped connection: security hardening and the Siyabonga constraint point the same way. Here, securing the system and serving the user are one act.

- Trust as felt experience. Minimisation, no AI in the crisis path, honest data handling — together these produce something a user can feel without naming: this is safe to be vulnerable in. For a men's mental-health platform, that is the core UX. The security architecture is, in a real sense, delivering the emotional product.

### 7.4 The real tension to decide explicitly

There is a genuine trade between security friction and reach. Every additional verification step measurably loses some users at the margin — and for a platform trying to reach men ambivalent about help-seeking, marginal friction costs real people. This is not fully engineerable away; it is a judgment about where ManCaveSA sits on the dial, and it is partly a clinical-and-mission call, not purely a security one. Recommended decision to put to the partner explicitly: how much security friction is each additional increment of safety worth, given who we are trying not to lose? The build should default to light-touch for users, strict for privileged roles, and friction only where the threat model earns it.

## 8. Security doctrine: the operating principles beneath the controls

Why this section exists. The strongest thing a solo builder can borrow from mature defensive organisations is not their apparatus — the 24/7 teams and national infrastructure that do not downscale — but their operating doctrine: how they think about defending, detecting, and responding. These seven principles govern every design decision in the plan, and several sharpen it beyond the controls already listed.

- Assume-breach. Design every component as if an attacker is already inside. This is why store separation, field encryption, and least privilege exist — not as belt-and-braces, but as the working assumption. A design that only makes sense if the perimeter holds is wrong.

- Least-data, not just least-privilege. Least privilege limits access; least-data limits existence. Data never collected cannot be breached, subpoenaed, or leaked. This is doctrine, POPIA minimality, and ethics converging — and for this population, the experience of not being surveilled is itself part of the product. Prefer not collecting over collecting-and-protecting.

- Detection-in-depth. Assume prevention will sometimes fail, so architect to detect and reconstruct. A solo builder cannot staff a SOC, but can build the evidence substrate — tamper-evident logging — so the trail exists for when monitoring can be afforded.

- Blast-radius containment. Assume components will be compromised; design so loss is survivable and contained. A breach of analytics exposes nothing identifying; a leaked token expires fast; the crisis card survives the backend falling over. This doctrine and the low-connectivity resilience the users need are the same design.

- Provenance and integrity, not just confidentiality. Weight “has this been tampered with?” and “where did it come from?” as heavily as “is it secret?” For a clinical record, integrity matters as much as confidentiality.

- Kill-chain thinking. Model the specific sequence an attacker must complete against this system and break it at the cheapest link, rather than spreading effort thin. Exercised explicitly in the implementation's final red-team pass.

- Security as continuous process, not delivered state. Nothing here is finished. The scanning pipeline, the checkpoints, the audit log are operated and revisited at every change. This is the honest through-line that separates “we implemented the plan” from “we are secure” — and it is why this plan claims a trajectory, not a finished state.

## 9. Data-accountability engineering: adopt the machinery, refuse the purpose

The clean lesson from the sharpest possible mirror. Palantir builds some of the most rigorous data-accountability engineering in the industry — provenance, immutable audit, granular purpose-based access — and points it at data aggregation for state clients, the opposite of ManCaveSA's minimise-and-protect ethic. The lesson is unusually clean: adopt the accountability machinery; refuse the aggregation purpose. These controls are what let the platform prove it protects people, precisely so it can hold to collecting less. Five refinements fold into the build; all verified against Palantir's own published documentation (1–6 July 2026).

- Hash-chained, tamper-evident audit log. Each audit entry stores a hash of the previous one — any retroactive alteration or deletion breaks the chain and is detectable, not merely discouraged. Entries never contain health data; a chain-verification routine runs at every relevant gate.

- Provenance columns on every store. Every record carries source, capture-time, transforming-pipeline, and derived-from metadata — so the system can prove de-identification happened at capture rather than assert it, and trace integrity without re-identifying anyone.

- Purpose tags + justification checkpoints. Every access carries a purpose tag and recorded rationale (POPIA purpose-limitation as code). On the few genuinely sensitive actions — viewing a clinical record, any export, a role change, any decryption — the system requires a stated reason and writes it to the tamper-evident log. The friction is protective and scoped to privileged actions only, never the ordinary user's path, per Section 7.

- Gated, rate-limited, logged decryption. Clinical-field decryption is restricted to roles with explicit purpose, rate-limited so single-record access is normal but bulk decryption is throttled and flagged, and every event logged to the audit chain. Adapted from Palantir's Cipher licence-and-rate-limit pattern.

- Documented cascade-deletion for POPIA subject rights. A deletion request propagates to all derived records, with an eligibility check before irreversible hard-delete. This makes the POPIA right to deletion real rather than nominal.

The ethical guardrail, as a standing constraint. No integration of a second external data source about the same person without a fresh impact assessment; no re-linking of de-identified analytics back to identity; no repurposing beyond a datum's tagged purpose without fresh consent. Centralisation-and-repurposing is the precise posture this platform exists to avoid — the four-store separation and purpose tags enforce that avoidance in code, not just promise it.

## 10. Data value, storage location, and the protection trade

### 10.1 Where the data is stored

Settled: in South Africa. POPIA's cross-border-transfer restriction (s72) makes in-country hosting the clean choice — it sidesteps the “is the destination's protection adequate” question entirely rather than forcing the project to argue it. “We host in South Africa” is a far stronger sentence for the ethics committee and the Regulator than any cross-border arrangement, especially for health data on minors.

Three verified provider options, all current: AWS Africa (Cape Town, af-south-1), Azure South Africa North (Johannesburg), and Google Cloud Johannesburg (africa-south1). Any satisfies residency. The choice among them is a cost-versus-latency-versus-tooling judgment to make with the incoming cybersecurity mentor at provisioning time (human gate HG-7c), on these criteria: managed-Postgres pricing at ManCaveSA's scale; whether each offers the specific managed services the backend needs; egress cost given prepaid-data-sensitive delivery; and which has the better free/startup tier to bridge to funding.

What matters more than the provider: how the data is partitioned and protected once there. The four-store separation, de-identification at capture, field-level encryption on the clinical store, and separately-held keys are provider-agnostic — they work identically on any of the three. Where the bytes live matters less than how they are governed once stored.

### 10.2 How the architecture affects data quality and data value

Quality is protected — and even improved. Nothing in de-identification, encryption, or access control makes a record less accurate or complete; integrity controls make it more trustworthy. The underrated point: a platform users trust gets more truthful data. A man who believes his disclosures are safe tells the truth; one who suspects surveillance underreports. For mental-health data the failure mode is not corruption but dishonesty born of distrust, so the trust-protective architecture is itself the strongest data-quality lever available.

Value is reshaped, not lost. De-identification at capture deliberately forgoes one kind of value — broad, linkage-dependent, individual-level analytics on the analytics store — because that is exactly the value that would breach POPIA, risk the Crisis Text Line failure, and destroy user trust. The value the mission actually needs (does the platform help, which interventions work, where are men struggling) is overwhelmingly achievable with aggregate, de-identified, consented data. Critically, the operational and clinical stores remain identified, so individual care — tracking whether a specific person is improving or deteriorating over time — is fully preserved. The architecture relocates linkage behind consent and clinical governance; it does not abolish it.

The one genuine trade to decide deliberately. Longitudinal research that follows identified individuals over time to measure outcomes is high-value, legitimate, and made harder by de-identifying the analytics store. The resolution is not to weaken the architecture but to run such research through a consented, ethics-approved, identified research cohort — safe by default, higher-risk work behind an explicit gate. How much of this the project wants is a data-strategy-meets-ethics decision for the partner and the ethics committee, not something the architecture should silently foreclose.

## 11. Execution map

The mega-prompt implements: Phases 0–9 — baseline & threat model; prototype hardening; the offline crisis card; CI pipeline; data architecture & POPIA firewall; auth/RBAC/crypto; audit/incident/backup; SA-residency deployment scaffold; governance & B2B artifacts; final integration verification with an adversarial self-review pass — plus a cross-cutting doctrine-and-accountability layer (Section 3.5) carrying the seven doctrines and the five Palantir-derived controls: hash-chained audit log, provenance columns, purpose tags + justification checkpoints, gated/rate-limited/logged decryption, and cascade-deletion. Its execution harness (H1–H11) enforces plan-first working, read-before-write, per-task verification, two-pass hostile review, anti-drift checkpoints, verbatim-evidence gates, stop-on-uncertainty, a completion bar that recognises only evidenced green or an explicit BLOCKED state, and — H11 — a triple-consecutive-pass rule so no gate closes on a single, possibly false, green.

Humans execute (the 18-gate register, HG-1a…HG-10): SADAG phone verification; clinician + native-speaker review; IO registration; attorney/REC consent basis and retention; s21 operator contract; hosting/account actions; SA-region choice with the mentor; expert-verification procedure; PIA judgment sections; the anti-aggregation fresh-PIA gate; then the specialist tier — pentest, monitoring, SAHPRA opinion, certifications. None of these may be marked done by software; the mega-prompt forbids it.

## 12. Caveats

- No plan is airtight. Security is risk reduction; this document deliberately claims 'implemented, tested, evidenced, honestly scoped' and nothing stronger.

- Verification is dated. All facts verified 1–3 July 2026; framework versions, portal URLs, and enforcement figures change — re-verify at each plan review and before quoting.

- Not re-verified this cycle (flagged, low risk): exact cloud-provider doc URLs for encryption/secrets services; CI free-tier terms; current OWASP WSTG version; the CIS IG1=56 count (carried from the 1 July verification). Confirm at implementation.

- Draft, not final: NIST Privacy Framework 1.1 (initial public draft, Apr 2025). Cite 1.0.

- Legal and clinical calls stay human. POPIA interpretation, minors' consent mechanics, SAHPRA classification, and crisis-pathway adequacy are attorney/REC/clinician determinations; this plan structures the questions, it does not answer them.

- Palantir-derived additions are engineering input, not endorsement. Palantir's published engineering is self-authored (reliable for what they build toward, not independently audited for real-world effect); the five borrowed controls are sound patterns adapted to a minimisation ethic, and remain input to the DPIA and the specialist security review, not a substitute for either.

- Model-execution honesty: the mega-prompt's harness reduces variance and forces evidence — it cannot guarantee perfect implementation by any model. The gates exist so that failures surface as visible BLOCKED states rather than silent gaps.
