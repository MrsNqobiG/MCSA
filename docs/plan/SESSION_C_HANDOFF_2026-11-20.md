# Session C handoff, 20 Nov 2026 (branch `build/screens`, worktree `.claude/worktrees/screens`)

Brief: `C:\Users\nqobi\Projects\Claude outputs\MCSA_v2_Handoff\SESSION_C_SCREENS_PROMPT_2026-11-10.md` ("every screen and every account working"). Ledger L600–L632. Status file: `C:\Users\nqobi\Projects\mcsa-sC-status.txt`.

## Limits first
- **Last FINAL GREEN: `feec711`** (sc4, 11 Nov: audits 25/25, Tier-1 + unit 949 + 1 todo, Chromium 357/357, none flaky or skipped). Everything after it (L626–L630) has its own targeted tests only, by the operator's rule "one thorough regression at the very end". None of it has been in a full regression.
- Nothing pushed, nothing merged into `build/v2-refresh`. The evidence pack merged `53e0bb7` and was told to take `feec711`.
- `src/lib/private-store.js` (session B's, unchanged) entered this branch in commit `1c6c45d` (was `341df29` before co-author lines were stripped) (a docs commit) by mistake; it is unused on `build/screens` until L630 lands. No full merge of `build/showcase` after `b8d0741`.
- **L630 (the log-out wipe) is NOT on `build/screens`.** Its lock slot came after the 23:30 cutoff, so it was not verified and was not committed there. It is parked, unverified, on branch `wip/l630-wipe-private` (`d2f503e`).
- **L632 (A5) is NOT on `build/screens` either.** It is on `wip/a5-composer-checkin` (`878d0c8` code, `d1144f6` tests): unit 65/65 green; safety review found no defects; **its Tier-1 (`tests/tier1/composer-feeling.test.ts`) has not run** (no DB slot yet). One-line type change in `src/lib/server/triage.ts` (session A's area: `meta.origin?: 'composer'`).
- **Mood colour: no code.** Design proposal `docs/plan/MOOD_COLOUR_PROPOSAL_2026-11-20.md` (`937c07c`) waits for the operator (§12.5); option C recommended, D is the fallback.
- Not tested with TalkBack, at large font on a real phone, or by a person on a phone.

## Done, with evidence (after `feec711`)
| Loop | Commit | What | Proof |
|---|---|---|---|
| L626 | be26974 | demo experts get a synthetic profile so A22 lists them; A18 never shows the design's holder for a members-only room | `tests/tier1/demo-experts.test.ts`, `wire-screens` "L626" |
| L627 | 881d394 | demo seed for session C's features (`tools/seed-screens-demo.mjs`, demo databases only) | `tests/tier1/seed-screens-demo.test.ts` |
| L628 | 5d2932a | `v.weeklyFireside` and `v.rulesSheet` for the redesign session's N11 / MJ-04 screens | `wire-screens` "L628" |
| L629 | 24e1b77 | profile rooms and /about require open tier (belt-and-braces over the DB constraint) | `tests/tier1/room-prefs.test.ts` "L629" |
| docs | 1c6c45d | the operator's 20 Nov relayed decisions recorded, with provenance; direct "Yes, build them" for A5 and mood colour | `operator/OPERATOR_ANSWERS_2026-11-08.md` |
| L631 | 4fc8dbb | /about walls only sensitive or known non-open rooms; an open design room with no row yet stays readable (fixes an L629 regression) | `tests/unit/about-access.test.ts` |
| docs | 937c07c | mood colour opt-in design proposal (§12.5 stop) | `docs/plan/MOOD_COLOUR_PROPOSAL_2026-11-20.md` |

Earlier (L600–L625, all in `feec711`): search, profile rooms and counts, real member card and report, rally Solidarity, kept language, room settings, stickers, composer visibility (default the Majita wall), booking from real availability, staff views pointed at the real pages, Firesides (request, approval, rules, pins, weekly Fireside, silent join/leave), the review and security fixes, the merge of `build/showcase` at `b8d0741`. Screen counts and the per-role walkthrough: `docs/plan/screen-inventory-2026-11-09.md`, `docs/plan/roles-walkthrough-2026-11-10.md`.

## Next build, in this order
0. **Finish L630 first (about 3 minutes under the lock):** `git merge --ff-only wip/l630-wipe-private` into `build/screens` (or cherry-pick its one commit). Then run `tests/unit/wipe-private.test.ts`, the type ratchet, and the no-raw-html, log-scan and secret-scan audits. Append the ledger entry; its text is the L630 block in the WIP commit message. Delete the WIP branch afterwards. (operator, 20 Nov ~22:05, relayed by the supervisor session)
1. **A5 (L632), built on `wip/a5-composer-checkin`; the operator confirmed directly ("Yes, build them", 20 Nov).** Left: under the lock, run `tests/tier1/composer-feeling.test.ts`, `dg1-idempotency`, `rights-checkin`, the type ratchet and the fast audits; if green, merge the branch into `build/screens` with its ledger entry; tell session A about the `triage.ts` type line.
2. **A17 Saved, private to him:** a save control on posts and a Saved list only he sees. Needs a migration (saved posts), a route, and a seam or component for the save control (the redesign session owns the converter).
3. **Mood colour shown to others, opt-in (operator: "Yes, build them"; the HOW awaits approval of the proposal, `937c07c`).** Build order is in the proposal. WS6 and a clinician each have one question in it.
- Grootman "Bring in the on-call team" → "Open /help for now" (session B's grootman screen).
- A13 map: deferred past the demo (a design is in the roles walkthrough).

## Not done, and why
- Stickers drawn on the A4 post card: the data is ready (`p.stickers`, L625); the redesign session draws it.
- E5's own screen and the expert "Pin" button: session B's pro screens.
- Challenges (MJ-25–29), crews, huddles: waiting for the operator.
- The live weekly-Fireside thread and "Did that help?": the banner, questions and Join exist; a feedback store was not built (no decision on keeping it).
