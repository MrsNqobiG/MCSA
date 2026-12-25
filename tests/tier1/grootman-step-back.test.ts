import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F151 (GM-35, GM-32) — a grootman steps back for good. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-step-back SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a grootman steps back', () => {
  let id: typeof import('../../src/lib/server/identity'), s: typeof import('../../src/lib/server/grootman-step-back'), m: typeof import('../../src/lib/server/grootman-match');
  let gm: typeof import('../../src/lib/server/grootman'), n: typeof import('../../src/lib/server/notifications'), rights: typeof import('../../src/lib/server/rights'), log: typeof import('../../src/lib/server/access-log');
  let op: pg.Pool;
  type Man = { id: string; handle: string };
  const join = async (): Promise<Man> => {
    const handle = 'S_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pair = (a: Man, g: Man) => op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [a.id, g.id]);
  const heard = async (who: Man, why: string) => (await n.listNotifications(who.id)).filter((k) => k.why === why).length;
  const windowOver = (g: Man) => op.query(`UPDATE operational.grootman_step_backs SET takes_effect_at = now() - interval '1 minute' WHERE grootman_id = $1`, [g.id]);
  beforeAll(async () => {
    [id, s, m, gm, n, rights, log] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/grootman-step-back'), import('../../src/lib/server/grootman-match'), import('../../src/lib/server/grootman'), import('../../src/lib/server/notifications'), import('../../src/lib/server/rights'), import('../../src/lib/server/access-log')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('until the window ends his men keep him and hear nothing; then it ends once, and each is told how to ask for another', async () => {
    const [g, a, b] = [await join(), await join(), await join()];
    await pair(a, g); await pair(b, g);
    expect(await s.stepBack(g.id)).toBe(true);
    expect(await s.stepBack(g.id)).toBe(false); // a second tap starts nothing new
    await s.finishStepBacks();
    expect((await gm.myGrootman(a.id))?.handle).toBe(g.handle);
    expect(await heard(a, 'grootStepped')).toBe(0);
    await windowOver(g);
    await Promise.all([s.finishStepBacks(), s.finishStepBacks(), s.finishStepBacks()]);
    expect(await gm.myGrootman(a.id)).toBeNull(); expect(await gm.myMen(g.id)).toEqual([]);
    await expect.poll(async () => [await heard(a, 'grootStepped'), await heard(b, 'grootStepped')]).toEqual([1, 1]);
    expect((await n.listNotifications(a.id)).find((k) => k.why === 'grootStepped')).toMatchObject({ href: '/grootman/ask' });
    expect(await s.steppingBack(g.id)).toMatchObject({ done: true });
  });

  it('undone in time, nothing ends; back later, he starts with nobody', async () => {
    const [g, a] = [await join(), await join()];
    await pair(a, g);
    await s.stepBack(g.id);
    expect(await s.stepIn(g.id)).toBe(true); expect(await s.stepIn(g.id)).toBe(false);
    await s.finishStepBacks();
    expect((await gm.myGrootman(a.id))?.handle).toBe(g.handle);
    await s.stepBack(g.id); await windowOver(g); await s.finishStepBacks();
    expect(await s.stepIn(g.id)).toBe(true);
    expect(await gm.myMen(g.id)).toEqual([]);
    expect(await s.steppingBack(g.id)).toBeNull();
  });

  it('from the first tap nobody new is given to him, and a man he was asked about goes back in the line', async () => {
    const [g, old, waits, admin] = [await join(), await join(), await join(), await join()];
    await pair(old, g);
    const seen = async () => (await m.waitingMen({ accountId: admin.id, role: 'admin' })).find((w) => w.handle === waits.handle)!;
    await m.askForGrootman(waits.id, null);
    expect(await m.suggest(admin.id, (await seen()).askId, g.handle)).toBe(true);
    await s.stepBack(g.id);
    expect(await m.myOffers(g.id)).toEqual([]);
    expect(await m.myAsk(waits.id)).toMatchObject({ offer: null });
    await expect.poll(() => heard(waits, 'grootStillLooking')).toBe(1);
    // and another man who asks is never shown him
    const later = await join(); await m.askForGrootman(later.id, null);
    const row = (await m.waitingMen({ accountId: admin.id, role: 'admin' })).find((w) => w.handle === later.handle)!;
    expect(row.free.map((f) => f.handle)).not.toContain(g.handle);
    expect(await m.suggest(admin.id, row.askId, g.handle)).toBe(false);
  });

  it('a man who never walked with anyone has nothing to step back from', async () => {
    const man = await join();
    expect(await s.wasGrootman(man.id)).toBe(false);
    expect(await s.stepBack(man.id)).toBe(false);
    expect(await s.steppingBack(man.id)).toBeNull();
  });

  it('an admin sees who is going and which men that leaves, and both see the read; it is in his copy and goes with his account', async () => {
    const [g, a, admin] = [await join(), await join(), await join()];
    await pair(a, g); await s.stepBack(g.id);
    expect((await s.leavingGrootmen({ accountId: admin.id, role: 'admin' })).find((x) => x.grootman === g.handle)).toMatchObject({ men: [a.handle] });
    for (const who of [g, a]) expect((await log.accessLogFor(who.id)).map((k) => k.purpose)).toContain('saw that a grootman is stepping back, and who walks with him');
    expect((await rights.exportData(g.id) as unknown as { grootman: { steppedBack: object } }).grootman.steppedBack).toMatchObject({ done: false });
    await op.query('DELETE FROM operational.accounts WHERE id = $1', [g.id]);
    expect((await op.query('SELECT 1 FROM operational.grootman_step_backs WHERE grootman_id = $1', [g.id])).rowCount).toBe(0);
  });
});
