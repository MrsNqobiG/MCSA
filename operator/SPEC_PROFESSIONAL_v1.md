<!-- Received from the operator in session, 30 Sep 2026. Precedence: an operator message (CLAUDE.md §1 item 1). Filed verbatim. STATUS: a SKELETON spec and build brief (P16 filled) — nothing in it is approved for build unless the operator says so; new dependencies stay behind CLAUDE.md §12.3. Its AI units (P8a transcript/summary, P15 practice assistant, C8 AI in filing) are design-only until a written operator addendum amends the locked no-model rule (CLAUDE.md §2, §12.5; operator decision 30 Sep). The crisis path stays AI-free either way. -->

# MCSA — the professional's experience: spec and build brief (v1, SKELETON, 29 Sept 2026)
*Scope (operator, 29 Sept):*
- **Who:** GPs/family doctors, psychologists, psychiatrists and social workers.
- **Devices:** phone **and** laptop.
- **AI:** accessibility AI, **plus** (operator, 29 Sept, a later message in the same session) **AI transcription of the consultation and an AI summary made from that transcript. A human signs off the transcript.**
- **Deliverable:** this spec plus a Claude Code build brief. No visual design in this pass.

## Limitations first
- **Rules come from sources.** Every clinical, legal or technical rule here cites a fetched source or the frozen code (`build/st5` @ `0b0dd837`).
- **Sources that were not primary:**
  - HPCSA Booklet 10 was read on a SADA mirror, because the HPCSA copy timed out.
  - The iRegister search fields come from a secondary how-to (psytech.co.za).
- **This is not legal or clinical advice.** Items tagged **[LAWYER]**, **[CLINICIAN]** or **[OPERATOR]** need a decision before they are built.
- **No real professional has reviewed any of this.** Hilda is the obvious first reviewer (U30).

---

## Phase 0 — Diagnostic
- **D1 Ground truth.**
  - Checkable (A): what the build does; the source rules (HPCSA Booklet 10, Booklet 4, NHA, POPIA); Baseline status of each technology.
  - Judgment (B): whether each journey is state of the art and pleasant to use.
- **D2 Grain.** One professional journey per unit (24 journeys: P1–P23 plus P8a) plus 4 cross-cutting units, **28 units** in all. P17–P23 were added after the 29 Sept red-team; see the change log.
- **D3 Coupling.**
  - Local: each journey's steps, rules and states.
  - Global: one consistent object model shared with the man's side (bookings, tickets, consents, notes); one navigation; one visual system.
- **D4 Silent failures.**
  - (a) Writing a rule from memory instead of the source.
  - (a) Designing features the build already has, or claiming it has features it lacks.
  - (a) Letting a pro feature weaken the crisis path.
  - (a) Letting accessibility AI leak clinical audio to a cloud service.
  - (b) **Blind-risk:** all four.
- **D5 Anchors.**
  - HPCSA Booklet 10 (Dec 2021).
  - The APA/ATA telemental health best practices (Mar 2022): verify where the patient is and have an emergency plan.
  - The build's existing `/expert` page and the staff-trust proposals.
  - The benchmark register §11a.
- **Task class: C.** A-treatment for rules and build facts; B-treatment for experience quality.

## Phase 1 — Units
**P1–P14: the professional's journeys**

