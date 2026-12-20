# Crisis and security — tester findings (19 Dec 2026)

Tester: Crisis and security, branch `gemini/crisis-tests`, cut from `origin/gemini/crisis-build` at **c72c7d3** (GC0–GC2).
Base compared against: `origin/build/quality-tools` (6679c7e).
Re-checked 19 Dec: the builder's head moved to **926dbfb** (GC3). That commit changes only `BUILD_LEDGER.md` and `review/crisis-triage.md` (operator, 20 Dec: keep the six-store layer out), so no code or test result above changes. 926dbfb is merged into this branch.
I wrote tests and this file only. I fixed none of the builder's code.

## Limitations first

- **Firefox, WebKit and mobile-safari did NOT run.** The cloud proxy refuses the Playwright browser download hosts (`cdn.playwright.dev`, `playwright.download.prss.microsoft.com`, HTTP 403 "no rule allows host"). The full e2e ran on **chromium** and **mobile-chrome** (Pixel 7 profile) only. Three of the five browsers are unverified for this branch. CI's matrix, or a machine that can download them, must run them.
- Postgres was a local Postgres 16.15 cluster set up with CI's roles, passwords and env (`.github/workflows/ci.yml`), not the `postgres:16` container. Install used `npx -y npm@11 ci` (clean, lockfile unchanged).
- Two e2e specs (`expert-queue-paging`, `expert-view-claimed`) accept the database name `mcsa` as throwaway only when `GITHUB_ACTIONS=true`. Here they refused to run, which is an environment artefact, not a defect. With `GITHUB_ACTIONS=true` set (this database is throwaway), all 4 of their tests pass.
- I did not run the Docker image, Lighthouse, Trivy, Alloy, load or gameday steps of CI. They are outside this tester's brief.
- Mutation testing covered `src/lib/help-lines.js`, the only changed crisis JS module. `PlainNumbersBlock.svelte` and the two pages are Svelte, which the Stryker setup here does not mutate. The consent, store, triage and audit modules are **unchanged** on this branch, so they have nothing new to mutate.

## STOP item (severity-1 watch): clear

The batch 23–28 six-store layer and Gemini's `/api/checkin` did **not** reach the builder's branch. `git diff origin/build/quality-tools...origin/gemini/crisis-build` touches nothing under `src/lib/server/`, `db/`, `src/routes/api/` or `src/hooks.server.ts`. The only `src/` changes are `help-lines.js`, `PlainNumbersBlock.svelte`, `/help/numbers`, `/help/someone-else` and `+error.svelte`. `store-isolation` and `db-grants` ran against a real database and pass. New guard: `tests/tier1/gc1-help-adversarial.test.ts` → "nothing rejected came back in" fails if any rejected Gemini file returns, if a migration creates a schema outside four + one (+ monitor) or touches `research.`/`custodian.`/`auth.sessions`, or if `/api/checkin` stops using `storeCheckin`.

## Results

| Check | Result |
|---|---|
| Tier 1 + unit (`npx vitest run`, fresh seeded DB) | **149 files, 1817 passed**, 2 skipped (both website-file comparisons in `tests/unit`, not Tier 1), 1 todo |
| Same suite, second run on the now-filled DB | **6 failed**: alert-outbox ×5, reports ×1 (F-01, F-02; pre-existing) |
| `npm run audit:all` | **26/26 PASS**. `store-isolation` and `db-grants` ran against the DB, not skipped. Re-run with my tests added: 26/26 |
| crisis-path e2e (≤3 taps, offline card, JS off, ≤50 KB, `tel:`) | PASS on chromium and mobile-chrome |
| consent-gate / popia-endpoints (`privacy-checkin.spec.ts`, `rights-checkin.test.ts`) | PASS |
| Full e2e, chromium, production build, `CI=true` | **543 passed**; 2 failed + 1 skipped only from the `GITHUB_ACTIONS` guard above, all **4 pass** when re-run with it |
| Full e2e, mobile-chrome, production build, `CI=true` (`GITHUB_ACTIONS=true` for the throwaway-DB guard) | **530/530 passed**; `e2e-skips`: none failed, flaky or skipped |
| Full e2e, firefox / webkit / mobile-safari | **NOT RUN** (download blocked) |
| Mutation, `src/lib/help-lines.js` | builder's tests alone **64.7%** (22/34). With mine **97.1%** (33/34). The one survivor empties the error message string (no change in behaviour) |

