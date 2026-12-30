import { loadEnv } from 'vite';
import { TEST_NAME } from '../../tools/disposable-database.mjs';
/** The Tier-1 tests reset, lock and rewrite the database they are given. Same rule as db_guard in scripts/dev/env.sh: its name must say it is a
 *  test one, as a word of its own ('mcsa_latest' is not). On CI the database is `mcsa` on the machine itself, and lives for one run. Names only: nothing is connected to. */
export function refuseRealDatabase(env: Record<string, string | undefined>): void {
  for (const [k, url] of Object.entries(env)) if (/^PG_URL_/.test(k) && url) {
    let name = '', host = ''; try { const u = new URL(url); name = u.pathname.slice(1); host = u.hostname; } catch { /* not an address: refused below */ }
    if (env.CI === 'true' && name === 'mcsa' && ['localhost', '127.0.0.1'].includes(host)) continue;
    if (!TEST_NAME.test(name)) throw new Error(`REFUSED: ${k} points at '${name}', which is not a test database. Use one with 'test' as a word in its name, like mcsa_test (. scripts/dev/env.sh).`);
  }
}
/** What the code under test gets: the shell's settings, and for one that the shell leaves out, what .env, .env.local or .env.test says. */
export const forTests = (dir = process.cwd()) => loadEnv(process.env.MODE ?? 'test', dir, '');
refuseRealDatabase(forTests());
