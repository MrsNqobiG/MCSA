# Screens tester findings: gemini/screens-build at f20c33c (19 Dec 2026)

Tester branch: `gemini/screens-tests`, cut from `origin/gemini/screens-build` at `f20c33c`. I changed none of the builder's code. My additions are listed under "Tests added". Corrector A owns everything marked **builder**. Corrector B owns everything marked **test gap** that is still open.

## What was NOT run (read this first)
- **Firefox, WebKit and mobile-safari did not run.** The network policy refused the browser downloads with HTTP 403 (`cdn.playwright.dev`, `playwright.download.prss.microsoft.com`). Only `chromium` and `mobile-chrome` ran, because both use the preinstalled Chromium. CI's `e2e-browsers` matrix runs the other three. Nothing here says anything about them.
- **Lighthouse, size-limit, Trivy, Alloy, the Docker image build, load and gameday did not run.** They need hosts or tools this container lacks. The build, the audits, vitest and Playwright did run.
- **The e2e skip gate (`scripts/audit/e2e-skips.mjs`) did not run.** Later partial runs overwrote the JSON report. In the full chromium run, 1 test "did not run": a serial test after a failure, not a skip.
- Three routes need a signed-in member who already has a Plan: `/better-man/plans/[id]`, `/better-man/plans/[id]/journal` and `/grootman/[id]/cosign/[shareId]`. Only the builder's `plans-batch-12-part2.spec.ts` covers them (it passed). No large-font or 320 px check covers them. **This test gap is still open.**
- Large font is checked through the app's own setting (`mcsa.access.v1`, textScale 2 = "Biggest (double)"). The phone's own font scaling and TalkBack were not tested, nor was any real device. Those are human tasks.

## How it was run
- Postgres 16 started locally with CI's roles and env from `.github/workflows/ci.yml`: `CI=true`, synthetic secrets, `migrate` + `provision:db` + both seeds. Node 22.23.5, `npx -y npm@11 ci`, the production build, and `npm run preview` over HTTPS, as the Playwright config starts it under `CI`.
- Every e2e run started from a dropped and re-seeded database, the same reseed step CI uses.

| Step | Result |
|---|---|
| `npm@11 ci` | ok |
| `npm run build` | ok |
| type-ratchet (svelte-check) | PASS: 274 errors (src 212), explicit any 18, unvalidated handlers 10, all within `config/type-baseline.json` |
| `npx vitest run` (fresh DB) | **PASS**: 178 files, 2158 passed, 2 skipped, 1 todo. The supervisor's "six Tier-1 fail on a reused DB" did not show up on a fresh DB. |
| `npm run audit:all` | 25 of 26 PASS. **FAIL bundle-budget**: 476.6 KB gz against 300 KB. Known and waiting on the operator (BUILD_LEDGER G-series). Not counted again below. |
| Playwright `chromium`, full suite | **759 passed, 100 failed, 1 did not run.** The builder's README says "360 passed, 0 failed". That does not reproduce. |
| Playwright `mobile-chrome`, full suite | 961 passed, 158 failed. The builder-side failures are the same 98 as on chromium. The rest are my new specs (large font, below) plus 29 "test not found" artifacts, because I edited a spec while the run was going. The clean rerun is in the table at the end. |
| Playwright `firefox`, `webkit`, `mobile-safari` | **NOT RUN** (browsers could not be downloaded, see above) |
| `early-tap`, `scan-steps`, `crisis-path` | PASS on both engines that ran, including every new route I added to the sweep |

Of the 100 chromium failures, 2 come from the environment, not the builder: `expert-queue-paging.spec.ts:53` and `expert-view-claimed.spec.ts:54`. They refuse a database not named as throwaway. They pass with `GITHUB_ACTIONS=true`, which is how CI runs them. That leaves **98 builder-side failures**. They come down to the findings below.

## Findings

Severity: **S1** touches the help route or safety, **S2** is an accessibility or security rule a test enforces, **S3** is everything else.

