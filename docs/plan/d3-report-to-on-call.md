# D3: passing a report to the on-call professional (not built)

Agreed between the build sessions on 27 December 2026. It is not an operator decision. No code until the crisis work (`src/lib/server/worried.ts`) has landed.

- **The way in:** its own page, server-side only, for staff moderators, never room moderators. It calls `raiseWorry` with `from: 'staff'`. The reports page touches nothing clinical.
- **Its own daily limit:** `'staff'` has none in `worried.ts`. The number is not decided.
- **A `clientRef` with each send,** or a second press adds a second report.
- **The note is sealed in the clinical store.** No copy of it in the report's trail. The trail holds who passed it on and when.
- **The report stays open.** Passing it on decides nothing about the man.
- **Hidden until "Open to it?" is on** (`askOn` in `config/worried.v0.json`), as `desk.ts` does for "Invite him to talk".
- **Danger to somebody else:** nothing exists for it on the crisis side. The design is below, and the questions are in `docs/quality/signoff/items/clinician/D3-danger-to-others.md`. Until they are answered the page shows the police and ambulance rows, as `/worried` does, from the source that is there, never typed again.
- **Change with it:** the lines in `worried.ts` that say only a review decision sends `'staff'`.

## The interim design (27 December 2026)
It came from the supervisor session, which says that the operator asked for it and agreed to pass it on. It is a design to build and mark unsigned: no professional has signed it, and it is no yes to a merge.

**What the staff moderator does**
1. He picks "On-call professional (care or risk to others)".
2. He ticks who he is worried about: him, someone else, or both. The tick reads "Someone else may be in danger".
3. For someone else or both: "Does it sound like it could happen now?" Yes, No or Not sure.
4. He picks out the words that worried him, and may add a short note. He reports what he saw. He never rates how dangerous the man is.

**What happens then**
- Yes or Not sure: an urgent alert to every professional on call. No: the front of their ordinary queue. The professional alone decides how serious it is and what comes next.
- Other men don't see the post until a person has decided. He still sees it, with the help numbers. He is offered help first, and help is never blocked.
- Every step is logged. His words are never copied into the log or the report's trail.
- The professional sees the legal-open notice from `config/gbv.v0.json` until a lawyer has answered.

**It must not** label him or mark his profile (the mark belongs to that one report); warn, mute or block him because of the tick; contact the police or anybody outside MCSA by itself; or tell him that he was "flagged".

**What the build must solve first**
- Covering (L977, `src/lib/server/cover.ts`) works only for a post that the review queue has or had. A post that a moderator passes on may never have been there, so covering it needs a change, tested first. Who uncovers it when the professional has decided is not said.
- The urgent alert and "the front of the queue" don't exist for worries. Both are crisis code: agreed with the Crisis builder first.
- The words he picks out are the man's own, about how he may be. They go sealed into the clinical store only, and the form never keeps them in an address or on the phone.
- The moderator's form is not built yet. Without a place to send to, it could not be tested from end to end, and nobody could open it.
