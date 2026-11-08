# MCSA long-term vision: an intelligence platform for health (v1, 3 Oct 2026)

**Operator's vision (3 Oct):** "Long term, I want MCSA's software to basically function as the Bloomberg Terminal meets Meta/Google data/insights base for the medical industry… are there already these systems in place, how do we tackle this with our current app as the tip of our arrow, and how do we carve out our niche?"

## Limitations first
1. **This is strategy, mostly judgment.** Facts about other companies come from their own sites, Wikipedia or trade press, as cited. **Market sizes and revenue for an SA health-intelligence market were not found, and none are invented here.**
2. **Not legal advice.** POPIA, NHA and ethics points need the lawyer and a research ethics committee before any data product exists.
3. **⚠ The "Meta/Google" half of the vision clashes with three things already decided.** See §2. That's a decision for you, not something I'll quietly smooth over.
4. **Confidence:**
   - **High** on what the cited players are and do.
   - **Medium** on the niche and sequencing.
   - **Low** on timelines; MCSA has no users yet.

---

## 1. Do these systems already exist? Yes, abroad and at a much bigger scale.

| Player | What it is (verified) | What it tells us |
|---|---|---|
| **Epic Cosmos** (US) | An anonymised research dataset from Epic's health-record software: "277 million patients across 1,591 hospitals" (Becker's, Nov 2024) | Data scale comes from **owning the system of record** that clinicians use every day |
| **Truveta** (US, founded 2020) | "Owned and governed by 30 U.S. health systems"; de-identified health-record data on **120M+** patients; customers include Pfizer and Boston Scientific (Wikipedia) | **The data contributors own and govern it.** Trust is built into the structure |
| **Komodo Health** (US) | "Healthcare Map": "1 trillion+ linked records… 330 million+ de-identified patients… 60+ sources refreshed daily"; sells to pharma, finance, providers and payers (Komodo) | Linked claims data plus analytics, sold as subscriptions. Closest to "Bloomberg for healthcare" |
| **Definitive Healthcare** (US, Nasdaq: DH) | Subscriptions with "data on healthcare organizations, providers, services… claims"; founded 2011; IPO 2021, raising about $420M (Wikipedia) | **Reference data on who provides care, where**, is a business in itself |
| **Bloomberg** | Has a health-care offering for pharma and biotech companies (Bloomberg Professional). **Seen only from its page title in search results; the page wasn't read** | The terminal model is finance-first; health is an add-on there |
| **Discovery Health Insights** (SA) | Analyses of "close on four million Discovery Health Administered Medical Scheme members' clinical health records", including a 13-year mental-health trend series and PHQ-9 outcome reporting | The strongest SA health dataset, but **only medical-scheme members** |
| **DHIS2** (SA public sector) | The national routine health information system. Peer-reviewed work examines its data quality in South Africa (SAJIM study, Eastern Cape 2017–2020) | Facility-level aggregates; quality is a known issue |

**The gap none of them fill:** men **before** they reach a clinic or a medical scheme. That means unemployed, uninsured, township and rural men on prepaid data, and how they look for help, in their own languages. Discovery sees about 4 million scheme members. DHIS2 sees facility visits. **Nobody systematically sees the help-seeking path of the men the health system never reaches.** That is MCSA's niche.

---

## 2. ⚠ The clash to resolve first: "Meta/Google" versus our locked principles
**The Meta/Google model:** collect behavioural data at scale, profile people, and sell targeting or insights to third parties. MCSA already has decisions that block this:
- **"User data never sold"** is one of three fixed non-negotiables (Revenue Strategy §5; Business Audit), and it's stated in the TIA form ("User data is never sold").
- **The legal reasons in our own Revenue Strategy:**
  - POPIA **s26**: health is special personal information.
  - **s15**: data collected to help someone, then sold, is incompatible further processing.
  - The **FTC BetterHelp** case: the nature of the service made ordinary data health data.
  - Small groups make re-identification easier.
- **De-identification is a high bar.** POPIA defines "de-identify" as deleting anything that "can be linked by a reasonably foreseeable method to other information that identifies the data subject". Swales (2021) notes that health research usually stays inside POPIA, because organisations keep linkage files: that's **pseudonymisation**, not de-identification.

