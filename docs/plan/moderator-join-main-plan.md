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

## Size: what his phone saves (a proposal, nothing built)

Measured 31 December 2026 on built code, compressed. The limit is 520 kB and stays. This branch is at **515.89**, so 4.1 kB is left before batch 4 and
the look are joined. Main is about 32 kB lighter (484.9, by adding up the same files). The savings below were each worked out by leaving that part
out of the saved list and adding up again; none was built or tried in a browser.

**What weighs most:** Home itself, 71 kB in one file, and the framework's three shared files, 64 kB. Home with everything it can open later is about 253 kB, half of all that is
saved. After that no single page is above 7.5 kB (a conversation 7.5, sharing with a professional 7.4, a post 6.9, a plan 6.2, goals 5.6). The staff pages with their own address (`/staff`, `/moderate`,
`/admin`, `/review`, `/verify`) are not saved at all, and a test holds that. What is saved for staff sits inside Home, as screens it can open later.

| Could stay out | Saves | Who loses what with no signal |
|---|---|---|
| **1. The two staff screens in Home:** the professional's desk and the moderators' queue | **5.2 kB** | No member. Staff need the server there anyway |
| **2. The four screens for joining as a professional**, with their notice | **6.8 kB** | A man who applies. Nothing can be sent without signal |
| 1 and 2 together | **12.0 kB** (to about 503.9) | |
| 3. The moderators' escalation screen, with 1 and 2 | 13.5 kB in all | Not before the Crisis builder says so: it belongs to the distress path |
| 4. Search, booking, a session, a professional's profile, the spare keys panel | 9.9 kB | Members. The keys panel must stay until somebody checks that it always comes with new codes. The others: look at each first |

**My recommendation:** 1 and 2, nothing else for now. Those screens already have an answer for this: `LaterScreen.svelte` shows Back, Help, "We could not get this page. Check your
signal and try again." and Try again. Today it is only seen if the saved copy is missing.

**How, when there is a yes:** a short list of names in `config/saved-pages.v0.json` that `savedFiles` in `scripts/audit/first-load.cjs` skips. The worker and the size limit both read that one
function, so they cannot disagree. Tests: a name that is not in the build fails; no name on the list may be a help, crisis or member screen; and in the browser, with no signal,
each of the six shows Back and Help, and `/help` opens from there. Home is saved whole today and a test says so in its name, so this needs a yes first.

**Not a cure:** 12 kB is under 40% of what this branch adds to main. Count again after batch 4 and the look are in. If it is still too much, the next question is Home's own 71 kB.

## The day itself

1. One join commit, no other change in it. Private stores and the hook first, then the server files, then pages, then tests, then records.
2. `svelte-check` and the unit tests before any test is changed. A test that goes red is read first: is it main's rule or this branch's?
3. Traps 1 to 6, each with a test that was seen red.
4. All units, all of Tier 1 on a new database, all audits, all of Chromium. Firefox and WebKit on another machine.
5. The log-out tests and `staff-door-presses.test.ts` a second time, on the last commit.

Not known yet: what batch 4 looks like when it lands, and whether `build/admin-screens` goes first. That order is the operator's and the supervisor's to give.
