<!-- Converted from docs/MCSA_Data-Lifecycle.docx by tools/convert-docs.mjs. The source .docx is authoritative; this file exists so build loops can grep and cite it. -->

ManCaveSA

The Data Lifecycle

Every kind of data, followed from the moment it is collected to where it finally rests — and every security control it meets along the way.

Companion to the data-governance document. Grounded in the four-store architecture and POPIA analysis; specialist-gated controls are flagged, not certified.

### How to read this

Each data type below is followed through the same six stages, so the security story is consistent and nothing is skipped:

- 1 Collection — where and how the byte enters, and consent at that moment.

- 2 Transit — how it travels from the phone to the server.

- 3 Processing — what happens to it in flight (de-identification, routing, tagging).

- 4 Storage — which of the four stores it lands in, and how it's protected at rest.

- 5 Access — who (or what) can read it, and under what control.

- 6 Retention / deletion — how long it lives and how it leaves.

The four stores (VERIFIED). Everything routes into one of four separate stores: the identified operational store (accounts, profiles — the only place real identity lives), the clinical store (mood, crisis — the most protected), the de-identified analytics store (usage, de-identified at capture, outside POPIA), and the append-only audit log (security events — which never contains health data). The governing rule: de-identify at capture, because genuinely de-identified data falls outside POPIA (s1, s6).

Sensitivity tiers used below: 🔴 special/children's data · 🟠 personal data · 🟢 de-identified/low-risk.

■ VERIFIED — from our data-governance document

Honesty note: the store architecture, tiers, and POPIA hooks are from our data-governance document. The specific transit/at-rest mechanisms (TLS versions, cipher choices) are the recommended security baseline — they must be validated by an independent security auditor and penetration test before launch. Where a control is baseline-recommendation rather than verified-in-doc, it is marked.

## Data type 1 · Account & identity data

What it is: handle, whatever real identifier the sign-in needs, age, optional contact. Sensitivity: 🟠 personal (🔴 if age <18 is captured). POPIA hooks: s11, s13, s10, s34/s35 (VERIFIED, governance §5.3).

| 1 | Collection | Captured at onboarding, minimised deliberately (progressive profiling) to reduce abandonment by low-data users and satisfy minimality (s10). Age-gating here triggers competent-person consent for under-18s. Optional fields deferred. |
|---|---|---|
| 2 | Transit | Sent phone→server over TLS 1.3 (recommended baseline). Credentials never travel or persist in plaintext. |
| 3 | Processing | The handle→real-identity link is formed here and kept only in the operational store. Nothing about identity is copied into analytics. |
| 4 | Storage | Lands in the identified operational store — the only store that holds real identity. Field-level encryption at rest; separate key management (baseline). |
| 5 | Access | Deny-by-default RBAC; MFA on any privileged/admin role. No credentials in client code. |
| 6 | Retention | Kept only as long as the account is active (s13). Data-subject rights — access (s23), correction/deletion (s24), withdraw consent (s11) — operate against this store; deletion must genuinely remove the identity link. |

■ JUDGMENT — design reasoning

## Data type 2 · Avatar, aspiration & profile choices

What it is: enumerated choices — figure, accent colour, mask, chosen aspiration token. Sensitivity: 🟢–🟠 low. (Aspiration is treated as consented personal data, not free data — VERIFIED.)

| 1 | Collection | Selected on-device from fixed sets. No free text, so no unbounded PII and no image is ever uploaded — only the 'recipe' of choices. |
|---|---|---|
| 2 | Transit | Small enumerated values sync over TLS when the phone has a connection; queue offline until then. |
| 3 | Processing | Validated against the allowed enumerations on input (defends against injection). The aspiration value also seeds rules-based content matching — a declared, not inferred, signal. |
| 4 | Storage | Stored with the profile in the operational store; ordinary encryption at rest — nothing special-category here. |
| 5 | Access | Readable by the app to render the profile; not sensitive, so standard access. |
| 6 | Retention | Lives with the profile; editable and deletable by the man at will. |

## Data type 3 · Consent records

What it is: per-purpose opt-in state (app functionality, crisis features, research, any future marketing). Sensitivity: 🟠 personal, but load-bearing — it governs everything else. POPIA: s11, s17–18; the responsible party bears the burden of proving consent (VERIFIED).

