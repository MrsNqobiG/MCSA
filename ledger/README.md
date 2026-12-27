# The build log, one file for each entry

New entries go here, not in `BUILD_LEDGER.md`: that file holds the older ones and stays as it is.

- One entry, one file, named by its number: `L870.md`. It starts with `## L870 — what changed (date)`. Any session's letter will do (`F261.md`, `G82.md`), always as its own file.
- An entry that records a DEFECT or FINDING has a `GUARD:` line naming, in backticks, the test or check that would have caught it.
- Two branches with the same number clash when they are joined. The later one takes a new number.

`tools/ledger.mjs` reads both places; `scripts/audit/ratchet.mjs` checks them.
