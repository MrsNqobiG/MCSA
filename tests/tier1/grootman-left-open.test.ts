import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F467 (GM-41, GM-42, HP-25) — what an open offer, a grootman's place and a place on the list do when somebody leaves, or is given a staff role. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 grootman-left-open SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('nothing is left open behind a man who goes (Tier 1)', () => {
  let x: typeof import('../../src/lib/server/grootman-match'), P: typeof import('../../src/lib/server/grootman-places'), rights: typeof import('../../src/lib/server/rights'), ap: typeof import('../../src/lib/server/approvals'), g: typeof import('../../src/lib/server/grootman'), n: typeof import('../../src/lib/server/notifications'), pools: typeof import('../../src/lib/server/session-pools'), db: pg.Pool;
  type One = { accountId: string; handle: string; role: string };
  const one = async (role = 'member'): Promise<One> => { const handle = 'lo_' + randomBytes(5).toString('hex'); return { handle, role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id }; };
  const pair = (m: One, k: One, status = 'active') => db.query('INSERT INTO operational.mentorship (member_id, grootman_id, status) VALUES ($1, $2, $3)', [m.accountId, k.accountId, status]);
  const grootman = async () => { const k = await one(); await pair(await one(), k, 'ended'); return k; };
  const told = async (m: One, why: string) => (await n.listNotifications(m.accountId)).filter((k) => k.why === why).length;
  const row = async (admin: One, k: One) => (await P.caseloads(admin)).find((r) => r.grootman === k.handle);
  const askOf = async (m: One) => (await db.query('SELECT id FROM operational.grootman_asks WHERE member_id = $1 AND closed_at IS NULL', [m.accountId])).rows[0].id as string;
  const matchOf = async (m: One) => (await db.query('SELECT x.id FROM operational.grootman_matches x JOIN operational.grootman_asks k ON k.id = x.ask_id WHERE k.member_id = $1 AND x.closed_at IS NULL', [m.accountId])).rows[0]?.id as string;
  const offered = async (admin: One) => { const m = await one(), k = await grootman(); await x.askForGrootman(m.accountId, null); expect(await x.suggest(admin.accountId, await askOf(m), k.handle)).toBe(true); return { m, k, match: await matchOf(m) }; };
  beforeAll(async () => {
    [x, P, rights, ap, g, n, pools] = await Promise.all([import('../../src/lib/server/grootman-match'), import('../../src/lib/server/grootman-places'), import('../../src/lib/server/rights'), import('../../src/lib/server/approvals'), import('../../src/lib/server/grootman'), import('../../src/lib/server/notifications'), import('../../src/lib/server/session-pools')]);
    db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }); return async () => { await db.query('DELETE FROM operational.general_pool'); await db.end(); };
  });

  it('a man who asks for his account to be deleted frees the place at once; the grootman who said yes is told only that it is not going on; if he stays he waits in the same spot', async () => {
    const admin = await one('admin'), { m, k, match } = await offered(admin); expect(await x.answerMatch({ grootman: k.accountId, matchId: match }, true)).toBe('waiting');
    const since = (await x.myAsk(m.accountId))!.at; await rights.requestDeletion(m.accountId);
    expect(await row(admin, k)).toMatchObject({ men: 0, asked: 0, state: 'free' }); await expect.poll(() => told(k, 'grootNoMatch')).toBe(1);
    await rights.cancelDeletion(m.accountId); expect(await x.myAsk(m.accountId)).toMatchObject({ at: since, offer: null });
    // one who had not answered yet is told nothing: he did nothing
    const b = await offered(admin); await rights.requestDeletion(b.m.accountId); expect((await row(admin, b.k))?.asked).toBe(0); await new Promise((r) => setTimeout(r, 200)); expect(await told(b.k, 'grootNoMatch')).toBe(0);
  });
  it('a yes on a page left open never pairs a man who is leaving', async () => {
    const admin = await one('admin'), { m, k, match } = await offered(admin); await x.answerMatch({ member: m.accountId }, true);
    await db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [m.accountId]);
    expect(await x.answerMatch({ grootman: k.accountId, matchId: match }, true)).toBe('gone'); expect(await g.myGrootman(m.accountId)).toBeNull();
  });
  it('an offer an admin takes back while the last yes is on its way: they are paired or it is taken back, never both', async () => {
    const admin = await one('admin'), { m, k, match } = await offered(admin); await x.answerMatch({ member: m.accountId }, true);
    // hold the row the yes must write, so that the yes has read the offer as open and the admin's press lands in between
    const hold = await db.connect(); let yes: Promise<string>, back: Promise<boolean>;
    try {
      await hold.query('BEGIN'); await hold.query('SELECT 1 FROM operational.grootman_matches WHERE id = $1 FOR UPDATE', [match]);
      const waiting = async () => (await db.query(`SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'`)).rows[0].n as number;
      back = x.withdraw(admin.accountId, await askOf(m)); await expect.poll(waiting).toBe(1);
      yes = x.answerMatch({ grootman: k.accountId, matchId: match }, true); await expect.poll(waiting).toBe(2);
      await hold.query('COMMIT');
    } finally { hold.release(); }
    expect([await back, await yes]).toEqual([true, 'gone']); expect(await g.myGrootman(m.accountId)).toBeNull(); expect((await x.myAsk(m.accountId))?.offer).toBeNull();
  });
  it('a grootman who is given a staff role keeps his men, and an admin still sees them; an offer he had not settled goes back in the line', async () => {
    const [a, b] = [await one('admin'), await one('admin')], { m, k } = await offered(a), his = await one(); await pair(his, k);
    expect((await ap.askRole(a, k.handle, 'moderator', 'screened, he said yes')).ok).toBe(true);
    expect((await ap.approve(b, (await db.query('SELECT id FROM operational.approvals WHERE subject_id = $1 AND outcome IS NULL', [k.accountId])).rows[0].id)).ok).toBe(true);
    expect((await g.myGrootman(his.accountId))?.handle).toBe(k.handle); expect(await row(a, k)).toMatchObject({ men: 1, asked: 0, state: 'staff' });
    expect((await x.myAsk(m.accountId))?.offer).toBeNull(); await expect.poll(() => told(m, 'grootStillLooking')).toBe(1);
    expect((await x.waitingMen(a)).find((w) => w.handle === m.handle)?.free.map((f) => f.handle)).not.toContain(k.handle);
    // staff who walks with nobody is not on the list
    await db.query(`UPDATE operational.mentorship SET status = 'ended' WHERE grootman_id = $1`, [k.accountId]); expect(await row(a, k)).toBeUndefined();
  });
  it('a free session is told to the next man who waits, not to one who is leaving; he has his spot again if he stays', async () => {
    const [admin, a, b] = [await one('admin'), await one(), await one()]; await pools.setGeneral(admin.accountId, 0, 3); await db.query('DELETE FROM operational.session_waits');
    for (const [i, m] of [a, b].entries()) { expect(await pools.joinWait(m.accountId)).toBe(true); await db.query('UPDATE operational.session_waits SET captured_at = now() - make_interval(hours => $2) WHERE account_id = $1', [m.accountId, 9 - i]); }
    await rights.requestDeletion(a.accountId); await pools.setGeneral(admin.accountId, 1, 3); expect(await pools.sweepWaits()).toBe(1);
    await expect.poll(async () => [await told(a, 'free_session'), await told(b, 'free_session')]).toEqual([0, 1]);
    // told, and then he goes: the session is somebody else's to be told about
    const c = await one(); await db.query('INSERT INTO operational.session_waits (account_id) VALUES ($1)', [c.accountId]); await rights.requestDeletion(b.accountId);
    expect(await pools.sweepWaits()).toBe(1); await expect.poll(() => told(c, 'free_session')).toBe(1);
    await rights.cancelDeletion(a.accountId); expect(await pools.waitExport(a.accountId)).toMatchObject({ toldAt: null });
  });
});
