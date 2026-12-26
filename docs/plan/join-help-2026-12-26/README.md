# Joining "deletion-waits" (28f8e6f0) with "batch-1" (ad70d07d)

**Limits first.** This is a plan, not a merge. The join was made and tested on one machine only and is not pushed. It ran in Chromium only, in nine
spec files. The merge itself waits for the operator's yes. PR 138's open Firefox fault (`mcsa-queue` still listed after a log-out) is not touched here.

Three files clash: `BUILD_LEDGER.md` (keep both sides), `src/lib/help-request.js` and `src/routes/api/crisis/tickets/+server.ts`.
`src/lib/server/triage.ts` merges without a clash, but it must change too: without that, a name he took off can come back.

## What each side does
- **batch-1 (N20):** "I'm not <handle>". The same request, marked `notHim`, goes or stays without that name.
- **deletion-waits:** F281: during a sign-in fault a request goes at once without a name, and gets it later. F282: a refusal is said. F285: storage
  that never answers does not hold the request up.

## Rules that neither side has alone
1. **"Not him" wins over "his name comes later".** `neverName(ref)` takes the "name still to come" mark off the request. It runs before
   `takeNameOff`, when the answer comes in and once more after a new request is stored.
2. **`putNameTo` holds the request first and reads the mark after it,** so the two at the same moment end without a name.
3. **"Not him" during a fault, on a request that is already under a name: 503, "try again".** batch-1 relied on the old 503, which F281 took out.
   Without this rule the phone is told "done" and the name stays on.
4. **A request marked "not him" never waits for a name:** no `nameWaits` when it is stored, no `again` in the answer.
5. **Copies on the phone are written one after the other** (`keepSoon`), each waited for at most `keepWaitMs`. So storage that answers late
   leaves one marked copy, and "not him" goes even when storage never answers.
6. **Once the team has it, the page never goes back to "sending"** when he says "not him".

## Line by line
`src/lib/help-request.js`
| Place | Take |
|---|---|
| type of `cur` | both: `went` and `notHim`, and `writing` |
| after an answer | first `if (outcome === 'again') went(run, line);`, then batch-1's `if (asHim && run.notHim)` line, then deletion-waits' settled block, with batch-1's `unkeep(run)` for removing the copy |
| `start()`, keeping the copy | neither as it is: `await keepSoon(run)`, which holds F285's time limit and batch-1's `keep(run)` |
| `keptLate` | deletion-waits, with `unkeep(run)` |
| `notHim()` | batch-1, with `if (!run.busy && !run.went)` before "sending", and `await keepSoon(run, true)` in place of its own swap |

`src/routes/api/crisis/tickets/+server.ts`
| Place | Take |
|---|---|
| import | both, and `neverName` |
| before `nameless` | batch-1's `notHim` and `nameless` lines. Leave out its 503 line: F281 replaced it |
| start of `try` | `neverName`, then batch-1's `takeNameOff` |
| after `prior` | new: rule 3 |
| `meta` of a new request | deletion-waits, with `&& !notHim` |
| after `requestTick()` | `neverName`, batch-1's second `takeNameOff`, then deletion-waits' `sent(...)` with `&& !notHim` |

## How to do it
1. Merge. For the two code files take deletion-waits' version, and leave `triage.ts` as deletion-waits has it. Then `git apply join.patch`. The patch is made against 28f8e6f0. If either side has
   moved since, use the tables.
2. Copy `not-him-do-both.unit.txt` to `tests/unit/not-him-do-both.test.ts` and `not-him-do-both.tier1.txt` to `tests/tier1/not-him-do-both.test.ts`.
3. Write a ledger entry with both as its guards.

## Checks on the trial join
- Units: 2,408 passed. Tier 1: 43 passed in five files, the seven new ones included.
- With rules 1 and 3 switched off, five of the seven new Tier 1 tests fail.
- Chromium: 58 passed (help-card, not-him-log-out, help-do-both, help-refused, help-storage-silent, signed-out-help, shared-phone, crisis-retry, reply-help).
- Not run: the audits, the other browsers, the whole suite.