| # | Journey | Local criteria |
|---|---|---|
| P1 | Join and get verified | Each profession's register and number; what counts as proof; the pending state; human verification; periodic re-check; decline and appeal |
| P2 | Sign in and stay secure | Passkeys first, TOTP fallback; shared-device safety; session length; recovery |
| P3 | Practice profile and availability | Languages, focus areas, modes; the flexible/fixed hybrid; free or paid slots; load cap |
| P4 | Today (home) on phone and laptop | Sessions, queue, on-call switch, tickets, status strip, all at a glance |
| P5 | Bookings | Request → confirm/decline → reminders → reschedule/cancel → no-show rules |
| P6 | Online walk-in queue | Going online; the next man; his intake; wait times; the boundary with the crisis path |
| P7 | The consultation | Pre-call check; consent (Booklet 10 elements); identity **and location** of both parties; emergency plan; audio-first call; captions; text fallback; no recording |
| P8 | Notes and records | Structured note; retention; encryption; access log; the man's access; an AI draft enters **only** after sign-off (P8a) |
| P8a | **AI transcript and summary, with human sign-off** (new, operator 29 Sept) | The man's specific consent first (he can say no and still be seen); transcript produced by AI; **the pro checks and signs off the transcript**; summary made **only from the signed-off transcript**; the summary is also approved before it enters the record (recommended, following the NHS guidance below); no audio kept after transcription **[OPERATOR]**; where the processing runs (on-device or in-country) **[OPERATOR + LAWYER]**; never used for triage or on the crisis path; every AI output labelled as AI-drafted |
| P15 | **AI practice assistant ("receptionist"), with a human reviewing and signing off all its work** (new, operator 29 Sept) | **Drafts only; nothing goes out or changes until a person approves it.** Proposes bookings, reschedules and waitlist moves; drafts reminders, follow-ups, intake summaries and document requests; chases missing forms; keeps the practice inbox tidy (admin sorting only, never clinical triage). Every draft shows why it was made and an approve/edit/reject control. **Hard boundaries:** (1) every inbound message from a man passes the existing rules-based pre-sort **first**, and anything flagged goes to the human crisis path and is **never** handled by the assistant; (2) it never decides clinical urgency or who is seen first on clinical grounds; (3) it never messages a man without approval; (4) payments stay off. POPIA s71: no decision affecting a man is based solely on automated processing, and he can object and ask how it works |
| P16 | **Records and filing, state of the art and within POPIA** (new, operator 29 Sept; filled below) | See the filled unit below |
| P17 | **Measurement-based care** (red-team, high) | PHQ-9 and GAD-7 completed by the man before the session, scored **by rules, not AI**, trended in his one-place view. Pfizer (21 July 2010): "without copyright restriction and at no charge" (verified). A positive answer on **PHQ-9 item 9 (self-harm) goes through the rules-based pre-sort to the human crisis path**. Validation in SA languages is limited (one isiXhosa adolescent study, 2023) **[CLINICIAN]** |
| P18 | **Suicide risk assessment and safety planning** (red-team, high) | The professional runs a C-SSRS assessment (free for community and health settings; **app/commercial terms NOT CONFIRMED**). A Stanley-Brown safety plan made with the man; the licence says "Written permission is required … to reproduce or program the form … in the … EMR or other digital application" (verified), with two-translator and back-translation rules for translations. Planned follow-up contacts after a crisis (depends on P11). **No AI anywhere in this unit; it never delays the crisis broadcast.** **[OPERATOR: seek both licences]** |
| P19 | **Phone-line fallback when a data call fails** (red-team, high) | A bridge from the ordinary phone network into the call, with the professional's number masked. New paid dependency **[OPERATOR, CLAUDE.md §12.3]**. An ordinary phone call isn't end-to-end encrypted, while Booklet 10 asks for encrypted transmission **[LAWYER]** |
| P20 | **Professional-to-professional advice and supervision** (red-team, medium) | GP-to-psychiatrist advice, sharing without the man's identity by default (NHA s14–15). Supervisor role with scoped, logged access and co-signing for intern psychologists (supervision rules from a 2010 university handbook, **may be outdated**). The man's consent **[LAWYER]** |
| P21 | **Clinical documentation toolkit** (red-team, medium) | Problem list, medications and allergies at the top of the record; ICD-10 codes (mandatory on medical-aid claims; a mental-health code reveals the diagnosis to the scheme); treatment plans and goals; note templates and personal shortcuts, onboarding training and a "request a fix" path (KLAS clinician EHR experience 2026); sick notes following HPCSA Rule 16 (whether a sick note may be issued by telehealth is **NOT CONFIRMED**) |
| P22 | **Multi-party and group sessions** (red-team, medium) | An interpreter or family member joining the call, with consent covering everyone on it (Booklet 10) and the transcript consent covering them too; clinical groups (transcription off by default; more data) |
| P23 | **Practice-operations extras** (red-team, low–medium) | Calendar sync sharing free/busy only (no appointment details offshore, s72); CPD tracking, possibly HPCSA-accredited Indaba sessions (accreditation route NOT CONFIRMED); identity check against the National Population Register **only when needed** (e.g. a sick note). Home Affairs charges private clients R10 per real-time check and R1 per batch check (SAnews, 7 July 2025, verified) |
| P9 | Referral and follow-up | To another pro or a psychiatrist; to outside services; to a grootman; consent to disclose (NHA s14); follow-up booking |
| P10 | Crisis on-call | Broadcast → claim → lease → justify → view → progress → close or fallback; load limits; handover |
| P11 | Messaging men | Badged pro threads; boundaries; who may start a conversation **[OPERATOR, open in the Decision Record]** |
| P12 | Contributing content | Pinned posts, courses, hosting Indaba; ATAG 2.0 |
| P13 | Workload, well-being and trust | My record; what the system watches; exposure and breaks; no-show record; (payments off) |
| P14 | Leaving, suspension, lapsed registration | Removal of the verified marker; custody of records **[LAWYER]**; handover of open patients |

