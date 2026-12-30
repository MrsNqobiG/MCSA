import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F188 (AD-02) — one admin asks, a different admin decides. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 approvals SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('two-person approvals', () => {
  let ap: typeof import('../../src/lib/server/approvals'), auth: typeof import('../../src/lib/server/auth'), n: typeof import('../../src/lib/server/notifications'), log: typeof import('../../src/lib/server/log-viewer'), rr: typeof import('../../src/lib/server/role-removal'), owner: pg.Client;
  const one = async (role: string, status = 'none') => { const handle = 'ap_' + randomBytes(5).toString('hex'), id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string; return { id, accountId: id, handle, role }; };
  const roleOf = async (id: string) => (await owner.query('SELECT role FROM operational.accounts WHERE id = $1', [id])).rows[0].role;
  const openFor = async (subject: string) => (await owner.query('SELECT id FROM operational.approvals WHERE subject_id = $1 AND outcome IS NULL', [subject])).rows[0]?.id as string;
  beforeAll(async () => {
    [ap, auth, n, log, rr] = await Promise.all([import('../../src/lib/server/approvals'), import('../../src/lib/server/auth'), import('../../src/lib/server/notifications'), import('../../src/lib/server/log-viewer'), import('../../src/lib/server/role-removal')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'ap\\_%'`); await owner.end(); };
  });

  it('nothing changes until a different admin says yes; then he is signed out, holds the role, and is told', async () => {
    const [a, b, man, mod] = [await one('admin'), await one('admin'), await one('member'), await one('moderator')], sid = await auth.createSession(man.id);
    for (const x of [mod, man, { ...man, role: 'admin' }]) expect(await ap.askRole(x, man.handle, 'moderator', 'x')).toEqual({ ok: false, reason: 'forbidden' });
    for (const why of [' ', 'x'.repeat(301)]) expect(await ap.askRole(a, man.handle, 'moderator', why)).toEqual({ ok: false, reason: 'bad_reason' });
    expect(await ap.askRole(a, 'ap_nobody', 'moderator', 'x')).toEqual({ ok: false, reason: 'no_such' }); expect(await ap.askRole(a, mod.handle, 'admin', 'x')).toEqual({ ok: false, reason: 'no_such' });
    expect(await ap.askRole(a, man.handle, 'moderator', 'screened, he said yes')).toEqual({ ok: true }); expect(await ap.askRole(b, man.handle, 'admin', 'again')).toEqual({ ok: false, reason: 'already' });
    const id = await openFor(man.id); expect(await roleOf(man.id)).toBe('member'); expect(await auth.getSession(sid)).not.toBeNull();
    await expect.poll(async () => (await n.listNotifications(b.id)).map((x) => x.why)).toContain('approvalAsked');
    expect(await ap.approve(a, id)).toEqual({ ok: false, reason: 'own_request' }); expect(await ap.approve(mod, id)).toEqual({ ok: false, reason: 'forbidden' }); expect(await ap.approve({ ...man, role: 'admin' }, id)).toEqual({ ok: false, reason: 'forbidden' });
    expect(await roleOf(man.id)).toBe('member');
    expect((await Promise.all([ap.approve(b, id), ap.approve(b, id)])).filter((r) => r.ok)).toHaveLength(1);
    expect(await roleOf(man.id)).toBe('moderator'); expect(await auth.getSession(sid)).toBeNull();
    for (const [who, why] of [[man, 'roleGiven'], [a, 'approvalDone']] as const) await expect.poll(async () => (await n.listNotifications(who.id)).map((x) => x.why)).toContain(why);
    expect((await owner.query(`SELECT event_type FROM audit.log WHERE meta->>'request' = $1 ORDER BY id`, [id])).rows.map((r) => r.event_type)).toEqual(['approval.asked', 'approval.approved']);
  });

  it('the database refuses a yes by the one who asked, whatever the code does', async () => {
    const [a, man] = [await one('admin'), await one('member')]; await ap.askRole(a, man.handle, 'moderator', 'x');
    await expect(owner.query(`UPDATE operational.approvals SET outcome = 'approved', decided_at = now(), decided_by = asked_by WHERE id = $1`, [await openFor(man.id)])).rejects.toThrow(/check/);
  });

  it('no yes after seven days, after the asker lost his own role, or once the man is something else', async () => {
    const [a, b, gone, late, other, kept] = [await one('admin'), await one('admin'), await one('admin'), await one('member'), await one('member'), await one('member')];
    await ap.askRole(a, late.handle, 'admin', 'x'); await owner.query(`UPDATE operational.approvals SET asked_at = now() - interval '7 days 1 minute' WHERE subject_id = $1`, [late.id]);
    await ap.askRole(gone, other.handle, 'admin', 'x'); await rr.takeRoleAway(a, gone.id, 'admin', 'x');
    await ap.askRole(a, kept.handle, 'moderator', 'x'); await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [kept.id]);
    for (const m of [late, other, kept]) { expect(await ap.approve(b, await openFor(m.id)), m.handle).toEqual({ ok: false, reason: 'gone' }); expect(await roleOf(m.id)).toBe('member'); }
    expect((await ap.waiting(b)).map((r) => r.about)).not.toContain(late.handle); expect(await ap.askRole(b, late.handle, 'admin', 'asked anew')).toEqual({ ok: true });
    // F491: what somebody who is no longer an admin asked is on nobody's list, and does not stand in the way of a new one
    expect((await ap.waiting(b)).map((r) => r.about)).not.toContain(other.handle); expect(await ap.askRole(b, other.handle, 'moderator', 'asked anew')).toEqual({ ok: true });
    expect((await ap.waiting(a)).filter((r) => r.about === other.handle)).toMatchObject([{ role: 'moderator', by: b.handle }]);
  });

  it('a no needs a reason and goes to the one who asked; he can take his own request back, nobody else can', async () => {
    const [a, b, x, y] = [await one('admin'), await one('admin'), await one('member'), await one('member')]; await ap.askRole(a, x.handle, 'moderator', 'x'); await ap.askRole(a, y.handle, 'moderator', 'y');
    const [idx, idy] = [await openFor(x.id), await openFor(y.id)];
    expect(await ap.decline(b, idx, ' ')).toEqual({ ok: false, reason: 'bad_reason' }); expect(await ap.decline(a, idx, 'no')).toEqual({ ok: false, reason: 'own_request' }); expect(await ap.withdraw(b, idy)).toBe(false);
    expect(await ap.decline(b, idx, 'Not screened yet')).toEqual({ ok: true }); expect(await ap.withdraw(a, idy)).toBe(true); expect(await ap.approve(b, idy)).toEqual({ ok: false, reason: 'gone' }); expect(await ap.approve(b, idx)).toEqual({ ok: false, reason: 'gone' });
    expect((await ap.decided(a)).find((d) => d.id === idx)).toMatchObject({ outcome: 'declined', note: 'Not screened yet', by: b.handle, about: x.handle });
    for (const m of [x, y]) expect(await roleOf(m.id)).toBe('member');
  });

  it('a name behind a mark: the second admin never sees whose it is, only the one who asked does, for a day', async () => {
    const [a, b, c, mod] = [await one('admin'), await one('admin'), await one('admin'), await one('moderator')], mark = log.markOf(mod.id);
    expect(await ap.askName(a, 'zzzzzz', 'x')).toEqual({ ok: false, reason: 'no_such' }); expect(await ap.askName(mod, mark, 'x')).toEqual({ ok: false, reason: 'forbidden' });
    expect(await ap.askName(a, mark, 'Read 200 tickets in a night')).toEqual({ ok: true }); const id = await openFor(mod.id);
    const seen = (await ap.waiting(b)).find((r) => r.id === id)!; expect(seen).toMatchObject({ kind: 'name_mark', about: mark, mine: false }); expect(JSON.stringify(await ap.waiting(b))).not.toContain(mod.handle);
    expect(JSON.stringify(await ap.waiting(a))).not.toContain(mod.handle);
    expect(await ap.approve(b, id)).toEqual({ ok: true });
    expect((await ap.decided(a)).find((d) => d.id === id)).toMatchObject({ name: mod.handle }); for (const x of [b, c]) expect(JSON.stringify(await ap.decided(x))).not.toContain(mod.handle);
    await owner.query(`UPDATE operational.approvals SET decided_at = now() - interval '25 hours' WHERE id = $1`, [id]); expect(JSON.stringify(await ap.decided(a))).not.toContain(mod.handle);
    const own = log.markOf(b.id); expect(await ap.askName(a, own, 'x')).toEqual({ ok: true }); expect(await ap.approve(b, await openFor(b.id))).toEqual({ ok: false, reason: 'about_you' });
  });
});
