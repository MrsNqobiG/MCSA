# Game day — infrastructure faults against the production build (GD1)

**CI hardware; every ticket and session synthetic; the on-call roster is the seeded demo roster.** Measured by `node tools/gameday.mjs` on 2026-12-25. The pass condition for every scenario is the man's path: the help card and the numbers remain reachable, and no Tier-1 ticket is lost without a fallback firing.

| Scenario | Man's path held | What was seen |
|---|---|---|
| server process killed mid-session | yes | help card served from the service-worker cache with the server dead |
| database unreachable | yes | help 200 with numbers; ticket API answered in 45 ms with the help pointer; / 200 |
| audit store unreachable | yes | ticket API 200, ticket rows 38093 → 38094, audit events buffered on disk: 2 (AD1) |
| on-call roster emptied | yes | ticket 200; fallback fired within 80 s of the timeout passing (sweeper every 30 s) |
| load-shedding: server and roster down together | yes | ticket 200 before the outage; card served from cache during it; after restart the stalled ticket fell back |
| database stalls (accepts, never answers) | yes | help 200 with numbers in 3 ms; ticket API 500 with the help pointer in 4060 ms; app page 200; health 200 in 1006 ms |
| database resets every connection | yes | help 200 with numbers in 3 ms; ticket API 500 with the help pointer in 12 ms; app page 200; health 200 in 8 ms |
| claimed, then silent | yes | ticket 200; claimed by a demo expert, lease lapsed; returned to the queue (lease_lapsed, fallback, a new alert round) |
| connections dropped mid-claim (as in a database restart) | yes | 5 app connection(s) terminated; the next request 200 in 24 ms; help with numbers; the claim survived; after its lease lapsed the sweep returned it |

All five scenarios held. That is five synthetic drills on a laptop-class runner, not a resilience claim: the phone, the network and the crisis lines themselves are outside this test.
