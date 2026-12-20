# Screens corrector B: test corrections on gemini/screens-tests 6f2dfd3 (20 Dec 2026)

Branch `gemini/screens-fix-tests`. Tests only: no app code changed. `review/corrections-screens-build.md` does not exist (no `gemini/screens-fix-build` branch yet), so there was nothing from corrector A to act on.

## Limits (read first)
- Only `chromium` and `mobile-chrome` ran. Firefox, WebKit and mobile-safari did not run, because the browser download is blocked here.
- Red proofs come from hand mutations of app code in three throwaway production builds (A, B, C), each reverted before commit. They are not from `tools/mutation-run.mjs`.
- The fixed-sleep fix has no red proof, because a timing fix has no clean mutation. It waits on real state now instead of sleeping 300 ms.

## Full chromium run (fresh seeded DB, CI env, production build)
1052 passed, 144 failed, **0 skipped, 0 did-not-run** (`scripts/audit/e2e-skips.mjs` lists 144 "unexpected" and no skips). Every failure is an app defect the tester already named: 62 `a11y.spec.ts` (contrast F1–F3, links told apart only by colour F6), 31 large font in `screens-claims.spec.ts` (F5), 1 CSP (F4), 1 text-spacing (F7), and 49 per-screen axe tests in the builder's batch specs (F3). None is a test bug, and none is in a spec changed here.

## Tests fixed or added (each: red on broken app, green on the correct app, chromium + mobile-chrome)
| Test | What was wrong | Red proof (mutation → result) |
|---|---|---|
| `majita-batch-05-part1.spec.ts:31` (F8) | It looked for the "Demo only" toast inside `main`, but the toast renders outside it | A: toast reworded to "Welcome sent…" → red |
| `majita-batch-05-part2.spec.ts:45` (F8) | A page-wide Close click matched two buttons (strict mode). Nothing checked that the sheet actually closed | A: the sheet's text Close does nothing → red at `toBeHidden` |
| `majita-batch-06-part2.spec.ts:34` (F8) | Same as above, for the kit's icon Close | A: icon Close does nothing → red at `toBeHidden` |
| `screens-actions.spec.ts` `/ask-expert` send | **It passed on a refusal.** GP already has an open demo question, so the send was refused and the error counted as "something changed". Now it uses Social worker and asserts the not-connected line from config | A: status never set → red. The tester's version stayed **green** |
| `screens-actions.spec.ts` `/ask-expert` refusal (new) | Tests the GP duplicate refusal as what it is | B: duplicate check removed → red |
| `/events/linkups/new` | An empty proposal "refused" only had to change the page. It must now stay `data-submitted=false` and show the reason; a filled one must reach `true` | A: validation skipped → red. Old version **green** |
| `/lock/pin` | A mismatch only had to change the page. Now: the mismatch reason shows, nothing is stored, and the stored record must re-derive as PBKDF2-SHA256 of the PIN with a 16-byte salt | A: mismatch accepted → red. B: hash of the wrong value → red. Old version **green** on both |
| `/welcome/install/iphone` | `/\/$/` matches any URL that ends in a slash. Now it must be the home page | A: link to `/welcome/` → red. Old version **green** |
| `acts()` helper | Fixed `waitForTimeout(300)` | Replaced with `expect.poll` on the page state |
| `screens-plans-signed-in.spec.ts` (new) | The tester's open gap: `/better-man/plans/[id]`, `.../journal` and `/grootman/[id]/cosign/[shareId]` had no help-first, 320 px or large-font check | B: h1 nowrap → red. C: nowrap only at textScale 2 → red at the large-text overflow check |

## Also checked
- No typed helpline numbers (`no-typed-numbers` PASS). No real-looking personal data: handles are `P_<random hex>`, text is marked Synthetic. secret-scan, log-scan, no-raw-html and ratchet PASS.
- Tracker: all 107 hand-set rows in `config/screens-612.v0.json` cite a spec that exists. 20 cite a wildcard route (`/challenges/*`, `/better-man/*`), so none of those can be traced to one screen. That is for corrector A with F9.

## Re-check after corrector A's fixes (gemini/screens-fix-build 6512378, merged fast-forward, 20 Dec)
- No existing test, `a11y-known`, `e2e-skips`, type-baseline or Playwright config was changed. Corrector A only added test files.
- The 16 spec files that held the 144 failures, plus the corrector specs, ran on chromium: **560 passed, 0 failed**. `e2e-skips` PASS: none skipped or flaky.
- New guards, run against the old code (26d0dcc): `no-img-handlers.test.ts` red, `screens-612-evidence.test.ts` red, `bundle-budget.test.ts` red (6 of 6), `avatar-gallery-fallback.spec.ts` red. All four are green on the new code.
- For the operator: `scripts/audit/bundle-budget.mjs` now measures first load per route plus "lazy stays lazy", instead of the whole app. It cites an operator decision of 20 Dec 2026 that this session has not seen. The 300 KB budget is unchanged.
