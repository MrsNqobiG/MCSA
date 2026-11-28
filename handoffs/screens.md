# Handoff: session C → "Screens and look" (28 Nov 2026)

Worktree `MCSA-v2/.claude/worktrees/screens`. Ledger: `BUILD_LEDGER.md` (on each branch). Status log: `Projects/mcsa-sC-status.txt`.
Last FINAL GREEN of the whole suite: `feec711` (11 Nov). **Nothing below has passed a clean quality gate; nothing app-facing is merged.**

## Branches and tips
| Branch | Tip | What |
|---|---|---|
| `build/screens` | 432b6e8 | Screens work to L631 (in `feec711` + targeted tests); lock guard L636–L644 (`scripts/dev/heavy-lock.sh`); operator answers; handoffs `docs/plan/SESSION_C_HANDOFF_2026-11-2{0,3,5}.md` |
| `wip/a5-composer-checkin` | 5619d55 | A5 composer feeling → check-in: L632–L634, L637, L641, L645 |
| `wip/l630-wipe-private` | dd86a6e | Log-out/deletion private wipe: L630, L635, L638, L639, L646 |
(`wip/l321*`, `wip/o4*`, `wip/o6*` belong to other sessions.)

## Done, with evidence (all Chromium, `mcsa_sc_test`, under the lock)
- A5: unit + Tier-1 82/82 (L641); e2e `composer-feeling.spec.ts` 2/2 (L645, 26 Nov). Tier-1 RED recorded on pre-L632 code (L634). WS6 security OK on the /expert origin line (ledger, A5); WS6 is not WS1.
- L630: `private-wipe.spec.ts` 7/7 twice (26 Nov, before L646); L638 help-first log-out passes.
- Lock guard: `tests/unit/heavy-lock.test.ts` 10/10, RED on every earlier helper (L640–L644). The ratchet PASSES.

## Open, in priority order
1. **L646 e2e ×2** (`private-wipe.spec.ts` + `privacy-checkin.spec.ts`): never run. L639's RED did not reproduce, and its cause is unproven (ledger L646).
2. **A5 re-gate.** Before it: change the A5 ledger headings L632–L637 from `###` to `## Lnnn` with a DEFECT/FINDING label and backticked GUARD (`scripts/audit/ratchet.mjs` ignores `###`). Minor: two shares with the same feeling (wire.js guard). WS1's final word on the line "He picked this feeling while writing a post." when WS1 is back.
3. **L630 gate** (after item 1). Session B is waiting: its journal and goals copy says log-out removes them.
4. **Lock guard: L644 re-gate, plus two open items.** (a) Check-then-move is two steps: a shared `mkdir` gate around acquire and force-release; (b) an EMPTY NOTE can fire on a lock still being written: re-read before reporting. Only then may the supervisor roll it out (other sessions write old-format locks).
5. **A17 Saved** (operator: "Yes, private to him"). Migration 0044 is claimed in the status file. Needs export, FK cascade, rate limit, a read-time visibility wall incl. trustedSees, and a save control from the converter owner.
6. **Mood colour, option C** (approved 20 Nov; the WS6 review is folded in): `docs/plan/MOOD_COLOUR_PROPOSAL_2026-11-20.md` gives the build order (Tier-1 first; the band sealed under its own purpose; Heavy byte-identical to switch-off).

## Operator decisions pending
- POPIA §5 gap: `special_info_feelings` can be withdrawn only through the API, and no in-app control shows or restores it.
- A clinician signs the mood bands and decides which stay hidden; WS1 has the final say on the /expert line.

## Known flakes and traps
- L639 next-open case: one RED (25 Nov 00:25), not reproduced since.
- A session restart can orphan a background lock: run heavy work in the FOREGROUND, short. The lock is often held for 10–30 min by others.
- Temp `git worktree add` checkouts have no `node_modules`: run vitest from the main worktree with `HEAVY_LOCK_SH=<path>`.
- In JS `.replace`, `$$` becomes `$`: use split/join when patching shell text. `.map(fn)` passes the index as the 2nd arg (L635 bug).
- `+page.server.ts` may not export helpers (put them in `$lib/server/`).

## Key files and ledger IDs
`src/lib/mockup-runtime/wire.js` (A5 share wrapper), `src/lib/MockupApp.svelte` (saveCheckin, sendQueued/queuedCheckinRefused, wipeDevice, logOut/leaveToStart), `src/lib/private-store.js` (wipeDb, wipeStale, closeDb), `src/lib/server/ticket-origin.ts`, `src/routes/expert/+page.{server.ts,svelte}`, `config/triage.v0.json`, `docs/safety/stpa-crisis-path.md` (UCA-25..27). Ledger: L632–L646.

## Suggested skills
`quality-gate` (each unit, before merge) · `engineering-principles` (pre-gate self-check) · `mattpocock-skills:diagnosing-bugs` (L646/L639) · `mattpocock-skills:tdd` (A17, mood colour) · `test-driven-development` (Tier-1 RED).
