import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFile } from 'node:child_process';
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

  it('a migration that HOLDS its lock too long is cancelled within the budget, and traffic then flows', async () => {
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
    expect(r.out).toContain('0004_e.sql: canceling statement due to user request (over the 1s budget for one migration');
    expect(r.ms).toBeLessThan(2_500);
    await notApplied('0004_e.sql');
  });

  it('with no setting, the 4 s default budget ends the hold before an app query queued behind it gives up (roles: 5 s)', async () => {
    const app = new pg.Client({ connectionString: url }); await app.connect();
    await app.query("SET lock_timeout = '5s'"); // the store roles' own value (L925)
    const running = holdRun('0004_f.sql', 'LOCK TABLE t_a IN ACCESS EXCLUSIVE MODE; SELECT pg_sleep(1.5); SELECT pg_sleep(1.5); SELECT pg_sleep(1.5);', {});
    await new Promise((r) => setTimeout(r, 700)); // the migration holds its lock now
    const queued = app.query('INSERT INTO t_a (id) VALUES (2)').then(() => 'written', (e: Error) => e.message);
    const r = await running;
    expect(await queued, 'the app write queued behind the migration still lands').toBe('written');
    await app.query('DELETE FROM t_a'); await app.end();
    expect(r.code, r.out).toBe(1);
    expect(r.out).toContain('over the 4s budget');
    expect(r.ms).toBeGreaterThanOrEqual(4_000);
    await notApplied('0004_f.sql');
  });

  it('a file carrying its own COMMIT is refused; the failed run released its lock, so a retry starts at once', async () => {
    const r = await holdRun('0004_g.sql', 'CREATE TABLE t_g (id int);\nCOMMIT;\nALTER TABLE t_a ADD COLUMN g int;', {});
    expect(r.code, r.out).toBe(1);
    expect(r.out).toContain('0004_g.sql: carries its own BEGIN/COMMIT/ROLLBACK');
    const t0 = Date.now();
    const again = await run({ PG_URL_OWNER: url, MIGRATIONS_DIR: dir, MIGRATE_WAIT_MS: '1000' });
    expect(again.code, again.out).toBe(0);
    expect(Date.now() - t0).toBeLessThan(3_000);
    const c = new pg.Client({ connectionString: url }); await c.connect();
    expect((await c.query("SELECT to_regclass('public.t_g') AS t")).rows[0].t).toBeNull();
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

  it('refuses a timeout of zero (which disables it), one of 5 s or more, anything not digits+ms/s, and a bad wait', async () => {
    const bad: Record<string, string>[] = [
      { MIGRATE_LOCK_TIMEOUT: '0s' }, { MIGRATE_LOCK_TIMEOUT: '0ms' }, { MIGRATE_LOCK_TIMEOUT: '5m' },
      { MIGRATE_LOCK_TIMEOUT: '5s' }, { MIGRATE_LOCK_TIMEOUT: '5000ms' }, { MIGRATE_LOCK_TIMEOUT: '61s' },
      { MIGRATE_LOCK_TIMEOUT: "2s'; DROP TABLE t_a; --" }, { MIGRATE_LOCK_TIMEOUT: '1.5s' }, { MIGRATE_LOCK_TIMEOUT: '-1s' },
      { MIGRATE_LOCK_TIMEOUT: '2S' }, { MIGRATE_LOCK_TIMEOUT: '2' }, { MIGRATE_LOCK_TIMEOUT: '' },
      { MIGRATE_TXN_TIMEOUT: '0s' }, { MIGRATE_TXN_TIMEOUT: '5s' }, { MIGRATE_TXN_TIMEOUT: "1s'; SELECT 1; --" },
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
    const ok: Record<string, string>[] = [{ MIGRATE_LOCK_TIMEOUT: '4s', MIGRATE_TXN_TIMEOUT: '4999ms' }, { MIGRATE_LOCK_TIMEOUT: '1ms' }];
    for (const [i, o] of ok.entries()) {
      fs.writeFileSync(path.join(dir, `0005_ok${i}.sql`), 'SELECT 1;');
      const r = await run({ PG_URL_OWNER: url, MIGRATIONS_DIR: dir, ...o });
      expect(r.code, JSON.stringify(o) + r.out).toBe(0);
      expect(r.out).toContain(`ok   0005_ok${i}.sql`);
    }
  });
});

// L924c (gate): the repo's own migrations, on a fresh database, all apply under the default limits (2 s wait, 4 s budget)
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
