# Handover — from a fresh clone to green CI, and the five things you will have to do

*Resilience addendum v1.1, HO1. Every command in a `bash` block below is checked by `scripts/audit/handover-drift.mjs` on every CI run: it must be an npm script that exists, a file that exists, or a tool CI already runs — so this document cannot quietly go stale. Lines marked `# operator` are account-side steps (Fly.io) the audit does not execute.*

Read `CLAUDE.md` first: it is the constitution, and it wins over anything here. Then `SESSION_STATE.md` (where things stand) and `BUILD_LEDGER.md` (why).

## 0. What you need

Node 22, npm, git. PostgreSQL 16 only if you want the database-backed tests locally — CI runs them for you on every push, and the results are readable without any login:

```bash
git fetch -f origin ci-results:refs/remotes/origin/ci-results
```

```bash
git show origin/ci-results:SUMMARY.txt
```

## 1. Fresh clone to a running app (no database)

```bash
npm ci
```

```bash
cp .env.example .env
```

Set `AGE_POLICY=18_PLUS` and a 32+ character `SESSION_SECRET` in `.env` (the server refuses to start without them). Then:

```bash
npm run build
```

```bash
node --env-file=.env build/index.js
```

Open `http://localhost:3000`. The help card at `/help` works with no database at all; that is the point.

## 2. Green CI, locally as far as this machine allows

```bash
node scripts/audit/run-all.mjs
```

```bash
npx vitest run tests/unit
```

Everything database-backed (`tests/tier1`, `store-isolation`, fault injection, load, game days) needs `PG_URL_*` for a **disposable** database whose name has `test` in it as a word of its own (like `mcsa_test`; the fault, load and game-day tools also take `fault` or `disposable`, like CI's `mcsa_fault`); see `.github/workflows/ci.yml` for the exact sequence CI runs. The browser tests also read `.env`: the database named there must be such a test one too, or `npx playwright test` refuses to start.

```bash
npm run migrate
```

```bash
npm run provision:db
```

```bash
node tools/seed-demo.mjs
```

```bash
npx vitest run
```

```bash
npx playwright test
```

## 3. Regenerate the UI from the mock-up

The UI *is* the design file, converted mechanically. Never edit `src/lib/mockup/*` by hand — change the converter's seams instead (`tools/convert-mockup.mjs`), then:

```bash
node tools/convert-mockup.mjs
```

```bash
npm run gen
```

`npm run gen` regenerates the tokens module (palette + operator overrides), the language data and the crisis card. `token-diff` fails the build if a generated file still carries a superseded colour.

## 4. Add a language

Never write or machine-translate a string. Put the supplied strings in `config/i18n/supplied/<language>.json` (format in `config/i18n/supplied/README.md`, one source per string), then:

```bash
npm run gen
```

```bash
node scripts/audit/i18n-coverage.mjs
```

An unsupplied string shows English and the language is visibly marked incomplete; an unreviewed crisis string carries `*`.

## 5. Rotate a secret

`SESSION_SECRET`: set the new value in the environment and restart. **This signs nobody out:** a session is a random number kept in the database. It starts the rate-limit counts again, and the staff references (`S-…`) in security records no longer match the older ones. To end every session, for example after a stolen one, delete the rows of `operational.sessions`; the help path needs no session. The field-encryption keys (`CLINICAL_FIELD_KEY`, `FIELD_KEYS`): **never just replace one** — every check-in and help request is encrypted under it. Follow `docs/runbooks/field-key-rotation.md`: a new key is added, stored values are moved with `tools/rekey-fields.mjs`, and only then can the old key leave the servers. Not rehearsed on a real host yet. Database passwords: change the six store values (`PG_URL_OPERATIONAL`, `_CLINICAL`, `_ANALYTICS`, `_AUDIT`, `_CHANNEL`, `_MONITOR`), not the owner's, and run:

```bash
npm run provision:db -- --set-passwords
```

It re-applies each store user's password from its URL. Without `--set-passwords` it refuses to change the password of a login that is there, and says so; with it, the new password counts for every database on that server.

**The owner's own password is not changed by this:** the tool signs in with it. Change it first, at the provider or with `ALTER ROLE <owner> PASSWORD …`, and then put the new one in `PG_URL_OWNER`, before the next release: its first step signs in with that value.

**After a leak, a new password alone does not put an intruder out:** a connection that is already open stays open. When the new passwords are set, and not before, end the connections under each leaked login, as the owner:

```sql
SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = '<the leaked login>' AND pid <> pg_backend_pid();
```

If the owner is refused, do it as the server's administrator. The app's own connections under that login end too; it comes back once it has the new password. Then look in `pg_stat_activity` that no old connection is left. ⟦not tried on a host⟧

On Fly, the same values go in with `fly secrets set` (`# operator`), and the release command re-provisions on deploy. Such a change may restart the servers at once, with passwords the database does not have yet ⟦not tried on a host⟧: look for a way to stage the values first. **Change database passwords in a release of their own, never together with a field key:** a release that stops on a key has not set the new passwords.

## 6. Run the fault-injection, load and game-day suites

All three need the disposable database and the production build:

```bash
node tools/fault-inject.mjs
```

```bash
node tools/load.mjs
```

```bash
node tools/gameday.mjs
```

They write `docs/demo/monitoring-report.md`, `docs/demo/load-report.md`, `docs/demo/gameday-report.md`. The chain-cost and red-team measurements:

```bash
node tools/chain-cost.mjs
```

```bash
node tools/redteam-presort.mjs
```

## 7. Deploy

`docs/DEPLOY.md`. Everything account-side is yours; the build never holds a secret.

## 8. The rules that bite

- Every loop ends with a ledger entry; every defect or finding in it needs a `GUARD:` line naming a test, audit or detector (`scripts/audit/ratchet.mjs` fails otherwise).
- No phone number is ever typed by hand; no translation is ever written from memory; no model reads user content.
- A [LOCKED] item in `CLAUDE.md` is changed only by the operator, in writing.
