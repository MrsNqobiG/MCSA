import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F222 (PR-33, PR-34) — a professional passes a man on: the colleague learns nothing until the man says yes, and nothing again after he takes it back. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 referrals SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('passing a man on', () => {
  let r: typeof import('../../src/lib/server/referrals'), bk: typeof import('../../src/lib/server/bookings'), z: typeof import('../../src/lib/server/expert-pause'), n: typeof import('../../src/lib/server/notifications'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Client;
  type Who = { id: string; handle: string };
  const one = async (role: string, status = 'none'): Promise<Who> => { const handle = 'rf_' + randomBytes(5).toString('hex'); return { handle, id: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id }; };
  const pro = () => one('expert', 'verified');
  const session = async (man: Who, e: Who, status = 'confirmed', days = -1) => (await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Mon', '10:00', $3, $4) RETURNING id`, [man.id, e.id, new Date(Date.now() + days * 86_400_000 + Math.floor(Math.random() * 1e7)), status])).rows[0].id as string;
  const notes = async (w: Who) => (await n.listNotifications(w.id)).map((x) => x.text);
  const where = async (w: Who) => (await r.sentOn(w.id))[0]?.where;
  beforeAll(async () => {
    [r, bk, z, n, rights] = await Promise.all([import('../../src/lib/server/referrals'), import('../../src/lib/server/bookings'), import('../../src/lib/server/expert-pause'), import('../../src/lib/server/notifications'), import('../../src/lib/server/rights')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'rf\\_%'`); await owner.end(); };
  });
  const three = async () => { const [me, mate, man] = [await pro(), await pro(), await one('member')], s = await session(man, me); return { me, mate, man, s }; };

  it('until he says yes the colleague sees nothing and is told nothing; after it, his name and who sent him, and each step shows', async () => {
    const { me, mate, man, s } = await three();
    expect((await r.canPassOn(me.id)).map((x) => x.man)).toEqual([man.handle]);
    expect(await r.askToPassOn(me.id, s, mate.handle)).toBe('ok'); await expect.poll(() => notes(man)).toEqual(['A professional asks if they may give your name to a colleague. You decide.']);
    expect(await r.passedToMe(mate.id)).toEqual([]); expect(await notes(mate)).toEqual([]); expect(await where(me)).toBe('waiting'); expect(await r.canPassOn(me.id)).toEqual([]);
    const id = (await bk.myBookings(man.id))[0].passOn as string; expect(await r.hisPassOn(man.id, id)).toMatchObject({ from: me.handle, to: mate.handle, status: 'waiting' });
    expect(await r.answerPassOn(man.id, id, true)).toBe('ok'); expect(await r.answerPassOn(man.id, id, true)).toBe('ok'); expect(await where(me)).toBe('sent');
    await expect.poll(() => notes(mate)).toEqual(['A man said yes to being passed on to you. Open this to see who.']); // pressed twice, told once
    const got = await r.passedToMe(mate.id); expect(got).toHaveLength(1); expect(Object.keys(got[0]).sort()).toEqual(['at', 'from', 'id', 'man', 'memberId']); expect(got[0]).toMatchObject({ man: man.handle, from: me.handle }); expect(await where(me)).toBe('received');
    await session(man, mate, 'requested', 3); expect(await where(me)).toBe('booked');
    expect((await owner.query('SELECT wording_version, answered_at FROM operational.referrals WHERE id = $1', [id])).rows[0]).toMatchObject({ wording_version: r.WORDING, answered_at: expect.any(Date) });
    const copy = JSON.parse(JSON.stringify(await rights.exportData(man.id))); expect(copy.passedOnToAnotherProfessional).toEqual([expect.objectContaining({ from: me.handle, to: mate.handle, status: 'agreed', wording: r.WORDING })]);
    // he takes it back: the colleague's list is empty again
    expect(await r.answerPassOn(man.id, id, false)).toBe('ok'); expect(await r.passedToMe(mate.id)).toEqual([]); expect(await where(me)).toBe('refused');
    expect(await r.answerPassOn(man.id, id, true)).toBe('gone'); expect((await rights.exportData(mate.id) as Record<string, unknown>).passedOnToAnotherProfessional).toEqual([]);
    const log = (await owner.query(`SELECT event_type, actor, meta FROM audit.log WHERE meta->>'referralId' = $1 ORDER BY id`, [id])).rows; expect(log.map((x) => [x.event_type, x.actor])).toEqual([['referral.asked', me.id], ['referral.agreed', man.id], ['referral.refused', man.id]]); expect(JSON.stringify(log)).not.toContain(man.handle);
  });
  it('a no is a no: he is not asked again about that session; a question taken back can be asked again, three times at most', async () => {
    const a = await three(); await r.askToPassOn(a.me.id, a.s, a.mate.handle); const id = (await r.sentOn(a.me.id))[0].id; await r.answerPassOn(a.man.id, id, false);
    expect(await r.askToPassOn(a.me.id, a.s, a.mate.handle)).toBe('already'); expect(await r.closePassOn(a.me.id, id)).toBe(false);
    const b = await three(); for (let i = 0; i < 3; i++) { expect(await r.askToPassOn(b.me.id, b.s, b.mate.handle)).toBe('ok'); expect(await r.askToPassOn(b.me.id, b.s, b.mate.handle)).toBe('already'); expect(await r.closePassOn(b.me.id, (await r.sentOn(b.me.id)).find((x) => x.where === 'waiting')!.id)).toBe(true); }
    expect(await r.askToPassOn(b.me.id, b.s, b.mate.handle)).toBe('already'); expect(await r.canPassOn(b.me.id)).toEqual([]);
    const c = await three(); await r.askToPassOn(c.me.id, c.s, c.mate.handle); const cid = (await r.sentOn(c.me.id))[0].id; await r.closePassOn(c.me.id, cid); expect(await r.answerPassOn(c.man.id, cid, true)).toBe('gone'); expect(await r.passedToMe(c.mate.id)).toEqual([]);
  });
  it('only a confirmed session of his own, only a colleague men can book, and only the man himself answers', async () => {
    const { me, mate, man, s } = await three(), other = await one('member'), pending = await one('expert', 'pending'), asked = await session(other, me, 'requested', 2);
    expect(await r.askToPassOn(me.id, asked, mate.handle)).toBe('not_yours'); expect(await r.askToPassOn(mate.id, s, me.handle)).toBe('not_yours');
    for (const w of [me, man, other, pending, { handle: 'nobody_x' }]) expect(await r.askToPassOn(me.id, s, w.handle)).toBe('colleague');
    expect(await r.askToPassOn(me.id, s, mate.handle.toUpperCase())).toBe('ok'); const id = (await r.sentOn(me.id))[0].id;
    for (const w of [other, me, mate]) { expect(await r.hisPassOn(w.id, id)).toBeNull(); expect(await r.answerPassOn(w.id, id, true)).toBe('gone'); }
    expect(await r.closePassOn(mate.id, id)).toBe(false); // he does not know of it yet, so he cannot touch it
    await z.pause(mate.id); expect(await r.answerPassOn(man.id, id, true)).toBe('not_now'); expect(await where(me)).toBe('waiting'); await z.comeBack(mate.id);
    expect(await r.answerPassOn(man.id, id, true)).toBe('ok'); expect(await r.closePassOn(other.id, id)).toBe(false); expect(await r.closePassOn(mate.id, id)).toBe(true); expect(await r.passedToMe(mate.id)).toEqual([]);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [man.id]); expect(await r.sentOn(me.id)).toEqual([]);
  });
});
