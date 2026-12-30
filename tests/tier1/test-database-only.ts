/** The Tier-1 tests reset, lock and rewrite the database they are given. Same rule as db_guard in scripts/dev/env.sh: its name must say it is a
 *  test one. On CI the database is called `mcsa` and lives for one run. Names only: nothing is connected to. */
export function refuseRealDatabase(env: Record<string, string | undefined>): void {
  if (env.CI === 'true') return;
  for (const [k, url] of Object.entries(env)) if (/^PG_URL_/.test(k) && url) {
    let name = ''; try { name = new URL(url).pathname.slice(1); } catch { /* not an address: refused below */ }
    if (!name.includes('test')) throw new Error(`REFUSED: ${k} points at '${name}', which is not a test database. Use one whose name contains 'test' (. scripts/dev/env.sh).`);
  }
}
refuseRealDatabase(process.env);
