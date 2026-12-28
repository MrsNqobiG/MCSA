import { letterRead } from '../helpers/made-up-letter';
import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * F270 (RS-02, ST-10 to ST-13). Real database.
 * The rule: no man is asked before two admins stand behind an ethics approval; his yes is to the words he read; nobody can read who joined;
 * and when he leaves, the only link between him and the study is gone.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 studies SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('studies', () => {
  let T: typeof import('../../src/lib/server/studies'), db: pg.Client; type Me = { accountId: string; role: string; h: string }; let a: Me, b: Me;
  const one = async (role = 'member'): Promise<Me> => { const h = `st_${randomBytes(5).toString('hex')}`; return { h, role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [h, role, role === 'expert' ? 'verified' : 'none'])).rows[0].id }; };
  const w = (x = {}) => ({ title: 'Made-up sleep study', about: 'We ask how men sleep.', collects: 'Three questions a day for a week.', ethicsBy: 'Made-up ethics committee', ethicsRef: 'MADE-UP-1', ...x });
  const draft = async (tier: 'B' | 'C' = 'B') => { const r = await T.startStudy(a, tier, 'Made-up sleep study'); if (!r.ok) throw new Error(r.reason); expect(await T.saveStudy(a, r.id, 1, w())).toEqual({ ok: true }); return r.id; };
  const open = async (tier: 'B' | 'C' = 'B') => { const id = await draft(tier); await letterRead(a, b, id); expect(await T.openStudy(b, id, 2, 'I read the letter.')).toEqual({ ok: true }); return id; };
  const link = async (id: string, m: Me) => (await db.query('SELECT said, research_id FROM operational.study_people WHERE study_id = $1 AND account_id = $2', [id, m.accountId])).rows;
  beforeAll(async () => {
    T = await import('../../src/lib/server/studies'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [a, b] = [await one('admin'), await one('admin')];
    return async () => { await db.query(`DELETE FROM operational.studies WHERE title LIKE 'Made-up%'`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'st\\_%'`); await db.end(); };
  });

  it('no man sees or joins a study before a second admin opened it with the ethics approval; the database refuses it too', async () => {
    const m = await one(), id = await draft(); expect((await T.studiesFor(m.accountId)).map((s) => s.id)).not.toContain(id); expect(await T.studiesFor(m.accountId, id)).toEqual([]); expect(await T.answerStudy(m, id, null, true, 2)).toEqual({ ok: false, reason: 'moved' });
    expect(await T.openStudy(a, id, 2, 'x')).toEqual({ ok: false, reason: 'yours' }); expect(await T.openStudy(b, id, 2, ' ')).toEqual({ ok: false, reason: 'no_check' }); expect(await T.openStudy(b, id, 1, 'x')).toEqual({ ok: false, reason: 'moved' });
    for (const x of [m, await one('expert'), await one('moderator'), { accountId: m.accountId, role: 'admin' }]) { expect(await T.openStudy(x, id, 2, 'x')).toEqual({ ok: false, reason: 'forbidden' }); expect(await T.startStudy(x, 'B', 'x')).toEqual({ ok: false, reason: 'forbidden' }); expect(await T.closeStudy(x, id)).toBe(false); await expect(T.register(x)).rejects.toThrow('forbidden'); }
    await T.saveStudy(b, id, 2, w({ ethicsRef: '' })); expect(await T.openStudy(b, id, 3, 'x'), 'he changed the words last').toEqual({ ok: false, reason: 'yours' }); expect(await T.openStudy(a, id, 3, 'x')).toEqual({ ok: false, reason: 'not_ready' });
    await letterRead(a, b, id); await expect(db.query(`UPDATE operational.studies SET status = 'open', opened_at = now(), checked_how = 'x', opened_by = $2 WHERE id = $1`, [id, b.accountId])).rejects.toThrow('check constraint'); await expect(db.query('UPDATE operational.studies SET opened_by = made_by WHERE id = $1', [id])).rejects.toThrow('check constraint');
  });

  it('his yes is to the words he read, they can\'t change after that, and pressing twice is one yes', async () => {
    const m = await one(), id = await open(); expect(await T.saveStudy(a, id, 2, w({ collects: 'Everything.' }))).toEqual({ ok: false, reason: 'moved' }); expect(await T.dropStudy(a, id)).toBe(false); expect(await T.answerStudy(m, id, null, true, 1)).toEqual({ ok: false, reason: 'moved' });
    await Promise.all([T.answerStudy(m, id, null, true, 2), T.answerStudy(m, id, null, true, 2)]); const first = await link(id, m); expect(first).toHaveLength(1); expect(await T.answerStudy(m, id, null, true, 2)).toEqual({ ok: true }); expect(await link(id, m)).toEqual(first);
    expect(await T.answerStudy(m, id, randomUUID(), true, 2)).toEqual({ ok: false, reason: 'moved' }); expect(await T.answerStudy(await one('expert'), id, null, true, 2)).toEqual({ ok: false, reason: 'staff' });
  });

  it('nobody can read who joined: rounded totals, none under ten, and the research ID comes out nowhere, nor which study in the log', async () => {
    const id = await open(), men = await Promise.all(Array.from({ length: 12 }, () => one())); for (const m of men.slice(0, 9)) await T.answerStudy(m, id, null, true, 2); expect((await T.register(a, id))[0].joined).toBeNull(); for (const m of men.slice(9)) await T.answerStudy(m, id, null, true, 2); expect((await T.register(a, id))[0].joined).toBe(10);
    const m = men[0], rid = (await link(id, m))[0].research_id, R = await import('../../src/lib/server/rights'), copy = JSON.stringify(await R.exportData(m.accountId)); expect(copy).toContain('MADE-UP-1');
    const all = copy + JSON.stringify([await T.register(a, id), await T.studiesFor(m.accountId), await T.studiesFor(m.accountId, id)]); expect(all).not.toContain(rid); expect(JSON.stringify(await T.register(a, id))).not.toMatch(new RegExp(men.flatMap((x) => [x.h, x.accountId]).join('|')));
    const log = (await db.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type LIKE 'study.%'`, [m.accountId])).rows; expect(log).toHaveLength(1); expect(JSON.stringify(log)).not.toContain(id); expect(JSON.stringify(log)).not.toContain(rid);
  });

  it('leaving destroys the link, he is not asked again, and it works for a closed study and for a banned man', async () => {
    const m = await one(), id = await open(); await T.answerStudy(m, id, null, true, 2); expect(await T.leaveStudy(await one(), id, null)).toBe(false); expect(await T.closeStudy(a, id)).toBe(true); expect((await T.studiesFor(m.accountId))[0]).toMatchObject({ id, closed: true, said: 'yes' });
    await db.query(`INSERT INTO operational.bans (account_id, reason, staff_note, outcome, asked_by, decided_by, decided_at) VALUES ($1, 'other', 'x', 'agreed', $2, $3, now())`, [m.accountId, a.accountId, b.accountId]);
    expect(await T.leaveStudy(m, id, null)).toBe(true); expect(await link(id, m)).toEqual([{ said: 'no', research_id: null }]); expect((await T.studiesFor(m.accountId)).map((s) => s.id)).not.toContain(id); expect(await T.leaveStudy(m, id, null)).toBe(false); expect(await T.answerStudy(m, await open(), null, true, 2)).toEqual({ ok: false, reason: 'banned' });
    const n = await one(), other = await open(); await T.answerStudy(n, other, null, false, 2); expect((await T.studiesFor(n.accountId)).map((s) => s.id)).not.toContain(other); expect((await T.studiesFor(n.accountId, other))[0].said).toBe('no');
  });

  it('an interview: a yes for one session is no yes for the next, and a session that has passed is closed', async () => {
    const m = await one(), id = await open('C'), in1 = new Date(Date.now() + 86_400_000), in2 = new Date(Date.now() + 2 * 86_400_000);
    expect(await T.addSession(m, id, in1, 'Online', 'Sound')).toEqual({ ok: false, reason: 'forbidden' }); expect(await T.addSession(a, id, new Date(Date.now() - 1000), 'Online', 'Sound')).toEqual({ ok: false, reason: 'past' }); expect(await T.addSession(a, id, in1, 'Find us on WhatsApp', 'Sound')).toEqual({ ok: false, reason: 'leads_out' });
    for (const at of [in1, in2]) expect(await T.addSession(a, id, at, 'Online, ninety minutes', 'Sound only')).toEqual({ ok: true }); expect(await T.addSession(a, await open('B'), in1, 'x', 'x')).toEqual({ ok: false, reason: 'moved' });
    const [s1, s2] = (await T.studiesFor(m.accountId, id))[0].sessions; expect(await T.answerStudy(m, id, null, true, 2)).toEqual({ ok: false, reason: 'moved' }); expect(await T.answerStudy(m, id, s1.id, true, 2)).toEqual({ ok: true }); expect((await T.studiesFor(m.accountId, id))[0].sessions.map((x) => x.said)).toEqual(['yes', null]);
    await db.query(`UPDATE operational.study_sessions SET starts_at = now() - interval '1 minute' WHERE id = $1`, [s2.id]); expect(await T.answerStudy(m, id, s2.id, true, 2)).toEqual({ ok: false, reason: 'moved' }); expect(await T.leaveStudy(m, id, s1.id)).toBe(true); expect(await link(id, m)).toEqual([{ said: 'no', research_id: null }]);
  });

  it('deleting his account takes his answers with it', async () => {
    const m = await one(), id = await open(); await T.answerStudy(m, id, null, true, 2); await db.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days' WHERE id = $1`, [m.accountId]); const R = await import('../../src/lib/server/rights'); expect((await R.purgeDueDeletions()).purged).toContain(m.accountId); expect(await link(id, m)).toEqual([]);
  });
});
