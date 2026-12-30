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

  describe('PR-22: he puts forward another time for a request', () => {
    const free = async (h: string, n = 0) => { const a = await bk.availability(h); if (!a.ok) throw new Error('no calendar'); return a.days.slice(1).flatMap((d) => d.times.filter((t) => !t.off).map((t) => ({ day: `${d.dow} ${d.d}`, ...t })))[n]; };
    const offered = async () => { const m = await account('member'), e = await account('expert'), b = await ask(m, e, 48), old = (await row(b)).starts_at.toISOString(), t = await free(e.handle); expect(await bk.offerTime(e.id, b, old, t.at)).toEqual({ ok: true }); return { m, e, b, old, t }; };

    it('the man reads both times; only his yes books it, never the professional himself; both are told', async () => {
      const { m, e, b, old, t } = await offered(), other = await account('member'), late = { ok: false, reason: 'offer_gone' };
      expect((await bk.myBookings(m.id))[0]).toMatchObject({ id: b, status: 'requested', offered: true, day: t.day, time: t.time });
      await expect.poll(async () => (await notes(m.id)).filter((n) => n.why === 'booking_offer' && n.ref === b && n.text.includes(`${t.day}, ${t.time}`) && n.text.includes(e.handle))).toHaveLength(1);
      for (const seen of [old, t.at, undefined]) expect((await bk.decideBooking(e.id, b, 'confirmed', seen)).ok, 'he cannot say yes for the man').toBe(false);
      expect(await bk.expertBookings(e.id), 'nothing waits for him at his desk').toEqual([]); expect((await bk.expertCalendar(e.id, null)).requests).toMatchObject([{ id: b, offered: true }]);
      expect(await bk.offerTime(e.id, b, t.at, (await free(e.handle)).at), 'one at a time').toEqual({ ok: false, reason: 'not_yours_or_decided' });
      expect(await bk.acceptOffer(other.id, b, t.at)).toEqual(late); expect(await bk.acceptOffer(e.id, b, t.at)).toEqual(late); expect(await bk.acceptOffer(m.id, b, old), 'not the time on his screen').toEqual(late);
      expect((await Promise.all([1, 2, 3].map(() => bk.acceptOffer(m.id, b, t.at)))).filter((r) => r.ok)).toHaveLength(1);
      expect(await row(b)).toMatchObject({ status: 'confirmed', offered_at: null }); expect((await row(b)).starts_at.toISOString()).toBe(t.at); expect((await bk.myBookings(m.id))[0].offered).toBe(false);
      await expect.poll(async () => (await notes(e.id)).filter((n) => n.why === 'booking_for_you' && n.text.includes('said yes'))).toHaveLength(1);
      const log = (await owner.query(`SELECT event_type, meta::text AS meta FROM audit.log WHERE actor = ANY($1) AND event_type LIKE 'booking.offer%' ORDER BY id`, [[m.id, e.id]])).rows;
      expect(log.map((x) => x.event_type)).toEqual(['booking.offered', 'booking.offer_accepted']); expect(log.map((x) => x.meta).join()).not.toMatch(new RegExp([m.id, e.id, m.handle, e.handle].join('|')));
    });

    it('the offered time is kept for him and the old one is free again; he can pick another, cancel, or the professional takes it back', async () => {
      const { m, e, b, old, t } = await offered(), two = await account('member');
      const open = async (at: string) => { const a = await bk.availability(e.handle); return a.ok && a.days.flatMap((d) => d.times).some((x) => x.at === at && !x.off); };
      expect(await open(t.at)).toBe(false); expect((await owner.query(`SELECT 1 FROM operational.bookings WHERE expert_account_id = $1 AND starts_at = $2`, [e.id, old])).rowCount).toBe(0);
      expect(await bk.requestBooking(two.id, e.handle, { mode: 'Call', day: t.day, time: t.time })).toEqual({ ok: false, reason: 'slot_taken' });
      const next = await free(e.handle, 1); expect(await bk.moveBooking(m.id, b, next)).toEqual({ ok: true }); expect(await bk.acceptOffer(m.id, b, next.at), 'his own pick is his question, not an offer').toEqual({ ok: false, reason: 'offer_gone' });
      expect((await bk.expertBookings(e.id)).map((x) => x.id)).toEqual([b]); expect(await bk.decideBooking(e.id, b, 'confirmed', next.at)).toEqual({ ok: true });
      const c = await offered(); expect(await bk.cancelBooking(c.m.id, c.b)).toEqual({ ok: true }); expect((await bk.acceptOffer(c.m.id, c.b, c.t.at)).ok).toBe(false);
      const d = await offered(); expect(await bk.decideBooking(d.e.id, d.b, 'declined', d.t.at)).toEqual({ ok: true }); expect((await bk.acceptOffer(d.m.id, d.b, d.t.at)).ok).toBe(false); expect((await bk.myBookings(d.m.id))[0].offered).toBe(false);
    });

    it('a time the man already has with somebody else is never given away to the professional; the man is told when he says yes', async () => {
      const m = await account('member'), e = await account('expert'), e2 = await account('expert'), t = await free(e.handle), b = await ask(m, e, 48);
      expect((await bk.requestBooking(m.id, e2.handle, { mode: 'Call', day: t.day, time: t.time })).ok).toBe(true);
      expect(await bk.offerTime(e.id, b, (await row(b)).starts_at.toISOString(), t.at)).toEqual({ ok: true });
      expect(await bk.acceptOffer(m.id, b, t.at)).toEqual({ ok: false, reason: 'slot_taken' }); expect((await row(b)).status).toBe('requested');
    });

    it('nothing is offered for a time that is not open, a request that changed, is decided, passed or not his, or while he is paused; an offer that passed cannot be taken', async () => {
      const m = await account('member'), e = await account('expert'), other = await account('expert'), b = await ask(m, e, 48), seen = (await row(b)).starts_at.toISOString(), t = await free(e.handle), no = { ok: false, reason: 'not_yours_or_decided' };
      for (const at of [new Date(Date.now() - 3_600_000).toISOString(), new Date(Date.parse(t.at) + 60_000).toISOString(), new Date(Date.parse(t.at) + 30 * 86_400_000).toISOString()]) expect(await bk.offerTime(e.id, b, seen, at)).toEqual({ ok: false, reason: 'bad_slot' });
      expect(await bk.offerTime(other.id, b, seen, t.at)).toEqual(no); expect(await bk.offerTime(e.id, b, slot(72).at, t.at)).toEqual({ ok: false, reason: 'moved' });
      const ps = await import('../../src/lib/server/expert-pause'); await ps.pause(e.id); expect(await bk.offerTime(e.id, b, seen, t.at)).toEqual({ ok: false, reason: 'paused' }); await ps.comeBack(e.id);
      expect(await row(b)).toMatchObject({ status: 'requested', offered_at: null }); expect((await notes(m.id)).filter((n) => n.why === 'booking_offer')).toEqual([]);
      await bk.decideBooking(e.id, b, 'confirmed'); expect(await bk.offerTime(e.id, b, seen, t.at)).toEqual(no);
      const p = await ask(m, e, 96); await at(p, '-1 minute'); expect(await bk.offerTime(e.id, p, (await row(p)).starts_at.toISOString(), t.at)).toEqual(no);
      const o = await offered(); await at(o.b, '-1 minute'); expect(await bk.acceptOffer(o.m.id, o.b, (await row(o.b)).starts_at.toISOString())).toEqual({ ok: false, reason: 'offer_gone' });
    });

    it('L846: with his account deletion planned he still asks, moves, cancels and says yes to an offer; a professional who is leaving cannot be booked', async () => {
      const go = (a: { id: string }) => owner.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [a.id]);
      const m = await account('member'), e = await account('expert'); await go(m);
      const b = await ask(m, e, 48), next = await free(e.handle, 1); expect(await bk.moveBooking(m.id, b, next)).toEqual({ ok: true });
      const t = await free(e.handle, 2); expect(await bk.offerTime(e.id, b, next.at, t.at)).toEqual({ ok: true }); expect(await bk.acceptOffer(m.id, b, t.at)).toEqual({ ok: true }); expect((await row(b)).status).toBe('confirmed');
      expect(await bk.cancelBooking(m.id, b)).toEqual({ ok: true });
      const o = await offered(), two = await account('member'), s = slot(96); await go(o.e);
      expect(await bk.requestBooking(two.id, o.e.handle, { mode: 'Call', day: s.day, time: s.time })).toEqual({ ok: false, reason: 'no_such_expert' });
      expect(await bk.acceptOffer(o.m.id, o.b, o.t.at)).toEqual({ ok: false, reason: 'offer_gone' }); expect((await row(o.b)).status).toBe('requested');
    });

    it('a request waiting for the man is not counted as one the professional left unanswered', async () => {
      const fu = await import('../../src/lib/server/booking-followups'), before = await fu.sessionsWaiting(), { b } = await offered();
      await owner.query(`UPDATE operational.bookings SET created_at = now() - interval '9 days', moved_at = now() - interval '8 days' WHERE id = $1`, [b]); expect(await fu.sessionsWaiting()).toBe(before);
    });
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
