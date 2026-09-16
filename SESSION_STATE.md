# SESSION_STATE — updated 16 Sep 2026 (session 1: audit, optimise, plan → Gate 0)

## What works (with evidence)

- **Repo** at `C:\Users\nqobi\Projects\MCSA` (git, `main`), 5 commits: baseline → supplementary docs → toolchain → CLAUDE.md v2 → Gate 0 package.
- **`tools/extract-mockup.mjs`**: deterministic (two runs `diff -r` clean), asserts 40 screens / 6 crisis lines / 12 token colours / 9 lexicon phrases / 3×5 lang strings; output in `docs/extracted/`.
- **`tools/convert-docs.mjs`**: 7/7 docx → `docs/converted/*.md`; headings spot-checked against the independent audit inventory.
- **CLAUDE.md v2**: factual corrections only (formats, sizes, counts, §1a missing-docs register, AGE_POLICY record); no [LOCKED] decision changed — verified via `git diff` review, ledger L4.
- **Gate 0 package** complete in `docs/gate0/` (six deliverables, limitations first).

## What failed / was corrected along the way

- v1 constitution's claims that docx were markdown and PDFs were ZIPs were false (both verified by magic bytes) — corrected in v2, conversion toolchain added instead.
- First extraction run: `PEOPLE` didn't evaluate (referenced `M`) — fixed by passing the extracted moods into the sandbox; `expertList` is actually `const EXPERTS`.

## What's next (blocked on operator)

1. **HARD STOP §12.1** — operator approves/edits `docs/gate0/` (esp. 01 stack, 04 sign-in, 05 storage). Then: M0 scaffold (five schemas as migrations with real DB roles, tokens module, `scripts/audit/*`, CI, empty-app `store-isolation` + `secret-scan` green) → M1 crisis spine.
2. Operator drops the three missing docs into `docs/` when found (§1a register lists what re-derives).
3. §12.4 human re-dial of the six crisis numbers before submission.

## Open questions for the operator

- 05 storage policy proposes keeping the (zero-personal-data) crisis card cached after logout — literal §3.5 would wipe it. Approve deviation or literal wipe?
- Webinars (NODE A13) have no mock-up screen: out of prototype scope unless said otherwise.
- Orphaned-account deletion claims (lost passphrase + recovery code): operator policy needed (04 §Recovery).

## Ledger position

`BUILD_LEDGER.md` through **L5**. No application code exists; no STRUCTURAL failures.
