import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** N55 (L980): facts a person may have to report outside MCSA. Who may write, read and decide; scrambled where kept; nothing sent, nobody's post or account touched. Written first. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 outside reports SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('N55: a report outside MCSA', () => {
  let out: any, page: any, one: any, db: pg.Client, a: string, b: string, admin: string, man: string;
  const who = (accountId: string, role = 'moderator') => ({ accountId, role }), FACTS = 'synthetic facts ' + randomBytes(4).toString('hex');
  const account = async (role: string) => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, $2, 'x', 'x') RETURNING id`, ['or_' + randomBytes(5).toString('hex'), role])).rows[0].id as string;
  const note = async (over = {}) => { const r = await out.noteOutside(who(a), { kind: 'child', facts: FACTS, reportId: null, ...over }); expect(r.ok).toBe(true); return r.id as string; };
  const log = async (type: string, id: string) => (await db.query(`SELECT actor, meta FROM audit.log WHERE event_type = $1 AND meta->>'id' = $2`, [type, id])).rows;
  const session = (id: string, role: string) => ({ session: { accountId: id, sessionId: 's', handle: 'x', role, expertStatus: role === 'expert' ? 'verified' : 'none', mfaEnrolled: true } });
  beforeAll(async () => {
    [out, page, one] = await Promise.all([import(/* @vite-ignore */ '../../src/lib/server/outside-reports.ts' as string), import(/* @vite-ignore */ '../../src/routes/moderate/outside/+page.server.ts' as string), import(/* @vite-ignore */ '../../src/routes/moderate/outside/[id]/+page.server.ts' as string)]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [a, b, admin, man] = [await account('moderator'), await account('moderator'), await account('admin'), await account('member')];
    return async () => { await db.query(`DELETE FROM operational.outside_reports WHERE noted_by IN (SELECT id FROM operational.accounts WHERE handle LIKE 'or\\_%') OR noted_by IS NULL`); await db.query(`DELETE FROM operational.reports WHERE reporter_account_id IN (SELECT id FROM operational.accounts WHERE handle LIKE 'or\\_%')`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'or\\_%'`); await db.end(); };
  });

  it('staff moderators and admins only, by the role they have now, not the one their page was opened with', async () => {
    const id = await note();
    for (const x of [who(man, 'member'), who(man, 'expert'), who(man, 'moderator')]) { // the last one: his page still says moderator
      expect(await out.noteOutside(x, { kind: 'child', facts: 'x', reportId: null })).toEqual({ ok: false, reason: 'forbidden' }); expect(await out.openOutside(x, id, 'why')).toEqual({ ok: false, reason: 'forbidden' });
      expect(await out.decideOutside(x, id, { decision: 'no_report', why: 'x', by: '' })).toEqual({ ok: false, reason: 'forbidden' }); await expect(out.outsideList(x)).rejects.toThrow();
    }
    for (const mod of [page, one]) for (const role of ['member', 'expert']) await expect(mod.load({ locals: session(man, role), url: new URL('http://localhost/x?why=y'), params: { id }, setHeaders: () => {} })).rejects.toMatchObject({ status: 403 });
    expect((await out.openOutside(who(admin, 'admin'), id, 'synthetic')).ok).toBe(true);
  });
  it('the facts are scrambled where they are kept, not in the list, and not in the log', async () => {
    const id = await note(), row = (await db.query('SELECT * FROM operational.outside_reports WHERE id = $1', [id])).rows[0]; expect(row.facts_enc.toString('latin1')).not.toContain(FACTS); expect(JSON.stringify({ ...row, facts_enc: null })).not.toContain('synthetic facts');
    expect(JSON.stringify(await out.outsideList(who(b)))).not.toContain(FACTS); const l = await log('outside.noted', id); expect(l).toHaveLength(1); expect(l[0].actor).toBe(a); expect(JSON.stringify(l)).not.toContain(FACTS); expect(JSON.stringify(l)).not.toContain('child');
  });
  it('each time somebody reads them it is written down first, with his reason; no reason, no facts', async () => {
    const id = await note(); expect(await out.openOutside(who(b), id, '  ')).toEqual({ ok: false, reason: 'bad_request' }); expect(await log('outside.decrypt', id)).toHaveLength(0);
    expect(await out.openOutside(who(b), id, 'to decide')).toMatchObject({ ok: true, one: { facts: FACTS, kind: 'child', decision: null } }); expect((await log('outside.decrypt', id)).map((x) => [x.actor, x.meta.reason])).toEqual([[b, 'to decide']]);
    await expect(one.load({ locals: session(b, 'moderator'), url: new URL('http://localhost/x'), params: { id }, setHeaders: () => {} })).rejects.toMatchObject({ status: 303, location: '/moderate' });
    const l = (await db.query(`INSERT INTO operational.lockdowns (trigger, reason) VALUES ('decrypt_volume', 'synthetic') RETURNING id`)).rows[0].id; try { expect(await out.openOutside(who(b), id, 'to decide')).toEqual({ ok: false, reason: 'locked' }); } finally { await db.query('DELETE FROM operational.lockdowns WHERE id = $1', [l]); }
    const most = 20 * Number(process.env.RATE_LIMIT_MULTIPLIER ?? 1); for (let i = 0; i < most; i += 25) await Promise.all(Array.from({ length: Math.min(25, most - i) }, () => out.openOutside(who(a), id, 'again'))); const n = (await log('outside.decrypt', id)).length; expect(await out.openOutside(who(a), id, 'again')).toEqual({ ok: false, reason: 'too_many' }); expect(await log('outside.decrypt', id)).toHaveLength(n);
  });
  it('a person decides, once, with his reason; a yes names who reports it', async () => {
    const id = await note(), d = (o: object, x = who(b)) => out.decideOutside(x, id, { decision: 'report', why: 'synthetic why', by: 'a colleague', ...o });
    expect(await d({ by: ' ' })).toEqual({ ok: false, reason: 'bad_request' }); expect(await d({ why: '' })).toEqual({ ok: false, reason: 'bad_request' }); expect(await d({ decision: 'maybe' })).toEqual({ ok: false, reason: 'bad_request' });
    const both = await Promise.all([d({}), d({ decision: 'no_report' }, who(admin, 'admin'))]); expect(both.filter((x) => x.ok)).toHaveLength(1); expect(both.find((x) => !x.ok)).toEqual({ ok: false, reason: 'decided' });
    expect(await log('outside.decided', id)).toHaveLength(1); expect((await db.query('SELECT why_enc FROM operational.outside_reports WHERE id = $1', [id])).rows[0].why_enc.toString('latin1')).not.toContain('synthetic why');
  });
  it('nothing happens to the man, his post or the report on it, and he is not told; the team is, without what it is about', async () => {
    const p = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', 'synthetic') RETURNING id`, [man])).rows[0].id, r = (await db.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref) VALUES ($1, 'post', $2) RETURNING id`, [b, p])).rows[0].id;
    const id = await note({ reportId: r }); await out.decideOutside(who(b), id, { decision: 'report', why: 'x', by: 'y' });
    expect((await db.query('SELECT hidden, covered_at FROM operational.posts WHERE id = $1', [p])).rows).toEqual([{ hidden: false, covered_at: null }]); expect((await db.query('SELECT status FROM operational.reports WHERE id = $1', [r])).rows[0].status).toBe('open');
    for (const t of ['notifications', 'staff_notices', 'bans']) expect((await db.query(`SELECT 1 FROM operational.${t} WHERE account_id = $1`, [man])).rowCount, t).toBe(0);
    const lines = (await db.query('SELECT text FROM operational.notifications WHERE account_id = $1', [b])).rows.map((x) => x.text as string); expect(lines.length).toBeGreaterThan(0); expect(lines.join()).not.toMatch(/child|sexual|disab|abuse|synthetic/i);
    expect((await db.query('SELECT 1 FROM operational.notifications WHERE account_id = $1', [a])).rowCount).toBe(0);
  });
  it('a made-up kind, too many words or a report that is not there is refused; one who leaves takes his name, not the facts', async () => {
    for (const bad of [{ kind: 'other' }, { facts: ' ' }, { facts: 'x'.repeat(2001) }, { reportId: '00000000-0000-4000-8000-000000000000' }]) expect(await out.noteOutside(who(a), { kind: 'child', facts: 'x', reportId: null, ...bad }), Object.keys(bad)[0]).toEqual({ ok: false, reason: 'bad_request' });
    const c = await account('moderator'), r = await out.noteOutside(who(c), { kind: 'sexual', facts: FACTS, reportId: null }); await db.query('DELETE FROM operational.accounts WHERE id = $1', [c]);
    expect(await out.openOutside(who(b), r.id, 'x')).toMatchObject({ ok: true, one: { facts: FACTS, by: null } });
  });
});
