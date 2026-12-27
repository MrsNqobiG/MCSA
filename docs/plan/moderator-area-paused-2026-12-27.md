# Moderator area: where the work stopped (27 Dec 2026, evening)

**Started again the same night, on the operator's word. Both red ones below are mended, and every check that was stopped here has been run since: units, database tests, audits and the browser files named below pass. Main stays out until small batch 4 has landed. What the branch carries: `moderator-area-what-it-carries.md`.**

WIP, paused. No merges. Nothing restarts until the operator says so. `4759dddd` is the last commit with every check run on it; everything after it is work in progress.

## Known red, first on resuming
1. `tests/e2e/role-removal.spec.ts`, "MD-25: a paused moderator reads why…": the test finds two "Why" boxes in the moderator's row (pause, and take the role away). The test must look inside the pause part. Nothing after that line has been tried in a browser yet.
2. The `type-ratchet` audit: one more untyped value in `src` than before (18 to 19), and it was only a comment that read like one.

## On 25716d0a's parents (9a858e7a), stopped half-way
| Check | Result |
|---|---|
| Unit | 2,806 passed, 2 skipped |
| Audits | 26 of 27, see 2 above |
| Chromium, moderator, staff, access and empty-list files | 49 passed, 1 failed, see 1 above |
| Database tests | stopped before the end, no result |

The full Chromium set on `4759dddd`: 1,621 of 1,622. The one was the empty-lists test (L983). Its fix, `25716d0a`, has not been run.

## Then
- The empty-lists test after `crew-huddles.spec.ts` on one database, which is the order that made it fail.
- All unit tests, database tests and audits on the last commit.
- Firefox and WebKit on `4759dddd`: another session, this machine has only Chromium.
- D3: no code until the crisis work has landed (`d3-report-to-on-call.md`).

Database change 0234 goes in before this code.
