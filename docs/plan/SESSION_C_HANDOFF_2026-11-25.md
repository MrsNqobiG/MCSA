# Session C handoff, 25 Nov 2026 (stopped at 24% of the 27% weekly cap; warning line 25%)

## Limits first
- **Nothing from A5, L630 or the lock guard has passed a clean quality gate. Nothing app-facing is merged.** Every gate so far has BLOCKED (light gate: 3 of 9 lenses, no critic).
- The lock guard on `build/screens` (`scripts/dev/heavy-lock.sh`) is **NOT ready to roll out**. L644 fixed the latest blocker but has not been re-gated.
- Last FINAL GREEN of the whole suite: `feec711` (11 Nov).

## Branches, exact state
| Branch | Tip | State |
|---|---|---|
| `build/screens` | this commit | Lock guard L636 → L644 (report-only; 10/10; RED on each earlier version). Gate history: fc42791 BLOCK (auto-removal raced); 47aeb01 BLOCK (port silenced the report; untestable old-format test; ledger invisible to the ratchet); 4bc628e BLOCK (L636 false statements; once-only test); 7bf904f BLOCK (L643's force-release moved a live lock on a wrong token, fixed in L644). **Open:** check-then-move is still two steps (needs a shared `mkdir` gate around acquire and force-release); an EMPTY NOTE can fire on a lock still being written (re-read before reporting). Then re-gate. |
| `wip/a5-composer-checkin` | ef7cf99 | L632–L634, L637, L641. Unit + Tier-1 82/82 and e2e 9/9 Chromium. WS6 said OK to the origin line (security, wording, placement; WS6 is not WS1). The line is now "He picked this feeling while writing a post." (L641); WS6 was not reachable to hear of that change. **Open (re-gate major):** a check-in kept offline and refused at flush (403/400/409) leaves Home "checked in" with no notice (needs a host hook from sendQueued for a refused /api/checkin; take the server's checkedInToday only when no /api/checkin is still queued). Minor: two shares with the same feeling. Then re-gate. Ledger entries L632–L637 use `###` headings: change them to `## Lnnn` with a DEFECT/FINDING label and backticked GUARD paths before merging, or the ratchet never sees them. |
| `wip/l630-wipe-private` | 42eb198 | L630, L635, L638 (help-first log-out, e2e PASS), L639. e2e 6/7 Chromium. **RED: the L639 next-open retry case.** After a reload the old-life journal is still there; the cause is not found (the code path reads correctly). Not re-gated. Session B is waiting on this wipe: its journal and goals copy says log-out removes them. |

## Next, in this order
1. L630: find the next-open RED (start in `src/lib/private-store.js` `wipeStale()`; the onMount call in `MockupApp.svelte`; the e2e "L639: the next open retries…"). Re-gate. Merge only on a clean gate. Tell session B.
2. A5: the flush-refusal major; fix the ledger headings; re-gate; WS1's final word on the line when WS1 is back.
3. Lock guard: the mkdir gate and the EMPTY re-read; re-gate; then the supervisor rolls it out to every session.

## For the operator
- POPIA §5 gap: `special_info_feelings` can be withdrawn only through the API, and no in-app control shows or restores it.
