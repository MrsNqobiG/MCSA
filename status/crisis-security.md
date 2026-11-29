# Crisis and security: status (29 Nov 2026, ~12:00 UTC, cloud session)
**Questions for the operator:** none open. Answered 29 Nov: /help's day-long lifetime: "keep". Real-iPhone offline check: "put it on my to-do list".
**Operator to-do (real device):** on an iPhone in Safari, app installed, go offline, open an app page: the help card should appear within about 10 s; repeat after toggling flight mode a few times.

**Done:** none GATED yet. Cloud env works: Postgres 16, Chromium + Firefox + WebKit, Tier-1 + unit 564/564, audits 22 PASS (bundle-budget SKIP).
**Found on first browser run (laptop commits were UNVERIFIED):** cb1b847 did not build (duplicate `tick`), fixed 8745854. All 3 mutant plans FAILED at 8745854. L326: Chromium/WebKit tests could not fail (no HTTP cache under the test certificate); WebKit re-downloaded the whole card on every open and re-showed an old card without asking the worker. Fixed ee84fcc (worker sends the ETag itself; its answer is no-store; plain-http loopback proxy). L324: two test timing faults fixed 3c037e0; operator copy swapped (0d1a617).
**Current:** mutant plans l326, l324, l323 re-running at 7ea23cd on wip/ff-sw-proxy (pushed). Then ledger + FULL gate each.
**Blocked:** nothing.
**Next:** gates L323/L324/L326, L322, L374-L376 + staff deny-by-default, O6, O3, O9.
