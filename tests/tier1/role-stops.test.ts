import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

/** F359 (PR-47, MD-25, AD-05) — a staff role stopped for now, or because a registration lapsed: shut at once, and nothing opens again without another person. Real database and disk. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 role-stops SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('a staff role that stops for now (Tier 1)', () => {
  let r: typeof import('../../src/lib/server/role-removal'), ex: typeof import('../../src/lib/server/experts'), auth: typeof import('../../src/lib/server/auth'), n: typeof import('../../src/lib/server/notifications'), owner: pg.Client;
  const was = process.env.CREDENTIAL_DIR, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-stop-')), PDF = Buffer.from('%PDF-1.4\nsynthetic paper\n');
  const one = async (role: string, status = 'none') => { const handle = 'rs_' + randomBytes(5).toString('hex'), id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string; return { id, accountId: id, handle, role }; };
  const pro = async () => { const p = await one('expert', 'verified'); await owner.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages) VALUES ($1, 'Counsellor', '3–5', '{English}')`, [p.id]); return p; };
  const now = async (id: string) => (await owner.query('SELECT role, expert_status FROM operational.accounts WHERE id = $1', [id])).rows[0];
  const papers = async (id: string) => (await owner.query('SELECT kind FROM operational.expert_credentials WHERE account_id = $1', [id])).rows.map((x) => x.kind);
  const onDisk = (id: string) => (fs.existsSync(path.join(dir, id)) ? fs.readdirSync(path.join(dir, id)).length : 0);
  const stop = async (admin: { accountId: string; role: string }, p: { id: string; role: string }, kind: 'paused' | 'lapsed') => { expect(await r.takeRoleAway(admin, p.id, p.role, 'synthetic: ' + kind, kind)).toEqual({ ok: true }); return (await r.myRoleEnded(p.id))[0].id; };
  beforeAll(async () => {
    process.env.CREDENTIAL_DIR = dir; owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    [r, ex, auth, n] = await Promise.all([import('../../src/lib/server/role-removal'), import('../../src/lib/server/experts'), import('../../src/lib/server/auth'), import('../../src/lib/server/notifications')]);
  });
  afterAll(async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'rs\\_%'`); await owner.end(); fs.rmSync(dir, { recursive: true, force: true }); if (was === undefined) delete process.env.CREDENTIAL_DIR; else process.env.CREDENTIAL_DIR = was; });

  it('lapsed: signed out and shut at once; his newer paper puts him on the list for a person, and opens nothing', async () => {
    const admin = await one('admin'), p = await pro(), sid = await auth.createSession(p.id), id = await stop(admin, p, 'lapsed');
    expect(await now(p.id)).toEqual({ role: 'member', expert_status: 'none' }); expect(await auth.getSession(sid)).toBeNull();
    expect((await r.myRoleEnded(p.id))[0]).toMatchObject({ kind: 'lapsed', reason: 'synthetic: lapsed', back: null, canSendPaper: true });
    await expect.poll(async () => (await n.listNotifications(p.id)).map((x) => x.text)).toContain('Your staff role has stopped for now. Open this to see why.');
    expect(await r.sendLapsedPaper(p.id, id, 'card.pdf', Buffer.from('not a paper'))).toEqual({ ok: false, reason: 'bad_type' }); expect((await now(p.id)).role).toBe('member');
    expect(await r.sendLapsedPaper(p.id, id, 'card.pdf', PDF)).toEqual({ ok: true }); expect(await now(p.id)).toEqual({ role: 'expert', expert_status: 'pending' }); expect(await papers(p.id)).toEqual(['renewal']);
    const waiting = (await ex.pendingExperts(admin.id, 10_000)).find((x) => x.accountId === p.id)!; expect(waiting.stopped).toMatchObject({ kind: 'lapsed', reason: 'synthetic: lapsed' }); expect(waiting.documents).toHaveLength(1);
    expect(await r.sendLapsedPaper(p.id, id, 'card.pdf', PDF)).toEqual({ ok: false, reason: 'not_lapsed' }); expect(onDisk(p.id)).toBe(1); // the refused copy is not left behind
    expect(await r.liftStop(admin, id, 'x')).toEqual({ ok: false, reason: 'gone' }); expect(await r.askLook(p.id, id, 'please')).toBe(false);
    expect(await ex.decideVerification(admin, p.id, 'verified', 'synthetic: the card is in order', waiting.seen)).toEqual({ ok: true }); expect((await now(p.id)).expert_status).toBe('verified');
    expect((await owner.query('SELECT active FROM operational.on_call WHERE account_id = $1 AND active', [p.id])).rowCount).toBe(0);
  });

  it('only his own, only for a lapse, and never after the role ended', async () => {
    const admin = await one('admin'), [a, b, c] = [await pro(), await pro(), await pro()], man = await one('member'), lapsed = await stop(admin, a, 'lapsed'), paused = await stop(admin, b, 'paused');
    await r.takeRoleAway(admin, c.id, 'expert', 'synthetic'); const ended = (await r.myRoleEnded(c.id))[0].id;
    for (const [who, id] of [[man, lapsed], [b, lapsed], [b, paused], [c, ended]] as const) { expect(await r.sendLapsedPaper(who.id, id, 'card.pdf', PDF)).toEqual({ ok: false, reason: 'not_lapsed' }); expect(await papers(who.id)).toEqual([]); expect(onDisk(who.id)).toBe(0); expect((await now(who.id)).role).toBe('member'); }
    expect(await r.liftStop(admin, ended, 'x')).toEqual({ ok: false, reason: 'gone' });
    const mod = await one('moderator'); expect(await r.takeRoleAway(admin, mod.id, 'moderator', 'x', 'lapsed')).toEqual({ ok: false, reason: 'changed' }); expect((await now(mod.id)).role).toBe('moderator');
    await expect(owner.query(`UPDATE operational.role_removals SET back_at = now(), back_how = 'lifted', back_reason = 'x' WHERE id = $1`, [ended])).rejects.toThrow(/back_only_from_a_stop/);
    await expect(owner.query(`UPDATE operational.role_removals SET back_at = now(), back_how = 'paper' WHERE id = $1`, [paused])).rejects.toThrow(/back_by_paper/);
  });

  it('a pause is lifted by an admin only, with a reason he reads; a moderator then still needs another admin, a professional a check', async () => {
    const [admin, mod, p] = [await one('admin'), await one('moderator'), await pro()], m = await stop(admin, mod, 'paused'), q = await stop(admin, p, 'paused');
    for (const x of [mod, p, { accountId: mod.id, role: 'admin' }]) expect(await r.liftStop(x, m, 'x')).toEqual({ ok: false, reason: 'forbidden' });
    for (const w of [' ', 'x'.repeat(301)]) expect(await r.liftStop(admin, m, w)).toEqual({ ok: false, reason: 'bad_reason' });
    expect((await r.rolesTaken(admin)).find((t) => t.id === m)).toMatchObject({ kind: 'paused', canLift: true, back: null });
    expect(await r.liftStop(admin, m, 'synthetic: sorted out')).toEqual({ ok: true, next: 'approval' }); expect((await now(mod.id)).role).toBe('member');
    expect((await owner.query(`SELECT role, asked_by FROM operational.approvals WHERE subject_id = $1 AND outcome IS NULL`, [mod.id])).rows).toEqual([{ role: 'moderator', asked_by: admin.id }]);
    expect((await r.myRoleEnded(mod.id))[0]).toMatchObject({ kind: 'paused', back: { how: 'lifted', reason: 'synthetic: sorted out' } }); expect((await r.rolesTaken(admin)).find((t) => t.id === m)?.canLift).toBe(false);
    const both = await Promise.all([r.liftStop(admin, q, 'one'), r.liftStop(admin, q, 'two')]); expect(both.filter((x) => x.ok)).toEqual([{ ok: true, next: 'check' }]); expect(await now(p.id)).toEqual({ role: 'expert', expert_status: 'pending' });
    const { exportData } = await import('../../src/lib/server/rights'); expect(JSON.stringify((await exportData(mod.id)).staffRoleEnded)).toContain('synthetic: sorted out');
  });

  it('a paper and an admin at the same moment: one of them wins, and nothing is stuck', async () => {
    for (let i = 0; i < 6; i++) {
      const admin = await one('admin'), p = await pro(), id = await stop(admin, p, 'lapsed');
      const [a, b] = await Promise.all([r.sendLapsedPaper(p.id, id, 'card.pdf', PDF), r.liftStop(admin, id, 'x')]); expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1); expect(await now(p.id)).toEqual({ role: 'expert', expert_status: 'pending' }); expect(onDisk(p.id)).toBe(a.ok ? 1 : 0);
    }
  });
});
