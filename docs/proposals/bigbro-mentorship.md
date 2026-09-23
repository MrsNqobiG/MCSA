# Proposal — "My grootman" (A25) and mentorship · §12.6 STOP POINT — operator approval before anything is built

*CLAUDE.md §12.6: "A22/A25 (bigbro/mentorship screens): propose design (mentor never handles crisis alone — NODE A14 escalates to A7), get approval." The design's A25 (`docs/extracted/screens/A25-my-grootman.html`) is a static card for one hard-coded mentor ("James", "14 years sober · father of three"), a last message, a Reply button that opens the demo DM, a "Thursday works" button with no handler, six call marks, and the line "supervised by the mentor team". Nothing about how a man gets a grootman, who a grootman is, or what happens when a mentee is in danger. This is that design, for approval. Nothing here is built.*

## What a grootman is (proposed)

A **verified member**, not a professional: a man who has been in the rooms for a while, is vouched for by the mentor team, and has agreed to a short written set of rules. He is **never on the crisis path**: NODE A14 routes any crisis he meets to A7 — the numbers first, a Tier-1 ticket to the on-call experts alongside if the man has Crisis-features consent — and the grootman is told, in plain words, that this is what happened and that it is right.

Roles and trust:
- Grootman is a **role flag on a member account** (`operational.accounts.mentor_status`: none | applied | active | paused), set only by the mentor team (a moderator/admin decision with a note, the `verification_decisions` pattern), never self-assigned. Pausing is immediate and silent to the mentee beyond "James is taking a break; the mentor team will match you again".
- He holds **no privilege**: no queue, no clinical record, no ticket, no MFA requirement (nothing to protect on his side beyond his own account). He sees his mentee's handle and the thread — exactly what any DM partner sees.
- The **supervision** line on A25 is real only if the mentor team exists: a moderator can open a mentor thread with a logged reason (the justification checkpoint) — the same control as opening the reports queue — and the mentee is told on A25 that the thread is supervised (the design already says so). This is the one place a third person can read a DM; it must be in the SC1 notice for mentors and on the mentee's A25.

## How a man gets one (proposed)

1. **Ask**: a button on A25 for a man without a grootman — "Ask for a grootman" — records a request (room interests from his joined rooms; no health data; no presenting issue).
2. **Match by a person**: the mentor team pairs him on `/moderate` (a "Grootman requests" section: the man's handle, his rooms, waiting since; the active grootmen with their current load — a hard cap of 3 mentees each, config) and confirms with a note. No algorithm; the MDR's "fewest active conversations first" is shown as a sort order for the human, not a decision.
3. **The thread**: a DM thread opened *by the system on the mentee's behalf* with `opened_by = mentee` (so the grootman may answer under the existing rule that staff never initiate — a grootman is not staff, but the same conservatism applies). The A19 "Grootman" filter then means what the design meant.
4. **"Thursday works"** = a booking with the grootman: the existing `operational.bookings` with the grootman as the expert side (the table needs `expert_account_id` to accept a mentor — a CHECK change), confirmed from A25.
5. **Ending it**: either side can end the pairing from A25 with one tap (recorded, no reason required); a report on the thread goes to the reports queue as any DM report does.

## What never happens

- A grootman never receives a crisis ticket, never sees a check-in, never sees why a man asked for a grootman.
- The distress nudge in the thread (the design's) and the help route on every screen stay; a grootman's thread gets one extra line under the composer: "If he sounds in danger, tap Talk to someone — that reaches the on-call team; you don't have to carry it" (`⟦COPY-UNREVIEWED⟧`).
- Nothing about mentees is used to profile, rank or recommend.

## Tests that would ship with it

Pairing only by a person with a note; the cap; a grootman cannot open a thread first; ending is one tap either way; a crisis in a mentor thread follows exactly the A7 path (numbers first, consented ticket); supervision reads are logged with a reason and shown to the mentee.

## Decision requested

1. Approve the model (a vouched member, not a professional; matched by the mentor team; supervised threads).
2. The mentee cap per grootman and whether the mentor team is the moderators or a separate role.
3. The written rules a grootman agrees to (operator + clinician; they are the SC1 notice for this role).
