import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * L849, L961: what a person learns from the line alone is saved with the change. The line is lost once, he presses twice, and then it is
 * there, once. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 notice-once SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a notice is not lost', () => {
  let owner: pg.Client, db: typeof import('../../src/lib/server/db');
  const count = async (sql: string, v: unknown[]) => (await owner.query(sql, v)).rowCount;
  const one = async (role = 'member', status = 'none') => {
    const handle = 'no_' + randomBytes(5).toString('hex');
    const id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string;
    return { accountId: id, role, handle };
  };
  /** The first query that matches fails, once, in a step of its own or inside a longer one. The test must see it happen. */
  const failOnce = (store: 'operational' | 'clinical', match: RegExp) => {
    const pool = db.getPool(store), connect = pool.connect.bind(pool) as (...a: unknown[]) => unknown; let failed = 0;
    const wrap = (on: object) => { const real = (Object.getPrototypeOf(on).query as (...a: unknown[]) => unknown).bind(on);
      vi.spyOn(on as { query: () => unknown }, 'query').mockImplementation(((...a: unknown[]) => (!failed && match.test(String(a[0])) ? (failed++, Promise.reject(new Error('connection lost'))) : real(...a))) as never); };
    wrap(pool);
    vi.spyOn(pool, 'connect').mockImplementation(((...a: unknown[]) => (a.length ? connect(...a) : (connect() as Promise<pg.PoolClient>).then((c) => { wrap(c); return c; }))) as never);
    return () => failed;
  };
  const press = async (run: () => Promise<unknown>) => { try { return { got: await run() }; } catch { return { error: true }; } };
  const lineFor = (who: string, why: string) => count('SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = $2', [who, why]);

  beforeAll(async () => {
    db = await import('../../src/lib/server/db'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'no\\_%'`); await owner.end(); };
  });
  afterEach(() => { vi.restoreAllMocks(); });

  /** the line is lost once; he presses twice; and then it is there, once */
  const twice = async (go: () => Promise<unknown>, who: string, why: string) => {
    const failed = failOnce('operational', /INTO operational\.notifications/), before = await lineFor(who, why);
    await press(go); await expect.poll(failed).toBe(1); await press(go);
    await expect.poll(async () => (await lineFor(who, why))! - before!, { timeout: 1500 }).toBe(1);
    await press(go); await new Promise((r) => setTimeout(r, 100)); expect((await lineFor(who, why))! - before!).toBe(1);
  };
  const ASK = { rule: 'wrong_room', toHim: 'synthetic line to him', note: 'synthetic staff note' };
  const asked = async () => {
    const b = await import('../../src/lib/server/bans'), [mod, admin, other, man] = [await one('moderator'), await one('admin'), await one('admin'), await one()];
    expect(await b.askBan(mod, man.accountId, ASK)).toEqual({ ok: true });
    const id = (await owner.query('SELECT id FROM operational.bans WHERE account_id = $1', [man.accountId])).rows[0].id as string; return { b, mod, admin, other, man, id };
  };
  const session = async (status: string) => {
    const bk = await import('../../src/lib/server/bookings'), [man, pro] = [await one(), await one('expert', 'verified')], at = new Date(Date.now() + 3 * 86_400_000);
    const id = (await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Video', 'Mon', '10:00', $3, $4) RETURNING id`, [man.accountId, pro.accountId, at, status])).rows[0].id as string;
    return { bk, man, pro, id, at: at.toISOString() };
  };

  it('a ban that is agreed: he is told', async () => { const x = await asked(); await twice(() => x.b.decideBan(x.admin, x.id, true, ''), x.man.accountId, 'ban'); });
  it('a ban that is refused: the moderator who asked is told', async () => { const x = await asked(); await twice(() => x.b.decideBan(x.admin, x.id, false, 'Not enough'), x.mod.accountId, 'banDecided'); });
  it('a ban that is ended early: he is told that he may come back', async () => {
    const x = await asked(); await x.b.decideBan(x.admin, x.id, true, ''); await expect.poll(() => lineFor(x.man.accountId, 'ban')).toBe(1);
    await twice(() => x.b.liftBan(x.other, x.id), x.man.accountId, 'ban');
  });
  it('a second look at a ban: he is told that it has an answer', async () => {
    const x = await asked(); await x.b.decideBan(x.admin, x.id, true, ''); await expect.poll(() => lineFor(x.man.accountId, 'ban')).toBe(1); await x.b.askBanLook(x.man.accountId, 'please look');
    await twice(() => x.b.answerBanLook(x.other, x.id, 'stays', 'Two people read it'), x.man.accountId, 'ban');
  });
  it('a ban whose line is lost: nothing was saved, he is still signed in, and the page sends the admin to the list', async () => {
    const x = await asked(), auth = await import('../../src/lib/server/auth'), sid = await auth.createSession(x.man.accountId), page = await import('../../src/routes/moderate/bans/+page.server');
    const body = new FormData(); body.set('id', x.id);
    const failed = failOnce('operational', /INTO operational\.notifications/), out = await page.actions.yes({ locals: { session: { ...x.admin, mfaEnrolled: true, mfa: true } }, request: new Request('http://x', { method: 'POST', body }) } as never) as { status: number; data: { message: string } };
    expect([failed(), out.status, out.data.message]).toEqual([1, 503, "We can't tell if that was saved. Look at the list below before you try again."]);
    expect([await x.b.bannedNow(x.man.accountId), (await auth.getSession(sid))?.accountId, await lineFor(x.man.accountId, 'ban')]).toEqual([false, x.man.accountId, 0]);
    expect(await x.b.decideBan(x.admin, x.id, true, '')).toEqual({ ok: true }); expect([await x.b.bannedNow(x.man.accountId), await auth.getSession(sid), await lineFor(x.man.accountId, 'ban')]).toEqual([true, null, 1]);
  });
  it('the answer to the last step is lost on its way back: the ban and the session are saved, so no page may say that they are not', async () => {
    const x = await asked(), y = await session('requested'), bans = await import('../../src/routes/moderate/bans/+page.server'), mine = await import('../../src/routes/expert/bookings/+page.server');
    const pool = db.getPool('operational'), connect = pool.connect.bind(pool) as () => Promise<pg.PoolClient>;
    vi.spyOn(pool, 'connect').mockImplementation(((...a: unknown[]) => (a.length ? (connect as (...b: unknown[]) => unknown)(...a) : connect().then((c) => {
      const real = Object.getPrototypeOf(c).query.bind(c); vi.spyOn(c, 'query').mockImplementation((async (...q: unknown[]) => { const r = await real(...q); if (q[0] === 'COMMIT') throw new Error('connection lost'); return r; }) as never); return c; }))) as never);
    const send = (f: Record<string, string>) => { const body = new FormData(); for (const [k, v] of Object.entries(f)) body.set(k, v); return new Request('http://x', { method: 'POST', body }); }, SAID = { status: 503, data: { message: "We can't tell if that was saved. Look at the list below before you try again." } };
    expect(await bans.actions.yes({ locals: { session: { ...x.admin, mfaEnrolled: true } }, request: send({ id: x.id }) } as never)).toMatchObject(SAID);
    expect(await mine.actions.default({ locals: { session: { ...y.pro, expertStatus: 'verified', mfaEnrolled: true } }, request: send({ id: y.id, at: y.at, what: 'confirmed' }) } as never)).toMatchObject(SAID);
    vi.restoreAllMocks(); expect(await x.b.bannedNow(x.man.accountId)).toBe(true); expect((await owner.query('SELECT status FROM operational.bookings WHERE id = $1', [y.id])).rows[0].status).toBe('confirmed');
    expect([await lineFor(x.man.accountId, 'ban'), await lineFor(y.man.accountId, 'booking')]).toEqual([1, 1]);
  });
  it('a ban and a second look that are asked: the admins are told', async () => {
    const x = await asked(), man = await one(); await twice(() => x.b.askBan(x.mod, man.accountId, ASK), x.admin.accountId, 'banAsked');
    vi.restoreAllMocks(); await x.b.decideBan(x.admin, x.id, true, ''); await twice(() => x.b.askBanLook(x.man.accountId, 'please look'), x.other.accountId, 'banLook');
  });
  it('a man whose account goes at this moment stops nothing: each waits for the other', async () => {
    const x = await asked(); await x.b.decideBan(x.admin, x.id, true, '');
    const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect();
    try {
      await c.query('BEGIN'); await c.query('SELECT 1 FROM operational.accounts WHERE id = $1 FOR UPDATE', [x.man.accountId]); // his row goes first, then what hangs on it
      const lift = press(() => x.b.liftBan(x.other, x.id)); await new Promise((r) => setTimeout(r, 300));
      await c.query('DELETE FROM operational.accounts WHERE id = $1', [x.man.accountId]); await c.query('COMMIT');
      expect(await lift).toEqual({ got: { ok: false, reason: 'gone' } });
    } finally { await c.end(); }
  });
  it('the moderator who asked is gone: the ban still goes through', async () => {
    const x = await asked(); await owner.query('DELETE FROM operational.accounts WHERE id = $1', [x.mod.accountId]);
    expect(await x.b.decideBan(x.admin, x.id, true, '')).toEqual({ ok: true }); expect(await lineFor(x.man.accountId, 'ban')).toBe(1);
  });
  it('a session the professional calls off: the man is told', async () => { const x = await session('confirmed'); await twice(() => x.bk.callOffBooking(x.pro.accountId, x.id, x.at), x.man.accountId, 'booking'); });
  it('a session the professional answers: the man is told', async () => { const x = await session('requested'); await twice(() => x.bk.decideBooking(x.pro.accountId, x.id, 'confirmed'), x.man.accountId, 'booking'); });
  it('a session the man cancels: the professional is told', async () => { const x = await session('confirmed'); await twice(() => x.bk.cancelBooking(x.man.accountId, x.id), x.pro.accountId, 'booking_for_you'); });
  it('a session that is asked for, moved, offered or taken: the other one is told', async () => {
    const [x, y, z] = [await session('requested'), await session('requested'), await one()], { bk } = x, slots = async (h: string) => { const a = await bk.availability(h); return a.ok ? a.days.flatMap((d) => d.times.filter((t) => !t.off).map((t) => ({ ...t, day: d.dow }))) : []; };
    const s = (await slots(x.pro.handle)).slice(-1)[0]; await twice(() => bk.requestBooking(z.accountId, x.pro.handle, { mode: 'Text', day: s.day, time: s.time }), x.pro.accountId, 'booking_for_you'); vi.restoreAllMocks();
    const m = (await slots(x.pro.handle)).slice(-1)[0]; await twice(() => bk.moveBooking(x.man.accountId, x.id, m), x.pro.accountId, 'booking_for_you'); vi.restoreAllMocks();
    const o = (await slots(y.pro.handle)).slice(-1)[0]; await twice(() => bk.offerTime(y.pro.accountId, y.id, y.at, o.at), y.man.accountId, 'booking_offer'); vi.restoreAllMocks();
    await twice(() => bk.acceptOffer(y.man.accountId, y.id, o.at), y.pro.accountId, 'booking_for_you');
  });
  it('a session whose line is lost is as it was, and its time too', async () => {
    const x = await session('confirmed'), failed = failOnce('operational', /INTO operational\.notifications/);
    expect(await press(() => x.bk.callOffBooking(x.pro.accountId, x.id, x.at))).toEqual({ error: true }); expect(failed()).toBe(1);
    expect((await owner.query('SELECT status, decided_at, starts_at FROM operational.bookings WHERE id = $1', [x.id])).rows[0]).toEqual({ status: 'confirmed', decided_at: null, starts_at: new Date(x.at) });
  });
  it('a man whose account goes while his session is called off stops nothing', async () => {
    const x = await session('confirmed'), c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect();
    try {
      await c.query('BEGIN'); await c.query('SELECT 1 FROM operational.accounts WHERE id = $1 FOR UPDATE', [x.man.accountId]);
      const off = press(() => x.bk.callOffBooking(x.pro.accountId, x.id, x.at)); await new Promise((r) => setTimeout(r, 300));
      await c.query('DELETE FROM operational.accounts WHERE id = $1', [x.man.accountId]); await c.query('COMMIT');
      expect(await off).toEqual({ got: { ok: false, reason: 'not_yours_or_done' } });
    } finally { await c.end(); }
  });

  /** a professional with a session with each of these men; `bad`'s line can't be saved, as often as it is tried, until `mend` */
  const three = async () => {
    const [admin, pro] = [await one('admin'), await one('expert', 'verified')], men = [await one(), await one(), await one()];
    for (const [i, m] of men.entries()) await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Mon', '10:00', now() + make_interval(days => $3), $4)`, [m.accountId, pro.accountId, i + 2, i ? 'confirmed' : 'requested']);
    const bad = [...men].sort((x, y) => (x.accountId < y.accountId ? -1 : 1))[0], name = 'no_' + randomBytes(5).toString('hex'); // the first one tried
    await owner.query(`CREATE FUNCTION operational.${name}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.account_id = '${bad.accountId}' THEN RAISE EXCEPTION 'made to fail'; END IF; RETURN NEW; END $$`);
    await owner.query(`CREATE TRIGGER ${name} BEFORE INSERT ON operational.notifications FOR EACH ROW EXECUTE FUNCTION operational.${name}()`);
    const mend = () => owner.query(`DROP FUNCTION IF EXISTS operational.${name}() CASCADE`);
    const state = async () => { const out: Record<string, unknown> = {}; for (const m of men) out[m === bad ? 'bad' : 'other' + Object.keys(out).filter((k) => k !== 'bad').length] = [(await owner.query('SELECT status FROM operational.bookings WHERE member_account_id = $1', [m.accountId])).rows[0].status, await lineFor(m.accountId, 'booking')]; return out; };
    return { admin, pro, men, bad, mend, state };
  };
  const role = async (id: string) => (await owner.query('SELECT role FROM operational.accounts WHERE id = $1', [id])).rows[0].role;
  const HALF = { bad: ['confirmed', 0], other0: ['declined', 1], other1: ['declined', 1] }, DONE = { ...HALF, bad: ['declined', 1] };
  const same = (s: Record<string, unknown>) => ({ ...s, bad: [(s.bad as string[])[0] === 'requested' ? 'confirmed' : (s.bad as string[])[0], (s.bad as number[])[1]] }); // asked for or confirmed: still open

  it('a role that is taken away: one session that can not be ended stops nothing, and the next run ends it', async () => {
    const x = await three(), rr = await import('../../src/lib/server/role-removal'), sb = await import('../../src/lib/server/staff-step-back');
    try {
      expect(await rr.takeRoleAway(x.admin, x.pro.accountId, 'expert', 'synthetic')).toEqual({ ok: true }); expect(await role(x.pro.accountId)).toBe('member');
      await expect.poll(async () => same(await x.state())).toEqual(HALF);
      await sb.finishStaffStepBacks(); expect(same(await x.state())).toEqual(HALF);
    } finally { await x.mend(); }
    await sb.finishStaffStepBacks(); await sb.finishStaffStepBacks(); expect(await x.state()).toEqual(DONE);
  });
  it('he is a professional again but not checked yet, and one session is still open: the next run ends it', async () => {
    const x = await three(), rr = await import('../../src/lib/server/role-removal'), other = await one('admin'); let id = '';
    try {
      await rr.takeRoleAway(x.admin, x.pro.accountId, 'expert', 'synthetic'); id = (await rr.myRoleEnded(x.pro.accountId))[0].id;
      await rr.askLook(x.pro.accountId, id, 'please look'); expect(await rr.answerLook(other, id, 'changes', 'He was right')).toEqual({ ok: true, next: 'check' });
      expect((await owner.query('SELECT role, expert_status FROM operational.accounts WHERE id = $1', [x.pro.accountId])).rows[0]).toEqual({ role: 'expert', expert_status: 'pending' }); expect(same(await x.state())).toEqual(HALF);
    } finally { await x.mend(); }
    await rr.callOffLostSessions(); expect(await x.state()).toEqual(DONE);
  });
  it('a professional who steps back: the same, and one who can not go stops nobody else', async () => {
    const x = await three(), y = await one('expert', 'verified'), sb = await import('../../src/lib/server/staff-step-back');
    for (const p of [x.pro, y]) { expect(await sb.stepBackAsStaff(p.accountId)).toBe('ok'); await owner.query(`UPDATE operational.staff_step_backs SET takes_effect_at = now() - make_interval(mins => $2) WHERE account_id = $1`, [p.accountId, p === y ? 1 : 2]); }
    try {
      const failed = failOnce('operational', /UPDATE operational\.accounts SET role = 'member'/); await sb.finishStaffStepBacks(); expect(failed()).toBe(1);
      expect([await role(x.pro.accountId), await role(y.accountId)].sort()).toEqual(['expert', 'member']);
      await sb.finishStaffStepBacks(); expect([await role(x.pro.accountId), await role(y.accountId)]).toEqual(['member', 'member']); expect(same(await x.state())).toEqual(HALF);
    } finally { await x.mend(); }
    await sb.finishStaffStepBacks(); expect(await x.state()).toEqual(DONE);
  });
  it('a professional who lets several men know at once: one that fails stops none of the others, and he is told that some are left', async () => {
    const x = await three(), { handOver } = await import('../../src/lib/server/expert-handover');
    const picks = async () => (await owner.query(`SELECT id, starts_at FROM operational.bookings WHERE expert_account_id = $1 AND status IN ('requested', 'confirmed') ORDER BY member_account_id`, [x.pro.accountId])).rows.map((b) => ({ id: b.id, at: b.starts_at.toISOString() }));
    try { expect(await press(async () => handOver(x.pro.accountId, await picks(), null))).toEqual({ error: true }); expect(same(await x.state())).toEqual(HALF); } finally { await x.mend(); }
    expect(await handOver(x.pro.accountId, await picks(), null)).toEqual({ told: 1, missed: 0 }); expect(await x.state()).toEqual(DONE);
  });
  it('a man whose account is gone, or going, stops nothing when the role ends', async () => {
    const x = await three(), rr = await import('../../src/lib/server/role-removal'); await x.mend();
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [x.men[0].accountId]);
    const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect();
    try {
      await c.query('BEGIN'); await c.query('SELECT 1 FROM operational.accounts WHERE id = $1 FOR UPDATE', [x.men[1].accountId]);
      const go = press(() => rr.takeRoleAway(x.admin, x.pro.accountId, 'expert', 'synthetic')); await new Promise((r) => setTimeout(r, 300));
      await c.query('DELETE FROM operational.accounts WHERE id = $1', [x.men[1].accountId]); await c.query('COMMIT');
      expect(await go).toEqual({ got: { ok: true } }); expect([await role(x.pro.accountId), await lineFor(x.men[2].accountId, 'booking')]).toEqual(['member', 1]);
    } finally { await c.end(); }
  });

  describe('L963: a professional asks to delete the account', () => {
    const lines = async (id: string) => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND why IN ('booking', 'booking_offer') ORDER BY created_at DESC`, [id])).rows.map((r) => r.text as string);
    const planned = async (id: string) => (await owner.query('SELECT deletion_requested_at AS at FROM operational.accounts WHERE id = $1', [id])).rows[0].at;
    it('every session and offer ends at once, each man is told once and never why, no reminder goes out, and coming back brings nothing back', async () => {
      const x = await three(), r = await import('../../src/lib/server/rights'), f = await import('../../src/lib/server/booking-followups'), rr = await import('../../src/lib/server/role-removal'); await x.mend();
      await owner.query(`UPDATE operational.bookings SET offered_at = now() WHERE member_account_id = $1`, [x.men[0].accountId]); // a time he put forward
      await owner.query(`UPDATE operational.bookings SET remind_hour = true, starts_at = now() + interval '30 minutes' WHERE member_account_id = $1`, [x.men[1].accountId]);
      await r.requestDeletion(x.pro.accountId); expect(await x.state()).toEqual(DONE); expect(await planned(x.pro.accountId)).not.toBeNull();
      for (const m of x.men) for (const t of await lines(m.accountId)) expect(t).not.toMatch(/delet|account|leav/i);
      expect((await lines(x.men[1].accountId))[0]).toContain('It is not about you.');
      await r.requestDeletion(x.pro.accountId); await rr.callOffLostSessions(); await f.sweepReminders(); expect(await x.state()).toEqual(DONE); // asked twice: told once
      expect(await count(`SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = 'booking_reminder'`, [x.men[1].accountId])).toBe(0);
      expect(await r.cancelDeletion(x.pro.accountId)).toBe(true); await rr.callOffLostSessions(); expect(await x.state()).toEqual(DONE);
    });
    it('one session that can not be ended stops neither the others nor the deletion, and the next run ends it', async () => {
      const x = await three(), r = await import('../../src/lib/server/rights'), rr = await import('../../src/lib/server/role-removal');
      try { await r.requestDeletion(x.pro.accountId); expect(await planned(x.pro.accountId)).not.toBeNull(); expect(same(await x.state())).toEqual(HALF); } finally { await x.mend(); }
      await rr.callOffLostSessions(); expect(await x.state()).toEqual(DONE);
    });
    it('one who asked before this was built: the next run ends his sessions', async () => {
      const x = await three(), rr = await import('../../src/lib/server/role-removal'); await x.mend();
      await owner.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [x.pro.accountId]); await rr.callOffLostSessions(); expect(await x.state()).toEqual(DONE);
    });
    it('a man who plans to delete keeps his sessions, and so does a professional for one he booked as a man', async () => {
      const x = await session('confirmed'), y = await session('requested'), r = await import('../../src/lib/server/rights'), rr = await import('../../src/lib/server/role-removal'), me = await one('expert', 'verified');
      await owner.query('UPDATE operational.bookings SET member_account_id = $2 WHERE id = $1', [y.id, me.accountId]);
      await r.requestDeletion(x.man.accountId); await r.requestDeletion(me.accountId); await rr.callOffLostSessions();
      const status = async (id: string) => (await owner.query('SELECT status FROM operational.bookings WHERE id = $1', [id])).rows[0].status;
      expect([await status(x.id), await status(y.id)]).toEqual(['confirmed', 'requested']); expect([await lineFor(x.man.accountId, 'booking'), await lineFor(me.accountId, 'booking')]).toEqual([0, 0]);
    });
    it('the deletion itself fails: his sessions are as they were and nobody is told', async () => {
      const x = await three(), r = await import('../../src/lib/server/rights'); await x.mend();
      const failed = failOnce('operational', /DELETE FROM operational\.sessions WHERE account_id/); expect(await press(() => r.requestDeletion(x.pro.accountId))).toEqual({ error: true }); expect(failed()).toBe(1);
      expect(await planned(x.pro.accountId)).toBeNull(); expect(Object.values(await x.state()).map((s) => (s as unknown[])[1])).toEqual([0, 0, 0]);
    });
  });
});
