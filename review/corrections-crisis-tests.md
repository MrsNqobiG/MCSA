# Crisis and security — corrector B: corrections to the tester's tests (19 Dec 2026)

Corrector B (fix the tests), branch `gemini/crisis-fix-tests`, cut from `origin/gemini/crisis-tests` at **be0ba4a**.
I changed tests, one test tool (`tools/mutation-run.mjs`), one measured baseline and this file. **No app code is changed.**
Every "broken code" proof below was a temporary edit, reverted before the next step. `git status src` was clean after each one.

## Limitations first

- **Firefox, WebKit and mobile-safari did NOT run here either.** Only the pre-installed Chromium is available. The e2e specs I touched ran on **chromium** and **mobile-chrome** only.
- I did not run the full e2e suite: only `gc1-help-adversarial.spec.ts` and `help-numbers.spec.ts`, against the production build (`CI=true`, preview). The break-the-code e2e proofs used the dev server.
- Postgres was a local 16 cluster with CI's roles, passwords and env (`.github/workflows/ci.yml`), not the `postgres:16` container. Install: `npx -y npm@11 ci`.
- `origin/gemini/crisis-fix-build` does not exist yet, so there is no `review/corrections-crisis-build.md` from corrector A to read. Nothing here answers it.
- **Two tests are RED on purpose.** Both are code defects the tester found, waiting for corrector A: F-03 (`tests/tier1/gc1-error-fallback.test.ts`) and F-06 (the `RED (finding F-06)` case in `tests/e2e/gc1-help-adversarial.spec.ts`). Until they are fixed, `npx vitest run` and the e2e job fail on exactly these. I did not use `it.fails` or a skip, because either would report green.
- I did not review all 73 Tier-1 files line by line. I swept all of them mechanically: skips, mocks, sleeps, typed numbers, and the §7 list. I read in full and broke on purpose only the files named below.

## Results

| Check | Result |
|---|---|
| `npx vitest run`, fresh seeded DB | 153 files, **1839 passed**, 1 failed (F-03, red on purpose), 2 skipped (`tests/unit`, as before), 1 todo |
| Same suite, second run on the now-filled DB (2,376 open Tier-1 tickets) | **3 failed**: F-03 (on purpose), `reports.test.ts` (F-02, code, confirmed), `firesides.test.ts` (a false red, now fixed: C-07). **Alert-outbox: 15/15** (was 0–5 failures at random: C-04) |
| `npm run audit:all` | **26/26 PASS** (store-isolation and db-grants against the DB) |
| `gc1-help-adversarial.spec.ts`, chromium + mobile-chrome, production build | 22 passed, **2 failed = F-06 red on purpose** (one per browser) |
| Mutation, `src/lib/help-lines.js` (`node tools/mutation-run.mjs help-lines`) | **97.06% → 100%** (34/34) |
| `no-typed-numbers`, `secret-scan`, `log-scan`, `ratchet` | PASS |

## Did each finding come from the code or the test?

| Tester's ID | Verdict | Evidence |
|---|---|---|
| F-01 alert-outbox fails on a filled DB | **Test.** The tester's cause was wrong. | `raiseTicket` does not start a background tick (only `POST /api/crisis/tickets` calls `requestTick`). The leak is the test file's **own** debounce case: it fires `requestTick()` ×50, waits a fixed 300 ms and moves on. On a backlog, the tick it started runs ~2 s, still holding the run-once lock, so the next cases' explicit `outboxTick` **skips silently** (it returns zeros, the same as "nothing to do"). Proof with 1,500 open tickets: the file with the debounce case left out → 14/14 pass; with it → 0, 2 or 5 failures on repeated runs. The tester's measured O(n) planner latency still stands as a code **risk**, but it is not why these tests failed. Fixed: C-04. |
| F-02 reports queue is oldest-50 with no paging | **Code**, confirmed | `src/routes/moderate/+page.server.ts` calls `openReportsWithSubjects()` with no page; `reports.ts` uses `ORDER BY created_at LIMIT 50`. It reproduced on the second run. The test failing is the symptom, so I did not soften it. Left for corrector A (it is the abuse queue, not the distress queue). |
| F-03 no `src/error.html` | **Code**, confirmed by running it | I made the root `+layout.svelte` throw on `?gc1boom` (temporarily), built and served it: **HTTP 500, SvelteKit's built-in "Internal Error" page, 0 `tel:` links** (the `/help` page from the same server: 6). Reverted and rebuilt. The tester's red test was too weak, though: C-02. |
| F-04 `/moderate` landmark-unique | Code (not re-run here). | Out of this corrector's crisis/consent/store/audit/auth scope. The builder's ledger (GC1 LISTED) reproduces it on the base without GC1. |
| F-05 builder's help-lines tests passed on empty groups | Test, closed by the tester. One mutant survived: C-01 | — |
| F-06 "Copied" in several groups, three status regions | **Code**, confirmed. The tester **softened their own test** to pass around it (`.first()`). | New RED test: C-06. It is red on today's code. With a temporary shared copy state in `PlainNumbersBlock.svelte` it passes (reverted). |

