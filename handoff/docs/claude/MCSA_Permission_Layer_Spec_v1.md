# MCSA Permission Layer: "ask before access, ask before contact". Technical spec (v1 skeleton, 3 Oct 2026)

**Operator (3 Oct, voice note):**
- When a doctor "requests… to pull some information… as a pull request, we can just notify the user… 'said specialist… would like access to your information, do you permit?'"
- "If we… want to send them like an email or notifications… make extra sure… everybody's… chilled with this before they actually receive it."
- "Something we could also white-label to other companies… permission before they receive the communication… POPIA compliance is a very big thing."
- "I want us to be a backbone that centralises software development, information and communications tech in the space."
- "Tips of the iceberg… present in features in MCSA, especially on the professionals and moderators side… show the judges… highly technical."

**Working name:** *MCSA Permission Layer*. A product name is your call (§12).

## Limitations first
- **This is a design spec.** Nothing is built yet. It extends the Care Circle idea (`MCSA_Platform_Playbook_Brainstorm_v1.md`) and the staff privilege tiers (`MCSA_Staff_Privilege_Lessons_v1.md`).
- **The law below is quoted from the sources listed, but this isn't legal advice.** ⟦LAWYER⟧ items must be signed off before real men or pros use it, especially whether in-app e-consent satisfies NHA s14(2)'s "in writing", and the PAIA/POPIA response deadlines.
- **The market claim is thin.** One healthcare-CMP review (Enzuzo, 26 Mar 2026) found that the platforms it covered manage website and marketing consent, **not** patient-facing, request-based clinician access. That's one article, not a market study, so **confidence is medium** that there's a gap.
- **Confidence:**
  - **High** on the quoted statutes and standards.
  - **Medium** on the architecture.
  - **Low** on commercial uptake of the white-label product until a pilot proves it.

---

## Phase 0: Diagnostic
- **D1 Ground truth.**
  - **Checkable (A):** deny-by-default enforcement; state-machine transitions; receipts match the standard's fields; no content on the lock screen; rate limits; quoted legal text.
  - **Judgment (B):** wording a man trusts; the pitch to judges; white-label positioning.
- **D2 Grain.** 14 units (§11). Each is one Claude Code brief.
- **D3 Coupling.**
  - Local: each unit.
  - Global: every clinical read and every outbound message passes through **one** decision engine and **one** contact gate; the man always sees what happened.
- **D4 Silent failures.**
  - (a) A read path that skips the engine (**blind-risk**).
  - (b) A notification that reveals who's asking, on a shared phone (**blind-risk**).
  - (c) A revoked grant still honoured by a cache (**blind-risk**).
  - (d) Consent pressured by repeated asking.
  - (e) A "white-label" tenant breaching isolation.
- **D5 Anchors:**
  - India's ABDM consent manager ("explicit, time-bound, and revocable consent"; "records stay at the originating facility");
  - FHIR R5 `Consent` (base policy permit/deny plus exceptions);
  - ISO/IEC TS 27560:2023 consent records and receipts.
- **Task class: C.** Enforcement, data model and law are A; UX and pitch are B.

---

