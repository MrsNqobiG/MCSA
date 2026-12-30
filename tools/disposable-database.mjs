/**
 * May these tools write to, empty and tamper with this database? Only one whose name says that it can be thrown away, as a word of its own ('mcsa_latest' and
 * 'mcsa_default' do not). Used by fault-inject, gameday, load and chain-cost; the test runner and scripts/dev/env.sh ask for 'test' itself.
 * @param {string | undefined} url @returns {boolean}
 */
export function isDisposable(url) {
  try { return /(^|[_-])(fault|disposable|(ev)?test)([_-]|$)/i.test(new URL(url ?? '').pathname.slice(1)); } catch { return false; }
}
