import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** L1107 (N3): the signal drops as his account is made, so he never sees his codes. Real database, the real route. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 sign-up-again SKIPPED: database not configured. Not closable on a skip.');
const PASS = 'correct horse battery';

describe.skipIf(!HAVE_DB)('the same sign-up sent again (Tier 1)', () => {
  let post: (body: unknown) => Promise<{ status: number; body: { ok: boolean; reason?: string; recoveryCodes?: string[] }; session?: string }>;
  let id: typeof import('../../src/lib/server/identity');
  let op: pg.Pool;
  const name = () => 'SA_' + randomBytes(5).toString('hex');
  const ask = (handle: string, more: object = {}) => ({ handle, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, true, false, false], ...more });
  const accounts = async (h: string) => (await op.query('SELECT id FROM operational.accounts WHERE lower(handle) = lower($1)', [h])).rows;

  beforeAll(async () => {
    vi.doMock('$lib/server/private-env.js', () => ({ env: process.env }));
    id = await import('../../src/lib/server/identity');
    const { POST } = await import('../../src/routes/api/auth/signup/+server') as unknown as { POST: (e: unknown) => Promise<Response> };
    post = async (body) => {
      let session: string | undefined;
      const r = await POST({ request: new Request('https://localhost/', { method: 'POST', body: JSON.stringify(body) }), getClientAddress: () => randomBytes(4).join('.'),
        cookies: { set: (n: string, v: string) => { if (n === 'mcsa_session') session = v; }, get: () => undefined, delete: () => {} } });
      return { status: r.status, body: await r.json(), session };
    };
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); vi.doUnmock('$lib/server/private-env.js'); };
  });

  it('gives him five codes that work, one account, one sign-in, and what he chose this time', async () => {
    const h = name(), one = await post(ask(h)), two = await post(ask(h.toLowerCase(), { consents: [true, false, true, false] }));
    expect([one.status, two.status]).toEqual([200, 200]);
    expect(two.body.recoveryCodes).toHaveLength(5);
    expect(two.body.recoveryCodes).not.toEqual(one.body.recoveryCodes);
    const [acc, ...rest] = await accounts(h);
    expect(rest).toEqual([]);
    expect((await op.query('SELECT id FROM operational.sessions WHERE account_id = $1', [acc.id])).rows.map((r) => r.id)).toEqual([two.session]);
    expect(await id.currentConsents(acc.id)).toMatchObject({ app_experience: true, crisis_features: false, research: true, messages: false });
    expect((await id.recoverWithCode({ handle: h, code: one.body.recoveryCodes![0], newPassphrase: PASS })).ok).toBe(false);
    expect((await id.recoverWithCode({ handle: h, code: two.body.recoveryCodes![0], newPassphrase: PASS })).ok).toBe(true);
  });

  it('a wrong passphrase, or eleven minutes later, only says the name is taken and changes nothing', async () => {
    const h = name(), one = await post(ask(h));
    const wrong = await post(ask(h, { passphrase: 'not his passphrase' }));
    expect([wrong.status, wrong.body.reason, wrong.session]).toEqual([409, 'handle_taken', undefined]);
    const [acc] = await accounts(h);
    await op.query(`UPDATE operational.accounts SET created_at = now() - interval '11 minutes' WHERE id = $1`, [acc.id]);
    const late = await post(ask(h));
    expect([late.status, late.body.reason, late.session]).toEqual([409, 'handle_taken', undefined]);
    expect((await op.query('SELECT id FROM operational.sessions WHERE account_id = $1', [acc.id])).rows.map((r) => r.id)).toEqual([one.session]);
    expect((await id.recoverWithCode({ handle: h, code: one.body.recoveryCodes![0], newPassphrase: PASS })).ok).toBe(true);
  });

  it("never opens a professional's account this way", async () => {
    const h = name(); await post(ask(h, { role: 'expert' }));
    expect((await post(ask(h))).status).toBe(409);
    expect((await post(ask(h, { role: 'expert' }))).status).toBe(409);
  });
});
