import { describe, it, expect } from 'vitest';
import { refuseRealDatabase } from '../tier1/test-database-only';

describe('the tests refuse a database that is not a test one', () => {
  const at = (name: string, more = {}) => () => refuseRealDatabase({ PG_URL_OWNER: `postgres://u:p@localhost:5432/${name}`, ...more });
  it.each(['mcsa', 'mcsa_demo', ''])('"%s": refused', (n) => expect(at(n)).toThrow('REFUSED: PG_URL_OWNER'));
  it('one of several is enough, and so is an address that cannot be read', () => {
    expect(at('mcsa_test', { PG_URL_AUDIT: 'postgres://u:p@h/mcsa' })).toThrow('PG_URL_AUDIT'); expect(at('mcsa_test', { PG_URL_AUDIT: 'nonsense' })).toThrow('PG_URL_AUDIT');
    expect(at('mcsa', { CI: '1' })).toThrow();
  });
  it('a test one, none at all, and the one CI makes for the run: accepted', () => { for (const ok of [at('mcsa_test'), at('mcsa', { CI: 'true' }), () => refuseRealDatabase({ PG_URL_OWNER: undefined, OTHER: 'x' })]) expect(ok).not.toThrow(); });
  it('every run of the tests goes through it', async () => { expect((await import('node:fs')).readFileSync('vite.config.ts', 'utf8')).toContain("setupFiles: ['tests/tier1/test-database-only.ts']"); });
});
