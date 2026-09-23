# Report and proposal — expert assignment: first-to-claim today, "fewest active conversations first" in the MDR (ST7) · CC-DECIDES → APPROVAL

*Staff-trust addendum v1, ST7 "Assignment": "The Master Decision Record specifies load balancing by fewest active conversations first. Verify whether the current code does this and report. If it does not, propose it." Nothing here is built.*

## What the code does today (verified 23 Sep, read from `src/lib/server/triage.ts`)

- **Tier-1 tickets are broadcast, not assigned.** `raiseTicket()` sets `status = 'broadcast'` and a `timeout_at`; every active on-call expert sees the same list on `/expert`; `claimTicket()` is an atomic first-to-claim (`UPDATE … WHERE status IN ('open','broadcast','fallback')`); `sweepTimeouts()` moves an unclaimed ticket to `fallback` (the backup roster) after `tier1TimeoutSeconds`. This is what the MDR chose for crisis routing ("Tier-1 tickets broadcast to all on-call experts simultaneously, first-to-claim, with a timeout fallback" — `docs/converted/MCSA-Master-Decision-Record.md:594`) and it is correct for the crisis path: the fastest human wins, nobody waits for a scheduler.
- **There is no load figure anywhere.** Nothing counts an expert's active conversations; nothing orders experts by it. The MDR's "fewest active conversations first" (`:598`, `:631`) refers to the expert *side* — ordering experts for a man who is choosing one (A22) and for non-urgent matching — and is **not implemented**. A22 today shows the design's demo experts; `/api/experts` (M3.6) lists verified experts alphabetically.
- **Roster simulation** (`tools/roster-sim.mjs`, Block R) models a concurrent-load cap per expert for time-to-human estimates, but it is inert — it reads no live data and changes nothing.

So: **the crisis path does not do fewest-active-first, by design and correctly; the non-urgent expert ordering that the MDR asks for does not exist.**

## Proposal (non-urgent surfaces only — the Tier-1 broadcast is untouched)

1. **Define "active conversation"** as a booking (`operational.bookings`, M3.6) in status `confirmed` whose session time is within the last 7 days or in the future, plus any expert→member thread that has had a message in the last 7 days (once DMs exist, M5). Count per expert, server-side, in one query.
2. **Order A22 and any matching list** by: tag/language match first (the MDR's "tag-match then load"), then **fewest active conversations**, then handle — the two ordering keys are shown to the man in plain words ("Speaks isiZulu · has time this week"), never as a score.
3. **A concurrent-load cap** per expert (config, `config/roster-sim.v0.json` already holds the simulation's cap — reuse the value as the starting point, human-set): an expert at the cap is shown as "full this week" on A22 and receives no new booking, but **stays on the Tier-1 broadcast** — the cap never removes a human from the rescue path (addendum ST7: "It never removes an on-call expert from Tier-1 broadcast without their action").
4. **Tests:** ordering is by match then count; an expert at the cap is listed but not bookable; a Tier-1 ticket still reaches an expert at the cap; the count never reads message content (ids and times only).

## What this does not change

The Tier-1 timeout, the fallback, tiers, thresholds — clinical parameters stay as they are (addendum rule 4). Assignment of a crisis ticket stays first-to-claim.

## Decision requested

Approve the definition of "active conversation" and the cap's starting value, or state a different one; then the loop builds it with A22–A24 (M3.6).
