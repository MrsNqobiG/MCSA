# For the Integration & CI builder

Things found while building features that belong to the test setup. Nothing in the setup was changed.

## Firefox drops a press that comes right after a scroll (found 24 Dec 2026)
- **What CI shows:** on most Firefox runs one to three tests fail, a different one each time, always at a press that "did nothing": `goals.spec.ts` ("Goal saved on this phone." never appears), `week-checkins.spec.ts:100` (the log-out press), and others. Seen on PRs 43, 46, 58 and 60.
- **Reproduced here** with Playwright's Firefox (162.0.1, build 1589), `goals` and `week-checkins` together, each test repeated 12 times on 4 workers: 2 to 4 failures in 180, in six runs out of seven. Alone, or on one worker, they pass.
- **Cause, measured:** a listener on the page recorded every mouse event. For the failed press the page got `mouseup` on the button and no `mousedown`, so no click. It came 25 to 80 ms after Playwright had scrolled the button into view. The form was complete, nothing covered the button, and the phone's storage answered in a few milliseconds.
- **Not the app:** a person does not press 80 ms after a scroll they did not make. No app code was changed for this.
- **Tried, did not help:** `layers.async-pan-zoom.enabled: false` in `firefoxUserPrefs` (2 lost presses in 180). `playwright.config.ts` was put back as it was.
- **Suggested, yours to choose:** for the Firefox project only, bring the target into view and let one frame pass before the press (a shared helper or fixture), or a taller Firefox viewport so fewer presses need a scroll. A retry would hide it, and the brief forbids one.
- **Until then:** a Firefox failure where a press did nothing and the page is otherwise ready is most likely this. The probe that shows it is a capture listener for `mousedown`, `mouseup`, `click` and `scroll` added with `page.evaluate`.

## Firefox: "page.goto: <unknown error>" always follows the sign-in form (found 24 Dec 2026)
- **Seen five times on CI in one day**, a different test each time: `challenges.spec.ts:23`, `course-votes.spec.ts:27`, `journeys.spec.ts:111`, `bookings.spec.ts:9`, `expert-live-banner.spec.ts:34`.
- **The pattern:** in every case where the log shows the line, the failing `page.goto` is the first one after `submitForm` on `/signin` (`tests/e2e/targets.ts:415` three times, `:449` once). So the page the sign-in lands on is most likely still moving (a redirect or a reload of its own) when the next `goto` starts, and Firefox drops the `goto`.
- **Not measured here.** This is read from five CI logs, not reproduced. Your L739 recorder's files in those runs should show what the landing page was doing.
- **Suggested, yours to choose:** after `submitForm` on sign-in, wait for the landing page to settle (its final URL and `data-state`) before the next `goto`.

## Firefox: the accessibility scan sometimes never returns (found 24 Dec 2026)
- Three sightings, each hit the 120 s test limit inside `AxeBuilder…analyze()` or a `page.evaluate`: `a11y.spec.ts:38` (mock-up crisis), `access-settings.spec.ts:76`, `better-man.spec.ts:38` (BM-13). No cause found; not reproduced here.

## Container scan: a high-severity finding with no fix yet (found 24 Dec 2026)
- The image scan in `build-audit-test` now lists `libc6` CVE-2026-146838 (HIGH, status "affected", no fixed version). It was not listed when PR 5 went green on `b8588ec`. Whether this step alone fails the job was not confirmed: the one run read also had a failing test.

## Chromium: the test sign-up limit is now reached on every run (measured 24 Dec 2026)
- Three 429s on sign-up in one day, in three different tests (`today-card.spec.ts:20`, `waiting.spec.ts:13`, `screens-search.spec.ts:30`), all in the single Chromium job.
- The numbers: the app allows 60 sign-ups an hour per address (`src/routes/api/auth/signup/+server.ts:23`); tests run with `RATE_LIMIT_MULTIPLIER: '10'` (`.github/workflows/ci.yml:40`, `playwright.config.ts:91`), so 600 an hour; the Chromium job runs about 1,290 tests from one address in about 21 minutes and now joins more than 600 men.
- The change that would end it: the multiplier from 10 to 20 in those two places. Production refuses to start with any multiplier (`src/lib/server/env.ts:98`). Waiting on the operator's yes; nothing was changed.
- Correction to the container-scan note above: the scan does not fail the job by itself (`build-audit-test` passed on PR 46 `ad82c54` with the finding present).

