/**
 * May these tools write to, empty and tamper with this database? Only one whose name says that it can be thrown away, as a word of its own ('mcsa_latest' and
 * 'mcsa_default' do not). Used by fault-inject, gameday, load and chain-cost; the test runner and scripts/dev/env.sh ask for 'test' itself.
 * @param {string | undefined} url @returns {boolean}
 */
export function isDisposable(url) {
  try { return /(^|[_-])(fault|disposable|(ev)?test)([_-]|$)/i.test(new URL(url ?? '').pathname.slice(1)); } catch { return false; }
}

/** The tools write with every store's own account, so each address that is set has to be one that can be thrown away. The names of those that are not; never the addresses.
 * @param {Record<string, string | undefined>} env @returns {string[]} */
export const notDisposable = (env) => Object.entries(env).filter(([k, url]) => k.startsWith('PG_URL_') && url && !isDisposable(url)).map(([k]) => k);

/** 'test' as a word of its own in a database's name: the rule of the tests themselves (tests/tier1/test-database-only.ts), for the tools that copy and drop one. */
export const TEST_NAME = /(^|[_-])(ev)?test([_-]|$)/;
