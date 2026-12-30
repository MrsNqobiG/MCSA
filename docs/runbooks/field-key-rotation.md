# Moving stored words to a new encryption key

**For:** whoever runs the deployment. **Status:** 27 Dec 2026. Proven only on test databases (`tests/tier1/field-reseal.test.ts`, `tests/tier1/mcs2-format.test.ts`). Never run on a real host or on a large database: how long it takes is not known.

## What is encrypted
Nineteen stored columns: help-request words, care messages, expert questions and answers, check-in moods, expert registration numbers, second-factor secrets, shared goals, backed plans, Brothers Fund notes, notes to the team, staff phones. The list is `COLUMNS` in `src/lib/server/field-reseal.ts`.

- **v1**, the old form: no key id, tied to nothing, readable only with `CLINICAL_FIELD_KEY` while `ALLOW_LEGACY_FIELD_FORMAT` is not `false`.
- **MCS2**, the new form: the key id is stored with the value, and the value is tied to its column and row.
- **`FIELD_WRITE_FORMAT` decides which one the server writes.** Not set, or `v1`: the old form, which the version before L942 can read. `mcs2`: the new form, which it can't. Care messages and expert questions and answers are always written in the new form.
- Nothing moves by itself. `tools/rekey-fields.mjs` moves stored values to the active key.

## Before you start
1. **Back up every key first**, offline, apart from the database backups (`docs/runbooks/backup-restore.md`). A lost key means the words under it are gone for good. Never use a key id again for another key; id 1 is always `CLINICAL_FIELD_KEY`.
2. **Check that the version running now has L942 or later on every server** and has run well for some days. Once Step 0 is done you can't roll back past it (`docs/DEPLOY.md`, Rollback).
3. **Before any restart with changed settings, a named person who is awake watches the on-call queue** ⟦OPERATOR: who⟧. A person, never an AI assistant. **Know what a slip does.** The settings are checked at the first request, not when the server starts. With a wrong key ring every page fails except the help numbers (`/help`, `/help/numbers`), which the server still answers. **The reminders, the fall-back to the backups, the staff alerts and the monitor do not start either, so a man who is already waiting is not attended to, and nothing tells you.** `fly.toml` points Fly's routing check at `/help`, so Fly should keep sending people there; ⟦not tried on a real host⟧. For Render, see `docs/DEPLOY.md`, "On Render" ⟦not tried⟧. **With more than one server, one with wrong settings is still sent people: it shows the numbers but can't take "I'm not safe".** So look at every server, not at one. A new release stops before it goes live when the settings themselves are refused or no key is set (`tools/release.mjs`); after the migrations it also asks whether the keys open what is stored, and stops if one is missing or wrong, or if it could not ask about every column (Step 3 says what it can't see). A change of secrets alone may not run that step ⟦not confirmed⟧, so after **every** restart below, open the home page, not only `/help`. If it fails: put the old settings back, restart, open the home page, then look at the on-call queue for anybody waiting. Requests that ran late fall back by themselves within about a minute of the first page that opens. ⟦OPERATOR: an outside check on `/api/health` that reaches a person; none is chosen⟧
4. **What the server tells you, and what it can't.** After it starts it looks at which key each stored value needs. It asks again every five minutes while something is wrong, every fifteen while part could not be asked, and once an hour while all is right. The monitor opens an incident named `field_keys`. **It calls nobody: a person has to look** ⟦OPERATOR: who looks at `/api/health`, how often, and at night⟧ `/api/health` counts it under `monitor.incidentsOpen`; the details are in `monitor.incidents`: `keysMissing` (a key id it does not hold, or no key at all), `keysWrong` (staff values under a key it holds do not open, so another key was probably put under that id), `oldFormatUnreadable` (values from before L942 that these settings can't read). Put the right key back at once: nobody can read those words meanwhile. **Never throw away the wrong key**: everything written while it was in place is sealed under it (see "If a wrong key was in place for a while"). **With a missing or wrong key, on-call phones may not ring. With no key at all none do, a request is stored without its words and a check-in waits on the man's phone (a heavy one still puts its request on the queue), nobody can write in a care thread (the man's page says so and shows him the numbers), a new professional can set up a passkey but no authenticator app, and one whose second factor is an app can only sign in with a recovery code: keep one who is signed in on the queue until the key is back.** **The incident stays open after the key is right, and while it is open it hides the next one.** Close it before your next step: `UPDATE monitor.incidents SET status = 'guarded', guard = '<what stops it next time>', ledger_ref = '<ledger entry>' WHERE detector = 'field_keys' AND status = 'open'`. One damaged staff value with no good one beside it looks the same as a wrong key. If the key is proven right: a phone or a registration number is entered again by that person, and no new alert comes. **A second factor can't be replaced or reset in the app today**: that person signs in with a recovery code, and the alert goes on until the value is recorded as lost (below). ⟦OPERATOR: who may reset a second factor⟧ **It can't see a wrong key when no staff second factor, phone or registration number is stored under it.** So after every key change also sign in as a professional with a code: that opens one real value.

