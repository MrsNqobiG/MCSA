import { describe, it, expect } from 'vitest';
import { everyStoreIsTest } from '../helpers/test-db';

describe('L942: the guard on tests that rewrite or lock a whole database', () => {
  const stores = ['OPERATIONAL', 'CLINICAL', 'AUDIT', 'OWNER', 'MONITOR'], all = (url: string) => Object.fromEntries(stores.map((s) => [`PG_URL_${s}`, url]));
  const good = all('postgres://u:p@localhost:5432/mcsa_x_test');
  it('every store on a test database: yes', () => expect([everyStoreIsTest(good), everyStoreIsTest(all('postgres://u:p@127.0.0.1/mcsa_test_2'))]).toEqual([true, true]));
  it.each(stores)('one address that is not a test database, or not set: no (%s)', (s) => {
    for (const url of ['postgres://u:p@localhost/mcsa', 'postgres://u:p@db.example.org/mcsa_x_test', '', undefined, 'not an address']) expect(everyStoreIsTest({ ...good, [`PG_URL_${s}`]: url }), String(url)).toBe(false);
  });
  it('in CI the throw-away database has the plain name', () => expect([everyStoreIsTest({ ...all('postgres://u:p@localhost/mcsa'), GITHUB_ACTIONS: 'true' }), everyStoreIsTest(all('postgres://u:p@localhost/mcsa'))]).toEqual([true, false]));
});
