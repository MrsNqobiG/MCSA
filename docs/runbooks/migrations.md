# Migrations — how they run, and how to undo one

`npm run migrate` (tools/migrate.mjs) applies `db/migrations/*.sql` in name order, each in its own transaction, as the owner role. It runs before traffic is switched (the platform's release/pre-deploy command).

## Guarantees (L924–L924d, checked by tests/tier1/migrate-safety.test.ts and tests/unit/migration-lint.test.ts)
- **One runner at a time.** A session advisory lock (two-key form, apart from the app's own locks) is held for the whole run. A second runner (a rolling deploy, a retried release) waits up to `MIGRATE_WAIT_MS` (default 120 s, positive whole ms), then finds the work done. **If the first run takes longer than that, the waiter fails and the release fails: retry it.** Set `MIGRATE_WAIT_MS` above the longest migration you expect.
- **A bounded wait AND a bounded hold (L924b–d).** Each migration's whole transaction — every lock wait and every lock hold, all statements in the file together — gets `MIGRATE_TXN_TIMEOUT` of wall clock (default `3s`). A watchdog on a second connection cancels the migration's backend when it runs out; the file then rolls back whole, nothing is recorded, and the run fails. Each single lock wait is also cut at `MIGRATE_LOCK_TIMEOUT` (default `2s`). `statement_timeout` alone would **not** do this: since PostgreSQL 13 it times each statement of a multi-statement file separately (measured here: three 0.8 s statements ran 2.4 s under a 1 s timeout), so it is set only as a per-statement backstop. Both limits must be 1 ms–3999 ms, digits then `ms` or `s`: `0` is refused (PostgreSQL reads it as "no limit"), and 4 s or more is refused, because the locks drop only after the budget **and** the cancel's own round trip (1 s is reserved for it), and the store roles' own `lock_timeout` is 5 s (L925, tools/provision-db.mjs): an app query queued behind a migration must outlast it. While a migration waits or holds, later queries on the same table still queue behind it for up to about 4 s — including the crisis tables.
- **The watchdog fails closed (L924d).** It must answer before each file starts. If its connection is lost, or it cannot confirm its cancel within 0.5 s, the migration's connection is dropped and its backend is terminated from a fresh connection (a busy backend does not notice a dropped client by itself; `client_connection_check_interval = 500ms` is set too, PostgreSQL 14+), so the server rolls the file back. The run then fails with the reason.
- **No transaction control in a file.** A top-level `BEGIN`, `COMMIT` (`AND CHAIN` too), `END`, `ROLLBACK`, `ABORT`, `SAVEPOINT`, `RELEASE`, `START TRANSACTION` or `PREPARE TRANSACTION` would end the bounded transaction early: the runner refuses the file, using the same scanner as the lint (`tools/sql-scan.mjs`), so `BEGIN … END` inside a `DO` block or function body is fine.
- **Long-hold patterns are linted.** `scripts/audit/migration-lint.mjs` (in `npm run audit:all`) scans every migration not in `scripts/audit/migration-lint.baseline.json` (the 42 that existed when it was written) and fails these rule ids: `type-change`, `index` (plain or CONCURRENTLY), `constraint-validate` (FK/CHECK without `NOT VALID`, per clause), `constraint-index` (PRIMARY KEY/UNIQUE/EXCLUDE without `USING INDEX`), `set-not-null`, `rewrite-default` (volatile default, serial, identity, `GENERATED … STORED`; `now()` is allowed), `whole-table-write` (UPDATE/DELETE with no top-level WHERE), `heavy-lock` (TRUNCATE, LOCK, VACUUM, CLUSTER, REINDEX) and `txn-control` (never excusable). A reviewed exception covers one statement and the rules it names, as a `--` line directly above it: `-- migration-lint: reviewed[index] — <reason of 20+ characters>` (for example, an index on a table created in the same file). The lint does not read inside `$$` bodies (DO blocks), and `WHERE true` still counts as a WHERE: it catches what it scans for, not every long hold. Never add a file to the baseline list to get past it.
- **Applied files are frozen.** Each applied migration's SHA-256 is recorded in `schema_migrations.sha256`, and every applied file is checked **before** anything new is applied, so a changed file stops the run with the schema unchanged. Rows applied before L924 are fingerprinted from the file as it is on first sight (trust on first use: an edit made before L924 cannot be detected).

## Rules for writing one
- **Forward only.** There are no down files. To undo a migration, write a new one that reverses it, and test it like any other. Several older files (0021–0029) carry their reversal as a SQL comment; copy it into a new migration, never run it by hand.
- **Expand, then contract.** A change the running app version cannot survive is split in two releases: (1) expand — add the new column/table, nullable or defaulted, and write both; (2) contract — once no running version reads the old shape, drop it. Never rename or drop in the same release that stops using it.
- **Short holds on live tables** (above all `clinical.*`, `operational.*` tables the crisis path writes):
  - a new constraint: `ADD CONSTRAINT … NOT VALID` in one migration, `VALIDATE CONSTRAINT` in the next (validation takes a weaker lock);
  - no table rewrites on a large table (a column type change, a volatile default); add a new column and backfill instead;
  - backfills in batches, never one `UPDATE` over the whole table inside the migration;
  - `CREATE INDEX CONCURRENTLY` cannot run inside a transaction, and this runner wraps every file in one: it fails loudly. Run it by hand in a quiet window with a reviewer, then record it in a migration that asserts the index exists **and is valid** (a failed concurrent build leaves an INVALID index behind, which `CREATE INDEX IF NOT EXISTS` would silently accept):
    ```sql
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
                     WHERE c.relname = 'member_handle_ix' AND i.indisvalid) THEN
        RAISE EXCEPTION 'member_handle_ix missing or invalid: build it CONCURRENTLY by hand first (runbook)';
      END IF;
    END $$;
    ```
- **A change that cannot fit in 3 s** (a large backfill, a validation, an index) is run by hand, never by raising the limits:
  1. Split it so each piece is short (batches of a few thousand rows; `NOT VALID` then `VALIDATE`; `CONCURRENTLY` for indexes) and run the pieces by hand, as the owner, in a quiet window, with a reviewer watching `pg_stat_activity` and `pg_locks`.
  2. Then commit a migration that **asserts** the result instead of doing the work (the `DO` block above for an index; `SELECT … WHERE NOT (condition)` raising an exception for a backfill or constraint). It runs in milliseconds under the runner, and fails loudly if the hand step was skipped.
  3. Never insert a row into `schema_migrations` by hand: the asserting migration is the record, with its fingerprint.
- **Stores:** a migration that touches a store's grants must keep the store walls (`npm run audit:all` → store-isolation).

## Undo in an incident
1. Stop: do not edit an applied file (the runner refuses it).
2. Write `NNNN_revert_<what>.sql` reversing the change; run the Tier-1 suite; deploy.
3. If data was lost, restore per docs/runbooks/backup-restore.md.
