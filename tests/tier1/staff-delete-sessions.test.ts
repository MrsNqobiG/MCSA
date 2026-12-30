import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F461 (ST-22, PR-45, N66) — somebody on staff asks to have his account deleted: from that moment he is off call and off the plan, his sessions are called off, and the men are told. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 staff-delete-sessions SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('staff who delete their account (Tier 1)', () => {
  let rights: typeof import('../../src/lib/server/rights'), rota: typeof import('../../src/lib/server/rota'), n: typeof import('../../src/lib/server/notifications'), db: pg.Client;
  const H = 3_600_000, at = (h: number) => new Date((Math.floor(Date.now() / H) + h) * H);
  const person = async (role: string) => { const handle = 'dl_' + randomBytes(4).toString('hex'); return { handle, role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, role === 'expert' ? 'verified' : 'none'])).rows[0].id as string }; };
  const book = async (man: string, pro: string, status: string, h: number) => (await db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status, decided_at) VALUES ($1, $2, 'Text', 'Mon 4 Jan', '10:00', $3, $4, CASE WHEN $4 = 'confirmed' THEN now() END) RETURNING id`, [man, pro, at(h), status])).rows[0].id as string;
  const status = async (id: string) => (await db.query('SELECT status FROM operational.bookings WHERE id = $1', [id])).rows[0].status;
  const told = async (id: string) => (await n.listNotifications(id)).map((x) => x.why).filter((w) => w === 'booking').length;
  beforeAll(async () => {
    [rights, rota, n] = await Promise.all([import('../../src/lib/server/rights'), import('../../src/lib/server/rota'), import('../../src/lib/server/notifications')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); return async () => { await db.end(); };
  });

  it('a professional: his coming sessions are called off and each man is told once; one that was held stays', async () => {
    const pro = await person('expert'), [a, b, c] = [await person('member'), await person('member'), await person('member')];
    const yes = await book(a.accountId, pro.accountId, 'confirmed', 30), asked = await book(b.accountId, pro.accountId, 'requested', 40), held = await book(c.accountId, pro.accountId, 'confirmed', -30);
    await rights.requestDeletion(pro.accountId);
    expect([await status(yes), await status(asked), await status(held)]).toEqual(['declined', 'declined', 'confirmed']);
    await expect.poll(async () => [await told(a.accountId), await told(b.accountId)]).toEqual([1, 1]); expect(await told(c.accountId)).toBe(0);
  });

  it('he is off call and off the plan at once, so the hours nobody covers show; changing his mind keeps his role, and he goes on call again himself', async () => {
    const pro = await person('expert'), admin = await person('admin'); await db.query('INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, true)', [pro.accountId]);
    expect(await rota.putOn(admin, pro.handle, 'first', at(24 * 50), 4)).toBe('ok');
    await rights.requestDeletion(pro.accountId);
    const on = async () => (await db.query('SELECT active FROM operational.on_call WHERE account_id = $1', [pro.accountId])).rows[0].active;
    expect(await on()).toBe(false); expect(await rota.myRota(pro.accountId)).toEqual([]);
    expect(await rights.cancelDeletion(pro.accountId)).toBe(true);
    expect((await db.query('SELECT role, expert_status FROM operational.accounts WHERE id = $1', [pro.accountId])).rows[0]).toEqual({ role: 'expert', expert_status: 'verified' }); expect(await on()).toBe(false);
  });

  it('a man who deletes his account: nothing here touches the sessions he booked', async () => {
    const pro = await person('expert'), man = await person('member'), id = await book(man.accountId, pro.accountId, 'confirmed', 30);
    await rights.requestDeletion(man.accountId); expect(await status(id)).toBe('confirmed');
  });
});