| 1 | Collection | Captured as a first-class step, plain-language, purpose-by-purpose — never one bundled 'I agree' (the Crisis Text Line defect). Crisis help is never gated behind consent. |
|---|---|---|
| 2 | Transit | Recorded reliably even offline (queued); syncs over TLS. Must never block the crisis floor. |
| 3 | Processing | Consent state is bound to the records it governs — it is the control signal that decides what may ever flow to analytics or research. |
| 4 | Storage | Held in the operational layer and reflected in the append-only audit log (which records that consent changed, but never health content). |
| 5 | Access | Least-privilege access; consent changes are tamper-evident in the audit log. |
| 6 | Retention | Retained as proof of lawful basis; withdrawal (s11(2)(b)) is recorded and must propagate to stop the relevant processing. |

■ VERIFIED — from our data-governance document

## Data type 4 · Mood / daily check-in data

What it is: a daily mood value, and any acute-distress signal it raises. Sensitivity: 🔴 health / special information (s26), on users who may be minors (s34) — among the most protected data we hold. (VERIFIED.)

| 1 | Collection | One tap, skippable, never gamified, visibly private. We do not track mood trajectories to predict decline (that would be inferred health profiling and increase symptom focus) — a single declared value, routed by rule. |
|---|---|---|
| 2 | Transit | TLS in transit; a distress signal's routing to the crisis floor must not depend on a good connection. |
| 3 | Processing | A fixed rule routes acute distress to the crisis pathway. The value is NOT copied to analytics unless de-identified; it is walled from any recommender forever. |
| 4 | Storage | Lands in the clinical store: TLS + at-rest + field-level AES-256-GCM encryption, separate key management (baseline). Never in the audit log. |
| 5 | Access | Deny-by-default RBAC; MFA on privileged roles; least-privilege. Mood data is not readable by product/marketing functions at all. |
| 6 | Retention | Retention under clinical governance — kept for care/longitudinal support in the clinical store, but retention duration is an OPEN item for the clinician and lawyer. Never repurposed commercially (s15). |

■ OPEN — needs the security auditor / lawyer

## Data type 5 · Posts & comments

What it is: free-text a man writes in rooms, plus any screening flag or crisis ticket it generates. Sensitivity: mixed — ordinary content 🟠, but potentially 🔴 if it discloses distress. Treated as potentially special information.

| 1 | Collection | Written by the man; a screening layer pre-sorts it. At launch the screen is a human-curated isiXhosa/isiZulu distress-idiom lexicon (not AI), governed by 'block the harmful, never block the hurting'. |
|---|---|---|
| 2 | Transit | TLS in transit. The always-on help path fires regardless of screening or connection. |
| 3 | Processing | Screening surfaces concerns to a human queue; it never blocks a disclosure and never makes the safety decision. Higher severity raises a crisis ticket (two-axis model). Post text is walled from analytics and from any recommender forever. |
| 4 | Storage | Public post content in the operational/content store; any crisis ticket routes to the clinical store with field-level encryption and separate keys. |
| 5 | Access | Community can see public posts; crisis tickets are deny-by-default with MFA on the on-call role. The audit log records that a ticket exists, never its health content. |
| 6 | Retention | Public posts retained per content policy and deletable by the author (s24). Crisis-derived data retention is OPEN (clinician + lawyer) and never commercially reused. |

■ VERIFIED — from our data-governance document

## Data type 6 · Crisis tickets (the most protected path)

What it is: a structured escalation raised when severity crosses a threshold — severity tier, reachability, routing state. Sensitivity: 🔴 highest. Health special information, often about minors, in a life-safety context.

