// The parallel mutation worker (tools/mutation-worker.mjs) must refuse a database that is not a test one, and bad
// arguments, before it touches anything: it copies and drops databases by name.
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import pg from 'pg';

const run = (...a: string[]) => spawnSync('node', ['tools/mutation-worker.mjs', ...a], { encoding: 'utf8' });

describe('mutation-worker', () => {
  it('refuses a database whose name does not say test', () => {
    const r = run('mcsa_demo', '3', 'broken.txt', 'tests/unit/x.test.ts');
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/refused/);
  });
  it('refuses fewer than one slot and a run with no test files', () => {
    expect(run('mcsa_test', '0', 'broken.txt', 'tests/unit/x.test.ts').status).toBe(2);
    expect(run('mcsa_test', '3', 'broken.txt').status).toBe(2);
  });

  it('the weekly job names a test database, the same one everywhere (L789)', () => {
    const yml = fs.readFileSync('.github/workflows/mutation.yml', 'utf8');
    const db = /^ {2}DB: (\S+)/m.exec(yml)?.[1] ?? '';
    expect(db).toMatch(/test/);
    const urls = [...yml.matchAll(/PG_URL_\w+: \S+\/(\S+)/g)].map((m) => m[1]);
    expect(urls).toHaveLength(7);
    expect(new Set([...urls, /POSTGRES_DB: (\S+)/.exec(yml)?.[1]])).toEqual(new Set([db]));
  });

  // L789: on a reused database the tests' own leftovers made a test fail by itself, and every later mutant counted as caught
  it.skipIf(!process.env.PG_URL_OWNER)('gives every run a clean copy, whatever the run before left; with none to copy it says so instead of "caught"', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mutation-worker-')), broken = path.join(dir, 'broken.txt');
    const url = (db: string) => { const u = new URL(process.env.PG_URL_OWNER!); u.pathname = '/' + db; return u.toString(); };
    const db = 'w_test_' + process.pid, admin = new pg.Client({ connectionString: url('postgres') });
    const on = async (name: string, sql: string) => { const c = new pg.Client({ connectionString: url(name) }); await c.connect(); try { return (await c.query(sql)).rows; } finally { await c.end(); } };
    const go = () => spawnSync('node', [path.resolve('tools/mutation-worker.mjs'), db, '1', broken, 'tests/unit/token-diff-none.test.ts'], { encoding: 'utf8', cwd: dir, env: { ...process.env, PG_URL_OWNER: url(db) } });
    await admin.connect();
    try {
      await admin.query(`CREATE DATABASE "${db}_mwt"`);
      await on(`${db}_mwt`, 'CREATE TABLE seen (n int); INSERT INTO seen VALUES (1)');
      go();
      expect(await on(`${db}_mw0`, 'SELECT n FROM seen')).toEqual([{ n: 1 }]);
      await on(`${db}_mw0`, 'INSERT INTO seen VALUES (2)'); // what a run leaves behind
      go();
      expect(await on(`${db}_mw0`, 'SELECT n FROM seen')).toEqual([{ n: 1 }]);
      expect(fs.existsSync(broken)).toBe(false);
      await admin.query(`DROP DATABASE "${db}_mwt"`);
      expect(go().status).not.toBe(0);
      expect(fs.readFileSync(broken, 'utf8')).toContain('slot 0');
    } finally {
      for (const s of ['_mw0', '_mwt']) await admin.query(`DROP DATABASE IF EXISTS "${db}${s}" WITH (FORCE)`);
      await admin.end(); fs.rmSync(dir, { recursive: true });
    }
  }, 60_000);
});
