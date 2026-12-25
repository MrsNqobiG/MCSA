import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F163 (Tier 1; N46, PR-22, PR-23): the professional's own list, and calling off a session he had confirmed. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 booking-expert SKIPPED: database not configured.');
const ALL = [true, true, true] as [boolean, boolean, boolean];

describe.skipIf(!HAVE_DB)("the professional's sessions (Tier 1, F163)", () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), bk: typeof import('../../src/lib/server/bookings');
  let owner: pg.Client;
  beforeAll(async () => {
    [id, auth, bk] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/auth'), import('../../src/lib/server/bookings')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.end(); };
  });
  async function account(role: 'member' | 'expert') {
    const h = (role === 'expert' ? 'bex_' : 'bem_') + randomBytes(4).toString('hex');
    const res = await id.signUp({ handle: h, passphrase: 'correct horse battery', role, acks: ALL, consents: [true, true, false, false] });
    const s = (await auth.getSession((res as { sessionId: string }).sessionId))!;
    if (role === 'expert') await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [s.accountId]);
    return { handle: h, id: s.accountId };
  }
  const slot = (h: number) => { const t = new Date(Date.now() + h * 3_600_000 + 2 * 3_600_000); return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][t.getUTCDay()], time: t.toISOString().slice(11, 16), at: new Date(Math.floor((Date.now() + h * 3_600_000) / 60_000) * 60_000).toISOString() }; };
  const ask = async (m: { id: string }, e: { handle: string }, h: number) => { const r = await bk.requestBooking(m.id, e.handle, { mode: 'Call', day: slot(h).day, time: slot(h).time }); expect(r.ok, JSON.stringify(r)).toBe(true); return (r as { id: string }).id; };
  const at = (b: string, when: string) => owner.query(`UPDATE operational.bookings SET starts_at = now() + $2::interval WHERE id = $1`, [b, when]);
  const row = async (b: string) => (await owner.query(`SELECT * FROM operational.bookings WHERE id = $1`, [b])).rows[0];
  const notes = async (a: string) => (await owner.query(`SELECT text, why, ref FROM operational.notifications WHERE account_id = $1 ORDER BY created_at`, [a])).rows;

  const all = async (e: string, mode: 'Call' | 'Video' | 'Text' | null = null) => { const c = await bk.expertCalendar(e, mode); return { requests: c.requests.map((b) => b.id), upcoming: c.upcoming.map((b) => b.id), past: c.past.map((b) => b.id) }; };

  it('he calls off a confirmed session: the man is told it is not about him, the time opens again, and he keeps nobody waiting twice', async () => {
    const m = await account('member'), e = await account('expert'), other = await account('expert');
    const b = await ask(m, e, 48), seen = (await row(b)).starts_at.toISOString();
    expect(await bk.callOffBooking(e.id, b, seen)).toEqual({ ok: false, reason: 'moved' }); // not confirmed yet: he answers it instead
    await bk.decideBooking(e.id, b, 'confirmed');
    expect(await bk.callOffBooking(other.id, b, seen)).toEqual({ ok: false, reason: 'not_yours_or_done' }); expect(await bk.callOffBooking(m.id, b, seen)).toEqual({ ok: false, reason: 'not_yours_or_done' });
    expect(await bk.callOffBooking(e.id, b, slot(72).at)).toEqual({ ok: false, reason: 'moved' }); expect((await row(b)).status).toBe('confirmed');
    expect((await Promise.all([1, 2, 3].map(() => bk.callOffBooking(e.id, b, seen)))).filter((r) => r.ok)).toHaveLength(1);
    expect((await row(b)).status).toBe('declined');
    await expect.poll(async () => (await notes(m.id)).filter((n) => n.why === 'booking' && n.text.includes('It is not about you'))).toHaveLength(1);
    await ask(m, e, 48); // the same time can be asked for again
    const log = (await owner.query(`SELECT meta::text AS meta FROM audit.log WHERE actor = $1 AND event_type = 'booking.called_off'`, [e.id])).rows; expect(log).toHaveLength(1); expect(log[0].meta).not.toContain(m.id);
  });

  it('F166 (PR-45): paused, men cannot find him, ask for a session, move one to him or ask a question; what was agreed stands; back, it all opens', async () => {
    const [ps, ex, aq] = await Promise.all([import('../../src/lib/server/expert-pause'), import('../../src/lib/server/experts'), import('../../src/lib/server/ask-expert')]);
    const m = await account('member'), e = await account('expert'), b = await ask(m, e, 48); await bk.decideBooking(e.id, b, 'confirmed'); await bk.setOnCall(e.id, true);
    await owner.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages) VALUES ($1, 'Counsellor', '3–5', '{English}') ON CONFLICT DO NOTHING`, [e.id]);
    const listed = async () => (await ex.listVerifiedExperts()).some((x) => x.handle === e.handle);
    expect(await ps.pausedSince(e.id)).toBeNull();
    await Promise.all([ps.pause(e.id), ps.pause(e.id)]); const since = await ps.pausedSince(e.id); expect(since).toBeTruthy(); await ps.pause(e.id); expect(await ps.pausedSince(e.id)).toBe(since);
    expect(await listed()).toBe(false); expect((await bk.availability(e.handle)).ok).toBe(false);
    expect(await bk.requestBooking(m.id, e.handle, { mode: 'Call', day: slot(72).day, time: slot(72).time })).toEqual({ ok: false, reason: 'no_such_expert' });
    expect(await bk.moveBooking(m.id, b, slot(96))).toEqual({ ok: false, reason: 'no_such_expert' });
    expect(await aq.askExpert({ accountId: m.id, expertHandle: e.handle, text: 'synthetic question', consented: true })).toEqual({ ok: false, reason: 'not_available' });
    expect((await row(b)).status).toBe('confirmed'); expect((await bk.onCallState(e.id))!.active).toBe(true); // a pause never takes anyone off call
    await ps.comeBack(e.id); await ps.comeBack(e.id); expect(await ps.pausedSince(e.id)).toBeNull(); expect((await bk.availability(e.handle)).ok).toBe(true); await ask(m, e, 72);
    expect((await owner.query(`SELECT event_type FROM audit.log WHERE actor = $1 AND event_type LIKE 'expert.%' ORDER BY id`, [e.id])).rows.map((x) => x.event_type)).toEqual(['expert.paused', 'expert.back']);
  });

  it('a session that has started cannot be called off', async () => {
    const m = await account('member'), e = await account('expert'), b = await ask(m, e, 48); await bk.decideBooking(e.id, b, 'confirmed'); await at(b, '-1 minute');
    expect(await bk.callOffBooking(e.id, b, (await row(b)).starts_at.toISOString())).toEqual({ ok: false, reason: 'started' }); expect((await row(b)).status).toBe('confirmed');
  });

  it('the list: requests, coming up and past, by how they talk, his own only; and only his own confirmed session has a start for a calendar', async () => {
    const m = await account('member'), m2 = await account('member'), e = await account('expert'), other = await account('expert');
    const [asked, yes, no, late, gone] = [await ask(m, e, 48), await ask(m, e, 72), await ask(m, e, 96), await ask(m2, e, 120), await ask(m2, e, 144)];
    await ask(m2, other, 48);
    await bk.decideBooking(e.id, yes, 'confirmed'); await bk.decideBooking(e.id, no, 'declined'); await at(late, '-1 hour'); await bk.cancelBooking(m2.id, gone);
    const c = await all(e.id); expect(c.requests).toEqual([asked]); expect(c.upcoming).toEqual([yes]); expect([...c.past].sort()).toEqual([no, late, gone].sort());
    expect(await all(e.id, 'Video')).toEqual({ requests: [], upcoming: [], past: [] }); expect((await all(e.id, 'Call')).upcoming).toEqual([yes]);
    expect((await bk.confirmedStart(e.id, yes))!.toISOString()).toBe((await row(yes)).starts_at.toISOString());
    expect([await bk.confirmedStart(e.id, asked), await bk.confirmedStart(other.id, yes), await bk.confirmedStart(m.id, yes)]).toEqual([null, null, null]);
  });
});
