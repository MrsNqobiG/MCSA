# Five branches that could get lost (31 December 2026)

Reading only: no app code changed, nothing joined, nothing deleted.

**Compared with:** main `1a59cd86`, `gemini/batch-4` `a97adc06`, `gemini/help-area` `4506bb4d`. For help work also the approved log-out stack
(`gemini/request-outlives-tap`), `gemini/next-man-choices` and `claude/session-lookup-honest`.

**Limits first**
- "Proven" means a test or a small probe failed on a production build or a real database of main, on this machine. The full suites were not run.
- Browser checks ran in Chromium only. Firefox and WebKit were not run.
- Most browser tests came from the branches themselves, so they look for that branch's own words. Where that could mislead, the row says what main does instead.
- The other tips were read, not run, except two help probes that were also run against the `help-request.js` of `gemini/request-outlives-tap`.
- "Missing" is about these commits. Another session may hold unpushed work.

## A. Still wrong on main, and about help

None of these is on batch 4 or the help area either.

| # | What happens to a man or a moderator | Where on main | How known | Fix waits on |
|---|---|---|---|---|
| 1 | When the server is overloaded, the distress review queue `/review` is turned away. The operator (AD2) said never shed it | `src/lib/server/load-shed.js:18-25` (not in the list) | Proven: GET and POST `/review` at 1,500 ms lag give `everything_else`; `/expert` and `/help` give null | `helper/moderators-land-on-review` `cb7af5cb` **only**: its code and tests pass on today's main |
| 2 | The phone's storage never answers: "I'm not safe" is never sent, and "Sending" stays on screen | `src/lib/help-request.js:112,134` (`await keep(run)`, no time limit) | Proven twice: probe (0 sends in 60 s; same on the log-out stack) and browser | `gemini/join-help-notes` F285; also 1 s limit in `claude/session-lookup-honest` |
| 3 | The sign-in check fails: his request is answered "try again" and nobody is told. Operator: "do both" | `src/routes/api/crisis/tickets/+server.ts:66` | Proven in browser: 0 requests, 1 expected | `gemini/join-help-notes` F281 **only** |
| 4 | MCSA refuses his request: the line goes blank and he is told nothing. Operator: "option 1 + or try again", "Take him to help" | `src/lib/help-request.js:184` (`setState('')`) | Proven twice: probe (same on the log-out stack) and browser | `gemini/join-help-notes` F282; a different 'not taken' line in `claude/session-lookup-honest` |
| 5 | He deletes his account while a request is unsent: the request is deleted with it. Operator: "No, deletion waits" | `src/lib/MockupApp.svelte:727` | Proven in browser: 0 requests after signal came back | `gemini/join-help-notes` F286 **only** (`gemini/deletion-waits` is inside it) |
| 6 | After a deletion the help page doesn't open without signal. Operator: "Yes, deletion keeps it" | `src/lib/MockupApp.svelte:727` (`keepCrisisCard: false`) | Proven in Chromium: `/help` gives "no internet" | `gemini/join-help-notes` F286 **only** |
| 7 | He logs out while a request is unsent: he is warned, then it is deleted with no last try. Operator: "Let it complete", "One more try first" | `src/lib/LogOutPanel.svelte:34`, `dropTicket()` in `MockupApp.svelte` | Browser tests fail, but they look for the new words. The warning is there; the last try is not, by reading | `gemini/join-help-notes` F280 **only** |
| 8 | He presses "I'm not safe" before the app has loaded, on a phone with slow storage: nothing is kept, so he is not asked later. The numbers do come at once | `static/early-help.js:72` (moves on after 0.3 s) | Proven in Chromium | `build/early-press-late` **only** |
| 9 | On the all-numbers page two numbers can both read "Copied", so he can't tell which one he has | `src/lib/components/PlainNumbersBlock.svelte:21,63` (each block remembers its own) | Proven in browser: 2, 1 expected | `gemini/crisis-fix-tests` GCF-06 **only** |
| 10 | A new Tier 1 request that lands while alerts are being sent waits for the next 10 s tick. Late, not lost | `src/lib/server/run-once.ts:20` (skips) | Proven on a database | `gemini/crisis-fix-tests` GCF-01, second half |

