# Session C handoff, 23 Nov 2026 (stopped at 9% of the 10% weekly cap for this round)

## Limits first
- **Nothing from A5 or L630 is merged into `build/screens`.** Both are on WIP branches. Each quality-gate run so far has BLOCKED (light gate: 3 of 9 lenses, no critic).
- **The L636 lock guard (`scripts/dev/heavy-lock.sh`, on `build/screens` 47aeb01) is NOT ready to roll out.** Its re-gate BLOCKED with 4 majors (below). Other sessions still use the old helper on their own branches.
- Last FINAL GREEN of the whole suite is still `feec711` (11 Nov).

## Branches, exact state
| Branch | Tip | State |
|---|---|---|
| `build/screens` | this commit | L636 report-only lock guard (47aeb01; gate BLOCKED, see below); 22 Nov operator answers recorded (d7bf49f) |
| `wip/a5-composer-checkin` | 5f69b12 | L632, L633, L634, L637. Unit + Tier-1 105/105 and e2e 9/9 Chromium (23 Nov 23:26). The gate's round-1 blocker (Home "checked in" after a refusal) is fixed in L637. NOT re-gated. WS1 has not reviewed the /expert line ("He picked this feeling on a post he shared."), because WS1's session was not running. |
| `wip/l630-wipe-private` | 32fdc17 | L630, L635, L638. L635 e2e 8/8 Chromium. **L638 (log-out never pulls him off help) is written but its e2e has NOT RUN** (the lock was held, then the cap). NOT re-gated. |

## Next, in this order (supervisor 23 Nov)
1. **L630 / L638 first (crisis path):** run `tests/e2e/private-wipe.spec.ts` (including the L638 case) under the lock. Then fix the remaining gate majors on L635:
   - tie the wipe-pending marker to the old signed-in life (store the stale MARK; delete a store only if its mark matches);
   - make the retry test able to fail (wait for the pending deletes, re-seed, then click);
   - prune OPEN_DBS on every close (a closeDb helper);
   - correct the "storage blocked" comment;
   - add tests: deletion while blocked, then "Account deleted." and retry, then "Done."; next-open retry clears the marker; a still-blocked retry shows "Still not cleared".
2. **A5:**
   - re-gate L637;
   - still open: a check-in kept offline and then refused on flush does not put Home back in the same session (rare);
   - no e2e renders the "Not saved" panel;
   - WS1 reviews the /expert line.
3. **L636 lock guard** (gate majors):
   - the port-4173 check silences the report: report regardless and mention the port;
   - the old-format test can't fail: assert no STALE line and no log;
   - only `build/screens` has the pid= helper, and every writer must use it for the guard to cover anyone: roll it out after a clean gate, and have a waiter print a one-time notice for old-format locks;
   - the ledger heading must be `## L636` with a DEFECT label and a backticked GUARD path, or `ratchet.mjs` never sees it.
4. Re-gate each unit; merge into `build/screens` only on a clean gate. Then send the tip to the supervisor.

## For the operator
- POPIA §5 gap: the consent to keep how he feels (`special_info_feelings`) can be withdrawn only through the API. Nothing in the app shows it or lets him turn it back on.
- Local runs now go in the foreground and stay short. Twice tonight a session restart killed a background run and left the shared lock orphaned (released by token at 21:53 and 23:00).
