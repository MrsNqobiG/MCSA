# D3: passing a report to the on-call professional (not built)

Agreed between the build sessions on 27 December 2026. It is not an operator decision. No code until the crisis work (`src/lib/server/worried.ts`) has landed.

- **The way in:** its own page, server-side only, for staff moderators, never room moderators. It calls `raiseWorry` with `from: 'staff'`. The reports page touches nothing clinical.
- **Its own daily limit:** `'staff'` has none in `worried.ts`. The number is not decided.
- **A `clientRef` with each send,** or a second press adds a second report.
- **The note is sealed in the clinical store.** No copy of it in the report's trail. The trail holds who passed it on and when.
- **The report stays open.** Passing it on decides nothing about the man.
- **Hidden until "Open to it?" is on** (`askOn` in `config/worried.v0.json`), as `desk.ts` does for "Invite him to talk".
- **Danger to somebody else:** nothing exists for it. The questions are in `docs/quality/signoff/items/clinician/D3-danger-to-others.md`. Until they are answered the page shows the police and ambulance rows, as `/worried` does, from the source that is there, never typed again.
- **Change with it:** the lines in `worried.ts` that say only a review decision sends `'staff'`.