### F1 · S1 · builder: the help link on `/lock/unlock` is 3.0:1 contrast
- `src/routes/lock/unlock/+page.svelte:62` is "Open the help numbers (no PIN needed)", styled at `:112`.
- axe measures `#85573a` on `#1b120c`, 3.0:1 against the AA 4.5:1 it needs. The rule asks for `var(--t-surface)` on `var(--t-text)`, but a link colour wins over it.
- This is the one control a man needs when he is locked out.
- Repro: `npx playwright test --project=chromium tests/e2e/onboarding-batch-04-part2.spec.ts -g "N4 \(/lock/unlock\)"`. `a11y.spec.ts` also fails on "native /lock/unlock".

### F2 · S1 · builder: the help link on `/welcome/age` is 4.34:1
- `src/routes/welcome/age/+page.svelte:39`, styled at `:53` (`.help-cta`): `#85573a` on `#e6d7c4`.
- Repro: `onboarding-batch-03-part1.spec.ts:27` "ON-27 (/welcome/age)".

### F3 · S2 · builder: the "DEMO DATA" chip and `.lk-label` on the wash background fail contrast on about 60 new pages
- Every new page that has a demo chip uses `.lk-label demo-chip` with `background: var(--t-wash)`. For example, `src/routes/majita/week/+page.svelte:58`, `majita/map/+page.svelte:110` and `majita/new-brothers/+page.svelte:64` all style `.demo-chip` this way.
- `.lk-label` takes `color: var(--w-ember-text)` (`src/lib/look/look.css:63`). That brown, `#85573a`, on the wash, `#e6d7c4`, is **4.34:1**, short of 4.5:1.
- The same pair fails on `/posts/demo-1` ("Ask for a rally", `a > span`). 58 route files carry a `.demo-chip`.
- One cause, about 95 test failures. All 44 `a11y.spec.ts` failures are this rule except `/better-man/plans/from-lesson` (F6). So are the per-screen axe tests in `better-man.spec.ts` (5), `majita-batch-05..07` (about 30), `messages-batch-08-part3` (3), `profile-batch-09-part1` (4) and `onboarding-batch-03-part3` (`/avatar/gallery`).
- Repro: `npx playwright test --project=chromium tests/e2e/a11y.spec.ts -g "native /crews$"`.
- The label must stay visible: CLAUDE.md §0 rule 3 requires the demo label. Fix its colours, not the label.

### F4 · S2 · builder: `/avatar/gallery` breaks the CSP (40 violations)
- `src/routes/avatar/gallery/+page.svelte:108-114` puts `onerror={() => markBroken(p.n)}` on each `<img>`.
- Svelte's server render outputs it as an inline attribute, `onerror="this.__e=event"`, which `script-src 'self'` blocks. That is one violation per image.
- Repro: `npx playwright test --project=chromium tests/e2e/csp.spec.ts` gives 40 × "/avatar/gallery: script-src-attr inline".
- Side effect: an image that fails before hydration never shows its placeholder.

### F5 · S2 · builder: 31 new pages overflow sideways at 320 px when he picks "Biggest (double)" text
- Long words have no `overflow-wrap`: headings, `@Member…_demo` handles and chips.
- Measured elements: `/posts/demo-1` `h1.author` (378 px wide); `/events` `h2.etitle` (351 px); `/crews` `h2` "Thursday Dads (Synthetic)"; `/majita/new-brothers` `p.who`; `/profile/preview` `p.val`; `/shoutouts` `p.who`; `/welcome/tour` `p.lk-label`; `/avatar/gallery` and `/webinars` `.demo-chip`; `/better-man/tools/grounding` `h1`.
- Pages that fail: `/avatar/gallery`, `/better-man/courses/fatherhood-steady/complete`, `/better-man/tools/grounding`, `/challenges/demo-1`, `/challenges/leaderboard`, `/challenges/new`, `/challenges/result`, `/crews`, `/crews/browse`, `/crews/charter`, `/crews/crew-dads-gp`, `/crews/crew-dads-gp/awards/suggest`, `/crews/crew-dads-gp/goal`, `/crews/crew-dads-gp/huddle`, `/crews/crew-dads-gp/merge`, `/events`, `/events/linkups`, `/firesides/rules`, `/majita/new-brothers`, `/messages/notices`, `/milestones/first-crew`, `/pass-it-down`, `/posts/demo-1`, `/profile/milestones`, `/profile/preview`, `/rally/request`, `/shoutouts`, `/shoutouts/new`, `/webinars`, `/welcome/someone-else`, `/welcome/tour`.
- Control: older pages (`/journal`, `/goals`, `/tools`, `/directory`, `/access`, `/signin`, `/recover`, `/help`) fit at the same setting. This is in the new pages, not the look.
- Repro: `npx playwright test --project=chromium tests/e2e/screens-claims.spec.ts -g "large font"`.

