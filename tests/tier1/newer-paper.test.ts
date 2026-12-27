import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

/** F347 (PR-05) — a checked professional sends a newer paper: the approved ones stay, his check is due at once, and an admin's look settles it. Real database and disk. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 newer paper SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('a newer paper (Tier 1)', () => {
  let ex: typeof import('../../src/lib/server/experts'), st: typeof import('../../src/lib/server/staff-access'), owner: pg.Client; const ids: string[] = [], was = process.env.CREDENTIAL_DIR, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-paper-')), PDF = (t: string) => Buffer.from('%PDF-1.4 synthetic ' + t);
  const person = async (role: string, status = 'none') => { const id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, ['np_' + randomBytes(4).toString('hex'), role, status])).rows[0].id as string; ids.push(id); return id; };
  const files = async (id: string) => (await owner.query('SELECT kind, storage_path FROM operational.expert_credentials WHERE account_id = $1 ORDER BY kind', [id])).rows;
  beforeAll(async () => { process.env.CREDENTIAL_DIR = dir; owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); [ex, st] = await Promise.all([import('../../src/lib/server/experts'), import('../../src/lib/server/staff-access')]); });
  afterAll(async () => { await owner.query('DELETE FROM operational.register_checks WHERE account_id = ANY($1)', [ids]); await owner.query('DELETE FROM operational.accounts WHERE id = ANY($1)', [ids]); await owner.end(); fs.rmSync(dir, { recursive: true, force: true }); if (was === undefined) delete process.env.CREDENTIAL_DIR; else process.env.CREDENTIAL_DIR = was; });

  it('beside the approved papers, never over them; the check is due; an admin sees it; after her look it is settled, and the next one asks again', async () => {
    const id = await person('expert', 'pending'), admin = { accountId: await person('admin'), role: 'admin' }; for (const k of ex.CREDENTIAL_KINDS) expect((await ex.addCredential(id, k, 'a.pdf', PDF(k))).ok).toBe(true);
    expect(await ex.addNewerPaper(id, 'card.pdf', PDF('too soon'))).toEqual({ ok: false, reason: 'not_verified' }); const before = await files(id); expect(before).toHaveLength(3);
    await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [id]); await owner.query(`INSERT INTO operational.verification_decisions (account_id, decided_by, decision, note) VALUES ($1, $2, 'verified', 'synthetic')`, [id, admin.accountId]);
    expect((await st.myRecheck(id))).toMatchObject({ due: false, paper: null }); expect(await ex.addCredential(id, 'certificate', 'a.pdf', PDF('swap'))).toEqual({ ok: false, reason: 'already_checked' });
    expect((await ex.addNewerPaper(id, 'card.pdf', PDF('one'))).ok).toBe(true); const now = await files(id); expect(now.filter((f) => f.kind !== 'renewal')).toEqual(before); for (const f of now) expect(fs.existsSync(path.join(dir, f.storage_path))).toBe(true);
    expect(await st.myRecheck(id)).toMatchObject({ due: true, paper: { waits: true } }); const row = (await st.staffWithAccess(admin)).find((r) => r.id === id)!; expect(row.check).toMatchObject({ due: true, paper: { fresh: true } }); expect((await ex.credentialFile(row.check!.paper!.id))!.bytes.toString()).toContain('synthetic one');
    expect(await st.recordRecheck(admin, id, 'same', 'looked at it')).toEqual({ ok: true }); expect(await st.myRecheck(id)).toMatchObject({ due: false, paper: { waits: false } });
    expect((await ex.addNewerPaper(id, 'card.pdf', PDF('two'))).ok).toBe(true); expect(await st.myRecheck(id)).toMatchObject({ due: true, paper: { waits: true } }); expect((await files(id)).filter((f) => f.kind === 'renewal')).toHaveLength(1);
    await owner.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages) VALUES ($1, 'Counsellor', '3–5', '{English}')`, [id]);
    const { exportData } = await import('../../src/lib/server/rights'); expect(JSON.stringify(await exportData(id))).toContain('"renewal"');
  });
  it('a newer paper is never one of the three he needs to be checked, and a file that is not what it says is refused', async () => {
    const id = await person('expert', 'verified'); expect(await ex.addNewerPaper(id, 'card.pdf', Buffer.from('not a pdf'))).toEqual({ ok: false, reason: 'bad_type' }); expect((await ex.addNewerPaper(id, 'card.pdf', PDF('x'))).ok).toBe(true);
    await owner.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [id]); for (const k of ex.CREDENTIAL_KINDS.slice(0, 2)) await ex.addCredential(id, k, 'a.pdf', PDF(k)); expect(await ex.submitForReview(id)).toEqual({ ok: false, reason: 'documents_missing' }); expect((await ex.myStatus(id))!.attached).toHaveLength(2);
  });
});