**X1–X4: cross-cutting**

| # | Unit | Local criteria |
|---|---|---|
| X1 | Accessibility for pros | WCAG 2.2 AA; screen reader, switch and voice control; Deaf and hard-of-hearing pros; ATAG for authoring |
| X2 | Low data, offline, low storage | Audio-first; cached schedule; graceful degradation; data cost shown |
| X3 | Notifications for pros | Event → channel → wording; lock-screen privacy |
| X4 | Build brief (Claude Code operator addendum) | Units, stop points (CLAUDE.md §12), tests, what must not change |

**Global qualities (for the perfecting loop):**
- one object model with the man's side;
- every hand-off traceable end to end;
- consistent names (Majita, Inner circles, Grootman, Better Man, Indaba);
- the crisis path never weakened.

## Rubric
**(a) Mechanical (A):**
- every rule cites its source;
- every "the build does X" cites file:line;
- every technology cites its Baseline status;
- every decision item is tagged;
- no step routes a pro feature through the crisis path or delays it;
- no AI output reaches the record without a sign-off state, and none reaches the crisis path at all.

**(b) Judgment lenses (B):**
- **Seconds-to-care:** how fast can a pro go from alert to talking to the man.
- **One place:** a pro never hunts across screens for one man's context.
- **Clinically safe:** location and emergency plan always captured before a mental-health call.
- **Low-end reality:** it works on audio over a weak signal.
- **Hilda test:** a GP would say "yes, this is how I'd want to work".
- **Panel lens (operator, 29 Sept: "impress the judging panel").**
  - **Who the panel likely is:** the challenge partners are MDMSA, SALDA, SAMED, UCT MedTech Labs and MeDDIC, which are device and diagnostics bodies. The public framing is AI-forward. *Per the project's Strategic Entry Brief.*
  - **The scoring rubric has never been verified.**
  - **Good means:** every pro journey produces a piece of evidence such a panel recognises:
    - safety-case artefacts (ISO 14971-style hazard log, IEC 62304-style lifecycle);
    - a clear regulatory position (SAHPRA MD08);
    - **human-in-the-loop AI with sign-off and an audit trail** (P8a);
    - measurable outcomes;
    - a live demo on a cheap Android phone over a weak signal.

## Risk register
1. **Rule written from memory** (blind-risk). Detected by the source-citation check and by re-fetching every quoted rule in Lens A.
2. **Build-fact error** (blind-risk). Detected by requiring file:line and a grep re-check.
3. **Crisis path weakened by a pro feature** (blind-risk). Detected by checking every journey for the words claim/broadcast/timeout, and by the brief's test that Tier-1 is untouched.
4. **Clinical audio sent to the cloud through captions** (blind-risk). Detected by a rule that captions must be on-device or run by an approved in-country provider, plus a network-request test in the brief.
5. **Scope creep into payments.** Detected by the [OPERATOR] tags and the out-of-scope list.
6. **An AI transcript or summary enters the record, or reaches triage, without human sign-off** (blind-risk, added with P8a). Detected by a mechanical check that every AI output has a state (`draft` → `signed_off` or `rejected`), only `signed_off` is readable in the record, and no AI output is ever read by triage code. The build brief turns this into Tier-1 tests.
7. **The practice assistant (P15) acts without approval, or touches a distress message** (blind-risk). Detected by Tier-1 tests: no outbound message or state change without an `approved_by`; a pre-sort-flagged message never reaches the assistant's input; the assistant's code has no import path to the triage or crisis modules.

## Phase 1½ — Calibration
- **Probe G** (passes the rubric but is bad): every rule cited and every build fact right, but the journeys are just a list of features with no **"one man, one place"** view. A pro still juggles screens.
  - **Patch:** added the "One place" lens (above) and P4 "Today" as the single hub.
- **Probe F** (good but fails the rubric): an excellent flow that uses a technology with no Baseline badge on MDN (e.g. a codec or TURN server choice).
  - **Patch:** a technology without MDN coverage may cite its spec or vendor documentation instead, flagged as such.

---