## Findings

| ID | Severity | Code or test gap | New in this branch? |
|---|---|---|---|
| F-01 | Medium | both | no (pre-existing) |
| F-02 | Medium | code + test gap | no (pre-existing) |
| F-03 | Medium | code (GC1 claim gap) | partly: GC1 claims "every error page" |
| F-04 | Low | code | no (pre-existing) |
| F-05 | Low | test gap (now closed) | yes (GC1) |
| F-06 | Low | code | yes (GC1) |
| F-07 | Info | environment | — |

### F-01 — Alert-outbox Tier-1 tests fail on a filled DB; each tick costs time per open ticket (Medium, test gap + code risk, pre-existing)

- **Where:** `tests/tier1/alert-outbox.test.ts:163-173`, `:201`, `:215`, `:229`, `:243` (5 tests). The code is `src/lib/server/alert-outbox.ts:85-102` (the per-ticket loop under `runOnce`) and `src/lib/server/run-once.ts:15-21` (`pg_try_advisory_xact_lock`: a busy lock means "skip").
- **Reproduce:** on a seeded DB, run `npx vitest run` once (it leaves ~1,500 open Tier-1 tickets inside the 24 h `lookbackHours`), then run `npx vitest run tests/tier1/alert-outbox.test.ts`. Result: `expected [] to have a length of 3` and the other four.
- **Cause (measured):** with 1,522 open Tier-1 tickets (46 broadcast, 1,476 fallback), one `outboxTick` takes **~2.0–2.5 s**, because the planner issues up to 4 `INSERT … ON CONFLICT` per ticket, one by one. `raiseTicket` starts a debounced background tick. The test's own `outboxTick(later(...))` then finds the advisory lock taken and returns `ran:false`, so the test's ticket gets no rows.
- **What it means for a man:** nothing is lost. The next tick plans the alert. But alert latency grows linearly with the backlog of open Tier-1 tickets, and a burst of tickets makes ticks skip one another. There is no measurement of alert latency under a backlog. Also seen: when the roster changed, the first tick planned 4,270 alerts, one row per open ticket per new roster member. They are grouped into one message per person and channel (L110), but a new on-call expert inherits a day's backlog in one message.
- **Test gap:** the Tier-1 file assumes it is alone on the database and that its explicit tick runs. It should wait for or exclude the background tick, or assert `ran`, so a skipped tick fails loudly instead of looking like "no alert". CI hides this because `reseed` runs before e2e and vitest runs on a fresh DB.

### F-02 — Reports queue is oldest-50 with no paging: a new report is invisible once 50 are open (Medium, code + test gap, pre-existing)

- **Where:** `src/lib/server/reports.ts:48-62` (`openReports(limit = 50)` / `openReportsWithSubjects(limit = 50)`, `ORDER BY r.created_at LIMIT $1`). They are used by `src/routes/moderate/+page.server.ts:32` with no page parameter. The test is `tests/tier1/reports.test.ts:84`.
- **Reproduce:** with more than 50 open reports (a filled DB), run `npx vitest run tests/tier1/reports.test.ts`. The `"kept" leaves the post visible` test fails with `expected undefined to be truthy` at `:89` because `openReports().find(r => r.ref === p.postId)` is undefined: the new report is item 51+.
- **Effect:** a moderator on `/moderate` sees the oldest 50 reports and has no way to reach the rest. The expert queue has paging (`expert-queue-paging.spec.ts`); the moderation queue does not. This is the abuse queue, not the distress queue (two-queue separation holds), but a report of a threatening post could wait unseen.

