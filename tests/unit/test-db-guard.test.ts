import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { everyStoreIsTest, onlyOnTestDb } from '../helpers/test-db';

describe('L942: the guard on tests that rewrite or lock a whole database', () => {
  const stores = ['OPERATIONAL', 'CLINICAL', 'AUDIT', 'OWNER', 'MONITOR'], all = (url: string) => Object.fromEntries(stores.map((s) => [`PG_URL_${s}`, url]));
  const good = all('postgres://u:p@localhost:5432/mcsa_x_test');
  it('every store on a test database: yes', () => expect([everyStoreIsTest(good), everyStoreIsTest(all('postgres://u:p@127.0.0.1/mcsa_test_2')), everyStoreIsTest(all('postgres://u:p@localhost/mcsa_fault')), everyStoreIsTest(all('postgres://u:p@localhost/disposable_1')), everyStoreIsTest(all('postgres://u:p@localhost/mcsa_contest'))]).toEqual([true, true, true, true, false]));
  it.each(stores)('one address that is not a test database, or not set: no (%s)', (s) => {
    for (const url of ['postgres://u:p@localhost/mcsa', 'postgres://u:p@db.example.org/mcsa_x_test', '', undefined, 'not an address']) expect(everyStoreIsTest({ ...good, [`PG_URL_${s}`]: url }), String(url)).toBe(false);
  });
  it('in CI the throw-away database has the plain name', () => expect([everyStoreIsTest({ ...all('postgres://u:p@localhost/mcsa'), GITHUB_ACTIONS: 'true' }), everyStoreIsTest(all('postgres://u:p@localhost/mcsa'))]).toEqual([true, false]));
  it('a file that is not on one stops before it runs; with no database there is nothing to stop', () => {
    expect(() => onlyOnTestDb(true, 'x', all('postgres://u:p@localhost/mcsa'))).toThrow('x: not a test database'); expect(() => onlyOnTestDb(true, 'x', good)).not.toThrow(); expect(() => onlyOnTestDb(false, 'x', {})).not.toThrow();
  });
  it('every test file that locks or re-seals a whole database asks first', () => {
    const files = ['tests/tier1', 'tests/e2e'].flatMap((d) => fs.readdirSync(d).map((f) => `${d}/${f}`)).filter((f) => /INTO operational\.lockdown|startLockdown\(|resealAll/.test(fs.readFileSync(f, 'utf8')));
    expect(files.length).toBeGreaterThan(9); for (const f of files) expect(fs.readFileSync(f, 'utf8'), f).toMatch(/onlyOnTestDb\((HAVE_DB|true), '/);
  });
});
