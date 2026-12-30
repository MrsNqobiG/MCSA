import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F243 (AD-15) — a planned cut wants one more backup; short hours are right to the half hour; those on duty are told once. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 power-cuts SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('power cuts (Tier 1)', () => {
  let P: typeof import('../../src/lib/server/power-cuts'), R: typeof import('../../src/lib/server/rota'), db: pg.Client, me: { accountId: string; role: string }; const H = 3_600_000, base = Math.floor(Date.now() / H) * H + 20 * 24 * H, at = (h: number) => new Date(base + h * H);
  const pro = async () => { const h = 'pc_' + randomBytes(4).toString('hex'); return { h, id: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, 'expert', 'x', 'verified') RETURNING id`, [h])).rows[0].id as string }; };
  const one = async (from: Date) => (await P.cuts(me)).find((c) => c.from === from.toISOString())!;
  beforeAll(async () => { P = await import('../../src/lib/server/power-cuts'); R = await import('../../src/lib/server/rota'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); me = { role: 'admin', accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'admin', 'x') RETURNING id`, ['pa_' + randomBytes(4).toString('hex')])).rows[0].id }; return async () => { await db.query('DELETE FROM operational.power_cuts WHERE put_by = $1', [me.accountId]); await db.end(); }; });

  it('only a real place and a real time, once', async () => {
    expect(await P.addCut(me, 'Atlantis', at(0), 2, 'company')).toBe('bad_place'); for (const [f, h] of [[at(0), 0], [at(0), 25], [at(0), NaN], [new Date(NaN), 2], [new Date(Date.now() - 3 * H), 2], [at(24 * 11), 2]] as const) expect(await P.addCut(me, null, f, h, 'company')).toBe('bad_time');
    expect((await Promise.all([P.addCut(me, null, at(0), 2.5, 'company'), P.addCut(me, null, at(0), 2.5, 'person')])).sort()).toEqual(['ok', 'there']);
  });
  it('one on call and two backups; a no does not count; the half hour nobody covers shows', async () => {
    const [a, b, c] = [await pro(), await pro(), await pro()]; expect((await one(at(0))).short.map((s) => [s.duty, s.gaps[0].short])).toEqual([['first', 1], ['backup', 2]]); const short = await P.cutsShort();
    await R.putOn(me, a.h, 'first', at(0), 2); await R.putOn(me, b.h, 'backup', at(-1), 6); await R.putOn(me, c.h, 'backup', at(0), 3);
    expect((await one(at(0))).short).toEqual([{ duty: 'first', gaps: [{ from: at(2).toISOString(), to: at(2.5).toISOString(), short: 1 }] }]); await R.takeOff(me, (await R.myRota(a.id))[0].id); await R.putOn(me, a.h, 'first', at(0), 3); expect((await one(at(0))).short).toEqual([]); expect(await P.cutsShort()).toBe(short - 1);
    const s = (await R.myRota(c.id))[0]; await R.answerRota(c.id, s.id, false); const x = await one(at(0)); expect(x.short.map((g) => g.duty)).toEqual(['backup']); expect(x.people.map((p) => p.who).sort()).toEqual([a.h, b.h, c.h].sort());
  });
  it('who is on duty then is told once and sees it on his shift; who said no, or works later, is not', async () => {
    const n = await import('../../src/lib/server/notifications'), told = async (id: string) => (await n.listNotifications(id)).filter((x) => x.why === 'powerCut').length, [a, b, c] = [await pro(), await pro(), await pro()];
    await R.putOn(me, a.h, 'first', at(50), 4); await R.putOn(me, b.h, 'backup', at(50), 4); await R.answerRota(b.id, (await R.myRota(b.id))[0].id, false); await R.putOn(me, c.h, 'first', at(54), 4);
    expect(await P.addCut(me, 'Gauteng', at(52), 2, 'municipality')).toBe('ok'); await expect.poll(() => told(a.id)).toBe(1); expect([await told(b.id), await told(c.id)]).toEqual([0, 0]);
    const [mine] = await R.myRota(a.id), [later] = await R.myRota(c.id), seen = await P.cutsIn([mine, later]); expect(seen[mine.id].map((x) => x.where)).toEqual(['Gauteng']); expect(seen[later.id]).toEqual([]);
    const cut = await one(at(52)); expect(await P.takeOffCut(me, cut.id)).toBe(true); expect(await P.takeOffCut(me, cut.id)).toBe(false); expect((await P.cutsIn([mine]))[mine.id]).toEqual([]);
  });
  it('admins only', async () => { for (const role of ['member', 'moderator', 'expert']) { const no = { ...me, role }; for (const f of [P.cuts(no), P.addCut(no, null, at(1), 1, 'person'), P.takeOffCut(no, me.accountId)]) await expect(f).rejects.toThrow('forbidden'); } });
  it('X-10 (F248): men get every province at once, only the next two days, never who typed it, and not one that was taken off', async () => {
    const now = Date.now(), soon = new Date(now + 5 * H), mine = async () => (await P.cutsSoon()).filter((c) => c.from === soon.toISOString()); await P.addCut(me, 'Limpopo', soon, 2, 'person'); await P.addCut(me, 'Gauteng', soon, 2, 'company'); await P.addCut(me, 'Limpopo', new Date(now + 60 * H), 2, 'company');
    expect(await mine()).toEqual([{ province: 'Gauteng', from: soon.toISOString(), to: new Date(now + 7 * H).toISOString(), heard: 'company' }, { province: 'Limpopo', from: soon.toISOString(), to: new Date(now + 7 * H).toISOString(), heard: 'person' }]); expect((await P.cutsSoon()).every((c) => Date.parse(c.from) < now + 48 * H + 60_000)).toBe(true);
    await P.takeOffCut(me, (await P.cuts(me)).find((c) => c.from === soon.toISOString() && c.where === 'Limpopo')!.id); expect((await mine()).map((c) => c.province)).toEqual(['Gauteng']);
  });
});
