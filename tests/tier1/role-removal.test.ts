import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F183 (N72, MD-25) — one admin takes a staff role away; it holds at once and somebody is always left. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 role-removal SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('taking a staff role away', () => {
  let r: typeof import('../../src/lib/server/role-removal'), auth: typeof import('../../src/lib/server/auth'), bk: typeof import('../../src/lib/server/bookings'), n: typeof import('../../src/lib/server/notifications'), owner: pg.Client;
  const one = async (role: string, status = 'none') => { const handle = 'rr_' + randomBytes(5).toString('hex'), id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string; return { handle, id, accountId: id, role }; };
  const role = async (id: string) => (await owner.query('SELECT role, expert_status FROM operational.accounts WHERE id = $1', [id])).rows[0];
  const count = async (table: string, id: string) => (await owner.query(`SELECT count(*)::int n FROM operational.${table} WHERE account_id = $1`, [id])).rows[0].n;
  beforeAll(async () => {
    [r, auth, bk, n] = await Promise.all([import('../../src/lib/server/role-removal'), import('../../src/lib/server/auth'), import('../../src/lib/server/bookings'), import('../../src/lib/server/notifications')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'rr\\_%'`); await owner.end(); };
  });

  it('an admin only, with a reason, never his own, and only the role that was on his screen', async () => {
    const [admin, mod, man, pro] = [await one('admin'), await one('moderator'), await one('member'), await one('expert', 'verified')];
    for (const x of [mod, man, pro]) expect(await r.takeRoleAway(x, admin.id, 'admin', 'x')).toEqual({ ok: false, reason: 'forbidden' });
    for (const x of [mod, man, pro]) expect(await r.takeRoleAway({ accountId: x.id, role: 'admin' }, admin.id, 'admin', 'x')).toEqual({ ok: false, reason: 'forbidden' }); // his role ended while his page was open
    for (const why of ['  ', 'x'.repeat(301)]) expect(await r.takeRoleAway(admin, mod.id, 'moderator', why)).toEqual({ ok: false, reason: 'bad_reason' });
    expect(await r.takeRoleAway(admin, admin.id, 'admin', 'x')).toEqual({ ok: false, reason: 'own_role' });
    expect(await r.takeRoleAway(admin, mod.id, 'expert', 'x')).toEqual({ ok: false, reason: 'changed' }); expect(await r.takeRoleAway(admin, man.id, 'member', 'x')).toEqual({ ok: false, reason: 'changed' });
    expect((await role(mod.id)).role).toBe('moderator'); expect((await role(admin.id)).role).toBe('admin');
  });

  it('a professional: signed out, off call, no alerts, his sessions called off, men and the other admins told, and he reads the reason', async () => {
    const [admin, other, pro, a, b] = [await one('admin'), await one('admin'), await one('expert', 'verified'), await one('member'), await one('member')], sid = await auth.createSession(pro.id), why = 'synthetic reason ' + randomBytes(3).toString('hex');
    await owner.query('INSERT INTO operational.on_call (account_id, active, is_backup) VALUES ($1, true, true)', [pro.id]);
    await owner.query(`INSERT INTO operational.staff_alert_phones (account_id, phone_enc) VALUES ($1, '\\x00')`, [pro.id]);
    for (const [m, s] of [[a, 'requested'], [b, 'confirmed']] as const) await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Thu 18', '10:00', now() + make_interval(days => $4), $3)`, [m.id, pro.id, s, s === 'confirmed' ? 2 : 3]);
    expect(await auth.getSession(sid)).toMatchObject({ role: 'expert' });
    expect(await r.takeRoleAway(admin, pro.id, 'expert', why)).toEqual({ ok: true });
    expect(await role(pro.id)).toEqual({ role: 'member', expert_status: 'none' }); expect(await auth.getSession(sid)).toBeNull(); expect(await count('staff_alert_phones', pro.id)).toBe(0);
    expect((await owner.query('SELECT active, is_backup FROM operational.on_call WHERE account_id = $1', [pro.id])).rows[0]).toEqual({ active: false, is_backup: false });
    expect(await bk.requestBooking(a.id, pro.handle, { mode: 'Text', day: 'Thu 18', time: '12:00' })).toEqual({ ok: false, reason: 'no_such_expert' });
    for (const m of [a, b]) { expect((await bk.myBookings(m.id))[0].status).toBe('declined'); await expect.poll(async () => (await n.listNotifications(m.id))[0]?.why).toBe('booking'); }
    await expect.poll(async () => (await n.listNotifications(other.id)).map((x) => x.why)).toContain('roleTaken'); expect((await n.listNotifications(admin.id)).map((x) => x.why)).not.toContain('roleTaken');
    await expect.poll(async () => (await n.listNotifications(pro.id)).map((x) => x.why)).toContain('roleEnded');
    const mine = await r.myRoleEnded(pro.id); expect(mine).toEqual([{ was: 'professional', at: expect.any(String), reason: why }]); expect(await r.myRoleEnded(a.id)).toEqual([]);
    expect((await (await import('../../src/lib/server/rights')).exportData(pro.id)).staffRoleEnded).toEqual(mine);
    expect((await r.rolesTaken(admin))[0]).toMatchObject({ handle: pro.handle, was: 'professional', by: admin.handle, reason: why }); await expect(r.rolesTaken({ role: 'moderator' })).rejects.toThrow('forbidden');
    expect((await owner.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'role.taken_away'`, [admin.id])).rows).toEqual([{ meta: { accountId: pro.id, was: 'expert', reason: why } }]);
    expect(await r.takeRoleAway(admin, pro.id, 'expert', 'again')).toEqual({ ok: false, reason: 'changed' });
  });

  it('a moderator on shift goes off shift', async () => {
    const [admin, mod] = [await one('admin'), await one('moderator')]; await owner.query('INSERT INTO operational.staff_shifts (account_id) VALUES ($1)', [mod.id]);
    expect(await r.takeRoleAway(admin, mod.id, 'moderator', 'he left the team')).toEqual({ ok: true }); expect((await owner.query('SELECT 1 FROM operational.staff_shifts WHERE account_id = $1 AND ended_at IS NULL', [mod.id])).rowCount).toBe(0);
  });

  it('two admins who remove each other at the same moment: one succeeds, one admin is left', async () => {
    for (let i = 0; i < 5; i++) {
      const [x, y] = [await one('admin'), await one('admin')], done = await Promise.all([r.takeRoleAway(x, y.id, 'admin', 'x'), r.takeRoleAway(y, x.id, 'admin', 'y')]);
      expect(done.filter((d) => d.ok)).toHaveLength(1); expect([(await role(x.id)).role, (await role(y.id)).role].sort()).toEqual(['admin', 'member']);
    }
  });
});
