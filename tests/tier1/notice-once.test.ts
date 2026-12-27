import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * RED ON PURPOSE until the shared answer in the ledger entry (L849) is agreed: a notice is tried once. The change is saved, the line about it is
 * lost, and pressing again says "gone", so he never learns it. Each test loses the line once, presses twice, and expects it once. Real database.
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
  it('a session the professional calls off: the man is told', async () => { const x = await session('confirmed'); await twice(() => x.bk.callOffBooking(x.pro.accountId, x.id, x.at), x.man.accountId, 'booking'); });
  it('a session the professional answers: the man is told', async () => { const x = await session('requested'); await twice(() => x.bk.decideBooking(x.pro.accountId, x.id, 'confirmed'), x.man.accountId, 'booking'); });
  it('a session the man cancels: the professional is told', async () => { const x = await session('confirmed'); await twice(() => x.bk.cancelBooking(x.man.accountId, x.id), x.pro.accountId, 'booking_for_you'); });
});
