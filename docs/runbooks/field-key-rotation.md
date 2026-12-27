# Moving stored words to a new encryption key

**For:** whoever runs the deployment. **Status:** 27 Dec 2026. Proven only on test databases (`tests/tier1/field-reseal.test.ts`, `tests/tier1/mcs2-format.test.ts`). Never run on a real host or on a large database: how long it takes is not known.

## What is encrypted
Nineteen stored columns: help-request words, care messages, expert questions and answers, check-in moods, expert registration numbers, second-factor secrets, shared goals, backed plans, Brothers Fund notes, notes to the team, staff phones. The list is `COLUMNS` in `src/lib/server/field-reseal.ts`.

- New values are **MCS2**: the key id is stored with the value, and the value is tied to its column and row.
- Older values are **v1**: no key id, tied to nothing, readable only with `CLINICAL_FIELD_KEY` while `ALLOW_LEGACY_FIELD_FORMAT` is not `false`.
- Nothing moves by itself. `tools/rekey-fields.mjs` moves stored values to the active key.

## Before you start
1. **Back up every key first**, offline, apart from the database backups (`docs/runbooks/backup-restore.md`). A lost key means the words under it are gone for good. Never use a key id again for another key; id 1 is always `CLINICAL_FIELD_KEY`.
2. **Check that the version running now has L942 or later on every server**, and that you will not roll back past it (`docs/DEPLOY.md`, Rollback).
3. **Know what a slip does.** The settings are checked at the first request, not when the server starts. With a wrong key ring every page fails except the help numbers (`/help`, `/help/numbers`), which still answer. So after **every** restart below, open the home page, not only `/help`. If it fails, put the old settings back.
4. If a stored value needs a key the server does not hold, the server says so on the monitor shortly after its first request (`fieldKeysMissing`). Put the key back at once: nobody can read those words meanwhile.

## The tool
It runs on the server itself, with the server's own settings. On Fly (`# operator`):
```bash
fly ssh console -C "/nodejs/bin/node tools/rekey-fields.mjs --by 'operator' --reason 'yearly key change: count'"
```
In a checkout, run `npm run build` first; the tool reads settings from the process only, never from a `.env` file.

- Without `--apply` it only counts. Add `--apply` to move values.
- **Counting opens every stored value too.** So both ways need `--by` (a role) and `--reason`; both go into the audit log before the first value is read, and the monitor raises its bulk-decryption alert each time. Tell whoever watches the monitor first. Never put a man's details in the reason. With no audit store it refuses.
- It is not slowed down or stopped by the staff reading limit. ⟦OPERATOR: this exemption needs your written yes⟧
- One run at a time. It can run while the app is up: a value the app changes meanwhile is left alone and counted.
- It prints numbers, the databases it used and the active key id. It never prints a value, a row or a key.
- `kept`: expert questions and answers. The database refuses any change to them (`db/migrations/0053_expert_questions.sql`), so **their key can never leave `FIELD_KEYS`** unless the operator changes that rule. `unreadable`: stop and find out why (a missing key, or a damaged value).
- The last line says what is left. Exit 0: nothing. Exit 2: something. Exit 1: refused or failed; after a failure part way it is safe to run again.

## Step 1. Seal older values under the key you have
Count, then `--apply`, then count again. Go on when `stale` equals `kept` and `unreadable` is 0.

## Step 2. Move to a new key
1. **Add the new key everywhere, not active yet:** `FIELD_KEYS=1:<CLINICAL_FIELD_KEY>,2:<new key>`, `FIELD_ACTIVE_KEY_ID=1`. Restart, and wait until every server has restarted. A server without key 2 can't read what another has just sealed under it.
2. **Then make it active:** `FIELD_ACTIVE_KEY_ID=2`. Restart. New values go under key 2.
3. When every server has restarted, count, `--apply`, count again, as in Step 1.

## Step 3. Take the old key off the servers
Only when the count exits 0. If only `kept` is left, stop here: the old key stays.
- **Any key but 1:** remove it from `FIELD_KEYS`, restart, count once more.
- **Key 1:** set `ALLOW_LEGACY_FIELD_FORMAT=false`, remove `CLINICAL_FIELD_KEY`, and remove id 1 from `FIELD_KEYS`, all in one change. Restart, count once more.

The settings check refuses: a ring without key 1 while older values can still be read, a new key under id 1, one key under two ids, and a server with a database but no key.

## Retired keys and backups
A count speaks only for the live database. **Keep a retired key offline until the last backup made while it was in use is gone.** Those backups are unreadable without it.

To restore such a backup: put the old settings back first (the retired key in `FIELD_KEYS`; for key 1 also `CLINICAL_FIELD_KEY`, and `ALLOW_LEGACY_FIELD_FORMAT` not `false`), keep the current key in the ring and active, restore, then do Step 1 and Step 3 again.

**If a key leaked:** moving the live database does not close it. Every old backup still opens with that key. Follow `docs/runbooks/breach.md`, and delete old backups as soon as the retention rules allow.

## What this does not settle
- While older values can be read, someone who can write to the database can still copy an old value into another row. If that was done before Step 1, Step 1 ties the copy to its new row, and nothing here can show it. After a suspected break-in, make staff set up their second factor again.
- It does not rotate `SESSION_SECRET` or any other secret, and proves nothing about the host's own disk encryption.