## Skeleton: the build facts each unit starts from (A, from code)
- **Roles:** `member`, `expert`, `moderator`, `admin` (`db/migrations/0003_operational_core.sql:9`). A pro is an `expert`, one of the staff roles (`src/lib/server/authz.ts:13`).
  - Expert status is `none`, `pending`, `verified` or `declined` (`0015_experts.sql`).
  - Staff must enrol TOTP MFA (`authz.ts`, `mfa.ts` uses `otplib`).
- **Verification:** three credential kinds (`certificate`, `id_document`, `proof_of_practice`), PDF/JPEG/PNG up to 5 MB, hashed (`0015_experts.sql`).
  - The registration number is stored encrypted.
  - A human decision with a note is recorded in `verification_decisions`. It is made at `/verify` or `/api/verify/credentials/[id]` by a moderator or admin.
- **Profile fields:** `profession` (free text, 1–40 chars), `years_band`, `languages[]` (`0015`). There is **no field** for register type (HPCSA vs SACSSP), focus areas, fees or availability.
- **Bookings:** `mode` is Call, Video or Text; `day` and `time` are **free text** (≤12 and ≤8 chars); status is `requested`, `confirmed`, `declined` or `cancelled` (`0017_bookings.sql`).
  - There is **no** timestamp for the session itself, no timezone, no reminder, no no-show status, and no link to a consent or a note.
- **`/expert` today** (`src/routes/expert/+page.server.ts`):
  - lists open, broadcast or fallback Tier-1 tickets (metadata only, 50 max);
  - shows his claimed tickets, each with a lease (`0021`);
  - has actions `progress`, `oncall`, `book` (confirm/decline), `claim`, and `view`, which requires a typed reason, is audited, and decrypts the content.
  - It works without JavaScript (plain forms).
- **No calling code at all** (no `RTCPeerConnection` or `getUserMedia` in `src`).
- **No note, consent-per-session or referral objects** exist for consultations.
- **Existing proposals (not approved, not built):**
  - `docs/proposals/expert-assignment.md`: fewest-active-first ordering for non-urgent matching, and a load cap that never removes anyone from Tier-1.
  - `docs/proposals/staff-trust-screens.md`: ST1 what the system watches, ST2 my record, ST3 rules page and banner, ST4 status strip, ST6 practice shifts, ST7 exposure and breaks.
  - `docs/legal/staff-lawful-basis.md`: staff lawful bases waiting on the lawyer.

## Skeleton: source rules each unit must honour (A, from sources)
- **HPCSA Booklet 10** (revised Dec 2021, SADA mirror):
  - **Consent** "can be obtained in writing or recorded orally". It must cover: the identities of patient and practitioner; the practice number; the types of transmission; security measures; material risks to confidentiality; secure storage of recordings; encryption; and the patient's express consent to transmit his medical information.
  - **Verify four things:** "the location of the consulting healthcare practitioner; the identity and qualifications of the consulting healthcare practitioner; the identity of the patient; and the location of the patient".
  - **Prescribing:** "Treatment, including issuing a prescription, based solely on an online questionnaire, does not constitute an acceptable standard of care." A documented medical evaluation is required first.
  - **Records:** kept "at the same standard of care as face-to-face". They include communications, prescriptions, results, evaluations and records of consent.
  - **Platforms:** "The usage of social media platforms for the purpose of Telehealth is not desirable." Transmissions must be encrypted; access is password-protected.
  - **Registration:** only registered, competent practitioners. Cross-border practitioners must register with their home regulator **and** the HPCSA.
  - **Prior relationship:** "desirable … not a compulsory requirement".
- **APA/ATA telemental health best practices (Mar 2022):** verify and document where the patient is at the start of every session; have an emergency plan; document consent.
- **HPCSA Booklet 4 (Dec 2021):** consent for each intervention; reviewed when circumstances change; written for significant risk or research; the patient may withdraw at any time.
- **HPCSA record keeping (updated 10 Nov 2022):** at least 6 years after the record goes dormant; for mentally incapacitated patients, their lifetime.
- **NHA s14:** disclosure needs written consent, a court order, a law, or a public-health threat. **s15:** access between providers is allowed in the man's interest.
- **Registers:**
  - HPCSA **iRegister**: search by surname, full names, registration number or register; status shows active, erased or suspended (secondary source).
  - SACSSP "Find a Professional": search by first name or surname (fetched earlier).
- **Technology:** WebRTC is a W3C Recommendation (13 Mar 2025); `RTCPeerConnection` is Baseline Widely available since Sept 2017. Passkeys: WebAuthn Level 3 is a Recommendation (25 Aug 2026).

