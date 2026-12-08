import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFile } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import pg from 'pg';

/**
 * L924 (backend audit, gap 5): the migration runner is safe with two runners, never WAITS past its lock timeout (the
 * wait only — a granted lock is held until commit), refuses bad settings, and refuses an applied migration whose file changed. Real database: a throwaway database of its own, dropped at the end; the
 * app's databases are never touched.
 */
const OWNER = process.env.PG_URL_OWNER;
if (!OWNER) console.error('TIER-1 migrate-safety SKIPPED: database not configured. Not closable on a skip.');
const DB = `mcsa_migrate_test_${process.pid}`;

const run = (env: Record<string, string>) => new Promise<{ code: number; out: string }>((resolve) => {
  execFile(process.execPath, ['tools/migrate.mjs'], { env: { ...process.env, ...env }, timeout: 60_000 }, (err, stdout, stderr) =>
    // a process killed by the 60 s timeout is -1, never mistaken for the runner's own exit 1
    resolve({ code: err ? (typeof err.code === 'number' ? err.code : -1) : 0, out: stdout + stderr }));
});

/**
 * L924e (gate): a fault proxy in front of the database, so the stop paths can be driven deterministically without any
 * test hook in the runner. Each connection is labelled by the application_name in its startup packet ('main' when
 * none). A rule can BLACKHOLE a label's client→server bytes (and refuse its new connections), or DELAY the server's
 * next reply, or the client's next message, once that message contains a given text. A blackholed label also keeps its
 * upstream open when the client closes (a partition: the server never sees the client go).
 */
type Rule = { label: string; blackhole?: boolean; refuse?: boolean; delayReplyAfter?: string; delayMsgWith?: string; dropMsgWith?: string; ms?: number };
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
function faultProxy(target: URL) {
  const rules: Rule[] = [];
  const socks = new Set<net.Socket>();
  const clients: { label: () => string; sock: net.Socket }[] = [];
  const server = net.createServer((sock) => {
    socks.add(sock);
    const up = net.connect(Number(target.port || 5432), target.hostname);
    socks.add(up);
    let label = '';
    let replyDelay = 0;
    let toServer = Promise.resolve();
    let toClient = Promise.resolve();
    const rule = () => rules.find((r) => r.label === label);
    clients.push({ label: () => label, sock });
    sock.on('error', () => {}); up.on('error', () => {});
    sock.on('data', (buf) => {
      if (!label) {
        const m = /application_name\0([^\0]*)\0/.exec(buf.toString('latin1'));
        label = m ? m[1] : 'main';
        if (rule()?.refuse) { sock.destroy(); up.destroy(); return; }
      }
      const r = rule();
      if (r?.blackhole) return;
      if (r?.dropMsgWith && buf.includes(r.dropMsgWith)) return; // that one message is lost
      if (r?.delayReplyAfter && buf.includes(r.delayReplyAfter)) replyDelay = r.ms!;
      // each direction is a queue, so a delayed chunk also holds back every chunk after it (order is kept)
      if (r?.delayMsgWith && buf.includes(r.delayMsgWith)) toServer = toServer.then(() => sleep(r.ms!));
      toServer = toServer.then(() => { if (!rule()?.blackhole) up.write(buf); });
    });
    up.on('data', (buf) => {
      if (replyDelay) { const d = replyDelay; replyDelay = 0; toClient = toClient.then(() => sleep(d)); }
      toClient = toClient.then(() => { sock.write(buf); });
    });
    sock.on('close', () => { if (!rule()?.blackhole && !cut.has(sock)) up.destroy(); });
    up.on('close', () => sock.destroy());
  });
  const cut = new Set<net.Socket>();
  const ready = new Promise<number>((r) => server.listen(0, '127.0.0.1', () => r((server.address() as net.AddressInfo).port)));
  return {
    rules,
    /** reset a label's client sockets, keeping their server side open: the client sees its connection fail, the server does not */
    cutClients(label: string) { for (const c of clients) if (c.label() === label) { cut.add(c.sock); c.sock.resetAndDestroy(); } },
    async url(db: string) { const u = new URL(target.toString()); u.hostname = '127.0.0.1'; u.port = String(await ready); u.pathname = `/${db}`; return u.toString(); },
    close: () => new Promise<void>((r) => { for (const s of socks) s.destroy(); server.close(() => r()); })
  };
}

