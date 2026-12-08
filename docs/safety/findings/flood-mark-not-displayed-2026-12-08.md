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

**The label's own hazard (UCA-22c, L930e gate):** when many real men share one address (the shared 'unknown' bucket
when the client-address header is missing; Fly with `ADDRESS_HEADER` unset, where every request can carry the proxy's
address; carrier-grade NAT), real tickets from different men get the same `floodGroup`. Shown as "one group", a machine
guess would sit inside a human's triage decision and invite him to discount real Tier-1 requests. So, before any label
ships:
- `floodMark` marks nothing when the source is 'unknown', and marking is switched off unless the deployment's address
  source is trusted (`ADDRESS_HEADER` set AND the first-deploy probe passed, recorded in `docs/deploy/render-setup.md`);
- the wording says "possible same-source group, unverified", never "fake", "spam" or "flood";
- the clinician and the moderation lead sign the wording (`config/flood.v0.json` already says they review how grouped requests are shown).

**Related:** on the proposed Render deployment the mark is keyed on `CF-Connecting-IP`; if the edge passes a client's
copy through, a forger can split one burst into many unmarked tickets (`docs/deploy/render-setup.md` §5 step 3 checks
this at the first deploy).
