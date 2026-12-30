import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F190 (PR-45, N105, N106) — he gives his staff role back himself: a window to undo it, then it ends as cleanly as when an admin ends it. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 staff-step-back SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('stepping back from a staff role', () => {
  let b: typeof import('../../src/lib/server/staff-step-back'), rr: typeof import('../../src/lib/server/role-removal'), auth: typeof import('../../src/lib/server/auth'), n: typeof import('../../src/lib/server/notifications'), owner: pg.Client;
  const one = async (role: string, status = 'none') => { const handle = 'sb_' + randomBytes(5).toString('hex'), id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string; return { id, accountId: id, handle, role }; };
  const role = async (id: string) => (await owner.query('SELECT role FROM operational.accounts WHERE id = $1', [id])).rows[0].role;
  const later = (id: string) => owner.query(`UPDATE operational.staff_step_backs SET takes_effect_at = now() - interval '1 minute' WHERE account_id = $1 AND done_at IS NULL`, [id]);
  beforeAll(async () => {
    [b, rr, auth, n] = await Promise.all([import('../../src/lib/server/staff-step-back'), import('../../src/lib/server/role-removal'), import('../../src/lib/server/auth'), import('../../src/lib/server/notifications')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'sb\\_%'`); await owner.end(); };
  });

  it('nothing changes in the window, and undoing it leaves no trace of leaving', async () => {
    const [admin, mod, man, pending] = [await one('admin'), await one('moderator'), await one('member'), await one('expert', 'pending')], sid = await auth.createSession(mod.id);
    for (const x of [man, pending]) expect(await b.stepBackAsStaff(x.id)).toBe('no');
    expect(await b.stepBackAsStaff(mod.id)).toBe('ok'); expect(await b.stepBackAsStaff(mod.id)).toBe('no'); expect((await b.myStepBack(mod.id))?.done).toBe(false);
    await expect.poll(async () => (await n.listNotifications(admin.id)).map((x) => x.why)).toContain('staffLeaving'); await b.finishStaffStepBacks(); expect(await role(mod.id)).toBe('moderator'); expect(await auth.getSession(sid)).not.toBeNull();
    expect(await b.stayAsStaff(mod.id)).toBe(true); expect(await b.stayAsStaff(mod.id)).toBe(false); expect(await b.myStepBack(mod.id)).toBeNull();
  });

  it('when it closes the role ends once: signed out, off call, his sessions called off and the men told; then his own numbers', async () => {
    const [pro, a, c] = [await one('expert', 'verified'), await one('member'), await one('member')], sid = await auth.createSession(pro.id);
    await owner.query('INSERT INTO operational.on_call (account_id, active, is_backup) VALUES ($1, true, false)', [pro.id]);
    for (const [m, days, s] of [[a, -9, 'confirmed'], [a, -2, 'confirmed'], [c, -1, 'declined'], [c, 3, 'confirmed']] as const) await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Thu 18', '10:00', now() + make_interval(days => $3), $4)`, [m.id, pro.id, days, s]);
    await b.stepBackAsStaff(pro.id); await later(pro.id); expect(await b.stayAsStaff(pro.id)).toBe(false); // too late to undo, even before the sweep has run
    await Promise.all([b.finishStaffStepBacks(), b.finishStaffStepBacks()]);
    expect(await role(pro.id)).toBe('member'); expect(await auth.getSession(sid)).toBeNull(); expect((await owner.query('SELECT active FROM operational.on_call WHERE account_id = $1', [pro.id])).rows[0].active).toBe(false);
    await expect.poll(async () => (await n.listNotifications(c.id)).filter((x) => x.why === 'booking').length).toBe(1); await expect.poll(async () => (await n.listNotifications(pro.id)).filter((x) => x.why === 'staffThanks').length).toBe(1);
    expect((await b.myStepBack(pro.id))).toMatchObject({ was: 'professional', done: true }); expect(await b.whatIDid(pro.id)).toEqual([{ label: 'Sessions you held', n: 2 }, { label: 'Men you held them with', n: 1 }]);
    expect(await rr.myRoleEnded(pro.id)).toEqual([]); // nobody took it away
  });

  it('F349: a letter only once the role has ended, with what is on record and nothing else', async () => {
    const [pro, mod, man, back] = [await one('expert', 'verified'), await one('moderator'), await one('member'), await one('expert', 'verified')]; await owner.query(`INSERT INTO operational.verification_decisions (account_id, decided_by, decision, note, decided_at) VALUES ($1, $2, 'verified', 'synthetic', now() - interval '90 days')`, [pro.id, mod.id]);
    await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Thu 18', '10:00', now() - interval '3 days', 'confirmed')`, [man.id, pro.id]);
    for (const x of [pro, mod, back]) expect(await b.stepBackAsStaff(x.id)).toBe('ok'); expect(await b.letterFacts(pro.id), 'still in the window').toBeNull(); expect(await b.letterFacts(man.id)).toBeNull(); for (const x of [pro, mod, back]) await later(x.id); await b.finishStaffStepBacks();
    const l = (await b.letterFacts(pro.id))!; expect(l).toMatchObject({ was: 'professional', sessions: 1 }); expect(new Date(l.until).getTime() - new Date(l.from!).getTime()).toBeGreaterThan(80 * 86_400_000); expect(await b.letterFacts(mod.id)).toMatchObject({ was: 'moderator', from: null, sessions: 0 });
    await owner.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [back.id]); expect(await b.letterFacts(back.id), 'he came back').toBeNull();
  });

  it('an admin is always left', async () => {
    const [x, y] = [await one('admin'), await one('admin')], c = owner as unknown as import('pg').PoolClient;
    await owner.query('BEGIN'); // rolled back: tests beside this one never see these two as the only admins
    try {
      await owner.query(`SELECT pg_advisory_xact_lock(hashtext('staff-roles'))`); await owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE role = 'admin' AND id <> ALL($1)`, [[x.id, y.id]]);
      expect(await b.leave(c, x.id)).toBe('ok'); expect(await b.leave(c, y.id)).toBe('last_admin'); // the other one is leaving
      await later(x.id); await owner.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [y.id]); expect(await b.finish(c, x.id)).toBeNull(); expect(await role(x.id)).toBe('admin');
      await owner.query('UPDATE operational.accounts SET deletion_requested_at = NULL WHERE id = $1', [y.id]); expect(await b.finish(c, x.id)).toEqual({ handle: x.handle, left: { men: [], booked: [], lead: [], asked: [], taking: [], shifts: 0 } }); expect(await role(x.id)).toBe('member'); expect(await b.leave(c, y.id)).toBe('last_admin');
    } finally { await owner.query('ROLLBACK'); }
  });

  it('a role that was taken away in the window ends the window', async () => {
    const [admin, mod] = [await one('admin'), await one('moderator')]; await b.stepBackAsStaff(mod.id); await rr.takeRoleAway(admin, mod.id, 'moderator', 'synthetic'); expect(await b.myStepBack(mod.id)).toBeNull();
  });
});
