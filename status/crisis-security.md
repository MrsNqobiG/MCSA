# Crisis and security: status (30 Nov 2026, ~22:00 UTC, cloud session)
**For the supervisor / operator**
1. Operator answered 30 Nov: staff-page refusals capped per account (30 an hour singly, then one counted entry). Built in L395.
2. Still open for the operator: (a) wording for a refused help request the phone could NOT save; (b) /help's stale-while-revalidate=2592000: keep or drop?; (c) should the console also watch MEMBERS' refused attempts?; (d) a per-IP or global bound on refusal volume (accounts are free; per-account cap only).
3. For the lawyer (docs/legal/staff-lawful-basis.md): new row 13 (console watches staff) and Q7/Q8 (notice; plain account ids before WP-1).
4. Crisis wording in the worker's fallback pages and the close outcomes need a clinician.
**Done:** L395 staff gate 4 BLOCK fixed (wip/staff-deny-default 42a4bb6): cap, linear queue (no double writes after any stop), streamed export, console cut per source. vitest 716, audits 24/24, Chromium staff + export specs green.
**Current:** re-gate of L395.
**Blocked:** L326 proof failed (new kept-card e2e fails on all engines; plan N1/N10 stale), investigating next.
**Re-gates owed:** L324 (wip/ff-sw-proxy 6918b02); L323+L326+L328 (wip/l326-gate-fixes a3b7004); L381+L391+L394 (wip/delete-keeps-ticket cc17986). Never gated: L379, L385, L382 (O6), L322.
**Ready for Integration:** nothing gated clean yet.