## Corrections

### C-01 — The one mutant that survived in `help-lines.js` (tester called it harmless)
- The survivor empties `'help-lines: a crisis line has no number or link'`. It is not equivalent: an empty `Error` is what the server log and `handleError` would carry, and nobody could tell why the numbers broke.
- Fix: the malformed-shape case pins the message (`tests/tier1/gc1-help-adversarial.test.ts`). **100% (34/34)**.
- The run is now repeatable. I added `help-lines` to `tools/mutation-run.mjs` (it was run ad hoc) and recorded the measured 100 in `config/mutation-baseline.v0.json`. I also changed the Stryker sandbox from ignoring `docs` to `docs/*` plus `!docs/extracted`. Without that, the help-lines tests (which read `docs/extracted/crisis-lines.json`) fail the dry run, and no help-lines mutation run is possible at all.
- I also moved the permanently RED F-03 case out of this file. Stryker's command runner refuses to start on a red dry run, so a red case in a module's test list blocks its mutation testing.

### C-02 — F-03's red test went green on a page with no numbers
- The tester's check was `toContain('href="tel:…"')`. A temporary `src/error.html` with **every link inside an HTML comment** passed, as did one with links but **no visible number**, and one with a **script** (a last-resort page cannot depend on the app's code).
- Now in `tests/tier1/gc1-error-fallback.test.ts`. Comments are stripped first. Each line must be a real `<a href>` with its number in the visible text, and the page must have no script and no external resource. Proof with temporary fixtures generated from the card module (never typed): correct page → GREEN; one line dropped / links commented out / numbers missing / script added → RED, RED, RED, RED. The tester's version gave GREEN for "commented", "no number" and "script".

### C-03 — The "rejected Gemini files stay out" guard missed most of them
- **What the supervisor asked:** does it really fail when a rejected file comes back? Mostly **no**. I extracted the 77 rejected paths that still exist in `origin/inbox/gemini-batches-00-28` (latest download per path, in a scratch folder, never committed) and copied each one back at its own path. The tester's guard stayed **GREEN for 53 of 77**, among them:
  - `src/routes/admin/helplines/+page.svelte` (a second source of crisis numbers);
  - `step-up-guard.ts`, `mod-ops-store.ts`, `admin-governance-store.ts`, `research-custodian-store.ts`;
  - `db/migrations/002_clinical_store.sql` and `003_…`;
  - all six-store API routes, `/checkin/heavy`, `/checkin/talk`, `/system/error`, `/help/care/close` and `/help/location/result`.
  
  A rejected file under a **new name** was never caught (it checked 23 fixed paths).
- New guard: `tests/tier1/gc1-rejected-gemini.test.ts` with `tests/rejected-gemini.ts`. It:
  1. reads the list from `review/crisis-triage.md` itself (both Rejected sections; the `batch-23…27` range expanded), so the triage and the guard cannot drift apart;
  2. fails if any rejected path exists (two exemptions, where **our** file has the same name: `/api/checkin`, `wire.js`);
  3. fails if a rejected route exists in **any** form (`+page.ts`, `+page.server.ts`, `+server.ts`, `+layout.*`);
  4. fails if any of 38 identifiers found **only** in the rejected Gemini code turns up anywhere in `src/db/tools/scripts/tests/config`, which catches renames;
  5. fails if anything in `src` links to a rejected route or to Gemini's dead links (`/net/call`, `/help/safety-plan`, …);
  6. keeps the tester's migration-schema and `/api/checkin` checks (the latter now requires a real call to `storeCheckin(` from `$lib/server/checkin`).
