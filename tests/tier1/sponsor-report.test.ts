import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * F368 (N75, SP-05). Real database. The rule: a sponsor reads two rounded totals about its own men and can't work out one man from them;
 * nothing goes out on one admin's word; a link that ended reads like one that never was.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 sponsor report SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('sponsor report', () => {
  let R: typeof import('../../src/lib/server/sponsor-report'), L: typeof import('../../src/lib/server/releases'), db: pg.Client, q: string, day: string; type Me = { accountId: string; role: string }; let a: Me, b: Me, pro: Me;
  const one = async (role = 'member'): Promise<Me> => ({ role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [`sr_${randomBytes(5).toString('hex')}`, role])).rows[0].id });
  /** a sponsor with `men` men who joined on `joined`; the first `met` of them had a session on `on` */
  const sponsor = async (men: number, met: number, joined = day, on = day) => {
    const id = (await db.query('INSERT INTO operational.sponsors (name, sessions_per_year, sessions_left, created_by) VALUES ($1, 6, 100, $2) RETURNING id', [`Made-up sr ${randomBytes(5).toString('hex')}`, a.accountId])).rows[0].id;
    const who = await Promise.all(Array.from({ length: men }, () => one())); for (const m of who) await db.query('INSERT INTO operational.sponsor_members (account_id, sponsor_id, captured_at) VALUES ($1, $2, $3::date)', [m.accountId, id, joined]);
    for (const m of who.slice(0, met)) await book(m, on); return { id, who };
  };
  const book = (m: Me, on: string, status = 'confirmed', notMet = false) => db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, starts_at, mode, day, time, status, not_met_at, source) VALUES ($1, $2, $3::date + make_interval(mins => $6), 'Video', 'test', 'test', $4, CASE WHEN $5 THEN now() END, 'test')`, [m.accountId, pro.accountId, on, status, notMet, n++]); let n = 0;
  beforeAll(async () => {
    R = await import('../../src/lib/server/sponsor-report'); L = await import('../../src/lib/server/releases'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [a, b, pro] = [await one('admin'), await one('admin'), await one('expert')];
    q = (await import('../../src/lib/server/transparency')).quarters()[0]; day = `${q.slice(0, 4)}-${String(Number(q.slice(6)) * 3 - 1).padStart(2, '0')}-10`;
    return async () => { await db.query(`DELETE FROM operational.sponsors WHERE name LIKE 'Made-up sr %'`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'sr\\_%'`); await db.end(); };
  });

  it('the check: ten in it, ten not in it, rounded down, and never the same ten twice', () => {
    const t = (m: number, s: number) => { const x = R.safeTotals(m, s); return [x.joined, x.sessions]; };
    expect(t(9, 9)).toEqual([null, null]); expect(t(10, 0)).toEqual([10, null]); expect(t(19, 10)).toEqual([10, null]); expect(t(25, 25), 'all of them').toEqual([20, null]); expect(t(25, 16), 'nine did not').toEqual([20, null]); expect(t(25, 15)).toEqual([20, 10]); expect(t(48, 9)).toEqual([40, null]); expect(t(48, 29)).toEqual([40, 20]);
    // whatever is shown, there are always at least ten men on each side of it
    for (let m = 0; m < 70; m++) for (let s = 0; s <= m; s++) { const x = R.safeTotals(m, s); if (x.sessions !== null) { expect(s).toBeGreaterThanOrEqual(10); expect(m - s).toBeGreaterThanOrEqual(10); expect(x.sessions).toBeLessThan(x.joined!); } }
  });
  it('only sessions that happened, in those months, after he joined; and a man who asked to be deleted is not counted', async () => {
    const { id, who } = await sponsor(24, 12); expect(await R.draft(a, id, q)).toEqual({ joined: 20, sessions: 10, huddles: null });
    await db.query(`UPDATE operational.bookings SET not_met_at = now() WHERE member_account_id = ANY($1)`, [who.slice(0, 3).map((m) => m.accountId)]); expect((await R.draft(a, id, q))!.sessions, 'nine are left').toBeNull();
    for (const m of who.slice(12, 15)) { await book(m, day, 'cancelled'); await book(m, '2020-02-10'); } expect((await R.draft(a, id, q))!.sessions).toBeNull(); await book(who[12], day); expect((await R.draft(a, id, q))!.sessions).toBe(10);
    await db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = ANY($1)', [who.slice(18).map((m) => m.accountId)]); expect(await R.draft(a, id, q)).toEqual({ joined: 10, sessions: null, huddles: null });
    const late = await sponsor(24, 12, day, '2020-02-10'); expect((await R.draft(a, late.id, q))!.sessions, 'before he joined').toBeNull(); const next = await sponsor(12, 0, new Date().toISOString().slice(0, 10)); expect((await R.draft(a, next.id, q))!.joined, 'joined after those months').toBeNull();
  });
  it('two admins, one report for a quarter, then a link that is kept as a fingerprint', async () => {
    const { id } = await sponsor(24, 12), row = async () => (await db.query('SELECT * FROM operational.sponsor_reports WHERE sponsor_id = $1 ORDER BY sent_at DESC', [id])).rows, find = async () => (await L.releases(b)).waiting.filter((x) => x.study === id);
    expect(await R.sendReport(a, id, '2020-Q1')).toEqual({ ok: false, reason: 'not_yet' }); expect(await R.sendReport(a, id, q)).toEqual({ ok: true }); expect(await R.sendReport(b, id, q)).toEqual({ ok: false, reason: 'already' }); const r = (await row())[0]; expect(await find()).toMatchObject([{ kind: 'sponsor', state: 'waiting', mine: false }]);
    expect(await R.makeLink(b, r.id), 'nobody agreed yet').toEqual({ ok: false, reason: 'gone' }); expect(await R.decideReport(a, r.id, 'agreed')).toEqual({ ok: false, reason: 'own' }); expect(await R.decideReport(b, r.id, 'withdrawn')).toEqual({ ok: false, reason: 'gone' }); expect(await R.decideReport(b, r.id, 'refused')).toEqual({ ok: false, reason: 'no_reason' });
    await expect(db.query(`UPDATE operational.sponsor_reports SET outcome = 'agreed', decided_at = now(), decided_by = sent_by WHERE id = $1`, [r.id]), 'the database refuses it too').rejects.toThrow(/check constraint/);
    expect(await R.decideReport(b, r.id, 'agreed')).toEqual({ ok: true }); expect(await find()).toEqual([]); const k = await R.makeLink(a, r.id); if (!k.ok) throw new Error(k.reason); expect(JSON.stringify(await row())).not.toContain(k.code);
    const seen = (await R.readReport(k.code))!; expect(seen).toMatchObject({ joined: 20, sessions: 10, quarter: q }); expect(Object.keys(seen).sort()).toEqual(['at', 'huddles', 'joined', 'quarter', 'sessions', 'sponsor', 'until']);
    const k2 = await R.makeLink(b, r.id); if (!k2.ok) throw new Error(k2.reason); expect(await R.readReport(k.code), 'a new link ends the old one').toBeNull(); expect(await R.readReport(k2.code)).not.toBeNull();
    await db.query(`UPDATE operational.sponsor_reports SET link_until = now() - interval '1 minute' WHERE id = $1`, [r.id]); expect(await R.readReport(k2.code)).toBeNull(); const k3 = await R.makeLink(a, r.id); if (!k3.ok) throw new Error(k3.reason);
    expect(await R.endLink(b, r.id)).toEqual({ ok: true }); expect(await R.readReport(k3.code)).toBeNull(); expect(await R.endLink(b, r.id)).toEqual({ ok: false, reason: 'gone' }); expect(await R.readReport('never-made')).toBeNull();
    const out = await L.wentOut(); expect(out.some((x) => x.kind === 'sponsor' && x.quarter === q)).toBe(true); for (const x of out) expect(Object.keys(x).sort(), 'the public list never says whose').toEqual(['at', 'kind', 'quarter']);
  });
  it('F479: the other admin is led to the list it waits in, and the one who sent it hears the answer, not of taking it back', async () => {
    const [me, other] = [await one('admin'), await one('admin')], told = async (w: Me) => (await db.query(`SELECT why FROM operational.notifications WHERE account_id = $1`, [w.accountId])).rows.map((r) => r.why), last = async (id: string) => (await db.query('SELECT id FROM operational.sponsor_reports WHERE sponsor_id = $1 AND outcome IS NULL', [id])).rows[0].id;
    const { id } = await sponsor(24, 12); expect(await R.sendReport(me, id, q)).toEqual({ ok: true }); await expect.poll(() => told(other)).toEqual(['releaseAsked']); await R.decideReport(me, await last(id), 'withdrawn');
    expect(await R.sendReport(me, id, q)).toEqual({ ok: true }); expect(await R.decideReport(other, await last(id), 'refused', 'Wrong months.')).toEqual({ ok: true }); await expect.poll(() => told(me)).toEqual(['releaseDone']);
  });
  it('a small group has nothing to send, and only an admin can do any of it', async () => {
    const { id } = await sponsor(9, 9); expect(await R.sendReport(a, id, q)).toEqual({ ok: false, reason: 'small' }); await expect(db.query('INSERT INTO operational.sponsor_reports (sponsor_id, quarter, joined) VALUES ($1, $2, 9)', [id, q])).rejects.toThrow(/check constraint/);
    for (const role of ['member', 'expert', 'moderator']) { const m = await one(role); await expect(R.draft(m, id, q)).rejects.toThrow('forbidden'); await expect(R.reportsFor(m, id)).rejects.toThrow('forbidden'); for (const x of [R.sendReport(m, id, q), R.decideReport(m, id, 'agreed'), R.makeLink(m, id), R.endLink(m, id)]) expect(await x).toEqual({ ok: false, reason: 'forbidden' }); }
  });
});
