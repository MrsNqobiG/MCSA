import { randomBytes } from 'node:crypto';
import pg from 'pg';
/** A random tag of letters only. A tag of hex digits comes out as eight figures now and then, and the app refuses that as a phone number, so the test fails by chance (F367). */
export const letters = (n = 8): string => [...randomBytes(n)].map((x) => String.fromCharCode(97 + (x % 26))).join('');
/** A made-up crew that the database accepts. Returns its id. */
export async function madeUpCrew(db: { query: (sql: string, values: unknown[]) => Promise<{ rows: { id: string }[] }> }): Promise<string> {
  return (await db.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute)
    VALUES ('k-' || left(md5($1), 10), 'Test crew', 'fatherhood', 'English', 'Evening', 'open', $2, 't', 0, 960) RETURNING id`, [letters(), letters().toUpperCase()])).rows[0].id;
}
/** F406: three tests change the same six award names, and tests run side by side. One at a time: wait here, and call what comes back when done (a test that fails ends its process, which lets go too). */
export async function awardNamesAlone(): Promise<() => Promise<void>> {
  const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect();
  await c.query(`SELECT pg_advisory_lock(hashtext('e2e award names'))`);
  return () => c.end();
}
