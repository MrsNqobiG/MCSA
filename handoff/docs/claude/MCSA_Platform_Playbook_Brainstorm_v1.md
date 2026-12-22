# Brainstorm: MCSA as the "Android" of SA health software, plus consented note-sharing between pros (v1, 3 Oct 2026)

**Operator (3 Oct):**
- "Do what the development of Android OS did and kinda standardise software development in the space across devices."
- "I have every intention of dominating the medical information and communications technology space… we need a game plan that already affects the build."
- "Maybe pros can choose to compare notes with the patient's consent… make that an easy thing to do… ethically and legally."

## Limitations first
- **This is a brainstorm: ideas plus verified anchors, not decisions.** Nothing here changes the build until you choose.
- **Facts about Android, FHIR, OpenHIE, India's ABDM and SA law come from the sources listed.** Points marked *(well known; not fetched)* weren't re-checked this session.
- **Not legal advice.** Note-sharing touches the NHA, the Mental Health Care Act, POPIA and HPCSA ethics ⟦LAWYER⟧.
- **Confidence:** high on the quoted law and standards; medium on the platform play; low on how fast any of it can happen.

---

## 1. What Android actually did, and the MCSA version
Android's model, roughly *(well known; not fetched)*:
1. an **open-source core** anyone can use;
2. a **compatibility test suite** that defines "real Android";
3. a **proprietary services layer** (Play, accounts, maps), where Google earns;
4. an **app ecosystem**;
5. **many device makers**.

| Android layer | MCSA "Open Health" version | Why it wins |
|---|---|---|
| **Open core** | An **MCSA Health Kit**: SA community-mental-health data profiles (FHIR-shaped), an offline-first sync pattern, the crisis-card pattern, 5-language packs, accessibility components | Others build on our shapes. Every app using them speaks our language |
| **Compatibility suite** | **"MCSA Compatible" conformance tests** that grow out of our audits: crisis path within 3 taps, two queues, store isolation, consent enforced, accessibility | SA's National Digital Health Strategy already asks to "implement HNSF conformance testing as a minimum for all health information systems". We'd be **conformance-ready from day one** |
| **Services layer (where we earn)** | **Consent manager, verified pro registry (HPCSA-checked), verified services directory, referral network, identity, intelligence** | Hard to copy: they need trust, verification work and a network |
| **App ecosystem** | A **SMART-on-FHIR-style launch**, so third-party apps (clinic systems, NGO tools, community-health-worker apps) plug in | In the US, the 21st Century Cures Act and the ONC rule made SMART/HL7 the standard API, enabling "a competitive app marketplace built on consistent, open standards" (SMART Health IT) |
| **Devices** | Low-end Android phones, pro laptops, clinic tablets, community-health-worker devices; **SMS or USSD for discovery only** (the locked WhatsApp no-linkage rule applies) | "Works on any device" is the low-data niche turned into a platform |

**Other models to learn from:**
- **OpenHIE**, a standards-based framework with a client registry, facility registry, health worker registry, shared health record and interoperability layer.
- **India's ABDM**, a national consent-manager network: "records stay at the originating facility and are shared only when the patient consents"; over 866M health IDs as of Mar 2026 (Caladrius; a secondary source).

### ⚠ Dominate the right way
- **The EU fined Google about €4.1B over Android practices**, confirmed by the EU's top court in 2026. The practices:
  - tying Play to pre-installed Google apps;
  - paying for exclusivity;
  - blocking modified "forked" versions of Android (Trending Topics; CNBC headline, 2 Jul 2026).
- **SA has its own competition law** *(Competition Act; well known; not fetched)*.
- **Lesson:** win by being **open, best and trusted**, not by locking people in:
  - allow forks;
  - give real data portability;
  - never make the crisis path or a man's data a bargaining chip.

---

## 2. "Compare notes with the patient's consent": the Care Circle idea

### The law it must fit (verified)
| Source | Quote | What it means |
|---|---|---|
| **NHA s14(1)** | "All information concerning a user, including information relating to his or her health status, treatment or stay in a health establishment, is confidential." | Default: no sharing |
| **NHA s14(2)** | Disclosure is allowed when "the user consents to that disclosure **in writing**", a court order or law requires it, or non-disclosure is a serious public-health threat | **Written consent** is the main route. Whether an e-consent counts as "in writing" ⟦LAWYER⟧ (ECTA) |
| **NHA s15(1)** | A provider "may disclose… to any other… health care provider… as is necessary for any legitimate purpose within the ordinary course and scope of his or her duties where such access or disclosure is **in the interests of the user**" | Pros already **may** share for his care, but only what's necessary and in his interest. We make it consent-led anyway, the higher bar |
| **NHA s16(1)** | Providers may examine records for treatment "with the **authorisation of the user**"; for research, with the user, the head of the establishment and the ethics committee | Matches per-pro grants |
| **Mental Health Care Act s13** | "A person or health establishment may not disclose any information which a mental health care user is entitled to keep confidential" | Mental-health notes get the **strictest** default |
| **POPIA s26–27** | Health is special personal information; consent is a lawful route | A specific, informed, revocable consent per share |
| **HPCSA** | Rules on confidentiality and no referral commission (Naidoo 2015) | **No payment for referrals** inside the circle |

