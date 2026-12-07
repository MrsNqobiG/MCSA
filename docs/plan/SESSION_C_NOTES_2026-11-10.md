# Session C notes, 10 Nov 2026 (branch `build/screens`, worktree `.claude/worktrees/screens`, ledger L600 onwards)

Instruction: `C:\Users\nqobi\Projects\Claude outputs\MCSA_v2_Handoff\SESSION_C_SCREENS_PROMPT_2026-11-10.md`.
Operator, 10 Nov: "build first and build only, do a thorough regression pass at the end"; then "move faster and more accurately".

## Done (committed, nothing pushed)
| Loop | Commit | What |
|---|---|---|
| L600 | 6b14f66 | W1 A16 search filters on the phone |
| L601–L602 | 9a1284e | W2 profile rooms and counts; W3 real member card, Report sends the handle |
| L603 | 4f69a0a | W4 Solidarity on a real rally saved; a rally outside the feed shows its own post |
| L604 | f220802 | W5 language kept on this phone |

Tests: `tests/unit/search.test.ts`, `tests/unit/wire-screens.test.ts` (a harness that drives the design's Component through `wire()` with a recording fake host: reusable for every later screen loop), `tests/e2e/screens-search.spec.ts`.

## Requests for session B (generator seams; session C does not edit the generators)
1. **A16 "Recent searches"**: the chips are fixed design copy and nothing is saved. Either drop the section (a drop seam) or turn the chips into buttons that fill the box. Recommended: drop it; search history on a shared phone is a privacy risk.
2. **A16 search box**: an input seam (`value`, `oninput`, `aria-label`) would replace L600's host-level event delegation (which matches the box by its screen label and works without a seam).
4. **A4 stickers on the post card** (L608): the design draws no place for them. A seam `{#each p.stickers as st}` (label + count) under the post's reaction row; `stickersOn(postIds)` in `src/lib/server/stickers.ts` is ready for the feed to carry.
5. **E5 Session thread** (L612): the member's name, "Session 2 of 4 · today, 18:00", the private note, the Start button and the input are fixed design text. Seams for `v.sessionWho`, `v.sessionWhen`, `v.sessionNote` (or drop the note: it has no store and would need a design decision), and an input seam like A10's. Until then E4 "Session" opens the real DM thread.
3. **A14 "Your rooms" empty row**: rendered through the design's room row (no avatars). A proper empty-state element would read better.

## Next, in order (each test-first, class A, using the `wire-screens` harness)
| # | Unit | Plan | Store / migration |
|---|---|---|---|
| W6 | A18 room settings | "Notify me" and "Show this room on my profile" saved per man per room; the mood-ring switch shown, **off by default**, per room (operator 10 Nov "Hidden by default"); "Let members message me" stays as designed (DM safety design). | migration **0040** `operational.room_prefs (account_id, room_id, notify, show_on_profile, mood_ring)`; route `POST /api/rooms/prefs` |
| W7 | A6 stickers | a sent sticker saved on the post (category + index; placeholder art); members and moderators only (experts refused server-side); the GBV room keeps its allowed categories (server check too) | migration **0041** `operational.post_stickers`; route `POST /api/posts/:id/sticker` |
| W8 | A17 Saved | **proposal for the operator**: a "Save" control on each post through a generator insert seam (session B), a table `operational.saved_posts`, A17 lists them; the design's helpline row stays (withdrawn numbers dropped) | waits for the operator's yes |
| A13 | map | province counts from a member's own chosen province (opt-in), cells under 10 hidden; needs a migration (profiles.province) and the 10-man rule server-side | migration 0042 |
| A5 | composer | feeling and visibility picks sent with Share and stored on the post (visibility enforced in feed queries) | migration 0043 |
| A22–A24 | experts and booking | A24's five fixed days → the next five days from today, times from the expert's real availability (`/api/experts` + L405's unavailable times) | none expected |
| E5 | session thread | a booking's thread = the expert-first DM already built (M5.4), opened from the booking | none expected |
| Firesides | N7 request, MJ-04 rules and pins, weekly banner, silent join/leave | after the screens above; challenges (MJ-25–29), crews and huddles wait for the operator | migration 0044 (fireside requests, pins) |
| Roles | `docs/plan/roles-walkthrough-2026-11-10.md` | member, expert, moderator (in-phone D1–D3 point at `/moderate`, `/review`), admin (security branch, when merged); grootman A25 waits (§12.6) | — |

Migrations 0040–0049 are reserved for session C in `C:\Users\nqobi\Projects\mcsa-sC-status.txt`.

## Questions for the operator (recommended answer first)
1. W8 Saved: build the save control and table as above? **Recommended: yes**, members only, never on a private Fireside's posts.
2. Challenges (MJ-25–29): who may start one? **Recommended: staff only to start; members join.** Not built until he answers.
3. Crews and huddles: not built until he answers.
