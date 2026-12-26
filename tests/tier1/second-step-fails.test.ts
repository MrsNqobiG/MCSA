import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * One tap that saves in two steps, when the first is saved and the second fails: he presses again (or the job runs again), and what he
 * was owed must then be there. Each test fails one query, once, as a dropped connection would. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 second-step-fails SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the second step fails', () => {
  let owner: pg.Client, db: typeof import('../../src/lib/server/db');
  const count = async (sql: string, v: unknown[]) => (await owner.query(sql, v)).rowCount;
  const one = async (role = 'member', status = 'none') => {
    const handle = 'ss_' + randomBytes(5).toString('hex');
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
    return async () => { await owner.end(); };
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it.each([/FROM operational\.event_coming WHERE event_id/, /INTO operational\.notifications/])('a called-off event: the men who are coming are told, on the second press', async (at) => {
    const ev = await import('../../src/lib/server/events'), admin = await one('admin'), man = await one(), from = new Date(Date.now() + 3 * 86_400_000);
    const e = await ev.postEvent(admin, { kind: 'braai', title: 'Braai', about: 'Bring your own meat, we bring the fire.', host: 'MCSA team', province: 'Gauteng', place: 'The park', tickets: null, from, to: new Date(from.getTime() + 3_600_000) } as never);
    await owner.query('INSERT INTO operational.event_coming (event_id, account_id) VALUES ($1, $2)', [e, man.accountId]);
    const failed = failOnce('operational', at), go = () => ev.callOffEvent(admin, e, 'Rain');
    expect(await press(go)).toEqual({ error: true }); expect(failed()).toBe(1);
    await press(go);
    await expect.poll(() => lineFor(man.accountId, 'eventOff'), { timeout: 2000 }).toBe(1);
    expect(await press(go)).not.toEqual({ error: true }); expect(await lineFor(man.accountId, 'eventOff')).toBe(1); // and only once
  });
});
