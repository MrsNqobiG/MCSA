# Backups and restore — operator checklist (DRAFT for operator review)

*Ledger L65. Drafted by the build on 30 Sep 2026. Sourced to `MCSA_Data-Lifecycle.docx` (`docs/converted/MCSA_Data-Lifecycle.md:219`: "Quarterly backup-restore drills — a backup that has never been restored is a hope, not a control") and the benchmark register §9 (PostgreSQL backup methods; NIST SP 800-88 for deletion). **Nothing here states what the hosting provider does** — its backup schedule, retention and point-in-time recovery must be read from its own current documentation and written in below by the operator. Nothing here is legal advice.*

## What the build can prove today (A, by script)

`tools/restore-drill.mjs` dumps the database, restores it into a **separate** scratch database, and checks that:
- every table in the six store schemas has the same row count and content fingerprint;
- the audit hash chain still verifies;
- the store walls came back: the clinical credential is refused the operational store, and the audit log keeps its protective triggers.

It then deletes the scratch copy and the dump, and writes `docs/demo/restore-drill.md`. It only reads the real database.

Run it against a **test** database first, the same way as the deploy guide's environment:

```
node tools/restore-drill.mjs
```

It needs `PG_URL_OWNER` and `PG_URL_CLINICAL`, plus `pg_dump`/`pg_restore` 16 on the PATH (or `PG_BIN`).

**What it does not prove:**
- that the production host takes backups;
- how long they are kept;
- that point-in-time recovery works;
- how long a real restore takes at real size.

Only a drill on the host itself shows those.

## The key is not in the backup — back it up separately

The clinical fields (mood, crisis text, registration numbers) are stored encrypted with `CLINICAL_FIELD_KEY` and, once a key ring is set, every key in `FIELD_KEYS`: back up all of them. A database backup holds only ciphertext.
- **Backup without the key:** the clinical records are unreadable forever.
- **Key without the backup:** nothing to read.

So:
1. The key lives in the host's secret store (docs/DEPLOY.md §3) **and** in one offline place the operator controls, such as a password manager. Never in the same place as the database backups.
2. Write down who holds it: ⟦OPERATOR: name/role⟧. The holder is a person, not an AI assistant or a chat. ⟦OPERATOR: should a second named person be able to reach it? The Data Self-Defence proposal of 7 November asks for two people (tracker S-404); you have not decided. With one holder, losing that person and the host's secrets makes every sealed value unreadable for good⟧. Before launch this is checked: `key-custody` in `config/prelaunch-gates.v0.json`.
3. Moving to a new key does not change a backup that already exists: it stays readable with the key it was made under, by whoever has that key, and unreadable without it. So keep every retired key offline until the last backup made under it is gone, and treat a leaked key as opening every old backup too. Steps, and how to restore an old backup after a key was retired: `docs/runbooks/field-key-rotation.md`.

## The host's backups — fill in from the host's documentation (OPERATOR)

| Question | Answer (with the date you checked and the page you read) |
|---|---|
| Does the database take automatic backups, and how often? | ⟦NEEDS-SOURCE: host documentation⟧ |
| How long are backups kept? | ⟦NEEDS-SOURCE⟧ |
| Is point-in-time recovery available, and to what granularity? | ⟦NEEDS-SOURCE⟧ |
| Where are backups stored? Same region (`jnb`)? In South Africa? | ⟦NEEDS-SOURCE⟧. Cross-border storage is a POPIA s72 question for the lawyer |
| Can a backup be restored to a **new** database without touching the live one? | ⟦NEEDS-SOURCE⟧ |

## Deletion and backups (LAWYER)

A man's deletion (s24) removes his rows from the live database after the grace period (`src/lib/server/rights.ts`). **Backups taken before that still contain them until those backups expire.** How long that may last, and whether it needs saying in the privacy notice, is a lawyer question. It ties to backup retention above and to retention generally (`config/retention.v0.json`, currently unsigned). If a backup is ever restored, deletions made after that backup was taken must be applied again.

## Quarterly drill (once the host's answers are filled in)

1. Restore the latest host backup into a **new** database: never the live one.
2. Run the migrations it does not have yet and set the store roles (`docs/runbooks/field-key-rotation.md`, "To restore such a backup", step 2: on the live server use the live `PG_URL_*` with only the database name changed; on a separate server create the store roles before you restore). Compare it with the live one before that step, or only after both have the same migrations.
3. Point `tools/restore-drill.mjs` at it (its `PG_URL_*` pointing at the restored copy), or compare it with the live one.
4. Record the date, the restore time and the result in the ledger.
5. Delete the restored copy.
