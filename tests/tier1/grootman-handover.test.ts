import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F441 (GM-45) — each man of a grootman who is away is asked once what he wants, and is never told why. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 grootman-handover SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('let him choose', () => {
  let h: typeof import('../../src/lib/server/grootman-handover'), b: typeof import('../../src/lib/server/grootman-break'), k: typeof import('../../src/lib/server/grootman-match'), s: typeof import('../../src/lib/server/grootman-step-back'), n: typeof import('../../src/lib/server/notifications');
  let owner: pg.Client, admin: { accountId: string };
  type Man = { id: string; handle: string };
  const one = async (role = 'member'): Promise<Man> => (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id, handle`, ['ho_' + randomBytes(5).toString('hex'), role])).rows[0];
  const pair = async () => { const [man, g] = [await one(), await one()]; await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [man.id, g.id]); return { man, g }; };
  const heard = async (m: Man) => (await n.listNotifications(m.id)).filter((x) => x.why === 'grootChoice');
  const at = async (g: Man, man: Man) => (await h.handovers())[`${g.handle}/${man.handle}`];
  beforeAll(async () => {
    [h, b, k, s, n] = await Promise.all([import('../../src/lib/server/grootman-handover'), import('../../src/lib/server/grootman-break'), import('../../src/lib/server/grootman-match'), import('../../src/lib/server/grootman-step-back'), import('../../src/lib/server/notifications')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); admin = { accountId: (await one('admin')).id };
    return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'ho\\_%'`); await owner.end(); };
  });

  it('nobody is asked while his grootman is there; on a break each man is asked once, however often it is pressed', async () => {
    const { man, g } = await pair(); expect(await h.letHimChoose(admin, g.handle, man.handle)).toBe(false); expect(await h.myChoice(man.id)).toBeNull(); expect(await h.waitForHim(man.id)).toBe(false);
    await b.takeBreak(g.id, null); expect(await at(g, man)).toBeUndefined(); expect(await h.myChoice(man.id)).toEqual({ handle: g.handle, backOn: null, waits: false });
    expect((await Promise.all([1, 2, 3].map(() => h.letHimChoose(admin, g.handle, man.handle)))).filter(Boolean)).toHaveLength(1);
    expect(await at(g, man)).toMatchObject({ waits: false, asked: expect.any(String) }); await expect.poll(async () => (await heard(man)).length).toBe(1); expect((await heard(man))[0]).toMatchObject({ href: '/grootman/choose' });
  });

  it('he waits: the team sees it; when the grootman is back it is over, and a new break asks again', async () => {
    const { man, g } = await pair(); await b.takeBreak(g.id, null); await h.letHimChoose(admin, g.handle, man.handle);
    expect(await h.waitForHim(man.id)).toBe(true); expect(await h.waitForHim(man.id)).toBe(true); expect(await at(g, man)).toMatchObject({ waits: true }); expect(await h.myChoice(man.id)).toMatchObject({ waits: true });
    await b.comeBack(g.id); expect(await h.myChoice(man.id)).toBeNull(); expect(await at(g, man)).toBeUndefined();
    await b.takeBreak(g.id, null); expect(await at(g, man)).toBeUndefined(); expect(await h.letHimChoose(admin, g.handle, man.handle)).toBe(true);
    expect(await h.handoverExport(man.id)).toEqual([{ asked: expect.any(String), saidHeWaits: expect.any(String) }, { asked: expect.any(String), saidHeWaits: null }]);
  });

  it('he may say it before anybody asks him, and is then not asked', async () => {
    const { man, g } = await pair(); await b.takeBreak(g.id, null); expect(await h.waitForHim(man.id)).toBe(true); expect(await at(g, man)).toEqual({ asked: null, waits: true }); expect(await h.letHimChoose(admin, g.handle, man.handle)).toBe(false);
  });

  it('he wants somebody else: he is in the line, and off this list', async () => {
    const { man, g } = await pair(); await b.takeBreak(g.id, null); await h.letHimChoose(admin, g.handle, man.handle);
    await k.askForGrootman(man.id, null); expect(await at(g, man)).toBeUndefined(); expect(await h.myChoice(man.id)).toBeNull(); expect(await k.myAsk(man.id)).toMatchObject({ offer: null }); expect(await h.waitForHim(man.id)).toBe(false);
  });

  it('a pause after a report: the same words and no reason; a grootman stepping back is not told about before his time to undo is over', async () => {
    const { man, g } = await pair(), reporter = await one();
    await owner.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, reason) VALUES ($1, 'member', $2, 'synthetic')`, [reporter.id, g.handle]);
    expect(await h.letHimChoose(admin, g.handle, man.handle)).toBe(true); expect(await h.myChoice(man.id)).toEqual({ handle: g.handle, backOn: null, waits: false });
    await expect.poll(async () => (await heard(man)).length).toBe(1); expect((await heard(man))[0].text).not.toMatch(/report|pause|break/i);
    const two = await pair(); await s.stepBack(two.g.id); expect(await h.letHimChoose(admin, two.g.handle, two.man.handle)).toBe(false); expect(await h.myChoice(two.man.id)).toBeNull();
  });
});
