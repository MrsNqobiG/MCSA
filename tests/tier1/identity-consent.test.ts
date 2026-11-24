import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * Tier-1 (CLAUDE.md §7): consent capture / withdrawal / propagation, auth, session
 * rotation, recovery codes — against a REAL database. Written before the implementation.
 * Skips loudly without a DB; a skip is not a pass.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 identity/consent SKIPPED: database not configured. M2 is NOT closable on a skip.');

const handle = () => 'T_' + randomBytes(5).toString('hex');
const ALL_ACKS = [true, true, true];

describe.skipIf(!HAVE_DB)('identity & consent (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let checkin: typeof import('../../src/lib/server/checkin');
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    checkin = await import('../../src/lib/server/checkin');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await op.end(); await cl.end(); await au.end(); };
  });

  it('sign-up stores a hash (never the passphrase), 5 hashed recovery codes, and 7 consent records with their wording', async () => {
    const h = handle();
    const res = await id.signUp({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: ALL_ACKS, consents: [true, true, false, false] });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.recoveryCodes).toHaveLength(5);
    expect(new Set(res.recoveryCodes).size).toBe(5);

    const acc = (await op.query('SELECT pass_hash FROM operational.accounts WHERE id = $1', [res.accountId])).rows[0];
    expect(acc.pass_hash).toMatch(/^\$argon2id\$/);
    expect(acc.pass_hash).not.toContain('correct horse');

    const codes = (await op.query('SELECT code_hash FROM operational.recovery_codes WHERE account_id = $1', [res.accountId])).rows;
    expect(codes).toHaveLength(5);
    for (const c of codes) for (const plain of res.recoveryCodes) expect(c.code_hash).not.toContain(plain);

    const recs = (await op.query(
      `SELECT r.purpose, r.granted, w.wording FROM operational.consent_records r
         JOIN operational.consent_wordings w ON w.version = r.wording_version WHERE r.account_id = $1`, [res.accountId])).rows;
    expect(recs).toHaveLength(7);
    const by = Object.fromEntries(recs.map((r) => [r.purpose, r]));
    expect(by.attest_18_plus.granted).toBe(true);
    expect(by.special_info_feelings.granted).toBe(true);
    expect(by.research.granted).toBe(false);
    expect(by.attest_18_plus.wording).toMatch(/18 or older/); // verbatim from the mock-up, not retyped
  });

  it('refuses sign-up without the 18+ attestation (AGE_POLICY 18_PLUS) and without the explicit special-information consent', async () => {
    const a = await id.signUp({ handle: handle(), passphrase: 'correct horse battery', role: 'member', acks: [false, true, true], consents: [true, true, false, false] });
    expect(a.ok).toBe(false);
    const b = await id.signUp({ handle: handle(), passphrase: 'correct horse battery', role: 'member', acks: [true, true, false], consents: [true, true, false, false] });
    expect(b.ok).toBe(false);
  });

  it('rejects a duplicate handle (case-insensitive), a weak passphrase, and a malformed handle', async () => {
    const h = handle();
    const first = await id.signUp({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: ALL_ACKS, consents: [true, true, false, false] });
    expect(first.ok).toBe(true);
    const dup = await id.signUp({ handle: h.toUpperCase(), passphrase: 'correct horse battery', role: 'member', acks: ALL_ACKS, consents: [true, true, false, false] });
    expect(dup).toMatchObject({ ok: false, reason: 'handle_taken' });
    expect(await id.signUp({ handle: handle(), passphrase: 'short', role: 'member', acks: ALL_ACKS, consents: [true, true, false, false] })).toMatchObject({ ok: false, reason: 'weak_passphrase' });
    expect(await id.signUp({ handle: 'no spaces allowed', passphrase: 'correct horse battery', role: 'member', acks: ALL_ACKS, consents: [true, true, false, false] })).toMatchObject({ ok: false, reason: 'bad_handle' });
  });

  it('sessions rotate: every sign-in mints a new id; recovery revokes them all and burns the code', async () => {
    const h = handle();
    const res = await id.signUp({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: ALL_ACKS, consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    const s1 = await auth.signIn(h, 'correct horse battery');
    const s2 = await auth.signIn(h, 'correct horse battery');
    expect(s1).toBeTruthy();
    expect(s2).toBeTruthy();
    expect(s1).not.toBe(s2);
    expect(await auth.signIn(h, 'wrong passphrase')).toBeNull();

    const code = res.recoveryCodes[0];
    const rec = await id.recoverWithCode({ handle: h, code, newPassphrase: 'a brand new passphrase' });
    expect(rec).toMatchObject({ ok: true, remaining: 4 });
    expect(await auth.getSession(s1!)).toBeNull();
    expect(await auth.getSession(s2!)).toBeNull();
    expect(await auth.getSession(res.sessionId)).toBeNull();
    expect(await auth.signIn(h, 'correct horse battery')).toBeNull();
    expect(await auth.signIn(h, 'a brand new passphrase')).toBeTruthy();
    // a burned code can never be used again
    expect(await id.recoverWithCode({ handle: h, code, newPassphrase: 'yet another passphrase' })).toMatchObject({ ok: false });
  });

  it('withdrawal is a NEW row (history preserved) and PROPAGATES: the health-data path refuses immediately', async () => {
    const res = await id.signUp({ handle: handle(), passphrase: 'correct horse battery', role: 'member', acks: ALL_ACKS, consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    expect(await id.hasConsent(res.accountId, 'special_info_feelings')).toBe(true);
    expect((await checkin.storeCheckin(res.accountId, 'okay')).ok).toBe(true);

    await id.recordConsent(res.accountId, 'special_info_feelings', false);
    expect(await id.hasConsent(res.accountId, 'special_info_feelings')).toBe(false);
    expect(await checkin.storeCheckin(res.accountId, 'heavy')).toMatchObject({ ok: false, reason: 'consent_required' });

    const hist = (await op.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'special_info_feelings' ORDER BY id`, [res.accountId])).rows;
    expect(hist.map((r) => r.granted)).toEqual([true, false]);

    await id.recordConsent(res.accountId, 'special_info_feelings', true);
    expect((await checkin.storeCheckin(res.accountId, 'good')).ok).toBe(true);
  });

  it('a check-in is field-encrypted in the clinical store and never appears in the audit log', async () => {
    const res = await id.signUp({ handle: handle(), passphrase: 'correct horse battery', role: 'member', acks: ALL_ACKS, consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    await checkin.storeCheckin(res.accountId, 'heavy');
    const row = (await cl.query('SELECT mood_enc FROM clinical.checkins WHERE account_ref = $1', [res.accountId])).rows[0];
    expect((row.mood_enc as Buffer).toString('utf8')).not.toContain('heavy');
    const leaked = (await au.query(`SELECT count(*)::int AS n FROM audit.log WHERE actor = $1 AND meta::text ILIKE '%heavy%'`, [res.accountId])).rows[0].n;
    expect(leaked).toBe(0);
    const logged = (await au.query(`SELECT count(*)::int AS n FROM audit.log WHERE actor = $1 AND event_type = 'consent.changed'`, [res.accountId])).rows[0].n;
    expect(logged).toBeGreaterThanOrEqual(7);
  });

  it('rejects an unknown mood and an unknown consent purpose', async () => {
    const res = await id.signUp({ handle: handle(), passphrase: 'correct horse battery', role: 'member', acks: ALL_ACKS, consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    expect(await checkin.storeCheckin(res.accountId, 'ecstatic')).toMatchObject({ ok: false, reason: 'bad_mood' });
    await expect(id.recordConsent(res.accountId, 'sell_my_data', true)).rejects.toThrow();
  });
});

// L709 (class A, s11(2)(b)): the "feelings" special-information consent can be shown, WITHDRAWN and GIVEN AGAIN from the
// privacy centre. Written before feelingsConsent() exists. Withdrawal must propagate (stop the check-in) and never touch help.
describe.skipIf(!HAVE_DB)('special_info_feelings: show, withdraw, re-grant from the privacy centre (Tier 1)', () => {
  let id2: typeof import('../../src/lib/server/identity');
  let checkin2: typeof import('../../src/lib/server/checkin');
  let op2: pg.Pool;
  beforeAll(async () => {
    id2 = await import('../../src/lib/server/identity');
    checkin2 = await import('../../src/lib/server/checkin');
    op2 = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op2.end(); };
  });
  it('surfaces the latest record (granted + wording version + at); withdraw stops the check-in; re-grant restores it', async () => {
    const h = handle();
    const res = await id2.signUp({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: ALL_ACKS, consents: [true, true, false, false] });
    expect(res.ok).toBe(true); if (!res.ok) return;
    const a = res.accountId;

    // granted at sign-up, with a content-hash wording version and a timestamp (the s11 proof, from HIS record)
    let fc = await id2.feelingsConsent(a);
    expect(fc).not.toBeNull();
    expect(fc!.granted).toBe(true);
    expect(fc!.wordingVersion).toMatch(/^[0-9a-f]{16}$/);
    expect(new Date(fc!.at).getTime()).toBeGreaterThan(0);
    expect((await checkin2.storeCheckin(a, 'okay')).ok).toBe(true); // feelings processed while granted

    // WITHDRAW → a new append-only record, hasConsent false, the check-in is turned away (propagation)
    await id2.recordConsent(a, 'special_info_feelings', false);
    fc = await id2.feelingsConsent(a);
    expect(fc!.granted).toBe(false);
    expect(await id2.hasConsent(a, 'special_info_feelings')).toBe(false);
    const n = (await op2.query(`SELECT count(*)::int AS c FROM operational.consent_records WHERE account_id=$1 AND purpose='special_info_feelings'`, [a])).rows[0].c;
    expect(n).toBeGreaterThanOrEqual(2); // append-only: nothing overwritten
    const away = await checkin2.storeCheckin(a, 'okay');
    expect(away.ok).toBe(false);
    if (!away.ok) expect(away.reason).toBe('consent_required');

    // GIVE AGAIN → check-ins processed once more
    await id2.recordConsent(a, 'special_info_feelings', true);
    expect(await id2.hasConsent(a, 'special_info_feelings')).toBe(true);
    expect((await checkin2.storeCheckin(a, 'okay')).ok).toBe(true);
  });
});