**My recommendation:** keep the **"Bloomberg Terminal"** half and **drop the ad-tech half**:
- sell **intelligence**, never people;
- **aggregate** insight, never individual profiles;
- the men's consent and benefit stay first.

This is also the strongest commercial position. Every competitor whose model touches user data carries the risk that ended Crisis Text Line (Revenue Strategy §5). **This needs your explicit decision** (§7).

---

## 3. What a "Bloomberg Terminal for SA mental-health access" would actually contain
A terminal is valuable because of **unique, timely, trusted data, plus tools, plus a network**. MCSA's version:

| Layer | Bloomberg analogue | MCSA content | Legal footing |
|---|---|---|---|
| **1. Reference data** | Securities master data | **The verified services directory:** every mental-health, GBV and social service, with human-dialled numbers, languages, cost, hours and walk-in rules. Federated from SADAG lists and HealthSites, verified on a rotating weekly slice (already decided) | Mostly organisational information, not health information about people |
| **2. Live supply data** | Prices and quotes | **Capacity and access:** which pros and services have slots, waiting times, languages, no-show rates. Comes from the pro practice tools (P15/P16), **with the practices' consent** | Business and operational data, under contract with the practices |
| **3. Demand signals** | Market flows | **De-identified, aggregated** trends: help-seeking by province, language and topic; time-to-human; referral completion. With **minimum cell sizes** and noise added for small groups | Only with the research or cohort consent the man gives (the `research` consent switch already exists in the build), plus lawyer and ethics sign-off |
| **4. Outcomes research** | Research and analytics | **Consented cohorts**, ethics-approved. "State of South African Men" studies; validated measures only where clinically governed | POPIA s27 research route + research ethics committee approval ⟦LAWYER⟧ |
| **5. The network** | Bloomberg chat (the real lock-in) | **The verified professional referral network:** pros, NGOs, helplines and grootman coordinators referring to each other through MCSA | Referral data stays in the clinical store; only aggregates leave |
| **6. Terminal tools** | Screens and analytics | Dashboards for health departments, NHI planners, medical schemes, employers and NGOs: capacity gaps, demand hot-spots, language gaps, referral leakage | Aggregates only |

