import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** MD-25 (L982) — an admin pauses a moderator's access: it holds at once, and a different admin gives it back. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 access-pause SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)("a pause of a moderator's access", () => {
  let r: typeof import('../../src/lib/server/role-removal'), ap: typeof import('../../src/lib/server/approvals'), auth: typeof import('../../src/lib/server/auth'), n: typeof import('../../src/lib/server/notifications'), owner: pg.Client;
  const one = async (role: string, status = 'none') => { const handle = 'ap_' + randomBytes(5).toString('hex'), id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string; return { id, accountId: id, role, handle }; };
  const role = async (id: string) => (await owner.query('SELECT role FROM operational.accounts WHERE id = $1', [id])).rows[0].role as string;
  const told = async (id: string) => (await n.listNotifications(id)).map((x) => x.why);
  const pauseOf = async (id: string) => (await owner.query('SELECT id FROM operational.role_removals WHERE account_id = $1 AND pause IS NOT NULL ORDER BY removed_at DESC LIMIT 1', [id])).rows[0]?.id as string;
  beforeAll(async () => {
    [r, ap, auth, n] = await Promise.all([import('../../src/lib/server/role-removal'), import('../../src/lib/server/approvals'), import('../../src/lib/server/auth'), import('../../src/lib/server/notifications')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'ap\\_%'`); await owner.end(); };
  });

  it('an admin only, with a reason, and only a moderator', async () => {
    const [admin, mod, pro] = [await one('admin'), await one('moderator'), await one('expert', 'verified')], other = await one('admin');
    for (const x of [mod, pro, { ...pro, role: 'admin' }]) expect(await r.pauseModerator(x, mod.id, 'x')).toEqual({ ok: false, reason: 'forbidden' });
    for (const why of [' ', 'x'.repeat(301)]) expect(await r.pauseModerator(admin, mod.id, why)).toEqual({ ok: false, reason: 'bad_reason' });
    expect(await r.pauseModerator(admin, admin.id, 'x')).toEqual({ ok: false, reason: 'own_role' });
    for (const x of [pro, other]) expect(await r.pauseModerator(admin, x.id, 'x')).toEqual({ ok: false, reason: 'changed' });
    expect(await role(mod.id)).toBe('moderator'); expect(await role(other.id)).toBe('admin');
  });

  it('holds at once: signed out, no staff role anywhere, no alerts, off shift, what he had taken is free; he reads why, and not by whom', async () => {
    const [admin, other, mod, man] = [await one('admin'), await one('admin'), await one('moderator'), await one('member')], sid = await auth.createSession(mod.id);
    await owner.query('INSERT INTO operational.staff_shifts (account_id) VALUES ($1)', [mod.id]); await owner.query(`INSERT INTO operational.staff_alert_phones (account_id, phone_enc) VALUES ($1, '\\x00')`, [mod.id]);
    const report = (await owner.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref) VALUES ($1, 'member', $2) RETURNING id`, [man.id, man.handle])).rows[0].id;
    await owner.query(`INSERT INTO operational.moderation_holds (report_id, account_id, until_at) VALUES ($1, $2, now() + interval '1 hour')`, [report, mod.id]);
    expect(await r.pauseModerator(admin, mod.id, 'synthetic: we look into something')).toEqual({ ok: true });
    expect(await role(mod.id)).toBe('member'); expect(await auth.getSession(sid)).toBeNull();
    for (const q of ['staff_alert_phones WHERE account_id', 'moderation_holds WHERE account_id', 'staff_shifts WHERE ended_at IS NULL AND account_id']) expect((await owner.query(`SELECT 1 FROM operational.${q} = $1`, [mod.id])).rowCount, q).toBe(0);
    const mine = await r.myRoleEnded(mod.id); expect(mine).toMatchObject([{ was: 'moderator', reason: 'synthetic: we look into something', pause: 'open' }]); expect(JSON.stringify(mine)).not.toContain(admin.handle);
    expect((await (await import('../../src/lib/server/rights')).exportData(mod.id)).staffRoleEnded).toEqual(mine); // his data copy
    await expect.poll(() => told(mod.id)).toContain('accessPaused'); await expect.poll(() => told(other.id)).toContain('accessPausedBy'); expect(await told(admin.id)).not.toContain('accessPausedBy'); expect(await told(mod.id)).not.toContain('roleEnded');
    expect((await owner.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'role.paused'`, [admin.id])).rows).toEqual([{ meta: { accountId: mod.id, reason: 'synthetic: we look into something' } }]);
    expect(await r.pauseModerator(admin, mod.id, 'again')).toEqual({ ok: false, reason: 'changed' });
  });

  it('only a different admin gives it back, once, also when two press together', async () => {
    const [admin, other, third, mod] = [await one('admin'), await one('admin'), await one('admin'), await one('moderator')]; await r.pauseModerator(admin, mod.id, 'synthetic'); const id = await pauseOf(mod.id);
    expect(await r.endPause(admin, id, 'back', 'x')).toEqual({ ok: false, reason: 'own' }); expect(await r.endPause({ ...mod, role: 'admin' }, id, 'back', 'x')).toEqual({ ok: false, reason: 'forbidden' }); expect(await r.endPause(mod, id, 'back', 'x')).toEqual({ ok: false, reason: 'forbidden' }); expect(await r.endPause(other, id, 'back', ' ')).toEqual({ ok: false, reason: 'bad_reason' });
    await expect(owner.query(`UPDATE operational.role_removals SET pause = 'back', pause_by = removed_by, pause_done_at = now() WHERE id = $1`, [id])).rejects.toThrow(/pause_back_by_another/); expect(await role(mod.id)).toBe('member');
    const done = await Promise.all([r.endPause(other, id, 'back', 'All clear'), r.endPause(third, id, 'back', 'All clear')]); expect(done.filter((d) => d.ok)).toHaveLength(1); expect(done.find((d) => !d.ok)).toEqual({ ok: false, reason: 'gone' });
    expect(await r.askLook(mod.id, id, 'too late')).toBe(false); // it is over: there is nothing left to look at
    expect(await role(mod.id)).toBe('moderator'); await expect.poll(() => told(mod.id)).toContain('accessBack'); expect((await r.myRoleEnded(mod.id))[0].pause).toBe('back');
  });

  it('a pause can become the end of the role, and then nobody gives it back through the pause', async () => {
    const [admin, other, mod] = [await one('admin'), await one('admin'), await one('moderator')]; await r.pauseModerator(admin, mod.id, 'synthetic'); const id = await pauseOf(mod.id);
    expect(await r.endPause(admin, id, 'ended', 'He shared a name outside')).toEqual({ ok: true }); expect(await role(mod.id)).toBe('member');
    expect((await r.myRoleEnded(mod.id)).map((x) => [x.pause, x.reason])).toEqual([[undefined, 'He shared a name outside'], ['ended', 'synthetic']]); await expect.poll(() => told(mod.id)).toContain('roleEnded');
    expect(await r.endPause(other, id, 'back', 'x')).toEqual({ ok: false, reason: 'gone' }); expect(await role(mod.id)).toBe('member');
  });

  it('a role that two admins gave him meanwhile, and that ends later, is not given back by the old pause', async () => {
    const [admin, other, mod] = [await one('admin'), await one('admin'), await one('moderator')]; await r.pauseModerator(admin, mod.id, 'synthetic'); const id = await pauseOf(mod.id);
    const ask = (await owner.query(`INSERT INTO operational.approvals (kind, subject_id, role, asked_by, reason) VALUES ('give_role', $1, 'moderator', $2, 'synthetic') RETURNING id`, [mod.id, admin.id])).rows[0].id;
    expect(await ap.approve({ accountId: other.id, role: 'admin' } as never, ask)).toMatchObject({ ok: true }); expect(await role(mod.id)).toBe('moderator');
    expect(await r.endPause(other, id, 'back', 'x')).toEqual({ ok: false, reason: 'gone' });
    await r.takeRoleAway(admin, mod.id, 'moderator', 'synthetic end'); expect(await r.endPause(other, id, 'back', 'x')).toEqual({ ok: false, reason: 'gone' }); expect(await role(mod.id)).toBe('member');
  });

  it('an account that is being deleted gets no role back', async () => {
    const [admin, other, mod] = [await one('admin'), await one('admin'), await one('moderator')]; await r.pauseModerator(admin, mod.id, 'synthetic'); await owner.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [mod.id]);
    expect(await r.endPause(other, await pauseOf(mod.id), 'back', 'x')).toEqual({ ok: false, reason: 'no_such' }); expect(await role(mod.id)).toBe('member');
  });

  it('his second look: a different admin who says it changes gives the access back; giving it back answers a look that waits', async () => {
    const [admin, other, a, b] = [await one('admin'), await one('admin'), await one('moderator'), await one('moderator')];
    for (const m of [a, b]) { await r.pauseModerator(admin, m.id, 'synthetic'); expect(await r.askLook(m.id, await pauseOf(m.id), 'please look')).toBe(true); }
    expect(await r.answerLook(admin, await pauseOf(a.id), 'changes', 'x')).toEqual({ ok: false, reason: 'own' });
    expect(await r.answerLook(other, await pauseOf(a.id), 'changes', 'It was a mistake')).toEqual({ ok: true, next: 'back' }); expect(await role(a.id)).toBe('moderator');
    expect((await owner.query('SELECT 1 FROM operational.approvals WHERE subject_id = $1', [a.id])).rowCount).toBe(0); expect((await r.myRoleEnded(a.id))[0]).toMatchObject({ pause: 'back', answer: { outcome: 'changes' } });
    await r.endPause(other, await pauseOf(b.id), 'back', 'All clear'); expect((await r.myRoleEnded(b.id))[0]).toMatchObject({ pause: 'back', answer: { outcome: 'changes', reason: 'All clear' } });
  });
});
