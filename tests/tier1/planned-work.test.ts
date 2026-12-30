import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { openToBanned } from '../../src/lib/server/bans';

/** F444 (N84) — planned work: only an admin types it in, one at a time, and men read the one that matters now. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 planned-work SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('planned work on the app', () => {
  let w: typeof import('../../src/lib/server/planned-work'), owner: pg.Client, me: { accountId: string; role: string };
  const inHours = (h: number) => new Date(Date.now() + h * 3_600_000);
  beforeAll(async () => {
    w = await import('../../src/lib/server/planned-work'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    me = { accountId: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'admin', 'x') RETURNING id`, ['pw_' + randomBytes(5).toString('hex')])).rows[0].id, role: 'admin' };
    return async () => { await owner.query('DELETE FROM operational.planned_work'); await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'pw\\_%'`); await owner.end(); };
  });
  beforeEach(async () => { await owner.query('DELETE FROM operational.planned_work'); });

  it('planned, running, over, and gone; what is more than two days away is not told yet', async () => {
    expect(await w.workNow()).toBeNull(); expect(await w.planWork(me, 'all', inHours(60), 1)).toBe('ok'); expect(await w.workNow()).toBeNull();
    expect(await w.planWork(me, 'sending', inHours(5), 1)).toBe('ok'); expect(await w.workNow()).toMatchObject({ what: 'sending', state: 'planned' });
    expect(await w.planWork(me, 'bookings', inHours(-0.5), 1)).toBe('ok'); const on = (await w.workNow())!; expect(on).toMatchObject({ what: 'bookings', state: 'running' });
    expect(await w.endWork(me, on.id)).toBe('ended'); expect(await w.workNow()).toMatchObject({ what: 'sending' }); expect(await w.endWork(me, (await w.workNow())!.id)).toBe('off');
    expect(await w.workNow()).toMatchObject({ what: 'bookings', state: 'over' });
    await owner.query(`UPDATE operational.planned_work SET starts_at = now() - interval '5 hours', ends_at = now() - interval '3 hours' WHERE what = 'bookings'`); expect(await w.workNow()).toBeNull(); expect(await w.endWork(me, on.id)).toBeNull();
  });
  it('never two at once, also when two admins press together; only sensible times', async () => {
    const at = inHours(4); expect((await Promise.all([1, 2, 3].map(() => w.planWork(me, 'all', at, 2)))).sort()).toEqual(['ok', 'there', 'there']);
    expect(await w.planWork(me, 'sending', inHours(5), 0.5)).toBe('there'); expect(await w.planWork(me, 'sending', new Date(at.getTime() + 2 * 3_600_000), 1)).toBe('ok'); // the next begins as the first ends
    for (const [d, h] of [[inHours(-3), 1], [inHours(24 * 40), 1], [inHours(1), 0], [inHours(1), 25], [new Date('x'), 1]] as const) expect(await w.planWork(me, 'all', d, h)).toBe('bad_time');
  });
  it('an admin only; written in the log without the time or the words; a banned man reads it too', async () => {
    for (const role of ['member', 'moderator', 'expert']) { const no = { ...me, role }; await expect(w.planWork(no, 'all', inHours(1), 1)).rejects.toThrow('forbidden'); await expect(w.work(no)).rejects.toThrow('forbidden'); await expect(w.endWork(no, me.accountId)).rejects.toThrow('forbidden'); }
    await w.planWork(me, 'all', inHours(1), 1); const log = (await owner.query(`SELECT meta FROM audit.log WHERE event_type = 'planned_work.added' AND actor = $1 ORDER BY chain_seq DESC LIMIT 1`, [me.accountId])).rows[0]; expect(Object.keys(typeof log.meta === 'string' ? JSON.parse(log.meta) : log.meta)).toEqual(['work']);
    expect(openToBanned(new URL('https://x.test/api/maintenance'))).toBe(true);
  });
});