### F6 · S1/S2 · builder: two links can only be told apart by colour (axe `link-in-text-block`, CLAUDE.md §9)
- **`/webinars`, the help link.** `src/routes/webinars/+page.svelte:67`, "Under 18? … open the help numbers" (`.meta > a[href="/help"]`). This is the help route on the under-18 path, so it rates **S1**.
- `/better-man/plans/from-lesson`: the "write your own Plan" link (`a[href$="new"]`), **S2**. This page was not swept before I added it to `targets.ts`.
- Repro: `a11y.spec.ts -g "webinars|plans/from-lesson"`.

### F7 · S3 · builder: text clips under the WCAG 1.4.12 text-spacing override
- `/better-man/challenges` clips 4 elements, `/better-man/tools` 11 and `/better-man/tools/is-this-normal` 4.
- Repro: `text-spacing.spec.ts:19`.

### F8 · S3 · builder's own specs: three fail for a reason that is not an app defect
- `tests/e2e/majita-batch-05-part2.spec.ts:50` and `majita-batch-06-part2.spec.ts:42` click `getByRole('button', { name: 'Close' })`. The sheet has two Close buttons: the kit's icon close (`aria-label="Close"`) and a ghost "Close". The click fails Playwright's strict mode, which refuses a locator that matches two elements.
- `tests/e2e/majita-batch-05-part1.spec.ts:36` expects "Demo only: nothing was sent" inside `main`. The page sends it as a toast (`src/routes/majita/new-brothers/+page.svelte:22`), which renders outside `main`.
- Fix the specs, or decide whether two Close controls are wanted. **Do not weaken either assertion.**

### F9 · S2 · builder: the 612 tracker's hand-set evidence does not reproduce
- `config/screens-612.v0.json` sets 107 rows by hand. Each says "chromium pass 19 Dec 2026, production build".
- For **86 of the 107**, a spec the row cites fails in this run, mostly from F3. The rows stay `partly`/`demo`/`stub` in `docs/plan/screens-612-tracker.json`, but their evidence is not true today. Only BM-30 is set to `works`, and its evidence does reproduce.
- **Count progress only from rows whose evidence re-runs green.** Corrector A should re-run and correct the evidence after F1–F8.
- The README's "`targets.ts` now lists the 93 new routes that take no id" is also short: 98 new routes take no id. The five plan routes from G12 were missing (F10).

### F10 · test gap · fixed here: sweeps and per-screen checks were missing
- `tests/e2e/targets.ts` was missing `/better-man/plans/cosign/{answer,choose,sent}`, `/better-man/plans/done` and `/better-man/plans/from-lesson`. It also had none of the 23 id routes that a demo id can open (`/posts/demo-1…`, `/crews/crew-dads-gp…`, `/events/evt-indaba-cpt…`, `/better-man/courses/fatherhood-steady…` and others). So `a11y`, `early-tap` and `scan-steps` never visited them. All 28 are added now.
- No test checked large font on any new screen. 30 new routes had no primary-action test: a spec visited them or nothing did, and none clicked or filled anything.

