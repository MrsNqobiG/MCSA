import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/pro-notice.v0.json';

/** F232 (PR-01) — a professional reads what is written down about him before the server takes his details or a paper. Real database, the real doors. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 pro-notice SKIPPED: databases not configured. Not closable on a skip.');
it('the words, and the checks they list, can only change with a new version, a new hash and a line that says what changed', async () => {
  const { PRO_WORDING } = await import('../../src/lib/server/staff-notice');
  expect(PRO_WORDING, 'the words changed: raise version, set wording to this hash, and add a line to changed').toBe(cfg.wording);
  for (let v = 2; v <= cfg.version; v++) expect((cfg.changed as Record<string, string>)[String(v)]?.length ?? 0).toBeGreaterThan(10);
});
describe.skipIf(!HAVE_DB)('the notice for a professional (Tier 1)', () => {
  let n: typeof import('../../src/lib/server/staff-notice'), owner: pg.Client;
  const api = { notice: import('../../src/routes/api/expert/notice/+server'), profile: import('../../src/routes/api/expert/profile/+server'), papers: import('../../src/routes/api/expert/credentials/+server') };
  const account = async (role: string, status: string | null = null) => (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', COALESCE($3, 'none')) RETURNING id`, ['pn_' + randomBytes(4).toString('hex'), role, status])).rows[0].id as string;
  const as = (accountId: string, role = 'expert', expertStatus: string | null = 'pending') => ({ session: { accountId, role, expertStatus, mfaEnrolled: true } });
  const call = async (h: unknown, locals: unknown, body?: unknown) => { const form = body instanceof FormData; const r = await (h as (e: unknown) => Promise<Response>)({ locals, request: new Request('http://x/', body === undefined ? {} : { method: 'POST', body: form ? body : JSON.stringify(body), headers: form ? {} : { 'content-type': 'application/json' } }) }); return { status: r.status, body: await r.json() }; };
  const paper = () => { const f = new FormData(); f.append('kind', 'certificate'); f.append('file', new File([Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(16, 1)])], 'c.png', { type: 'image/png' })); return f; };
  const DETAILS = { profession: 'Psychologist', years: '3–5', registration: 'SYNTHETIC 1', languages: ['English'] };
  beforeAll(async () => { process.env.CREDENTIAL_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-pn-')); n = await import('../../src/lib/server/staff-notice'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.end(); }; });

  it('nothing of his is taken before he has read the words as they are now; then it is', async () => {
    const me = await account('expert', 'pending'), who = as(me), [N, P, C] = [await api.notice, await api.profile, await api.papers], kept = async () => (await owner.query(`SELECT (SELECT count(*) FROM operational.expert_profiles WHERE account_id = $1)::int AS details, (SELECT count(*) FROM operational.expert_credentials WHERE account_id = $1)::int AS papers`, [me])).rows[0];
    const refused = { status: 409, body: { ok: false, reason: 'notice_first' } };
    expect(await call(P.POST, who, DETAILS)).toEqual(refused); expect(await call(C.POST, who, paper())).toEqual(refused); expect(await kept()).toEqual({ details: 0, papers: 0 });
    const words = (await call(N.GET, who)).body; expect(words.notice.items.length).toBeGreaterThan(3); expect(words.notice.watch.length).toBeGreaterThan(3);
    expect((await call(N.POST, who, { wording: 'f'.repeat(64) })).body.reason).toBe('words_changed'); expect(await call(P.POST, who, DETAILS)).toEqual(refused);
    expect((await call(N.POST, who, { wording: words.wording })).status).toBe(200); expect((await call(P.POST, who, DETAILS)).status).toBe(200); expect((await call(C.POST, who, paper())).status).toBe(200); expect(await kept()).toEqual({ details: 1, papers: 1 });
    await owner.query(`UPDATE operational.staff_notice_read SET wording = $2, version = 0 WHERE account_id = $1 AND notice = 'pro'`, [me, 'a'.repeat(64)]); expect(await call(C.POST, who, paper())).toEqual(refused);
  });
  it('it is not the staff notice, it is in his data copy, and the log says he read it, once', async () => {
    const me = await account('expert', 'pending'); expect(await n.readNotice(me, n.WORDING, 'pro')).toBe(false); expect(await n.readNotice(me, n.PRO_WORDING, 'pro')).toBe(true); await n.readNotice(me, n.PRO_WORDING, 'pro'); expect(await n.noticeRead(me)).toBeNull();
    expect(await n.readNotice(me, n.WORDING)).toBe(true); expect(await n.noticeRead(me, 'pro')).toMatchObject({ current: true, version: cfg.version });
    expect(await (await import('../../src/lib/server/rights')).exportData(me)).toMatchObject({ proNotice: { version: cfg.version }, staffNotice: { current: true } });
    expect((await owner.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type LIKE '%notice_read' ORDER BY id`, [me])).rows.map((r) => r.event_type)).toEqual(['pro.notice_read', 'staff.notice_read']);
  });
  it('a member and somebody signed out can\'t open it', async () => { const N = await api.notice; expect((await call(N.GET, { session: null })).status).toBe(401); expect((await call(N.GET, as(await account('member'), 'member', null))).status).toBe(403); expect((await call(N.POST, as(await account('moderator'), 'moderator', null), { wording: n.PRO_WORDING })).status).toBe(403); });
});
