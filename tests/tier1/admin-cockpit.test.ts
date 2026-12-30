import { beforeAll, afterEach, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F234 (N62) — the admin's first page: right counts, and one count that fails never takes the page away. Real database, the page's own load. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 admin-cockpit SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('the admin page (Tier 1)', () => {
  let owner: pg.Client, admin: string;
  const person = async (role: string, status: string) => (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, ['ck_' + randomBytes(4).toString('hex'), role, status])).rows[0].id as string;
  beforeAll(async () => { owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); admin = await person('admin', 'none'); return async () => { await owner.end(); }; });
  afterEach(() => vi.restoreAllMocks());
  const open = async (role = 'admin') => { const { load } = await import('../../src/routes/admin/+page.server'); return (await (load as unknown as (e: unknown) => Promise<{ waiting: Record<string, number | null>; status: { text: string } }>)({ locals: { session: { accountId: admin, role, expertStatus: 'none', mfaEnrolled: true } }, setHeaders() {} })); };

  it('a professional who has joined but sent no file does not wait for a check; one who sent it does', async () => {
    const before = (await open()).waiting.checks!, me = await person('expert', 'pending'); expect((await open()).waiting.checks).toBe(before);
    await owner.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band) VALUES ($1, 'Psychologist', '3–5')`, [me]); expect((await open()).waiting.checks).toBe(before);
    await owner.query('UPDATE operational.expert_profiles SET submitted_at = now() WHERE account_id = $1', [me]); expect((await open()).waiting.checks).toBe(before + 1);
  });
  it('registrations that must be looked up again are counted', async () => {
    const before = (await open()).waiting.rechecks!; await person('expert', 'verified'); expect((await open()).waiting.rechecks).toBe(before + 1);
  });
  it('one count that fails is not known, never nought, and the others still show', async () => {
    const { getPool } = await import('../../src/lib/server/db'), op = getPool('operational'), real = op.query.bind(op);
    vi.spyOn(op, 'query').mockImplementation(((q: string, v?: unknown[]) => String(q).includes('fund_requests') ? Promise.reject(new Error('down')) : real(q, v as never)) as never);
    const { waiting } = await open(); expect(waiting.fund).toBeNull(); expect(waiting.contact).not.toBeNull(); expect(waiting.checks).not.toBeNull();
  });
  it('with the whole database gone the page still opens, with nothing called empty', async () => {
    const { getPool } = await import('../../src/lib/server/db'); for (const p of ['operational', 'audit', 'clinical'] as const) vi.spyOn(getPool(p), 'query').mockImplementation((() => Promise.reject(new Error('down'))) as never);
    const { waiting } = await open(); expect(Object.values(waiting).every((n) => n === null), JSON.stringify(waiting)).toBe(true);
  });
  it('nobody but an admin', async () => { for (const r of ['member', 'expert', 'moderator']) await expect(open(r)).rejects.toMatchObject({ status: 403 }); });
});