| 1 | Collection | Generated by the two-axis triage model (Axis A severity, clinician-owned; Axis B reachability, ops-owned). The man may also self-raise via the always-on help button, which needs no data collection at all (numbers are cached on-device). |
|---|---|---|
| 2 | Transit | TLS; but the help-button path uses tel:/SMS and works with no data and no server. A Tier-1 ticket broadcasts to all on-call experts (first-to-claim, timeout fallback). |
| 3 | Processing | Reachability never lowers the severity tier. Every threshold is [clinician-defined], not invented. The ticket is NEVER used for research, ranking, or any commercial product (s15). |
| 4 | Storage | The clinical store, most strongly protected: TLS + at-rest + field-level AES-256-GCM, separate key management, database-role separation at the DB level. |
| 5 | Access | Deny-by-default RBAC; MFA on the on-call expert role; access is logged. The append-only audit log records the event, never the health content. |
| 6 | Retention | Retention is OPEN (clinician + lawyer), as is the duty-to-warn / mandatory-reporting interaction. Crisis data is the one class that never leaves the clinical firewall. |

■ OPEN — needs the security auditor / lawyer

## Data type 7 · Expert credentials & the man's presenting issue

What it is: on the expert side, verified credentials; on the man's side, the presenting issue used for matching. Sensitivity: presenting issue is 🔴 health (s26/s27, specific consent). Credentials are sensitive identity data. (VERIFIED.)

| 1 | Collection | The man's presenting issue is collected with specific consent, only what matching needs. Expert credentials are submitted for HUMAN verification (never auto-approved) before any user contact. |
|---|---|---|
| 2 | Transit | TLS. Credentials and clinical-contact data travel encrypted. |
| 3 | Processing | Matching is rules-based (declared issue → expert focus-area tags), ordered by availability/load — no profiling of the man's health to feed a model. Verification is a human decision, logged. |
| 4 | Storage | Presenting issue in the clinical/operational boundary, walled from analytics; credentials access-controlled with a separate expert-role boundary. |
| 5 | Access | MFA on the verified-expert role; deny-by-default; verification decisions are audited. A pending expert cannot reach any user content. |
| 6 | Retention | Presenting issue retained only as long as needed for the support relationship; credential records retained for accountability. |

## Data type 8 · Direct messages

What it is: expert→user and user↔user private messages and metadata. Sensitivity: high safeguarding load — user↔user especially, given minors. Invisible to the crisis layer by design.

| 1 | Collection | Written privately. We do NOT AI-scan private messages of minors — safety rests on human tools: one-tap reporting in every thread, age-based DM constraints, rate limits, block. |
|---|---|---|
| 2 | Transit | Encrypted in transit; the report and crisis-floor paths inside a DM must work even when the rest is degraded. |
| 3 | Processing | DM content is never used for analytics. Reporting routes a thread to human review; the crisis floor is reachable from inside a DM. |
| 4 | Storage | Encrypted at rest with strict access controls; DM content is not merged into any profile or recommender input. |
| 5 | Access | Only the participants, plus human review when a message is reported. Rate limits and block are enforced server-side. |
| 6 | Retention | Retention and any review-triggered retention are OPEN (safeguarding lead + lawyer), given the minors dimension. |

■ OPEN — needs the security auditor / lawyer

## Data type 9 · Webinar attendance, Q&A & recordings

What it is: who attended, any typed Q&A, and the session recording. Sensitivity: attendance at a wellbeing-adjacent session is potentially 🔴 health information; a recording is sensitive content.

| 1 | Collection | Minimised — collect only what lets a man into the session and reconnect if he drops; do NOT build attendance-by-topic profiles. Attendees are hidden (avatar/handle), no camera/mic. |
|---|---|---|
| 2 | Transit | Live audio streamed over TLS; the crisis floor stays reachable during a session. |
| 3 | Processing | If attendees are promised anonymity, identifying attendance behind that promise would break both POPIA fairness and trust — so identity-linked attendance is avoided by design. |
| 4 | Storage | Recordings encrypted at rest with controlled access; ideally attendance is ephemeral rather than logged against identity. |
| 5 | Access | A live room needs a human moderator (not just technical controls); recording access is restricted. |
| 6 | Retention | Recording storage, access, and retention are OPEN — a POPIA question for the lawyer, not an engineering default. |

■ OPEN — needs the security auditor / lawyer

## Data type 10 · Product analytics

What it is: usage events, retention metrics — how the app is used in aggregate. Sensitivity: 🟢 de-identified/low-risk, IF de-identified at capture. POPIA: s10, s15, s1 (de-identify) — de-identified data sits outside POPIA (VERIFIED).