### F-03 — "The numbers on every error page" stops at the root layout: there is no `src/error.html` (Medium, code, GC1 claim gap)

- **Where:** `src/routes/+error.svelte` (GC1) renders inside `src/routes/+layout.svelte`. When the root layout itself throws while rendering, SvelteKit serves `src/error.html`, and **there is none**. The built-in fallback is plain text with no numbers and no help link. `svelte.config.js` sets no other error template.
- **Reproduce:** `ls src/error.html` → missing. The red test `tests/tier1/gc1-help-adversarial.test.ts` → "RED (finding F-03)" fails on purpose until it exists.
- **Effect:** a phone that already has the service worker is covered, because a 5xx counts as no signal and the worker serves the card (`src/service-worker.ts:188`). A first visit, or a browser without the worker, gets an error page with no numbers.
- **Fix note for corrector A:** the numbers in `src/error.html` must be **generated** from `docs/extracted/crisis-lines.json` (as `tools/gen-crisis-card.mjs` does for the card), never typed. `no-typed-numbers` would rightly refuse a hand-written file.

### F-04 — `/moderate` axe `landmark-unique` when two or more non-demo post reports are queued (Low, code, pre-existing)

- **Where:** `src/routes/moderate/+page.svelte:140` and `:154`. Each `<section class="ai" aria-labelledby="ai-{id} report-{id}">` is named "AI suggestion for: Report about a post". The heading text is the same for **every** post report, so the comment's claim "so two are never alike" does not hold.
- **Reproduce:** fresh seed, then queue ≥2 open, non-demo post reports (I used 20 post reports plus 10 member reports through the owner role, on synthetic posts). Then `npx playwright test tests/e2e/a11y.spec.ts --project=chromium -g "staff pages"` → `/moderate (queue, signed in): landmark-unique … article:nth-child(14) > section`. With only DM/demo reports (18 queued) it passes. So the trigger is post reports reaching the AI section, not the "16" count as such.
- **Fix direction:** put something unique (the filed time, the room, or an index) into the heading the section is labelled by.

### F-05 — The builder's help-lines tests left two groupings unchecked (Low, test gap, now closed)

- **Where:** `tests/tier1/help-numbers.test.ts:39-41` and `:45-50`. They loop `for (const l of g.text)` and `for (const l of g.gbv)` and pass when the group is **empty**.
- **Reproduce:** Stryker on `src/lib/help-lines.js` with the builder's test only. These mutants survive: `src/lib/help-lines.js:63` `if (isGbvLine(line)) g.gbv.push(line)` → never (N22 would lose its GBV block), `:65` `else if (isTextLine(line))` → never (HP-01 would lose its WhatsApp group; the line would move to Talk), `:62` guard weakenings (`!line && !line.href`), and `:41` the `wa.me` test. Score 64.7%.
- **Closed by:** `tests/tier1/gc1-help-adversarial.test.ts`, which checks exact group membership, non-empty groups, a fast-check partition property, every malformed shape and the `wa.me` anchor. Score 97.1%.

### F-06 — HP-01 can show "Copied" in several groups at once, and has three `role="status"` regions (Low, code, GC1)

- **Where:** `src/lib/components/PlainNumbersBlock.svelte:21-37` keeps `copiedHref` and `copyMessage` per block, and `:73-75` puts one `role="status"` live region per block. `/help/numbers` renders three blocks.
- **Reproduce:** on `/help/numbers`, tap Copy in Talk, then in Text. Both buttons now read "Copied", and three status lines can stand at once ("GBV Command Centre: Copied.", "SADAG WhatsApp: Copied.", …). Seen in `gc1-help-adversarial.spec.ts` "Copy and Read aloud send nothing". The first version of my test failed on the three-status strict-mode match. The test now uses `.first()` and only asserts that a status is shown.
- **Effect:** a man copying a second number cannot tell which one is on his clipboard. A screen reader hears announcements from separate regions. Nothing is sent and no number is lost.

### F-07 — Environment notes (Info)

