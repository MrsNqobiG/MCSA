import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L942: a running server with a database and no field key at all. It is not refused, so that "I'm not safe" is still stored.
 * What the settings file, the runbook and the hazard table say about such a server is what this shows. Real database, synthetic people.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 no-key-help SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a server with no field key (Tier 1)', () => {
  let cl: pg.Pool, op: pg.Pool, man = '', expert = '';
  const tickets: string[] = [];
  beforeAll(async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); vi.spyOn(console, 'log').mockImplementation(() => {});
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL }); op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    const id = await import('../../src/lib/server/identity');
    const join = async (role: 'member' | 'expert') => { const r = await id.signUp({ handle: 'K_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, true, false, false] }); if (!r.ok) throw new Error('signup failed'); return r.accountId as string; };
    man = await join('member'); expert = await join('expert');
    await op.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [expert]);
    vi.resetModules();
    vi.doMock('$lib/server/private-env.js', () => ({ env: { ...process.env, CLINICAL_FIELD_KEY: undefined, FIELD_KEYS: undefined, FIELD_ACTIVE_KEY_ID: undefined } }));
  });
  afterAll(async () => {
    vi.doUnmock('$lib/server/private-env.js'); vi.resetModules(); vi.restoreAllMocks();
    await cl?.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [tickets]);
    await cl?.end(); await op?.end();
  });
  const his = async () => (await cl.query(`SELECT id FROM clinical.crisis_tickets WHERE raised_by = $1`, [man])).rows.map((r) => r.id as string);

  it('"I\'m not safe" with no words is stored at the top tier, and a professional who is in can take it', async () => {
    const triage = await import('../../src/lib/server/triage');
    const r = await triage.raiseTicket({ raisedBy: man, source: 'help', hint: 'not_safe' });
    tickets.push(r.ticketId);
    expect(r.tier).toBe(1);
    expect(await his()).toEqual([r.ticketId]);
    expect(await triage.claimTicket(r.ticketId, expert)).toBe(true);
  });
  it('with words it is refused and nothing is stored: it stays on his phone', async () => {
    const triage = await import('../../src/lib/server/triage'), before = await his();
    await expect(triage.raiseTicket({ raisedBy: man, source: 'help', hint: 'not_safe', text: 'SYNTH words' })).rejects.toThrow();
    expect(await his()).toEqual(before);
  });
  it('a check-in is refused too, and nothing of it is stored', async () => {
    const { storeCheckin } = await import('../../src/lib/server/checkin'), before = await his();
    await expect(storeCheckin(man, 'heavy')).rejects.toThrow();
    expect([(await cl.query(`SELECT 1 FROM clinical.checkins WHERE account_ref = $1`, [man])).rowCount, await his()]).toEqual([0, before]);
  });
  it('a professional with a second factor can not get past the passphrase, and is told what to do instead', async () => {
    const handle = (await op.query(`UPDATE operational.accounts SET mfa_totp_enc = $2, mfa_enrolled_at = now() WHERE id = $1 RETURNING handle`, [expert, randomBytes(60)])).rows[0].handle;
    const { actions } = await import('../../src/routes/signin/+page.server'), body = new FormData(); body.set('handle', handle); body.set('passphrase', 'correct horse battery');
    const set = vi.fn(), url = new URL('http://x/signin');
    const r = await (actions.default as unknown as (e: unknown) => Promise<{ status: number; data: { message: string } }>)({ request: new Request(url, { method: 'POST', body }), url, cookies: { get: () => undefined, set, delete: () => {} }, getClientAddress: () => '10.0.0.9', locals: {} });
    expect([r.status, r.data.message, set.mock.calls.length]).toEqual([503, expect.stringContaining('Use one of your recovery codes'), 0]);
  });
  it('no staff phone rings', async () => {
    const id = (await op.query(`INSERT INTO operational.staff_alert_devices (account_id, endpoint_hash, sub_enc, label) VALUES ($1, $2, $3, 'Computer') RETURNING id`, [expert, randomBytes(32), randomBytes(60)])).rows[0].id;
    const sent = vi.fn(); vi.stubGlobal('fetch', sent);
    try { expect([await (await import('../../src/lib/server/staff-push')).pushTo(expert, 'SYNTH'), sent.mock.calls.length]).toEqual([false, 0]); }
    finally { vi.unstubAllGlobals(); await op.query(`DELETE FROM operational.staff_alert_devices WHERE id = $1`, [id]); }
  });
  it('the release refuses it, and the key check says there is no key', async () => {
    const { releaseEnv } = await import('../../src/lib/server/env'), { keyProblems } = await import('../../src/lib/server/field-reseal');
    expect(() => releaseEnv()).toThrow('REFUSING TO START');
    expect((await keyProblems()).noKey).toBe(true);
  });
});
