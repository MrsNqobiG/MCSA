import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * L763 — what sign-up and a change of consent leave behind. A bug planted in any of these passed every test: a consent
 * missing from the audit trail, a late answer with no note that it was late, a half-made account. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 consent-trail SKIPPED: database not configured. Not closable on a skip.');
const PASS = 'correct horse battery';

describe.skipIf(!HAVE_DB)('what sign-up and consent leave behind (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let words: typeof import('../../src/lib/server/consent-wording');
  let pool: pg.Pool;
  let owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    words = await import('../../src/lib/server/consent-wording');
    pool = (await import('../../src/lib/server/db')).getPool('operational') as unknown as pg.Pool;
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await owner.end(); };
  });
  const form = (over = {}) => ({ handle: 'ct_' + randomBytes(5).toString('hex'), passphrase: PASS, role: 'member' as const, acks: [true, true, true], consents: [true, true, false, false], ...over });
  const join = async (over = {}) => {
    const res = await id.signUp(form(over));
    if (!res.ok) throw new Error('signup failed: ' + res.reason);
    return res;
  };
  const accounts = async (handle: string) => (await owner.query('SELECT count(*)::int n FROM operational.accounts WHERE handle = $1', [handle])).rows[0].n;
  const trail = async (who: string) => (await owner.query('SELECT event_type, meta FROM audit.log WHERE actor = $1 ORDER BY id', [who])).rows;
  const last = async (who: string) => (await owner.query('SELECT purpose, granted, wording_version, source, derived_from FROM operational.consent_records WHERE account_id = $1 ORDER BY id DESC LIMIT 1', [who])).rows[0];

  it('each of the three ticks is needed on its own, and a refusal leaves no account', async () => {
    for (const [acks, reason] of [[[false, true, true], 'attestation_required'], [[true, false, true], 'attestation_required'], [[true, true, false], 'special_consent_required']] as const) {
      const f = form({ acks });
      expect(await id.signUp(f)).toEqual({ ok: false, reason });
      expect(await accounts(f.handle)).toBe(0);
    }
  });

  it('a passphrase of eight characters is enough and seven is not', async () => {
    expect((await id.signUp(form({ passphrase: '1234567' })))).toEqual({ ok: false, reason: 'weak_passphrase' });
    expect((await id.signUp(form({ passphrase: '12345678' }))).ok).toBe(true);
  });

  it('sign-up puts every answer he gave on the audit trail, then the account, and nothing else about him', async () => {
    const { accountId } = await join();
    const answers = { attest_18_plus: true, notice_read: true, special_info_feelings: true, app_experience: true, crisis_features: true, research: false, messages: false };
    expect(await trail(accountId)).toEqual([
      ...Object.entries(answers).map(([purpose, granted]) => ({ event_type: 'consent.changed', meta: { purpose, granted } })),
      { event_type: 'account.created', meta: { role: 'member' } }
    ]);
    expect((await owner.query('SELECT 1 FROM operational.profiles WHERE account_id = $1', [accountId])).rowCount).toBe(1);
  });

  it('a sign-up that fails part-way leaves no account, says so honestly, and the name is still free', async () => {
    const f = form();
    const real = pool.connect.bind(pool);
    const spy = vi.spyOn(pool, 'connect').mockImplementationOnce((async () => {
      const client = await real();
      const query = client.query.bind(client) as (...a: unknown[]) => unknown;
      client.query = ((...a: unknown[]) => (String(a[0]).includes('operational.profiles') ? Promise.reject(new Error('store gone')) : query(...a))) as never;
      const release = client.release.bind(client);
      client.release = ((...a: []) => { client.query = query as never; client.release = release; release(...a); }) as never;
      return client;
    }) as never);
    try { await expect(id.signUp(f)).rejects.toThrow('store gone'); } finally { spy.mockRestore(); }
    expect(await accounts(f.handle)).toBe(0);
    expect((await id.signUp(f)).ok).toBe(true);
  });

  it('a change of answer is on the trail once, with the purpose and the answer; a copy of it adds nothing', async () => {
    const { accountId } = await join();
    const before = (await trail(accountId)).length;
    const clientRef = randomUUID();
    for (let i = 0; i < 2; i++) await id.recordConsent(accountId, 'research', true, { clientRef });
    expect((await trail(accountId)).slice(before)).toEqual([{ event_type: 'consent.changed', meta: { purpose: 'research', granted: true } }]);
  });

  it('the record says how the answer came: live, late, and whether his words were known', async () => {
    const { accountId } = await join();
    const today = words.wordings().get('research')!.version;
    const kept = async (phone: Parameters<typeof id.recordConsent>[3]) => { await id.recordConsent(accountId, 'research', false, phone); return last(accountId); };
    const row = { purpose: 'research', granted: false, wording_version: today };
    expect(await kept({})).toEqual({ ...row, source: 'app', derived_from: null });
    expect(await kept({ wordingVersion: today })).toEqual({ ...row, source: 'app', derived_from: null });
    expect(await kept({ wordingVersion: today, queuedSeconds: 60 })).toEqual({ ...row, source: 'offline_queue', derived_from: 'queued on device 60s' });
    expect(await kept({ wordingVersion: 'ffffffffffffffff', queuedSeconds: 60 })).toEqual({ ...row, source: 'offline_queue', derived_from: 'queued on device 60s; words on his phone not known' });
  });

  it('a yes that waited two days does not undo a no he gave one day ago', async () => {
    const { accountId } = await join();
    await owner.query(`UPDATE operational.consent_records SET captured_at = now() - interval '1 day' WHERE account_id = $1 AND purpose = 'research'`, [accountId]); // sign-up's own "no"
    await id.recordConsent(accountId, 'research', true, { queuedSeconds: 2 * 86400, clientRef: randomUUID() });
    expect((await id.currentConsents(accountId)).research).toBe(false);
  });

  it('when what goes with an answer cannot be saved, the answer is not saved either, now or with his next one', async () => {
    const { accountId } = await join();
    const before = (await trail(accountId)).length;
    await expect(id.recordConsent(accountId, 'research', true, {}, async () => { throw new Error('not saved'); })).rejects.toThrow('not saved');
    await id.recordConsent(accountId, 'messages', true);
    expect(await id.currentConsents(accountId)).toMatchObject({ research: false, messages: true });
    expect((await trail(accountId)).slice(before)).toEqual([{ event_type: 'consent.changed', meta: { purpose: 'messages', granted: true } }]);
  });

  it('a recovery code is four groups of four with no look-alike letters, and works typed small with spaces', async () => {
    const me = await join();
    for (const c of me.recoveryCodes) expect(c).toMatch(/^[A-HJKMNP-Z2-9]{4}(-[A-HJKMNP-Z2-9]{4}){3}$/);
    expect(new Set(me.recoveryCodes).size).toBe(5);
    const typed = me.recoveryCodes[0].toLowerCase().replaceAll('-', ' ');
    expect((await id.recoverWithCode({ handle: me.handle, code: typed, newPassphrase: 'another horse battery' })).ok).toBe(true);
  });
});