## Skeleton: open decisions (collected, not yet asked)
1. **[OPERATOR]** May a pro start a conversation with a man? (Open in the Master Decision Record.)
2. **[OPERATOR]** Language of the pro interface: English only, or all 5?
3. **[LAWYER]** Who holds the clinical record: the practitioner, or MCSA on the practitioner's behalf as an operator under POPIA s21? And what happens to custody when a pro leaves?
4. **[OPERATOR, CLAUDE.md §12.3]** The call infrastructure. WebRTC needs a relay (TURN) server: self-hosted in Johannesburg, or a vendor. It's a new dependency or service either way.
5. **[OPERATOR + LAWYER]** Live captions during a consultation. Browser speech recognition may send audio to the browser vendor, which would move clinical audio off-shore (POPIA s72). Options: on-device only, an in-country provider, or none.
6. **[CLINICIAN]** The emergency-plan wording, and who the pro calls if the man is in danger mid-call.
7. **[OPERATOR]** Periodic re-verification of registration, e.g. yearly or on every sign-in to the verify flow.
8. Payments, fees and the no-show penalty stay **off** (earlier decision); the spec shows where they plug in.

9. **[OPERATOR, recorded 29 Sept] AI transcription and summary are now in scope.** This **reopens a locked decision** ("completely AI-free" except accessibility AI). CLAUDE.md §12.5 means Claude Code needs an operator addendum before building it. The crisis-path rule is unchanged: no AI on the crisis path.
10. **[LAWYER + REGULATORY] Medical-device status.**
    - NHS England's ambient-scribing guidance (v2) says generative-AI summarisation "likely would qualify as a medical device", requires the user to "review and approve any product outputs", and asks for clinical-safety and data-protection assessments. *Found by a research agent; not re-fetched by me.*
    - SAHPRA's MD08-2025/2026 requires authorisation for AI/ML devices that meet the medical-device definition.
    - **Whether a consult-summary tool meets that definition in SA is not known.** A regulatory adviser must answer it before real use.
11. **[OPERATOR + LAWYER] Where it runs.** Transcription and summarisation of a clinical conversation means health information (special personal information) being processed. Options: on-device (limited on cheap phones), an in-country cloud region, or an offshore provider (triggers POPIA s72). No provider has been researched yet for SA-language speech-to-text or in-region summarisation.
12. **[OPERATOR]** Does the man get to read, correct or refuse his transcript and summary? (Recommended: yes, he can read it, and correction requests are logged.)
13. **[OPERATOR]** Is the audio discarded straight after transcription? (Recommended: yes. The earlier decision was that calls are not recorded.)

14. **[OPERATOR, recorded 29 Sept] The AI practice assistant (P15) is in scope, with human review and sign-off of everything it does.** Together with P8a, this shifts MCSA from "AI-free" to "AI does the admin, people make every decision, and the crisis path stays AI-free".
    - That is the hybrid the Strategic Entry Brief recommended for an AI-framed competition.
    - **The locked decisions and the submission wording need updating to match.** Until then the two contradict each other.
15. **POPIA s71** (popia.co.za): a man "may not be subject to a decision which results in legal consequences … or which affects him … to a substantial degree, which is based solely on … automated processing". The safeguards include "an opportunity … to make representations" and "sufficient information about the underlying logic". Human sign-off on every action is how P15 stays outside "solely automated". **[LAWYER]** to confirm.

**Out of scope for this pass:** payments; visual design.

**Roadmap (after the pilot; red-team, low):**
- **E-prescribing:** worth reconsidering for psychiatrists. A vendor blog says Regulation 33 allows electronic scripts with an advanced electronic signature; that is a secondary source, and the regulation itself hasn't been read.
- **SMART on FHIR app connections:** each needs approval under NHA s17(2)(i).
- **Lab results coming into the record** (e.g. lithium levels).
- **Mental Health Care Act admission guidance:** guidance only, no AI, and it must never gate the crisis path.

**Evidence the spec can cite for P8a and P15 (verified):**
- JAMA Network Open, 2 Oct 2025: a multicentre **before/after quality-improvement study** (not a randomised trial) of 263 clinicians. Burnout fell **from 51.9% to 38.8%** after ambient AI scribes were introduced, and after-hours documentation dropped 0.90 hours a week.