- The proxy blocks Firefox/WebKit downloads here (see Limitations).
- The `GITHUB_ACTIONS` throwaway-DB guard in `tests/e2e/expert-queue-paging.spec.ts:32` and `tests/e2e/expert-view-claimed.spec.ts:83` refuses a local DB named `mcsa`. Recommendation for the CI team: an explicit `E2E_THROWAWAY_DB=1` instead of keying on the CI vendor.

## Adversarial checks that passed (GC1 code)

All in the new files below; green on chromium and mobile-chrome:
- The error page with **JavaScript off** shows every number.
- The error page reached by an **in-app client-side navigation** shows every number.
- Every rejected Gemini `/help/*` address (`request`, `status?state=claimed`, `saved-offline`, `callback`, `location`, `care`, `text`, `home-safety`) is a **404 with the numbers** and none of the false claims ("saved on this phone", "a counsellor is here", "attached", "shared").
- A malformed address (`/help/%E0%A4%A`) is a 400 that still leads to the numbers.
- N22: police **and** ambulance are the first two numbers and sit above the guidance.
- HP-01: every source line appears exactly once; Copy ×7 and Read aloud make **no request**.
- 320 px: no overflow on `/help/numbers`, `/help/someone-else` or the error page; every number link is ≥48 px tall.
- 40 quick loads of the two new pages: all 200 with numbers (no limiter on the help path).
- **Offline** (service worker on, network blocked and proven blocked): opening `/help/someone-else` or `/help/numbers` gives the card with every number.
- The danger group is picked **by label**. A guard checks that the label overrides can never move Police or Ambulance out of it.
- Every card `href` is unique. `PlainNumbersBlock` keys its `{#each}` by `href`, so a duplicate would throw while the error page renders, and SvelteKit would fall back to F-03's page with no numbers.
- `+error.svelte` and `PlainNumbersBlock` never call `groupCrisisLines` (it throws by design); the error page block is unconditional and unfiltered.

## New tests in this branch

- `tests/tier1/gc1-help-adversarial.test.ts`: 16 tests; **15 pass, 1 red on purpose (F-03)**.
- `tests/e2e/gc1-help-adversarial.spec.ts`: 10 tests; all pass on chromium and mobile-chrome.

---

# Round 2 (20 Dec): GH1 `/privacy/receipts` and GH2 `/moderate/decisions` (crisis-build a84e215)

Scope as asked: server-side authorisation, reporter never shown, distress queue unreadable, his own receipts only, axe at 320 px. Chromium only. My tests: `tests/tier1/gh-harvest-adversarial.test.ts` (5) and `tests/e2e/gh-harvest-adversarial.spec.ts` (3). The builder's 4 Tier-1 files and 2 e2e specs pass.

| ID | Severity | Code or test gap | Finding |
|---|---|---|---|
| G-01 | Low | code | `src/lib/server/reports.ts` (`DECIDED_CURSOR`, `[1-9]\d{0,18}`) accepts 19 digits, which can be beyond bigint. Reproduce: as a moderator, open `/moderate/decisions?why=x&before=d9999999999999999999.00000000-0000-4000-8000-000000000000` → **503** (Postgres "value … is out of range for type bigint"), not the page's honest "bad cursor" state. Red tests: Tier 1 "decisions: a cursor past the bigint range…" and e2e "…an out-of-range cursor is an honest page". The receipts cursor (18 digits) is safe. |

Passed:
- A verified expert opening `/moderate/decisions` directly gets 403 on the page and no `decidedAt` in `__data.json`. Members and signed-out visitors are refused too (builder's spec).
- `decidedReports` refuses every role but `moderator`/`admin` (case and space variants included).
- The reporter's handle and id never appear in the log. The reported man is the access-log subject, never the reporter.
- The log reads `operational.reports` only, and `two-queues` covers both new files.
- Receipts: a cursor taken from another man's record id, or a `?handle=`/`?account=` parameter, never shows his rows. No account id or handle is on the page.
- axe and 320 px: clean on signed-in receipts and on a populated decision log.
