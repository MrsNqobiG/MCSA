import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F363 (PR-25) — no session starts until every line is ticked; only his own, near its time; kept once. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 before-session SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('before a session (Tier 1)', () => {
  let b: typeof import('../../src/lib/server/before-session'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Client; const ids: string[] = [];
  const one = async (role: string, status = 'none') => { const handle = 'bs_' + randomBytes(5).toString('hex'), id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string; ids.push(id); return { id, handle }; };
  const book = async (man: string, pro: string, from: string, status = 'confirmed') => (await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Thu 18', '10:00', now() + $3::interval, $4) RETURNING id`, [man, pro, from, status])).rows[0].id as string;
  const all = (first: boolean) => b.linesFor(first).map((l) => l.id);
  beforeAll(async () => { owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); [b, rights] = await Promise.all([import('../../src/lib/server/before-session'), import('../../src/lib/server/rights')]); });
  afterAll(async () => { await owner.query('DELETE FROM clinical.session_starts WHERE man_ref = ANY($1::uuid[])', [ids]); await owner.query('DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])', [ids]); await owner.end(); });

  it('each missing line stops the start, whatever the page sent; then it starts once', async () => {
    const [man, pro] = [await one('member'), await one('expert', 'verified')], id = await book(man.id, pro.id, '20 minutes');
    expect(all(true)).toContain('where'); expect(all(true)).toContain('who'); expect(all(true)).not.toContain('same');
    for (const gone of all(true)) expect(await b.startSession(pro.id, id, all(true).filter((l) => l !== gone), b.LINES_READ), gone).toEqual({ ok: false, reason: 'missing' });
    expect(await b.startSession(pro.id, id, all(true), 'old words')).toEqual({ ok: false, reason: 'moved' });
    expect((await b.beforeSession(pro.id, id))?.startedAt).toBeNull();
    expect(await Promise.all([1, 2, 3].map(() => b.startSession(pro.id, id, [...all(true), 'made up'], b.LINES_READ)))).toEqual(Array(3).fill({ ok: true }));
    const kept = (await owner.query('SELECT first_time, ticked FROM clinical.session_starts WHERE booking_ref = $1', [id])).rows; expect(kept).toEqual([{ first_time: true, ticked: all(true) }]);
    expect((await owner.query(`SELECT 1 FROM audit.log WHERE actor = $1 AND event_type = 'session.started'`, [pro.id])).rowCount).toBe(1);
    await expect(owner.query('UPDATE clinical.session_starts SET first_time = false WHERE booking_ref = $1', [id])).rejects.toThrow(/never changes/);
  });

  it('the second time with the same man asks if it is the same man, and where he is, again; another professional starts at the first', async () => {
    const [man, pro, other] = [await one('member'), await one('expert', 'verified'), await one('expert', 'verified')], a = await book(man.id, pro.id, '-3 hours'), c = await book(man.id, pro.id, '10 minutes'), d = await book(man.id, other.id, '11 minutes');
    await b.startSession(pro.id, a, all(true), b.LINES_READ);
    expect((await b.beforeSession(pro.id, c))?.first).toBe(false); expect((await b.beforeSession(other.id, d))?.first).toBe(true); expect((await b.beforeSession(pro.id, a))?.first).toBe(true);
    expect(await b.startSession(pro.id, c, all(true), b.LINES_READ)).toEqual({ ok: false, reason: 'missing' }); expect(await b.startSession(pro.id, c, all(false), b.LINES_READ)).toEqual({ ok: true }); expect(all(false)).toEqual(expect.arrayContaining(['where', 'same']));
  });

  it('not somebody else\'s, not too early or late, not one that was only asked for, called off or did not happen', async () => {
    const [man, pro, other] = [await one('member'), await one('expert', 'verified'), await one('expert', 'verified')], ok = await book(man.id, pro.id, '59 minutes');
    const never = [await book(man.id, pro.id, '2 hours'), await book(man.id, pro.id, '-13 hours'), await book(man.id, pro.id, '5 minutes', 'cancelled'), await book(man.id, pro.id, '6 minutes', 'requested'), 'nonsense'];
    for (const id of never) expect(await b.startSession(pro.id, id, all(true), b.LINES_READ), id).toEqual({ ok: false, reason: 'none' });
    expect(await b.startSession(other.id, ok, all(true), b.LINES_READ)).toEqual({ ok: false, reason: 'none' }); expect(await b.startSession(man.id, ok, all(true), b.LINES_READ)).toEqual({ ok: false, reason: 'none' });
    expect((await b.sessionsNow(pro.id)).map((n) => n.id)).toEqual([ok]);
    await owner.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [pro.id]); expect(await b.sessionsNow(pro.id)).toEqual([]);
  });

  it('he has it in his download, and it goes with his account', async () => {
    const [man, pro] = [await one('member'), await one('expert', 'verified')], id = await book(man.id, pro.id, '1 minute'); await b.startSession(pro.id, id, all(true), b.LINES_READ);
    const got = (await rights.exportData(man.id)).startedWithAProfessional; expect(got).toHaveLength(1); expect(got[0].theProfessionalTicked).toEqual(b.linesFor(true).map((l) => l.text));
    await b.forgetStarts(man.id); expect((await owner.query('SELECT 1 FROM clinical.session_starts WHERE man_ref = $1', [man.id])).rowCount).toBe(0);
  });
});
