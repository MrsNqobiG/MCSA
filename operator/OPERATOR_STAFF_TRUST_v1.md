OPERATOR: Staff trust addendum — notice and consent for professionals, transparency, signed clinical rules, claim leases · v1 · 23 Sept 2026

Operator message, precedence 1 under CLAUDE.md §1. Adds scope; weakens no [LOCKED] item. **Everything here runs after the 25 Sept submission, except ST-NOW**, which is one line of documentation. After submission, **ST5 runs first** because it closes a safety gap on the Tier-1 path.

## Why
Clinicians and moderators trust a system that protects them, never surprises them, and leaves the clinical judgment visibly theirs. Each block below makes one of those properties observable in the app itself, rather than asserted in a document.

## What was measured, 23 Sept (read from the code, not assumed)
- **Claimed tickets never expire.** In `src/lib/server/triage.ts`, `claimTicket()` sets `status = 'claimed'`; `sweepTimeouts()` only acts on `status = 'broadcast'`. An expert who claims a Tier-1 ticket and then loses connection leaves it claimed indefinitely, and no fallback fires. This is a gap in the crisis spine.
- **The design has no notice or consent step for professionals.** E1 (practice details) → E2 (credential upload) → E3 (status). There are no moderator onboarding screens at all.
- **E2's copy makes a retention promise the documents contradict.** E2 says credentials are "Reviewed by hand within five days, then deleted." The project documents say credentials are kept "for accountability", duration unspecified (CLAUDE.md Appendix blind spot #9). The same kind of conflict as A2's "12 months" wording.
- **E3's copy makes a promise the build must keep:** "Your name and registration stay off the profile."
- **The member consent mechanism is reusable.** `src/lib/server/consent-wording.ts` records the exact wording shown, versioned by a content hash, as append-only consent records. Staff notices and consents use the same mechanism with their own purpose set — no parallel system.

## Rules for every block [LOCKED for this addendum]
1. **No model** in any block. Everything here is rules, records and display.
2. **Staff transparency never exposes a man.** No staff view shows another person's content, identity, check-ins or ticket text beyond what that staff member is already authorised to see. Every new view is server-side authorised, and a test proves each one refuses what it must refuse.
3. **Notice is not consent.** Processing a professional must accept in order to work — their account, credentials, audit trail, and the monitoring of privileged actions — is presented as a **notice they acknowledge**, never as a "consent" they could decline. Calling a condition of work "consent" is not voluntary consent and would mislead them. Genuine consent is used only for purposes they can decline **without losing access**. The lawful basis for each processing purpose is a lawyer's decision (SC0).
4. **Clinical parameters are not changed by this addendum.** The Tier-1 timeout, tiers, thresholds and phrase lists stay as they are. New timing values introduced here are `⟦CLINICIAN-UNSIGNED⟧` config.
5. **New screens not in the mock-up are proposed and approved before they are built**, the same rule as A22/A25. They follow the design system and the accessibility addendum's Block H.
6. **Stop points apply:** §12.3 for any dependency, §12.5 for anything that would weaken a [LOCKED] item.

## ST-NOW — record the claim-lease gap in the submission [pre-submission, documentation only]
Add one line to the submission pack's known limitations, in plain words: *a claimed Tier-1 ticket does not yet expire if the expert who claimed it loses connection; unclaimed tickets do fall back to the backup roster.* No code change before submission — the crisis spine is verified green, and a same-day change to it risks the one path that must work.

## ST5 — Claim leases: a dropped claim can never strand a man [first after submission; Tier-1, test first; touches `triage.ts` — this block only]
A claim becomes a lease. A claimed Tier-1 ticket must show a progress event — first contact made, or an explicit "still with him" confirmation from the expert — within a lease period set in `config/triage.v0.json` as `claimLeaseSeconds`, `⟦CLINICIAN-UNSIGNED⟧`. If the lease lapses with no progress event, the ticket returns to broadcast, the backup roster is alerted exactly as for an unclaimed ticket, the expert is told, and both the lapse and the return are written to the audit log.
- Tests, written first: claim then silence → the ticket returns and the fallback path fires; claim then progress within the lease → the ticket stays claimed; the lease cannot lapse while a progress event is being recorded (no race); the monitor's `tier1_unclaimed` and `fallback_fired` detectors see a returned ticket exactly as they see an unclaimed one.
- **The language matters.** The expert sees "returned to the queue so he isn't left waiting". Never "you failed" or "missed". A fallback is the system working.
- Structural change on the crisis spine: it travels alone, and every existing Tier-1 test must pass unchanged.

## SC — Notice and consent for professionals and moderators

**SC0 — Lawful basis [STOP POINT — lawyer].** For each processing purpose involving staff — account, credentials (Data-Lifecycle type 7), audit trail, monitoring of privileged actions, practice-shift records, any optional purposes — list the proposed POPIA lawful basis and bring the list to me for a lawyer's review. The project's data-lifecycle document already cites the notice duty (s17–18). Do not build SC2–SC4 until the bases are confirmed. SC1 may proceed in parallel, because it is design only.

**SC1 — Screen design proposal [CC-DECIDES → APPROVAL].**
- **Experts:** insert a notice-and-consent step between E1 and E2 — before any credential leaves his phone.
- **Moderators:** a short onboarding flow of their own: role explanation, notice, optional consents, then first sign-in with multi-factor.
Propose both in the design system's own components and copy voice — plain, not kasi, since these are staff surfaces — and stop for approval. All drafted wording is `⟦COPY-UNREVIEWED⟧` until the lawyer has read it.