**Most at risk:** row 5. The vault (`status/crisis-security.md`) says deletion and a waiting request are covered by `gemini/deletion-waits`, and the older
Crisis session withdrew its own versions because of that. But `gemini/deletion-waits` is not in batch 4, the help area or the log-out stack.

## 1. `gemini/crisis-fix-tests` b0595d00

| Commit | Verdict |
|---|---|
| `53c53b84` GC0, types in the scaffold tool | Already there (`tools/gemini/scaffold.mjs`) |
| `a6266537` GC1, all-numbers and someone-else pages | Already there (`src/routes/help/numbers`, `help/someone-else`, `src/routes/+error.svelte`) |
| `c72c7d3f` GC2, triage notes | Already there (`review/crisis-triage.md`) |
| `be0ba4ab` help-number tests | Already there (`tests/tier1/gc1-help-adversarial.test.ts` and its browser file) |
| `89276657` GCF-01, alerts | **Half.** One statement for all due alerts: there in other words (`src/lib/server/alert-outbox.ts`; 1,500 open requests took 140 ms). Waiting instead of skipping: **missing**, row 10 |
| `a646865b` GCF-03, numbers on the last error page | Already there (`src/error.html`, `5d32e8a8`; same as its generator writes). Main's page has no link home; its numbers are there |
| `979c9268` GCF-02, reports queue | **Half.** The total and "Showing the oldest N of M" are there (`src/routes/moderate/+page.svelte:231`). No next page: with 120 reports only 50 can be reached until some are decided. Proven on a database. This is the abuse queue, not the distress queue |
| `2a95122c` GCF-04, numbered report headings | There in other words (`src/routes/moderate/+page.svelte:250-251`, L732) |
| `2f20bc5d` GCF-06, one "Copied" | **Missing**, row 9 |
| `80308810`, `61b87675` tests | Partly. Worth keeping: `help-numbers-copy`, `alert-outbox-backlog`, `reports-paging`, `room-posts-newest` (passes on main), and `no-silent-skip`: main has no check that a database test which skips itself fails CI. That file needs work first: it doesn't understand 12 newer skip conditions. `gc1-rejected-gemini` fails on main for two reasons not looked into |
| `abf3a9eb` notes | No longer relevant as code; keep as a record |
| `1f6b6711`, `a4620f01` GCF-08, rooms | **Half.** The fault is fixed: a room shows its newest posts (`src/lib/server/feed.ts:136`). "Show older posts" is **missing**: posts older than the newest 100 can't be reached in a room |
| `86ff8cf4` GCF-G01, bad cursor | There in other words (`src/lib/server/reports.ts:155`) |

**Suggestion:** take row 9 first (small), then row 10. Rebuild both on today's code; don't join the branch.

## 2. `build/early-press-late` d53e6645

One commit, `1177cadc`: **missing and real**, row 8. Its number F274 was also used by another branch, so it needs a new one. Its own limits: a first visit has no
worker yet, so nothing can be kept then; the Crisis builder hasn't read it. It adds a message to the service worker, so it needs a crisis review.

## 3. `gemini/join-help-notes` 56510ef3

| Commit | Verdict |
|---|---|
| `e2504731`, `cd341308` F280, one more try before a log-out | **Missing**, row 7 |
| `28b5e32f`, `3b042ea1`, `654f17ec` tests for F280 | Go with it |
| `6158e97e` F281, "do both" | **Missing**, row 3 |
| `c243214b` F282, a refused request is said | **Missing**, row 4 |
| `ad244842` F285, storage that never answers | **Missing**, row 2 |
| `1970d080` F286, deletion waits; the help card stays | **Missing**, rows 5 and 6 |
| `9be3568a`, `ada1e2cc`, `707b6bfa`, `43d57ac4`, `e95814fc`, `25775ca7`, `ca3d3502`, `9719e1f1` log entries | Text only. Numbers F280 to F286 are now used for other things on main or the help area: renumber |
| `56510ef3` the join plan | Still needed: its rule that "Not him" wins over "his name comes later" is written down here. Its patch is for older code |

