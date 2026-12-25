import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/pro-agreement.v0.json';

/** F233 (N42) — a professional signs how professionals work here before a person reads his file, and again when the words change. Real database, the real door. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 pro-agreement SKIPPED: databases not configured. Not closable on a skip.');
it('the words can only change with a new version, a new hash and a line that says what changed; they are not called approved', async () => {
  const { AGREED_WORDS } = await import('../../src/lib/server/pro-agreement');
  expect(AGREED_WORDS, 'the words changed: raise version, set wording to this hash, and add a line to changed').toBe(cfg.wording); expect(cfg.approved).toBe(false);
  for (let v = 2; v <= cfg.version; v++) expect((cfg.changed as Record<string, string>)[String(v)]?.length ?? 0).toBeGreaterThan(10);
});
describe.skipIf(!HAVE_DB)('the agreement (Tier 1)', () => {
  let a: typeof import('../../src/lib/server/pro-agreement'), owner: pg.Client, me: string;
  beforeAll(async () => {
    a = await import('../../src/lib/server/pro-agreement'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    me = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, 'expert', 'x', 'pending') RETURNING id`, ['pa_' + randomBytes(4).toString('hex')])).rows[0].id; return async () => { await owner.end(); };
  });
  const send = async () => { const { POST } = await import('../../src/routes/api/expert/status/+server'); const r = await (POST as unknown as (e: unknown) => Promise<Response>)({ locals: { session: { accountId: me, role: 'expert', expertStatus: 'pending', mfaEnrolled: true } } }); return { status: r.status, reason: (await r.json()).reason }; };
  const sent = async () => (await owner.query('SELECT submitted_at FROM operational.expert_profiles WHERE account_id = $1', [me])).rows[0]?.submitted_at ?? null;

  it('what is missing is said first, then he signs, and only then a person gets his file', async () => {
    expect((await send()).reason).toBe('documents_missing');
    await owner.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band) VALUES ($1, 'Psychologist', '3–5')`, [me]);
    for (const k of ['certificate', 'id_document', 'proof_of_practice']) await owner.query(`INSERT INTO operational.expert_credentials (account_id, kind, original_name, mime, bytes, sha256, storage_path) VALUES ($1, $2, 'x.png', 'image/png', 9, $3, $4)`, [me, k, 'a'.repeat(64), `${me}/${k}.png`]);
    expect(await send()).toEqual({ status: 409, reason: 'agreement_first' }); expect(await sent()).toBeNull();
    expect(await a.signAgreement(me, 'f'.repeat(64))).toBe(false); expect(await a.agreementDue(me)).toBe(true);
    expect(await a.signAgreement(me, a.AGREED_WORDS)).toBe(true); expect((await send()).status).toBe(200); expect(await sent()).not.toBeNull();
  });
  it('signing twice is one line in the log and one in his record; both are in his data copy; no line can be changed', async () => {
    const first = await a.signedAgreement(me); await a.signAgreement(me, a.AGREED_WORDS); expect(await a.signedAgreement(me)).toEqual(first);
    expect((await owner.query(`SELECT 1 FROM audit.log WHERE actor = $1 AND event_type = 'pro.agreement_signed'`, [me])).rowCount).toBe(1);
    expect((await (await import('../../src/lib/server/rights')).exportData(me)).agreementsYouSigned).toMatchObject([{ version: cfg.version, wording: a.AGREED_WORDS }]);
    const op = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL }); await op.connect();
    for (const q of [`UPDATE operational.pro_agreements SET version = 9`, `DELETE FROM operational.pro_agreements`]) await expect(op.query(q)).rejects.toThrow(/permission denied/); await op.end();
  });
  it('when the words change he signs again, and the old one stays', async () => {
    await owner.query(`UPDATE operational.pro_agreements SET wording = $2, version = 0 WHERE account_id = $1`, [me, 'a'.repeat(64)]); expect(await a.agreementDue(me)).toBe(true); expect(await a.signedAgreement(me)).toMatchObject({ current: false });
    await a.signAgreement(me, a.AGREED_WORDS); expect(await a.agreementDue(me)).toBe(false); expect(await a.agreementsSigned(me)).toHaveLength(2);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [me]); expect((await owner.query('SELECT 1 FROM operational.pro_agreements WHERE account_id = $1', [me])).rowCount).toBe(0);
  });
});
