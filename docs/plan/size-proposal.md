# What a phone stores, and the size limit (proposal, 23 Dec 2026)

**Status:** a proposal. Nothing is changed. The limit is the operator's; the gate belongs to the Integration & CI builder.

**The problem.** `gemini/screens-build` limits all scripts together to 520 kB and all styles to 96 kB. This branch has more pages: 646 kB and 111 kB (gzip, measured 23 Dec with F47). It will fail that limit when the two meet. The first visit to Home is inside its own limit (131.7 of 132 kB; styles 15.0 of 18).

**Why the total matters.** The service worker saves every built file on a man's phone at his first visit, so he pays for all of it, staff pages included.

| | Scripts | Styles |
|---|---|---|
| Saved on a phone today | 646 kB | 111 kB |
| Without staff pages | 603 kB | 103 kB |
| Only Home, its lazy screens and the pages that work with no signal | 301 kB | 42 kB |

**Recommended.** Save only the last row ahead of time, and save any other page when he first opens it. Then set the total limit on what the phone saves, not on what exists. That more than halves the data a man pays for, and new pages stop pushing against the limit. The help card is saved first and separately, and does not change.

**What it costs.** A page he has never opened would not open with no signal. Today it does not either, unless it is on the kept list: its code is saved but the page is not. Moving inside the app to such a page with no signal may work today and would stop (not measured).

**If the answer is no.** The totals need a written decision for a higher number. Trimming cannot find 126 kB: no page but Home is over 8 kB.
