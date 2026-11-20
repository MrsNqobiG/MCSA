# Session C handoff, 20 Nov 2026 (branch `build/screens`, worktree `.claude/worktrees/screens`)

Brief: `C:\Users\nqobi\Projects\Claude outputs\MCSA_v2_Handoff\SESSION_C_SCREENS_PROMPT_2026-11-10.md` ("every screen and every account working"). Ledger L600–L630. Status file: `C:\Users\nqobi\Projects\mcsa-sC-status.txt`.

## Limits first
- **Last FINAL GREEN: `feec711`** (sc4, 11 Nov: audits 25/25, Tier-1 + unit 949 + 1 todo, Chromium 357/357, none flaky or skipped). Everything after it (L626–L630) has its own targeted tests only, by the operator's rule "one thorough regression at the very end". None of it has been in a full regression.
- Nothing pushed, nothing merged into `build/v2-refresh`. The evidence pack merged `53e0bb7` and was told to take `feec711`.
- `src/lib/private-store.js` (session B's, unchanged) entered this branch in commit `341df29` (a docs commit) by mistake; it is unused on `build/screens` until L630 lands. No full merge of `build/showcase` after `b8d0741`.
- **L630 (the log-out wipe) is NOT on `build/screens`.** Its lock slot came after the 23:30 cutoff, so it was not verified and was not committed there. It is parked, unverified, on branch `wip/l630-wipe-private` (one commit on top of this branch).
- Not tested with TalkBack, at large font on a real phone, or by a person on a phone.

## Done, with evidence (after `feec711`)
| Loop | Commit | What | Proof |
|---|---|---|---|
| L626 | be26974 | demo experts get a synthetic profile so A22 lists them; A18 never shows the design's holder for a members-only room | `tests/tier1/demo-experts.test.ts`, `wire-screens` "L626" |
| L627 | 881d394 | demo seed for session C's features (`tools/seed-screens-demo.mjs`, demo databases only) | `tests/tier1/seed-screens-demo.test.ts` |
| L628 | 5d2932a | `v.weeklyFireside` and `v.rulesSheet` for the redesign session's N11 / MJ-04 screens | `wire-screens` "L628" |
| L629 | 24e1b77 | profile rooms and /about require open tier (belt-and-braces over the DB constraint) | `tests/tier1/room-prefs.test.ts` "L629" |
| docs | 341df29 | the operator's 20 Nov relayed decisions recorded, with provenance | `operator/OPERATOR_ANSWERS_2026-11-08.md` |

Earlier (L600–L625, all in `feec711`): search, profile rooms and counts, real member card and report, rally Solidarity, kept language, room settings, stickers, composer visibility (default the Majita wall), booking from real availability, staff views pointed at the real pages, Firesides (request, approval, rules, pins, weekly Fireside, silent join/leave), the review and security fixes, the merge of `build/showcase` at `b8d0741`. Screen counts and the per-role walkthrough: `docs/plan/screen-inventory-2026-11-09.md`, `docs/plan/roles-walkthrough-2026-11-10.md`.

## Next build, in this order
0. **Finish L630 first (about 3 minutes under the lock):** `git merge --ff-only wip/l630-wipe-private` into `build/screens` (or cherry-pick its one commit). Then run `tests/unit/wipe-private.test.ts`, the type ratchet, and the no-raw-html, log-scan and secret-scan audits. Append the ledger entry; its text is the L630 block in the WIP commit message. Delete the WIP branch afterwards. (operator, 20 Nov ~22:05, relayed by the supervisor session)
1. **A5 composer feeling pick → saved as a check-in.** "Struggling" follows the heavy-face rule; routing marked CLINICIAN-UNSIGNED. Tier-1, test first. **Changes crisis behaviour: the operator's answer reached session C through a peer session, so confirm it with the operator directly before building** (CLAUDE.md; "ask the operator before any change to crisis behaviour").
2. **A17 Saved, private to him:** a save control on posts and a Saved list only he sees. Needs a migration (saved posts), a route, and a seam or component for the save control (the redesign session owns the converter).
3. **Mood colour shown to others, opt-in:** he chooses per room (the A18 switch already saves the choice, off by default); always a word or face, never colour alone. **Reads the clinical store across to other men: confirm the design with the operator directly before building.**
- Grootman "Bring in the on-call team" → "Open /help for now" (session B's grootman screen).
- A13 map: deferred past the demo (a design is in the roles walkthrough).

## Not done, and why
- Stickers drawn on the A4 post card: the data is ready (`p.stickers`, L625); the redesign session draws it.
- E5's own screen and the expert "Pin" button: session B's pro screens.
- Challenges (MJ-25–29), crews, huddles: waiting for the operator.
- The live weekly-Fireside thread and "Did that help?": the banner, questions and Join exist; a feedback store was not built (no decision on keeping it).
