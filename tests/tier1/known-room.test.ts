import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F464 (MJ-04, N11) — a Fireside another server opened a moment ago is found at the first try, also right after this server read its list. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 known-room SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('a room opened elsewhere (Tier 1)', () => {
  let posts: typeof import('../../src/lib/server/posts'), db: pg.Client; const made: string[] = [];
  const id = () => 'c-' + randomBytes(5).toString('hex');
  const opened = async (tier = 'open', community = true) => { const i = id(); made.push(i); await db.query(`INSERT INTO operational.rooms (id, name, description, tier, community, sensitive) VALUES ($1, 'Early shift', 'synthetic', $2, $3, $2 <> 'open')`, [i, tier, community]); return i; };
  beforeAll(async () => {
    posts = await import('../../src/lib/server/posts'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
    return async () => { await db.query('DELETE FROM operational.rooms WHERE id = ANY($1)', [made]); await db.end(); };
  });

  it('is found at once; one that is not there, not open or not a community room is not', async () => {
    expect(await posts.knownRoom(id())).toBeNull(); // this server has read its list just now
    expect(await posts.knownRoom(await opened())).toMatchObject({ name: 'Early shift', desc: 'synthetic', sensitive: false });
    expect(await posts.knownRoom(id())).toBeNull();
    expect(await posts.knownRoom(await opened('private'))).toBeNull();
    expect(await posts.knownRoom(await opened('open', false))).toBeNull();
  });
});