### How it would work (design brainstorm)
1. **The man builds his Care Circle:** he invites his GP, psychologist or social worker, each verified by us (HPCSA/SACSSP).
2. **Granular, time-bound, revocable grants:** *"Dr X may see my medication list and safety plan for 90 days."* Modelled like the **FHIR Consent resource**, which has "a base policy… either permit or deny, followed by a listing of exceptions": recipients, actions, purposes, periods and data types (FHIR R5).
3. **Data stays where it was written** (the ABDM pattern). The receiving pro sees a **shared view**, not a copy, unless the man allows a copy.
4. **The sending pro chooses what to share** (only what's necessary), and the man **previews exactly what will be shared** before approving.
5. **Private notes stay private:** a "personal process notes" category is never shareable (my design suggestion).
6. **The man sees every view** in "who has seen my record" (P16 C7, POPIA s23), and can **revoke with one tap**, effective at once.
7. **Emergencies:** no automatic sharing in a crisis. The crisis path stays human; any legally required disclosure is a human decision under the law (NHA s14(2), MHCA s13).
8. **Making it easy:**
   - a QR code at the clinic, or "Share with my GP" in the app;
   - plain-language, multilingual consent screens with read-aloud;
   - a consent receipt sent to the man;
   - expiry reminders;
   - pros get a single "shared with me" inbox.
9. **Making ourselves do it right:**
   - one **consent decision engine** that every read must pass, deny by default;
   - tests proving no read bypasses it;
   - audit entries for every grant, view and revocation.

---

## 3. What changes in the build now (game plan)
None of these needs a new dependency.
1. **FHIR-shaped domain model** for pro records (already the P16 C10 direction): `Patient` (pseudonymous), `Consent`, `Encounter`, `Observation`, `CarePlan`, `ServiceRequest` (referral), and `HealthcareService` / `Organization` / `Practitioner` (the directory and the pro registry).
2. **Upgrade consents from purposes to grants.** Today the build has purpose switches (`crisis_features`, `research`, …). Add **per-recipient, per-data-type, time-bound grants**: the Care Circle data model.
3. **One consent decision engine** that all clinical reads go through. This also delivers privilege lesson #1 (relationship-based access).
4. **API-first:** the app uses only documented internal APIs, so publishing them later costs nothing.
5. **Pseudonymous IDs only.** Never use SA ID numbers to link with other systems without the Information Regulator's prior authorisation (POPIA s57(1)(a); intelligence strategy §8a).
6. **Package our audits** as the start of an "MCSA Compatible" conformance suite.
7. **Keep the directory and pro registry in standard shapes,** so they can become shared national resources later.

## 4. Questions to brainstorm with you
1. **Open-source:** would you open-source the non-secret core (the Health Kit), the way Android did, and earn from the services layer?
2. **First Care Circle use case:** a GP plus a psychologist for the same man? A social worker plus a grootman coordinator? Something else?
3. **What's shareable by default:** summaries only, or full notes if the man agrees? And should "private process notes" be locked for good?
4. **Partners in the alliance** (the "Open Handset Alliance" equivalent): who would you want? E.g. CPUT, SADAG, SAMA, NGOs, a medical scheme.

## Sources
- National Health Act s14–16 (SAFLII): https://www.saflii.org/za/legis/consol_act/nha2003147/
- Mental Health Care Act s13: https://www.justice.gov.za/legislation/acts/2002-017_mentalhealthcare.pdf
- FHIR R5 Consent: https://www.hl7.org/fhir/consent.html
- SMART Health IT, 21st Century Cures: https://smarthealthit.org/21st-century-cures-act/
- OpenHIE framework: https://ohie.org/framework/
- ABDM explainer (Caladrius; secondary): https://caladriushealth.ai/what-is-abdm/
- Google Android EU fine (Trending Topics): https://www.trendingtopics.eu/european-court-confirms-massive-e4-1b-penalty-for-googles-android-practices/ ; CNBC headline (2 Jul 2026): https://www.cnbc.com/2026/07/02/alphabet-google-android-eu-antitrust-fine-4-1-billion-euro-appeal.html
- National Digital Health Strategy 2019–2024: https://knowledgehub.health.gov.za/system/files/elibdownloads/2023-04/national-digital-strategy-for-south-africa-2019-2024-b.pdf
- Naidoo (2015), HPCSA perverse incentives: https://scielo.org.za/scielo.php?script=sci_arttext&pid=S0011-85162015000400010
- Project docs: Pro spec P16, Staff privilege lessons, Intelligence strategy, decisions record