- Proof, the same 77 files: in place, **RED for 76/77**. The survivor, `tests/e2e/help-batch-01-part3.spec.ts`, is listed by the triage as *not Crisis-topic*. Copied in under a new name in `src/lib/`, **RED for 75/77**. The other survivor, `tests/unit/batch-28-part2.test.ts`, is CI-topic and is caught at its own path. On today's tree: GREEN.
- The tester's 23-path block is removed from `gc1-help-adversarial.test.ts`, where a comment points to the new file.
- e2e: a new case in `gc1-help-adversarial.spec.ts` requests **every** rejected route (46, from the same list): pages must be 404 with every number, APIs 404. The tester's case covered 8 `/help` pages. Passes on chromium and mobile-chrome.

### C-04 — Alert-outbox Tier-1 cases failed at random on a filled DB (F-01, test side)
- `tests/tier1/alert-outbox.test.ts`. A `beforeEach` now waits until the outbox is idle: the owner can take and drop the `mcsa.job.alert-outbox` advisory lock (an `expect.poll`, not a sleep). The debounce case waits for the tick it started before it ends.
- The debounce case asserted `<= 1` tick started. That passed when `requestTick` started **nothing** (a new help request would then wait for the timer). It now asserts exactly 1, with no wait needed: the tick counter increments synchronously. Proof: `requestTick` made a no-op temporarily → new case RED, tester-era case GREEN. Reverted.
- Proof of the fix: on 1,500 → 2,376 open Tier-1 tickets, 15/15 in 3 runs in a row and in the full second suite run.

### C-05 — Fixed sleeps
- `tests/tier1/run-once.test.ts`: two fixed sleeps (150 ms, 100 ms) were guessing when a job held its lock. A slow connection meant a false red. The job body now signals when it is inside. Proof: `runOnce` changed to take no lock → all 4 RED; restored → 4/4.
- `tests/e2e/gc1-help-adversarial.spec.ts`: the 500 ms sleep before "no request was sent" is now `waitForLoadState('networkidle')`. The offline loop of 500 ms sleeps is now an `expect.poll`. The file has no `waitForTimeout` left.
- **Not changed (listed):** the remaining sleeps in `shared-limits`, `audit-queue` (1.2 s for whole-second ageing), `db-pool-drop`, `notifications-*`, `room-prefs` and `firesides` wait for real time to pass (rate windows, connect timeouts) or for fire-and-forget notifications. They are outside the crisis-path set or are time passage, not synchronisation. Worth a later pass.

### C-06 — F-06 gets a red test instead of a softened one
- New `RED (finding F-06)` case in `tests/e2e/gc1-help-adversarial.spec.ts`. After copying a Talk number and then a Text number, only the second reads "Copied", exactly one copy status is on the page, and it names the second line. RED now ("SADAG Suicide Crisis Line is no longer on the clipboard: Expected 'Copy number', Received 'Copied'"). GREEN with a temporary shared copy state in `PlainNumbersBlock.svelte` (reverted).
- The HP-01 case titled "under its group heading, in the card order" checked neither. It now requires the three blocks, in page order, to hold exactly Talk / Text / Danger, each in card order. The expected groups come from an independent rule in the test, not from `help-lines.js`. Proof: Talk and Text blocks swapped in `/help/numbers` temporarily → new case RED; the tester's case and the builder's `help-numbers.spec.ts` GREEN.

### C-07 — `firesides.test.ts` false red on a filled DB
- "The audit log records that he joined a private Fireside, never which one" searched **all** audit metadata for `deaf|blind|…`. A random post UUID (`…25fe23deafa1`) matched. UUIDs and long hex are now removed before the match. Checked on literals: that UUID → no match; `fs-deaf`, `Deaf men` → match. 23/23.

