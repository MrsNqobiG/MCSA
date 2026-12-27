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

  it('L948: it waited, and nobody knows how long: the record says so; a no counts from now, a yes can never undo a no', async () => {
    const { accountId } = await join();
    await id.recordConsent(accountId, 'messages', true); // on, live
    await id.recordConsent(accountId, 'messages', false, { ageUnknown: true, clientRef: randomUUID() });
    expect(await last(accountId)).toMatchObject({ purpose: 'messages', granted: false, source: 'offline_queue', derived_from: 'queued on device, wait not known' });
    await id.recordConsent(accountId, 'messages', true, { ageUnknown: true, clientRef: randomUUID() });
    expect((await id.currentConsents(accountId)).messages).toBe(false);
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

  it('every letter of a recovery code counts: the right digits with one wrong letter do not open the account', async () => {
    const me = await join();
    const code = me.recoveryCodes.find((c) => /[A-Z]/.test(c))!;
    const wrong = code.replace(/[A-Z]/, (c) => (c === 'A' ? 'B' : 'A'));
    expect((await id.recoverWithCode({ handle: me.handle, code: wrong, newPassphrase: 'another horse battery' })).ok).toBe(false);
  });

  it('new words are kept the first time a man agrees to them, at sign-up and later', async () => {
    const ws = words.wordings();
    const now = ws.get('research')!;
    const text = async (version: string) => (await owner.query('SELECT purpose, wording FROM operational.consent_wordings WHERE version = $1', [version])).rows;
    const fresh = () => { const w = { purpose: 'research' as const, wording: 'new words (test) ' + randomUUID(), version: randomBytes(8).toString('hex') }; ws.set('research', w); return w; };
    try {
      const a = fresh();
      const { accountId } = await join();
      expect(await text(a.version)).toEqual([{ purpose: 'research', wording: a.wording }]);
      const b = fresh();
      await id.recordConsent(accountId, 'research', true);
      expect(await text(b.version)).toEqual([{ purpose: 'research', wording: b.wording }]);
      expect((await last(accountId)).wording_version).toBe(b.version);
    } finally { ws.set('research', now); }
  });

  it('answers of one man are taken one at a time', async () => {
    const { accountId } = await join();
    const other = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await other.connect();
    let done = false;
    try {
      await other.query('BEGIN');
      await other.query('SELECT 1 FROM operational.accounts WHERE id = $1 FOR NO KEY UPDATE', [accountId]); // an answer of his is being decided
      const mine = id.recordConsent(accountId, 'research', true).then(() => { done = true; });
      await new Promise((r) => setTimeout(r, 400));
      expect(done).toBe(false);
      await other.query('COMMIT');
      await mine;
    } finally { await other.end(); }
    expect((await id.currentConsents(accountId)).research).toBe(true);
  });

  it('nobody can sign up while the age policy is anything but 18 and over', async () => {
    vi.resetModules();
    vi.doMock('$lib/server/private-env.js', () => ({ env: { ...process.env, AGE_POLICY: 'INCLUDE_16_17' } }));
    try {
      const young = await import('../../src/lib/server/identity');
      const f = form();
      await expect(young.signUp(f)).rejects.toThrow('INCLUDE_16_17');
      expect(await accounts(f.handle)).toBe(0);
    } finally { vi.doUnmock('$lib/server/private-env.js'); vi.resetModules(); }
  });
});
