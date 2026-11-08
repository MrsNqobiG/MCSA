# U0 — Build and test reproduction (29 Sept 2026)

**Source:** frozen snapshot of branch `build/st5` at `0b0dd837`. Manifest: 381 files, sha256 prefix `35858f18273fa8f4`.

**Environment:** this cloud workspace.
- PostgreSQL 16.13; Node 22.22.2; npm 10.9.7.
- Chromium from `/opt/pw-browsers`, build 1194. Playwright 1.63 expects build 1243, so the browser is pinned through an audit-only config.
- Credentials are the **synthetic CI values** from `.github/workflows/ci.yml`, not real ones.
- The app runs in `CLINICAL_RULES_MODE=demo`, as CI does.

**Method:** CI's steps (`.github/workflows/ci.yml`) replayed in the same order, each logged. The results below were then re-counted from the raw logs (the verification block).

## Results
| CI step | Result here | Evidence |
|---|---|---|
| install (`npm ci`) | **Pass.** 130 packages from the lockfile. `npm audit`: 3 low-severity findings, all one issue: `cookie <0.7.0` via `@sveltejs/kit` 2.70.3 and `adapter-node` | logs/01, logs/10 |
| migrate | **Pass.** All 21 migrations applied | logs/02 |
| provision | **Pass.** 6 per-store login roles created | logs/03 |
| seed | **Pass.** Demo member, staff, roster and GBV demo item | logs/03b |
| fault-inject (throwaway DB) | **Pass.** 8 of 8 injected faults detected. Chain cost: 29 ms at 10k rows, 298 ms at 100k | logs/03c |
| image (`docker build`) | **Not run.** No Docker daemon in this workspace | logs/04a |
| build | **Pass** | logs/04 |
| audits (`run-all.mjs`) | **Pass: 16 of 16** | logs/05 |
| tier1 + unit (vitest) | **Pass: 114 of 114 tests in 29 files** | logs/06 |
| e2e (Playwright, production build) | **Pass: 93 of 93** in 4.9 min | logs/07 |
| load | **Pass: 0 errors** after the avatar images were added (see note 1). Workspace hardware, so this is not a capacity claim. p95 by scenario: browse 120 ms · Tier-1 burst 94 ms · audit-heavy 82 ms · crisis day 250 ms · strain 389 ms · **sign-up rush p50 5,132 ms and p95 6,629 ms** (40 sign-ups; see note 5) | logs/08-load-2 |
| game day | **Pass: 5 of 5 scenarios held** (server killed, DB down, audit store down, roster empty, server and roster down together) | logs/09 |

## Notes and limitations
1. **The first load run's errors were caused by my copy, not the app.**
   - The first run had 1,911 errors, all `404`, all for `/avatars/a1.png`, because `static/avatars/` wasn't in my copy.
   - After adding the 11 avatar images and rebuilding, the re-run had 0 errors.
   - The ~190 avatar part images (`static/avatars/parts/*.png`) are still not copied here. They're needed for U20.
2. **The first audit run's 4 failures were also caused by my copy.**
   - Three audit scripts hadn't been copied.
   - `secret-scan` needs a git repository; I used a fresh `git init` of the snapshot, so it checked the files as they stand now, not your git history.
   - After fixing both, all 16 passed.
3. **The browser here is an older build than Playwright 1.63 expects** (1194 vs 1243). Some browser-version-specific behaviour could differ from a CI run.
4. **Nothing was run on your computer**, and nothing was pushed or committed to your repo.
5. **Finding for U20/U15: sign-up takes about 5 to 7 seconds under a 40-person rush.** The cause is not yet traced. The build uses argon2, which is deliberately slow, so this may be by design. Whether it is acceptable on a low-end phone is a judgment for U20.

## Claims cross-check (first entry for U14)
`SESSION_STATE.md` line 5 says `build/st5` was "Verified locally on 29 Sep … Tier-1 + unit 114/114, 16/16 audits incl. store-isolation, e2e 93/93 on the production build".
- **Independently reproduced here: TRUE.** All three figures match.

## Verification block (reconstruction, separate from the runs)
Re-counted from raw logs by `grep`:
- vitest: "Test Files 29 passed (29)", "Tests 114 passed (114)".
- Playwright: "93 passed (4.9m)".
- audits: 16 `PASS` and 0 `FAIL` in the summary block. A first count of 23 was wrong because it included PASS lines outside the summary; I re-counted with the summary block only.
- fault-inject: "8 of 8 injected faults were detected".
- game day: 5 `PASS` lines, 0 `FAIL`.
- load re-run: strain scenario "errors 0".

**Candidate problems named and adjudicated:**
- The audit count mismatch (23 vs 16): **real in my first count, fixed.**
- The 404s: **dismissed as an app defect.** Evidence: the missing directory, and 0 errors once it was added.
- Docker "rc=0" in my log: **the step failed.** The pipeline masked the error code; the log shows the daemon was unavailable, so the step is reported as not run.
