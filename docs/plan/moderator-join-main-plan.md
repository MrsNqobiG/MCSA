# Joining main to `helper/moderator-area`: the plan

Written 31 December 2026 from a trial join in git that changed nothing: `f397303b` against `gemini/batch-4` as it stood that day
(main with batch 3 is in it). Nothing has been joined. Count again on the day; the numbers move, the reasons should not.

## What to expect

- 59 files clash. 39 of them clash with main already.
- This branch has 58 commits of its own. The rest of what it carries is the older work of `build/admin-screens`, so most clashes are not the
  moderator screens at all: my own commits touched 16 of the 59.
- `build/admin-screens` is not in batch 4 either, and has 385 commits this branch lacks. It has 43 clashes with batch 4, and this branch has 43 with it.
- `helper/reports-leave-distress` clashes with this branch in 26 files: the same two repairs (L976, L977) are on both, and it carries newer log-out work from main.

**Best order:** batch 4 lands, then `reports-leave-distress`, then `build/admin-screens` joins main in its own session, and this branch joins main last, once.
Joining before `build/admin-screens` means settling its clashes here and again there.

## Whose version wins

| Files | Take | Why |
|---|---|---|
| `src/lib/private-store.js`, `private-wipe.js` | Main's, with two store names added back (trap 1) and with F198 | Main's log-out work (F279 to F299) is newer and reviewed. F198 comes from the Crisis builder, written into main's version with the corrected test. Until that has landed, a journal line called saved can still be lost, so don't join before it. |
| `message-store.ts`, `post-store.ts`, `recovered-client.ts`, `routes/journal/+page.svelte`, `MockupApp.svelte`, `wire.js`, `AfterCheckin.svelte` | Main's first, then add this branch's features line by line | Main's hold the log-out and lost-words repairs. This branch's drafts (`mcsa-drafts`) and share cards have to go back in. |
| `server/reports.ts`, `routes/moderate/*`, `routes/review/*` | Both | Main added how many are open in all (L791, L794), and "held, never published" on a post (L831). This branch added covering, leave-alone, "somebody else reads this" and the reason kept for a shift. No line replaces another. |
| `server/posts.ts`, `one-post.ts`, `api/posts/+server.ts` | Both, by hand | Main refuses a post while a deletion is planned, and heavy words in it still reach a person (L831). This branch saves a post, his ask for a rally and the notice in one step (L847), and has the room rules (F196). Main's refusal and its safety hold go first, then the one step. |
| `server/rally.ts`, `fireside-community.ts`, `dm.ts`, `bookings.ts` | Main's turn per man, with this branch's work inside it | Main's `oneTurn` stops many taps at once from passing a limit. This branch's `inOne` saves two things together or neither. `oneTurn` is already one step: pass its connection to the helpers here. Never call `inOne` inside `oneTurn`, or one press holds two connections. |
| `server/experts.ts`, `routes/verify/*` | Both | Main counts all who wait and never pushes a new expert off the list. This branch has second looks and the register checks. |
| `server/rights.ts` | Main's, then this branch's export lines added | Main's copy says more (L805, L1001). This branch's extra lines need the operator's yes first, as agreed. |
| `hooks.server.ts` | Both, in the order of trap 2 | Main has one gate for the staff areas; this branch has the banned man's and the applicant's doors. |
| `service-worker.ts`, `sw-kept-pages.test.ts` | Both lists of kept pages together | Main adds `/help/write`. This branch adds the safety plan, the Plans pages and the dead-zone page. |
| Plans, cosign, grootman and Firesides files, with their tests | Main's, then this branch's additions | Main tells a man that a shared Plan or goal has ended (L835). |
| `tests/e2e/*` that clash (8) | Main's, then this branch's own cases | Main's wait for the thing itself, not for a guessed time. |
| `playwright.config.ts` | Main's | Its longer limits and reports were measured. |
| `BUILD_LEDGER.md`, `operator/OPERATOR_DECISIONS_2026-10-19.md`, `config/prelaunch-gates.v0.json` | Every entry of both | Records. Nothing is dropped. |
| `config/screens-612.v0.json`, `docs/audit/U4-db-grants.md` | Both; where one screen has two states, the one whose test is in the joined tree. Then write the lists again with their tools | The tracker and the grants list are made from the code. |

## Traps: a join that looks finished and is wrong

1. **The safety plan would stay on the phone after a log-out.** Main's list of private stores does not have `mcsa-drafts` or `mcsa-safety-plan`. If main's
   file is taken as it is, log-out and deletion leave both behind. Add the two names, and check it with the log-out test before anything else.
2. **A professional nobody has checked yet would be locked out of his own application.** Main's gate (`staff-gate.ts`) lets nobody unverified into `/expert`.
   This branch has pages for him there: `/expert/agreement`, `/expert/check`, `/expert/notice` and `/expert/tour`. Put those four in `APPLICANTS`. The order in
   the hook: the applicant's and banned man's doors, then main's gate, then the page. I opened all 93 pages of the five areas as everybody the gate refuses:
   only those four, and `/expert/alerts` for an admin (main lists it already), let anybody else in.
3. **The word list.** This branch's `posts.ts` reads `lexicon.v1.json` and main's reads `lexicon.v2.json`. Main's wins. Both files stay on the disk, so picking the wrong side of that clash still builds.
4. **`lifeNow` and `WIPED`** are gone from main's private store. `src/lib/his-phone.js`, which only this branch has, uses `lifeNow`. It needs main's way
   of asking (`belongsTo(handle, stands)`).
5. **Migrations 0180 to 0182 come from main** and sort before this branch's 0188 to 0235. The tool applies any file it has not applied yet, in name order, so an
   existing test database takes them late, which is a case nobody has tried. Run once on an empty database and once on one that is at 0235 already.
6. **New writing while a deletion is planned.** Main refuses community writing then. Ways to write that only this branch has were never asked that
   question. List them after the join and give each a yes or a no.

## The day itself

1. One join commit, no other change in it. Private stores and the hook first, then the server files, then pages, then tests, then records.
2. `svelte-check` and the unit tests before any test is changed. A test that goes red is read first: is it main's rule or this branch's?
3. Traps 1 to 6, each with a test that was seen red.
4. All units, all of Tier 1 on a new database, all audits, all of Chromium. Firefox and WebKit on another machine.
5. The log-out tests and `staff-door-presses.test.ts` a second time, on the last commit.

Not known yet: what batch 4 looks like when it lands, and whether `build/admin-screens` goes first. That order is the operator's and the supervisor's to give.
