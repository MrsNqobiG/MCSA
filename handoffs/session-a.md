# Session A handoff: crisis path (workstream 1), 28 Nov 2026

Worktree `.claude/worktrees/v2-next`, now on `wip/l322-gate-fixes`. DB `mcsa_sa1_test`. Take the lock with `scripts/dev/heavy-lock.sh` (exact token). Commit as MrsNqobiG <131915232+MrsNqobiG@users.noreply.github.com>, no co-author line. Push nothing. Running log: `C:\Users\nqobi\Projects\mcsa-sA-status.txt`.

## Branches (tips)
- `build/v2-next` **ec6afb7** (L321 ledger: L320 gate BLOCK and its correction). Last code here: 2a20507 (L320).
- `wip/l321-final` **d5898f6**: clean L321 spec fixes (5 files). The full gate BLOCKed them, so they are superseded by L322.
- `wip/l322-gate-fixes` **82b64c5** (on d5898f6): L321-gate fixes. **Next to finish.**
- `wip/l321-gate-fixes` f19f96d: OBSOLETE. O6's RED test was staged in it by mistake; use d5898f6.
- `wip/o6-queue-alert-2` **0921e86** (on f19f96d): O6, partly verified. Rebase onto the L322 result before merging.
- `wip/o6-queue-alert` bb8af07: O6 RED only, superseded by -2.
- `wip/o4-sync-manager` 90e1396: already merged (L318).
- `.claude/launch.json` and `docs/audit/U4-db-grants.md` are left uncommitted on purpose (not mine).

## Done (evidence)
- L308 to L318 merged: care thread, expert live banner, O5, O4 loops 1-2. See BUILD_LEDGER.md for each.
- L319: shared-limits "8 of 35" did not reproduce (35/35). The write-up misreported its own log.
- L320 (2a20507): the CI claim-spec cause is proven. CI's e2e runs on vitest's ~520 leftover open tickets (CI snapshot: 573 open, 12 pages), and the specs assumed page 1. Logs: `scripts/dev/l320-*.log`.
- L322 verified so far: refresh-form mutation caught (`l322-m1-e2e.log`), crowded w1 8/8, fresh w1 10/10 (`scripts/dev/l322-*.log`).

## Open, in priority order
1. **Finish L322** (82b64c5). Re-run the banner-link mutation: use `-g "a request starts waiting"`, because the `:33` filter matched no test on Windows. Re-run `--workers=2` with claim-repeat. The last w2 run is invalid: the machine crashed workers (0xC0000142, target crash, ECONNRESET; earlier Win32 1455 = memory). Close other heavy work first. Then the full gate, ledger L322 (cite the logs; supersede L320's count-line wording), then merge d5898f6 + 82b64c5 into v2-next.
2. **Queued help request refused 403 consent_required is dropped silently** (supervisor finding). `MockupApp.svelte` sendQueued → `helpRequester.settledByQueue(...)` sets '' (no ask). The in-app path (`help-request.js` ~l.45) treats the same answer as 'ask' (L133). Route the queued case through the same ask path, test-first, class A, in its own loop.
3. **`offline-queue.js` flush returns `{sent:0,left:0}` when open() fails**, which claims nothing is waiting. Return the real pending count or "unknown". Check the callers (flushRun, O4's sync send, O6's `r.left`).
4. **O6** (`wip/o6-queue-alert-2`). The server half is built and green (Tier-1 `help-queue-stuck` + monitor 9/9; audits pass). Still to do: the browser spec `tests/e2e/help-queue-stuck.spec.ts` (RED by deleting the `reportStuck` call, then GREEN), the offline regression set, a UCA row, the 2-agent review and the gate. Optionally add a fault-inject scenario.
5. **O3 crisis rows** (per-feature offline table), then **O9** (offline rules from shared code; lexicon server-side).
6. **Firefox `sw-proxy-errors` failures** in CI (`origin/ci-results`, `ci-firefox/e2e-context/sw-proxy-errors-*`). Not yet looked at.

## Found and reported, owner elsewhere
- Staff sign-in returns 500 "Query read timeout" under 2 workers. Before L322 the helper turned it into a "NO DATABASE" skip; it now throws. Owner: supervisor / WS6.
- CI design: e2e should start from a clean seeded DB, and CI's worker count should be set in `playwright.config.ts`. `expert-queue-paging.spec.ts` asserts exact totals, which are valid only when no other spec touches the queue (UCA-28 note).
- WS6's /expert deny-by-default gate: I answered that a pending expert's GET must keep the 303 to `/?screen=pro3`, and POSTs must stay 403.

## Operator decisions on record (none pending from me)
"Top of queue" (23 Nov, `operator/OPERATOR_ANSWERS_2026-11-08.md`). Banner: SSE plus a re-check on return (20 Nov). The quality gate runs on every unit, tests-only included.

## Known flakes and environment
- The `/signin` helper timeout (targets.ts) under load.
- Memory pressure on this laptop when vitest, Chromium and other sessions overlap: Win32 1455 and worker crashes.
- An expired ST5 lease returns tickets to the queue mid-run, so never assert an exact whole-queue count.

## Key files and ledger IDs
`src/lib/MockupApp.svelte` (sendQueued, flushQueue, sync manager, reportStuck on the O6 branch), `src/lib/offline-queue.js`, `src/lib/help-request.js`, `src/lib/sync-manager.js`, `src/routes/expert/+page.server.ts` (L301 paging), `src/lib/ExpertLiveBanner.svelte`, `src/lib/server/monitor-core.js`, `tests/e2e/expert-queue.ts`, `tests/e2e/targets.ts`, `docs/safety/stpa-crisis-path.md` (UCA-25 to UCA-28). Ledger: L301, L311, L313, L315, L317-L322.

## Suggested skills
`quality-gate` (every unit), `test-driven-development` (Tier-1 RED), `engineering-principles` (pre-gate self-check), `mattpocock-skills:diagnosing-bugs` (Firefox sw-proxy-errors), `superpowers:verification-before-completion`.
