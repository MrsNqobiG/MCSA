import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import cfg from '../../config/staff-huddles.v0.json';

/** F203 (GM-48, PR-53, X-42): who may be in which huddle, checked on every read and write; words that point to a man are erased; a skip is his own. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 staff-huddle SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('F203: the staff huddles', () => {
  let h: typeof import('../../src/lib/server/staff-huddle'), owner: pg.Pool;
  type S = NonNullable<App.Locals['session']>;
  const one = async (role: string, over: Partial<S> = {}): Promise<S> => {
    const handle = 'hu_' + randomBytes(5).toString('hex'), id = (await owner.query('INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, $3) RETURNING id', [handle, role, 'x'])).rows[0].id;
    return { accountId: id, sessionId: 'synthetic', handle, role, expertStatus: role === 'expert' ? 'verified' : 'none', mfaEnrolled: true, ...over } as S;
  };
  const groot = async () => { const g = await one('member'); await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [(await one('member')).accountId, g.accountId]); return g; };
  const NAMES = ['moderators', 'grootmen', 'pros', 'all'] as const;
  const doors = async (s: S | null) => { const got: string[] = []; for (const n of NAMES) if (await h.mayEnter(s, n)) got.push(n); return got; };
  const said = async (s: S, n: (typeof NAMES)[number], before: string | null = null) => (await h.readHuddle(s, n, before))!;
  beforeAll(async () => {
    h = await import('../../src/lib/server/staff-huddle'); owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 2 });
    return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'hu\\_%'`); await owner.end(); };
  });

  it('each is in his own huddle and the shared one, and nobody else is in any', async () => {
    const g = await groot();
    expect(await doors(await one('moderator'))).toEqual(['moderators', 'all']); expect(await doors(await one('expert'))).toEqual(['pros', 'all']); expect(await doors(g)).toEqual(['grootmen', 'all']);
    for (const no of [null, await one('member'), await one('admin'), await one('expert', { expertStatus: 'pending' }), await one('moderator', { mfaEnrolled: false })]) expect(await doors(no as S | null)).toEqual([]);
    await owner.query(`INSERT INTO operational.grootman_breaks (grootman_id) VALUES ($1)`, [g.accountId]); expect(await doors(g)).toEqual(['grootmen', 'all']); // a break does not shut him out
    await owner.query(`UPDATE operational.mentorship SET status = 'ended' WHERE grootman_id = $1`, [g.accountId]); expect(await doors(g)).toEqual([]);
  });

  it('a man outside can read, write, take down and skip nothing, also with an id he knows', async () => {
    const [mod, pro, man] = [await one('moderator'), await one('expert'), await one('member')];
    expect(await h.sayInHuddle(mod, 'moderators', 'synthetic words')).toEqual({ ok: true }); const id = (await said(mod, 'moderators')).words[0].id;
    for (const out of [pro, man]) {
      expect(await h.readHuddle(out, 'moderators')).toBeNull(); expect(await h.sayInHuddle(out, 'moderators', 'x')).toEqual({ ok: false, reason: 'forbidden' });
      expect(await h.takeDown(out, 'moderators', id)).toBe('forbidden'); expect(await h.skipRound(out, 'moderators', true)).toBe(false);
    }
    expect(await h.takeDown(pro, 'pros', id)).toBe('gone'); // his own huddle, another's words
    expect((await said(mod, 'moderators')).words[0].body).toBe('synthetic words');
  });

  it('words are kept once per send, trimmed, and never too long; in the shared huddle his part shows', async () => {
    const [mod, g] = [await one('moderator'), await groot()], ref = randomUUID();
    for (const bad of ['  ', 'x'.repeat(cfg.longest + 1)]) expect(await h.sayInHuddle(mod, 'all', bad)).toEqual({ ok: false, reason: 'bad_request' });
    expect(await h.sayInHuddle(mod, 'all', 'x', { round: true })).toEqual({ ok: false, reason: 'bad_request' }); // the question lives in the three role huddles
    await h.sayInHuddle(mod, 'all', ' once ', { ref }); await h.sayInHuddle(mod, 'all', ' once ', { ref }); await h.sayInHuddle(g, 'all', 'from me');
    const p = await said(g, 'all'); expect(p.words.filter((w) => w.who === mod.handle).map((w) => [w.body, w.as, w.mine])).toEqual([['once', 'Moderator', false]]);
    expect(p.words[0]).toMatchObject({ body: 'from me', as: 'Grootman', mine: true }); expect(p.round).toBeNull();
  });

  it('anyone in it takes words down: they are erased from the store, the log says only that it was done, and who did it is not shown', async () => {
    const [a, b] = [await one('expert'), await one('expert')]; await h.sayInHuddle(a, 'pros', 'a synthetic detail'); const id = (await said(b, 'pros')).words[0].id;
    expect(await h.takeDown(b, 'pros', id)).toBe('ok'); expect(await h.takeDown(b, 'pros', id)).toBe('gone');
    expect((await owner.query('SELECT body FROM operational.staff_huddle_words WHERE id = $1', [id])).rows[0].body).toBeNull();
    const seen = (await said(a, 'pros')).words.find((w) => w.id === id)!; expect(seen).toMatchObject({ body: null, down: 'other' }); expect(JSON.stringify(seen)).not.toContain(b.handle);
    const log = (await owner.query(`SELECT event_type, meta::text FROM audit.log WHERE meta->>'word' = $1`, [id])).rows; expect(log.map((r) => r.event_type)).toEqual(['huddle.taken_down']); expect(log[0].meta).not.toContain('synthetic detail');
  });

  it('the monthly question: a skip is his alone, he can change his mind, it ends with the month, and taking his answer down opens it again', async () => {
    const [a, b] = [await groot(), await groot()], jan = new Date('2027-01-31T21:30:00Z'), feb = new Date('2027-01-31T22:30:00Z'); // 1 February in South Africa
    const round = async (s: S, at: Date) => (await h.readHuddle(s, 'grootmen', null, at))!.round!;
    expect(await h.skipRound(a, 'grootmen', true, jan)).toBe(true); expect(await round(a, jan)).toMatchObject({ skipped: true, answered: false }); expect(await round(b, jan)).toMatchObject({ skipped: false });
    expect(JSON.stringify(await h.readHuddle(b, 'grootmen', null, jan))).not.toContain(a.handle);
    expect((await owner.query(`SELECT 1 FROM audit.log WHERE actor = $1 AND event_type LIKE 'huddle%'`, [a.accountId])).rowCount).toBe(0); // no log says he skipped
    expect((await round(a, feb)).skipped).toBe(false); expect((await round(a, feb)).question).not.toBe((await round(a, jan)).question);
    await h.skipRound(a, 'grootmen', false, jan); expect((await round(a, jan)).skipped).toBe(false);
    await h.sayInHuddle(a, 'grootmen', 'my answer', { round: true }, jan); expect((await round(a, jan)).answered).toBe(true);
    const mine = (await h.readHuddle(b, 'grootmen', null, jan))!.words.find((w) => w.body === 'my answer')!; expect(mine.round).toBe(h.questionOf('2027-01-01'));
    await h.takeDown(a, 'grootmen', mine.id); expect((await round(a, jan)).answered).toBe(false);
  });

  it('two grootmen who blocked each other do not see each other; older words come a page at a time; his copy has his words; deleting him takes them', async () => {
    const [a, b] = [await groot(), await groot()];
    await owner.query(`INSERT INTO operational.staff_huddle_words (huddle, account_id, body, captured_at) SELECT 'grootmen', $1, 'w' || n, now() + n * interval '1 minute' FROM generate_series(1, $2::int) n`, [a.accountId, cfg.page + 2]);
    const first = await said(b, 'grootmen'); expect(first.words).toHaveLength(cfg.page); const second = await said(b, 'grootmen', first.older); expect(second.words.slice(0, 2).map((w) => w.body)).toEqual(['w2', 'w1']);
    expect(await said(b, 'grootmen', 'made up')).toMatchObject({ words: expect.arrayContaining([expect.objectContaining({ body: `w${cfg.page + 2}` })]) });
    await owner.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [b.accountId, a.accountId]);
    for (const [s, other] of [[b, a], [a, b]] as const) expect((await said(s, 'grootmen')).words.some((w) => w.who === other.handle)).toBe(false);
    await h.skipRound(a, 'grootmen', true); const copy = await (await import('../../src/lib/server/rights')).exportData(a.accountId);
    expect(copy.staffHuddle).toMatchObject({ words: expect.arrayContaining([expect.objectContaining({ body: 'w1' })]), monthsSkipped: [expect.anything()] });
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [a.accountId]); expect((await owner.query(`SELECT 1 FROM operational.staff_huddle_words WHERE account_id = $1`, [a.accountId])).rowCount).toBe(0);
  });
});