## The tool
It runs with the server's own settings, on the host.

**On Render** (`# operator`) ⟦not tried⟧: its pages say an image without a shell, like ours, gets no shell or SSH (https://render.com/docs/ssh), and that a one-off job runs one command with the service's latest good build and its settings (https://render.com/docs/one-off-jobs; both read 27 Dec 2026). Start command of the job, with no spaces inside a value, because how it is split is not written there:
```bash
/nodejs/bin/node tools/rekey-fields.mjs --by=operator --reason=yearly-key-change-count
```
The latest build must have L942. A job keeps the settings it was made with, so make a new one after each change of settings. What it prints is in the job's log. It can't reach the service's disk, and does not need to: its audit lines go straight to the database.

**On Fly** (`# operator`):
```bash
fly ssh console -C "/nodejs/bin/node tools/rekey-fields.mjs --by 'operator' --reason 'yearly key change: count'"
```
In a checkout, run `npm run build` first; the tool reads settings from the process only, never from a `.env` file.

- Without `--apply` it only counts. Add `--apply` to move values.
- **Counting opens every stored value too.** So both ways need `--by` (a role) and `--reason`; both go into the audit log before the first value is read, and the monitor raises its bulk-decryption alert (`decrypt_volume`) once for each run. **That alert also opens a breach evidence pack, and its clock starts.** Tell whoever watches the monitor first. Each run has its own alert, also when several start close together or the app was down in between; it comes at the next tick of a server that is running with the monitor. Where the monitor's store is not set or can't be reached, the tool does not start. After the run, check in the audit log (`field.reseal_started`: when, who, why; one line for each run) that every one was yours. **Then close the pack before your next step**, as `docs/runbooks/breach.md` steps 4 and 5 say: while it is open, a real burst of reads opens no second one. A run nobody planned is a full read of every stored value: treat it as a possible breach. Never put a man's details in the reason. With no audit store it refuses.
- It is not slowed down or stopped by the staff reading limit: the operator's written exception of 27 December 2026, for this tool only (`operator/OPERATOR_DECISIONS_2026-10-19.md`).
- **A security lockdown stops it.** While one is on it does not start, and one that begins during a run stops it before its next page of values (`--batch`, 200 by default; the page it is on is finished). Two admins must end the lockdown first. So if a leaked key is the reason for the lockdown, moving to a new key waits for those two admins.
- One run at a time. It can run while the app is up: a value the app changes meanwhile is left alone and counted.
- It prints numbers, the databases it used and the active key id. It never prints a value, a row or a key.
- `kept`: expert questions and answers. The database refuses any change to them (`db/migrations/0053_expert_questions.sql`), so **their key can never leave `FIELD_KEYS`** unless the operator changes that rule. `lostForGood`: values a named person has recorded as lost. `unreadable`: see "Values that do not open" below.
- The last line says what is left. Exit 0: nothing. Exit 2: something. Exit 1: refused or failed; after a failure part way it is safe to run again.

## Step 0. Write the new form
Until this step you can go back to the version before L942. After it you can't.
1. On every server: L942 or later, no open `field_keys` incident, and a professional can sign in with a code.
2. Set `FIELD_WRITE_FORMAT=mcs2`. Restart every server. A new installation starts here (`tools/deploy-env.mjs` sets it).
3. Sign in as a professional and open one new request.

The server refuses to start with a second active key, or with `ALLOW_LEGACY_FIELD_FORMAT=false`, before this. `--apply` refuses too.

## Step 1. Seal older values under the key you have
Count, then `--apply`, then count again. When `stale` equals `kept` and `unreadable` is 0 (values recorded as lost stand apart, under `lostForGood`), **set `ALLOW_LEGACY_FIELD_FORMAT=false`**, keep `CLINICAL_FIELD_KEY` and id 1, restart, and count once more. This is what stops an old value copied into another row from being read. It does not wait for key 1 to go, and it matters also if you never change the key. Values in old backups can then be read only by turning it back on.

**Values that do not open.** The `damaged` column says how many of them name a key this server holds. Either they are damaged, or a wrong key is under that id: if every value under it fails, look at the key first. The rest need a key that is not here: find it. If the keys are proven right, every key that was ever set under that id has been tried, also one set by mistake, and a few values still fail, they are lost: no key will open them. A named person writes down the column, the count and the decision to go on, in the ledger, and adds them to the list below; only then does the count stop saying "do not retire a key".

**The list:** the tool prints, for each value that did not open, its column and the SHA-256 of what is stored (never the value or whose it is). The named person adds each to `values` in `config/field-values-lost.v0.json`: `{ "purpose", "sha256", "ledger", "by", "on" }`, in a new release (`on` as 2026-12-27; a wrong entry is left out, and the check says it is not complete). Once that release is running, the tool counts them as `lostForGood` and the key check leaves out exactly those values. One that opens again, because its key came back, is moved like any other. Any other value that does not open is still reported. A recorded value no longer raises the monitor's `field_unreadable` count when a page opens it, and the person's own data file says that it is lost for good. Nothing is deleted: ⟦OPERATOR, LAWYER: may a value that is lost for good be deleted, and is that line in his file enough⟧.

**A note to the team that is lost** stands apart on `/admin/contact`. If its key is only missing, put the key back. If it is gone for good, "Tell him his words were lost" sends that man one line in the app, so he can write again.

## Step 2. Move to a new key
1. **Add the new key everywhere, not active yet:** `FIELD_KEYS=1:<CLINICAL_FIELD_KEY>,2:<new key>`, `FIELD_ACTIVE_KEY_ID=1`. Restart, and wait until every server has restarted. A server without key 2 can't read what another has just sealed under it.
2. **Then make it active:** `FIELD_ACTIVE_KEY_ID=2`. Restart. New values go under key 2. Until every server has restarted, staff may be sent back to the sign-in page after their passphrase, with a line that says so. Tell on-call professionals first, and do this while another one is signed in.
3. When every server has restarted, count, `--apply`, count again, as in Step 1.

## Step 3. Take the old key off the servers
Only when the count exits 0 (values recorded as lost do not stop it; its last line says how many there are). If only `kept` is left, stop here: the old key stays.
- **Any key but 1:** remove it from `FIELD_KEYS`, restart, count once more.
- **Key 1:** with `ALLOW_LEGACY_FIELD_FORMAT=false` (Step 1), remove `CLINICAL_FIELD_KEY` and id 1 from `FIELD_KEYS`, both in one change. Restart, count once more.

The release also asks, after the migrations and before it sets the database passwords, whether the keys open what is stored, and stops when one is missing or wrong. **It stops too when it could not ask about every column** (a slow database, or one that did not answer within a minute): its line starts with NOT CHECKED and does not mean that a key is wrong. Run the release again. It says when an entry in `config/field-values-lost.v0.json` is mistyped; the tool says it too. One damaged staff value with no good one beside it stops it too. A person who has read "Values that do not open" can let one release through with `RELEASE_WITH_KEY_PROBLEMS=true`; the release log says so. **It can't see:** a wrong key with no staff value under it, and a change of secrets with no release.

The settings check refuses: a ring without key 1 while older values can still be read, a new key under id 1, one key under two ids, and, at a release only, a server with a database but no key (a server that is already set up starts without one: see 4 above).

## Retired keys and backups
A count speaks only for the live database. **Keep a retired key offline until the last backup made while it was in use is gone.** Those backups are unreadable without it.

**To restore such a backup, always into a NEW database, never over the live one, with the app off for that database.** Not rehearsed yet ⟦OPERATOR: rehearse on synthetic data⟧.
1. Put the old settings back: the retired key in `FIELD_KEYS` (for key 1 also `CLINICAL_FIELD_KEY`, and `ALLOW_LEGACY_FIELD_FORMAT` not `false`). Keep the current key in the ring and active.
2. Restore. The restored database is as it was that day: **men who left since are back, and so are words they took back.** Before anyone can sign in, copy these from the live database. Never open a stored value for this: ids and dates, or the row as it is stored.
   - **Requested deletions:** `deletion_requested_at` and `deletion_ref_hash` of every account, also where they are empty, because **a cancelled deletion** must not run.
   - **Finished deletions:** for every account that the live database no longer has, do everything `purgeOnce` in `src/lib/server/rights.ts` does, in its order. That is more than the account: his rows in `clinical.checkins`, `clinical.review_items`, `clinical.crisis_tickets` and `clinical.expert_questions` go first, because nothing ties them to the account and no later job finds them.
   - **Safety and access decided since:** blocks and mutes between men, posts removed and men paused by a moderator, holds and lockdowns on staff accounts, staff roles and verifications, and every changed passphrase, recovery code, second factor and passkey. Copy those rows whole, as they are stored. Then delete every session in the restored database.
   - **Consents** given or taken back since.
   - **The rule for everything else:** in every table that names a man, not only tables of words, remove each row that the live database no longer has, and copy as it is stored every row that differs. The two lines below are the ones most easily forgotten.
   - **Places he left:** rooms (`operational.room_members`, `operational.room_prefs`), Firesides and crews (`operational.crew_members`, and what hangs on them). Leaving deletes the row. A support room he left can say something about his health.
   - **Words he corrected:** posts and private messages are overwritten when edited; the older words are in `operational.post_edits` and `operational.dm_edits`. Copy the live row, never keep the old one.
   - **Items taken back:** in every table of men's words, remove each row that the live database no longer has, and empty or mark each one it has emptied, withdrawn or marked deleted. The audit log does not list all of these (a shared goal or a message leaves no line there), so compare the databases, not the log.
   - Keep the live audit log: the restored one is older.
3. If the live database is already lost, these can't all be known, so **keep the app closed until a named person decides in writing** that it may open on that backup ⟦OPERATOR: who, while no Information Officer is named⟧ ⟦LAWYER: may it open at all, and what must be done first⟧. Men whose deletion was final are back, and so are blocks and pauses as they were that day.
   - What closing costs: `/help` still shows the numbers, but "I'm not safe" can't be received and nobody attends to a man who was waiting. So the decision has to be quick, and a person looks for men who were waiting.
   - If the audit store or a copy of it survived, look there first: `subject.deleted` holds the account in `meta.accountRef`; `subject.deletion_requested` holds it in the actor. Look also for deletions that were cancelled. Finish those deletions before opening.
   - Say to that person which kinds could not be known.
4. Do Step 1 and Step 3 again.

## If a wrong key was in place for a while
The server can't tell at once that a key is wrong: it goes on sealing new words, also "I'm not safe" with words, care messages and second factors, under it. Putting the right key back opens the older words and closes those. ⟦Proven on a test database only⟧
1. Put the right settings back on every server first, and add the wrong key (call it W) to a safe offline place. Never use its id again.
2. On every server, add a new key N under an id never used, not active: the ring you have, with N added, and the active id you have. If key 1 is your only key: `FIELD_KEYS=1:<right>,3:<N>` and `FIELD_ACTIVE_KEY_ID=1` (the server refuses two keys with no active id). If you already use a later key, keep it: for example `FIELD_KEYS=1:<right>,2:<key in use>,3:<N>`, `FIELD_ACTIVE_KEY_ID=2`. **Never leave out a key that stored words need.** Restart.
3. **Only for the tool's own process, never on a running server,** use these settings: the ring with W under the id it had, and N active, for example `CLINICAL_FIELD_KEY=<W>`, `FIELD_KEYS=1:<W>,3:<N>`, `FIELD_ACTIVE_KEY_ID=3`, `FIELD_WRITE_FORMAT=mcs2`. If W was id 1 and the server wrote the old form then, `ALLOW_LEGACY_FIELD_FORMAT` must not be `false`. If Step 0 was not done yet, this writes the new form, so you can't go back past L942 after it. A Render one-off job takes the service's settings: how to give it others is not known ⟦not tried⟧.
4. Count, then `--apply`. If W had id 1, only what W sealed is moved to N. If W had another id, the ring still holds your right keys, so what they sealed is moved to N too: that is safe, and step 6 moves it on. All other words count as `unreadable`: as `damaged` too when they are under the id W has here, and without it when they are under an id that is not in this ring, and their hashes are printed: that is expected. **Never copy those hashes into `config/field-values-lost.v0.json`.**
5. Expert questions and answers written meanwhile can't be moved (they count as `kept`). They stay closed under the right settings. Keep W offline and do not record them as lost ⟦OPERATOR⟧.
6. With the right settings and N in the ring, count again. The words of that time open now. Move them to the key in use with `--apply`; only then may N go. If Step 0 was not done yet, do it first: `--apply` refuses while the server still writes the old form.

**If a key leaked:** moving the live database does not close it. Every old backup still opens with that key. Follow `docs/runbooks/breach.md`, and delete old backups as soon as the retention rules allow. A leaked key that must stay for expert questions can still be used, by someone who can also write to the database, to forge other stored values. It can't make a sign-in token: those open under the active key only. Only a change to the expert-question rule lets the key go ⟦OPERATOR⟧.

## What this does not settle
- While older values can be read (until `ALLOW_LEGACY_FIELD_FORMAT=false`), someone who can write to the database can still copy an old value into another row. If that was done before Step 1, Step 1 ties the copy to its new row, and nothing here can show it. After a suspected break-in, staff second factors would have to be set up again, which the app can't do yet ⟦OPERATOR⟧.
- It does not rotate `SESSION_SECRET` or any other secret, and proves nothing about the host's own disk encryption.
