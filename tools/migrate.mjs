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
 *    also cut at MIGRATE_LOCK_TIMEOUT (default 2s). The budget plus a 1.5 s allowance for the stop itself (cancel 0.3 s,
 *    see the statement end 0.3 s, else terminate 0.6 s) stays under the store roles' own 5 s lock_timeout (L925), so app
 *    queries queued behind a migration are not the ones that lose. The watchdog fails closed (L924d/e): if it is gone,
 *    cannot confirm its cancel, or the cancelled statement does not end, the migration's connection is dropped, its
 *    backend terminated, and the server rolls the file back. That bound needs the client to reach the server: under a
 *    network partition the server-side bounds are statement_timeout per statement and idle_in_transaction_session_timeout
 *    (1.5 s) once the file stops sending, so a many-statement file can then hold past 5 s. A file that times out rolls back whole and fails the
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
import { statements, txnControl, boundsReset } from './sql-scan.mjs';
import { ROLE_TIMEOUTS } from './role-timeouts.mjs';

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
// L924e (gate): the locks drop only after the budget AND the stop itself. The stop is three bounded steps, each cut by its
// own timer: the cancel is confirmed (CANCEL_WAIT_MS), the statement it hit is seen to end (SETTLE_WAIT_MS), and if either
// fails the backend is ended from a fresh connection (TERMINATE_WAIT_MS). Their sum (1.2 s) plus timer slack is the
// allowance, and budget + allowance stays under the store roles' lock_timeout (L925, read from tools/role-timeouts.mjs).
const CANCEL_WAIT_MS = 300;
const SETTLE_WAIT_MS = 300;
const TERMINATE_WAIT_MS = 600;
const CANCEL_ALLOWANCE_MS = 1500;
const ROLE_LOCK_TIMEOUT_MS = ms(ROLE_TIMEOUTS.lock_timeout);
const MAX_BUDGET_MS = ROLE_LOCK_TIMEOUT_MS - CANCEL_ALLOWANCE_MS - 1;
if (!(CANCEL_WAIT_MS + SETTLE_WAIT_MS + TERMINATE_WAIT_MS < CANCEL_ALLOWANCE_MS && MAX_BUDGET_MS > 0)) { console.error('FAIL the stop allowance does not fit under the roles\' lock_timeout'); process.exit(1); }
for (const [name, v] of [['MIGRATE_LOCK_TIMEOUT', LOCK_TIMEOUT], ['MIGRATE_TXN_TIMEOUT', TXN_TIMEOUT]]) {
  if (!(ms(v) > 0 && ms(v) <= MAX_BUDGET_MS)) { console.error(`FAIL ${name} must be 1ms–${MAX_BUDGET_MS}ms, written like 2s or 500ms (0 would disable it; with the ${CANCEL_ALLOWANCE_MS} ms stop allowance, more would outlast the app's own ${ROLE_TIMEOUTS.lock_timeout} lock timeout)`); process.exit(1); }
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
// server to check for a vanished client every 500 ms (client_connection_check_interval, PostgreSQL 14+) as a backstop.
// L924e: under a network partition neither reaches the server; each file's transaction then carries
// idle_in_transaction_session_timeout, so the server itself ends a transaction left waiting for its next message.
let stopping;
let ended = false;
let pid = null;
const hardStop = (why) => {
  dropped ||= why;
  client.connection?.stream?.destroy();
  stopping ??= (async () => {
    const fresh = new pg.Client({ connectionString: url, application_name: 'mcsa-migrate-stop' });
    fresh.on('error', () => {});
    try {
      const r = await within(fresh.connect().then(() => fresh.query('SELECT pg_terminate_backend($1) AS ok', [pid])), TERMINATE_WAIT_MS, 'no answer');
      ended = r.rows[0].ok === true;
    } catch { /* the check interval or the idle timeout still ends it */ }
    within(fresh.end(), 300, 'end').catch(() => {});
  })();
  return stopping;
};
// L924e (gate): the migration's OWN connection failing is a hard stop too (its backend may still hold the locks)
client.on('error', (e) => hardStop(`the migration's connection failed (${e.code ?? e.message})`));
watch.on('error', (e) => hardStop(`the watchdog's connection was lost (${e.code ?? e.message})`));
await client.connect();
await watch.connect();
pid = (await client.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
await client.query("SET client_connection_check_interval = '500ms'").catch(() => {}); // PostgreSQL 14+ only
// L924e: once the budget has run out (or the connection is gone), no further statement is SENT for that file
let fired = false;
let current = Promise.resolve();
const STOPPED = 'the budget ran out before the next statement: not sent';
const q = (text, params) => {
  if (fired || dropped) return Promise.reject(new Error(dropped || STOPPED));
  current = client.query(text, params);
  return current;
};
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
    const stmts = statements(sql);
    // L924f (gate): a file that lifts the runner's own bounds would run unbounded: refused like transaction control
    if (stmts.some((st) => boundsReset(st.code))) throw new Error(`${f}: sets or resets lock_timeout / statement_timeout / idle_in_transaction_session_timeout / transaction_timeout (or RESET ALL, set_config(), a pg_settings write); the runner owns those bounds`);
    if (stmts.some((st) => txnControl(st.code))) throw new Error(`${f}: carries its own transaction control (BEGIN/COMMIT/END/ROLLBACK/SAVEPOINT/…, or a BEGIN ATOMIC body: write the function with a $$ body); the runner wraps every file in one bounded transaction`);
    // the watchdog must answer before a file starts: a dead one would leave the hold unbounded
    await within(watch.query('SELECT 1'), CANCEL_ALLOWANCE_MS, 'the watchdog connection did not answer: no migration starts without it');
    // armed for the whole transaction, BEGIN to COMMIT: once it fires, no further statement of this file is sent
    fired = false;
    let committing = false;
    let cancelled = Promise.resolve();
    const deadlineAt = Date.now() + TXN_MS;
    const dog = setTimeout(() => {
      fired = true;
      cancelled = (async () => {
        try {
          const r = await within(watch.query('SELECT pg_cancel_backend($1) AS ok', [pid]), CANCEL_WAIT_MS, 'no answer');
          if (r.rows[0].ok !== true) throw new Error('not confirmed');
        } catch { return hardStop('the watchdog could not confirm its cancel'); }
        // a cancel that reaches the backend between two messages is discarded by the server: "confirmed" only means
        // delivered, so the statement in flight must also be seen to END
        try { await within(current.then(() => {}, () => {}), SETTLE_WAIT_MS, 'no end'); } catch { return hardStop('the cancel was delivered but the statement in flight did not end'); }
      })();
    }, TXN_MS);
    try {
      // one message: the transaction and its bounds start together. idle_in_transaction_session_timeout is the
      // server-side backstop when the client cannot reach the server at all (L924e)
      await q(`BEGIN; SET LOCAL lock_timeout = '${LOCK_TIMEOUT}'; SET LOCAL statement_timeout = '${TXN_TIMEOUT}'; SET LOCAL idle_in_transaction_session_timeout = '${CANCEL_ALLOWANCE_MS}ms'`);
      // L924f (gate): one statement per message, each cut at what is LEFT of the budget. Under a partition the server
      // then finishes at most the statement it has, within the budget, and the idle timeout ends the rest
      for (const st of stmts) await q(`SET LOCAL statement_timeout = '${Math.max(1, deadlineAt - Date.now())}ms'; ${st.code}`);
      await q('INSERT INTO public.schema_migrations (name, sha256) VALUES ($1, $2)', [f, sha(sql)]);
      // q() refuses COMMIT once the dog has fired: a file over its budget never commits. `committing` is set only once
      // COMMIT is really sent (L924f), so "outcome unknown" is never said of a COMMIT that never left
      const commit = q('COMMIT');
      committing = !(fired || dropped);
      await commit;
      committing = false;
      clearTimeout(dog);
      await cancelled;
      console.log(`ok   ${f}`);
      if (fired) console.log(`note ${f}: its budget ran out while COMMIT was in flight; the server committed it`);
    } catch (e) {
      clearTimeout(dog);
      await cancelled;
      if (dropped) {
        await stopping;
        if (committing) throw new Error(`${f}: ${dropped} while its COMMIT was in flight: OUTCOME UNKNOWN — check public.schema_migrations for ${f} before retrying`);
        const how = ended ? 'its backend was ended' : 'the server ends its backend once it sees the client gone or the transaction idle';
        throw new Error(`${f}: ${dropped}; its connection was dropped and ${how}; COMMIT was never sent (nothing applied)`);
      }
      await client.query('ROLLBACK').catch(() => {}); // a dead connection must not hide the migration's own error
      // a statement cut at what was left of the budget is the budget running out too (L924f)
      const over = fired || /statement timeout/.test(e.message) ? ` (over the ${TXN_TIMEOUT} budget for one migration, waits and holds together: cancelled, nothing applied)` : '';
      throw new Error(`${f}: ${e.message}${over}`);
    }
    if (dropped) throw new Error(`${f} was committed, then ${dropped}; the run stops`);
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
