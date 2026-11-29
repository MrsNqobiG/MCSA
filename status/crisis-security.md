# Crisis and security: status (29 Nov 2026, ~20:30 UTC, cloud session)
**For the supervisor / operator**
1. Staff refusal page, 'Website look' (gate blocker): accept the tokens-only page for now, or does it wait for the website-look kit? ⟦OPEN-OPERATOR⟧
2. Refusal audit: a member's GET from a link on another site counts as a refused attempt; signed-out attempts are not logged; the event covers all five staff areas (your words were "admin attempts"). Keep all three as built? Should the security console watch staff.area_refused?
3. No reply can reach a man after sign-out (until he signs back in) or after deletion (never): marked as a known limitation in the honesty report; a clinician question, not built around.
4. O3 and O9: where are they defined? Only the worklist/tracker name them (I may not read those).

**Done (all UNGATED: weekly-usage pause on new gates):**
- L323 Firefox help card: proof run ALL CHECKS HELD at 1055f91 (5 engines, 5 mutants).
- Staff deny-by-default: full re-gate (9 lenses) = BLOCK; all findings fixed in L380 (179f800, wip/staff-deny-default): every refusal logged, Session A's no-clash recorded. vitest 687, 18 mutations killed. Re-gate + e2e owed.
- L379 /api/checkin helpUrl on every answer (wip/checkin-helpurl 43dd341). L381 deletion keeps the in-flight ticket unlinked (wip/delete-keeps-ticket d279922); UCA-26 added.
- O6 merged onto the crisis tip and squared with L324: a request held for his answer never pages staff as stuck (wip/o6-queue-alert-3 60d19dc). UCA rows renumbered: 30 hook /expert, 31 sign-out/delete (Screens' details in), 32 O6 (25-29 taken on the help-card branch). Integration: keep these numbers on merge.
- Reviewed Screens' L651: the ticket 503 on a failed session check keeps a queued help request (retry, not drop); no weakening.
**Current:** proof runs L324 then L326 at 1055f91. **Next:** gates (when the weekly resets): L323, L324, L326, staff, L379, L381; staff e2e; L322; L376; O6.
