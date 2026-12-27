import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/striving.v0.json';

/** N98 (L1108): who may read what he is working towards. Real database, the real routes. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_CLINICAL);
if (!HAVE_DB) console.error('TIER-1 striving SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('what he is working towards (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), rooms: typeof import('../../src/lib/server/room-prefs'), rights: typeof import('../../src/lib/server/rights');
  let route: Record<'GET' | 'POST', (e: unknown) => Promise<Response>>;
  let op: pg.Pool;
  const join = async () => {
    const handle = 'ST_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [false, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { handle, id: r.accountId };
  };
  const post = async (accountId: string | null, body: unknown) => (await route.POST({ locals: { session: accountId ? { accountId } : null }, request: new Request('https://localhost/', { method: 'POST', body: JSON.stringify(body) }) })).status;
  const reads = async (viewer: { id: string }, him: { handle: string }) => { const r = await rooms.profileRooms(viewer.id, him.handle); return r.ok ? r.towards : null; };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity'); rooms = await import('../../src/lib/server/room-prefs'); rights = await import('../../src/lib/server/rights');
    route = await import('../../src/routes/api/profile/striving/+server') as never;
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return () => op.end();
  });

  it('is seen by nobody until he says so, then by any man, and "both" names only what the two of them picked', async () => {
    const him = await join(), other = await join();
    expect(await reads(other, him)).toBe('');
    expect(await post(him.id, { picks: ['dad', 'business'], seen: 'nobody' })).toBe(200);
    expect(await reads(other, him)).toBe('');
    await post(him.id, { picks: ['dad', 'business'], seen: 'everyone' });
    expect(await reads(other, him)).toBe('Working towards: my own business, a better dad');
    await post(other.id, { picks: ['dad'], seen: 'nobody' });
    expect(await reads(other, him)).toBe("You're both working towards: a better dad. Also: my own business");
  });

  it('"men in my crews" means men in the same open crew, and stops when one leaves', async () => {
    const him = await join(), mate = await join(), other = await join();
    await post(him.id, { picks: ['home'], seen: 'crews' });
    const c = 'k-' + randomBytes(5).toString('hex');
    await op.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, huddle_weekday, huddle_minute, code, status, charter_version) VALUES ($1, 'Striving test', 'money', 'English', 'Weekday evenings (19:00)', 3, 1140, $2, 'open', 'v0')`, [c, [...randomBytes(8)].map((b) => 'ABCDEFGHJKLMNPQR'[b % 16]).join('')]);
    for (const m of [him, mate]) await op.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 'v0')`, [c, m.id]);
    expect([await reads(mate, him), await reads(other, him)]).toEqual(['Working towards: a home', '']);
    await op.query('DELETE FROM operational.crew_members WHERE account_id = $1', [mate.id]);
    expect(await reads(mate, him)).toBe('');
    await op.query('DELETE FROM operational.crews WHERE id = $1', [c]);
  });

  it('refuses every pick about health or faith, a fourth pick, his own words and a signed-out phone; nothing changes', async () => {
    const him = await join();
    await post(him.id, { picks: ['car'], seen: 'nobody' });
    const phoneOnly = cfg.groups.flatMap((g) => g.picks as { id: string; phoneOnly?: boolean }[]).filter((p) => p.phoneOnly).map((p) => p.id);
    expect(phoneOnly.sort()).toEqual(['body', 'faith', 'mind']);
    for (const p of phoneOnly) expect(await post(him.id, { picks: [p], seen: 'everyone' })).toBe(400);
    expect(await post(him.id, { picks: ['car', 'home', 'job', 'dad'], seen: 'everyone' })).toBe(400);
    expect(await post(him.id, { picks: ['stop drinking'], seen: 'everyone' })).toBe(400);
    expect(await post(null, { picks: ['car'], seen: 'everyone' })).toBe(401);
    expect((await op.query('SELECT striving, striving_seen FROM operational.profiles WHERE account_id = $1', [him.id])).rows[0]).toEqual({ striving: ['car'], striving_seen: 'nobody' });
  });

  it('goes on the welcome card he shares, by the same choice of who may see it (L1115)', async () => {
    const w = await import('../../src/lib/server/welcome');
    const him = await join(), other = await join();
    const seen = async () => (await w.newMajita(other.id)).men.find((m) => m.handle === him.handle)?.towards;
    await w.shareCard(him.id, false);
    await post(him.id, { picks: ['job'], seen: 'nobody' });
    expect(await seen()).toBe(''); expect((await w.myCard(him.id))?.towards).toBe('');
    await post(him.id, { picks: ['job'], seen: 'crews' });
    expect(await seen()).toBe(''); expect(await w.myCard(him.id)).toMatchObject({ towards: "Working towards: a steady job I'm proud of", crewsOnly: true });
    await post(him.id, { picks: ['job'], seen: 'everyone' });
    expect(await seen()).toBe("Working towards: a steady job I'm proud of");
  });

  it('is in the copy of his data', async () => {
    const him = await join();
    await post(him.id, { picks: ['travel'], seen: 'crews' });
    expect(JSON.stringify(await rights.exportData(him.id))).toContain('"workingTowards":["travel"],"whoSeesThat":"crews"');
  });
});
