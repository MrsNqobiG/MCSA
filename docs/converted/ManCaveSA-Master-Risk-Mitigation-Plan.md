<!-- Converted from docs/ManCaveSA-Master-Risk-Mitigation-Plan.docx by tools/convert-docs.mjs. The source .docx is authoritative; this file exists so build loops can grep and cite it. -->

ManCaveSA

Master Risk Mitigation Plan

Data Safety · Cybersecurity · System Safety

Status: INTERNAL WORKING DOCUMENT, prepared to demonstrate to the academic funding partner that ManCaveSA's approach to data safety, cybersecurity, and system safety is competent, rigorous, and executable. It merges the original risk register with verified cybersecurity-framework research, adaptable Israeli data-security practices, and an assessment of AI-security vendor practices.

Prepared: 1 July 2026

Version basis: All load-bearing factual claims (framework versions, POPIA sections, cloud regions, crisis numbers, vendor facts) were verified against primary sources on 1 July 2026 and carry a status tag and clickable link. This supersedes an earlier draft that compiled some facts from memory.

## Read this first — what this document is, and is not

This is a risk register and mitigation plan authored by the build owner with AI assistance. It is NOT a security audit, a penetration test, a legal opinion, or a clinical-safety sign-off. It demonstrates that the project understands its risks and has a credible, staged plan to mitigate them within current resources. Three classes of assurance genuinely require hired professionals and are marked as such throughout; representing them as already achieved would be false and is deliberately avoided.

- ✔ VERIFIED  — confirmed against a primary source on 1 July 2026 (link provided).

- ✔ VERIFIED (corrected)  — confirmed against a primary source AND corrects an earlier draft error (the correction is noted).

- ⚠ INHERITED  — inherited from the project's own prior verified documents (POPIA governance, triage brief); sound, but not independently re-confirmed this turn.

- ● RE-VERIFY BEFORE LAUNCH  — a life-safety or compliance item that must be re-verified before launch regardless of current status.

The honesty principle governing this plan: verify before presenting; lead with limitations; state confidence with reasons; never represent unverified or specialist-gated items as done. Where confidence is limited, this document says so rather than papering over it.

## Contents

## 1. Executive summary

ManCaveSA is an adult men's development platform with a clinically-governed wellbeing safety net, serving underserved South African men on low-cost Android devices on prepaid data, in isiXhosa, isiZulu, and English. It will handle two of the most heavily protected data classes under South Africa's POPIA at once: health/mental-health data and the data of 16–17-year-olds. That combination, not any single feature, is what sets the risk bar.

The plan rests on five load-bearing decisions, each expanded below:

- Data architecture — separate operational, research, and analytics data; de-identify at the point of capture so the analytics store falls outside POPIA; firewall crisis data under the strictest controls. ⚠ INHERITED

- The crisis safety net contains no AI — an always-on, offline, login-free path to a static South African crisis-helpline card. AI, if used at all, only orders a human-reviewed queue and never makes a rescue decision. This resolves the institution's "not AI-native" concern and matches the project's own crisis evidence. ⚠ INHERITED

- Scale controls to data sensitivity (the borrowed Israeli principle) — because ManCaveSA holds health + children's data, design to the highest tier from day one. ✔ VERIFIED

- Recognised frameworks as the backbone — NIST CSF 2.0 for governance structure, CIS Controls v8.1 IG1 as the working hygiene checklist, and OWASP Top 10:2025 / ASVS Level 2 as the application-security target. ✔ VERIFIED (corrected)

- Honest scoping — penetration testing, mature 24/7 monitoring, and independent clinical-safety sign-off require hired specialists and are staged to the funding milestone, not claimed as complete. ✔ VERIFIED

Most immediate concrete risk: the current prototype is client-side only (localStorage) and must hold no real user data in its present form. Stated plainly, this is a strength in the plan — it shows the production data layer has not been improvised.

Single highest-priority pre-launch action: re-verify the SADAG crisis-helpline numbers by phone. A stale number in a crisis path is a life-safety failure. ● RE-VERIFY BEFORE LAUNCH

