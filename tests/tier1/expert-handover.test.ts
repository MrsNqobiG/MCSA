import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F182 (PR-46) — several men told at once, a colleague named, nobody moved to him. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 expert-handover SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('sessions he cannot make', () => {
  let h: typeof import('../../src/lib/server/expert-handover'), bk: typeof import('../../src/lib/server/bookings'), z: typeof import('../../src/lib/server/expert-pause'), n: typeof import('../../src/lib/server/notifications'), owner: pg.Client;
  type Who = { id: string; handle: string };
  const one = async (role: string, status = 'none'): Promise<Who> => { const handle = 'ho_' + randomBytes(5).toString('hex'); return { handle, id: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id }; };
  const pro = () => one('expert', 'verified');
  const session = async (man: Who, e: Who, status: string, days: number) => { const at = new Date(Date.now() + days * 86_400_000); at.setMilliseconds(0); return { at: at.toISOString(), id: (await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Thu 18', '10:00', $3, $4) RETURNING id`, [man.id, e.id, at, status])).rows[0].id as string }; };
  const state = async (id: string) => (await owner.query('SELECT status, suggests_id FROM operational.bookings WHERE id = $1', [id])).rows[0];
  beforeAll(async () => {
    [h, bk, z, n] = await Promise.all([import('../../src/lib/server/expert-handover'), import('../../src/lib/server/bookings'), import('../../src/lib/server/expert-pause'), import('../../src/lib/server/notifications')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'ho\\_%'`); await owner.end(); };
  });

  it('a request and a session are both off, each man reads the name, and nothing is booked with the colleague', async () => {
    const [me, mate, a, b] = [await pro(), await pro(), await one('member'), await one('member')], x = await session(a, me, 'requested', 2), y = await session(b, me, 'confirmed', 3);
    expect(await h.colleagues(me.id)).toContain(mate.handle); expect(await h.colleagues(me.id)).not.toContain(me.handle);
    expect(await h.handOver(me.id, [x, y], mate.handle)).toEqual({ told: 2, missed: 0 });
    for (const [man, s] of [[a, x], [b, y]] as const) {
      expect((await bk.myBookings(man.id))[0]).toMatchObject({ id: s.id, status: 'declined', suggests: mate.handle });
      await expect.poll(async () => (await n.listNotifications(man.id))[0]?.text ?? '').toContain(`They suggest ${mate.handle}`);
    }
    expect((await owner.query('SELECT 1 FROM operational.bookings WHERE expert_account_id = $1', [mate.id])).rowCount).toBe(0); expect(await n.listNotifications(mate.id)).toEqual([]);
    // he pauses: men can't book him now, so his name goes from the page
    await z.pause(mate.id); expect((await bk.myBookings(a.id))[0]).toMatchObject({ status: 'declined', suggests: null });
  });
  it('a session the man moved is left as it was, and counted; so is a session of somebody else', async () => {
    const [me, other, a] = [await pro(), await pro(), await one('member')], moved = await session(a, me, 'confirmed', 2), his = await session(a, other, 'confirmed', 4);
    expect(await h.handOver(me.id, [{ id: moved.id, at: new Date(Date.now() + 86_400_000).toISOString() }, his], null)).toEqual({ told: 0, missed: 2 });
    expect((await state(moved.id)).status).toBe('confirmed'); expect((await state(his.id)).status).toBe('confirmed');
  });
  it('a colleague who is paused, not checked, no professional, or himself: nobody is told anything', async () => {
    const [me, away, pending, man] = [await pro(), await pro(), await one('expert', 'pending'), await one('member')], s = await session(man, me, 'confirmed', 2); await z.pause(away.id);
    for (const w of [away, pending, man, me, { handle: 'nobody_' + me.handle }]) expect(await h.handOver(me.id, [s], w.handle)).toBeNull();
    expect((await state(s.id)).status).toBe('confirmed'); expect(await h.handOver(me.id, [s], null)).toEqual({ told: 1, missed: 0 }); expect((await bk.myBookings(man.id))[0].suggests).toBeNull();
  });
});
