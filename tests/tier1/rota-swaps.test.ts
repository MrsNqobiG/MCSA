import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F342 (N45) — a shift passes to a colleague only when both and an admin say so, and at no moment is it nobody's. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 rota swaps SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('a colleague takes his shift (Tier 1)', () => {
  type Who = { accountId: string; role: string; h: string };
  let r: typeof import('../../src/lib/server/rota'), w: typeof import('../../src/lib/server/rota-swaps'), owner: pg.Client, admin: Who, ann: Who, ben: Who, cas: Who, mod: Who;
  const H = 3_600_000, at = (h: number) => new Date((Math.floor(Date.now() / H) + h) * H);
  const person = async (role: string, status = 'none'): Promise<Who> => { const h = 'rs_' + randomBytes(4).toString('hex'); return { h, role, accountId: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [h, role, status])).rows[0].id }; };
  const put = async (who: Who, h: number, duty: 'first' | 'moderator' = 'first') => { expect(await r.putOn(admin, who.h, duty, at(h), 4)).toBe('ok'); return (await r.myRota(who.accountId)).find((s) => s.from === at(h).toISOString())!.id; };
  const on = async (who: Who) => (await r.myRota(who.accountId)).map((s) => [s.from, s.answer]);
  const why = async (who: Who) => (await (await import('../../src/lib/server/notifications')).listNotifications(who.accountId)).map((x) => x.why);
  beforeAll(async () => {
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); r = await import('../../src/lib/server/rota'); w = await import('../../src/lib/server/rota-swaps');
    [admin, ann, ben, cas, mod] = await Promise.all([person('admin'), person('expert', 'verified'), person('expert', 'verified'), person('expert', 'verified'), person('moderator')]);
  });
  afterAll(async () => { await owner.end(); });

  it('asked, taken by one of two at the same moment, still his until the yes, then the other one\'s', async () => {
    const shift = await put(ann, 30); expect(await w.askSwap(ben, shift), 'not his').toBe(false); expect(await w.askSwap(ann, shift)).toBe(true); expect(await w.askSwap(ann, shift), 'twice is once').toBe(true);
    const [one] = (await w.swapsFor(ben)).open.filter((s) => s.shiftId === shift); expect(one).toMatchObject({ by: ann.h, taker: null, duty: 'first' });
    expect((await w.swapsFor(mod)).open.some((s) => s.shiftId === shift), 'a moderator is not on call for men in danger').toBe(false); expect(await w.takeSwap(mod, one.id)).toBe('gone'); expect(await w.takeSwap(ann, one.id), 'his own').toBe('gone');
    const two = await Promise.all([w.takeSwap(ben, one.id), w.takeSwap(cas, one.id)]); expect(two.sort()).toEqual(['gone', 'ok']); const taker = (await w.swapsFor(ben)).taking.length ? ben : cas;
    expect(await on(ann)).toHaveLength(1); expect(await on(taker)).toEqual([]); // nothing has moved yet
    await expect(w.swapsToDecide(ann)).rejects.toThrow('forbidden'); await expect(w.decideSwap(taker, one.id, true)).rejects.toThrow('forbidden');
    expect((await w.swapsToDecide(admin)).find((s) => s.id === one.id)).toMatchObject({ by: ann.h, taker: taker.h }); const n = await w.swapsWaiting(); expect(n).toBeGreaterThan(0);
    expect((await Promise.all([w.decideSwap(admin, one.id, true), w.decideSwap(admin, one.id, true)])).sort()).toEqual(['gone', 'ok']);
    expect(await on(ann)).toEqual([]); expect(await on(taker)).toEqual([[at(30).toISOString(), 'yes']]); expect(await w.swapsWaiting()).toBe(n - 1);
    for (const x of [ann, taker]) await expect.poll(() => why(x)).toContain('rotaSwapDone');
  });
  it('a no leaves the shift where it was; he may keep it after all, and may ask again', async () => {
    const shift = await put(ann, 50); await w.askSwap(ann, shift); let [one] = (await w.swapsFor(ann)).asked.filter((s) => s.shiftId === shift); expect(await w.takeSwap(ben, one.id)).toBe('ok'); expect(await w.takeSwap(ben, one.id), 'pressed twice').toBe('ok');
    expect(await w.decideSwap(admin, one.id, false)).toBe('ok'); expect((await on(ann)).map((x) => x[0])).toContain(at(50).toISOString()); await expect.poll(() => why(ann)).toContain('rotaSwapNo');
    await w.askSwap(ann, shift); [one] = (await w.swapsFor(ann)).asked.filter((s) => s.shiftId === shift); await w.takeSwap(ben, one.id); expect(await w.keepShift(ben, one.id), 'not his to take back').toBe(false); expect(await w.keepShift(ann, one.id)).toBe(true);
    await expect.poll(() => why(ben)).toContain('rotaSwapOver'); expect(await w.decideSwap(admin, one.id, true)).toBe('gone'); expect((await on(ann)).map((x) => x[0])).toContain(at(50).toISOString());
  });
  it('nobody ends up in two places: not when he says he will, and not when his plan changed before the yes', async () => {
    const shift = await put(ann, 80); await w.askSwap(ann, shift); const [one] = (await w.swapsFor(ann)).asked.filter((s) => s.shiftId === shift);
    await put(ben, 82); expect((await w.swapsFor(ben)).open.some((s) => s.id === one.id)).toBe(false); expect(await w.takeSwap(ben, one.id)).toBe('busy');
    expect(await w.takeSwap(cas, one.id)).toBe('ok'); await put(cas, 81); expect(await w.decideSwap(admin, one.id, true)).toBe('busy'); expect((await on(ann)).map((x) => x[0])).toContain(at(80).toISOString());
    expect(await w.letSwapGo(ben, one.id)).toBe(false); expect(await w.letSwapGo(cas, one.id)).toBe(true); expect((await w.swapsToDecide(admin)).some((s) => s.id === one.id)).toBe(false);
  });
  it('gone once the shift started, was taken off, or he said no to it; a professional who is not checked any more can take nothing', async () => {
    const shift = await put(ann, 100); await w.askSwap(ann, shift); const [one] = (await w.swapsFor(ann)).asked.filter((s) => s.shiftId === shift);
    await owner.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [cas.accountId]); expect((await w.swapsFor(cas)).open).toEqual([]); expect(await w.takeSwap(cas, one.id)).toBe('gone');
    expect(await r.takeOff(admin, shift)).toBe(true); expect((await w.swapsFor(ben)).open.some((s) => s.id === one.id)).toBe(false); expect(await w.takeSwap(ben, one.id)).toBe('gone');
    const no = await put(ann, 120); await r.answerRota(ann.accountId, no, false); expect(await w.askSwap(ann, no)).toBe(false);
  });
  it('his own copy says his part and names nobody; it goes with his account', async () => {
    const rows = await w.swapsExport(ann.accountId); expect(rows.length).toBeGreaterThan(2); expect(rows[0]).toMatchObject({ part: 'you asked', outcome: 'swapped' }); for (const x of [ben, cas]) expect(JSON.stringify(rows)).not.toContain(x.h);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [ann.accountId]); expect((await owner.query('SELECT 1 FROM operational.rota_swaps WHERE asked_by = $1', [ann.accountId])).rowCount).toBe(0);
  });
});
