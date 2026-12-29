import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/aims.v0.json';
import crews from '../../config/crews-community.v0.json';
import { THEMES } from '../../src/lib/goals.js';

/** F172 (N98) — what a man is working towards, and who may see it. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 aims SKIPPED: database not configured. Not closable on a skip.');

it('every pick leads somewhere real, and none is about health or faith', () => {
  const all = cfg.groups.flatMap((g) => g.aims); expect(new Set(all.map((a) => a.id)).size).toBe(all.length); expect(new Set(cfg.groups.map((g) => g.aims.length)).size).toBe(1); // two equal lists
  for (const a of all) { const [t, i] = a.plan.split('.'); expect(THEMES.find((x) => x.id === t)?.starters[Number(i)], a.id).toBeTruthy(); expect(crews.crews.themes.find((x) => x.id === a.theme), a.id).toMatchObject({ sensitive: false }); }
  expect(all.map((a) => a.label).join(' ')).not.toMatch(/health|body|faith|god|church|drink|sober/i);
});

describe.skipIf(!HAVE_DB)('aims', () => {
  let a: typeof import('../../src/lib/server/aims'), rooms: typeof import('../../src/lib/server/room-prefs'), face: typeof import('../../src/lib/server/progress'), owner: pg.Client;
  const man = async () => { const handle = 'am_' + randomBytes(4).toString('hex'); return { handle, id: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, [handle])).rows[0].id as string }; };
  const seen = async (viewer: { id: string }, who: { handle: string }) => { const r = await rooms.profileRooms(viewer.id, who.handle); return r.ok ? r.aims : null; };
  beforeAll(async () => {
    [a, rooms, face] = await Promise.all([import('../../src/lib/server/aims'), import('../../src/lib/server/room-prefs'), import('../../src/lib/server/progress')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.end(); };
  });

  it('nobody until he says so; then any man; at most three; an unknown pick is dropped', async () => {
    const m = await man(), other = await man(); expect(await a.aimsOf(m.id)).toEqual({ picks: [], who: 'nobody' });
    expect(await a.saveAims(m.id, { picks: ['father', 'debt', 'nonsense'], who: 'nobody' })).toEqual({ ok: true }); expect(await a.aimsOf(m.id)).toEqual({ picks: ['debt', 'father'], who: 'nobody' });
    expect(await seen(other, m)).toEqual([]); expect((await face.publicFace(m.id))!.aims).toEqual({ labels: ['A life with no debt', 'A father who is there'], who: 'nobody' });
    await a.saveAims(m.id, { picks: ['father'], who: 'everyone' }); expect(await seen(other, m)).toEqual(['A father who is there']);
    expect(await a.saveAims(m.id, { picks: ['father', 'debt', 'job', 'son'], who: 'everyone' })).toEqual({ ok: false, reason: 'too_many' }); expect((await a.aimsOf(m.id)).picks).toEqual(['father']);
    await a.saveAims(m.id, { picks: [], who: 'everyone' }); expect(await seen(other, m)).toEqual([]);
  });

  it('F453: for a lesson\'s goal, the whole list, his own picks first and marked; a visitor gets it with nothing marked', async () => {
    const m = await man(), total = cfg.groups.flatMap((g) => g.aims).length; await a.saveAims(m.id, { picks: ['son', 'trade'], who: 'nobody' });
    const his = await a.aimsFirst(m.id), any = await a.aimsFirst(null);
    expect(his.slice(0, 3)).toEqual([{ label: 'A trade or a qualification', mine: true }, { label: 'A better son or brother', mine: true }, { label: 'Steady work', mine: false }]);
    expect([his.length, any.length, any.some((x) => x.mine)]).toEqual([total, total, false]);
  });

  it('"men in my crews": a man in the same open crew, nobody else, and not after one of them leaves', async () => {
    const [m, mate, stranger] = [await man(), await man(), await man()], id = 'k-' + randomBytes(5).toString('hex'); await a.saveAims(m.id, { picks: ['word'], who: 'crews' });
    await (await import('../../src/lib/server/posts')).ensureRooms();
    await owner.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, code, requested_by, status, charter_version, huddle_weekday, huddle_minute) VALUES ($1, $2, 'money', 'English', 'Evening', $3, $4, 'open', 'v0', 1, 1080)`, [id, 'Crew ' + id.slice(0, 6), 'T' + randomBytes(7).toString('hex').toUpperCase().replace(/[01]/g, 'A').slice(0, 7), m.id]);
    for (const x of [m, mate]) await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 'v0')`, [id, x.id]);
    expect(await seen(mate, m)).toEqual(['A man who keeps his word']); expect(await seen(stranger, m)).toEqual([]);
    await owner.query('DELETE FROM operational.crew_members WHERE crew_id = $1 AND account_id = $2', [id, mate.id]); expect(await seen(mate, m)).toEqual([]);
  });
});
