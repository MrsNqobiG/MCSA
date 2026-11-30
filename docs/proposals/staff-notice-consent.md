# Proposal — notice and consent screens for professionals and moderators (SC1) · CC-DECIDES → APPROVAL

*Staff-trust addendum v1 (23 Sep 2026), SC1. Design only; nothing here is built. SC2–SC4 wait for the lawyer's lawful-basis confirmation (SC0, `docs/legal/staff-lawful-basis.md`). Every line of copy below is `⟦COPY-UNREVIEWED⟧` until the lawyer has read it. Plain voice, not kasi: these are staff surfaces. Both flows follow the design system's own components (the A2 notice layout with tick-boxes, the A2b switch rows) and the accessibility addendum's Block H.*

## Rule that shapes every screen (addendum rule 3)

What a professional must accept to work — their account, their credentials, the audit trail of their privileged actions, and the monitoring of those actions — is a **notice they acknowledge**. It is never called consent and it cannot be declined while keeping the role. Genuine **consent** appears only for purposes they can decline **without losing access**, on a separate screen, with separate records.

## Experts — E1½, between E1 (practice details) and E2 (credentials)

Placed *before any credential leaves his phone*. One screen, the A2 layout (sections, then tick-boxes, then one button).

**Heading:** What we keep about you, and why

**Sections (each a short paragraph, generated where the addendum says so):**
1. *What is recorded* — your account and handle; the documents you upload and the registration number you give; every privileged action you take (opening a ticket, viewing a record, and the reason you type before you view one); when you are on call.
2. *What watches your actions* — the list is **generated from `config/monitor.v0.json`** (ST1) so it can never drift: for each detector that concerns staff — `decrypt_volume`, `justification_clustering`, `off_hours_privileged`, `claim_latency_drift` — its plain name, what it reads, and that a person reviews every alert. **Gap (L395, gate LEGAL-B):** the security console (`config/security-watch.v0.json` `kinds`: sign-ins, failed sign-ins, help requests read, exports and document views, tripwire touches, refused staff-page requests) also watches staff and is not in this list yet; whether the notice must name it is question 7 in `docs/legal/staff-lawful-basis.md`.
3. *Who can see each item* — the verification team sees your documents and registration; the operator and the monitor see counts and times, never a man's content; **members never see your name or registration** (E3's promise).
4. *How long* — credentials: kept for accountability, `⟦OPEN — retention pending sign-off⟧`; audit entries: `⟦OPEN⟧`; account: while it is active (Data-Lifecycle type 1).
5. *Your rights* — access and correction (s23, s24) through the privacy centre, the same as a member; how to complain to the Information Regulator (the mock-up's own sentence from S2, verbatim).

**Tick-boxes (acknowledgements, all required):**
- "I have read what is recorded about me and why."
- "I understand that my actions on men's records are logged and reviewed by a person."

**Button:** "I understand — continue to my documents" (→ E2). The acknowledgement is recorded through the existing consent-record mechanism with a **staff purpose set** (`staff_notice_read`, `staff_monitoring_acknowledged`) and the content-hashed wording version, so a changed notice is a new version he must acknowledge again at next sign-in (SC4).

**Optional consents (SC3) — a second, separate screen, the A2b switch layout, all default OFF:**
- "Contact me about pilot feedback" — `staff_contact_feedback`
- "Use my anonymised practice-shift figures to improve training" — `staff_training_analytics` (only after ST6 exists; shown greyed with "not yet available" until then)
Declining changes nothing; a test proves an expert who declines everything completes every duty.

## Moderators — a flow of their own (three screens, then MFA)

Today a moderator is a seeded account with no onboarding at all. Proposed, reached from an invitation link the operator issues (moderators are appointed, never self-registered):

1. **"What a moderator does"** — the role in plain words: you read reports men filed, not rooms; you decide keep or remove with a logged note; you never see a distress disclosure (a different queue, by construction); you never decide that a man is in crisis. The help numbers are yours too. (`docs/runbooks/moderator.md` is the long form.)
2. **Notice** — the same generated notice as E1½ with the moderator's items: reports queue views, decisions and notes, the reason typed to open a queue, the detectors that watch staff. Two acknowledgements, recorded as above.
3. **Optional consents** — the same SC3 screen.
4. **Sign in with a second factor** — the existing `/mfa/enrol` (M3.4).

## What changes in code when approved (for the loop that builds it)

- `consent-wording.ts` gains a staff purpose set whose wordings come from these screens' rendered text (generate-don't-type), versioned by hash exactly like the member set.
- A migration adds nothing new: `operational.consent_records` already holds purpose + granted + wording version per account.
- `authz.ts` gains one more gate after MFA: staff whose latest notice acknowledgement is not the current wording version are sent to the notice screen (SC4).
- Tests: the notice must list every staff-facing detector in the monitor config (ST1 audit); declining every optional consent leaves every duty reachable; a changed wording forces re-acknowledgement.

## Decision requested

1. Approve the two flows and the wording direction (then the lawyer reads the copy).
2. Confirm which purposes are *optional* (SC3) — the two proposed, or others.
3. Whether the moderator invitation is a link the operator issues, or a handle the operator pre-creates (today's seed does the latter).
