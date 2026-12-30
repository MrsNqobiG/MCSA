import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F373 (N70). Real database. Each thing stands where its own page says it stands; a draft is counted and never named; only an admin reads it. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 content list SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('what men can read, in one list', () => {
  let C: typeof import('../../src/lib/server/content-list'), db: pg.Client; type Me = { accountId: string; role: string }; let a: Me, pro: Me;
  const one = async (role = 'member'): Promise<Me> => ({ role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [`cl_${randomBytes(5).toString('hex')}`, role, role === 'expert' ? 'verified' : 'none'])).rows[0].id });
  const lesson = async (by: Me, title: string, status: string, sensitive = false) => (await db.query(`INSERT INTO operational.pro_lessons (author_id, title, body, sources, sensitive, status, signed_at, live_at) VALUES ($1, $2, 'x', 'x', $3, $4, CASE WHEN $4 IN ('draft', 'returned') THEN NULL ELSE now() END, CASE WHEN $4 = 'live' THEN now() END) RETURNING id`, [by.accountId, `Made-up cl ${title}`, sensitive, status])).rows[0].id as string;
  /** every page of one place, so other rows in the database do not matter */
  const all = async (stage: 'admin' | 'look' | 'live' | 'over', kind: 'lesson' | 'talk' | 'event' | 'partner' | null = null) => { const out = []; for (let p = 1; ; p++) { const r = await C.contentList(a, stage, kind, p); out.push(...r.items); if (!r.items.length) { expect(out.length).toBe(r.total); return out; } } };
  beforeAll(async () => {
    C = await import('../../src/lib/server/content-list'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [a, pro] = [await one('admin'), await one('expert')];
    return async () => { await db.query(`DELETE FROM operational.partners WHERE name LIKE 'Made-up cl %'`); await db.query(`DELETE FROM operational.events WHERE title LIKE 'Made-up cl %'`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'cl\\_%'`); await db.end(); };
  });

  it('a lesson stands where it should: with a professional, with an admin, or read by men; a sensitive one never waits for an admin', async () => {
    const before = (await C.contentList(a, 'admin', null)).counts, ids = { draft: await lesson(pro, 'draft', 'draft'), back: await lesson(pro, 'back', 'returned'), wait: await lesson(pro, 'wait', 'waiting'), yes: await lesson(pro, 'yes', 'approved'), hard: await lesson(pro, 'hard', 'approved', true), live: await lesson(pro, 'live', 'live') };
    const at = async (s: 'admin' | 'look' | 'live') => (await all(s, 'lesson')).map((i) => i.id), [admin, look, live] = [await at('admin'), await at('look'), await at('live')];
    expect(admin).toContain(ids.yes); expect(admin).not.toContain(ids.hard); expect(look).toEqual(expect.arrayContaining([ids.wait, ids.hard])); expect(live).toContain(ids.live); for (const l of [admin, look, live, (await all('over')).map((i) => i.id)]) { expect(l).not.toContain(ids.draft); expect(l).not.toContain(ids.back); }
    const now = (await C.contentList(a, 'admin', null)).counts; expect({ admin: now.admin - before.admin, look: now.look - before.look, live: now.live - before.live, draft: now.draft - before.draft }).toEqual({ admin: 1, look: 2, live: 1, draft: 2 });
  });
  it('a professional who is no longer checked, or who is leaving, takes his lessons off the list', async () => {
    const gone = await one('expert'), id = await lesson(gone, 'gone', 'live'); expect((await all('live')).map((i) => i.id)).toContain(id);
    await db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [gone.accountId]); expect((await all('live')).map((i) => i.id)).not.toContain(id);
  });
  it('an event that is past or called off is over; a listing that waits is for an admin; a kind shows only that kind', async () => {
    const event = async (title: string, from: string, to: string, off = false) => (await db.query(`INSERT INTO operational.events (kind, title, about, host, starts_at, ends_at, off_at, off_reason) VALUES ('talk', $1, 'Made-up words here.', 'Made-up host', now() + $2::interval, now() + $3::interval, CASE WHEN $4 THEN now() END, CASE WHEN $4 THEN 'Rain' END) RETURNING id`, [`Made-up cl ${title}`, from, to, off])).rows[0].id as string;
    const [next, past, off] = [await event('next', '1 day', '2 days'), await event('past', '-2 days', '-1 day'), await event('off', '1 day', '2 days', true)], partner = (await db.query(`INSERT INTO operational.partners (name, status) VALUES ('Made-up cl barber', 'waiting') RETURNING id`)).rows[0].id;
    const live = await all('live', 'event'), over = await all('over', 'event'), admin = await all('admin', 'partner'); expect(live.map((i) => i.id)).toContain(next); expect(live.map((i) => i.id)).not.toContain(off); expect(over.map((i) => i.id)).toEqual(expect.arrayContaining([past, off])); expect(admin.map((i) => i.id)).toContain(partner);
    expect(new Set([...live, ...over].map((i) => i.kind))).toEqual(new Set(['event'])); expect((await all('live', 'lesson')).map((i) => i.id)).not.toContain(next);
  });
  it('only an admin, checked in the database too', async () => {
    for (const role of ['member', 'expert', 'moderator']) await expect(C.contentList(await one(role), 'live', null)).rejects.toThrow('forbidden'); await expect(C.contentList({ accountId: (await one()).accountId, role: 'admin' }, 'live', null)).rejects.toThrow('forbidden');
  });
});
