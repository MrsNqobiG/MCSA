import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F219 (MD-26) — a link to join as a moderator: once, for days, and it gives no role by itself. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 staff-invites SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('links to join as a moderator', () => {
  let si: typeof import('../../src/lib/server/staff-invites'), ap: typeof import('../../src/lib/server/approvals'), n: typeof import('../../src/lib/server/notifications'), owner: pg.Client;
  const one = async (role = 'member') => { const handle = 'si_' + randomBytes(5).toString('hex'); return { handle, role, accountId: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id as string }; };
  const link = async (a: { accountId: string; role: string }) => { const r = await si.makeInvite(a, 'Screened on Monday'); if (!r.ok) throw new Error(r.reason); return r.code; };
  const roleOf = async (id: string) => (await owner.query('SELECT role FROM operational.accounts WHERE id = $1', [id])).rows[0].role;
  beforeAll(async () => {
    [si, ap, n] = await Promise.all([import('../../src/lib/server/staff-invites'), import('../../src/lib/server/approvals'), import('../../src/lib/server/notifications')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); await owner.query('DELETE FROM operational.staff_invites');
    return async () => { await owner.query(`DELETE FROM operational.staff_invites`); await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'si\\_%'`); await owner.end(); };
  });

  it('an admin makes it; the man says yes once; the one who made it can not agree, a different admin can', async () => {
    const [a, b, man, late, mod] = [await one('admin'), await one('admin'), await one(), await one(), await one('moderator')];
    for (const x of [mod, man, { ...man, role: 'admin' }]) expect(await si.makeInvite(x, 'x')).toEqual({ ok: false, reason: 'forbidden' });
    for (const w of ['  ', 'x'.repeat(301)]) expect(await si.makeInvite(a, w)).toEqual({ ok: false, reason: 'bad_reason' });
    const code = await link(a); expect(code).toHaveLength(32); expect(await si.readInvite(code)).toBe('open'); expect(await si.readInvite(code + 'x')).toBe('unknown');
    expect(JSON.stringify((await owner.query('SELECT row_to_json(i) FROM operational.staff_invites i')).rows)).not.toContain(code);
    expect(await si.acceptInvite(mod, code)).toEqual({ ok: false, reason: 'staff' }); expect(await si.acceptInvite(man, 'nothing')).toEqual({ ok: false, reason: 'unknown' }); expect(await si.readInvite(code)).toBe('open');
    const both = await Promise.all([si.acceptInvite(man, code), si.acceptInvite(late, code)]), won = both[0].ok ? man : late, lost = both[0].ok ? late : man;
    expect(both.filter((r) => r.ok)).toHaveLength(1); expect(both.find((r) => !r.ok)).toEqual({ ok: false, reason: 'used' });
    expect(await si.acceptInvite(won, code)).toEqual({ ok: true }); expect(await si.acceptInvite(lost, code)).toEqual({ ok: false, reason: 'used' }); // his answer got lost: the same yes
    expect(await roleOf(won.accountId)).toBe('member');
    const waits = (await ap.waiting(b)).filter((w) => w.about === won.handle); expect(waits).toHaveLength(1); expect(waits[0]).toMatchObject({ role: 'moderator', by: a.handle, reason: 'Screened on Monday' });
    await expect.poll(async () => (await n.listNotifications(b.accountId)).map((x) => x.why)).toContain('approvalAsked');
    expect(await ap.approve(a, waits[0].id)).toEqual({ ok: false, reason: 'own_request' }); expect((await si.invites(b))[0]).toMatchObject({ state: 'used', who: won.handle, role: 'waiting' });
    expect(await ap.approve(b, waits[0].id)).toEqual({ ok: true }); expect(await roleOf(won.accountId)).toBe('moderator'); expect((await si.invites(b))[0].role).toBe('yes');
    const log = (await owner.query(`SELECT actor, event_type, meta::text AS m FROM audit.log WHERE event_type LIKE 'invite.%' AND actor = ANY($1)`, [[a.accountId, won.accountId]])).rows; expect(log.map((l) => l.event_type).sort()).toEqual(['invite.accepted', 'invite.made']); expect(log.map((l) => l.m).join()).not.toContain(code);
  });

  it('one that ran out, was taken back, went to the wrong person, or whose admin left opens nothing', async () => {
    const [a, b, man] = [await one('admin'), await one('admin'), await one()], over = { ok: false, reason: 'over' };
    const old = await link(a); await owner.query(`UPDATE operational.staff_invites SET runs_out_at = now() - interval '1 minute' WHERE outcome IS NULL`); expect(await si.readInvite(old)).toBe('over'); expect(await si.acceptInvite(man, old)).toEqual(over);
    const back = await link(a), id = (await si.invites(a))[0].id; expect(await si.takeBackInvite(man, id)).toBe(false); expect(await si.takeBackInvite(b, id)).toBe(true); expect(await si.takeBackInvite(b, id)).toBe(false); expect(await si.acceptInvite(man, back)).toEqual(over);
    const wrong = await link(a); expect(await si.wrongPerson('nothing')).toBe(false); expect(await si.wrongPerson(wrong)).toBe(true); expect(await si.wrongPerson(wrong)).toBe(false); expect(await si.acceptInvite(man, wrong)).toEqual(over);
    await expect.poll(async () => (await n.listNotifications(a.accountId)).map((x) => x.why)).toContain('inviteWrong');
    const left = await link(a); await owner.query(`UPDATE operational.accounts SET role = 'member' WHERE id = $1`, [a.accountId]); expect(await si.acceptInvite(man, left)).toEqual(over);
    expect((await owner.query('SELECT 1 FROM operational.approvals WHERE subject_id = $1', [man.accountId])).rowCount).toBe(0);
  });

  it('a man who is banned, or about whom a role is asked already, keeps the link unused', async () => {
    const [a, b, man, held] = [await one('admin'), await one('admin'), await one(), await one()], code = await link(a);
    expect(await ap.askRole(b, man.handle, 'moderator', 'asked by hand')).toEqual({ ok: true }); expect(await si.acceptInvite(man, code)).toEqual({ ok: false, reason: 'asked' });
    const bans = await import('../../src/lib/server/bans'), m = await one('moderator'); expect(await bans.askBan(m, held.accountId, { rule: 'other', toHim: 'synthetic', note: 'synthetic' })).toEqual({ ok: true });
    const ban = (await owner.query('SELECT id FROM operational.bans WHERE account_id = $1', [held.accountId])).rows[0].id; expect(await bans.decideBan(a, ban, true, 'yes')).toEqual({ ok: true });
    expect(await si.acceptInvite(held, code)).toEqual({ ok: false, reason: 'banned' }); expect(await si.readInvite(code)).toBe('open');
  });
});
