# Rotating the field-encryption key — re-seal, then retire the old key

**For:** whoever runs the deployment. **Status:** written 18 Dec 2026, brought to the current code 26 Dec 2026. Not yet rehearsed on a real host: the steps below are proven only against the test database (`tests/tier1/field-reseal.test.ts`, `tests/tier1/mcs2-format.test.ts`). Nothing here has been deployed.

## What is encrypted, and why rotation needs a tool
Nineteen stored columns hold field-encrypted values (help-request words, care messages, expert questions and answers, check-in moods, expert registration numbers, MFA secrets, shared goals, backed plans, Brothers Fund notes, notes to the team, staff phones). The full list is `COLUMNS` in `src/lib/server/field-reseal.ts`; a test fails if a purpose is added without a column there.

- Since key rotation part A, every writer seals in the **MCS2** format: the key id is stored with the value, and the value is bound to its column and row.
- Values written **before** part A are **v1**: no key id, readable only with `CLINICAL_FIELD_KEY`, and only while `ALLOW_LEGACY_FIELD_FORMAT` is not `false`.
- A value stays under the key it was sealed with until something re-seals it. `tools/rekey-fields.mjs` is that something.

## Keys are backed up first
Every key in `FIELD_KEYS`, and `CLINICAL_FIELD_KEY`, is backed up **before** it is put in the environment. A database dump does not contain them (`docs/runbooks/backup-restore.md`). A key that is lost makes every value under it unreadable for good. Never reuse a key id for a different key.

## Step 1 — check (writes nothing)
With the server's own environment:
```
node tools/rekey-fields.mjs --check
```
It prints, per column: `current` (already MCS2 under the active key), `stale` (would be re-sealed), `unreadable` (does not open with the keys in the environment). It never prints a value, a row id or an account. Exit 0 means nothing is left; exit 2 means something is.

`unreadable` above 0 is a stop: find out why before going on (a key missing from the ring, or a damaged value). The tool never changes an unreadable value. One known case: a care message is never accepted in v1, so a v1 care message (which no writer ever produced) shows as unreadable.

**Expert questions can't be re-sealed today.** The database refuses any change to an asked question's words, and to anything in an answered one (`db/migrations/0053_expert_questions.sql`, on purpose). The tool counts such a value as `kept` and exits 2, so once any question has been asked, the key it was sealed under **can't be retired** until those questions are deleted or the rule is changed to let a re-seal through. That change is the operator's decision and isn't made. Every other column does move to the new key.

## Step 2 — re-seal
```
node tools/rekey-fields.mjs
```
- Each stale value is opened and sealed again under the active key, bound to its own column and row. Old check-in moods are padded to the one width as they go (L303).
- Each write is a compare-and-swap: a value the app changed in the meantime is left as the app wrote it and counted as `changedMeanwhile`. Run the tool again until that is 0.
- One audit entry (`field.reseal`, actor `system`) per run, holding counts only.
- It pages through each table (`--batch N`, default 200 rows), so it can run while the app is up.

Then run `--check` again. Go on only when it exits 0.

## Step 3a — move to a new key
1. Add the new key to the ring and make it active, keeping the old ones, for example: `FIELD_KEYS=1:<CLINICAL_FIELD_KEY>,2:<new key>`, `FIELD_ACTIVE_KEY_ID=2`. Restart. New values now go under key 2.
2. Run Step 1 and Step 2 again: values under key 1 move to key 2.
3. Only after `--check` exits 0 under the new ring, take the old key out (Step 3b for key 1; for any other id, remove it from `FIELD_KEYS` and restart).

## Step 3b — retire key 1 (`CLINICAL_FIELD_KEY`) and stop reading v1
Only after a `--check` that exits 0:
1. Set `ALLOW_LEGACY_FIELD_FORMAT=false`.
2. Remove `CLINICAL_FIELD_KEY` from the environment, and remove id 1 from `FIELD_KEYS` (for example `FIELD_KEYS=2:<key>`, `FIELD_ACTIVE_KEY_ID=2`).
3. Restart, and run `--check` once more: it must still exit 0.

The server refuses to start if `CLINICAL_FIELD_KEY` is left out of the ring while it is still set, or while v1 can still be read (`src/lib/server/env.ts`). A key that is still set is never silently unused.

## Demo databases
`tools/seed-demo.mjs` writes the demo staff's MFA secret in v1, and `tools/seed-showcase.mjs` copies it to the admin. A demo database therefore needs Step 2 before legacy reading is turned off there. Never set `SEED_MFA_SECRET` in a real deployment.

## What this does not do
- It does not prove the host's own at-rest encryption or backups.
- It has not been run against a production-sized database. Its time per row is not measured.
- It does not rotate `SESSION_SECRET` or any other secret.