**Change log:**
- **29 Sept:** an adversarial research agent found 22 gaps in the pro-facing technology.
- I re-verified 4 of its sources myself: Pfizer's PHQ/GAD-7 terms, the Stanley-Brown licence, the JAMA AI-scribe study, and Home Affairs pricing. **All 4 matched.**
- The gaps were grouped into P17–P23 plus a roadmap.

---
## Skeleton verification block (separate from generation)
**Build facts re-derived by grep from the frozen snapshot:**
- the `StaffRole` line (`authz.ts:13`);
- the role CHECK constraint (`0003_operational_core.sql:9`);
- credential kinds and the 5 MB limit (`0015:28,31`);
- expert status values (`0015:59`);
- booking columns and statuses (`0017:10–13`);
- `LIMIT 50` (`expert/+page.server.ts:27`);
- the five actions `progress`, `oncall`, `book`, `claim`, `view` (lines 46, 57, 63, 72, 80);
- zero `RTCPeerConnection`/`getUserMedia` in `src`;
- no focus-area, fee or availability column in `0015`.

**Candidate defects:**
1. **REAL, fixed.** "Roles … (`authz.ts:13`)". That line lists only the staff roles, not `member`. Now cited to `0003_operational_core.sql:9` as well.
2. **REAL, fixed.** "14 journeys" was stale after P8a was added. Now 15 journeys and 19 units.
3. **DISMISSED.** "`/expert` works without JavaScript". Evidence is the code comment "plain forms; work without JS" (`+page.server.ts`). It is not re-proven by a no-JS run here, so it is flagged **[inspection-only]** until U13 runs it.
4. **DISMISSED.** The APA/ATA and NHS summaries came from a research agent. They are labelled as such; re-fetching them is scheduled for Lens A.

**Result:** the skeleton matches the plan (19 units, all present once). Ready to fill P1.

---
# FILLED UNITS

## P16 — Records and filing (generation block)
*Operator, 29 Sept: "maintain filing and all that it does in a state of the art way without violating the POPIA".*

**Limitations first.**
- The POPIA and NHA text below was fetched on 29 Sept 2026. POPIA came from popia.co.za, a secondary compilation; the NHA from health.gov.za.
- This is an engineering reading of the law, **not legal advice**. Items tagged **[LAWYER]** must be answered before real patients.

