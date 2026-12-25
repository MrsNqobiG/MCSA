# Running the checks by hand (one machine, one database)

These helpers run the same audits and tests as CI, on a local PostgreSQL 16 with **CI's synthetic credentials** (already public in `.github/workflows/ci.yml`). They hold no real secret. They reset the database they point at, so never aim them at anything real.

## Setup, once
1. Node 24, then `npm ci`.
2. PostgreSQL 16 on `localhost:5432` with a superuser-capable role matching CI's service container: user `mcsa_owner`, password `ci-owner-pass`. `npm run provision:db` creates the store roles.
3. Browsers: the repo's npm scripts and `npx playwright install chromium` (add `firefox webkit` for the other projects).

## Use
- `sh scripts/dev/regress.sh <name>` is the full regression, **run alone**: every audit with the database environment loaded (a SKIP is never green), Tier-1 + unit, then Chromium on the production build. Logs land beside the scripts as `<name>-*.log`, and it prints `REGRESSION GREEN` or `NOT GREEN`.
- `sh scripts/dev/tier1.sh` runs audits, Tier-1 and unit tests. **It exits 0 even when a test fails**, so read the counts it prints.
- `sh scripts/dev/e2e.sh --project=chromium --workers=1 tests/e2e/<spec>` runs browser specs on a production build. `NOBUILD=1` reuses the last build.
- `. scripts/dev/env.sh` loads the environment into your shell (`reset_db` then rebuilds the database).

## The demo database is separate
`node tools/demo-db.mjs --reset` builds `mcsa_demo`; `node tools/demo-start.mjs` serves it; `sh scripts/dev/demo-rehearse.sh` walks the spoken path on its own throwaway database. See `docs/runbooks/demo-usb-rehearsal.md`.

## Things that have bitten
- **The demo database is out of reach (L141).** These helpers drop and recreate the database they point at, so they refuse any name without `test` in it, including `mcsa` and `mcsa_demo`. The default is `mcsa_test`; choose another with `export DB=mcsa_something_test`. A test of this guard must never call the real `reset_db` (`tests/unit/dev-db-guard.test.ts` says why).
- **Run one thing at a time.** Each script resets the same database; two overlapping runs terminate each other's connections (`57P01`). A run left over from an interrupted session counts.
- **Two test runs at once are fine on two databases (L752).** Give each its own `DB`, and its own `AUDIT_QUEUE_PATH` (the default file is shared). Not these helpers side by side: each also builds and resets.
- **Game day:** `export DB=mcsa_gameday_test` before sourcing `env.sh`, then `unset RATE_LIMIT_MULTIPLIER`. A production server refuses to start with that test setting, and the tool refuses a database whose name lacks `fault`, `disposable` or `test`.
- **WebKit** completes no offline navigation under the test tool, so offline legs return early there: unproven, not passing.
- On small machines the browser suite can time out under memory pressure (L109). Re-run the one spec alone before calling it a code fault.