## A generated report was wrong on one branch (found 24 Dec 2026)
- `docs/audit/U4-db-grants.md` on `build/men-plans-offline` listed five tables that only exist on branches above it (left from an earlier conflict). Running the audits there on 24 Dec regenerated it correctly (84 relations). CI had passed with the wrong file, so the `db-grants` audit does not compare the committed report with the database; you may want it to.

## A wider reading of `page.goto: <unknown error>` in Firefox (24 Dec 2026)
- An eighth sighting was not after sign-in: `tests/e2e/journal.spec.ts:216`, the first goto after "Leave now", which does `location.replace('/')` (Firefox 2/3, PR 58 commit `743b8c2`).
- What the eight have in common: the goto is sent while a move to another page that the app itself started (the sign-in form's redirect, or `location.replace`) is still under way. The tests had checked the address or nothing, not that the page had arrived.
- Suggested remedy for your helper (`tests/e2e/targets.ts`, after `submitForm` on `/signin`): wait for the page it lands on to load (`page.waitForLoadState()`), then go on. Not measured: the fault did not reproduce here in 72 runs. The journal test now does this (ledger F86), so its CI runs will show whether it holds.
- Hung axe scans in Firefox: six on 24 Dec, six different pages (bookings, access settings, Better Man, firesides ritual, crew charter, one more native page), about one Firefox part in five. Cause not known.

## The hung axe scan in Firefox, reproduced (24 Dec 2026)
- **Measured here:** a scratch test opened `/firesides/ritual`, let it settle, made the page reload itself N ms later (N from 1 to 100) and started `AxeBuilder.analyze()`. Firefox, 2 cores, 60 runs: 51 threw "Execution context was destroyed" at once, 8 returned, and **1 never answered** and ran into the test's time limit (N = 25). So a page that moves while the scan is running can hang the scan in Firefox; in most timings it throws instead.
- **Reading:** the seven hung scans on CI (bookings, access settings, Better Man, firesides ritual, crew charter, crew awards, one more) are the same family as `page.goto: <unknown error>` and the lost presses: the test acts while the page is still doing something of its own after load. Which move of the page's own it is on those seven pages is not yet known (`src/routes/+layout.svelte:19` reloads only when a log-out is owed, which a fresh signed-out page is not; `src/lib/private-store.js:64` reloads when the signed-in man changed).
- **Suggested remedy, not applied (your tests and the Screens builder's):** before `analyze()`, wait for the page to be done (`settled(page)` from `tests/e2e/targets.ts`, or at least `waitForLoadState('networkidle')`). No retry, no longer timeout.
- Also seen: `page.reload: <unknown error>` at `tests/e2e/access-settings.spec.ts:85` (PR 46 commit `11d028b`); a lost press on `[data-edit-link]` in `tests/e2e/recovered-batch-3.spec.ts:34` (PR 47 commit `913bef1`); `goto` after sign-in again at `targets.ts:448` (admin-chain) and `:415` (expert-live-banner).

## Two of your files were changed on the operator's direct yes (24 Dec 2026)
- `RATE_LIMIT_MULTIPLIER` is now `'20'` (was `'10'`) in `.github/workflows/ci.yml:40` and `playwright.config.ts:91`. Operator's answer on 24 Dec to "May the test-only sign-up multiplier go from 10 to 20, with the live app's limit unchanged?": "Raise test limit". Ledger F90. Nothing else in either file was touched; no gate rule, timeout or retry changed.
- It is on the men's branches only (PRs 43, 46, 47, 57 to 60), not on PR 5 or `main`. Yours to carry there, or to replace with something lasting: the Chromium job signs up a new synthetic man in most of ~1,300 tests from one address, so it will reach 1,200 an hour too as tests are added.
- Also seen on 24 Dec: `submitForm` (`tests/e2e/targets.ts:212`) pressed a form button and no page loaded in 30 s (`gh-harvest-adversarial.spec.ts:25`, Firefox, PR 46 commit `15f0bdc`), most likely a lost press; a tenth hung axe scan (`majita-batch-06-part2.spec.ts:15`, PR 58); and one job that printed nothing for 28 minutes before the web server's first line and was cut by the 45-minute limit with 0 tests failed (mobile Safari 2/2, PR 43 commit `0763488`).

## A sighting of `page.goto: <unknown error>` that does NOT fit my reading (24 Dec 2026)
- `tests/e2e/better-man.spec.ts:222` (my test), Firefox 1/3, PR 46 commit `0f35067`: the goto at line 207 failed when called from line 222. The step before it was a press on "Show my patterns" on `/better-man/tools/patterns` and two checks of text. The app starts no move to another page there: no form, no `location.replace`, no reload. The test runs with `page.clock.install()`.
- So "a goto sent while a move the app started is still under way" explains the sign-in and "Leave now" sightings (eleven of thirteen) but not this one. Treat that reading as likely for those, not as the whole cause. What this one has that the others lack: a fake clock, and a read of the phone's store (IndexedDB) started by the press just before.
- Not reproduced, no change made: I have no cause to fix. Twelfth sighting, same day: `tests/e2e/expert-queue-paging.spec.ts:63` at `targets.ts:412` (after sign-in), Firefox 2/3, same commit.

## F66 again, in a test that shows it often (28 Dec 2026)
- `access-settings.spec.ts:93` in Firefox: `waitForLoadState('networkidle')` never ends on Home. 2 of 3 on 4940baec, 1 of 5 on cabfbab0, 0 of 5 on c4a951ac, 1 of 1 in the part 1 run of 5c9fd048. `never-quiet.ts` says each time: nothing still open of the last 96 requests, page complete, the service worker in charge.
- Two more later the same day, in the part 1 runs of 6da9c1f8 and 642f2012, with the same words from `never-quiet.ts`. The run stops before the test's own check (no setting is ever sent), so in those Firefox runs that check was not made.
- So the page is done, and Firefox under Playwright does not say so. No limit was raised and the test was not changed: it is a quick way to see F66, if you want to look for it.
- 29 Dec: once more, in the part 1 run of 5e4cb530, with the same words (nothing open of the last 95 requests, page complete, the worker in charge). The other 866 passed.
- 29 Dec, later: again in the part 1 run of 92a5e831. Also in another test: `week-checkins.spec.ts:75` (the heaviest face goes straight to the numbers), part 3 of a909817f, same words, on Home before any face was pressed. The other 683 passed. The same test then passed 10 of 10 in Firefox. So F66 can also stop a test of the way to help before it has checked anything; it is not only this one test.
- 30 Dec: part 1 of add71edc (`access-settings.spec.ts:93`; repeated 5 times: 3 passed, 2 stopped at the same wait) and part 3 of b14ed7ca (`week-checkins.spec.ts:101`, another man on the same phone: stopped on Home before anything was checked; the other 682 passed; repeated 10 times, all passed). Nothing was open and the page was complete each time. Again in part 1 of 4732d282 the same day (`access-settings.spec.ts:93`, 865 others passed).
- 30 Dec, later: part 1 of badc4e87, then 4 of 6 on 730e7cfa and 6 of 8 on 4bad38b5 (with a 40 s limit), all while two other full runs were going, with the same words. So it comes far more often on a busy machine, and the commit that is already pushed does it too.
- Proposed, for you to decide: in this one test, wait for the page to load and then until no request has started for a second, counted by the test itself. What it checks is which requests leave, so that wait is enough for it, and "no setting is ever sent" would then really be checked in every Firefox run. F66 itself stays open.