**Buyers:**
- the Department of Health and provinces (the NHI Act was signed **15 May 2024** but isn't in force yet; it takes effect by proclamation);
- medical schemes and administrators;
- employers (already the B2B base);
- NGOs and funders;
- researchers.

**Not advertisers.**

---

## 4. The niche, in one line
> **"The intelligence layer for how South African men find mental-health help: from community to clinic, in every language, on any phone."**

**Why we can own it** (each a moat others don't have):
1. **Access to the hard-to-reach.** Built for men outside schemes, low-data and offline, in five languages. Discovery and DHIS2 structurally can't see them.
2. **A verified directory with a verification cadence** (decided). Its value is "federation and verification cadence, not record ownership". Directories go stale, and keeping one verified is hard to copy.
3. **Human-gated referral outcomes.** Time-to-human and referral completion are measured end to end. That's data nobody else holds.
4. **Trust architecture already built:** separate stores, de-identification at capture, an audit chain, and now pseudonymised audit events. A buyer's procurement team will ask about exactly this.
5. **The professional network** grows as pros use MCSA's practice tools (P15/P16): every connected practice adds supply data **and** referral reach.

**Where it can grow later:** other men's health areas (substance use, cardiovascular risk with clinical governance), then other SADC countries. Each needs its own legal and ethics groundwork.

---

## 5. The current app as the tip of the arrow: the sequence
Each stage pays for the next, and **none sells individual data**.

| Stage | What | Proof point that unlocks the next | Status |
|---|---|---|---|
| **0. Now** | Community app + human-gated crisis referral + verified directory (TIA/MedTech) | Pilot: men on low-end phones reach a human; directory accuracy rate | In build (TRL 4) |
| **1. Pro tools** | Practice CRM, telehealth, records (pro spec P1–P23) | Pros use it weekly; supply data flows under contract | Specified (1/28 units) |
| **2. Referral network** | Pros, NGOs and helplines refer through MCSA | Referral completion rate; network growth | Design |
| **3. First intelligence product** | **Sponsor dashboards** (aggregate, own-cohort, crisis-excluded), already in the Revenue Strategy §3.6 | 1–2 paying B2B pilots | Strategy exists |
| **4. Public-good data** | Annual "State of SA Men" report; open directory data; academic partnerships (CPUT) | Citations, grants, government interest | Not started |
| **5. Terminal** | Subscription dashboards for health departments, schemes and NGOs: capacity, demand and gap analytics | Recurring contracts | Long term |
| **6. Research platform** | Consented, ethics-approved cohorts, with access governed like Truveta's (contributors govern) | Ethics approvals; peer-reviewed outputs | Long term |

---

## 6. What to build into the app now, so the future isn't blocked (cheap, low-risk)
1. **A data dictionary and event taxonomy:** every field gets a purpose, lawful basis, sensitivity and retention. That's backend spec **B12**; extend it with "may this ever leave as an aggregate? yes/no".
2. **Standards-shaped records:** pro records shaped like FHIR (pro spec P16 C10); **ICD-10 diagnosis coding**, the SA national standard and **required on all medical-scheme claims since July 2005** (§8); alignment with the **Health Normative Standards Framework (HNSF)**; and a published directory schema. Interoperability is what lets a terminal plug into the health system later.
3. **Consent that scales:** separate, revocable consents for "help me", "research" and "sponsor reporting" (the build already separates `crisis_features` and `research`). Never bundled.
4. **Aggregation guardrails in code:** minimum cell size, suppression of small counts, and noise for small groups. Tested, and signed off by the lawyer and ethics committee before any external report.
5. **Provenance and lineage** on every table (already on 21 of 29 tables; finish it), so every number in a future dashboard can be traced to its source.
6. **Directory as a product:** verification dates, a source for every field, and a "did this help?" signal (already decided).

---

## 7. Governance: how to make this trusted, not creepy
- **A separate entity or data trust** for the intelligence business, firewalled from the community app. This mirrors the "two-entity roadmap" already decided for the clinic vision.
- **Governance with real teeth:** an independent ethics and data board with **men's representatives** (Truveta's lesson: contributors govern), a research ethics committee for every study, and published **transparency reports** on what data products exist, who bought them and what they saw.
- **Red lines written into the constitution:**
  - no individual-level data leaves;
  - no advertising;
  - no profiling for insurance pricing or employment decisions;
  - crisis data is never used commercially.

---

## 8. Adapting it to the rules, regulations and needs of the medical industry
*(Operator, 3 Oct: "how would it need to be adapted to meet the rules, regulations and needs of the medical industry?")*

### 8a. The rules, and what each one forces us to design (SA)
| Rule (verified source) | What it says (quoted or summarised from source) | Adaptation for the intelligence platform |
|---|---|---|
| **POPIA s26–27** (special personal information) | Health is special personal information; processing needs an authorisation such as consent or the research exception (Revenue Strategy §5; pro spec P16) | **Separate consents** for help, research and sponsor reporting; research use only under s27 conditions, with ethics approval ⟦LAWYER⟧ |
| **POPIA s15** | Further processing must be compatible with the purpose of collection | Every data product must trace back to a purpose the man agreed to. The dictionary field "may this ever leave as an aggregate?" (§6.1) enforces it |
| **POPIA "de-identify" definition** (via Swales 2021) | Delete anything that "can be linked by a reasonably foreseeable method to other information that identifies the data subject" | Treat our analytics as **pseudonymised, so still inside POPIA**, unless proven otherwise. Minimum cell sizes and noise for small groups; re-identification testing before release |
| **POPIA s57(1)** (prior authorisation) | Prior authorisation from the Regulator before: (a) processing **unique identifiers** "for a purpose other than the one … intended at collection … with the aim of linking the information together with information processed by other responsible parties"; (d) transferring **special personal information** to "a third party in a foreign country that does not provide an adequate level of protection" | **Never use SA ID numbers** (collected for consultations) to link with scheme, NHI or other datasets without the Regulator's prior authorisation. **No offshore buyers or processors** for health data without an adequacy check or prior authorisation |
| **POPIA Health Information Regulations** (finalised 12 Mar 2026; Bowmans) | Apply to "insurance companies, medical schemes, medical scheme administrators, managed healthcare organisations… employers" | These are **our buyers**. Products must let them comply: aggregate-only outputs, written s21 operator terms, and a clear role for each party ⟦LAWYER⟧ |
| **National Health Act s13–17** (pro spec P16) | Records must be kept; access controlled; offences for unauthorised access, copying, linking identity to record | The intelligence layer **never touches identifiable records**; aggregates are computed inside the clinical store and only aggregates leave |
| **Mental Health Care Act 17 of 2002, s13** | "A person or health establishment may not disclose any information which a mental health care user is entitled to keep confidential". The exception is only for the head of a department or establishment, where failure to disclose "would seriously prejudice the health" of the user or others | **No individual-level mental-health information to any buyer, ever.** That fits the red lines in §7 |
| **NHA s72: National Health Research Ethics Council** | "A statutory body established in terms of Section 72"; registers and audits research ethics committees and sets guidelines (NHREC) | Every study or cohort goes through a **registered research ethics committee**, following the national ethics guidelines. Budget the time for it |
| **ICD-10 coding standard** (CMS/NDoH, v3, Mar 2009) | "Adopted… in 1996 as the national standard", implemented July 2005; providers must code diagnoses "on all claims submitted to a medical scheme" | Pro records use **ICD-10**, so data lines up with scheme and health-system data |
| **National Digital Health Strategy 2019–2024** | The HNSF "provides a substantial architecture and framework for digital health interoperability"; "Implement HNSF conformance testing as a minimum for all health information systems"; the patient registry (HPRS) "uses the national identity number as a unique identifier" | Design for **HNSF conformance** and future NHI exchange. **Note:** that strategy doesn't name FHIR; FHIR-shaped is our choice. Any link to HPRS IDs hits POPIA s57(1)(a) |
| **HPCSA ethical rules on perverse incentives** (Naidoo 2015, summarising HPCSA) | "Practitioners shall not accept commission or any financial gain … in return for recommending or referring patients"; a financial interest in a place they refer to must be declared and approved, and discussed with the patient | **The referral network can never pay or charge per referral.** Revenue comes from tool subscriptions and institutional contracts. Pros with a stake in MCSA (consultants, advisors) must **declare it** ⟦LAWYER⟧ |
| **SAHPRA MD08-2025/2026** (in our brief) | AI "intended to drive or influence clinical decisions directly" is likely Class C or D software as a medical device (SaMD) | Keep the terminal at **population and planning level**, not individual clinical decision support. Anything that scores individual patients needs a regulatory opinion first |
| **SAHPRA pharmacovigilance** (post-marketing adverse-reaction reporting guideline exists, SAHPRA) | Medicine sponsors have adverse-reaction reporting duties | **Don't sell to pharma at first.** Pharma clients bring safety-reporting duties and reputational risk. Revisit only with a lawyer and the ethics board ⟦LAWYER⟧ |

### 8b. What the medical industry needs from a data platform (judgment), and how we meet it
| Stakeholder | What they need | How MCSA adapts |
|---|---|---|
| **Clinicians and practices** | Tools that save time; nothing that adds admin; confidentiality; no ethics risk | Practice tools first (stage 1); the intelligence layer is invisible to the patient relationship; clear consent screens; no referral payments |
| **Medical schemes and administrators** | ICD-10-coded, claims-compatible, actuarial-grade aggregates; compliance with the Health Information Regulations | ICD-10 coding; documented methods; aggregate-only outputs; operator agreements |
| **Department of Health, provinces, NHI** | HNSF conformance; DHIS2-compatible indicators; equity by district and language; sovereignty (data kept in SA) | Indicator definitions mapped to DHIS2 where possible; in-country hosting; open directory data as a public good |
| **Employers** (already the B2B base) | Workforce wellbeing trends **without** seeing individuals | Own-cohort, crisis-excluded aggregates with minimum cell sizes (Revenue Strategy §3.6) |
| **Researchers and universities** | Ethics-approved, well-documented, reproducible data; publication rights | Consented cohorts, data dictionary, lineage, approval from a registered ethics committee; academic partnership through CPUT |
| **NGOs and helplines** (SADAG, LifeLine) | Referral feedback; capacity insight; credit for their work | Two-way referral data sharing under agreement; co-branded reports |

### 8c. The trust and compliance programme the industry will expect (judgment; standards are commonly requested in procurement, not verified as legally required)
- **Information security certification** (ISO/IEC 27001, with ISO/IEC 27701 for privacy), with SOC 2-style evidence for international buyers.
- **AI governance** (ISO/IEC 42001, which is in our benchmark register), once AI touches records.
- **Data-quality standards** (ISO 8000 / ISO/IEC 25012, in the register) for every published indicator.
- **Published methods and limits** for each product (what the numbers can't tell you).
- **An Information Officer** registered with the Information Regulator, a POPIA impact assessment per data product, and an annual transparency report.
- **An independent ethics and data board** with men's representatives (§7).

## 9. Decisions for you
1. **Do you accept "Bloomberg-style intelligence, without the ad-tech"** as the vision? That keeps "user data never sold" and the other non-negotiables intact.
2. **Should a separate entity or data trust** hold the future intelligence business?
3. **Should the first intelligence product be sponsor dashboards** (Revenue Strategy §3.6), or the public "State of SA Men" report?
4. **Should I fold §6 (future-proofing items 1–6) into backend spec B12** now?
5. **Pharma:** keep pharma out as a buyer until there's legal and ethics review (§8a), yes or no?

## Sources
- POPIA s57: https://popia.co.za/section-57-processing-subject-to-prior-authorisation/
- NHREC (NHA s72): https://www.health.gov.za/nhrec-home/
- Mental Health Care Act 17 of 2002: https://www.justice.gov.za/legislation/acts/2002-017_mentalhealthcare.pdf
- SA ICD-10 Coding Standards v3 (CMS, 2009): https://www.medicalschemes.com/files/ICD10%20Codings/SA_ICD-10_Coding_Standards_V3_200903.pdf
- National Digital Health Strategy 2019–2024: https://knowledgehub.health.gov.za/system/files/elibdownloads/2023-04/national-digital-strategy-for-south-africa-2019-2024-b.pdf
- Naidoo (2015), Avoiding perverse incentives (SADJ): https://scielo.org.za/scielo.php?script=sci_arttext&pid=S0011-85162015000400010
- SAHPRA health products vigilance: https://www.sahpra.org.za/health-products-vigilance/
- Epic Cosmos (Becker's, Nov 2024): https://www.beckershospitalreview.com/healthcare-information-technology/ehrs/277-million-patients-data-drives-epics-research-findings/
- Truveta (Wikipedia): https://en.wikipedia.org/wiki/Truveta
- Komodo Healthcare Map: https://www.komodohealth.com/product/healthcare-map/
- Definitive Healthcare (Wikipedia): https://en.wikipedia.org/wiki/Definitive_Healthcare
- Bloomberg Professional, pharma and biotech: https://www.bloomberg.com/professional/solution/health-care/
- Discovery Health Insights: https://www.discovery.co.za/corporate/health-insights
- DHIS2 data quality in SA (SAJIM): https://sajim.co.za/index.php/sajim/article/view/1903/3042
- POPIA Health Information Regulations (Bowmans; finalised 12 Mar 2026): https://bowmanslaw.com/insights/south-africa-popia-health-information-regulations-cross-the-finish-line/
- Swales (2021), POPIA and de-identification (SAJS): https://scielo.org.za/scielo.php?script=sci_arttext&pid=S0038-23532021000400008
- NHI Act, 2023 (Wikipedia): https://en.wikipedia.org/wiki/National_Health_Insurance_Act,_2023
- Project docs: `MCSA-Revenue-Strategy.docx` (§3.6, §5), `MCSA-Business-Audit.docx`, `MCSA_Competition_Audit_v1.md` (K, L), Pro spec P16, Backend spec B12, decisions record