## 1. The law it implements (verified quotes)
| Source | Quote | Design consequence |
|---|---|---|
| **POPIA s1 "consent"** | "any **voluntary, specific and informed** expression of will in terms of which permission is given for the processing of personal information" | Every grant is **specific** (who, what, why, how long), **informed** (plain-language preview of exactly what's shared) and **voluntary** (declining has no penalty, and we say so) |
| **NHA s14(1)–(2)** | "All information concerning a user… is confidential." Disclosure is allowed if "the user consents to that disclosure **in writing**", a court order or law requires it, or there's a serious public-health threat | Default **deny**; grants are the consent route; legal exceptions are **human, offline** processes, never automated |
| **ECTA s12** | "A requirement in law that a document or information must be in writing is met if the document or information is (a) in the form of a data message; and (b) accessible in a manner usable for subsequent reference." | Strong support for **e-consent as "writing"**, **if** the man can always retrieve his receipt (§6). ⟦LAWYER⟧ to confirm for NHA s14(2) |
| **ECTA s13(3)** | Where the parties require a signature: "a method is used to identify the person and to indicate the person's approval… [and is] as reliable as was appropriate" | Approval = **signed-in account + explicit tap + optional step-up (passkey)** for sensitive scopes |
| **NHA s16(1)** | Providers may examine records for treatment "with the authorisation of the user" | A **treatment-purpose grant** is that authorisation |
| **MHCA s13** | "may not disclose any information which a mental health care user is entitled to keep confidential" | Mental-health categories get the **strictest** defaults: shortest durations, step-up required, never "all records" |
| **POPIA s69(1)** | Direct marketing by electronic communication "is prohibited unless the data subject (a) has given his, her or its consent… or (b) is… a customer" | The contact gate refuses any **marketing** category without recorded consent |
| **POPIA s69(2)** | Consent may be requested **only once** if not previously refused (summary) | **Ask once:** after a "no", the same requester can't ask again for the same scope during a cooldown; for marketing, never again |
| **POPIA s69(4)** | Marketing must carry the sender's identity and an opt-out address | Every message carries sender identity and a working **stop** link |
| **POPIA s23** (pro spec P16) | He may learn "the identity of all third parties… who have, or had, access" | Every view through a grant appears in **"Who has seen my record"** |
| **HPCSA** (Naidoo 2015) | No "commission or any financial gain… in return for… referring patients" | No payment rides on a request, approval or referral |

---

## 2. Architecture (components)
```
 Pro app / Moderator app / Third-party tenant app
            │  (1) request access · (2) send message
            ▼
 ┌──────────────── Permission Layer API ────────────────┐
 │ Access-Request Service ── state machine (§4)          │
 │ Contact Gate  mayContact(sender, man, channel, cat)   │
 │ Decision Engine decide(actor, man, action, cat, purp) │  ← every clinical read
 │ Receipt Service  ISO/IEC 27560-shaped, hash-chained   │
 │ Notification Composer  content-free lock-screen text  │
 └───────────────┬──────────────────────────┬───────────┘
                 ▼                          ▼
       consent store (new, own DB role)    audit store (existing chain)
                 │
                 ▼
     clinical store reads ONLY via decide() → permit + grantId | deny
```
- **New `consent` store** with its own Postgres role, following the existing one-credential-per-store pattern (`db.ts`). Grants reveal care relationships ("a psychiatrist is in his circle"), so they're **health-revealing** and kept out of the operational store.
- **Decision Engine** is a pure function plus one DB read. **No caching of permits**, so a revocation takes effect on the next request (blind-risk c).
- **Contact Gate** wraps the existing `notify()` (`src/lib/server/notifications.ts`) and any future push, email or SMS sender. **Nothing outbound bypasses it** (enforced by an audit script added to `scripts/audit/run-all.mjs`, the same way `scripts/audit/staff-authz.mjs` works).
- **What `notify()` is today (checked in the snapshot):**
  - `notify(accountId, kind, text, ref)` inserts an **in-app row** into `operational.notifications` (text cut to 200 characters). There is **no push, SMS or email sender** in the build (the honesty report also says "no push").
  - It is **fire-and-forget** and swallows errors (logs `notify_failed`).
  - **Consequences for this layer:**
    - An access-request notification stored in the operational store must be **generic text plus a `ref` only** ("You have a request waiting"). The requester's name and profession live only in the `consent` store, or the operational store would hold a care relationship.
    - A request must **never depend on `notify()` succeeding**. His request list is read from the `consent` store when he opens the app.
    - Gate denials are **counted in the log, never with content**.
- **No new dependencies.** JSON receipts and FHIR JSON are produced by hand; the hashing uses Node's `crypto`.

## 3. Data model (Postgres, `consent` schema; field list for the first brief)
- **`grants`:**
  - `id uuid`, `subject_ref` (pseudonymous account ref);
  - `grantee_kind` (`pro` | `org` | `tenant_app`), `grantee_ref`;
  - `purpose` (`treatment` | `care_coordination` | `research` | `check_in`);
  - `categories text[]` from a closed list: `summary`, `medications`, `safety_plan`, `appointments`, `signed_notes`, `ai_signed_summaries`, **never** `private_process_notes`;
  - `actions text[]` (`view`, `copy`; `copy` is off by default);
  - `starts_at`, `ends_at` (required, no open-ended grants);
  - `status` (`active` | `expired` | `revoked`);
  - `origin` (`request` | `proactive`), `request_ref`;
  - `wording_version`: a content-derived hash of the exact text he saw. This copies `consent-wording.ts`, where `version` = the first 16 hex characters of SHA-256 over `purpose + "\n" + wording`;
  - `step_up bool`, `revoked_at`, `revoke_reason`.
- **`access_requests`:**
  - `id`, `requester_ref` (must be a **verified** pro, tier T4);
  - `subject_ref`, `purpose`, `categories[]`, `requested_days`;
  - `note_to_man` (≤ 280 characters, shown verbatim, moderated for coercion);
  - `state` (§4), `expires_at` (default 72 h; ⟦OPERATOR⟧);
  - `decided_at`, `decision`, `grant_ref`, `report_ref`.
- **`contact_permissions`:**
  - `subject_ref`, `sender_kind` (`care_team` | `mcsa_team` | `research` | `marketing`), `sender_ref` (nullable for kind-wide);
  - `channel` (`in_app` | `push` | `sms` | `email`);
  - `status` (`allowed` | `refused` | `ask_once_used`), `source` (`asked` | `preference_screen` | `onboarding`), `wording_version`, `updated_at`.
- **`receipts`:**
  - append-only, `prev_hash` and `hash` like `audit.log`;
  - `record jsonb` shaped to **ISO/IEC TS 27560**'s four parts: **Header** (record ID, timestamp), **Processing** (purposes, data categories), **Parties** (MCSA as operator or responsible party per tenant; grantee), **Events** (given, modified, withdrawn, expired), with **DPV** terms (`dpv:hasPurpose`, `dpv:hasConsentStatus`, …);
  - the man can download any receipt (ECTA s12 "accessible… for subsequent reference").
- **FHIR mapping (export only, v1):** `grants` → FHIR R5 `Consent` (`decision = deny` base, a `provision` permit per grant with `actor`, `purpose`, `period`, `data` / `resourceType`).

## 4. Access-request state machine
```
draft → sent → (seen) → approved      → grant active → expired | revoked
                     ↘ approved_less   (man narrows scope or days)
                     ↘ declined        → cooldown (same requester+scope: 30 days ⟦OPERATOR⟧)
                     ↘ expired         (no answer by expires_at; treated as "no")
                     ↘ reported        → moderator queue (§8, M-a)
        → withdrawn  (requester cancels)
        → blocked    (rate limit, cooldown, unverified requester, or the man has blocked this pro)
```
**Rules (each a test):**
- Silence is never consent.
- Only the man can move a request to `approved`.
- Approving needs a signed-in session **and** an explicit tap. Step-up (passkey or re-entering the passphrase) is required for mental-health categories.
- Approve-less is always offered.
- A grant can't exceed the requested scope or days.
- **Offline:** his decision is queued and **never shown as approved until the server confirms**, the same rule as the crisis path.

## 5. Contact Gate: "ask before contact"
`mayContact(sender, man, channel, category) → allow | deny(reason)`, called by every sender.

| Category | Allowed when | Notes |
|---|---|---|
| Care-team message (pro → man) | An active grant **or** booking relationship, **and** his channel preference allows it | Would change the shipped DM rule "an expert never initiates" (still OPEN in the decisions record) for pros in a care relationship ⟦OPERATOR⟧ |
| **MCSA team check-in** (moderator → man) | **He pre-authorised it:** "the MCSA team may check in on me if they're worried" | **Resolves the F-008 "Invite him to talk" dilemma:** he opted in beforehand, so it isn't staff initiating cold ⟦OPERATOR⟧⟦CLINICIAN⟧ |
| Research invitation | Ask **once**; respect a refusal permanently | Mirrors s69(2)'s "only once" |
| Marketing | Recorded s69 consent only, with sender identity and a stop link (s69(4)) | **Recommendation:** MCSA sends **no** marketing to men at all |

**Lock-screen rule (binds the first push or SMS sender we build; none exists today):** every push or SMS is **content-free** ("You have something waiting in MCSA"). The requester's name, profession, clinic or topic shows **only inside the app after sign-in** (shared phones; blind-risk b). This extends the WP-6 test in the security brief.

## 6. What the man sees (request card, plain language, 5 languages, read-aloud)
- **Who:** name, profession, **"Verified by MCSA (HPCSA checked on [date])"**, practice.
- **What:** each category in plain words, e.g. "your medication list".
- **Why:** purpose plus the pro's note.
- **How long:** days, with a calendar date.
- **What happens if you say no:** "Nothing changes in your care with MCSA. They won't be told why."
- **Buttons:** **Allow**, **Allow less**, **Say no**, **Something feels off (report)**.
- **After deciding:** a receipt in "My permissions", with Revoke at any time; plus "Who has seen my record".

## 7. Anti-abuse and safety
- Only **verified pros** (tier T4) can request, and only for men with a booking, a referral or an active care relationship. **No cold requests to strangers.** ⟦OPERATOR⟧
- Rate limits per pro (requests per day) and the cooldown after a "no". **Velocity alerts** (privilege lesson #6).
- The `note_to_man` is screened against coercive patterns (a human-written list; **no AI on this path**). Reports go to moderators.
- **Emergencies:** no automatic grants. The crisis path stays human. Statutory disclosures (NHA s14(2)(b)–(c), MHCA s13) are handled by named humans outside the app and recorded.
- **18+ only.** `AGE_POLICY=18_PLUS` (operator decided 16 Sep). If it ever widens to `INCLUDE_16_17`, this layer stays off for 16–17-year-olds until counsel signs off. No proxy or guardian consent in v1 ⟦LAWYER⟧.

## 8. Tips of the iceberg: what judges see in the pro and moderator apps, and what each grows into
| # | Visible feature (demo) | Side | What it proves | Grows into |
|---|---|---|---|---|
| **P-a** | **"Request access"** on a booked man's profile; his phone pings; he approves; the shared view appears | Pro | Consent-led interoperability, live | Permission Layer API for clinics and schemes |
| **P-b** | A **consent badge** on every shared item ("shared by J. until 12 Jan; view only") | Pro | Purpose and time limits enforced | FHIR `Consent` exchange standard |
| **P-c** | **Ask-first messaging:** the "Message" button greys out with "He hasn't allowed messages from you" | Pro | Contact Gate | White-label "permission before communication" |
| **P-d** | **Verified badge** with the HPCSA check date | Pro | Trust registry | A national verified pro registry (OpenHIE "health worker registry" pattern) |
| **P-e** | **"Export as FHIR"** on a consented summary | Pro | Standards, not lock-in | The interoperability backbone (the Android-style open core) |
| **P-f** | AI-drafted summary → **signed by the pro** → only then shareable | Pro | Human sign-off, documentation-only AI | Safe AI layer for the ecosystem |
| **M-a** | **Request-abuse queue:** "Something feels off" reports, with the request context | Moderator | Platform trust and safety | Abuse defence for every tenant |
| **M-b** | **Pre-authorised check-ins:** only men who opted in can be checked on | Moderator | Ethical outreach (fixes F-008's dilemma) | Consent-gated outreach product for NGOs and helplines |
| **M-c** | **Consent health panel:** aggregate pending, approved and declined counts, average time to answer, revocations. **No names, no content** | Moderator / admin | Measurable consent | Compliance analytics for tenants |
| **M-d** | **POPIA requests queue** (access, correction, deletion), with response clocks ⟦LAWYER⟧. Builds on `rights.ts`, which already does s23 export and s24 deletion | Admin | Rights handled on time | Data-subject-request module for tenants |
| **A-a** | **Receipt verifier:** paste a receipt, check its hash chain | Admin / man | Tamper-evident consent | Auditor-grade evidence for regulators |

**The story for judges (one line):** "Every byte about a man moves only with his say-so, and every message reaches him only if he said yes. MCSA is the spearhead; the Permission Layer is the backbone we'll license to the SA health sector."

## 9. White-label product (later; designed for now)
- **Tenancy:** each tenant (clinic group, scheme, NGO, other app) gets its own tenant ID, its own keys (per-purpose subkeys, WP-3) and its own receipt chain. **Tenants can't see each other** (blind-risk e).
- **API (sketch):**
  - `POST /v1/access-requests`, `GET /v1/access-requests/{id}`;
  - `POST /v1/contact-checks` (returns allow or deny before sending);
  - `GET /v1/receipts/{id}`;
  - webhooks `request.decided`, `grant.revoked`, `grant.expired`;
  - an embeddable, white-labelled consent card (web component).
- **Policy templates:** POPIA consent, NHA s14/s16, MHCA s13, s69 marketing, research (POPIA s27, plus ethics-committee approval required).
- **Compliance roles:** for each tenant, MCSA is usually an **operator** ("a person who processes personal information for a responsible party in terms of a contract or mandate, without coming under the direct authority of that party", POPIA s1). That means a **s21 operator agreement** per tenant ⟦LAWYER⟧.
- **Positioning against existing CMPs:** OneTrust offers POPIA tooling such as web-form request workflows, a central consent database, impact assessments and breach workflows (OneTrust). Our wedge is **health-relationship-aware, just-in-time, mobile and offline, multilingual consent for care access and contact**, plus standards-based receipts (27560/DPV) and FHIR export.

## 10. Rubric, risks and probes
**(a) Mechanical, each a test:**
1. No clinical read without `decide()`; an audit script fails the build otherwise.
2. No outbound message without `mayContact()`.
3. A revocation takes effect on the next request.
4. Lock-screen text contains no requester, profession, clinic or topic.
5. Silence → `expired`, never approved.
6. Cooldown and rate limits are enforced.
7. Receipts carry all four 27560 parts and chain-verify.
8. A grant never exceeds the request.
9. `private_process_notes` can never be in a grant.
10. Tenant isolation holds.

**(b) Judgment lenses:**
- *Would a scared man understand this card in 10 seconds?*
- *Would a GP use it mid-consult?*
- *Would a regulator accept the receipt as evidence?*

**Risk register:**
1. Engine bypass (blind-risk) → build audit plus a test that walks every clinical route.
2. A notification leaks the requester (blind-risk) → a tier-1 test over the notification table.
3. Stale permit (blind-risk) → a revoke-then-read test.
4. Consent fatigue or pressure → ask-once and cooldown rules, plus moderator review of reports.
5. Tenant leak → cross-tenant tests and per-tenant keys.

**Probe G** (passes but bad): every check passes, but the request card is jargon, so the "informed" part of POPIA's consent definition fails.
- **Patch:** a usability test with men from the pilot on the card, read-aloud included; clinician review of the wording.

**Probe F** (good but fails): a man wants his GP to keep access for good.
- **Patch:** allow renewals by reminder before expiry, still never open-ended.

## 11. Build units (each becomes one Claude Code brief, in order)
| # | Unit | Gate |
|---|---|---|
| C1 | `consent` store, role and migration; tables in §3 | — |
| C2 | Decision Engine + build audit "every clinical read uses decide()" | — |
| C3 | Access-request state machine + API (§4) | — |
| C4 | Man's request card + "My permissions" + receipts download | Copy `COPY-UNREVIEWED` |
| C5 | Pro "Request access" + shared view + consent badges (P-a, P-b) | Depends on the pro records units (P16) |
| C6 | Contact Gate wrapping `notify()` (+ audit "no sender bypasses") (P-c) | — |
| C7 | Pre-authorised check-in preference + moderator use (M-b) | ⟦OPERATOR⟧⟦CLINICIAN⟧ |
| C8 | Receipts (27560-shaped, DPV terms) + verifier (A-a) | — |
| C9 | Request-abuse queue (M-a) | — |
| C10 | Consent health panel (M-c) | — |
| C11 | POPIA requests queue with clocks (M-d) | ⟦LAWYER⟧ deadlines |
| C12 | FHIR R5 `Consent` export (P-e) | — |
| C13 | Tenant model + public API (white-label) | **Later**, after the pilot |
| C14 | Legal sign-off pack (e-consent as "writing", operator agreements) | ⟦LAWYER⟧ |

## 12. Decisions for you
1. **Product name** for the white-label layer?
2. **Request expiry** (72 h proposed) and **cooldown after a "no"** (30 days proposed)?
3. **Pros can message men** in a care relationship who allowed it. Does this replace the shipped rule "an expert never initiates" for those pros?
4. **Pre-authorised check-ins** for the MCSA team (fixes F-008's "invite"). Approve, subject to a clinician's wording?
5. **No marketing messages to men at all.** Agree?

## Verification log (3 Oct, a separate block after drafting)
**Re-fetched and re-quoted:**
- ECTA s12 and s13(3): match the text.
- POPIA s1 "consent" and "operator": match. The operator quote was widened to "contract or mandate".
- POPIA s69(2): "only once in order to request the consent" and "who has not previously withheld such consent". Both match.
- ISO/IEC TS 27560's four parts (Header, Processing, Parties, Events), via the DPV guide (W3C Final CG Report, 15 Feb 2026, not a W3C Standard): match.
- FHIR R5 `Consent`: top-level `decision` (deny | permit) and `provision` with `actor`, `action`, `purpose`, `period`, `data`, `resourceType`. Match.

**Checked in the repo snapshot:**
- `notify()` signature and behaviour → **3 corrections made** (in-app only, fire-and-forget, operational store).
- `consent-wording.ts` stores one content-derived `version`, not a separate hash → **field list corrected**.
- `AGE_POLICY` is an enum with `18_PLUS` decided → **made explicit**.
- The rule is "an expert never initiates", not "staff never initiate" → **wording corrected** (§5, §12).
- `rights.ts` already covers s23 and s24 → **M-d updated**.
- `scripts/audit/staff-authz.mjs` exists, run via `run-all.mjs` → confirmed.

**Not re-checked this block:**
- NHA s14–16, MHCA s13 and HPCSA (Naidoo): quoted from earlier fetches this week (Platform brainstorm doc).
- OneTrust, Enzuzo and ABDM claims: as summarised from the earlier fetches.

**[inspection-only]:** the judgment lenses (card clarity, GP usability, regulator acceptance). These need real men, a GP and a lawyer.

## Sources
- POPIA s1 definitions (MJK Inc.): https://mjkinc.co.za/popia/definitions
- POPIA s69: https://popia.co.za/section-69-direct-marketing-by-means-of-unsolicited-electronic-communications/
- ECTA ss 11–13 (SAFLII): https://www.saflii.org/za/legis/consol_act/ecata2002427/
- National Health Act ss 14–16 (SAFLII): https://www.saflii.org/za/legis/consol_act/nha2003147/
- Mental Health Care Act s13: https://www.justice.gov.za/legislation/acts/2002-017_mentalhealthcare.pdf
- FHIR R5 Consent: https://www.hl7.org/fhir/consent.html
- ISO/IEC TS 27560 via DPV (W3C CG Final Report, 15 Feb 2026): https://w3c-cg.github.io/dpv/guides/consent-27560
- ABDM explainer (secondary): https://caladriushealth.ai/what-is-abdm/
- OneTrust POPIA: https://www.onetrust.com/solutions/popia-compliance/
- Enzuzo, healthcare CMPs (26 Mar 2026): https://www.enzuzo.com/blog/best-consent-management-platforms-for-healthcare
- OpenHIE framework: https://ohie.org/framework/
- Naidoo (2015), HPCSA perverse incentives: https://scielo.org.za/scielo.php?script=sci_arttext&pid=S0011-85162015000400010
- Repo snapshot `0b0dd837`: `src/lib/server/notifications.ts`, `db.ts`, `consent-wording.ts` (wording hash/version pattern)
- Project docs: Platform brainstorm, Staff privilege lessons, security hardening brief (WP-3, WP-6), F-008 brief
