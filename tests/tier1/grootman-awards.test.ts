import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/crews-community.v0.json';

/** F252 (GM-28) — every grootman gets exactly one, privately chosen, and nobody can work out who suggested what. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 grootman-awards SKIPPED: database not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('grootman awards (Tier 1)', () => {
  let A: typeof import('../../src/lib/server/grootman-awards'), db: pg.Client; type Man = { id: string; h: string }; const N = cfg.crews.awardNames, JAN = new Date('2031-01-15T10:00:00Z'), FEB = new Date('2031-02-02T10:00:00Z');
  const man = async (): Promise<Man> => { const h = `ga_${randomBytes(5).toString('hex')}`; return { h, id: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, [h])).rows[0].id }; };
  const pair = async (g: Man, m: Man) => { await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [m.id, g.id]); };
  const say = (from: Man, to: Man, name: string, now = JAN) => A.suggestForGrootmen(from.id, [{ handle: to.h, name }], now), mine = async (g: Man, now = FEB) => (await A.grootAwards(g.id, now)).mine;
  beforeAll(async () => { A = await import('../../src/lib/server/grootman-awards'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
    // the other tests' pairs rest while these run, and come back after
    const others = (await db.query(`SELECT id FROM operational.mentorship WHERE status = 'active'`)).rows.map((r) => r.id);
    return async () => { await db.query('DELETE FROM operational.crew_award_names'); await db.query(`UPDATE operational.mentorship SET status = 'active' WHERE id = ANY($1)`, [others]); await db.end(); }; });
  beforeEach(async () => { await db.query('DELETE FROM operational.grootman_awards'); await db.query('DELETE FROM operational.grootman_award_picks'); await db.query(`UPDATE operational.mentorship SET status = 'ended'`); await db.query('DELETE FROM operational.crew_award_names'); for (const n of N) await db.query('INSERT INTO operational.crew_award_names (name, ok) VALUES ($1, true)', [n]); });

  it('the name most of his men picked is his next month; every other grootman gets exactly one too', async () => {
    const [g, o] = [await man(), await man()], men = [await man(), await man(), await man()]; for (const m of men) await pair(g, m); await pair(o, await man());
    expect(await say(men[0], g, N[2])).toEqual({ ok: true, skipped: 0 }); await say(men[1], g, N[2]); await say(o, g, N[1]); expect(await mine(g, JAN)).toHaveLength(1); // January's own, given with no suggestions
    expect((await mine(g))[0]).toEqual({ month: '2031-02-01', name: N[2] }); expect((await mine(o)).filter((a) => a.month === '2031-02-01')).toHaveLength(1);
    const both = await Promise.all([mine(g), mine(o), mine(g)]); expect(both[0]).toEqual(both[2]); expect((await db.query(`SELECT count(*)::int AS n FROM operational.grootman_awards WHERE month = '2031-02-01'`)).rows[0].n).toBe(2);
    expect(JSON.stringify(await A.grootAwards(g.id, FEB))).not.toContain(men[0].h); // never who
  });
  it('fewer than four could have suggested: what they picked is not used, so he cannot work out who did', async () => {
    const g = await man(), m = await man(); await pair(g, m); await say(m, g, N[3]); expect((await mine(g))[0].name).toBe(N[0]); // the app's own pick, whatever he said
  });
  it('F265: only men who could suggest while the picks were open count: not a paused, blocked or leaving one, and not one who came since', async () => {
    const g = await man(), m = await man(), others = [await man(), await man(), await man()]; await pair(g, m); for (const o of others) await pair(o, await man()); const all = async () => { await db.query('DELETE FROM operational.grootman_awards'); return (await mine(g))[0].name; };
    await say(m, g, N[5]); expect(await all()).toBe(N[5]); // four could; the app's own picks for four grootmen never reach the last name
    const { rows } = await db.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref) VALUES ($1, 'member', $2) RETURNING id`, [m.id, others[0].h]); expect(await all()).not.toBe(N[5]); await db.query('DELETE FROM operational.reports WHERE id = $1', [rows[0].id]); expect(await all()).toBe(N[5]);
    await db.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [g.id, others[1].id]); expect(await all()).not.toBe(N[5]); await db.query('DELETE FROM operational.dm_blocks WHERE blocker_id = $1', [g.id]);
    await db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [others[2].id]); expect(await all()).not.toBe(N[5]); await db.query('UPDATE operational.accounts SET deletion_requested_at = NULL WHERE id = $1', [others[2].id]);
    await db.query(`UPDATE operational.mentorship SET created = '2031-02-01T08:00:00+02' WHERE grootman_id = $1`, [others[0].id]); expect(await all()).not.toBe(N[5]); await db.query(`UPDATE operational.mentorship SET created = '2031-01-31T23:00:00+02' WHERE grootman_id = $1`, [others[0].id]); expect(await all()).toBe(N[5]);
  });
  it('only his own men and other grootmen may suggest; never himself, a stranger, a man he no longer walks with, or past a block', async () => {
    const g = await man(), o = await man(), m = await man(), x = await man(); await pair(g, m); await pair(o, await man());
    expect(await say(x, g, N[0])).toEqual({ ok: false, reason: 'nobody' }); expect(await say(m, o, N[0])).toEqual({ ok: true, skipped: 1 }); expect(await say(g, g, N[0])).toEqual({ ok: true, skipped: 1 }); expect(await say(m, g, 'A name nobody read')).toEqual({ ok: true, skipped: 1 });
    expect((await A.grootAwards(m.id, JAN)).men.map((k) => k.handle)).toEqual([g.h]); expect((await A.grootAwards(g.id, JAN)).men.map((k) => k.handle)).toEqual([o.h]); expect(await A.grootAwards(x.id, JAN)).toMatchObject({ groot: false, men: [], mine: [] });
    await db.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [g.id, m.id]); expect(await say(m, g, N[0])).toEqual({ ok: false, reason: 'nobody' });
    await db.query(`UPDATE operational.mentorship SET status = 'ended' WHERE grootman_id = $1`, [o.id]); expect(await say(o, g, N[0])).toEqual({ ok: false, reason: 'nobody' });
    expect(await A.suggestForGrootmen(m.id, [{ handle: g.h, name: N[0] }, { handle: g.h.toUpperCase(), name: N[1] }], JAN)).toEqual({ ok: false, reason: 'twice' });
  });
  it('a new grootman starts the month after; a name taken back is replaced; too few approved names and nothing runs', async () => {
    const g = await man(), m = await man(); await pair(g, m); await db.query(`UPDATE operational.mentorship SET created = '2031-02-01T08:00:00+02' WHERE grootman_id = $1`, [g.id]); expect(await mine(g)).toEqual([]);
    expect(await mine(g, new Date('2031-02-28T21:59:00Z'))).toEqual([]); const [a] = await mine(g, new Date('2031-02-28T22:00:00Z')); expect(a.month).toBe('2031-03-01'); // midnight in South Africa
    const MAR = new Date('2031-03-05T10:00:00Z'); await db.query('UPDATE operational.crew_award_names SET ok = false WHERE name = $1', [a.name]); const [b] = await mine(g, MAR); expect(b.month).toBe('2031-03-01'); expect(b.name).not.toBe(a.name);
    await db.query('UPDATE operational.crew_award_names SET ok = false'); expect(await A.grootAwards(g.id, MAR)).toMatchObject({ running: false, mine: [], men: [] }); expect(await say(m, g, N[0], MAR)).toEqual({ ok: false, reason: 'off' });
  });
  it('while his role is paused he gets none and nobody is asked; when it opens again the same month he is not left out', async () => {
    const g = await man(), m = await man(), o = await man(); await pair(g, m); await pair(o, await man()); const { rows } = await db.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref) VALUES ($1, 'member', $2) RETURNING id`, [m.id, g.h]);
    expect((await A.grootAwards(m.id, FEB)).men).toEqual([]); expect(await mine(o)).toHaveLength(1); expect(await mine(g)).toEqual([]); await db.query(`UPDATE operational.reports SET status = 'kept', decided_at = now(), decided_by = $2, decision_note = 'looked at' WHERE id = $1`, [rows[0].id, o.id]); expect(await mine(g)).toHaveLength(1);
  });
  it('his data goes with him: in his download without the other man, and gone with his account', async () => {
    const g = await man(), m = await man(); await pair(g, m); await say(m, g, N[1]); await mine(g); const his = await A.grootAwardsExport(m.id); expect(his).toEqual({ given: [], youSuggested: [{ month: '2031-01-01', name: N[1] }] }); expect((await A.grootAwardsExport(g.id)).given).toHaveLength(1); expect(JSON.stringify(await A.grootAwardsExport(g.id))).not.toContain(m.h);
    await db.query('DELETE FROM operational.accounts WHERE id = $1', [m.id]); expect((await db.query('SELECT 1 FROM operational.grootman_award_picks')).rowCount).toBe(0);
  });
});
