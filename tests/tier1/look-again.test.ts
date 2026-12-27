import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F228 (N57) — a second moderator answers blind, about the words as they were; only the first one reads it; nothing about the man changes. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 look-again SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('would you decide the same? (Tier 1)', () => {
  let l: typeof import('../../src/lib/server/look-again'), rep: typeof import('../../src/lib/server/reports'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Client;
  const account = async (role = 'member') => { const handle = 'la_' + randomBytes(4).toString('hex');
    return { handle, role, accountId: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id as string }; };
  /** a decided report about a real post */
  const decided = async (first: { accountId: string; role: string }, decision: 'kept' | 'removed', opts: { author?: string; body?: string } = {}) => {
    const man = opts.author ?? (await account()).accountId, by = await account(), body = opts.body ?? 'words ' + randomBytes(4).toString('hex'), room = (await owner.query(`SELECT id FROM operational.rooms WHERE NOT sensitive AND tier NOT IN ('private', 'crew') ORDER BY id LIMIT 1`)).rows[0].id;
    const post = (await owner.query('INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, $2, $3) RETURNING id', [man, room, body])).rows[0].id as string;
    expect((await rep.fileReport(by.accountId, { kind: 'post', ref: post, reason: 'he shamed me' })).ok).toBe(true); const id = (await owner.query('SELECT id FROM operational.reports WHERE target_ref = $1', [post])).rows[0].id as string;
    expect(await rep.decideReport(first, id, decision, 'my own note', { rule: 'shaming' })).toEqual({ ok: true }); return { id, post, body, man, by };
  };
  /** only this test's rows can be next: the sample is the whole table. A decision with nobody's name on it is never sampled, and the database rightly refuses to re-date it. */
  const clear = () => owner.query(`UPDATE operational.reports SET decided_at = decided_at - interval '60 days' WHERE status <> 'open' AND decided_by IS NOT NULL AND decided_at > now() - interval '30 days'`);
  beforeAll(async () => { [l, rep, rights] = await Promise.all([import('../../src/lib/server/look-again'), import('../../src/lib/server/reports'), import('../../src/lib/server/rights')]); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.end(); }; });

  it('a decision whose moderator has left (no name on it) is never the next one, and does not stop these tests', async () => { // L842: first, so the others run with such a row there
    await clear(); const [first, second] = [await account('moderator'), await account('moderator')], d = await decided(first, 'kept'); expect((await l.nextAgain(second)).one!.id).toBe(d.id);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [first.accountId]); expect((await owner.query('SELECT status, decided_by FROM operational.reports WHERE id = $1', [d.id])).rows[0]).toEqual({ status: 'kept', decided_by: null });
    expect((await l.nextAgain(second)).one).toBeNull(); expect(await l.sayAgain(second, d.id, 'kept', 'fine')).toEqual({ ok: false, reason: 'gone' });
  });

  it('he answers blind about the words as they were; the first one alone reads it, with no name; the post and the report stay as they were', async () => {
    await clear(); const [first, second, third, man] = [await account('moderator'), await account('moderator'), await account('moderator'), await account()], d = await decided(first, 'removed');
    await owner.query(`INSERT INTO operational.post_edits (post_id, account_id, old_body) VALUES ($1, $2, $3)`, [d.post, d.man, d.body]); await owner.query(`UPDATE operational.posts SET body = 'cleaned up after' WHERE id = $1`, [d.post]);
    await expect(l.nextAgain(man)).rejects.toThrow('forbidden'); expect((await l.nextAgain(first)).one).toBeNull(); // his own decision never comes to him
    const next = await l.nextAgain(second); expect(next.one).toMatchObject({ id: d.id, body: d.body, said: 'he shamed me' }); expect(next.men).toEqual([d.man, d.by.accountId]);
    for (const s of ['my own note', first.handle, first.accountId, '"removed"', '"kept"']) expect(JSON.stringify(next.one)).not.toContain(s); // blind
    expect(await l.sayAgain(man, d.id, 'kept', 'x')).toEqual({ ok: false, reason: 'forbidden' }); expect(await l.sayAgain(second, d.id, 'kept', ' ')).toEqual({ ok: false, reason: 'bad_request' }); expect(await l.sayAgain(first, d.id, 'kept', 'mine')).toEqual({ ok: false, reason: 'gone' });
    const both = await Promise.all([l.sayAgain(second, d.id, 'kept', 'it was a joke'), l.sayAgain(third, d.id, 'kept', 'it was a joke')]); expect(both.filter((x) => x.ok)).toEqual([{ ok: true, same: false, was: 'removed', note: 'my own note' }]);
    const mine = await l.aboutMine(first.accountId); expect(mine).toMatchObject([{ was: 'removed', would: 'kept', same: false, reason: 'it was a joke', note: 'my own note' }]); for (const s of [second, third]) expect(JSON.stringify(mine)).not.toContain(s.handle);
    expect(await l.aboutMine(second.accountId)).toEqual([]); expect((await rights.exportData(first.accountId)).secondReadingsOfDecisions.aboutYourDecisions).toHaveLength(1);
    expect((await owner.query('SELECT hidden FROM operational.posts WHERE id = $1', [d.post])).rows[0].hidden).toBe(true); expect((await owner.query('SELECT status, decided_by FROM operational.reports WHERE id = $1', [d.id])).rows[0]).toEqual({ status: 'removed', decided_by: first.accountId });
    await expect.poll(async () => (await owner.query('SELECT why FROM operational.notifications WHERE account_id = $1', [first.accountId])).rows).toEqual([{ why: 'looked_again' }]);
    expect((await owner.query('SELECT reason_enc FROM operational.look_agains WHERE report_id = $1', [d.id])).rows[0].reason_enc.includes('joke')).toBe(false);
  });

  it('never his own post or his own report, never an old one, never one the man deleted, and only a few a week', async () => {
    await clear(); const [first, second] = [await account('moderator'), await account('moderator')]; const about = await decided(first, 'kept', { author: second.accountId }); expect((await l.nextAgain(second)).one).toBeNull(); expect(await l.sayAgain(second, about.id, 'kept', 'mine')).toEqual({ ok: false, reason: 'gone' });
    const gone = await decided(first, 'kept'); await owner.query('UPDATE operational.posts SET deleted_at = now() WHERE id = $1', [gone.post]); expect((await l.nextAgain(second)).one).toBeNull();
    const old = await decided(first, 'kept'); await owner.query(`UPDATE operational.reports SET decided_at = now() - interval '31 days' WHERE id = $1`, [old.id]); expect((await l.nextAgain(second)).one).toBeNull();
    for (let i = 0; i < l.A_WEEK + 1; i++) await decided(first, 'kept');
    for (let i = 0; i < l.A_WEEK; i++) { const n = await l.nextAgain(second); expect((await l.nextAgain(second)).one!.id).toBe(n.one!.id); expect(await l.sayAgain(second, n.one!.id, 'kept', 'fine')).toMatchObject({ ok: true, same: true }); }
    expect(await l.nextAgain(second)).toEqual({ enough: true, one: null, men: [] });
  });

  it('the team number needs ten answers about three moderators', async () => {
    await owner.query('DELETE FROM operational.look_agains'); await clear(); const firsts = [await account('moderator'), await account('moderator'), await account('moderator')], ids = []; for (let i = 0; i < 10; i++) ids.push((await decided(firsts[i % 3], 'kept')).id);
    const say = async (id: string, i: number) => l.sayAgain(await account('moderator'), id, i ? 'kept' : 'removed', 'why'); for (const [i, id] of ids.slice(0, 9).entries()) expect((await say(id, i)).ok).toBe(true); expect(await l.teamAgain()).toBeNull();
    expect((await say(ids[9], 9)).ok).toBe(true); expect(await l.teamAgain()).toEqual({ same: 9, of: 10 });
  });
});
