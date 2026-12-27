# Crisis builder: where the work stopped (27 Dec 2026, 15:29 UTC)

WIP, paused. No merges. Nothing restarts until the operator says so.

## First on resuming: F315 is not finished
`gemini/kept-request-alone` 6ce66b20 (code as 50b938da), F300 + F304 + F315. Two WebKit failures, causes not known:
1. `log-out-help-closed.spec.ts` "F315: what is written before the answer is never kept": 10 of 10 failed in WebKit, passed in Chromium. Two seconds after the clearing the check-in store still holds 1 record and the messages store 2. Not known: only slow, never deleted, or the test's own look keeps the store open. Run it on 31ee55c1 and main too. Until then nobody may say "nothing is left" for WebKit.
2. `signed-out-help.spec.ts` "F300: left on the phone from before…": 1 of 10 failed in WebKit; the kept request was not tried again within 5 seconds of `online`.

| Check on 50b938da | Result |
|---|---|
| Units | 2,409 passed, 2 skipped |
| WebKit x10, logged-out-kept + signed-out-help | 179 of 180 |
| WebKit x10, log-out-help-closed | 230 of 240 |
| Firefox, neighbours | stopped at 59 of 88, none failed |
| WebKit, neighbours | stopped at 17 of 79, none failed |
| Chromium groups, x10 in Chromium and Firefox, Tier 1, audits | not started |
| The join, `gemini/wip-f300-join` 59521a8f | nothing run |

On 35ab92ac (before F315): Chromium 564 and 166 passed; own tests x10 Firefox 380 of 380, Chromium 379 of 380 (the one is F315).

## Then
1. The join, then `gemini/kept-after-log-out-f300` (still 79be1bd0) moves up to it.
2. F308 `gemini/form-limits` 35cfbbfa: browser files, full Tier 1, audits.
3. Help area: merge d792b899 (F314), F310, F306 and the above once read. Then the 55 rows: each screen opened and compared with its entry in `MCSA_Screens_List_v1.md` before it is marked. Only read so far, no row changed.
4. F302 f5d2f137 and F303 122a090a are for batch 5.

## One small commit after the help rows
Operator, 27 Dec, asked "Shall we keep worries out of his download, with the plain sentence, until a lawyer decides?": "Yes, keep them out". Not a yes to merge.
- F312's entry and the list in `export-complete.test.ts`: that answer in place of OPEN for the operator. It stays ⟦LAWYER-UNSIGNED: s23⟧; `notListed` stays word for word.
- A lawyer item: may we leave it out; is one sentence, the same for everyone, enough; what must a person check when a man asks.
- "He can ask us, and a person decides each request": shown only once the privacy email is configured. Never write an address in.
- `notice` says "This is everything", which is not true. Proposal: "This is what we hold about this handle, except what is named below" ⟦COPY-UNREVIEWED⟧, placed so that it does not clash with export-complete in batch 2.
- F313's entry: the hash uses the same argon2 settings as sign-up.