## 2. The risk register

Severity: Catastrophic (life-safety or R10m-fine/criminal exposure) · High · Medium · Low. Likelihood is assessed for the MVP as currently scoped, before mitigation. Owner names who must make or sign off the call. Register content is ⚠ INHERITED (from the project's own verified POPIA and triage documents); the framework and legal facts it references are verified in sections 4–8.

| # | Risk | Severity | Likelihood | Mitigation  ·  Owner |
|---|---|---|---|---|
| R1 | Crisis/mental-health data leaked, breached, or accessed without authorisation DATA / CYBER | Catastrophic | Medium | Firewall crisis data under clinical governance; least-privilege access; strong encryption; store separately Owner: Security pro + Clinician |
| R2 | Processing special-category (health) + minors' data without valid lawful basis LEGAL | Catastrophic | High | Layered purpose-specific consent; competent-person consent for under-18s; REC sign-off Owner: Attorney + Partner/REC |
| R3 | Crisis-detection AI gives a false negative (misses a real crisis) SYSTEM SAFETY | Catastrophic | Medium–High | AI-independent crisis floor; human owns every rescue decision; AI only orders queue Owner: Clinician |
| R4 | Data reused for commercial/analytics purposes it wasn't collected for LEGAL / ETHICAL | Catastrophic | Medium | Operational/research/analytics split; de-identify at capture; crisis data never enters commercial pipeline Owner: Attorney + Build |
| R5 | Data stored outside SA / non-compliant cross-border transfer (POPIA s72) DATA / LEGAL | High | Medium | In-country cloud region (af-south-1 / africa-south1 / SA North); resolve s72 position Owner: Attorney + Security pro |
| R6 | Stale crisis helpline number in a click-to-call path SYSTEM SAFETY | Catastrophic | Medium | Verify SADAG numbers by phone at launch + on schedule Owner: Build + Clinician |
| R7 | AI in the sensitive path (institution's stated concern) SYSTEM SAFETY / REPUTATIONAL | High | — | Crisis net contains NO AI; recommendations rules-based on-device, not AI Owner: Build + Partner |
| R8 | Consent invalid because buried in long terms (the Crisis Text Line failure) LEGAL / ETHICAL | High | Medium | Plain-language notice at point of collection; never gate crisis help behind data consent Owner: Attorney + Build |
| R9 | Onboarding collects excessive data (minimality breach + abandonment) DATA / UX | Medium | High | Progressive profiling; collect only what the next step needs Owner: Build |
| R10 | Client-side prototype exposes data (localStorage, no backend security) CYBER | High | High (current) | Treat prototype as non-production; no real user data in client-only build; harden per section 6 Owner: Build + Security pro |
| R11 | Third-party dependency (CDN, jsPDF) compromise or exfiltration CYBER | Medium | Low–Medium | Pin exact versions; Subresource Integrity; audit dependencies; self-host critical assets Owner: Security pro |
| R12 | isiXhosa/isiZulu crisis detection claimed but unvalidated SYSTEM SAFETY / ETHICAL | High | High if AI-tiering on | Do not claim detection works in these languages; staged rollout; clinician-set thresholds Owner: Clinician |
| R13 | No Information Officer registered / no breach-notification procedure LEGAL / OPS | Medium | High (current) | Register Information Officer with the Regulator; build s22 breach procedure Owner: Build + Attorney |
| R14 | Duty-to-warn / mandatory-reporting obligations unhandled at Tier 1 LEGAL / CLINICAL | High | Medium | Resolve reporting obligations with REC + clinician before crisis features go live Owner: Attorney + Clinician |

## 3. The three risk domains in detail

### 3.1 Data safety — what we collect, how, and where it is stored

The load-bearing architectural decision. Separate operational data from research and analytics data, and de-identify at the point of capture. Genuinely de-identified data falls outside POPIA (s1, s6), so the analytics store never carries special-information or minors risk. Crisis and mood data are firewalled under clinical governance with the strictest controls and never feed analytics or any commercial pipeline. ⚠ INHERITED

The commercial-reuse trap — the defining cautionary tale. The Crisis Text Line / Loris.ai affair (2022): a crisis nonprofit shared "anonymised" crisis data with a for-profit spinoff; national backlash and regulator intervention ended it within days. ManCaveSA shares every risk factor and adds a fifth — minors. Mitigation: the operational/research/analytics split, de-identification at capture, and an absolute rule that crisis data never enters any commercial pipeline. ⚠ INHERITED

| Collection point | Data | Tier | Purpose | Mitigation |
|---|---|---|---|---|
| Onboarding | handle, age, location | personal (special if <18) | account + age-gate | Minimise; age-gate; defer optional fields |
| Expert-matching | presenting issue | special (health) | connect to expert | Specific consent; collect only what matching needs |
| Peer/brotherhood | interests | personal | social matching | Keep separate from health data; no commercial reuse |
| Mood / crisis | mood logs, crisis flags | special (highest) | clinical safety-net | Firewall; strongest security; clinical governance |
| Product analytics | usage events | de-identified at capture | improve app | De-identify at capture → outside POPIA |

### 3.2 The "not AI-native" concern and the crisis pathway

The concern and the project's own evidence already agree. The project's crisis-triage evidence brief independently concludes — from the 988 standard, WHO mhGAP, and the Crisis Text Line case — that AI must not be autonomous in the sensitive path. So the institution's "not AI-native" worry is not a compromise to negotiate; it is what the evidence already requires. ⚠ INHERITED

- The crisis safety net contains NO AI. The always-on "I need help now" path leads to a static, on-device crisis-helpline card (click-to-call, works fully offline, no login). It is built first, before any AI. AI, if used at all, only orders a human-reviewed queue and never makes the rescue decision.

- Recommendations are rules-based and on-device, not AI. A rules-based adaptive system (surface the next lesson, resurface reacted-to content, respond to explicit signals) runs on-device, costs no API calls, and works offline — satisfying the "Siyabonga" prepaid-data constraint. Critical constraint: adaptive-to-be-useful, never adaptive-to-maximise-engagement, which on vulnerable users is the pattern Mozilla flagged and is indefensible to a clinical governance board.

### 3.3 Legal and ethical exposure (the fine / criminal risk)

The stakes are real and enforced. POPIA penalties reach a maximum administrative fine of R10 million (s109) and/or imprisonment up to 10 years for serious offences (offences s100–106, penalties s107). Enforcement is escalating. ✔ VERIFIED  Sources: POPIA s107 (penalties) · Information Regulator.

The double-lock: health data + minors. ManCaveSA collects health/mental-health data (special personal information, POPIA s26 prohibition, s27 exceptions) and the data of 16–17-year-olds (children, s34 prohibition, s35 competent-person/guardian consent) at once. A child's special data must clear both gateways. The mature-minor-vs-guardian-consent tension is unresolved in SA law and must be settled with the Research Ethics Committee and a privacy attorney, not assumed in-house. ✔ VERIFIED  Source: POPIA s72 & related (popia.co.za).

Consent design. Layered, purpose-specific opt-in — never one bundled "I agree." Separate consents for app functionality, crisis features, research (specific, not broad), and any future marketing. Plain-language notice at the point of collection. Never gate crisis help behind data-sharing consent. ⚠ INHERITED

## 4. The framework backbone (verified)

These recognised frameworks are the shared language between the build owner and the eventual security specialist. Adopting them is what turns "we think we're secure" into "we are structured against the standards the field uses." Every version below was confirmed on 1 July 2026.

### 4.1 NIST Cybersecurity Framework (CSF) 2.0 — the governance spine

✔ VERIFIED  Published as NIST CSWP 29 on 26 February 2024. Six core Functions: Govern, Identify, Protect, Detect, Respond, Recover (Govern is new in 2.0). Sources: CSWP 29 (final) · DOI · CSF site & small-business quick-starts.

- Govern — a one-page cyber-risk policy naming the build owner as accountable and documenting POPIA scope and data classes.

- Identify — an asset/data inventory: which personal and health data, held where, in whose hands.

- Protect — HTTPS/TLS, access control, encryption, MFA, least privilege.

- Detect — logging and alerts on the backend once it exists.

- Respond — a written breach-response runbook mapped to POPIA notification duties.

- Recover — encrypted, restore-tested backups.

### 4.2 CIS Critical Security Controls v8.1 — the working hygiene checklist

✔ VERIFIED (corrected)  Current version is v8.1 (June 2024) — this corrects an earlier draft that said v8. It has 18 Controls and 153 Safeguards; Implementation Group 1 (IG1), "essential cyber hygiene," is 56 safeguards and is explicitly designed for small organisations with limited security expertise — the right baseline for a solo builder. Sources: CIS Controls v8.1 · Implementation Group 1.

Solo / IG1-achievable now: asset, software and data inventory (Controls 1–3); unique passwords + MFA (5, 6); supported-software-only (2); malware defences (10); tested backups (11); basic audit logs (8); secure configuration (4).

Needs specialists (IG2/IG3): Network Monitoring & Defence (Control 13, i.e. SIEM/IDS); mature Application Software Security (16); and Penetration Testing (Control 18).

### 4.3 OWASP — the application-security target

✔ VERIFIED (corrected)  OWASP Top 10:2025 is the current edition (release candidate Nov 2025, final Jan 2026) — this corrects an earlier draft that referenced 2021. Categories: A01 Broken Access Control; A02 Security Misconfiguration; A03 Software Supply Chain Failures; A04 Cryptographic Failures; A05 Injection; A06 Insecure Design; A07 Authentication Failures; A08 Software/Data Integrity Failures; A09 Security Logging & Alerting Failures; A10 Mishandling of Exceptional Conditions. Source: OWASP Top 10:2025.

✔ VERIFIED (corrected)  OWASP ASVS is now 5.0.0 (released 30 May 2025) — this corrects an earlier draft that said 4.0.3. Level 1 is a baseline; Level 2 is the target for apps handling sensitive data, which health + children's data ethically requires. Source: OWASP ASVS · Cheat Sheet Series.

✔ VERIFIED  For the future Android component: OWASP Mobile Top 10 (2024) and the MASVS (8 control groups incl. MASVS-PRIVACY). Sources: Mobile Top 10 · MASVS. (The exact MASVS version string rests partly on the project changelog; the 8 control groups are confirmed.)

## 5. Adaptable Israeli data-security practices

Honest framing first. Israel's national cyber strength largely rests on a military and national apparatus that does not transfer to a solo builder — treating it as copyable would be cargo-culting. What genuinely transfers is one powerful principle and a set of group-to-solo translations. Everything else is inspiration only, and is flagged as such.

### 5.1 The borrowable idea: scale controls to data sensitivity

✔ VERIFIED  Israel's Protection of Privacy Regulations (Data Security), 2017 (in force 8 May 2018) classify databases into four tiers by risk — driven by data sensitivity, number of data subjects, and number of authorised users. Health/"special" data and larger scale push a database up a tier, and higher tiers add obligations: a database-definition document, access control and logging, risk assessments, and — at the high tier — periodic penetration testing. Source: Israeli Privacy Protection Authority (gov.il).

Applied to ManCaveSA: because it holds health + children's data, treat it as HIGH-tier by analogy from day one. This is the single most useful borrowed concept — it justifies, in a framework a reviewer will recognise, why ManCaveSA designs to the strictest controls rather than a startup-minimum.

✔ VERIFIED  Amendment 13 to Israel's Protection of Privacy Law (in force 14 August 2025) adds GDPR-style accountability, a mandatory Data Protection Officer, and expanded enforcement. It is context/inspiration only — it imposes no obligation on a South African product; POPIA is the governing law. Source: IAPP analysis.

### 5.2 Group practice → solo translation

| Israeli group practice | What a solo builder can realistically do |
|---|---|
| National CERT coordination / threat intel | Subscribe to threat-intel feeds; watch Tabler Icons + jsPDF security advisories directly |
| Sector-wide information sharing | Join an OWASP local chapter and an infosec community for shared knowledge |
| Unit-based red/blue teams | Alternate "build" and "break" modes yourself; use automated scanners as a stand-in blue team |
| Coordinated vulnerability disclosure | Publish a security.txt file and a vulnerability-disclosure contact |
| National apparatus / staffed 24/7 SOC / sector regulators | DOES NOT TRANSFER — inspiration only; the monitoring gap is filled later by a hired specialist |

## 6. Secure-by-design principles and concrete implementation

### 6.1 First principles (verified)

- ✔ VERIFIED  CISA Secure by Design — take ownership of customer security outcomes; embrace radical transparency; lead from the top. cisa.gov/securebydesign.

- ✔ VERIFIED  NIST Privacy Framework v1.0 (16 Jan 2020) — Identify-P, Govern-P, Control-P, Communicate-P, Protect-P. nist.gov/privacy-framework. (A v1.1 is reported in progress; verify before citing v1.1.)

- ✔ VERIFIED  STRIDE threat modelling on a data-flow diagram with trust boundaries — Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege. Microsoft Learn · OWASP Threat Modeling.

- ✔ VERIFIED  Saltzer & Schroeder (1975) — least privilege, fail-safe defaults, complete mediation, economy of mechanism, open design, separation of privilege, least common mechanism, psychological acceptability. authoritative copy (UVA).

### 6.2 What the solo builder can do RIGHT NOW (client-side prototype, no real data)

- Enforce HTTPS/TLS + HSTS — free via GitHub Pages, Netlify, or Cloudflare Pages.

- Add Subresource Integrity (SRI) hashes to the Tabler Icons and jsPDF CDN tags so a tampered CDN file is rejected. MDN: SRI.

- Add a Content Security Policy to guard against cross-site scripting. MDN: CSP.

- Pin EXACT dependency versions (never "latest"); never put secrets in client code; do not store real personal data in localStorage in the prototype.

- Publish a security.txt and draw a STRIDE data-flow diagram of the intended full system.

### 6.3 What to build BEFORE the backend touches real data

Encryption in transit (TLS 1.2+/1.3) and at rest; secrets/key management via a cloud KMS or vault; RBAC + least privilege; authentication with MFA and strong password hashing (Argon2/bcrypt); input validation and output encoding; logging and monitoring — note that logs of a mental-health app are themselves special personal information under POPIA and must be protected to the same standard as the underlying health data; automated, encrypted, restore-tested backups; and a POPIA-aligned breach-notification procedure.

### 6.4 Free / low-cost tools (confirmed current)

| Purpose | Free / low-cost tools |
|---|---|
| Dependency scanning | npm audit · GitHub Dependabot · Snyk free tier · OWASP Dependency-Check |
| Secrets scanning | gitleaks · GitHub secret scanning |
| Static analysis (SAST) | Semgrep · GitHub CodeQL |
| Headers / TLS testing | MDN HTTP Observatory (developer.mozilla.org/en-US/observatory) · Qualys SSL Labs |

✔ VERIFIED  Tool set and current URLs confirmed 1 July 2026 (MDN HTTP Observatory replaced the sunset observatory.mozilla.org). MDN Observatory · SSL Labs.

### 6.5 POPIA data residency

✔ VERIFIED  All three major clouds have South African regions: AWS Africa (Cape Town) af-south-1 (April 2020), Azure South Africa North (Johannesburg) (May 2019), and Google Cloud Johannesburg africa-south1 (GA 31 January 2024). Hosting in-country sidesteps the POPIA s72 cross-border-transfer problem entirely, since s72 restricts transfers to countries without adequate protection. Source: Google Cloud Johannesburg launch.

## 7. AI-security vendor practices — what is worth borrowing

The critical relevance test. Because ManCaveSA deliberately keeps AI out of its safety-critical path, most enterprise AI-guardrail products solve a problem the platform has designed around, not into. The value is in learnable practices and free resources, not products the project cannot afford. The three vendors were assessed on that basis.

✔ VERIFIED  Two of the three have been acquired: CalypsoAI by F5 and Lakera by Check Point (both closed, late 2025). Fortra is an established cybersecurity company (formerly HelpSystems). Fortra.

### 7.1 Tiered relevance to ManCaveSA

- Tier 1 — genuinely worth adopting (data discipline). Fortra's core practices — data classification, least privilege, and data-loss-prevention thinking — map directly onto ManCaveSA's POPIA obligations and the operational/research/analytics split. This is the real prize and it is not AI-specific.

- Tier 2 — relevant ONLY for non-crisis AI features. If ManCaveSA later uses AI for content recommendation or queue-ordering, then guardrail, monitoring, and red-teaming practices apply — input/prompt filtering, output filtering for unsafe or leaking content, human-in-the-loop review, and adversarial testing. A solo builder can approximate these with the free, self-hostable LLM Guard and the OWASP Top 10 for LLM Applications rather than an enterprise product.

- Tier 3 — explicitly NOT relevant. Enterprise runtime AI-guardrail platforms solve the problem ManCaveSA has designed out by keeping AI away from the crisis path. Adopting them would be spending on a risk the architecture already removes.

### 7.2 Free resources worth using to self-educate

- ✔ VERIFIED  Lakera's Gandalf — a free prompt-injection education game. gandalf.lakera.ai.

- ✔ VERIFIED  OWASP Top 10 for LLM Applications (2025) — the reference threat list if any AI is ever added. genai.owasp.org.

- A published Lakera research paper on LLM/prompt-injection threats (arXiv, identifier reported ~2501.07927) — verify the identifier before citing.

## 8. System safety (distinct from cybersecurity)

System safety is about the safety of the system as it affects vulnerable human users — not just data protection. For a mental-health-adjacent platform on low-connectivity devices, this is as important as any cyber control.

Fail-safe design for the crisis pathway. The "I need help now" path must NOT depend on network, AI, login, or app state. Redundancy: multiple helplines, plus click-to-call AND a plainly displayed manually dialable number AND an SMS option for data-less users. Any AI may only order a human-reviewed queue — never make the rescue decision (fail-safe defaults and separation of privilege applied to safety). ⚠ INHERITED

Safety-engineering analogues (verified). IEC 61508 (functional safety); ISO 14971:2019 (risk management for medical devices — the strongest analogue for a clinical safety net; risk as probability × severity, with lifecycle risk control); and WCAG 2.x accessibility so the crisis path is usable by low-literacy, disabled, and low-end-device users. ✔ VERIFIED  Sources: ISO 14971:2019 · WCAG (W3C).

SADAG crisis contacts (confirmed live, but must be re-verified by phone before launch). Suicide Crisis Helpline 0800 567 567; SMS 31393; SADAG Mental Health Line 011 234 4837; 24-hour Substance Abuse line 0800 12 13 14. ● RE-VERIFY BEFORE LAUNCH  A stale number in a crisis path is a life-safety failure; re-verify by phone before launch and on a fixed recurring schedule. Source: sadag.org.

## 9. Sequencing — the executable roadmap

This is the most useful cut for both execution and for showing the institution a credible path. It separates what the solo builder does now, what is done at the funding milestone, and what is specialist-gated.

### Stage 0 — Now (no budget, no backend, solo-achievable)

- Harden the prototype: HTTPS + HSTS on a free host, SRI on both CDN tags, a Content Security Policy, exact pinned versions

- Purge any real data from localStorage; publish a security.txt

- Draw a STRIDE data-flow diagram of the intended full system

- Adopt CIS IG1 (56 safeguards) as the working checklist and NIST CSF 2.0 as the governance spine; add the NIST Privacy Framework for privacy-by-design

- Build the offline, login-free crisis card FIRST — and re-verify SADAG numbers by phone

- Adopt Fortra-style data classification and least-privilege discipline; run free scanners (Dependabot, Semgrep/CodeQL, gitleaks, MDN Observatory, SSL Labs)

### Stage 1 — Before real data / at funding (mandatory, not optional)

- Choose an in-country cloud region (AWS af-south-1, Google africa-south1, or Azure SA North) to sidestep POPIA s72

- Implement KMS, RBAC, MFA, Argon2/bcrypt hashing, encrypted + restore-tested backups, and a POPIA breach-notification procedure

- Design to the Israeli-style HIGH tier and target OWASP ASVS Level 2

- Register an Information Officer with the Information Regulator

- Engage attorney + REC on the health-data + minors lawful basis and mature-minor consent

### Stage 2 — Specialist-gated (hire when funded — do NOT claim as done)

- Penetration testing (CIS Control 18 / ASVS Level 2 verification)

- Mature monitoring (CIS Control 13; SIEM/IDS)

- Independent clinical-safety sign-off of the crisis pathway (ISO 14971-style hazard analysis)

- Resolve duty-to-warn / mandatory-reporting obligations with REC + clinician before crisis features go live

Thresholds that change the plan: any real user data → in-country residency + encryption + breach procedure become mandatory; any AI placed in the crisis path → must be demoted to queue-ordering only; adding users under 16 → additional POPIA consent controls; going mobile-native → adopt OWASP Mobile Top 10 2024 + MASVS as the checklist.

## 10. Questions for each outside professional

Rather than fake specialist calls, these are the specific questions to bring to each expert — what turns an open-ended engagement into an efficient, credible one, and shows the institution the project knows where its own competence ends.

### For the POPIA attorney

- Does ManCaveSA fall outside the 6 March 2026 health-information regulations (likely yes as a wellness app — confirm)?

- Lawful basis for processing 16–17-year-olds' health/crisis data — guardian consent vs mature-minor self-consent?

- Cross-border transfer position under s72 if any data is ever hosted outside SA?

- Retention period for crisis records?

### For the university Research Ethics Committee

- Position on mature-minor self-consent for 16–17-year-olds in this context?

- Acceptable false-negative rate at the lowest crisis tier (an ethics question, not a technical one)?

- Liability model when software pre-triage mis-sorts?

### For the clinicians

- Sign-off on every crisis threshold, calibrated on local data?

- Human-in-the-loop queue mechanics (who reviews, within what window)?

- Duty-to-warn interaction with a Tier-1 crisis flag?

### For the security professional

- Encryption at rest/in transit + key management for the crisis-data store?

- Access-control model / least privilege; penetration test against ASVS Level 2?

- Confirm the client-side prototype holds no real data; specify the production backend security?

- Dependency audit + which assets to self-host; monitoring (SIEM/IDS) design?

## 11. Caveats and verification status

- This is a plan, not an audit. It demonstrates competence and care; it is not a security professional's sign-off. Penetration testing, 24/7 monitoring, and clinical sign-off are specialist-gated and must not be represented to the university as already achieved.

- Verified facts carry a link and a date (1 July 2026). Framework versions change — re-verify NIST CSF 2.0, CIS v8.1, OWASP Top 10:2025, and ASVS 5.0.0 before reliance on any specific figure.

- Corrections made in this version: CIS is v8.1 (not v8); OWASP Top 10 is the 2025 edition (not 2021); OWASP ASVS is 5.0.0 (not 4.0.3). These were caught in the verification pass and corrected here.

- Risk-register content is inherited from the project's own prior verified POPIA and triage documents; it is sound but was not re-confirmed line-by-line this turn.

- SADAG numbers are the single highest-risk item — re-verify by phone before launch and on schedule.

- Israeli practices are borrowed principles only and impose no legal obligation on a South African product; POPIA is the governing law, and any POPIA interpretation should be confirmed with a South African privacy attorney or the Information Regulator.

- Not fetched line-by-line this turn: the NIST Privacy Framework v1.1 status, the exact OWASP Top 10:2025 prevalence percentages, the MASVS exact version string, and the Lakera arXiv identifier — confirm these against their primary sources before quoting specifics.
