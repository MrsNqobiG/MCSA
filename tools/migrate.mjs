#!/usr/bin/env node
/**
 * migrate.mjs — tiny, transparent migration runner (kept dependency-free on purpose:
 * migrations here express CREATE ROLE / GRANT, which ORM-style runners fight).
 * Applies db/migrations/*.sql in name order, each in its own transaction, tracked in
 * public.schema_migrations. Connects as the owner (PG_URL_OWNER).
 *
 * L924 (backend audit, gap 5): safe with more than one runner and next to live traffic.
 *  - One runner at a time: a session advisory lock is held for the whole run; a second runner waits (up to
 *    MIGRATE_WAIT_MS), then finds the work done — or, if the first runs longer than that, FAILS (retry the release).
 *  - Bounded waits AND holds: each migration's whole transaction (lock waits and lock holds, every statement in the file)
 *    gets MIGRATE_TXN_TIMEOUT of wall clock (default 3s), enforced by a watchdog on a second connection that cancels the
 *    migration's backend. statement_timeout is NOT enough on its own: since PostgreSQL 13 it applies to each statement of
 *    a multi-statement message separately (L924c, measured: 3 × 0.8 s ran 2.4 s under a 1 s timeout). Each lock wait is
 *    also cut at MIGRATE_LOCK_TIMEOUT (default 2s). The budget plus a 1 s allowance for the cancel itself stays under the
 *    store roles' own 5 s lock_timeout (L925), so app queries queued behind a migration are not the ones that lose. The
 *    watchdog fails closed (L924d): if it is gone, or cannot confirm its cancel, the migration's connection is dropped and
 *    the server rolls the file back. A file that times out rolls back whole and fails the
 *    run. A file may not carry its own transaction control (it would end the bounded transaction early;
 *    tools/sql-scan.mjs). A legitimately long
 *    change is run by hand with a reviewer (docs/runbooks/migrations.md); scripts/audit/migration-lint.mjs flags the
 *    long-hold patterns.
 *  - An applied migration may not change: its SHA-256 is recorded, and every applied file is checked BEFORE anything new
 *    is applied, so a changed file stops the run with nothing half-advanced. Rows applied before L924 are fingerprinted
 *    from the file as it is on first sight (trust on first use: an edit made before L924 cannot be detected).
 *  - Rollback is forward-only by design: a new migration undoes an old one (docs/runbooks/migrations.md).
 * MIGRATIONS_DIR overrides db/migrations (tests only).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import pg from 'pg';
import { statements, txnControl } from './sql-scan.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const dir = process.env.MIGRATIONS_DIR || path.join(ROOT, 'db', 'migrations');
const url = process.env.PG_URL_OWNER;
if (!url) {
  console.error('PG_URL_OWNER not set — cannot migrate.');
  process.exit(1);
}
// the TWO-key advisory form: a separate keyspace from the single-key hashtext() locks the app takes (run-once jobs,
// the audit chain), so no app lock can ever collide with the migration runner's
const LOCK_KEYS = [4207911, 924];
const WAIT_RAW = process.env.MIGRATE_WAIT_MS ?? '120000';
// L924b/c: both limits sit BELOW the store roles' own 5 s lock_timeout (tools/provision-db.mjs, L925). A zero means
// "no limit" in PostgreSQL: refused. Only digits and ms/s pass, so nothing else can reach the SET statement.
const ms = (v) => (/^[1-9]\d*(ms|s)$/.test(v) ? (v.endsWith('ms') ? parseInt(v, 10) : parseInt(v, 10) * 1000) : NaN);
const LOCK_TIMEOUT = process.env.MIGRATE_LOCK_TIMEOUT ?? '2s';
const TXN_TIMEOUT = process.env.MIGRATE_TXN_TIMEOUT ?? '3s';
// L924d: the locks drop only after the budget AND the cancel's own round trip; this allowance is reserved for that, so
// budget + allowance stays under the store roles' 5 s lock_timeout (L925). A cancel not confirmed within it drops the
// migration's connection instead, which makes the server roll the file back.
const CANCEL_ALLOWANCE_MS = 1000;
const ROLE_LOCK_TIMEOUT_MS = 5000; // tools/provision-db.mjs ROLE_TIMEOUTS.lock_timeout
for (const [name, v] of [['MIGRATE_LOCK_TIMEOUT', LOCK_TIMEOUT], ['MIGRATE_TXN_TIMEOUT', TXN_TIMEOUT]]) {
  if (!(ms(v) > 0 && ms(v) + CANCEL_ALLOWANCE_MS < ROLE_LOCK_TIMEOUT_MS)) { console.error(`FAIL ${name} must be 1ms–3999ms, written like 2s or 500ms (0 would disable it; with the 1 s cancel allowance, 4 s or more would outlast the app's own 5 s lock timeout)`); process.exit(1); }
}
const TXN_MS = ms(TXN_TIMEOUT);
if (!/^[1-9]\d*$/.test(WAIT_RAW)) { console.error('FAIL MIGRATE_WAIT_MS must be a positive whole number of milliseconds'); process.exit(1); }
const WAIT_MS = Number(WAIT_RAW);
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const within = (p, limit, what) => {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(what)), limit); })]).finally(() => clearTimeout(t));
};

const client = new pg.Client({ connectionString: url });
// the watchdog's own connection: pg_cancel_backend on a backend of the same role needs no superuser
const watch = new pg.Client({ connectionString: url, application_name: 'mcsa-migrate-watch' });
// L924d: either connection failing is heard (never an uncaught 'error'), and a lost watchdog fails CLOSED: the
// migration's connection is dropped at once, so the server rolls back whatever it was doing
let dropped = '';
// a dropped socket alone is not enough: a backend busy in a statement does not notice its client is gone until the
// statement ends (measured, L924d), so the backend is also TERMINATED from a fresh connection, and the session asks the
// server to check for a vanished client every 500 ms (client_connection_check_interval, PostgreSQL 14+) as a backstop
let stopping;
const hardStop = (why) => {
  dropped ||= why;
  client.connection?.stream?.destroy();
  stopping ??= (async () => {
    const fresh = new pg.Client({ connectionString: url, application_name: 'mcsa-migrate-stop' });
    fresh.on('error', () => {});
    try { await within(fresh.connect().then(() => fresh.query('SELECT pg_terminate_backend($1)', [pid])), CANCEL_ALLOWANCE_MS, 'no answer'); } catch { /* the check interval still ends it */ }
    await within(fresh.end(), 500, 'end').catch(() => {});
  })();
  return stopping;
};
client.on('error', (e) => { dropped ||= `the migration's connection failed (${e.code ?? e.message})`; });
watch.on('error', (e) => hardStop(`the watchdog's connection was lost (${e.code ?? e.message})`));
await client.connect();
await watch.connect();
const pid = (await client.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
await client.query("SET client_connection_check_interval = '500ms'").catch(() => {}); // PostgreSQL 14+ only
let code = 0;
try {
  const deadline = Date.now() + WAIT_MS;
  while (!(await client.query('SELECT pg_try_advisory_lock($1, $2) AS ok', LOCK_KEYS)).rows[0].ok) {
    if (Date.now() > deadline) throw new Error(`another migration run held the lock for over ${WAIT_MS} ms`);
    await new Promise((r) => setTimeout(r, 500));
  }
  await client.query(`CREATE TABLE IF NOT EXISTS public.schema_migrations (
    name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
  await client.query('ALTER TABLE public.schema_migrations ADD COLUMN IF NOT EXISTS sha256 text');
  const applied = new Map((await client.query('SELECT name, sha256 FROM public.schema_migrations')).rows.map((r) => [r.name, r.sha256]));
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  const text = new Map(files.map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
  // every applied file is checked first: a changed one stops the run before anything new is applied
  const changed = files.filter((f) => applied.has(f) && applied.get(f) !== null && applied.get(f) !== sha(text.get(f)));
  if (changed.length) throw new Error(`${changed.join(', ')} was applied but its file has changed since — fix forward with a new migration`);
  for (const f of files) {
    const sql = text.get(f);
    if (applied.has(f)) {
      if (applied.get(f) === null) {
        await client.query('UPDATE public.schema_migrations SET sha256 = $2 WHERE name = $1', [f, sha(sql)]);
        console.log(`skip ${f} (applied; fingerprint recorded)`);
      } else console.log(`skip ${f} (applied)`);
      continue;
    }
    // L924d: the same scanner as the lint (comments, strings and $$ bodies skipped), so a DO block's BEGIN … END is not
    // mistaken for transaction control, and END; / COMMIT AND CHAIN / a commit after a block comment are not missed
    if (statements(sql).some((st) => txnControl(st.code))) throw new Error(`${f}: carries its own transaction control (BEGIN/COMMIT/END/ROLLBACK/SAVEPOINT/…); the runner wraps every file in one bounded transaction`);
    // the watchdog must answer before a file starts: a dead one would leave the hold unbounded
    await within(watch.query('SELECT 1'), CANCEL_ALLOWANCE_MS, 'the watchdog connection did not answer: no migration starts without it');
    // armed for the whole transaction, wait and hold: once it fires, this file NEVER commits
    let fired = false;
    let cancelled = Promise.resolve();
    await client.query('BEGIN');
    const dog = setTimeout(() => {
      fired = true;
      cancelled = within(watch.query('SELECT pg_cancel_backend($1) AS ok', [pid]), CANCEL_ALLOWANCE_MS / 2, 'no answer')
        .then((r) => { if (r.rows[0].ok !== true) throw new Error('not confirmed'); })
        .catch(() => hardStop('the watchdog could not confirm its cancel'));
    }, TXN_MS);
    try {
      await client.query(`SET LOCAL lock_timeout = '${LOCK_TIMEOUT}'`);
      await client.query(`SET LOCAL statement_timeout = '${TXN_TIMEOUT}'`); // per statement only (PostgreSQL 13+): a backstop
      await client.query(sql);
      await client.query('INSERT INTO public.schema_migrations (name, sha256) VALUES ($1, $2)', [f, sha(sql)]);
      clearTimeout(dog);
      await cancelled; // a cancel already sent lands now, never on a later statement
      if (fired || dropped) throw new Error('canceling statement due to user request');
      await client.query('COMMIT');
      console.log(`ok   ${f}`);
    } catch (e) {
      clearTimeout(dog);
      await cancelled;
      if (dropped) { await stopping; throw new Error(`${f}: ${dropped}; its connection was dropped and its backend ended, so the server rolled the file back (nothing applied)`); }
      await client.query('ROLLBACK').catch(() => {}); // a dead connection must not hide the migration's own error
      const over = fired ? ` (over the ${TXN_TIMEOUT} budget for one migration, waits and holds together: cancelled, nothing applied)` : '';
      throw new Error(`${f}: ${e.message}${over}`);
    }
  }
  for (const name of applied.keys()) if (!files.includes(name)) console.log(`note ${name} is applied but its file is gone`);
  console.log('migrations complete');
} catch (e) {
  console.error(`FAIL ${e.message}`);
  code = 1;
} finally {
  await within(watch.end(), 1000, 'end').catch(() => {});
  await within(client.end(), 1000, 'end').catch(() => {}); // ends the session, which releases the advisory lock
}
process.exit(code);
