import { describe, it, expect } from 'vitest';
import os from 'node:os';
import path from 'node:path';
import { forTests, refuseRealDatabase } from '../tier1/test-database-only';

describe('the tests refuse a database that is not a test one', () => {
  const at = (name: string, more = {}) => () => refuseRealDatabase({ PG_URL_OWNER: `postgres://u:p@localhost:5432/${name}`, ...more });
  it.each(['mcsa', 'mcsa_demo', 'mcsa_latest', 'contest', 'testing_live', ''])('"%s": refused', (n) => expect(at(n)).toThrow('REFUSED: PG_URL_OWNER'));
  it('one of several is enough, and so is an address that cannot be read', () => {
    expect(at('mcsa_test', { PG_URL_AUDIT: 'postgres://u:p@h/mcsa' })).toThrow('PG_URL_AUDIT'); expect(at('mcsa_test', { PG_URL_AUDIT: 'nonsense' })).toThrow('PG_URL_AUDIT');
    expect(at('mcsa', { CI: '1' })).toThrow();
    const away = (name: string) => () => refuseRealDatabase({ PG_URL_OWNER: `postgres://u:p@db.example:5432/${name}`, CI: 'true' }); expect(away('mcsa'), 'CI, but not the machine\'s own').toThrow(); expect(away('mcsa_test')).not.toThrow(); expect(at('mcsa_demo', { CI: 'true' })).toThrow();
  });
  it('an address the shell leaves out is read from .env, as the code under test does: refused there too', async () => {
    const fs = await import('node:fs'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'env-')), name = 'PG_URL_MADE_UP';
    fs.writeFileSync(`${dir}/.env`, `${name}=postgres://u:p@h/mcsa_demo\n`); try { expect(() => refuseRealDatabase(forTests(dir))).toThrow(`REFUSED: ${name}`); process.env[name] = 'postgres://u:p@h/mcsa_test'; expect(() => refuseRealDatabase(forTests(dir)), 'the shell wins').not.toThrow(); }
    finally { delete process.env[name]; fs.rmSync(dir, { recursive: true }); }
    expect(fs.readFileSync('tests/tier1/test-database-only.ts', 'utf8')).toMatch(/^refuseRealDatabase\(forTests\(\)\);/m);
  });
  it('the tools that copy and drop one for planted faults follow it too', async () => {
    const { spawnSync } = await import('node:child_process'), env = { PATH: process.env.PATH, DB: 'mcsa_latest', PG_URL_OWNER: 'postgres://u:p@127.0.0.1:1/x' };
    const run = (args: string[]) => { const r = spawnSync(process.execPath, args, { env, encoding: 'utf8', timeout: 20_000 }); return [r.status, r.stderr]; };
    expect(run(['tools/mutation-worker.mjs', 'mcsa_latest', '2', 'x'])).toEqual([2, expect.stringContaining('refused')]); expect(run(['tools/mutation-run.mjs', 'lexicon', '--workers', '2'])).toEqual([2, expect.stringContaining('needs DB set to a test database')]);
  });
  it('a test one, none at all, and the one CI makes for the run: accepted', () => { for (const ok of [at('mcsa_test'), at('test'), at('mcsa_demo_evtest'), at('mcsa_mut_test_2'), at('mcsa-test'), () => refuseRealDatabase({ PG_URL_OWNER: 'postgres://u:p@127.0.0.1/mcsa', CI: 'true' }), at('mcsa', { CI: 'true' }), () => refuseRealDatabase({ PG_URL_OWNER: undefined, OTHER: 'x' })]) expect(ok).not.toThrow(); });
  it('the shell helpers that empty a database follow the same rule', async () => {
    const { execFileSync } = await import('node:child_process'), rule = (await import('node:fs')).readFileSync('scripts/dev/env.sh', 'utf8').split('\n').find((l) => l.startsWith('db_guard()'))!;
    const says = (n: string) => { try { execFileSync('bash', ['-c', `${rule}; db_guard "$1"`, 'x', n], { stdio: 'pipe' }); return true; } catch { return false; } };
    for (const n of ['mcsa', 'mcsa_demo', 'mcsa_latest', 'contest', 'testing_live', '', 'test', 'mcsa_test', 'mcsa-test', 'mcsa_mut_test_2', 'mcsa_demo_evtest']) { let ok = true; try { at(n)(); } catch { ok = false; } expect([n, says(n)]).toEqual([n, ok]); }
  });
  it('the tools that tamper with a database ask for one of three words, each on its own', async () => {
    const { isDisposable } = await import('../../tools/disposable-database.mjs'), read = (await import('node:fs')).readFileSync, ok = (n: string) => isDisposable(`postgres://u:p@h:5432/${n}`);
    for (const n of ['mcsa', 'mcsa_demo', 'mcsa_latest', 'mcsa_default', 'contest', 'testing_live', '']) expect([n, ok(n)]).toEqual([n, false]);
    for (const n of ['mcsa_fault', 'MCSA_TEST', 'test', 'mcsa-disposable-2', 'mcsa_demo_evtest']) expect([n, ok(n)]).toEqual([n, true]);
    expect([isDisposable(undefined), isDisposable('nonsense')]).toEqual([false, false]);
    const { notDisposable } = await import('../../tools/disposable-database.mjs'); expect(notDisposable({ PG_URL_OWNER: 'postgres://u:p@h/mcsa_test', PG_URL_AUDIT: 'postgres://u:p@h/mcsa', PG_URL_CHANNEL: '', OTHER: 'mcsa' })).toEqual(['PG_URL_AUDIT']);
    // each tool, run: one store's address is a real one, and it stops before it connects (nothing answers there)
    const { spawnSync } = await import('node:child_process'), names = ['OWNER', 'OPERATIONAL', 'CLINICAL', 'ANALYTICS', 'AUDIT', 'CHANNEL', 'MONITOR'], env = (real: string) => ({ PATH: process.env.PATH, ...Object.fromEntries(names.map((n) => [`PG_URL_${n}`, `postgres://u:p@127.0.0.1:1/${n === real ? 'mcsa' : 'mcsa_test'}`])) });
    for (const f of ['fault-inject', 'gameday', 'load', 'chain-cost']) for (const real of ['OWNER', 'AUDIT']) { const r = spawnSync(process.execPath, [`tools/${f}.mjs`], { env: env(real), encoding: 'utf8', timeout: 20_000 }); expect([f, real, r.status, /REFUSES/.test(r.stderr), r.stderr.includes('u:p')]).toEqual([f, real, 2, true, false]); }
    for (const f of ['fault-inject', 'gameday', 'load', 'chain-cost']) expect(read(`tools/${f}.mjs`, 'utf8')).toContain('notDisposable(process.env).length');
  });
  it('what .env.example names is a test one, so a copied file does not aim the tests at a real one', async () => {
    const lines = (await import('node:fs')).readFileSync('.env.example', 'utf8').split('\n').filter((l) => l.startsWith('PG_URL_')); expect(lines.length).toBeGreaterThan(5);
    expect(() => refuseRealDatabase(Object.fromEntries(lines.map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])))).not.toThrow();
  });
  it('the check over the demo link touches no database, so the one in .env does not stop it', async () => {
    const s = (await import('node:fs')).readFileSync('playwright.link.config.ts', 'utf8'); expect(s).not.toMatch(/^import .*playwright\.config/m); expect(s).toContain("dry ? (await import('./playwright.config')).default : undefined");
  });
  it('every run of the tests goes through it', async () => { expect((await import('node:fs')).readFileSync('vite.config.ts', 'utf8')).toContain("setupFiles: ['tests/tier1/test-database-only.ts']"); });
  it('the browser tests too, with what .env names: the server they start reads it', async () => {
    const config = (await import('node:fs')).readFileSync('playwright.config.ts', 'utf8');
    expect(config).toMatch(/^import \{ refuseRealDatabase \} from '\.\/tests\/tier1\/test-database-only'/m); expect(config).toMatch(/^refuseRealDatabase\(loadEnv\('production', process\.cwd\(\), ''\)\);/m);
  });
});