| 1 | Collection | Only what's needed to improve the app. Crucially, engagement signals are NOT collected to rank the feed — a deliberate minimisation. |
|---|---|---|
| 2 | Transit | TLS; de-identified before or at the point it leaves the device/enters the analytics path. |
| 3 | Processing | De-identified AT CAPTURE so the analytics store never holds identifiable special or children's data, and it can never be merged back to crisis/clinical data. |
| 4 | Storage | The de-identified analytics store — architecturally separate from operational and clinical stores. |
| 5 | Access | Broader analytical access is acceptable precisely because it holds no identifiable data — but re-identification must be prevented (de-identification must be robust, not nominal). |
| 6 | Retention | May be retained for product/research use (s14/s15 research accommodation) as long as it stays de-identified and is never published in identifiable form. |

■ VERIFIED — from our data-governance document

## Cross-cutting security that touches every journey

Some controls aren't tied to one data type — they wrap all of them:

#### The four-store separation itself

The single most important control: identity, clinical data, de-identified analytics, and audit logging live in separate stores with database-role separation enforced at the DB level. A breach of one is not a breach of all, and the audit log never contains health data (VERIFIED).

#### Encryption posture

- In transit: TLS across all phone↔server traffic (baseline).

- At rest: at-rest encryption everywhere, plus field-level AES-256-GCM on the clinical store with separate key management (baseline).

#### Access control

Deny-by-default RBAC everywhere; MFA on every privileged/admin and on-call role; least privilege; no secrets in client code.

#### Integrity & supply chain

Subresource Integrity (SRI) on third-party scripts — treated as critical given 2025–26 npm supply-chain risk — and input validation on every field to defend against injection (SOURCED, risk-mitigation).

#### Breach response & accountability

An Information Officer registered with the Regulator; breach-notification procedures (POPIA s22) via the eServices portal; operator agreements with any processor. A mandatory Personal Information Impact Assessment under POPIA is the umbrella accountability step (VERIFIED/SOURCED).

■ OPEN — needs the security auditor / lawyer

Everything in this section is a recommended baseline that an independent security auditor and penetration test must validate before launch. This document records the intended controls; it does not certify them.

#### The accountability machinery (adopted additions)

Five measures adopted from the Palantir-derived accountability review — the machinery that lets us prove protection rather than assert it. (SOURCED — vendor-authored engineering documentation; input to the PIA and pen-test, not a certification.)

- Hash-chained audit log: each audit entry stores the hash of the previous entry, making tampering detectable rather than merely discouraged — the cleanest upgrade to the existing append-only log.

- Justification checkpoints: viewing a clinical record, any export, a role change, a decryption — each requires a logged 'why'. Protective friction on the privileged path, never the man's path; it deters casual snooping by the very people we trust with access.

- Provenance columns on every record (source, captured-at, derived-from, pipeline-version) — so de-identification-at-capture is provable, and every derived record is traceable for deletion.

- Gated, rate-limited, logged decryption on the clinical store — one field decryption is normal; bulk decryption trips an alert. We already have the encryption; this watches how it is used.

- Documented cascade-deletion — a POPIA s24 deletion propagates to derived records via provenance, behind an eligibility check (retention duties, safeguarding holds), because deletion eventually becomes irreversible.

■ SOURCED — external, links included

#### Operational resilience

- Quarterly backup-restore drills — a backup that has never been restored is a hope, not a control.

- A one-page incident runbook — who calls whom, and the eServices-portal breach-notification steps, rehearsed before they're needed.

- A load-shedding protocol for servers and the on-call human roster — a South African reality the architecture must survive.

- Scheduled re-verification of cached crisis numbers (monthly + pre-release) — the help button is only as good as the number behind it.

■ OPEN — needs the security auditor / lawyer

### The one-line summary per data type

Identity → operational store only. Mood & crisis → clinical store, field-level encrypted, walled from everything, human-only access. Posts → public content + crisis tickets to clinical. DMs → encrypted, human-safeguarded, never analysed. Analytics → de-identified at capture, outside POPIA. The audit log → records that things happened, never their health content. And crisis data never, ever leaves the firewall.
