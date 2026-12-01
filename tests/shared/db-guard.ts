/**
 * L401 (gate TR: the Tier-1 suites promote synthetic accounts to admin with a known passphrase and bulk-insert into the
 * append-only audit chain). They must never run against anything but a throwaway test database: every PG_URL_* must
 * name a database called mcsa_*test (as scripts/dev/env.sh's db_guard already requires), or CI's own database.
 */
const urls = Object.entries(process.env).filter(([k, v]) => k.startsWith('PG_URL_') && v);
for (const [k, v] of urls) {
  let db = '';
  try { db = new URL(String(v)).pathname.replace(/^\//, ''); } catch { /* unparsable: refused below */ }
  const ok = /^mcsa_[a-z0-9_]*test$/.test(db) || (process.env.CI === 'true' && process.env.GITHUB_ACTIONS === 'true');
  if (!ok) throw new Error(`REFUSING TO RUN TESTS: ${k} names database "${db || '?'}", not a throwaway mcsa_*test database`);
}
