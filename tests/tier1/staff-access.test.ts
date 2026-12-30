import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F171 (AD-03, AD-05) — who has access, and a registration looked up again every six months. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 staff-access SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('who has access', () => {
  let s: typeof import('../../src/lib/server/staff-access'), ex: typeof import('../../src/lib/server/experts'), au: typeof import('../../src/lib/server/audit'), owner: pg.Client, admin: { accountId: string; role: string };
  const NUMBER = 'HPCSA PS TEST';
  const account = async (role: string, status = 'none') => { const handle = 'ac_' + randomBytes(4).toString('hex');
    return { handle, id: (await owner.query(`INSERT INTO operational.accounts (handle, role, expert_status, pass_hash) VALUES ($1, $2, $3, 'x') RETURNING id`, [handle, role, status])).rows[0].id as string }; };
  /** a professional whose first check was so many months ago */
  const pro = async (months: number) => { const e = await account('expert', 'pending'); await ex.saveProfile(e.id, { profession: 'Psychologist', years: '3–5', registration: NUMBER, languages: ['English'] });
    await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [e.id]); await owner.query(`INSERT INTO operational.verification_decisions (account_id, decided_by, decision, note, decided_at) VALUES ($1, $2, 'verified', 'synthetic', now() - $3 * interval '1 month')`, [e.id, admin.accountId, months]); return e; };
  const row = async (id: string) => (await s.staffWithAccess(admin)).find((r) => r.id === id);
  beforeAll(async () => {
    [s, ex, au] = await Promise.all([import('../../src/lib/server/staff-access'), import('../../src/lib/server/experts'), import('../../src/lib/server/audit')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); admin = { accountId: (await account('admin')).id, role: 'admin' };
    return async () => { await owner.end(); };
  });

  it('lists staff only, with when each last did something, and flags a role nobody uses', async () => {
    const [m, old, man, waiting] = [await account('moderator'), await account('moderator'), await account('member'), await account('expert', 'pending')];
    await owner.query(`UPDATE operational.accounts SET created_at = now() - interval '91 days' WHERE id = ANY($1)`, [[m.id, old.id]]); await au.auditEvent(m.id, 'auth.signin', {});
    expect(await row(m.id)).toMatchObject({ handle: m.handle, role: 'moderator', secondStep: false, quiet: false, lastUsed: expect.any(String), check: null });
    expect(await row(old.id)).toMatchObject({ lastUsed: null, quiet: true }); expect(await row(man.id)).toBeUndefined(); expect(await row(waiting.id)).toBeUndefined();
    await expect(s.staffWithAccess({ accountId: m.id, role: 'moderator' })).rejects.toThrow('forbidden');
  });

  it('due after six months, checked once, then not due; the number only for an admin, only while due, and logged', async () => {
    const e = await pro(6), fresh = await pro(5), mod = { accountId: (await account('moderator')).id, role: 'moderator' };
    expect((await row(e.id))!.check).toMatchObject({ due: true, hasNumber: true }); expect((await row(fresh.id))!.check!.due).toBe(false);
    expect(await s.myRecheck(e.id)).toMatchObject({ due: true, result: null, on: expect.any(String) }); expect(await s.myRecheck(admin.accountId)).toBeNull(); expect(await s.myRecheck((await account('expert', 'pending')).id)).toBeNull();
    expect(JSON.stringify(await s.staffWithAccess(admin))).not.toContain(NUMBER); // the list never holds a number
    expect(await ex.revealRegistration(mod, e.id, 'why', 'recheck')).toEqual({ ok: false, reason: 'forbidden' }); expect(await ex.revealRegistration(admin, e.id, 'why')).toEqual({ ok: false, reason: 'not_found' });
    expect(await ex.revealRegistration(admin, e.id, ' ', 'recheck')).toEqual({ ok: false, reason: 'reason_required' }); expect(await ex.revealRegistration(admin, fresh.id, 'why', 'recheck')).toEqual({ ok: false, reason: 'not_found' });
    expect(await ex.revealRegistration(admin, e.id, 'six month check', 'recheck')).toEqual({ ok: true, registration: NUMBER });
    expect((await owner.query(`SELECT count(*)::int n FROM audit.log WHERE actor = $1 AND event_type = 'registration.decrypt'`, [admin.accountId])).rows[0].n).toBe(1);

    expect(await s.recordRecheck(admin, e.id, 'same', '  ')).toEqual({ ok: false, reason: 'note_required' });
    const both = await Promise.all([s.recordRecheck(admin, e.id, 'missing', 'Not on the list today.'), s.recordRecheck(admin, e.id, 'missing', 'Not on the list today.')]);
    expect(both.filter((r) => r.ok)).toHaveLength(1);
    expect((await row(e.id))!.check).toMatchObject({ due: false, result: 'missing', note: 'Not on the list today.' });
    // F488: he hears of it once, from a line that says nothing of what was found, and it leads to the page that does
    const { listNotifications } = await import('../../src/lib/server/notifications'); await expect.poll(async () => (await listNotifications(e.id)).map((n) => n.href)).toEqual(['/expert/registration']);
    expect((await listNotifications(e.id))[0].text).not.toMatch(/missing|not on the/i);
    const his = (await s.myRecheck(e.id))!; expect(his).toMatchObject({ due: false, result: 'missing', note: 'Not on the list today.' }); expect(Math.round((Date.parse(his.next!) - Date.parse(his.on!)) / 86_400_000)).toBeGreaterThan(180); // PR-05: his own page (F253)
    // F265: a note from before the admin was told he can read it is not on his page; it stays in his download
    await owner.query('UPDATE operational.register_checks SET note_shown = false WHERE account_id = $1', [e.id]); expect(await s.myRecheck(e.id)).toMatchObject({ result: 'missing', note: null }); await owner.query('UPDATE operational.register_checks SET note_shown = true WHERE account_id = $1', [e.id]);
    expect((await owner.query('SELECT expert_status FROM operational.accounts WHERE id = $1', [e.id])).rows[0].expert_status).toBe('verified'); // nothing happens by itself
    expect(await s.recheckExport(e.id)).toEqual([{ on: expect.any(String), result: 'missing', note: 'Not on the list today.' }]);
    await expect(s.recordRecheck(mod, e.id, 'same', 'x')).rejects.toThrow('forbidden');
    const log = (await owner.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'expert.rechecked'`, [admin.accountId])).rows; expect(log).toEqual([{ meta: { accountId: e.id, result: 'missing' } }]);
  });
});
