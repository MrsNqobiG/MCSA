import { letterRead } from '../helpers/made-up-letter';
import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * F271 (N76, with the checks of RS-04 and the two admins of N68). Real database.
 * The rule: a researcher sends code and gets back only a checked table. No small group, no way to work one out, no result on one admin's word,
 * and the uncovered numbers are kept nowhere.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 research requests SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('research requests', () => {
  let T: typeof import('../../src/lib/server/studies'), R: typeof import('../../src/lib/server/research-requests'), db: pg.Client; type Me = { accountId: string; role: string }; let a: Me, b: Me;
  const one = async (role = 'member'): Promise<Me> => ({ role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [`rq_${randomBytes(5).toString('hex')}`, role])).rows[0].id });
  const study = async (open = true) => { const r = await T.startStudy(a, 'B', 'Made-up request study'); if (!r.ok) throw new Error(r.reason); await T.saveStudy(a, r.id, 1, { title: 'Made-up request study', about: 'x', collects: 'x', ethicsBy: 'x', ethicsRef: 'x' }); if (open) await letterRead(a, b, r.id); if (open) expect(await T.openStudy(b, r.id, 2, 'x')).toEqual({ ok: true }); return r.id; };
  const link = async (sid: string) => { const r = await R.makeRequest(a, sid, 'Made-up team'); if (!r.ok) throw new Error(r.reason); return r; };
  const sent = async (sid: string) => { const r = await link(sid); expect(await R.sendCode(r.code, 'Do groups differ?', 'SELECT 1')).toEqual({ ok: true }); return r; };
  const row = async (id: string) => (await db.query('SELECT * FROM operational.research_requests WHERE id = $1', [id])).rows[0];
  beforeAll(async () => {
    T = await import('../../src/lib/server/studies'); R = await import('../../src/lib/server/research-requests'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [a, b] = [await one('admin'), await one('admin')];
    return async () => { await db.query(`DELETE FROM operational.studies WHERE title = 'Made-up request study'`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'rq\\_%'`); await db.end(); };
  });

  it('the table: small groups hidden, the rest rounded, and one hidden group never stands alone', () => {
    const c = (t: string) => { const r = R.checkTable(t); return r.ok ? r.rows.map((x) => x.n) : r.reason; };
    expect(c('A, 9\nB, 4\nC, 31')).toEqual([null, null, 30]); expect(c('A, 9\nB, 12\nC, 31'), 'the next smallest goes too').toEqual([null, null, 30]); expect(c('A, 0\nB, 12\nC, 31'), 'a zero is a small group').toEqual([null, null, 30]); expect(c('A, 13\nB, 31')).toEqual([15, 30]);
    for (const t of ['A', 'A, x', 'A, -4', 'A, 1.5', 'A, 12%', ', 12', '']) expect(c(t), t).toBe('bad_table'); expect(c('A, 12\na , 14'), 'the same group twice').toBe('bad_table'); expect(c('Total, 40\nA, 40'), 'a total gives hidden groups away').toBe('no_totals');
    // F449: one group with nearly everybody gives every man in the table away; exactly nine in ten is let through, and one group alone is only a count
    for (const t of ['Yes, 91\nNo, 9', 'Yes, 400\nNo, 20\nMaybe, 20', 'Yes, 40\nNo, 0']) expect(c(t), t).toBe('dominant'); expect(c('Yes, 90\nNo, 10')).toEqual([90, 10]); expect(c('Men, 40')).toEqual([40]); expect(c('A, 0\nB, 0')).toEqual([null, null]);
    expect(R.checkTable(Array.from({ length: 41 }, (_, i) => `G${i}, 20`).join('\n')).ok).toBe(false);
  });

  it('a link needs an open study and an admin, is kept only as a fingerprint, and takes code once', async () => {
    const id = await study(); expect(await R.makeRequest(a, await study(false), 'x')).toEqual({ ok: false, reason: 'moved' }); for (const who of [await one(), await one('expert'), await one('moderator')]) expect(await R.makeRequest(who, id, 'x')).toEqual({ ok: false, reason: 'forbidden' });
    const r = await link(id); expect(JSON.stringify(await row(r.id))).not.toContain(r.code); expect(await R.readRequest('no-such-code')).toBeNull(); expect((await R.readRequest(r.code))!.state).toBe('waiting');
    expect(await R.sendCode(r.code, ' ', 'x')).toEqual({ ok: false, reason: 'not_ready' }); expect(await R.sendCode(r.code, 'q', 'x'.repeat(R.MOST.code + 1))).toEqual({ ok: false, reason: 'too_long' }); expect(await R.sendCode(r.code, 'q', 'first')).toEqual({ ok: true }); expect(await R.sendCode(r.code, 'q', 'second')).toEqual({ ok: false, reason: 'moved' }); expect((await row(r.id)).code).toBe('first');
    const late = await link(id); await db.query(`UPDATE operational.research_requests SET runs_out_at = now() - interval '1 minute' WHERE id = $1`, [late.id]); expect((await R.readRequest(late.code))!.state).toBe('over'); expect(await R.sendCode(late.code, 'q', 'x')).toEqual({ ok: false, reason: 'moved' });
    const shut = await link(id); await T.closeStudy(a, id); expect(await R.sendCode(shut.code, 'q', 'x')).toEqual({ ok: false, reason: 'moved' });
  });

  it('F376 (RS-01): the log holds every request of every study, what waits for a person first; admins only', async () => {
    const [s1, s2] = [await study(), await study()], before = await R.requestLog(a), idle = await link(s1), asked = await sent(s2), later = await link(s2), now = await R.requestLog(a); expect({ total: now.total - before.total, open: now.open - before.open }).toEqual({ total: 3, open: 1 });
    const all = []; for (let p = 1; ; p++) { const r = await R.requestLog(a, p); if (!r.list.length) break; expect(r.list.length).toBeLessThanOrEqual(R.LOG_PAGE); all.push(...r.list); } const ids = all.map((x) => x.id); expect(ids).toHaveLength(now.total); expect(new Set(ids).size).toBe(now.total);
    expect(ids.indexOf(asked.id)).toBeLessThan(ids.indexOf(later.id)); expect(ids.indexOf(later.id)).toBeLessThan(ids.indexOf(idle.id)); expect(all.find((x) => x.id === asked.id)).toMatchObject({ question: 'Do groups differ?', team: 'Made-up team', state: 'submitted' }); expect(JSON.stringify(all)).not.toContain('SELECT 1');
    for (const who of [await one(), await one('expert'), await one('moderator'), { accountId: (await one()).accountId, role: 'admin' }]) await expect(R.requestLog(who)).rejects.toThrow('forbidden');
  });

  it('one admin checks, a different one releases; the researcher sees nothing before that, and the uncovered numbers are kept nowhere', async () => {
    const r = await sent(await study()); expect(await R.setResult(a, r.id, 'How often', 'A, 40')).toEqual({ ok: false, reason: 'moved' }); expect(await R.startRun(a, r.id)).toBe(true); expect((await R.readRequest(r.code))!.state).toBe('running');
    expect(await R.setResult(a, r.id, 'Made-up counts', 'North, 7\nSouth, 43\nEast, 58')).toEqual({ ok: true }); expect(await R.readRequest(r.code)).toMatchObject({ state: 'checking', method: null, rows: null });
    expect(await R.release(a, r.id)).toEqual({ ok: false, reason: 'yours' }); expect(await R.release(await one('moderator'), r.id)).toEqual({ ok: false, reason: 'forbidden' }); expect((await R.readRequest(r.code))!.rows).toBeNull(); expect(await R.release(b, r.id)).toEqual({ ok: true });
    expect(await R.readRequest(r.code)).toMatchObject({ state: 'released', method: 'Made-up counts', rows: [{ label: 'North', n: null }, { label: 'South', n: null }, { label: 'East', n: 60 }] });
    expect(JSON.stringify((await row(r.id)).rows)).toBe(JSON.stringify([{ n: null, label: 'North' }, { n: null, label: 'South' }, { n: 60, label: 'East' }])); await expect(db.query(`UPDATE operational.research_requests SET released_by = checked_by WHERE id = $1`, [r.id])).rejects.toThrow('check constraint');
    const log = (await db.query(`SELECT event_type, meta FROM audit.log WHERE event_type LIKE 'research.%' AND meta::text LIKE $1`, [`%${r.id}%`])).rows; expect(log.map((x) => x.event_type).sort()).toEqual(['research.checked', 'research.code_sent', 'research.link_made', 'research.released', 'research.run_started']); expect(JSON.stringify(log)).not.toMatch(/SELECT 1|North|Do groups/);
  });

  it('a group released before with another number is refused: two answers together could show one man', async () => {
    const sid = await study(), go = async (t: string) => { const r = await sent(sid); await R.startRun(a, r.id); return { r, said: await R.setResult(a, r.id, 'm', t) }; };
    const first = await go('North, 40\nSouth, 43'); expect(first.said).toEqual({ ok: true }); await R.release(b, first.r.id); expect((await go(' north , 52\nWest, 90')).said).toEqual({ ok: false, reason: 'overlaps' }); expect((await go('North, 41\nWest, 90')).said).toEqual({ ok: true });
    // two that wait at the same time: the second release looks again
    const other = await study(), wait = async (t: string) => { const r = await sent(other); await R.startRun(a, r.id); expect(await R.setResult(a, r.id, 'm', t)).toEqual({ ok: true }); return r.id; }, x = await wait('North, 40'), y = await wait('North, 60');
    expect((await Promise.all([R.release(b, x), R.release(b, y)])).map((s) => (s.ok ? 'ok' : s.reason)).sort()).toEqual(['ok', 'overlaps']);
  });

  it('an admin can say no with a reason, the researcher reads it, and nothing more happens to it', async () => {
    const r = await sent(await study()); expect(await R.refuse(a, r.id, ' ')).toEqual({ ok: false, reason: 'no_reason' }); expect(await R.refuse(a, r.id, 'Too close to one man.')).toEqual({ ok: true }); expect(await R.readRequest(r.code)).toMatchObject({ state: 'refused', note: 'Too close to one man.' }); expect(await R.startRun(a, r.id)).toBe(false); expect(await R.refuse(b, r.id, 'x')).toEqual({ ok: false, reason: 'moved' });
  });
});
