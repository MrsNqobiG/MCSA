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
  it('a ban whose line is lost: nothing was saved, he is still signed in, and the page says so', async () => {
    const x = await asked(), auth = await import('../../src/lib/server/auth'), sid = await auth.createSession(x.man.accountId), page = await import('../../src/routes/moderate/bans/+page.server');
    const body = new FormData(); body.set('id', x.id);
    const failed = failOnce('operational', /INTO operational\.notifications/), out = await page.actions.yes({ locals: { session: { ...x.admin, mfaEnrolled: true, mfa: true } }, request: new Request('http://x', { method: 'POST', body }) } as never) as { status: number; data: { message: string } };
    expect([failed(), out.status, out.data.message]).toEqual([1, 503, 'MCSA could not save that. Nothing was saved, and nobody was told. Try again.']);
    expect([await x.b.bannedNow(x.man.accountId), (await auth.getSession(sid))?.accountId, await lineFor(x.man.accountId, 'ban')]).toEqual([false, x.man.accountId, 0]);
    expect(await x.b.decideBan(x.admin, x.id, true, '')).toEqual({ ok: true }); expect([await x.b.bannedNow(x.man.accountId), await auth.getSession(sid), await lineFor(x.man.accountId, 'ban')]).toEqual([true, null, 1]);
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
});
