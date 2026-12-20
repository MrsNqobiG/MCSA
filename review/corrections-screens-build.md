# Screens corrector A: fixes to gemini/screens-build (20 Dec 2026)

Branch `gemini/screens-fix-build` = `origin/gemini/screens-build` (to G13, 9be2a41) + `gemini/screens-tests` (6f2dfd3) + `gemini/screens-fix-tests` (26d0dcc), then the fixes below. No test was weakened or skipped.

## What was NOT run
- **Firefox, WebKit, mobile-safari, mobile-chrome: not run here.** Firefox/WebKit browsers cannot be downloaded in this container (proxy 403, as the tester found). mobile-chrome was not re-run, to save time and tokens. CI's `e2e-browsers` matrix is the check for those four.
- Not tested: real devices, TalkBack, the phone's own font scaling. Those are human tasks.

## Runs (fresh local Postgres 16, CI env, production build)
| Step | Result |
|---|---|
| `npx -y npm@11 ci`, `npm run build` | ok |
| type-ratchet | PASS (274 / src 212, any 18, handlers 10, all within baseline) |
| `npx vitest run` | PASS: 180 files, 2165 passed, 2 skipped, 1 todo (before the F9 guard; that guard passes too) |
| `npm run audit:all` | **26 of 26 PASS** (bundle-budget passes on the builder's G11 first-load measure) |
| Playwright chromium, full suite, fresh DB | **1194 passed, 0 failed** (before merging corrector B) |
| After merging corrector B: its 5 changed/new specs | 56 passed, 0 failed |

## Findings
| # | Result | Commit | Root cause and fix | GUARD |
|---|---|---|---|---|
| F1 `/lock/unlock` help link 3.0:1 | **fixed** | 9c4ffb7 | The kit's default link colour (`.lk-page a:not(...)`, specificity 0,2,1) beat the page's own help-link colours. It now sits in `:where()` (one class of specificity), so a screen's own link style wins, as the kit's header says it should. | `tests/e2e/a11y.spec.ts`, `onboarding-batch-04-part2.spec.ts` |
| F2 `/welcome/age` help link 4.34:1 | **fixed** | 9c4ffb7 | Same cause as F1. | `onboarding-batch-03-part1.spec.ts`, `a11y.spec.ts` |
| F6 links told apart by colour only (`/webinars` help link, `/better-man/plans/from-lesson`) | **fixed** | 9c4ffb7 | The kit reset removes underlines and the kit link rule gave colour only. A link inside a `p`/`li` is now underlined (kit rule, one class of specificity). | `a11y.spec.ts` (axe link-in-text-block) |
| F3 DEMO DATA chip 4.34:1 (about 95 failures) | **fixed** | 9c4ffb7 | 58 pages each copied a `.demo-chip` rule that put ember text (`.lk-label`) on the wash. One kit rule, `.lk-label.demo-chip`, now takes the ghost button's pair (text on wash); the 58 copies are gone. No token value changed. One more chip of the same pair (`/better-man/courses/extra`) fixed in the page. The label stays visible. The "Ask for a rally" chip on `/posts/demo-1` was F1's cause and is fixed by it. | `a11y.spec.ts` on every target |
| F5 31 pages overflow at 320 px with "Biggest" text | **fixed** | 9c4ffb7 | Long words (handles, "(Synthetic)") with no wrap, many inside flex rows or a table where `break-word` cannot shrink the item. `.lk-page main` now sets `overflow-wrap: anywhere` (inherited; a word is broken only when it cannot fit), and `.lk-page h1` uses `anywhere` too, as the static refusal page already does. Re-measured: 0 of 29 remaining pages overflow (`/avatar/gallery` and `/webinars` were fixed by the chip rule). | `tests/e2e/screens-claims.spec.ts` (large font) |
| F4 `/avatar/gallery` 40 CSP violations | **fixed** | 9ac5ea9 | Svelte 5 server-renders `onerror`, and even a `use:` action on an `<img>`, as inline `onload`/`onerror` attributes, which `script-src 'self'` blocks. The grid now listens for image errors in the capture phase and, once the code runs, marks images that had already failed, so a picture that fails before hydration now gets its placeholder too. | `tests/e2e/csp.spec.ts`; new `tests/e2e/avatar-gallery-fallback.spec.ts` (fails on the old code with 42 violations); new `tests/unit/no-img-handlers.test.ts` (no handler or action on any `<img>` in `src/`) |
| F7 text clipped under the 1.4.12 override (Better Man) | **fixed** | a009ecd | Not real clipping: four pages hid text with a private `.vh` class that the check does not know. They now use the codebase's shared `.sr-only` (same definition as the five other pages). | `tests/e2e/text-spacing.spec.ts` |
| F8 three builder specs | **fixed by corrector B's specs** + one app change | 8c4ac5b, sheet part reverted in ff478e3 | I first removed the second "Close" from two sheets; corrector B instead kept both and tests each by its own control, so that removal is reverted (both Close buttons stay; a design question, not a defect). Kept from ff7b1e0: `/majita/new-brothers` shows "Demo only: nothing was sent to @…" in the card instead of a passing toast (CLAUDE.md §0 rule 3: demo is labelled where it stays). | `majita-batch-05-part1/05-part2/06-part2.spec.ts` (corrector B's versions) |
| F9 tracker evidence | **fixed** | the `fix(tracker): F9` commit (last on the branch) | Every spec cited by the 107 hand-set rows passed in the full chromium run, so **no row was downgraded**. The 24 rows that cited `/challenges/*` or `/better-man/*` now name their own route (and demo id) and the specs that visit it. All other rows say "re-run green 20 Dec 2026". Tracker regenerated: works 33, partly 60, demo 50. | new `tests/unit/screens-612-evidence.test.ts` (no wildcard route; every cited spec exists) |
| F10 | test gap, fixed by the tester | — | — | — |

## For corrector B
- Nothing new. The two-Close question in F8 is settled by your specs; I reverted my removal to match them.
