# Crisis and security: status (29 Nov 2026, ~17:30 UTC, cloud session)
**For the supervisor / operator**
1. CONFLICT on /help max-age: the supervisor relayed "shorten it"; the operator typed "keep" directly in this session (29 Nov). I followed the direct answer: /help unchanged. Operator: say which stands.
2. Session A must be told BEFORE merge (operator's 26 Nov condition): the hook now answers /expert before the route (wrong role 403; pending expert GET still 303 to /?screen=pro3, his POSTs 403; no second factor 303 to /mfa/enrol). I cannot message other sessions from here.
3. Operator decisions wanted (staff refusal): approve the 14 English strings in config/i18n/staff.v0.json (NEEDS-SOURCE); is "same refused request logged once per 10 min" acceptable, or log every one?
4. Operator to-do (real iPhone): offline, open an app page, help card within about 10 s; repeat after toggling flight mode.

**Blocked:** full gates. The first full gate hit the account's usage limit: 5 of 9 lenses and the critic did not run.
**Done (none GATED clean):** L377 staff deny-by-default built on wip/staff-deny-default (e6f708b); gate = NOT COMPLETE + BLOCK (3 blockers), fixes built (L378), re-gate and e2e owed. L323/L324/L326 fixes on wip/ff-sw-proxy (1055f91): WebKit per-test browser isolation 84/84; two Firefox wait races fixed.
**Current:** third proof run of mutant plans l323, l324, l326 at 1055f91.
**Next:** ledger + full gates L323/L324/L326 when usage allows; e2e for L377; L322; L376 gate; O6, O3, O9.