Main's own `docs/plan/operator-answers-not-on-main-2026-12-26.md` lists rows 3 to 7 as "Not built".

**Suggestion:** the Crisis builder rebuilds these on top of the approved log-out stack, one at a time: 2 and 4, then 3, then 5 and 6, then 7. Rows 2 and 4 are also
answered in `claude/session-lookup-honest`, so choose one version before building. Copy and clinical wording stay unsigned.

## 4. `gemini/ci-fix-build` f40359bc

These are the checks that stop bad code, not the app. **No live leak was found:** the branch's stricter versions of the log, raw-HTML, AI, monitor,
security-folder and store checks pass on today's main. The stricter secret check stops only at a made-up word in `tests/tier1/audit-unwritten.test.ts`.
But 81 of its 168 tests fail on main. Some fail only because main's scripts moved on; those are marked.

| Commit | Verdict |
|---|---|
| `4e268dc7` secrets, raw HTML, typed numbers | **Missing.** Main says OK to: a private key, a secret in `tests/` or a workflow, a tracked `.env.production`, a second secret after an allowed one; `outerHTML`, `srcdoc`; a ten-digit number with no spaces |
| `b7a22cd7` log check and logger | **Missing; privacy.** A message body in the log text or in the allowed `reason` field passes the check, and `src/lib/server/log.ts` would write it. Nothing on main does this today |
| `ba802691` GUARD lines | **Missing.** Tried on main: a plain "DEFECT:" with no guard passes, and so does "none possible" with no reason. The stricter version finds 9 older entries to repair |
| `e2a77298` launch gates | **Missing.** The production check passes when every gate is marked non-blocking, or when all but one are deleted |
| `10544951` store separation | **Missing; privacy.** A view that lets the clinical login read identity isn't caught. No such view exists today. The older version also flags the monitor's read of `clinical.alert_outbox` (step, status, time), which main allows on purpose (`scripts/audit/db-grants.mjs:76`) |
| `985b3726` npm 11 in CI | There in other words (`.github/workflows/ci.yml:71,217,315`, `Dockerfile:7`, `android-nightly.yml:61`; L716) |
| `8df186b4` workflow pins | **Partly.** Main catches a movable tag and an unpinned install. It still passes: an unpinned action or write permission in the one-line style, write permission in other workflows, a broken workflow file, a job that deploys |
| `de649bf7` unused files, card size | **Half.** A script in the served help card is caught on main. A new unused file still passes: tried on main |
| `30f7239a` wording in three docs | Not checked line by line |
| `74abf990` directory numbers | **Missing.** A second published number nobody dialled passes, and so does a number that differs from the one dialled. Nothing is published today; needed before the directory goes live |
| `ac285ec6` screen check | Not known: its test can't run against main's newer script |
| `4528bf2f` languages | **Missing.** A crisis line marked reviewed with no reviewer passes, and so does a display with a different sentence |
| `e8632ded` AI, monitor, crisis words | **Missing.** AI reached by a dynamic import, a `.mjs` file or a plain web call on the crisis path passes; so does a number typed with dots in the crisis words |
| `41e7f0a7` smaller checks | **Missing.** Each of the seven has at least one seeded fault that passes |
| `61bf4afc`, `4086fbc0`, `44ddba84` tests | Worth keeping; some need a refresh for main's scripts |
| `549cd653`, `f40359bc` notes | Records only |

**Suggestion:** one repair branch by the CI builder, in this order: logger and log check, secrets, store separation, AI on the crisis path, directory numbers before
anything is published, then the rest. Carry the idea over, not the files: main's scripts have changed since.

## 5. `helper/moderators-land-on-review` cb7af5cb

**The clash is simple.** It is only in `BUILD_LEDGER.md`, where both sides added entries: keep both. The code joins by itself on main, batch 4 and
`build/admin-screens`; put on today's main, its two test files pass.

**It is worth more than its name says.** It holds the only repair for row 1: it puts `/review` on the list that is never turned away. It also sends
moderators and admins to `/review` after signing in when their own page would be turned away. It needs its own yes from the operator before it joins.
