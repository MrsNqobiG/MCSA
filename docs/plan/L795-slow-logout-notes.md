# L795: a slow log-out can take the next man's things (work in progress, 26 Dec 2026)

**Nothing is fixed yet.** This branch holds tests that show the fault, and the plan below. No app code has changed.
Build on `gemini/slow-log-out-proof` (301b036c) and fold `tests/e2e/slow-logout.spec.ts` into its one test file.

## What the tests show on main f873c290 (Chromium only)
Failing, as they should until the fix:
- A logs out slowly and B signs in: B is bounced from /journal to the start page.
- One man logs out slowly, signs back in and writes: his journal never opens.
- B's unsent change is deleted once the old clearing is over.
- A clearing is owed and nobody can say whose: the words of the man who is here are deleted.

Passing: the slow journal, the third man in the leaver's place, the app closed before anything is cleared, and HELP while a clearing is stuck.

## Cause
`mcsa.out.v1 = 'w'` says that a clearing is owed, never of what. Each next open (`askMe` in `MockupApp.svelte`) starts the whole clearing
again: it empties localStorage, deletes the queue, and deletes every man's stores when it can't tell who left.

## Plan (not built)
1. Two steps. Step one runs once, in one go, at the next page load or in the log-out itself: localStorage is cleared and every store that must go is
   written down by name, one key per store (`mcsa.left.<name>` with an id). `mcsa.out.v1` keeps its 'w' until the last one is gone.
2. Step two deletes the stores on that list. Each is struck off once deleted, under a Web Lock for that store, so no name is deleted twice.
3. Before any store is opened, the messages and the queue too, a name still on the list is deleted first. If that takes too long the page says it
   can't open. The queue waits 1 second at most, so a request for a person is sent without a kept copy rather than held up.
4. `askMe` never clears again. The layout only sends a man to the start page when nobody has signed in since.
5. If it can't tell whose clearing is owed (a list with a man on it and no leaver written down), it deletes only places already marked as nobody's.
6. The leaver is written down before the log-out is, so step one always knows him.
7. An account deletion puts every store on the list.

## Still to do from the review
- A kept "I'm not safe" made after a sign-in is never deleted or cancelled by an older clearing: `wipeQueue()`, `helpRequester.cancel()` and `sync.cancelAll()`.
- It is only sent as the man who pressed it; the other man's goes unsent (F43).
- A test with signal back at the next open: it reaches the server once, as him, and the screen doesn't say it went before it did.
- The clearing still owed across two more opens, and with the app closed in the middle.
- Firefox and WebKit; the log-out, shared-phone, delete, week, dm, crisis-retry, early-not-safe and offline-queue tests; Tier 1.