describe.skipIf(!OWNER)('the migration runner (L924)', () => {
  let admin: pg.Client;
  let dir: string;
  let url: string;
  beforeAll(async () => {
    admin = new pg.Client({ connectionString: OWNER });
    await admin.connect();
    await admin.query(`DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${DB}`);
    const u = new URL(OWNER!); u.pathname = `/${DB}`; url = u.toString();
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mig-'));
    fs.writeFileSync(path.join(dir, '0001_a.sql'), 'SELECT pg_sleep(0.5); CREATE TABLE t_a (id int);');
    fs.writeFileSync(path.join(dir, '0002_b.sql'), 'SELECT pg_sleep(1); CREATE TABLE t_b (id int);');
  });
  afterAll(async () => {
    await admin.query(`DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`);
    await admin.end();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('two runners at once: both succeed, each migration is applied exactly once, with its fingerprint', async () => {
    const env = { PG_URL_OWNER: url, MIGRATIONS_DIR: dir };
    const [a, b] = await Promise.all([run(env), run(env)]);
    expect([a.code, b.code], a.out + b.out).toEqual([0, 0]);
    expect((a.out + b.out).match(/^ok {3}0002_b\.sql$/gm)?.length).toBe(1);
    // the runner that waited found the work done: it skipped, it did not apply again
    expect((a.out + b.out).match(/^skip 0002_b\.sql \(applied\)$/gm)?.length).toBe(1);
    const c = new pg.Client({ connectionString: url }); await c.connect();
    const rows = (await c.query('SELECT name, sha256 FROM public.schema_migrations ORDER BY name')).rows;
    await c.end();
    expect(rows.map((r) => r.name)).toEqual(['0001_a.sql', '0002_b.sql']);
    for (const r of rows) expect(r.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('an applied migration whose file changed stops the run before anything new is applied', async () => {
    // the new file sorts BEFORE the changed one, so only an up-front check (not one made in passing) keeps it out
    const original = fs.readFileSync(path.join(dir, '0001_a.sql'), 'utf8');
    fs.writeFileSync(path.join(dir, '0001_a.sql'), 'CREATE TABLE t_a (id int, extra int);');
    fs.writeFileSync(path.join(dir, '0000_new.sql'), 'CREATE TABLE t_new (id int);');
    let r: { code: number; out: string };
    try { r = await run({ PG_URL_OWNER: url, MIGRATIONS_DIR: dir }); } finally {
      fs.writeFileSync(path.join(dir, '0001_a.sql'), original);
      fs.rmSync(path.join(dir, '0000_new.sql'), { force: true });
    }
    expect(r.code, r.out).toBe(1);
    expect(r.out).toContain('0001_a.sql was applied but its file has changed');
    expect(r.out).not.toMatch(/^ok {3}0000_new\.sql$/m);
    const c = new pg.Client({ connectionString: url }); await c.connect();
    expect((await c.query("SELECT to_regclass('public.t_new') AS t")).rows[0].t).toBeNull();
    await c.end();
  });

  const blockedRun = async (env: Record<string, string>) => {
    const holder = new pg.Client({ connectionString: url }); await holder.connect();
    await holder.query('BEGIN'); await holder.query('LOCK TABLE t_a IN ACCESS SHARE MODE'); // live traffic reading t_a
    // t_c is created BEFORE the blocked ALTER, so it exists only if the runner failed to roll the whole file back
    fs.writeFileSync(path.join(dir, '0003_c.sql'), 'CREATE TABLE t_c (id int); ALTER TABLE t_a ADD COLUMN c int;');
    const t0 = Date.now();
    try {
      const r = await run({ PG_URL_OWNER: url, MIGRATIONS_DIR: dir, ...env });
      return { ...r, ms: Date.now() - t0 };
    } finally {
      await holder.query('ROLLBACK'); await holder.end();
      fs.rmSync(path.join(dir, '0003_c.sql'), { force: true });
    }
  };
  const nothingLeft = async () => {
    const c = new pg.Client({ connectionString: url }); await c.connect();
    const left = (await c.query("SELECT to_regclass('public.t_c') AS t, (SELECT count(*) FROM public.schema_migrations WHERE name = '0003_c.sql')::int AS n")).rows[0];
    await c.end();
    expect(left).toEqual({ t: null, n: 0 });
  };

  it('a migration that cannot get its table lock gives up within the lock timeout and applies nothing', async () => {
    const r = await blockedRun({ MIGRATE_LOCK_TIMEOUT: '500ms' });
    expect(r.code, r.out).toBe(1);
    expect(r.out).toMatch(/0003_c\.sql: canceling statement due to lock timeout/);
    expect(r.ms).toBeLessThan(5_000);
    await nothingLeft();
  });

  it('with no setting at all, the default lock timeout (2 s) still bounds the wait', async () => {
    const r = await blockedRun({});
    expect(r.code, r.out).toBe(1);
    expect(r.out).toMatch(/0003_c\.sql: canceling statement due to lock timeout/);
    expect(r.ms).toBeGreaterThanOrEqual(2_000);
    expect(r.ms).toBeLessThan(8_000);
    await nothingLeft();
  });

  const holdRun = async (name: string, sql: string, env: Record<string, string>) => {
    fs.writeFileSync(path.join(dir, name), sql);
    const t0 = Date.now();
    try { const r = await run({ PG_URL_OWNER: url, MIGRATIONS_DIR: dir, ...env }); return { ...r, ms: Date.now() - t0 }; } finally {
      fs.rmSync(path.join(dir, name), { force: true });
    }
  };
  const notApplied = async (name: string) => {
    const c = new pg.Client({ connectionString: url }); await c.connect();
    expect((await c.query('SELECT count(*)::int AS n FROM public.schema_migrations WHERE name = $1', [name])).rows[0].n).toBe(0);
    await c.end();
  };

  it('a one-statement hold past the budget is cut (by the watchdog or the per-statement backstop), and traffic then flows', async () => {
    const r = await holdRun('0004_d.sql', 'LOCK TABLE t_a IN ACCESS EXCLUSIVE MODE; SELECT pg_sleep(30);', { MIGRATE_TXN_TIMEOUT: '1s' });
    expect(r.code, r.out).toBe(1);
    expect(r.out).toMatch(/0004_d\.sql: canceling statement due to (user request|statement timeout)/);
    expect(r.ms).toBeLessThan(5_000);
    const c = new pg.Client({ connectionString: url }); await c.connect();
    await c.query("SET lock_timeout = '1s'");
    await c.query('INSERT INTO t_a (id) VALUES (1)'); // the lock was released with the rollback
    await c.query('DELETE FROM t_a');
    await c.end();
    await notApplied('0004_d.sql');
  });

  // L924c (re-gate blocker): since PostgreSQL 13 statement_timeout times EACH statement of a multi-statement message, so
  // many short statements could hold a lock far past it. The watchdog bounds the whole file.
  it('many short statements that together run past the budget are cancelled as one (not each timed alone)', async () => {
    const r = await holdRun('0004_e.sql', 'LOCK TABLE t_a IN ACCESS EXCLUSIVE MODE; SELECT pg_sleep(0.8); SELECT pg_sleep(0.8); SELECT pg_sleep(0.8);', { MIGRATE_TXN_TIMEOUT: '1s' });
    expect(r.code, r.out).toBe(1);
    expect(r.out).toMatch(/0004_e\.sql: canceling statement due to (user request|statement timeout) \(over the 1s budget for one migration/);
    expect(r.ms).toBeLessThan(2_500);
    await notApplied('0004_e.sql');
  });

  const lockState = async (c: pg.Client) => (await c.query(
    "SELECT l.pid, l.granted, l.mode FROM pg_locks l WHERE l.relation = 'public.t_a'::regclass AND l.locktype = 'relation'")).rows as { pid: number; granted: boolean; mode: string }[];

  // L924d (re-gate): the hold is far past 5 s, the write is sent only once the migration HOLDS its lock (polled, not
  // slept), and the write is seen WAITING — so this passes only if the budget really cut the hold
  it('with no setting, the 3 s default budget ends a long hold before an app write queued behind it gives up (roles: 5 s)', async () => {
    const app = new pg.Client({ connectionString: url }); await app.connect();
    const spy = new pg.Client({ connectionString: url }); await spy.connect();
    await app.query("SET lock_timeout = '5s'"); // the store roles' own value (L925)
    const appPid = (await app.query('SELECT pg_backend_pid() AS pid')).rows[0].pid as number;
    const running = holdRun('0004_f.sql', 'LOCK TABLE t_a IN ACCESS EXCLUSIVE MODE; SELECT pg_sleep(2.5); SELECT pg_sleep(2.5); SELECT pg_sleep(2.5); SELECT pg_sleep(2.5);', {});
    let held = false;
    for (let i = 0; i < 100 && !held; i++) { held = (await lockState(spy)).some((l) => l.granted && l.mode === 'AccessExclusiveLock'); if (!held) await new Promise((r) => setTimeout(r, 50)); }
    expect(held, 'the migration took its lock').toBe(true);
    const t0 = Date.now();
    const queued = app.query('INSERT INTO t_a (id) VALUES (2)').then(() => 'written', (e: Error) => e.message);
    let waited = false;
    for (let i = 0; i < 40 && !waited; i++) { waited = (await lockState(spy)).some((l) => l.pid === appPid && !l.granted); if (!waited) await new Promise((r) => setTimeout(r, 25)); }
    expect(waited, 'the app write really queued behind the migration').toBe(true);
    expect(await queued, 'the app write queued behind the migration still lands').toBe('written');
    const wait = Date.now() - t0;
    const r = await running;
    await app.query('DELETE FROM t_a'); await app.end(); await spy.end();
    expect(r.code, r.out).toBe(1);
    expect(r.out).toContain('over the 3s budget');
    expect(wait).toBeGreaterThan(500);
    expect(wait).toBeLessThan(5_000);
    await notApplied('0004_f.sql');
  });

  it('the watchdog fails closed: its connection killed mid-hold drops the migration at once, nothing applied', async () => {
    const owner = new pg.Client({ connectionString: url }); await owner.connect();
    const running = holdRun('0004_h.sql', 'LOCK TABLE t_a IN ACCESS EXCLUSIVE MODE; SELECT pg_sleep(2.5); SELECT pg_sleep(2.5);', {});
    let held = false;
    for (let i = 0; i < 100 && !held; i++) { held = (await lockState(owner)).some((l) => l.granted && l.mode === 'AccessExclusiveLock'); if (!held) await new Promise((r) => setTimeout(r, 50)); }
    expect(held).toBe(true);
    const t0 = Date.now();
    const killed = (await owner.query(`SELECT count(*)::int AS n FROM (SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE application_name = 'mcsa-migrate-watch' AND datname = '${DB}' AND pid <> pg_backend_pid()) x`)).rows[0].n;
    expect(killed).toBe(1);
    const r = await running;
    const after = Date.now() - t0;
    expect(r.code, r.out).toBe(1);
    expect(r.out).toContain("0004_h.sql: the watchdog's connection was lost");
    expect(r.out, 'a clean FAIL, not a crash').not.toMatch(/^\s+at /m);
    expect(after, 'dropped at once, not at the end of the file').toBeLessThan(1_500);
    await owner.query("SET lock_timeout = '1s'");
    await owner.query('INSERT INTO t_a (id) VALUES (3)'); await owner.query('DELETE FROM t_a'); // the lock is gone
    await owner.end();
    await notApplied('0004_h.sql');
  });

  // L924e (gate): the old 1 ms version of this test was satisfied by an ordinary statement cancel. Here the proxy holds
  // the INSERT's REPLY for 1.15 s with a 1 s budget: the file and the INSERT are done on the server, the dog fires while
  // the backend is idle (the server discards that cancel), the reply then arrives inside the settle wait, and only the
  // runner's own refusal to send COMMIT after the budget keeps the file out.
  it('a budget that runs out after the file has already finished still never commits (the cancel is discarded)', async () => {
    const fp = faultProxy(new URL(OWNER!));
    fp.rules.push({ label: 'main', delayReplyAfter: 'schema_migrations (name, sha256)', ms: 1150 });
    try {
      const r = await holdRun('0004_i.sql', 'CREATE TABLE t_i (id int);', { PG_URL_OWNER: await fp.url(DB), MIGRATE_TXN_TIMEOUT: '1s' });
      expect(r.code, r.out).toBe(1);
      expect(r.out).toContain('0004_i.sql: the budget ran out before the next statement: not sent (over the 1s budget');
    } finally { await fp.close(); }
    await notApplied('0004_i.sql');
    const c = new pg.Client({ connectionString: url }); await c.connect();
    expect((await c.query("SELECT to_regclass('public.t_i') AS t")).rows[0].t).toBeNull();
    await c.end();
  });

  const waitFor = async (pred: () => Promise<boolean>, ms = 5_000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { if (await pred()) return true; await new Promise((r) => setTimeout(r, 25)); }
    return false;
  };
  const holdsT_a = async (c: pg.Client) => (await lockState(c)).some((l) => l.granted && l.mode === 'AccessExclusiveLock');

  it('a watchdog that stops answering mid-hold cannot extend the hold past the stop allowance', async () => {
    const fp = faultProxy(new URL(OWNER!));
    const spy = new pg.Client({ connectionString: url }); await spy.connect();
    try {
      const running = holdRun('0004_k.sql', 'LOCK TABLE t_a IN ACCESS EXCLUSIVE MODE; SELECT pg_sleep(0.8); SELECT pg_sleep(0.8); SELECT pg_sleep(0.8); SELECT pg_sleep(0.8);', { PG_URL_OWNER: await fp.url(DB), MIGRATE_TXN_TIMEOUT: '1s' });
      expect(await waitFor(() => holdsT_a(spy)), 'the migration took its lock').toBe(true);
      const t0 = Date.now();
      fp.rules.push({ label: 'mcsa-migrate-watch', blackhole: true });
      expect(await waitFor(async () => !(await holdsT_a(spy)), 4_000), 'the lock was released').toBe(true);
      const held = Date.now() - t0;
      const r = await running;
      expect(r.code, r.out).toBe(1);
      // L924f: each statement is also cut server-side at what is left of the budget, so either that or the watchdog's
      // stop ends it; what matters is that a stalled watchdog cannot extend the hold
      expect(r.out).toMatch(/0004_k\.sql: (the watchdog could not confirm its cancel; .*COMMIT was never sent \(nothing applied\)|canceling statement due to statement timeout \(over the 1s budget)/);
      expect(held, 'budget (≤1 s from the hold) + the 1.5 s stop allowance').toBeLessThan(2_500);
    } finally { await spy.end(); await fp.close(); }
    await notApplied('0004_k.sql');
  });

  it('a cancel that never gets an answer (lost on the way) makes the runner end the backend itself', async () => {
    const fp = faultProxy(new URL(OWNER!));
    fp.rules.push({ label: 'main', delayMsgWith: 'COMMIT', ms: 2_500 }, { label: 'mcsa-migrate-watch', dropMsgWith: 'pg_cancel_backend' });
    try {
      const r = await holdRun('0004_q.sql', 'CREATE TABLE t_q (id int);', { PG_URL_OWNER: await fp.url(DB), MIGRATE_TXN_TIMEOUT: '1s' });
      expect(r.code, r.out).toBe(1);
      expect(r.out).toContain('0004_q.sql: the watchdog could not confirm its cancel while its COMMIT was in flight: OUTCOME UNKNOWN');
      expect(r.ms).toBeLessThan(2_500 + 1_000);
    } finally { await fp.close(); }
    await notApplied('0004_q.sql');
  });

  it('a budget that runs out while the INSERT is in flight and the cancel is lost: COMMIT is never sent, and the run says so', async () => {
    const fp = faultProxy(new URL(OWNER!));
    fp.rules.push({ label: 'main', delayReplyAfter: 'schema_migrations (name, sha256)', ms: 1_500 }, { label: 'mcsa-migrate-watch', dropMsgWith: 'pg_cancel_backend' });
    try {
      const r = await holdRun('0004_r.sql', 'CREATE TABLE t_r (id int);', { PG_URL_OWNER: await fp.url(DB), MIGRATE_TXN_TIMEOUT: '1s' });
      expect(r.code, r.out).toBe(1);
      expect(r.out).toContain('COMMIT was never sent (nothing applied)');
      expect(r.out).not.toContain('OUTCOME UNKNOWN');
    } finally { await fp.close(); }
    await notApplied('0004_r.sql');
  });

  it('a cancel that is discarded while COMMIT is held up ends the backend, and the run says the outcome is unknown', async () => {
    const fp = faultProxy(new URL(OWNER!));
    fp.rules.push({ label: 'main', delayMsgWith: 'COMMIT', ms: 2_500 });
    try {
      const r = await holdRun('0004_l.sql', 'CREATE TABLE t_l (id int);', { PG_URL_OWNER: await fp.url(DB), MIGRATE_TXN_TIMEOUT: '1s' });
      expect(r.code, r.out).toBe(1);
      expect(r.out).toContain('0004_l.sql: the cancel was delivered but the statement in flight did not end while its COMMIT was in flight: OUTCOME UNKNOWN');
      expect(r.ms).toBeLessThan(2_500 + 1_000);
    } finally { await fp.close(); }
    // here the backend was terminated before the delayed COMMIT reached it, so nothing was applied
    await notApplied('0004_l.sql');
    const c = new pg.Client({ connectionString: url }); await c.connect();
    expect((await c.query("SELECT to_regclass('public.t_l') AS t")).rows[0].t).toBeNull();
    await c.end();
  });

  it("the migration's OWN connection failing mid-hold ends its backend at once (the server never saw the client go)", async () => {
    const fp = faultProxy(new URL(OWNER!));
    const spy = new pg.Client({ connectionString: url }); await spy.connect();
    try {
      const running = holdRun('0004_o.sql', 'LOCK TABLE t_a IN ACCESS EXCLUSIVE MODE; SELECT pg_sleep(0.8); SELECT pg_sleep(0.8); SELECT pg_sleep(0.8); SELECT pg_sleep(0.8);', { PG_URL_OWNER: await fp.url(DB) });
      expect(await waitFor(() => holdsT_a(spy)), 'the migration took its lock').toBe(true);
      const t0 = Date.now();
      fp.cutClients('main');
      expect(await waitFor(async () => !(await holdsT_a(spy)), 4_000), 'the lock was released').toBe(true);
      expect(Date.now() - t0, 'ended by the runner, not by the 3 s budget').toBeLessThan(1_500);
      const r = await running;
      expect(r.code, r.out).toBe(1);
      expect(r.out).toContain("0004_o.sql: the migration's connection failed");
    } finally { await spy.end(); await fp.close(); }
    await notApplied('0004_o.sql');
  });

  it('a dead watchdog stops the run before a file starts: nothing applied', async () => {
    const fp = faultProxy(new URL(OWNER!));
    const holder = new pg.Client({ connectionString: url }); await holder.connect();
    await holder.query('SELECT pg_advisory_lock(4207911, 924)'); // the runner connects, then waits here
    try {
      const running = holdRun('0004_m.sql', 'CREATE TABLE t_m (id int);', { PG_URL_OWNER: await fp.url(DB) });
      expect(await waitFor(async () => (await holder.query(`SELECT count(*)::int AS n FROM pg_stat_activity WHERE application_name = 'mcsa-migrate-watch' AND datname = '${DB}'`)).rows[0].n === 1)).toBe(true);
      fp.rules.push({ label: 'mcsa-migrate-watch', blackhole: true });
      await holder.query('SELECT pg_advisory_unlock(4207911, 924)');
      const r = await running;
      expect(r.code, r.out).toBe(1);
      expect(r.out).toContain('FAIL the watchdog connection did not answer: no migration starts without it');
    } finally { await holder.end(); await fp.close(); }
    await notApplied('0004_m.sql');
  });

  it('under a partition (the runner cannot reach the server at all), the server itself ends the held transaction', async () => {
    const fp = faultProxy(new URL(OWNER!));
    const spy = new pg.Client({ connectionString: url }); await spy.connect();
    try {
      // the COMMIT, and everything after it from the runner, never arrives; its terminate cannot connect either
      fp.rules.push({ label: 'main', blackhole: false, delayMsgWith: 'COMMIT', ms: 60_000 }, { label: 'mcsa-migrate-stop', refuse: true });
      const t0 = Date.now();
      const running = holdRun('0004_n.sql', 'LOCK TABLE t_a IN ACCESS EXCLUSIVE MODE;', { PG_URL_OWNER: await fp.url(DB), MIGRATE_TXN_TIMEOUT: '1s' });
      expect(await waitFor(() => holdsT_a(spy), 3_000), 'the migration took its lock').toBe(true);
      fp.rules[0].blackhole = true; // from now on the runner's connection is cut off, and its close never reaches the server
      expect(await waitFor(async () => !(await holdsT_a(spy)), 6_000), 'the idle-in-transaction timeout released the lock').toBe(true);
      expect(Date.now() - t0, 'the 1.5 s idle timeout, not a client action').toBeLessThan(4_000);
      const r = await running;
      expect(r.code, r.out).toBe(1);
    } finally { await spy.end(); await fp.close(); }
    await notApplied('0004_n.sql');
  });

  for (const [name, sql] of [['END', 'CREATE TABLE t_g (id int); END;'], ['COMMIT AND CHAIN', 'CREATE TABLE t_g (id int);\nCOMMIT AND CHAIN;'], ['a commit after a block comment', 'CREATE TABLE t_g (id int);\n/* done */ COMMIT']] as const) {
    it(`a file carrying its own transaction control is refused: ${name}`, async () => {
      const r = await holdRun('0004_g.sql', sql, {});
      expect(r.code, r.out).toBe(1);
      expect(r.out).toContain('0004_g.sql: carries its own transaction control');
    });
  }

  for (const [name, sql] of [['SET lock_timeout = 0', 'SET lock_timeout = 0;\nLOCK TABLE t_a IN ACCESS EXCLUSIVE MODE;'], ['SET SESSION statement_timeout', "SET SESSION statement_timeout = '0';"], ['RESET ALL', 'RESET ALL;'], ['set_config', "SELECT set_config('idle_in_transaction_session_timeout', '0', true);"],
    // L928c (gate): the forms the first version missed
    ['quoted name', 'SET LOCAL "lock_timeout" = 0;'], ['E-string set_config', "SELECT set_config(E'lock_timeout', '0', true);"],
    ['pg_settings write', "UPDATE pg_settings SET setting = '0' WHERE name = 'lock_timeout';"],
    // L928d: quoted names are the same objects to PostgreSQL
    ['quoted set_config', `SELECT "set_config"('lock_timeout', '0', true);`], ['quoted pg_settings', `UPDATE ONLY pg_catalog."pg_settings" SET setting = '0' WHERE name = 'lock_timeout';`]] as const) {
    it(`L924f: a file that lifts the runner's bounds is refused: ${name}`, async () => {
      const r = await holdRun('0004_p.sql', sql, {});
      expect(r.code, r.out).toBe(1);
      expect(r.out).toContain('0004_p.sql: sets or resets lock_timeout');
      await notApplied('0004_p.sql');
    });
  }

  it('L928c: each statement runs under what is LEFT of the budget, not the whole budget again', async () => {
    // the statement records the statement_timeout it ran under; without the per-statement cut it would read '3s'
    const r = await holdRun('0004_s.sql', "SELECT pg_sleep(0.3);\nCREATE TABLE t_s AS SELECT current_setting('statement_timeout') AS v;", { MIGRATE_TXN_TIMEOUT: '3s' });
    expect(r.code, r.out).toBe(0);
    const c = new pg.Client({ connectionString: url }); await c.connect();
    const v = (await c.query('SELECT v FROM t_s')).rows[0].v as string;
    await c.query('DROP TABLE t_s'); await c.end();
    // PostgreSQL shows a whole number of seconds as '2s', so read the unit
    const m = /^(\d+)(ms|s|min)$/.exec(v);
    expect(m, `a duration: ${v}`).not.toBeNull();
    const got = Number(m![1]) * ({ ms: 1, s: 1_000, min: 60_000 } as const)[m![2] as 'ms' | 's' | 'min'];
    expect(got, 'what was left, not the whole 3 s again').toBeLessThanOrEqual(2_700);
    expect(got).toBeGreaterThan(0);
  });

  it('a DO block or a function body (BEGIN … END inside $$) is NOT mistaken for transaction control', async () => {
    const r = await holdRun('0004_j.sql', "DO $$ BEGIN PERFORM 1; END $$;\nCREATE FUNCTION f_j() RETURNS int LANGUAGE plpgsql AS $$\nBEGIN\n  RETURN 1;\nEND;\n$$;", {});
    expect(r.code, r.out).toBe(0);
    const c = new pg.Client({ connectionString: url }); await c.connect();
    await c.query("DELETE FROM public.schema_migrations WHERE name = '0004_j.sql'"); await c.query('DROP FUNCTION f_j()');
    await c.end();
  });

  it('a database migrated before L924 (no fingerprints) gets each file\'s SHA-256 recorded on the next run', async () => {
    const c = new pg.Client({ connectionString: url }); await c.connect();
    await c.query("UPDATE public.schema_migrations SET sha256 = NULL WHERE name = '0002_b.sql'");
    const r = await run({ PG_URL_OWNER: url, MIGRATIONS_DIR: dir });
    const got = (await c.query("SELECT sha256 FROM public.schema_migrations WHERE name = '0002_b.sql'")).rows[0].sha256;
    await c.end();
    expect(r.code, r.out).toBe(0);
    const { createHash } = await import('node:crypto');
    expect(got).toBe(createHash('sha256').update(fs.readFileSync(path.join(dir, '0002_b.sql'), 'utf8')).digest('hex'));
  });

  it('a second runner that waits past MIGRATE_WAIT_MS gives up with a clear error', async () => {
    const holder = new pg.Client({ connectionString: url }); await holder.connect();
    await holder.query('SELECT pg_advisory_lock(4207911, 924)');
    const t0 = Date.now();
    let r: { code: number; out: string };
    try { r = await run({ PG_URL_OWNER: url, MIGRATIONS_DIR: dir, MIGRATE_WAIT_MS: '1000' }); } finally { await holder.end(); }
    expect(Date.now() - t0).toBeGreaterThanOrEqual(1_000);
    expect(r.code).toBe(1);
    expect(r.out).toContain('another migration run held the lock for over 1000 ms');
  });

  it('refuses a timeout of zero (which disables it), one over 3499 ms, anything not digits+ms/s, and a bad wait', async () => {
    const bad: Record<string, string>[] = [
      { MIGRATE_LOCK_TIMEOUT: '0s' }, { MIGRATE_LOCK_TIMEOUT: '0ms' }, { MIGRATE_LOCK_TIMEOUT: '5m' },
      { MIGRATE_LOCK_TIMEOUT: '5s' }, { MIGRATE_LOCK_TIMEOUT: '5000ms' }, { MIGRATE_LOCK_TIMEOUT: '61s' },
      { MIGRATE_LOCK_TIMEOUT: "2s'; DROP TABLE t_a; --" }, { MIGRATE_LOCK_TIMEOUT: '1.5s' }, { MIGRATE_LOCK_TIMEOUT: '-1s' },
      { MIGRATE_LOCK_TIMEOUT: '2S' }, { MIGRATE_LOCK_TIMEOUT: '2' }, { MIGRATE_LOCK_TIMEOUT: '' },
      { MIGRATE_TXN_TIMEOUT: '0s' }, { MIGRATE_TXN_TIMEOUT: '5s' }, { MIGRATE_TXN_TIMEOUT: "1s'; SELECT 1; --" },
      // L924e: budget + the 1.5 s stop allowance must stay under the roles' 5 s lock_timeout
      { MIGRATE_TXN_TIMEOUT: '4s' }, { MIGRATE_TXN_TIMEOUT: '3500ms' }, { MIGRATE_LOCK_TIMEOUT: '4s' }, { MIGRATE_LOCK_TIMEOUT: '3500ms' },
      { MIGRATE_WAIT_MS: '2m' }, { MIGRATE_WAIT_MS: '0' }
    ];
    for (const b of bad) {
      const r = await run({ PG_URL_OWNER: url, MIGRATIONS_DIR: dir, ...b });
      expect(r.code, JSON.stringify(b)).toBe(1);
      expect(r.out).toMatch(/FAIL MIGRATE_(LOCK_TIMEOUT|TXN_TIMEOUT|WAIT_MS) must/);
    }
    const c = new pg.Client({ connectionString: url }); await c.connect();
    expect((await c.query("SELECT to_regclass('public.t_a') AS t")).rows[0].t).toBe('t_a');
    await c.end();
    // accepted values with a file actually pending, so PostgreSQL itself takes the SET LOCAL
    const ok: Record<string, string>[] = [{ MIGRATE_LOCK_TIMEOUT: '3s', MIGRATE_TXN_TIMEOUT: '3499ms' }, { MIGRATE_LOCK_TIMEOUT: '1ms' }];
    for (const [i, o] of ok.entries()) {
      fs.writeFileSync(path.join(dir, `0005_ok${i}.sql`), 'SELECT 1;');
      const r = await run({ PG_URL_OWNER: url, MIGRATIONS_DIR: dir, ...o });
      expect(r.code, JSON.stringify(o) + r.out).toBe(0);
      expect(r.out).toContain(`ok   0005_ok${i}.sql`);
    }
  });
});

// L924c/d (gate): the repo's own migrations, on a fresh database, all apply under the default limits (2 s wait, 3 s budget)
describe.skipIf(!OWNER)('the real migrations under the default limits (L924c)', () => {
  const REAL = `mcsa_migrate_real_${process.pid}`;
  it('db/migrations applies from empty with no MIGRATE_* setting', async () => {
    const admin = new pg.Client({ connectionString: OWNER }); await admin.connect();
    await admin.query(`DROP DATABASE IF EXISTS ${REAL} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${REAL}`);
    try {
      const u = new URL(OWNER!); u.pathname = `/${REAL}`;
      const r = await run({ PG_URL_OWNER: u.toString() });
      expect(r.code, r.out.slice(-1500)).toBe(0);
      const n = fs.readdirSync('db/migrations').filter((f) => f.endsWith('.sql')).length;
      expect(r.out.match(/^ok {3}/gm)?.length).toBe(n);
    } finally {
      await admin.query(`DROP DATABASE IF EXISTS ${REAL} WITH (FORCE)`); await admin.end();
    }
  }, 120_000);
});