### The legal rules the filing system must obey (A, quoted from source)
| Source | Rule (quoted) | What the filing system does about it |
|---|---|---|
| **NHA s13** | "a health record containing such information as may be prescribed is created and maintained … for every user of health services" | One record per man per practice, opened at his first consultation |
| **NHA s17(1)** | "control measures to prevent unauthorised access to those records and to the storage facility in which, or system by which, records are kept" | Deny-by-default access; every access logged (C3) |
| **NHA s17(2)(b)–(d)** | Offences: "falsifies any record by adding to or deleting or changing any information"; "creates, changes or destroys a record without authority"; "fails to create or change a record when properly required" | **Append-only records**: nothing is edited or deleted in place, and every change is a signed amendment (C1) |
| **NHA s17(2)(f)** | Offence: "without authority, copies any part of a record" | Downloads and exports only by an authorised person, each one logged; no copy-paste export of whole records |
| **NHA s17(2)(g)** | Offence: "without authority, connects the personal identification elements of a user's record with any element of that record" | **Identity kept apart from clinical content**, joined only by an opaque reference; re-joining is authorised and logged (C2) |
| **NHA s17(2)(h)–(i)** | Offences: unauthorised access to "a record or record-keeping system", and unauthorised connection of "any part of a computer or other electronic system on which records are kept" | No third-party plug-ins or integrations on the records system without an approved contract (s21) |
| **POPIA s14(1)** | Records must not be kept longer than needed, except where "retention of the record is required or authorised by law" (and three other exceptions) | A retention rule on every record type (C5) |
| **POPIA s14(4)–(5)** | "destroy or delete … or de-identify it as soon as reasonably practicable", "in a manner that prevents its reconstruction in an intelligible form" | Automatic end-of-retention destruction that can't be reversed (C5) |
| **POPIA s14(6)** | Processing must be restricted when accuracy is contested, when information is kept only as proof, and in similar cases | A "restricted" state on a record (C6) |
| **POPIA s19** (fetched by a research agent) | "appropriate, reasonable technical and organisational measures", and safeguards regularly verified and updated | Encryption, access control, testing (C3, C4, C9) |
| **POPIA s21** (verified earlier) | A written contract with any operator | Any storage or AI provider gets a signed operator agreement before it touches records **[LAWYER]** |
| **POPIA s22** | Notify the Regulator and the data subject after a compromise. *(The wording "as soon as reasonably possible" is taken from the build's runbook; s22 itself was not fetched this session.)* | Existing `docs/runbooks/breach.md` (draft) |
| **POPIA s23(1)** | The man may ask for his record "including information about the identity of all third parties, or categories of third parties, who have, or had, access to the information" | **"Who has seen my record" screen**, built from the access log (C7) |
| **POPIA s24** | He may ask to "correct or delete" information that is "inaccurate, irrelevant, excessive, out of date, incomplete, misleading or obtained unlawfully". If it isn't corrected, attach "an indication that a correction … has been requested but has not been made", and tell others it was disclosed to | Correction-request workflow (C6) |
| **POPIA s71** (verified earlier) | No decision based "solely" on automated processing | AI filing suggestions are drafts until a person signs them off (C8) |
| **HPCSA record keeping** (updated 10 Nov 2022) | Adults: at least 6 years after dormant; minors: until 21; mentally incapacitated: lifetime | The retention rules in C5 |

### What the build already does (A, from code)
- **Separate stores, no foreign keys between them.**
  - `clinical.crisis_tickets.account_ref` is "pseudonymous, no FK" (`0004_clinical_crisis.sql:39`).
  - `review_items.post_ref` is linked "by value, no FK across stores" (`0007:48`).
  - That is the NHA s17(2)(g) separation, already built.
- **Field-level AES-256-GCM** on clinical fields (`src/lib/server/crypto.ts:5,18`).
- **Justification checkpoint and audit entry** before any clinical content is decrypted (`src/routes/expert/+page.server.ts`, `view` action).
- **Hash-chained, append-only audit log** (`0002_audit_chain.sql`; the fault-injection run detected tampering; U0).
- **`no-store` caching** on feed and room responses and on the export (`api/feed`, `api/rooms/[id]/posts`, `api/me/export`).
- **A self-export route** (`/api/me/export`) and a deletion request (`0008_deletion_request.sql`).
- **Breach runbook draft** (`docs/runbooks/breach.md`).
- **Not built:** consultation records, notes, amendments, retention rules for clinical records, a restricted state, correction requests, a "who has seen my record" view, document upload for men, and records custody.

### The design: state-of-the-art controls
- **C1 Append-only record with signed amendments.**
  - Each entry (note, signed transcript, signed summary, consent, referral, uploaded document) is a version-stamped entry with a content hash, linked into a per-record hash chain (the same pattern as the audit log).
  - A correction is a new entry pointing to what it corrects, with author, time and reason. The original stays readable to authorised people.
  - Signing off an entry locks it.
- **C2 Identity separated from content.**
  - The operational store holds who the man is.
  - The clinical store holds only an opaque reference and encrypted content.
  - Joining the two happens server-side only, for an authorised person, with a logged reason.
  - The keyword pre-sort and analytics never see clinical content.
- **C3 Access.**
  - The treating professional sees his own patients' records. Anyone else needs the man's consent (NHA s14) or a logged emergency justification.
  - Staff sign in with MFA (passkeys planned), under least privilege (NIST 800-53 AC-6).
  - Every open, download and print is logged.
- **C4 Encryption and keys.**
  - Field-level AES-256-GCM (built), with a **key per record** (new).
  - Keys are held in a key-management service, not in `.env`, in production **[OPERATOR: provider choice, CLAUDE.md §12.3]**.
- **C5 Retention and destruction engine.**
  - Every record type carries a rule: legal basis → period → trigger → action.
  - Clinical record: HPCSA's 6 years after dormant; lifetime where the man is recorded as mentally incapacitated **[CLINICIAN: who records that, and how]**.
  - Stored copy of his ID document: kept until he withdraws permission, as he chose. His identity **details** stay in the clinical record for the full retention period.
  - At the end, **crypto-shredding**: destroy the record's key so it can't be reconstructed (s14(5)), then purge the ciphertext. The deletion is logged, and a destruction certificate is produced.
  - Backups: the key-destruction approach means copies in backups become unreadable too.
  - Whether crypto-shredding meets NIST SP 800-88 Rev 2's sanitisation categories is **NOT CONFIRMED**. Read the standard before relying on it.
  - **Legal hold:** a flag set by an authorised person (for example on a court order) pauses destruction, with a logged reason.
- **C6 Correction and restriction.**
  - The man sends a request from the app. The professional decides: correct (by amendment), keep (with the man's statement attached), or restrict.
  - Anyone the information was disclosed to is told (s24).
  - A disputed or proof-only record shows **Restricted** and can't be used for anything else (s14(6)).
- **C7 The man's view of his record.**
  - He can read it, download it, and see **who has accessed it**: the list of people or categories from the access log (s23(1)).
  - Plain language, in his languages. Available offline only if he chooses to download it.
- **C8 AI in filing.**
  - AI may suggest tags, file placement and draft summaries **only**. Every suggestion is stored as a draft and signed off by a person before it becomes part of the record (s71; P8a; P15).
  - AI only sees records the signed-in professional is allowed to see.
  - Processing runs on-device or in-country, unless the man separately consents to it leaving the country (s72) **[OPERATOR + LAWYER]**.
- **C9 Documents and uploads.**
  - Allowed types: PDF, JPEG, PNG, with size limits (as the credential upload already does).
  - **Hidden photo data is stripped on upload**, e.g. GPS location in phone photos. This is data minimisation.
  - Malware scanning **[OPERATOR: new dependency, CLAUDE.md §12.3]**.
  - Stored encrypted, never at a public URL.
- **C10 Standard format for future moves.**
  - Records are shaped like HL7 FHIR R5 resources (Encounter, Composition, DocumentReference, Consent). A referral or practice move can then be exported in the international health-data format later.
  - No FHIR server is needed for the pilot.
- **C11 Custody when a professional leaves or MCSA closes.**
  - Records stay retained for their full period, and open patients are handed over.
  - **[LAWYER]** decides who is the responsible party: the professional, or MCSA acting as his operator under s21.
  - **[LAWYER]** also decides what happens if MCSA closes.
- **C12 Requests for access to information (PAIA).**
  - A PAIA manual and a named Information Officer. This comes from `docs/runbooks/breach.md` and the Data-Lifecycle doc; whether the PAIA manual is legally required is **[LAWYER, confirm]**.
- **C13 Low data, low storage, shared phones.**
  - Clinical pages are `no-store`, so nothing clinical sits in the phone's cache by default.
  - A man's download is his choice, with its size shown.
  - A professional's device keeps no offline clinical copies.
- **C14 Proof it works (for Claude Code and the judges).** Tier-1 tests:
  - no update or delete on record entries;
  - an amendment keeps the original;
  - a retention rule destroys the key and the content can't be read afterwards;
  - legal hold blocks destruction;
  - the access log lists every reader;
  - an unauthorised read is refused and logged;
  - an AI draft can't be read in the record until signed off;
  - uploads have their hidden photo data stripped.

### What the judges see
One screen for a man's record with its version history, a **"who has seen my record"** list, a retention label on each entry, and a test report showing the offence list in NHA s17(2) turned into automated tests. **This is the kind of evidence a device and regulatory panel recognises** (judgment).

## P16 — local check (verification block)
**Re-derived:**
- **Every quoted clause matches its fetched page:** NHA s13 and s17 from health.gov.za on 29 Sept; POPIA s14, s23 and s24 from popia.co.za on 29 Sept; s21 and s71 from my earlier fetches this session; s19 from a research agent's fetch (popia.co.za).
- **Build facts re-grepped:**
  - `crypto.ts:5,18` (AES-256-GCM);
  - `0004:39` ("pseudonymous, no FK");
  - `0007:48` ("by value, no FK across stores");
  - `no-store` on `api/feed`, `api/rooms/[id]/posts`, `api/me/export`;
  - `docs/runbooks/breach.md` exists (draft).
  - No EXIF handling in `src`, so the photo-data stripping in C9 is new.

**Candidate defects:**
1. **REAL, fixed.** The s22 row first said "as soon as reasonably possible" as if quoted from POPIA. I haven't fetched s22 itself this session; that wording comes from the build's runbook. The row now says so.
2. **DISMISSED.** "Crypto-shredding meets s14(5)" is labelled design, and the NIST 800-88 fit is marked NOT CONFIRMED, so it isn't asserted.
3. **DISMISSED.** "Lifetime retention if mentally incapacitated" is quoted from the HPCSA guideline fetched earlier. The **[CLINICIAN]** tag covers how that status is recorded.
4. **DISMISSED.** FHIR R5 "current" comes from a research agent (hl7.org ballot page). Low stakes; C10 is a "shaped like" design choice, not a certification claim.

**Result: P16 frozen.** Blind-risks 1, 2 and 6 checked. Units frozen: 1 of 21.
