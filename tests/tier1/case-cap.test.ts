import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F343 (N45) — at the cap a new man gets no time, a man he already sees keeps his, and a help request is never held back by it. Real databases. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 case cap SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('how many men he has in hand (Tier 1)', () => {
  type Who = { accountId: string; role: string; h: string };
  let cc: typeof import('../../src/lib/server/case-cap'), bk: typeof import('../../src/lib/server/bookings'), owner: pg.Client, lead: Who, pro: Who, a: Who, b: Who, c: Who;
  const person = async (role: string, status = 'none'): Promise<Who> => { const h = 'cc_' + randomBytes(4).toString('hex'); return { h, role, accountId: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [h, role, status])).rows[0].id }; };
  const free = async (man: Who) => { const r = await bk.availability(pro.h, new Date(), man.accountId); if (!r.ok) throw new Error('no such expert'); return r.days.flatMap((d) => d.times.filter((t) => !t.off).map((t) => ({ day: d.dow, time: t.time }))); };
  const ask = async (man: Who, slot: { day: string; time: string }) => { const r = await bk.requestBooking(man.accountId, pro.h, { mode: 'Text', ...slot }); return r.ok ? r.id : r.reason; };
  beforeAll(async () => {
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); cc = await import('../../src/lib/server/case-cap'); bk = await import('../../src/lib/server/bookings');
    [lead, pro, a, b, c] = await Promise.all([person('expert', 'verified'), person('expert', 'verified'), person('member'), person('member'), person('member')]);
    await owner.query('DELETE FROM operational.supervisors'); await owner.query('INSERT INTO operational.supervisors (account_id) VALUES ($1)', [lead.accountId]);
  });
  afterAll(async () => { await owner.query('DELETE FROM operational.case_caps'); await owner.query('DELETE FROM operational.supervisors'); await owner.end(); });

  it('only the clinical lead sets it, within bounds; until then it is the recommended number and says so', async () => {
    expect(await cc.cap()).toEqual({ most: cc.RECOMMENDED, set: null });
    for (const who of [pro, a, { ...(await person('admin')) }]) expect(await cc.setCap(who, 3)).toBe('forbidden');
    for (const n of [0, 41, 2.5, NaN]) expect(await cc.setCap(lead, n)).toBe('bad_number');
    expect(await cc.setCap(lead, 2)).toBe('ok'); expect((await cc.cap()).most).toBe(2); expect(await cc.allInHand(pro)).toEqual([]);
  });
  it('at the number, a new man gets no time and the server refuses him; the men he sees still get theirs', async () => {
    const [s1, s2, s3, s4] = await free(a); await ask(a, s1); expect(await cc.inHand(pro.accountId)).toMatchObject({ men: 1, requests: 0, full: false }); await ask(b, s2);
    expect(await cc.inHand(pro.accountId)).toMatchObject({ men: 2, full: true }); expect(await free(c)).toEqual([]); expect(await ask(c, s3)).toBe('not_open');
    expect((await free(a)).length).toBeGreaterThan(0); expect(await ask(a, s4)).toMatch(/^[0-9a-f-]{36}$/); expect((await cc.inHand(pro.accountId)).men, 'one man with two sessions is one man').toBe(2);
    expect((await cc.allInHand(lead)).find((x) => x.handle === pro.h)).toMatchObject({ men: 2, full: true });
  });
  it('a man stays in hand after his session for a while, then the place is free; one turned down never counted', async () => {
    const back = (days: number, status: string) => owner.query(`UPDATE operational.bookings SET starts_at = now() - make_interval(days => $2), status = $3 WHERE member_account_id = $1`, [b.accountId, days, status]);
    await back(cc.KEPT_DAYS - 1, 'confirmed'); expect(await free(c)).toEqual([]); await back(cc.KEPT_DAYS + 1, 'confirmed'); expect((await free(c)).length).toBeGreaterThan(0);
    await back(1, 'requested'); expect((await cc.inHand(pro.accountId)).men, 'nobody answered that one').toBe(1); await back(1, 'declined'); expect((await cc.inHand(pro.accountId)).men).toBe(1);
  });
  it('a help request he holds counts, one whose time ran out does not; and he can still claim one at the number', async () => {
    const t = await import('../../src/lib/server/triage'), one = await t.raiseTicket({ source: 'help', hint: 'not_safe', raisedBy: c.accountId }), two = await t.raiseTicket({ source: 'help', hint: 'not_safe', raisedBy: b.accountId });
    expect(await t.claimResult(one.ticketId, pro.accountId)).toBe('won'); expect(await cc.inHand(pro.accountId)).toMatchObject({ men: 1, requests: 1, full: true }); expect(await free(c)).toEqual([]);
    expect(await t.claimResult(two.ticketId, pro.accountId), 'the number never holds back help').toBe('won');
    await owner.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 minute' WHERE claimed_by = $1`, [pro.accountId]); expect(await cc.inHand(pro.accountId)).toMatchObject({ requests: 0, full: false });
    await owner.query('DELETE FROM clinical.crisis_tickets WHERE id = ANY($1)', [[one.ticketId, two.ticketId]]);
  });
  it('when the requests can not be counted a man is not turned away for it', async () => {
    const db = await import('../../src/lib/server/db'), real = db.getPool('clinical').query, pool = db.getPool('clinical') as unknown as { query: unknown };
    pool.query = vi.fn(async () => { throw new Error('down'); }); try { expect(await cc.inHand(pro.accountId)).toMatchObject({ men: 1, requests: null, full: false }); expect((await free(c)).length).toBeGreaterThan(0); } finally { pool.query = real; }
  });
});
