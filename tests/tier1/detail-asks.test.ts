import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * F445 (ST-18) — a professional asks for a man's name and area. Real database, synthetic names only. The guarantees:
 *  - only on their own confirmed booking, once, also when two asks land together; never while he shares it already;
 *  - silence, a no and "something feels off" look the same to the professional, and nothing is shared by any of them;
 *  - a yes needs his own consent on the sharing page, and "less" never keeps the other box;
 *  - "something feels off" reaches a moderator as a report, and the log says only that he answered.
 */
const HAVE_DB = ['OPERATIONAL', 'AUDIT', 'OWNER'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 detail-asks SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a professional asks for his name and area', () => {
  let id: typeof import('../../src/lib/server/identity'), k: typeof import('../../src/lib/server/detail-asks'), share: typeof import('../../src/lib/server/share-details'), rights: typeof import('../../src/lib/server/rights');
  let op: pg.Pool, au: pg.Pool;
  type Who = { id: string; handle: string };
  const pros: string[] = [];
  const man = async (): Promise<Who> => { const handle = 'K_' + randomBytes(5).toString('hex'), r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }); if (!r.ok) throw new Error('signup failed'); return { id: r.accountId, handle }; };
  const pro = async (): Promise<Who> => { const p = await man(); await op.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [p.id]); pros.push(p.id); return p; };
  let hour = 0;
  const booking = async (m: Who, p: Who, status = 'confirmed') => (await op.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Video', 'Mon', '09:00', now() + interval '4 days' + make_interval(hours => $4), $3) RETURNING id`, [m.id, p.id, status, hour++])).rows[0].id as string;
  const old = (b: string, days: number) => op.query(`UPDATE operational.detail_asks SET asked_at = now() - make_interval(days => $2) WHERE booking_id = $1`, [b, days]);
  const mine = async (m: Who) => (await k.myDetailAsks(m.id)).map(({ bookingId, by, ranOut }) => ({ bookingId, by, ranOut }));
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity'); k = await import('../../src/lib/server/detail-asks'); share = await import('../../src/lib/server/share-details'); rights = await import('../../src/lib/server/rights');
    [op, au] = ['OPERATIONAL', 'AUDIT'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
  });
  afterAll(async () => { await op.query(`UPDATE operational.accounts SET expert_status = 'none', role = 'member' WHERE id = ANY($1::uuid[])`, [pros]); await op.end(); await au.end(); });

  it('only on their own confirmed booking, with a reason from the list, once', async () => {
    const [m, p, q] = [await man(), await pro(), await pro()], b = await booking(m, p), waiting = await booking(m, q, 'requested');
    expect(await k.askDetails(q.id, b, 'first')).toEqual({ ok: false, reason: 'none' }); expect(await k.askDetails(q.id, waiting, 'first')).toEqual({ ok: false, reason: 'none' }); expect(await k.askDetails(m.id, b, 'first')).toEqual({ ok: false, reason: 'none' });
    for (const why of ['', 'because', 'constructor']) expect(await k.askDetails(p.id, b, why)).toEqual({ ok: false, reason: 'why' });
    expect((await Promise.all([k.askDetails(p.id, b, 'first'), k.askDetails(p.id, b, 'near'), k.askDetails(p.id, b, 'first')])).filter((r) => r.ok)).toHaveLength(1);
    const second = await booking(m, p); expect(await k.askDetails(p.id, second, 'first')).toEqual({ ok: false, reason: 'not_now' }); // one open ask for the two of them
    expect(await mine(m)).toEqual([{ bookingId: b, by: p.handle, ranOut: false }]);
    await op.query(`UPDATE operational.bookings SET status = 'cancelled' WHERE id = $1`, [b]); expect(await mine(m)).toEqual([]); // the booking is off: nothing to answer
  });
  it('a no, silence and "feels off" are the same to the professional, and share nothing', async () => {
    const p = await pro(), men = [await man(), await man(), await man()], bs = await Promise.all(men.map((m) => booking(m, p))); for (const b of bs) expect((await k.askDetails(p.id, b, 'near')).ok).toBe(true);
    const [no, off, quiet] = men, askOf = async (m: Who) => (await k.myDetailAsks(m.id))[0].id, a1 = await askOf(no), a2 = await askOf(off);
    expect(await k.answerAsk(off.id, a1, 'no')).toEqual({ ok: false, reason: 'none' }); // not his to answer
    expect(await k.answerAsk(no.id, a1, 'no')).toEqual({ ok: true }); expect(await k.answerAsk(no.id, a1, 'no')).toEqual({ ok: true }); expect(await k.answerAsk(no.id, a1, 'off')).toEqual({ ok: false, reason: 'none' });
    expect(await k.answerAsk(off.id, a2, 'off', 'x'.repeat(200))).toEqual({ ok: true }); expect(await k.answerAsk(off.id, a2, 'off')).toEqual({ ok: true });
    await old(bs[2], 8); expect(await mine(quiet)).toEqual([{ bookingId: bs[2], by: p.handle, ranOut: true }]); await old(bs[2], 15); expect(await mine(quiet)).toEqual([]);
    const desk = await k.askedOn(p.id); expect([...desk.asked.keys()].sort()).toEqual([...bs].sort()); expect(desk.open.size).toBe(0); expect(JSON.stringify([...desk.asked])).not.toMatch(/"(no|off)"/);
    for (const b of bs) expect(await k.askDetails(p.id, b, 'first')).toEqual({ ok: false, reason: 'not_now' });
    expect((await op.query('SELECT 1 FROM operational.shared_details WHERE expert_account_id = $1', [p.id])).rowCount).toBe(0);
    const rep = (await op.query(`SELECT target_kind, target_ref, reason FROM operational.reports WHERE reporter_account_id = $1`, [off.id])).rows; expect(rep).toHaveLength(1); expect(rep[0]).toMatchObject({ target_kind: 'member', target_ref: p.handle }); expect(rep[0].reason).toContain('something feels off'); expect([...rep[0].reason].length).toBeLessThanOrEqual(300);
    expect((await op.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1`, [p.id])).rowCount).toBe(0); // they are not told
    for (const m of [no, off]) { const l = (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'details.ask_answered'`, [m.id])).rows; expect(l).toHaveLength(1); expect(Object.keys(typeof l[0].meta === 'string' ? JSON.parse(l[0].meta) : l[0].meta)).toEqual(['askId']); }
  });
  it('a yes is his own, on the sharing page; "less" keeps only that one; it answers the ask, and his download says so', async () => {
    const [m, p] = [await man(), await pro()], b = await booking(m, p); await k.askDetails(p.id, b, 'first');
    const send = (over: Partial<Parameters<typeof share.shareDetails>[1]>) => share.shareDetails(m.id, { bookingId: b, name: 'Sipho Synthetic', area: 'Testville', consented: true, ...over });
    expect(await send({ consented: false })).toEqual({ ok: false, reason: 'consent' }); expect(await send({ name: '' })).toEqual({ ok: false, reason: 'empty' }); expect(await send({ only: 'area', area: ' ' })).toEqual({ ok: false, reason: 'empty' }); expect(await mine(m)).toHaveLength(1);
    expect(await send({ only: 'area' })).toEqual({ ok: true }); expect(await mine(m)).toEqual([]);
    expect(await share.detailsExport(m.id)).toMatchObject([{ with: p.handle, name: '', area: 'Testville' }]); expect(await share.openDetails(p.id, b)).toMatchObject({ ok: true, name: '', area: 'Testville' });
    await expect.poll(async () => (await op.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1`, [p.id])).rowCount).toBe(1);
    const exported = await rights.exportData(m.id) as unknown as { askedForNameAndArea: unknown }; expect(exported.askedForNameAndArea).toMatchObject([{ by: p.handle, answer: 'you shared' }]);
    const other = await booking(m, p); expect(await k.askDetails(p.id, other, 'first')).toEqual({ ok: false, reason: 'not_now' }); // he shares already
    expect(await k.answerAsk(m.id, randomUUID(), 'no')).toEqual({ ok: false, reason: 'none' });
  });
  it('the page lets him write as much as the server keeps', () => { expect(fs.readFileSync('src/routes/privacy/details/+page.svelte', 'utf8')).toContain(`const MOST = ${k.ASK.maxWords};`); });
});
