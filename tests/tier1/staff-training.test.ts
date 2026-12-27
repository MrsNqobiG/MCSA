import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/moderator-training.v0.json';

/** N61, MD-26, MD-01 (L972): a moderator who joined by a link opens no live queue until he did his training and signed. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 staff training SKIPPED: database not configured. Not closable on a skip.');

describe('the training words', () => {
  it('every part has one right answer that exists, and no number that could be a phone number', () => {
    for (const p of cfg.parts) { expect(p.answers[p.right], p.id).toBeTruthy(); expect(p.lines.length).toBeGreaterThan(1); }
    expect(new Set(cfg.parts.map((p) => p.id)).size).toBe(cfg.parts.length); expect(JSON.stringify(cfg)).not.toMatch(/\d[\d ]{6,}\d/);
  });
});

describe.skipIf(!HAVE_DB)('no live queue before he signed', () => {
  let t: typeof import('../../src/lib/server/staff-training'), auth: typeof import('../../src/lib/server/auth'), inv: typeof import('../../src/lib/server/staff-invites'), page: any, db: pg.Client;
  const account = async (role: string) => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, $2, 'x', 'x') RETURNING id`, ['st_' + randomBytes(5).toString('hex'), role])).rows[0].id as string;
  const invited = async (outcome = 'approved') => { const id = await account('moderator'), by = await account('admin'), two = await account('admin');
    await db.query(`INSERT INTO operational.approvals (kind, subject_id, role, reason, asked_by, derived_from, outcome, decided_by, decided_at, note) VALUES ('give_role', $1, 'moderator', 'synthetic', $2, 'staff_invite', $3, $4, now(), 'synthetic')`, [id, by, outcome, two]); return id; };
  const session = async (id: string) => (await auth.getSession(await auth.createSession(id)))!;
  const press = (s: unknown, name: string, f: Record<string, string>) => page.actions[name]({ locals: { session: s }, request: new Request('https://localhost/x', { method: 'POST', body: new URLSearchParams(f) }) }).catch((e: any) => e);
  const doAll = async (id: string) => { for (const p of cfg.parts) expect(await t.finishPart(id, p.id, p.right)).toBe(true); };
  beforeAll(async () => {
    [t, auth, inv, page] = await Promise.all([import('../../src/lib/server/staff-training'), import('../../src/lib/server/auth'), import('../../src/lib/server/staff-invites'), import('../../src/routes/staff/training/+page.server')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
    return async () => { await db.query(`DELETE FROM operational.approvals WHERE subject_id IN (SELECT id FROM operational.accounts WHERE handle LIKE 'st\\_%')`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'st\\_%'`); await db.end(); };
  });

  it('every page and every press of the queues sends him to his training; signing opens them in the same session', async () => {
    const id = await invited(), sid = await auth.createSession(id), s = (await auth.getSession(sid))!; expect(s.trainingDue).toBe(true);
    const mods = { ...import.meta.glob('../../src/routes/moderate/**/+page.server.ts'), ...import.meta.glob('../../src/routes/review/+page.server.ts'), ...import.meta.glob('../../src/routes/verify/+page.server.ts'), ...import.meta.glob('../../src/routes/staff/{shift,look-again,rota}/+page.server.ts') };
    const ev = (path: string) => { const u = new URL('https://localhost/x?why=synthetic'); return { locals: { session: s }, url: u, params: { id: '00000000-0000-4000-8000-000000000000' }, setHeaders: () => {}, depends: () => {}, cookies: { get: () => undefined, set: () => {} }, isDataRequest: false, request: new Request(u, { method: path === 'load' ? 'GET' : 'POST', ...(path === 'load' ? {} : { body: new URLSearchParams() }) }) }; };
    let n = 0;
    for (const [f, get] of Object.entries(mods)) { if (f.includes('/huddle/')) continue; const m // his peers' room is open to him: it holds no man's words
      = (await get()) as any; for (const [name, run] of [['load', m.load], ...Object.entries(m.actions ?? {})] as [string, any][]) { if (!run) continue; n++; await expect((async () => run(ev(name)))(), `${f} ${name}`).rejects.toMatchObject({ status: 303, location: '/staff/training' }); } }
    expect(n).toBeGreaterThan(30);
    await doAll(id); expect((await auth.getSession(sid))!.trainingDue, 'done is not signed').toBe(true);
    expect(await press(s, 'sign', { version: t.VERSION, yes: 'on' })).toMatchObject({ status: 303 }); expect((await auth.getSession(sid))!.trainingDue).toBeUndefined();
  });

  it('who is not locked: a moderator from before the link, an admin, a professional, a man whose link gave him nothing', async () => {
    for (const id of [await account('moderator'), await account('admin'), await account('expert'), await invited('declined')]) expect((await session(id)).trainingDue).toBeUndefined();
  });

  it('a wrong answer keeps nothing and is not written down; he can stop half way; he signs only for all of it and for these words', async () => {
    const id = await invited(), s = await session(id), p = cfg.parts[0];
    expect(await press(s, 'part', { part: p.id, answer: String(p.right + 1) })).toMatchObject({ status: 400 }); expect(await t.training(id)).toEqual({ done: [], signedAt: null, current: false });
    expect(await press(s, 'part', { part: 'nothing', answer: '0' })).toMatchObject({ status: 400 });
    await Promise.all([1, 2, 3].map(() => t.finishPart(id, p.id, p.right))); expect((await t.training(id)).done).toEqual([p.id]);
    expect(await press(s, 'sign', { version: t.VERSION, yes: 'on' })).toMatchObject({ status: 409 }); await doAll(id);
    expect(await press(s, 'sign', { version: t.VERSION })).toMatchObject({ status: 400 }); expect(await press(s, 'sign', { version: 'old', yes: 'on' })).toMatchObject({ status: 409 }); expect((await t.training(id)).signedAt).toBeNull();
    await Promise.all([t.sign(id, t.VERSION), t.sign(id, t.VERSION)]); const at = (await t.training(id)).signedAt; expect(at).toBeTruthy();
    expect((await db.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1`, [id])).rows).toEqual([{ event_type: 'staff.training_signed', meta: { version: t.VERSION } }]);
  });

  it('new words later close nothing; the page never tells the right answer; an admin sees how far he is, a member sees nothing', async () => {
    const id = await invited(); await doAll(id); await t.sign(id, t.VERSION); await db.query(`UPDATE operational.staff_training SET version = 'older' WHERE account_id = $1`, [id]);
    expect((await session(id)).trainingDue).toBeUndefined(); expect(await t.training(id)).toMatchObject({ current: false });
    const got = await page.load({ locals: { session: await session(await invited()) }, url: new URL(`https://localhost/staff/training?part=${cfg.parts[0].id}`), setHeaders: () => {} }); expect(got.part.answers).toEqual(cfg.parts[0].answers); expect(JSON.stringify(got)).not.toContain(cfg.parts[0].why); expect(got.part).not.toHaveProperty('right');
    await expect((async () => page.load({ locals: { session: await session(await account('member')) }, url: new URL('https://localhost/staff/training'), setHeaders: () => {} }))()).rejects.toMatchObject({ status: 403 });
    await expect(inv.invites({ accountId: id, role: 'moderator' })).rejects.toThrow('forbidden');
  });
});
