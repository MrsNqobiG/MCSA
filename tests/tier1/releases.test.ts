import { letterRead } from '../helpers/made-up-letter';
import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F366 (N68). Real database. Every kind of release is in the one list, with who checked and who agreed; only an admin reads it, and reading changes nothing. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 releases SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('data releases', () => {
  let T: typeof import('../../src/lib/server/studies'), R: typeof import('../../src/lib/server/research-requests'), F: typeof import('../../src/lib/server/study-findings'), L: typeof import('../../src/lib/server/releases'), db: pg.Client;
  type Me = { accountId: string; role: string; handle: string }; let a: Me, b: Me;
  const one = async (role: string): Promise<Me> => { const handle = `rl_${randomBytes(5).toString('hex')}`; return { role, handle, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id }; };
  const table = async (study: string) => { const r = await R.makeRequest(a, study, 'Made-up team'); if (!r.ok) throw new Error(r.reason); await R.sendCode(r.code, 'q', 'SELECT 1'); await R.startRun(a, r.id); return r.id; };
  beforeAll(async () => {
    [T, R, F, L] = [await import('../../src/lib/server/studies'), await import('../../src/lib/server/research-requests'), await import('../../src/lib/server/study-findings'), await import('../../src/lib/server/releases')];
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [a, b] = [await one('admin'), await one('admin')];
    return async () => { await db.query(`DELETE FROM operational.studies WHERE title = 'Releases made-up study'`); await db.query(`DELETE FROM operational.transparency_reports WHERE quarter = '2031-Q1'`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'rl\\_%'`); await db.end(); };
  });

  it('every kind waits here once it is checked, never before; after the second yes it is out, with both names', async () => {
    const s = await T.startStudy(a, 'B', 'Releases made-up study'); if (!s.ok) throw new Error(s.reason); await T.saveStudy(a, s.id, 1, { title: 'Releases made-up study', about: 'x', collects: 'x', ethicsBy: 'x', ethicsRef: 'x' }); await letterRead(a, b, s.id); await T.openStudy(b, s.id, 2, 'Read it.');
    const id = await table(s.id), find = async (who: Me) => { const r = await L.releases(who); return { waiting: r.waiting.filter((x) => x.study === s.id || x.name === '2031-Q1'), decided: r.decided.filter((x) => x.study === s.id || x.name === '2031-Q1') }; };
    expect(await find(a), 'not checked yet, so it is no release').toEqual({ waiting: [], decided: [] }); const before = await L.releasesWaiting();
    expect(await R.setResult(a, id, 'made-up data', 'A, 12\nB, 31')).toEqual({ ok: true }); expect(await F.writeFinding(b, s.id, { quarter: F.quarters()[0], found: 'Most slept badly.', did: 'Quiet hours start earlier.' })).toEqual({ ok: true });
    const t = (await db.query(`INSERT INTO operational.transparency_reports (quarter, figures, sent_by) VALUES ('2031-Q1', '{}', $1) RETURNING id`, [a.accountId])).rows[0].id;
    expect(await L.releasesWaiting()).toBe(before + 3); const w = (await find(a)).waiting; expect(Object.fromEntries(w.map((x) => [x.kind, [x.first, x.mine]]))).toEqual({ table: [a.handle, true], finding: [b.handle, false], report: [a.handle, true] }); expect(w.map((x) => x.at)).toEqual(w.map((x) => x.at).sort());
    expect((await find(b)).waiting.find((x) => x.kind === 'table')).toMatchObject({ mine: false, name: 'Releases made-up study, for Made-up team' });
    expect(await R.release(b, id)).toEqual({ ok: true }); await db.query(`UPDATE operational.transparency_reports SET outcome = 'refused', decided_by = $2, decided_at = now(), note = 'x' WHERE id = $1`, [t, b.accountId]);
    const d = await find(b); expect(d.waiting.map((x) => x.kind)).toEqual(['finding']); expect(Object.fromEntries(d.decided.map((x) => [x.kind, [x.state, x.first, x.second]]))).toEqual({ table: ['out', a.handle, b.handle], report: ['refused', a.handle, b.handle] });
    const no = await table(s.id); await R.setResult(a, no, 'm', 'C, 20'); expect(await R.refuse(b, no, 'Not this one.')).toEqual({ ok: true }); expect((await find(b)).decided.find((x) => x.id === no)).toMatchObject({ state: 'refused', second: null });
    await db.query(`UPDATE operational.transparency_reports SET outcome = 'withdrawn', note = NULL WHERE id = $1`, [t]); expect((await find(b)).decided.map((x) => x.kind), 'one taken back never left and was never decided').not.toContain('report');
  });
  it('F479: when one is put forward the other admins are told and led to this list; the first one hears when somebody else decided, never of his own doing', async () => {
    const [me, other, mod] = [await one('admin'), await one('admin'), await one('moderator')], { hrefFor } = await import('../../src/lib/server/notifications');
    const told = async (w: Me) => (await db.query(`SELECT why FROM operational.notifications WHERE account_id = $1 AND why LIKE 'release%' ORDER BY why`, [w.accountId])).rows.map((r) => r.why);
    const s = await T.startStudy(me, 'B', 'Releases made-up study'); if (!s.ok) throw new Error(s.reason); await T.saveStudy(me, s.id, 1, { title: 'Releases made-up study', about: 'x', collects: 'x', ethicsBy: 'x', ethicsRef: 'x' }); await letterRead(me, other, s.id); await T.openStudy(other, s.id, 2, 'Read it.');
    const ready = async () => { const id = await table(s.id); expect(await R.setResult(me, id, 'm', 'A, 12\nB, 31')).toEqual({ ok: true }); return id; };
    const out = await ready(); await expect.poll(() => told(other)).toEqual(['releaseAsked']); await R.release(other, out); await expect.poll(() => told(me)).toEqual(['releaseDone']);
    await R.refuse(other, await ready(), 'Not this one.'); await expect.poll(() => told(me)).toEqual(['releaseDone', 'releaseDone']);
    expect(await F.writeFinding(me, s.id, { quarter: F.quarters()[0], found: 'Most slept badly.', did: 'Quiet hours start earlier.' })).toEqual({ ok: true }); await expect.poll(() => told(other)).toEqual(['releaseAsked', 'releaseAsked', 'releaseAsked']);
    const f = (await F.findingsOf(me, s.id))[0]; expect(await F.dropFinding(other, s.id, f.id)).toBe(true); await expect.poll(async () => (await told(me)).length).toBe(3);
    await R.refuse(me, await ready(), 'My own mistake.'); await expect.poll(async () => (await told(other)).length).toBe(4); expect(await told(me)).toHaveLength(3); expect(await told(mod)).toEqual([]);
    for (const why of ['releaseAsked', 'releaseDone'] as const) expect(hrefFor(why, null)).toBe('/admin/releases');
  });
  it('pages: the count is of all of them and no release is on two pages', async () => {
    const s = await T.startStudy(a, 'B', 'Releases made-up study'); if (!s.ok) throw new Error(s.reason);
    await db.query(`INSERT INTO operational.research_requests (study_id, code_hash, team, state, note, question, code, sent_at, runs_out_at) SELECT $1, 'rl' || gen_random_uuid(), 'Team ' || i, 'refused', 'x', 'q', 'c', now(), now() FROM generate_series(1, 25) i`, [s.id]);
    const p = [await L.releases(a), await L.releases(a, 2)], ids = p.flatMap((x) => x.decided.map((y) => y.id)); expect(p[0].decided).toHaveLength(L.PAGE); expect(p[0].total).toBeGreaterThanOrEqual(25); expect(new Set(ids).size).toBe(ids.length); expect((await L.releases(a, 9999)).decided).toEqual([]);
  });
  it('only an admin, checked in the database too', async () => {
    for (const role of ['member', 'expert', 'moderator']) await expect(L.releases(await one(role))).rejects.toThrow('forbidden'); const was = await one('admin'); await db.query(`UPDATE operational.accounts SET role = 'member' WHERE id = $1`, [was.accountId]); await expect(L.releases(was)).rejects.toThrow('forbidden');
  });
});
