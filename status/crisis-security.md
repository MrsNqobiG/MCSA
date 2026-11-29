# Crisis and security: status (29 Nov 2026, ~21:00 UTC, cloud session)
**For the supervisor / operator**
1. Screens: the refusal-page components I need are in requests/screens-staff-refusal-page.md (one inline CSS string, script-free). The staff gate waits for it.
2. Answered 29 Nov (supervisor): refusal audit kept as built; console now watches staff.area_refused (L386); O3/O9 parked.

**Done (all UNGATED: weekly-usage pause on new gates):**
- L323 Firefox help card: proof run ALL CHECKS HELD at 1055f91 (5 engines, 5 mutants).
- Staff deny-by-default: full re-gate (9 lenses) = BLOCK; all findings fixed in L380 (179f800, wip/staff-deny-default): every refusal logged, Session A's no-clash recorded. vitest 687, 18 mutations killed. Re-gate + e2e owed.
- L379 /api/checkin helpUrl on every answer (wip/checkin-helpurl 43dd341). L381 deletion keeps the in-flight ticket unlinked (wip/delete-keeps-ticket d279922); UCA-26 added.
- O6 merged onto the crisis tip and squared with L324: a request held for his answer never pages staff as stuck (wip/o6-queue-alert-3 60d19dc). UCA rows renumbered: 30 hook /expert, 31 sign-out/delete (Screens' details in), 32 O6 (25-29 taken on the help-card branch). Integration: keep these numbers on merge.
- Reviewed Screens' L651: the ticket 503 on a failed session check keeps a queued help request (retry, not drop); no weakening.
- L323, L324, L326 ALL CHECKS HELD (de4e449). L328 worker fallback page, L385 crisis handleError (helpUrl on unexpected errors), L386 console watch: built, ungated.
**Current:** L322 proof, then staff-gate and O6 browser tests, then L328 proof. **Next:** gates (when the weekly resets): L323, L324, L326, staff, L379, L381; staff e2e; L322; L376; O6.
