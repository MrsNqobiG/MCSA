import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import { generate } from 'otplib';

/**
 * L802: the edges of the six-digit code in mfa.ts. Which roles need one, how old a code may be, how long the half-way token
 * lasts, and what the audit log says went wrong. The clock is held (Date only), so no code goes out of date mid-test.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 mfa-edges SKIPPED: database/key not configured. Not closable on a skip.');
const STEP = 30_000, MINUTE = 60_000;

describe.skipIf(!HAVE_DB)('the six-digit code, the edges (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let mfa: typeof import('../../src/lib/server/mfa');
  let auth: typeof import('../../src/lib/server/auth');
  let op: pg.Pool, au: pg.Pool;
  let start = 0; // the first millisecond of a step
  const clock = (at: number) => vi.setSystemTime(at);
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    mfa = await import('../../src/lib/server/mfa');
    auth = await import('../../src/lib/server/auth');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await op.end(); await au.end(); };
  });
  beforeEach(() => { start = Math.floor(Date.now() / STEP) * STEP; vi.useFakeTimers({ toFake: ['Date'], now: start }); });
  afterEach(() => { vi.useRealTimers(); });

  const join = async () => {
    const handle = 'me_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('sign-up failed');
    return { accountId: r.accountId, handle };
  };
  const codeAt = (secret: string, at: number) => generate({ secret, epoch: Math.floor(at / 1000) });
  /** enrolled with the code of the step that has just begun */
  const enrolled = async () => {
    const a = await join(), { secret } = mfa.beginEnrolment(a.handle);
    expect((await mfa.confirmEnrolment(a.accountId, secret, await codeAt(secret, start))).ok).toBe(true);
    return { ...a, secret };
  };
  const failures = async (accountId: string) => (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type LIKE 'auth.mfa%' ORDER BY chain_seq`, [accountId])).rows.map((r) => [r.event_type, r.meta]);
  const lastStep = async (accountId: string) => Number((await op.query(`SELECT mfa_last_step FROM operational.accounts WHERE id = $1`, [accountId])).rows[0].mfa_last_step);

  it('a moderator, an admin and a verified expert need a second step; nobody else does', () => {
    const need = (role: string, expertStatus = 'none') => mfa.mfaRequiredFor({ role, expertStatus } as never);
    expect([need('moderator'), need('admin'), need('expert', 'verified')]).toEqual([true, true, true]);
    expect([need('member'), need('member', 'verified'), need('expert', 'pending'), need('expert', 'declined')]).toEqual([false, false, false, false]);
  });

  it('the half-way token lasts ten minutes and not a moment more; without an end time, empty or broken it opens nothing', async () => {
    const t = mfa.sealPending('sign-in', { accountId: 'x', step: 2 });
    expect(mfa.openPending('sign-in', t)).toEqual({ accountId: 'x', step: 2, exp: start + 10 * MINUTE });
    clock(start + 10 * MINUTE);
    expect(mfa.openPending('sign-in', t)).not.toBeNull();
    clock(start + 10 * MINUTE + 1);
    expect(mfa.openPending('sign-in', t)).toBeNull();
    const { seal } = await import('../../src/lib/server/crypto');
    expect(mfa.openPending('sign-in', seal('auth.mfa_pending', 'mfa-pending:sign-in', JSON.stringify({ accountId: 'x' })).toString('base64url'))).toBeNull();
    for (const nothing of [undefined, '', 'broken']) expect(mfa.openPending('sign-in', nothing)).toBeNull();
  });

  it('what his app shows: MCSA and his handle, and a new secret each time', () => {
    const one = mfa.beginEnrolment('some_man'), two = mfa.beginEnrolment('some_man');
    const u = new URL(one.uri);
    expect(u.searchParams.get('issuer')).toBe('MCSA');
    expect(u.searchParams.get('secret')).toBe(one.secret);
    expect(decodeURIComponent(u.pathname)).toContain('MCSA:some_man');
    expect(one.secret).not.toBe(two.secret);
  });

  it('whether he has a second step, for a man without one, with one, and for an account that is not there', async () => {
    const plain = await join(), a = await enrolled(), nobody = randomUUID();
    for (const has of [mfa.hasTotp, mfa.hasMfa]) expect([await has(plain.accountId), await has(a.accountId), await has(nobody)]).toEqual([false, true, false]);
    for (const x of [plain.accountId, nobody]) expect(await mfa.completeSignIn(x, '123456')).toEqual({ ok: false, reason: 'not_enrolled' });
  });

  it('enrolling takes the code of the step before, with spaces in it, and a code from two steps before is refused', async () => {
    const a = await join(), { secret } = mfa.beginEnrolment(a.handle);
    clock(start + STEP);
    expect(await mfa.confirmEnrolment(a.accountId, secret, await codeAt(secret, start - STEP))).toEqual({ ok: false, reason: 'bad_code' });
    const code = await codeAt(secret, start);
    expect(await mfa.confirmEnrolment(a.accountId, secret, ` ${code.slice(0, 3)}  ${code.slice(3)} `)).toEqual({ ok: true, sessionId: expect.any(String) });
    expect(await lastStep(a.accountId)).toBe(start / STEP); // the step the code was made in, so this step's own code still works
    expect((await mfa.completeSignIn(a.accountId, await codeAt(secret, start + STEP))).ok).toBe(true);
    expect(await failures(a.accountId)).toEqual([['auth.mfa_failed', { phase: 'enrol' }], ['auth.mfa_enrolled', {}], ['auth.mfa_ok', {}]]);
  });

  it('signing in takes a code one step late, with spaces in it, once; older ones are refused', async () => {
    const a = await enrolled();
    clock(start + 4 * STEP);
    expect(await mfa.completeSignIn(a.accountId, await codeAt(a.secret, start + 2 * STEP))).toEqual({ ok: false, reason: 'bad_code' });
    const late = await codeAt(a.secret, start + 3 * STEP), spaced = ` ${late.slice(0, 3)}  ${late.slice(3)} `;
    const r = await mfa.completeSignIn(a.accountId, spaced);
    expect(r).toEqual({ ok: true, sessionId: expect.any(String) });
    vi.useRealTimers();
    expect((await auth.getSession((r as { sessionId: string }).sessionId))?.accountId).toBe(a.accountId);
    vi.useFakeTimers({ toFake: ['Date'], now: start + 4 * STEP });
    expect(await lastStep(a.accountId)).toBe(start / STEP + 3);
    expect(await mfa.completeSignIn(a.accountId, spaced)).toEqual({ ok: false, reason: 'bad_code' });
    expect((await failures(a.accountId)).slice(1)).toEqual([['auth.mfa_failed', { phase: 'signin' }], ['auth.mfa_ok', {}], ['auth.mfa_failed', { phase: 'signin' }]]);
  });

  it('the same code already used by the time it is saved: refused, and the audit log says it was used twice', async () => {
    const a = await enrolled();
    clock(start + STEP);
    const code = await codeAt(a.secret, start + STEP), holder = await op.connect();
    try {
      await holder.query('BEGIN');
      await holder.query(`SELECT 1 FROM operational.accounts WHERE id = $1 FOR UPDATE`, [a.accountId]);
      const second = mfa.completeSignIn(a.accountId, code);
      await expect.poll(async () => (await op.query(`SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE 'UPDATE operational.accounts SET mfa_last_step%'`)).rows[0].n, { timeout: 5000 }).toBe(1);
      await holder.query(`UPDATE operational.accounts SET mfa_last_step = $2 WHERE id = $1`, [a.accountId, start / STEP + 1]);
      await holder.query('COMMIT');
      expect(await second).toEqual({ ok: false, reason: 'bad_code' });
    } finally { holder.release(); }
    expect((await failures(a.accountId)).at(-1)).toEqual(['auth.mfa_failed', { phase: 'replay' }]);
  });
});