## Checked and fine (scope is what the check covers)
- **STOP item (§12.5) holds.** There is no diff against `build/quality-tools` under `db/`, `src/lib/server/` or `src/routes/api/`. A grep for six-store roles or copy (`six stores`, `deletesAllSixStores`, `research_custodian`, `clinical_lead`, `staff_moderator`) finds only the comment in `src/lib/settings-account.js:3` that records the rejection. `/api/checkin` is unchanged.
- **No roadmap feature is shown as current.** New `src/`/`config/` lines that mention "clinic" or "admission" are only `⟦CLINICIAN-UNSIGNED⟧` status notes.
- **No typed helpline numbers** (the `no-typed-numbers` audit). The anger evidence line ("Kjærvik & Bushman 2024", `config/better-man-tools.v0.json`) is copied from `handoff/docs/claude/MCSA_Coping_Toolkit_Spec_v1.md:291`.
- **N4 PIN:** `/lock/pin` refuses PINs that do not match, and stores a PBKDF2 record under `mcsa.pin.v1`, never the PIN itself (new test). Per its own header, nothing asks for the PIN yet (stub).
- **All 126 new routes:** each answers below 400, stays on its own path, shows an h1, has the help route as the **first Tab stop**, and fits 320 px at normal text size (chromium).
- `/better-man/tools/box-breathing` and `cyclic-sighing` redirect (307) to `/tools/box` and `/tools/sigh` by design (`src/routes/better-man/tools/[id]/+page.ts:7`). That is not a defect.
- `/directory/[id]` is always a 404 today: `src/lib/generated/directory.json` has no records. Its not-found page keeps a link to `/help` (new test).

## Tests added (gemini/screens-tests)
- `tests/e2e/screens-claims.spec.ts`: for each of the 126 new routes (id routes with demo ids):
  - route (status, no redirect, h1, help as the first Tab stop, no page error);
  - 320 px with no overflow;
  - large font at 320 px: the text really grows ×1.5 or more, no sideways scroll, and the help route is still on the page and inside the width;
  - every route must also be in `targets.ts`, so axe, early-tap and scan-steps cover it;
  - plus the `/directory/[id]` not-found case.
- `tests/e2e/screens-actions.spec.ts`: primary-action tests for the 30 routes no spec acted on. Each does the screen's one job, then checks that something visible changed, that there was no page error, and that the help route is still there. It includes the PIN mismatch and PIN-never-stored test.
- `tests/e2e/targets.ts`: the 28 routes from F10.
- No existing test was weakened, and no app code was touched.

## Clean rerun of the new and sweep specs (final tree, fresh database per engine)
Command, per project: `npx playwright test --project=<p> tests/e2e/{screens-claims,screens-actions,a11y,early-tap,scan-steps,crisis-path}.spec.ts` (with `GITHUB_ACTIONS=true` for the throwaway-database guard).

| Spec | chromium | mobile-chrome | Failures come from |
|---|---|---|---|
| total | 584 passed, 93 failed | 584 passed, 93 failed | |
| `a11y.spec.ts` | 62 failed | 62 failed | 61 × color-contrast (F1, F2, F3; 18 of them on routes newly added to `targets.ts`), 2 × link-in-text-block (F6; `/webinars` also fails F3) |
| `screens-claims.spec.ts` | 31 failed (all large font) | 31 failed (all large font) | F5. All 126 route / h1 / help-first / 320 px tests pass |
| `screens-actions.spec.ts` | 0 failed (30 pass) | 0 failed | — |
| `early-tap.spec.ts` | 0 failed | 0 failed | — |
| `scan-steps.spec.ts` | pass | pass | — |
| `crisis-path.spec.ts` | pass | pass | — |

For corrector A, order of work: F1, then F2 and F6 (the help links), then F3 (one cause, about 95 failures), then F5, F4, F7, F8. Then re-run `chromium` in full and correct the tracker evidence (F9).
