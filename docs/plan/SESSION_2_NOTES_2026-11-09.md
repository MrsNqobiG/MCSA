# Session 2 notes, 9 Nov 2026 (branch `build/ui-refresh`, worktree `.claude/worktrees/ui-refresh`)

Instruction: `C:\Users\nqobi\Projects\Claude outputs\MCSA_v2_Handoff\SESSION_2_PROMPT_2026-11-09.md`. Ledger from L180.

## Limits first
- `wire.js`, `MockupApp.svelte` and `src/service-worker.ts` are off limits until session 1's step 6 is committed (`mcsa-s1-status.txt`). Almost every remaining button runs through them, so the wiring loops below are SPEC'd, not built.
- Session 1 goes first on the heavy-work lock; session 2 runs no build, test run or regression while `mcsa-heavy.lock` exists.

## Done (all on `build/ui-refresh`, not pushed)
- Merge of `build/v2-refresh` into `build/ui-refresh` (`5afba9d`), every ledger entry kept.
- L180 (`0274f48`): `docs/plan/screen-inventory-2026-11-09.md`. WORKS 18, PARTLY 11, DEMO ONLY 11; controls: server 32, local 105, save nothing 5.
- L181 (`d97f910`, `ad49efb`): the operator's 9 Nov regression rule, word for word.
- L182 (`0901fe6`): the website's fonts (DM Sans, Cormorant Garamond 500, Montserrat 700; OFL 1.1, licences read); help, crisis, the heavy-day card and the DM distress card stay on the phone's fonts.
- L183 (`2858ad9`): 40 avatar pictures (the ten, plus three recoloured skin tones each); skin words match only beside a skin word.
- Checks for L182+L183 (one shared regression `s2a`, not one per loop): audits 23/23 after two fixes; Tier-1 + unit 466/466; Chromium 205/207, the two interaction-latency tests failing under about 600 MB free RAM and passing 3 of 3 runs alone; `tests/e2e/fonts.spec.ts` 3/3.

## Found, not fixed
- Home: a post's Report chip is cut off at the right edge (a scrolling chip row; "never cut off" in the 7 Nov rules lists other items, so this is a judgement for the details pass).
- The "VERIFIED" badge typed in capitals does not take the label font.
- The precache carries the fonts (79 KB) and their licences (13.5 KB) each release: `src/service-worker.ts` could cache fonts on first use instead (locked tonight).

## Operator answers this session (9 Nov, in chat)
- Fonts: **"Yes, download (Recommended)"**: DM Sans and Cormorant Garamond from Fontsource on jsDelivr, each with its licence, served by the app.
- Avatars: **"Compose from parts (Recommended)"**, then, after the sample sheet, **"All 40 (Recommended)"**: the ten originals plus three recoloured skin tones of each, labelled pre-made. (The parts turned out to be whole 96 px portraits, not layers; the recolour is the part of the plan that could be done.)

## Queued wiring loops (start when `wire.js` is free; each test-first, alone, class A because of `wire.js`)
Front end first, member screens first, then backwards to tables.

| # | Screen | SPEC (one line) | Store | Test first |
|---|---|---|---|---|
| W1 | A16 Search | Converter input seam on "Search rooms, majita, posts" (no send button: a seam variant); results filtered **on the phone** from what it already holds (rooms, verified experts, tracks, loaded posts). No new route, so no new data exposed. | none | unit: typing "fath" lists Fatherhood; e2e: the box filters |
| W2 | A14 Profile | "Your rooms" from `x_myRooms`, not `ROOMS.slice(0,3)`; empty state names what is missing and one way out (C17) | operational (read) | e2e: a man in one room sees one room |
| W3 | A15 Member | Report on a demo member shows the demo notice; on a real member sends his handle, never a display name | operational.reports | unit over `reportMember` |
| W4 | A12 Rally | Solidarity on a real rally saved through `/api/posts/:id/react` | operational.reactions | e2e: tap, reload, still on |
| W5 | S1 Settings | Language kept on the phone (try/catch storage), wiped at log-out (7 Nov "don't ask twice") | device only | e2e: pick isiZulu, reload, still isiZulu; log out, gone |
| W6 | A18 Room settings | "Notify me" and "Show this room on my profile" saved (new table `operational.room_prefs`, migration = class A, alone). **Not built, marked as such:** "Show my check-in colour here" (Appendix #3, OPEN for the operator) and "Let members message me" (DM safety design, MDR) | operational | tier1: migration + route; e2e: switch survives reload |
| W7 | A6 Stickers | A sent sticker is saved on the post (placeholder art, real mechanics, M4); members and moderators only, never experts; GBV room keeps its allowed categories | operational (new table, migration) | tier1 + e2e |
| W8 | A17 Saved | Needs a save control the design does not draw on posts: propose to the operator before building | — | — |

Demo-only staff views inside the phone (D1–D3, E4 queue, E5): the real staff pages exist (`/moderate`, `/review`, `/expert`); proposal: point these in-phone views at them rather than rebuild them. A25 grootman: CLAUDE.md §12.6, needs the operator's approved design.

## Tonight's prototype: the steps, ready for when session 1's step 7 lands
AWS: `C:\Users\nqobi\Projects\mcsa-aws-status.txt` does not exist, so the prototype goes out over the link.
1. Session 2 merges `build/v2-refresh` (with session 1's crisis fixes and the Unit A link tool) into `build/ui-refresh`, keeping every ledger entry.
2. Session 2 runs one full regression alone (the 9 Nov rule: always before a demo build), then resets the new-look database:
   `node tools/demo-db.mjs --reset --db mcsa_demo_ui --env .env.demo-ui` (it must end `PASS demo-preflight`).
3. The operator starts the link, from `C:\Users\nqobi\Projects\MCSA-v2\.claude\worktrees\ui-refresh`:
   `node tools/demo-link.mjs --env .env.demo-ui --port 3002 --gate 3012 --name new-look`
   and sends the READY line. It works only while the laptop and that window stay on; the address changes if it restarts.

## 10 Nov, after midnight
- The demo runs on the new look (operator). Link: `https://realtors-sealed-yrs-bar.trycloudflare.com` (started by the operator ~00:40; it lives only while that window and the laptop stay on).
- Merged session 1's `7f1c7bd` and `565667d`. Prototype regression s2p GREEN: audits 23/23, Tier-1 + unit 588/588, Chromium 260/260.
- L185–L188: offline and security proofs over the link and on `mcsa_demo_ui`; DEMO_SCRIPT 1c and 1d. `mcsa_demo_ui` reset afterwards.
- The operator must: rehearse 1c on his phone in airplane mode (never done by anyone); let each page finish loading with signal before airplane mode.
- After the demo: `POST_DEMO_BUILD_PROMPT_2026-11-10.md` as session A. Answered 10 Nov ~01:20 (recorded in `operator/OPERATOR_ANSWERS_2026-11-08.md`): three disability Firesides; LGBTQ+ 18+; S1–S6 incl. S2 approved; offline session hint yes; help-card lines approved without hours; "I'm not safe" under HELP on Home; mood ring hidden by default; wire.js and MockupApp stay class A. Do not ask these again.