**SC2 — The notice, acknowledged and recorded.** The notice must state in plain language:
- what is recorded about them: account, credentials, every privileged action, and the justification they give before viewing a clinical record;
- **every detector that watches staff behaviour**, generated from ST1 so the notice can never drift from what actually runs;
- who can see each item;
- how long each is kept — `⟦OPEN — retention pending sign-off⟧` where not decided;
- their rights of access and correction (s23, s24);
- how to complain to the Information Regulator.

The acknowledgement is recorded through the existing consent-record mechanism, with a staff purpose set and a content-hashed wording version.

**SC3 — Optional consents, genuinely optional.** Only purposes a professional can decline without losing access — for example, being contacted for pilot feedback, or anonymised practice-shift performance used to improve training. Declining is one tap, is recorded, and changes nothing about their access. A test proves a professional who declines every optional consent can still complete every duty.

**SC4 — Changes and withdrawal.** When the notice wording changes, its content hash changes. Staff are shown what changed and must acknowledge the new version at next sign-in. Withdrawal of an optional consent is recorded and propagates, exactly as for members.

**SC5 — The E2 retention conflict [operator decision].** "Reviewed by hand within five days, then deleted" contradicts "kept for accountability". Bring me the two options — change the copy, or change the retention — and do not build the credential store's deletion behaviour until I choose. E3's promise ("Your name and registration stay off the profile") is enforced now: a test proves neither appears on any member-visible surface.

## ST1 — What the system watches you for (item 1)
A staff-visible page, **generated from the monitor's own detector configuration** — the same generate-don't-type pattern as the crisis card. For each detector that concerns staff behaviour: its name in plain words, what it reads, its threshold or floor, what happens when it fires, and that a human reviews every alert. An audit script fails the build if a detector exists that the page does not list. SC2's notice links to this page.

## ST2 — My record (item 2)
A read-only view of the staff member's **own** audit entries: event type, time, and the justification they themselves wrote. It never shows a man's content, identity or ticket text — ids only where needed, and nothing beyond what the staff member was already authorised to see at the time. Server-side authorisation on their own entries only. Tier-1 tests: staff A cannot read staff B's record through any route; the view exposes no field from the clinical store. The record also shows each time **their own account's decryption was paused** (if AD3 is built) and who confirmed or cleared it.

## ST3 — Signed clinical rules and a production gate (item 3)
- Every clinical config file — phrase lists, tier thresholds, timeouts including `claimLeaseSeconds`, check-in escalation — gains signature metadata: `signedBy`, the clinician's registration number, `signedAt`, and a hash of the exact content signed. A content change invalidates the signature automatically.
- **Production refuses to start** while any clinical config is `⟦CLINICIAN-UNSIGNED⟧` or its signature hash does not match its content, the same pattern as the `AGE_POLICY` refuse-to-start gate. Development and demo builds still start, with the existing demo banner and an "unsigned clinical rules" banner on staff screens.
- A staff-visible "Clinical rules" page lists each rule set, its version, who signed it and when. A "signature" here is a recorded attestation, not cryptographic signing; say so in the report. Cryptographic signing is a later decision.
- Tests: production start with an unsigned file fails; with a tampered signed file fails; with valid signatures succeeds.

## ST4 — Staff hear first when something is degraded (item 4)
A status strip on every staff screen, and a full status page, fed by the net-health detectors: roster coverage, whether Tier-1 alerts are being delivered, audit store health, audit-write buffer depth (AD1), queue backlog. Metadata only. A change to degraded is announced through an assertive live region (accessibility addendum H3). A ticket returned by ST5 appears here as well.

## ST6 — Practice shifts (item 6)
A practice mode where staff rehearse the full flow — receive, claim, justify, view, resolve, and a lapsed claim returning under ST5 — using synthetic tickets from the existing fault-injection seeds.
- **Separation is structural, not a flag in the same queue:** practice tickets live where the real queue cannot read them, and vice versa. Tier-1 test: a practice ticket can never appear in, be claimed from, or be counted by the real queue or the monitor, and a real ticket can never appear in practice.
- Every practice screen carries a persistent "PRACTICE — not a real person" marker, visually and to screen readers.
- Practice records are kept in their own log, not the real audit chain. A practice shift is the setting for the accessibility addendum's requirement that a staff member using assistive technology completes a full shift.

## ST7 — Capacity and exposure (item 7)
- **Assignment.** The Master Decision Record specifies load balancing by fewest active conversations first. Verify whether the current code does this and report. If it does not, propose it; the roster model's concurrent-load cap is the starting point.
- **Distressing-content exposure [CC-DECIDES → APPROVAL].** Propose a per-shift exposure limit for moderators reviewing the distress queue, set in config by me, not hard-coded. Also propose whether queue items open collapsed with a content note, so a moderator chooses when to read. Neither may ever delay or hide a Tier-1 ticket: the limit applies to the non-urgent review queue only.
- **Breaks.** When a staff member reaches a limit, the system offers a break and routes new non-urgent items to others. It never removes an on-call expert from Tier-1 broadcast without their action.

## Reporting
Every block writes a ledger entry in the L-format with a `GUARD:` line, and updates `SESSION_STATE.md`. The final honesty report gains a staff-trust section: what staff can see about themselves, what the system watches them for, the state of clinical signatures, and the claim-lease result.

## Operator decisions this addendum does not make
- The lawful basis for each staff processing purpose (SC0 — lawyer).
- The E2 credential-retention wording versus the documented retention (SC5).
- The claim lease period (clinician, with the Tier-1 timeout).
- Moderator exposure limits (ST7).
- **The written legal protocol for professionals** — mandatory reporting and duty to warn. No code in this file substitutes for it, and no registered professional takes a real shift until it exists.
