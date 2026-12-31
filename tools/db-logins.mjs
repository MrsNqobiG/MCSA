/** L942: what the tools that touch the store logins share (provision-db.mjs, demo-db.mjs). Nothing here changes a database or prints a password. */
import pg from 'pg';

/** An address as parts. Node prints an address that can't be read whole, password included, so it is named and never shown. @param {string} name @param {string | undefined} value */
export function address(name, value) {
  try { const u = new URL(String(value)); return { url: String(value), user: decodeURIComponent(u.username), pass: decodeURIComponent(u.password) }; }
  catch { throw new Error(`${name}: not a valid address (is a special character in the password not encoded?). Nothing was changed.`); }
}

/** Does this address let its login in, with the password it names? 'yes'; 'other password' only when the server says just that; else its code for why nobody can tell. @param {string} url */
export async function letsIn(url) {
  const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });
  c.on('error', () => {});
  try { await c.connect(); return 'yes'; }
  catch (e) { const code = String(/** @type {{ code?: string }} */ (e)?.code ?? 'no answer'); return code === '28P01' ? 'other password' : code; }
  finally { await c.end().catch(() => {}); }
}
/** @param {{ query(q: string, v: unknown[]): Promise<{ rowCount?: number | null } | undefined> }} owner @param {string} user */
export const loginExists = async (owner, user) => ((await owner.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [user]))?.rowCount ?? 0) > 0;
