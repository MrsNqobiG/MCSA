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
    resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, out: stdout + stderr }));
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
    const c = new pg.Client({ connectionString: url }); await c.connect();
    const rows = (await c.query('SELECT name, sha256 FROM public.schema_migrations ORDER BY name')).rows;
    await c.end();
    expect(rows.map((r) => r.name)).toEqual(['0001_a.sql', '0002_b.sql']);
    for (const r of rows) expect(r.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('an applied migration whose file changed stops the run', async () => {
    // a NEW migration that sorts after the changed one must not be applied either (checked before anything is applied)
    const original = fs.readFileSync(path.join(dir, '0001_a.sql'), 'utf8');
    fs.writeFileSync(path.join(dir, '0001_a.sql'), 'CREATE TABLE t_a (id int, extra int);');
    fs.writeFileSync(path.join(dir, '0009_new.sql'), 'CREATE TABLE t_new (id int);');
    const r = await run({ PG_URL_OWNER: url, MIGRATIONS_DIR: dir });
    fs.writeFileSync(path.join(dir, '0001_a.sql'), original);
    fs.rmSync(path.join(dir, '0009_new.sql'));
    expect(r.code).toBe(1);
    expect(r.out).toContain('0001_a.sql was applied but its file has changed');
    const c = new pg.Client({ connectionString: url }); await c.connect();
    expect((await c.query("SELECT to_regclass('public.t_new') AS t")).rows[0].t).toBeNull();
    await c.end();
  });

  it('a migration that cannot get its table lock gives up within the lock timeout and applies nothing', async () => {
    const holder = new pg.Client({ connectionString: url }); await holder.connect();
    await holder.query('BEGIN'); await holder.query('LOCK TABLE t_a IN ACCESS SHARE MODE'); // live traffic reading t_a
    // t_c is created BEFORE the blocked ALTER, so it exists only if the runner failed to roll the whole file back
    fs.writeFileSync(path.join(dir, '0003_c.sql'), 'CREATE TABLE t_c (id int); ALTER TABLE t_a ADD COLUMN c int;');
    const t0 = Date.now();
    const r = await run({ PG_URL_OWNER: url, MIGRATIONS_DIR: dir, MIGRATE_LOCK_TIMEOUT: '500ms' });
    const ms = Date.now() - t0;
    await holder.query('ROLLBACK'); await holder.end();
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/0003_c\.sql: canceling statement due to lock timeout/);
    expect(ms).toBeLessThan(15_000);
    const c = new pg.Client({ connectionString: url }); await c.connect();
    const left = (await c.query("SELECT to_regclass('public.t_c') AS t, (SELECT count(*) FROM public.schema_migrations WHERE name = '0003_c.sql')::int AS n")).rows[0];
    await c.end();
    expect(left).toEqual({ t: null, n: 0 });
    fs.rmSync(path.join(dir, '0003_c.sql'));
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
    const r = await run({ PG_URL_OWNER: url, MIGRATIONS_DIR: dir, MIGRATE_WAIT_MS: '1000' });
    await holder.end();
    expect(r.code).toBe(1);
    expect(r.out).toContain('another migration run held the lock for over 1000 ms');
  });

  it('refuses a lock timeout of zero (which would disable it) and a wait that is not a number', async () => {
    for (const bad of [{ MIGRATE_LOCK_TIMEOUT: '0s' }, { MIGRATE_LOCK_TIMEOUT: '0ms' }, { MIGRATE_LOCK_TIMEOUT: '5m' }, { MIGRATE_WAIT_MS: '2m' }]) {
      const r = await run({ PG_URL_OWNER: url, MIGRATIONS_DIR: dir, ...bad });
      expect(r.code, JSON.stringify(bad)).toBe(1);
      expect(r.out).toMatch(/FAIL MIGRATE_(LOCK_TIMEOUT|WAIT_MS) must/);
    }
  });
});
