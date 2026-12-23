# What a phone saves, and the size limit

**Decided, 23 Dec 2026.** Operator: "Save only those pages." Recorded in `operator/OPERATOR_DECISIONS_2026-10-19.md`; built in F52.

At install the phone saves the scripts and styles of Home and of the pages that work with no signal, with what those pages load later. The list is `config/saved-pages.v0.json`. The limits of 520 kB and 96 kB now count what is saved.

| (gzip, 23 Dec) | Scripts | Styles |
|---|---|---|
| Every page, as saved before | 677 kB | 115 kB |
| Saved now (98 pages) | 463 kB | 74 kB |
| Limit | 520 kB | 96 kB |

That is about a third less for both. The proposal said "more than halves": that counted fewer pages. Plans, courses, conversations and other pages that keep his words on the phone were added, because without their scripts those features would have stopped working with no signal.

**What it costs him.** With no signal, a page that is not on the list says "This page didn't load", with Try again and the help numbers. The worker does not save pages as he opens them: on a shared phone that would show the next man what was opened. His browser may still have its own copy for a while.

**Still open: his Plans.** They live on his phone, but opening them asks the server for co-sign news first, so with no signal they open only if he is already on a Plans page. This was so before. It is a small unit of its own, after PR 5.
