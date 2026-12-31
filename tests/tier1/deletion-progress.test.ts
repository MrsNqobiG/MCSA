import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * F380 — one man whose deletion fails must not stop everybody else's: the job did all of them in one change, so one error undid them all, every hour.
 * F381 (N65) — how far the deletions are: waiting, held, late, and whether anything was left behind in the health store. Real database, real job.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 deletion-progress SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the deletion job, one man at a time (Tier 1, F380, F381)', () => {
  let rights: typeof import('../../src/lib/server/rights'), P: typeof import('../../src/lib/server/deletion-progress'), owner: pg.Pool; const made: string[] = [], me = { accountId: randomUUID(), role: 'admin' };
  const man = async (days: number | null) => { const id = randomUUID(); made.push(id); await owner.query(`INSERT INTO operational.accounts (id, handle, pass_hash, role, deletion_requested_at) VALUES ($1, $2, 'x', 'member', now() - make_interval(days => $3::int))`, [id, 'dp_' + id.slice(0, 8), days]); return id; };
  const there = async (id: string) => (await owner.query('SELECT 1 FROM operational.accounts WHERE id = $1', [id])).rowCount === 1;
  const stop = (id: string) => owner.query(`CREATE OR REPLACE FUNCTION operational.dp_stop() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'synthetic'; END $$; DROP TRIGGER IF EXISTS dp_stop ON operational.accounts; CREATE TRIGGER dp_stop BEFORE DELETE ON operational.accounts FOR EACH ROW WHEN (OLD.id = '${id}') EXECUTE FUNCTION operational.dp_stop()`);
  const go = () => owner.query('DROP TRIGGER IF EXISTS dp_stop ON operational.accounts; DROP FUNCTION IF EXISTS operational.dp_stop()');
  beforeAll(async () => { owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }); rights = await import('../../src/lib/server/rights'); P = await import('../../src/lib/server/deletion-progress'); });
  afterAll(async () => { await go(); await owner.query('DELETE FROM clinical.crisis_tickets WHERE raised_by = ANY($1)', [made]); await owner.query('DELETE FROM clinical.checkins WHERE account_ref = ANY($1)', [made]); await owner.query('DELETE FROM operational.accounts WHERE id = ANY($1)', [made]); await owner.end(); });

  it('one that fails is counted and tried again; the others are deleted all the same', async () => {
    const a = await man(400), bad = await man(401), b = await man(399), before = await P.deletionProgress(me); expect(before.late).toBeGreaterThanOrEqual(3); expect(before.lateSince! <= new Date(Date.now() - 370 * 86_400_000).toISOString()).toBe(true);
    await stop(bad); const r = await rights.purgeDueDeletions();
    expect(r.failed).toContain(bad); expect(r.purged).toEqual(expect.arrayContaining([a, b])); expect(r.purged).not.toContain(bad); expect([await there(a), await there(bad), await there(b)]).toEqual([false, true, false]);
    const now = await P.deletionProgress(me); expect(now.late).toBe(before.late - 2); expect(now.gone).toBeGreaterThanOrEqual(before.gone + 2);
    await go(); expect((await rights.purgeDueDeletions()).purged).toContain(bad); expect((await P.deletionProgress(me)).late).toBe(before.late - 3);
  });
  it('F504: when nobody can say whether one man has a help request open, nothing of his is deleted, and the others still are', async () => {
    const a = await man(400), bad = await man(401), b = await man(399), cl = (await import('../../src/lib/server/db')).getPool('clinical'), real = cl.query.bind(cl) as (q: string, v: unknown[]) => Promise<pg.QueryResult>;
    await owner.query(`INSERT INTO clinical.crisis_tickets (raised_by, source, status) VALUES ($1, 'help', 'closed')`, [bad]);
    const down = vi.spyOn(cl, 'query').mockImplementation(((q: string, v: unknown[]) => (q.startsWith('SELECT 1 FROM clinical.crisis_tickets') && v[0] === bad ? Promise.reject(new Error('synthetic')) : real(q, v))) as never);
    try { const r = await rights.purgeDueDeletions(); expect(r.failed).toContain(bad); expect(r.purged).toEqual(expect.arrayContaining([a, b])); expect(r.held).not.toContain(bad); } finally { down.mockRestore(); }
    expect([await there(a), await there(bad), await there(b)]).toEqual([false, true, false]); expect((await owner.query('SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1', [bad])).rowCount).toBe(1);
    expect((await rights.purgeDueDeletions()).purged).toContain(bad);
  });
  it('F511: a man who calls it off while the job is busy with somebody else is answered at once and keeps his account; also one the job has just held', async () => {
    const cl = (await import('../../src/lib/server/db')).getPool('clinical'), real = cl.query.bind(cl) as (q: string, v: unknown[]) => Promise<pg.QueryResult>;
    for (const kind of ['next', 'held'] as const) {
      const two = [await man(400), await man(401)], seen: string[] = []; let off: string = '', said: boolean | string = '';
      if (kind === 'held') for (const id of two) await owner.query(`INSERT INTO clinical.crisis_tickets (raised_by, source) VALUES ($1, 'help')`, [id]);
      const busy = vi.spyOn(cl, 'query').mockImplementation((async (q: string, v: unknown[]) => {
        if (q.startsWith('SELECT 1 FROM clinical.crisis_tickets') && (two as string[]).includes(v[0] as string)) {
          seen.push(v[0] as string);
          if (seen.length === (kind === 'next' ? 1 : 2)) { off = kind === 'next' ? two.find((x) => x !== v[0])! : seen[0]; said = await Promise.race([rights.cancelDeletion(off), new Promise<string>((ok) => setTimeout(() => ok('he waits'), 3000))]); }
        }
        return real(q, v);
      }) as never);
      let r; try { r = await rights.purgeDueDeletions(); } finally { busy.mockRestore(); }
      expect(said, kind).toBe(true); expect(await there(off)).toBe(true); expect(r.purged).not.toContain(off); expect(r.failed).toEqual([]);
      if (kind === 'next') expect(r.purged).toContain(seen[0]);
      expect((await owner.query('SELECT deletion_requested_at FROM operational.accounts WHERE id = $1', [off])).rows[0].deletion_requested_at).toBeNull();
    }
  });
  it('one that is waiting, one that came due just now and one that is held are not called late', async () => {
    const before = await P.deletionProgress(me); await man(1); await man(30); const held = await man(200);
    await owner.query(`INSERT INTO clinical.crisis_tickets (raised_by, source) VALUES ($1, 'help')`, [held]);
    const now = await P.deletionProgress(me); expect(now.waiting).toBe(before.waiting + 1); expect(now.soon).toBe(before.soon + 1); expect(now.held).toBe(before.held + 1); expect(now.late).toBe(before.late);
    expect((await rights.purgeDueDeletions()).held).toContain(held); expect(await there(held)).toBe(true);
  });
  it('something of a deleted man that is still in the health store is counted; nothing says who', async () => {
    const x = await man(400); await rights.purgeDueDeletions(); expect(await there(x)).toBe(false); const before = await P.deletionProgress(me);
    await owner.query(`INSERT INTO clinical.crisis_tickets (raised_by, source, status) VALUES ($1, 'help', 'closed')`, [x]);
    const now = await P.deletionProgress(me); expect(now.left).toBe(before.left + 1); expect(JSON.stringify(now)).not.toContain(x);
    await owner.query('DELETE FROM clinical.crisis_tickets WHERE raised_by = $1', [x]); expect((await P.deletionProgress(me)).left).toBe(before.left);
  });
  it('only an admin', async () => { for (const role of ['member', 'moderator', 'expert']) await expect(P.deletionProgress({ accountId: me.accountId, role })).rejects.toThrow('forbidden'); });
});
