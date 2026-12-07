# Migrations — how they run, and how to undo one

`npm run migrate` (tools/migrate.mjs) applies `db/migrations/*.sql` in name order, each in its own transaction, as the owner role. It runs before traffic is switched (the platform's release/pre-deploy command).

## Guarantees (L924, checked by tests/tier1/migrate-safety.test.ts)
- **One runner at a time.** A session advisory lock (two-key form, apart from the app's own locks) is held for the whole run. A second runner (a rolling deploy, a retried release) waits up to `MIGRATE_WAIT_MS` (default 120 s, positive whole ms), then finds the work done. **If the first run takes longer than that, the waiter fails and the release fails: retry it.** Set `MIGRATE_WAIT_MS` above the longest migration you expect.
- **A bounded WAIT for locks, not a bounded hold.** Each migration runs with `SET LOCAL lock_timeout` (`MIGRATE_LOCK_TIMEOUT`, default `5s`; 1 ms–60 s; `0` is refused because PostgreSQL reads it as "no timeout"). A migration that cannot get its lock in time rolls back whole and fails the run. This does **not** limit how long a lock is held once granted: an `ALTER TABLE` holds its lock until that migration commits, and while it waits, later queries on the same table queue behind it — including the crisis tables (`clinical.crisis_tickets`), whose app roles give up after their own 5 s lock timeout. Keeping holds short is the author's job (rules below).
- **Applied files are frozen.** Each applied migration's SHA-256 is recorded in `schema_migrations.sha256`, and every applied file is checked **before** anything new is applied, so a changed file stops the run with the schema unchanged. Rows applied before L924 are fingerprinted from the file as it is on first sight (trust on first use: an edit made before L924 cannot be detected).

## Rules for writing one
- **Forward only.** There are no down files. To undo a migration, write a new one that reverses it, and test it like any other. Several older files (0021–0029) carry their reversal as a SQL comment; copy it into a new migration, never run it by hand.
- **Expand, then contract.** A change the running app version cannot survive is split in two releases: (1) expand — add the new column/table, nullable or defaulted, and write both; (2) contract — once no running version reads the old shape, drop it. Never rename or drop in the same release that stops using it.
- **Short holds on live tables** (above all `clinical.*`, `operational.*` tables the crisis path writes):
  - a new constraint: `ADD CONSTRAINT … NOT VALID` in one migration, `VALIDATE CONSTRAINT` in the next (validation takes a weaker lock);
  - no table rewrites on a large table (a column type change, a volatile default); add a new column and backfill instead;
  - backfills in batches, never one `UPDATE` over the whole table inside the migration;
  - `CREATE INDEX CONCURRENTLY` cannot run inside a transaction, and this runner wraps every file in one: it fails loudly. Run it by hand in a quiet window with a reviewer, then record it in a migration that uses `CREATE INDEX IF NOT EXISTS`.
- **Stores:** a migration that touches a store's grants must keep the store walls (`npm run audit:all` → store-isolation).

## Undo in an incident
1. Stop: do not edit an applied file (the runner refuses it).
2. Write `NNNN_revert_<what>.sql` reversing the change; run the Tier-1 suite; deploy.
3. If data was lost, restore per docs/runbooks/backup-restore.md.