### C-08 — Tier 1 could skip and report green in CI
- 66 of the 73 Tier-1 files use `describe.skipIf(!HAVE_DB …)`. Vitest exits 0 on skips, and nothing reads the Tier-1 skip count (the e2e side has `scripts/audit/e2e-skips.mjs`). Proof: with `PG_URL_AUDIT` unset, `crisis-spine` + `alert-outbox` → "2 skipped, **exit 0**".
- New `tests/tier1/no-silent-skip.test.ts`. It parses every Tier-1 skip condition. In CI (`CI=true`), every env var those conditions need must be set, `CLINICAL_FIELD_KEY` must be 64-hex and every `PG_URL_*` must answer `SELECT 1`. A skip condition it cannot parse fails it. Proof: `PG_URL_AUDIT` unset → RED (exit 1); a dead `PG_URL_MONITOR` → RED; correct env → GREEN; off CI → GREEN with a loud note.

## Sweep results (no change needed)

- **Mocks where a real DB is required:** none. The only `vi.*` in Tier 1 is a `Date.now` spy in `lockdown-rule.test.ts`, against the real DB.
- **Store isolation against a real DB:** `scripts/audit/store-isolation.mjs`. Proof it bites: `GRANT SELECT ON operational.accounts TO mcsa_cl` → "clinical -> operational.accounts: was ALLOWED", exit 1. Revoked → exit 0.
- **Typed helpline numbers:** none in `tests/` (every card number's digits searched; `no-typed-numbers` PASS). The new files read numbers from the generated module or `docs/extracted/crisis-lines.json` only.
- **§7 Tier-1 list:** each item has tests. Crisis spine end to end incl. tamper (`crisis-spine.test.ts`), consent capture, withdrawal and propagation (`identity-consent.test.ts`), store isolation (the audit above), audit-chain tamper (`chain-check`, `crisis-spine`), auth/roles/session rotation (`identity-consent`, `mfa`, `experts`), s23/s24 (`access-log`, `staff-deletion`, `run-once`, `recovery-feed`). I mutation-checked only the parts named above.
- **Crisis path only online:** no. The new help pages are tested offline with the service worker and with JS off (the tester's cases, kept).
- e2e skips are guarded by `e2e-skips.mjs`. The one Tier-1 `it.todo` (`lockdown`, care threads not built) is honest.

## For corrector A (code)

F-03 (`src/error.html`, numbers **generated** from `docs/extracted/crisis-lines.json`, never typed), F-06 (one copy state and one status for HP-01), F-02 (moderation queue paging), F-04 (unique landmark name on `/moderate`).

## Files

- changed: `tests/tier1/gc1-help-adversarial.test.ts`, `tests/tier1/alert-outbox.test.ts`, `tests/tier1/run-once.test.ts`, `tests/tier1/firesides.test.ts`, `tests/e2e/gc1-help-adversarial.spec.ts`, `tools/mutation-run.mjs`, `config/mutation-baseline.v0.json`, `BUILD_LEDGER.md`
- new: `tests/tier1/gc1-error-fallback.test.ts`, `tests/tier1/gc1-rejected-gemini.test.ts`, `tests/tier1/no-silent-skip.test.ts`, `tests/rejected-gemini.ts`, this file

---

## Round 2 — after corrector A's fixes (20 Dec 2026)

Merged `origin/gemini/crisis-fix-build` (abf3a9e: GCF-01…06) into 8030881. The only conflict was the ledger tail, and I kept both sides. Corrector A changed **none** of my test files: `git diff 8030881 HEAD` over `gc1-error-fallback`, `gc1-help-adversarial` (both) and `gc1-rejected-gemini` is empty. The tests are as strict as I left them. Same limitations as round 1: chromium and mobile-chrome only, and no full e2e run.

### The red tests are now green, unweakened
- **F-03.** `tests/tier1/gc1-error-fallback.test.ts` passes on the generated `src/error.html`. End to end I repeated the round-1 proof on the fixed code, with the root layout made to throw (temporarily). This time the 500 page carries all 7 lines (6 `tel:` and 1 `wa.me`), where it had 0 before.
- **F-06.** `RED (finding F-06)` in `tests/e2e/gc1-help-adversarial.spec.ts` passes on chromium and mobile-chrome. With GC1 + help-numbers, corrector A's `help-numbers-copy` and `expert-refresh`: 36/36.

### R2-1 — My debounce assertion assumed a synchronous tick start; GCF-01 changed that (test)
- GCF-01 queues a process's ticks one after another, so a tick now starts a microtask later. My "exactly 1, counted at once" read 0. The code was right; the assumption was stale.
- The case now awaits a tick of its own, which runs after any tick the burst queued, and requires exactly 2 started. It is still red if `requestTick` is a no-op, and red if the 2-second debounce is removed. It is green on the real code, and 15/15 for the file.

### R2-2 — `reports.test.ts` looked only at page 1 (corrector A's note 1)
- All three lookups now read **every** page through `openReportsWithSubjects(200, after)`, and check that the pages account for the whole `total` with nothing repeated.
- Page 1 alone was worse than a false red. The check that a decided report is no longer open (`:97`) passed for a report that was still open but sat on page 2.
- Proof on a DB with 62 open reports: the new file passes 4/4, and the old file fails 2 (`:81`, `:105`). I then made "removed" leave the report open (temporarily, in `decideReport`): the new file goes RED at `:97`. Restored.

### R2-3 — `expert-refresh.spec.ts` counted a live queue (corrector A's note 3)
- The oracle was the queue's total, which other specs change by closing their own tickets (21 → 10). The fault it guards (L147: the tap fetched nothing) is now caught directly. The tap must bring back a 200 GET of `/expert` (a new document) or its `__data.json`, and the new ticket must then be reachable by id. The fixed 500 ms hydration sleep is now `networkidle`.
- Proof: green 3/3 (`--repeat-each 3`). With the L147 fault put back (`data-sveltekit-reload` removed from the refresh form, rebuilt): **RED** ("waitForResponse: Timeout"). The old spec is red too. Restored and rebuilt.

### Note 2 (firesides "deaf")
Already fixed in round 1 (C-07). It passed both full runs today.

### F-08 (NEW, code) — a room shows its OLDEST 100 posts; a new post is on no screen once a room holds 100
- Found on the second full run. `reports.test.ts` "kept leaves the post visible" then failed at `:108`, `feed.roomPosts(…, 'father')`, with 181 posts in that room. `roomPosts` (`src/lib/server/feed.ts:97`) is `ORDER BY created_at ASC LIMIT 100` with no paging. Both callers use the default: `/api/rooms/[id]/posts`, used by `MockupApp` and `/firesides`. This is the same shape as F-02.
- New RED test `tests/tier1/room-posts-newest.test.ts`. It writes 120 older synthetic posts and then a new one, and requires the new one in `roomPosts`. It is RED now. It was GREEN with a temporary `ORDER BY … DESC` (reverted). That only proves the test can pass: how the room should page and order is corrector A's and the screen's call.
- Until F-08 is fixed, the second suite run on a filled DB also fails `reports.test.ts:108`. That is a symptom of F-08, so I did not soften it.

### Results (round 2)

| Check | Result |
|---|---|
| `npx vitest run`, 1st run (DB seeded today, my round-2 proofs only) | 156 files, **1850 passed**, 2 skipped (`tests/unit`), 1 todo, 0 failed |
| Same suite, 2nd run (1,121 open Tier-1 tickets, 97 open reports) | 1 failed: `reports.test.ts:108` = F-08 (code). Alert-outbox, reports paging and firesides pass. F-08's own red test was added after these two runs |
| `npm run audit:all` | **26/26 PASS** |
| e2e chromium + mobile-chrome: `gc1-help-adversarial`, `help-numbers`, `help-numbers-copy`, `expert-refresh` | **36/36** |
| Not run | firefox, webkit, mobile-safari; the full e2e suite |

My new skip guard (`no-silent-skip`) also earned its place today. The container's Postgres had stopped overnight, and the first run went red on "database URL does not answer" instead of skipping 17 Tier-1 tests green.
