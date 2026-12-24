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
