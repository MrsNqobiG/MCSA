import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F462 (GM-35, ST-22) — a grootman asks for his account to be deleted: that is stepping back, so his men are not left with nobody and no word. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 grootman-delete SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('a grootman who deletes his account (Tier 1)', () => {
  let rights: typeof import('../../src/lib/server/rights'), sb: typeof import('../../src/lib/server/grootman-step-back'), g: typeof import('../../src/lib/server/grootman'), n: typeof import('../../src/lib/server/notifications'), db: pg.Client;
  const person = async (role = 'member') => { const handle = 'gd_' + randomBytes(4).toString('hex'); return { handle, role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id as string }; };
  const pair = async () => { const groot = await person(), man = await person(); await db.query('INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)', [man.accountId, groot.accountId]); return { groot, man }; };
  const told = async (id: string) => (await n.listNotifications(id)).map((x) => x.why);
  const pass = (id: string) => db.query(`UPDATE operational.grootman_step_backs SET takes_effect_at = now() - interval '1 minute' WHERE grootman_id = $1`, [id]);
  beforeAll(async () => {
    [rights, sb, g, n] = await Promise.all([import('../../src/lib/server/rights'), import('../../src/lib/server/grootman-step-back'), import('../../src/lib/server/grootman'), import('../../src/lib/server/notifications')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); return async () => { await db.end(); };
  });

  it('the team sees at once which man that leaves; when the undo time is over the man is told, once', async () => {
    const { groot, man } = await pair(), admin = await person('admin'); await rights.requestDeletion(groot.accountId);
    expect((await sb.leavingGrootmen(admin)).find((x) => x.grootman === groot.handle)?.men).toEqual([man.handle]);
    expect((await g.myGrootman(man.accountId))?.handle).toBe(groot.handle);
    await pass(groot.accountId); await sb.finishStepBacks(); await sb.finishStepBacks();
    expect(await g.myGrootman(man.accountId)).toBeNull(); await expect.poll(() => told(man.accountId)).toEqual(['grootStepped']);
  });
  it('he keeps his account in time: his men stay his, and nobody was told; too late, they are gone', async () => {
    const a = await pair(); await rights.requestDeletion(a.groot.accountId); expect(await rights.cancelDeletion(a.groot.accountId)).toBe(true);
    expect(await sb.steppingBack(a.groot.accountId)).toBeNull(); await sb.finishStepBacks(); expect((await g.myGrootman(a.man.accountId))?.handle).toBe(a.groot.handle); expect(await told(a.man.accountId)).toEqual([]);
    const b = await pair(); await rights.requestDeletion(b.groot.accountId); await pass(b.groot.accountId); await sb.finishStepBacks();
    expect(await rights.cancelDeletion(b.groot.accountId)).toBe(true); expect((await sb.steppingBack(b.groot.accountId))?.done).toBe(true); expect(await g.myGrootman(b.man.accountId)).toBeNull();
  });
  it('he had stepped back himself first: keeping his account does not undo that', async () => {
    const { groot } = await pair(); expect(await sb.stepBack(groot.accountId)).toBe(true); await rights.requestDeletion(groot.accountId); await rights.cancelDeletion(groot.accountId);
    expect(await sb.steppingBack(groot.accountId)).not.toBeNull();
  });
  it('a request that got through while the rest failed is caught up later', async () => {
    const { groot } = await pair(); await db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [groot.accountId]);
    await sb.finishStepBacks(); expect(await sb.steppingBack(groot.accountId)).toMatchObject({ done: false });
  });
  it('a man who is nobody\'s grootman gets no such row', async () => {
    const { man } = await pair(); await rights.requestDeletion(man.accountId); await sb.finishStepBacks(); expect(await sb.steppingBack(man.accountId)).toBeNull();
  });
});
