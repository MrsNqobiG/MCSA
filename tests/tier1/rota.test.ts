import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F238 (N66) — the plan of who is on duty: the hours nobody covers are right, one man is never in two places, and only he answers for himself. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 rota SKIPPED: databases not configured. Not closable on a skip.');
const H = 3_600_000, T0 = Date.parse('2027-01-04T00:00:00+02:00'), iso = (h: number) => new Date(T0 + h * H).toISOString(), s = (a: number, b: number, answer: 'yes' | 'no' | null = 'yes') => ({ from: iso(a), to: iso(b), answer });
describe('the hours nobody covers', async () => {
  const { gaps, mondayOf } = await import('../../src/lib/server/rota'), g = (list: ReturnType<typeof s>[], need: number) => gaps(list, need, new Date(T0), new Date(T0 + 24 * H)).map((x) => [(Date.parse(x.from) - T0) / H, (Date.parse(x.to) - T0) / H, x.short]);
  it('nobody, part of a day, over midnight, joined, overlapping, and a no', () => {
    expect(g([], 1)).toEqual([[0, 24, 1]]); expect(g([s(8, 16)], 1)).toEqual([[0, 8, 1], [16, 24, 1]]); expect(g([s(-4, 6), s(20, 30)], 1)).toEqual([[6, 20, 1]]);
    expect(g([s(0, 12), s(12, 24)], 1)).toEqual([]); expect(g([s(0, 14), s(10, 24)], 2)).toEqual([[0, 10, 1], [14, 24, 1]]); expect(g([s(0, 12), s(0, 24, 'no')], 1)).toEqual([[12, 24, 1]]); expect(g([s(0, 24, null)], 1)).toEqual([]); expect(g([], 0)).toEqual([]);
  });
  it('a week starts on Monday in South Africa', () => {
    const m = (d: string | null, now?: string) => mondayOf(d, now ? new Date(now) : undefined).toISOString();
    expect(m('2027-01-04')).toBe('2027-01-03T22:00:00.000Z'); expect(m('2027-01-10')).toBe('2027-01-03T22:00:00.000Z'); expect(m(null, '2027-01-10T22:30:00Z')).toBe('2027-01-10T22:00:00.000Z'); expect(m('x', '2027-01-10T21:30:00Z')).toBe('2027-01-03T22:00:00.000Z');
  });
});
describe.skipIf(!HAVE_DB)('the plan (Tier 1)', () => {
  let r: typeof import('../../src/lib/server/rota'), owner: pg.Client, me: { accountId: string; role: string }, pro: { id: string; h: string }, mod: typeof pro;
  const person = async (role: string, status = 'none') => { const h = 'ro_' + randomBytes(4).toString('hex'); return { h, id: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [h, role, status])).rows[0].id as string }; };
  const at = (h: number) => new Date((Math.floor(Date.now() / H) + h) * H), mine = async (id: string) => (await r.myRota(id)).map((x) => [x.duty, x.answer]);
  beforeAll(async () => { r = await import('../../src/lib/server/rota'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); me = { accountId: (await person('admin')).id, role: 'admin' }; pro = await person('expert', 'verified'); mod = await person('moderator'); return async () => { await owner.end(); }; });

  it('only a checked professional can be on call; a moderator only moderates; nobody in the past, too long or in two places', async () => {
    const fresh = await person('expert', 'pending'), man = await person('member');
    for (const [h, d] of [[fresh.h, 'first'], [mod.h, 'first'], [mod.h, 'backup'], [pro.h, 'moderator'], [man.h, 'moderator'], ['nobody_here', 'first']] as const) expect(await r.putOn(me, h, d, at(5), 4), `${h} ${d}`).toBe('not_fit');
    expect(await r.putOn(me, pro.h, 'first', at(-9), 4)).toBe('bad_time'); expect(await r.putOn(me, pro.h, 'first', at(5), 13)).toBe('bad_time'); expect(await r.putOn(me, pro.h, 'first', at(24 * 61), 4)).toBe('bad_time');
    const two = await Promise.all([r.putOn(me, pro.h, 'first', at(5), 4), r.putOn(me, pro.h, 'backup', at(8), 4)]); expect(two.sort()).toEqual(['busy', 'ok']); expect(await r.putOn(me, pro.h.toUpperCase(), 'first', at(20), 4)).toBe('ok');
  });
  it('he is asked, he says no, the one who planned it is told, and it is counted until it is taken off', async () => {
    const n = await import('../../src/lib/server/notifications'), why = async (id: string) => (await n.listNotifications(id)).map((x) => x.why); await expect.poll(() => why(pro.id)).toContain('rotaAsked');
    const [one] = await r.myRota(pro.id), before = await r.rotaNos(); expect(await r.answerRota(mod.id, one.id, true), 'not his').toBe('gone'); expect(await r.answerRota(pro.id, one.id, false)).toBe('ok'); expect(await r.rotaNos()).toBe(before + 1); await expect.poll(() => why(me.accountId)).toContain('rotaNo');
    // somebody else goes on at that time; his own yes would then clash with a second shift of his
    expect(await r.putOn(me, pro.h, 'backup', new Date(one.from), 2)).toBe('ok'); expect(await r.answerRota(pro.id, one.id, true)).toBe('busy'); expect(await r.takeOff(me, one.id)).toBe(true); expect(await r.takeOff(me, one.id)).toBe(false); expect(await r.rotaNos()).toBe(before);
  });
  it('the plan changes nothing about who is alerted', async () => { expect((await owner.query('SELECT 1 FROM operational.on_call WHERE account_id = $1', [pro.id])).rowCount).toBe(0); });
  it('a shift that has started can not be answered; one that is over can not be taken off', async () => {
    const [x] = (await owner.query(`INSERT INTO operational.rota_shifts (account_id, duty, starts_at, ends_at) VALUES ($1, 'moderator', now() - interval '1 hour', now() + interval '1 hour') RETURNING id`, [mod.id])).rows; expect(await r.answerRota(mod.id, x.id, false)).toBe('gone');
    await owner.query(`UPDATE operational.rota_shifts SET starts_at = now() - interval '3 hours', ends_at = now() - interval '1 hour' WHERE id = $1`, [x.id]); expect(await r.takeOff(me, x.id)).toBe(false); expect(await mine(mod.id)).toEqual([]);
  });
  it('his shifts are in his data copy and go with his account; nobody but an admin plans', async () => {
    expect((await (await import('../../src/lib/server/rights')).exportData(pro.id)).shiftsPlannedForYou.length).toBeGreaterThan(1);
    for (const role of ['member', 'moderator', 'expert']) { const no = { accountId: me.accountId, role }; for (const f of [r.week(no, at(0)), r.putOn(no, pro.h, 'first', at(40), 2), r.takeOff(no, pro.id)]) await expect(f).rejects.toThrow('forbidden'); }
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [pro.id]); expect((await owner.query('SELECT 1 FROM operational.rota_shifts WHERE account_id = $1', [pro.id])).rowCount).toBe(0);
  });
});
