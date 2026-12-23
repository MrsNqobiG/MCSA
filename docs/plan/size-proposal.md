# What a phone stores, and the size limit (proposal, 23 Dec 2026)

**Status:** a proposal. Nothing is changed. The limit is the operator's; the gate belongs to the Integration & CI builder.

**The problem.** All scripts together may be 520 kB and all styles 96 kB. With `main` and `gemini/screens-build` merged in, this branch has 202 pages: **677 kB and 115 kB** (gzip, 23 Dec, F51). That is 157 kB and 19 kB over, so the size check fails. The first visit to Home is inside its own limit (131.7 of 132 kB; styles 14.3 of 18).

**Why the total matters.** The service worker saves every built file on a man's phone at his first visit, so he pays for all of it, staff pages included.

| | Scripts | Styles |
|---|---|---|
| Saved on a phone today (now 677 and 115; the rows below are from the 646 kB build) | 646 kB | 111 kB |
| Without staff pages | 603 kB | 103 kB |
| Only Home, its lazy screens and the pages that work with no signal | 301 kB | 42 kB |

**Recommended.** Save only the last row ahead of time, and save any other page when he first opens it. Then set the total limit on what the phone saves, not on what exists. That more than halves the data a man pays for, and new pages stop pushing against the limit. The help card is saved first and separately, and does not change.

**What it costs.** A page he has never opened would not open with no signal. Today it does not either, unless it is on the kept list: its code is saved but the page is not. Moving inside the app to such a page with no signal may work today and would stop (not measured).

**What trimming can give (measured on the merged build).**

| Step | Saves at most |
|---|---|
| Pages with nothing to press send no scripts (`csr = false`): 25 member pages | 21 kB |
| The same for staff pages with nothing to press | 13 kB |
| All of the staff pages' own scripts, if none were sent to members | 39 kB |

Together that is about 60 kB, and 157 kB is needed. Splitting by route changes the first load, not the total. No page but Home is over 8 kB, so there is no large piece left to remove.

**If the answer is no.** The totals need a written decision for a higher number, about 700 kB and 120 kB, or some features stay out.
