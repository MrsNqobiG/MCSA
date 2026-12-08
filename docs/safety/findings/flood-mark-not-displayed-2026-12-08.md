# Finding: the flood mark is recorded but no person sees it (UCA-22b) — 8 Dec 2026

**Status:** OPEN. Owner: Crisis workstream. Found by the L930c quality gate (Integration and CI workstream).

**What:** `src/lib/server/flood.ts` marks a burst of help requests from one source as one group (`floodGroup`), so that
"the humans see it as one group instead of N separate emergencies". The mark is written to
`clinical.ticket_events.meta` (`src/routes/api/crisis/tickets/+server.ts`). No screen, queue loader or route reads it:
`grep -rn floodGroup src` finds only the writer and its type. So the hazard "an unauthenticated flood of fake requests
buries real ones" (STPA UCA-22, H1/H2) has no control that acts on it today.

**What would close it:** an expert/moderator queue label that shows the group. It must be display-only: no change to the
queue order, counts, tier, the Tier-1 broadcast or the alert outbox. Its test must show the queue order and the Tier-1
count are identical with and without a `floodGroup`.

**Related:** on the proposed Render deployment the mark is keyed on `CF-Connecting-IP`; if the edge passes a client's
copy through, a forger can split one burst into many unmarked tickets (`docs/deploy/render-setup.md` §5 step 3 checks
this at the first deploy).
