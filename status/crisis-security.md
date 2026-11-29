# Crisis and security: status (29 Nov 2026, ~12:00 UTC, cloud session)
**Questions for the operator**
1. /help's own day-long browser lifetime (max-age=86400) means a browser with no worker yet (first visit, JavaScript off) can show an old card for up to a day after a corrected number is deployed. Shorten it (costs prepaid data, weakens the no-worker offline copy) or keep it? Not changed.
2. WebKit under the test tool fails about 1 run in 12 right after a test that cuts the connection (worker never ready / page never opens). 0 of 30 clean installs failed. Cannot tell here if a real iPhone does this: needs a real-device check.

**Done:** none GATED yet. Cloud env works: Postgres 16, Chromium + Firefox + WebKit, Tier-1 + unit 564/564, audits 22 PASS (bundle-budget SKIP).
**Found on first browser run (laptop commits were UNVERIFIED):** cb1b847 did not build (duplicate `tick`), fixed 8745854. All 3 mutant plans FAILED at 8745854. L326: Chromium/WebKit tests could not fail (no HTTP cache under the test certificate); WebKit re-downloaded the whole card on every open and re-showed an old card without asking the worker. Fixed ee84fcc (worker sends the ETag itself; its answer is no-store; plain-http loopback proxy). L324: two test timing faults fixed 3c037e0; operator copy swapped (0d1a617).
**Current:** mutant plans l326, l324, l323 re-running at 7ea23cd on wip/ff-sw-proxy (pushed). Then ledger + FULL gate each.
**Blocked:** nothing.
**Next:** gates L323/L324/L326, L322, L374-L376 + staff deny-by-default, O6, O3, O9.
