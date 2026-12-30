import { describe, it, expect } from 'vitest';
import { refuseRealDatabase } from '../tier1/test-database-only';

describe('the tests refuse a database that is not a test one', () => {
  const at = (name: string, more = {}) => () => refuseRealDatabase({ PG_URL_OWNER: `postgres://u:p@localhost:5432/${name}`, ...more });
  it.each(['mcsa', 'mcsa_demo', 'mcsa_latest', 'contest', 'testing_live', ''])('"%s": refused', (n) => expect(at(n)).toThrow('REFUSED: PG_URL_OWNER'));
  it('one of several is enough, and so is an address that cannot be read', () => {
    expect(at('mcsa_test', { PG_URL_AUDIT: 'postgres://u:p@h/mcsa' })).toThrow('PG_URL_AUDIT'); expect(at('mcsa_test', { PG_URL_AUDIT: 'nonsense' })).toThrow('PG_URL_AUDIT');
    expect(at('mcsa', { CI: '1' })).toThrow();
    const away = (name: string) => () => refuseRealDatabase({ PG_URL_OWNER: `postgres://u:p@db.example:5432/${name}`, CI: 'true' }); expect(away('mcsa'), 'CI, but not the machine\'s own').toThrow(); expect(away('mcsa_test')).not.toThrow(); expect(at('mcsa_demo', { CI: 'true' })).toThrow();
  });
  it('a test one, none at all, and the one CI makes for the run: accepted', () => { for (const ok of [at('mcsa_test'), at('test'), at('mcsa_demo_evtest'), at('mcsa_mut_test_2'), at('mcsa-test'), () => refuseRealDatabase({ PG_URL_OWNER: 'postgres://u:p@127.0.0.1/mcsa', CI: 'true' }), at('mcsa', { CI: 'true' }), () => refuseRealDatabase({ PG_URL_OWNER: undefined, OTHER: 'x' })]) expect(ok).not.toThrow(); });
  it('the shell helpers that empty a database follow the same rule', async () => {
    const { execFileSync } = await import('node:child_process'), rule = (await import('node:fs')).readFileSync('scripts/dev/env.sh', 'utf8').split('\n').find((l) => l.startsWith('db_guard()'))!;
    const says = (n: string) => { try { execFileSync('bash', ['-c', `${rule}; db_guard "$1"`, 'x', n], { stdio: 'pipe' }); return true; } catch { return false; } };
    for (const n of ['mcsa', 'mcsa_demo', 'mcsa_latest', 'contest', 'testing_live', '', 'test', 'mcsa_test', 'mcsa-test', 'mcsa_mut_test_2', 'mcsa_demo_evtest']) { let ok = true; try { at(n)(); } catch { ok = false; } expect([n, says(n)]).toEqual([n, ok]); }
  });
  it('every run of the tests goes through it', async () => { expect((await import('node:fs')).readFileSync('vite.config.ts', 'utf8')).toContain("setupFiles: ['tests/tier1/test-database-only.ts']"); });
  it('the browser tests too, with what .env names: the server they start reads it', async () => {
    const config = (await import('node:fs')).readFileSync('playwright.config.ts', 'utf8');
    expect(config).toMatch(/^import \{ refuseRealDatabase \} from '\.\/tests\/tier1\/test-database-only'/m); expect(config).toMatch(/^refuseRealDatabase\(loadEnv\('production', process\.cwd\(\), ''\)\);/m);
  });
});
