import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { storeAlwaysAnswers } from '../helpers/store-answers';

/**
 * L112 — the passphrase step (from the independent review; operator decision 8 Nov 2026: "delay staff, lock members").
 * Written BEFORE the change. Before: a per-process Map keyed by handle, never swept; five wrong passphrases from ANYONE
 * locked that handle for up to 15 minutes — including an on-call expert's, during a crisis.
 *   - members (and unknown handles, so existence never shows): five failures in 15 minutes lock the handle — shared
 *     across servers, reserved before the check (a burst cannot get past five), and an honest sign-in uses no budget;
 *   - staff (an account with a second factor): NEVER locked at this step — only a short delay that grows with recent
 *     failures, capped; their second factor (6 tries / 5 min) stays the hard limit;
 *   - a handle that cannot exist (outside [A-Za-z0-9_]{3,24}) fails at once: no limiter key, no hash — so Unicode
 *     look-alikes cannot open fresh limiter buckets (JS toLowerCase vs PostgreSQL lower(), from the same review).
 * Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 signin-step SKIPPED: database not configured. Not closable on a skip.');
const ALL = [true, true, true] as [boolean, boolean, boolean];

describe.skipIf(!HAVE_DB)('the passphrase step (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let owner: pg.Client;
  const slept: number[] = [];
  const sleep = async (ms: number) => { slept.push(ms); };
  beforeAll(async () => {
    vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) }));
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await owner.end(); vi.doUnmock('$lib/server/private-env.js'); };
  });
  let undo = () => {};
  beforeEach(async () => { undo = storeAlwaysAnswers((await import('../../src/lib/server/ratelimit')).LIMIT_BUDGET_MS); return () => { undo(); }; }); // L750: five tries is the shared count's limit
  const account = async (staff: boolean) => {
    const handle = (staff ? 'ssx_' : 'ssm_') + randomBytes(4).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: staff ? 'expert' : 'member', acks: ALL, consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    if (staff) await owner.query(`UPDATE operational.accounts SET expert_status = 'verified', mfa_totp_enc = '\\x00'::bytea WHERE lower(handle) = lower($1)`, [handle]);
    return handle;
  };

  it('a member: five wrong passphrases lock the handle — even the right one is refused for the window', async () => {
    const h = await account(false);
    for (let i = 0; i < 5; i++) expect((await auth.passphraseStep(h, 'wrong wrong wrong', { sleep })).kind).toBe('bad');
    expect((await auth.passphraseStep(h, 'correct horse battery', { sleep })).kind).toBe('limited');
  });

  it('a member, while the shared count does not answer: two wrong passphrases lock the handle, not five (stricter, never looser)', async () => {
    undo(); // the real 300 ms wait
    const h = await account(false);
    const out: string[] = [];
    await owner.query('BEGIN');
    try {
      await owner.query('LOCK TABLE operational.rate_buckets IN ACCESS EXCLUSIVE MODE'); // the store is up but cannot answer
      for (const p of ['wrong wrong wrong', 'wrong wrong wrong', 'wrong wrong wrong', 'correct horse battery']) out.push((await auth.passphraseStep(h, p, { sleep })).kind);
    } finally { await owner.query('ROLLBACK'); }
    expect(out).toEqual(['bad', 'bad', 'limited', 'limited']);
  });

  it('a member: one slow answer partway never lets more than five wrong passphrases be checked', async () => {
    const { LIMIT_BUDGET_MS } = await import('../../src/lib/server/ratelimit');
    for (const slow of [1, 3, 5]) {
      const h = await account(false);
      const out: string[] = [];
      for (let i = 1; i <= 10; i++) {
        if (i === slow) { undo(); await owner.query('BEGIN; LOCK TABLE operational.rate_buckets IN ACCESS EXCLUSIVE MODE'); }
        try { out.push((await auth.passphraseStep(h, 'wrong wrong wrong', { sleep })).kind); } finally { if (i === slow) { await owner.query('ROLLBACK'); undo = storeAlwaysAnswers(LIMIT_BUDGET_MS); } }
      }
      expect(out.filter((k) => k === 'bad').length, `slow at try ${slow}: ${out.join(' ')}`).toBeLessThanOrEqual(5);
      expect(out.at(-1)).toBe('limited');
    }
  });

  it('a member: a burst of 20 wrong passphrases at once — at most 5 are ever checked', async () => {
    const h = await account(false);
    const out = await Promise.all(Array.from({ length: 20 }, () => auth.passphraseStep(h, 'wrong wrong wrong', { sleep })));
    expect(out.filter((o) => o.kind === 'bad').length).toBeLessThanOrEqual(5);
    expect(out.filter((o) => o.kind === 'limited').length).toBeGreaterThanOrEqual(15);
  });

  it('a member: honest sign-ins never use the budget', async () => {
    const h = await account(false);
    for (let i = 0; i < 8; i++) expect((await auth.passphraseStep(h, 'correct horse battery', { sleep })).kind).toBe('ok');
    for (let i = 0; i < 4; i++) expect((await auth.passphraseStep(h, 'wrong wrong wrong', { sleep })).kind).toBe('bad');
    expect((await auth.passphraseStep(h, 'correct horse battery', { sleep })).kind).toBe('ok');
  });

  it('staff: never locked out at this step — twelve wrong passphrases, then the right one still gets through', async () => {
    const h = await account(true);
    slept.length = 0;
    for (let i = 0; i < 12; i++) expect((await auth.passphraseStep(h, 'wrong wrong wrong', { sleep })).kind).toBe('bad');
    const ok = await auth.passphraseStep(h, 'correct horse battery', { sleep });
    expect(ok.kind).toBe('ok');
    expect(ok.kind === 'ok' && ok.who.mfaEnrolled).toBe(true); // the second factor is still required
    expect(Math.max(...slept)).toBeGreaterThan(0); // slowed…
    expect(Math.max(...slept)).toBeLessThanOrEqual(auth.STAFF_DELAY_CAP_MS); // …never for long
  });

  it('staff: each wrong passphrase waits for exactly its own place, and the first never waits', async () => {
    const h = await account(true);
    slept.length = 0;
    for (let i = 0; i < 7; i++) await auth.passphraseStep(h, 'wrong wrong wrong', { sleep });
    expect(slept).toEqual([250, 500, 1000, 2000, 4000, 4000]);
  });

  it('staff: the wait is a real one when nobody passes a stand-in, as on the sign-in page', async () => {
    const h = await account(true);
    const waits = () => vi.mocked(setTimeout).mock.calls.filter(([, ms]) => ms === 250).length; // the spy is storeAlwaysAnswers'
    await auth.passphraseStep(h, 'wrong wrong wrong');
    const before = waits(), at = performance.now();
    await auth.passphraseStep(h, 'wrong wrong wrong');
    expect(waits()).toBe(before + 1);
    expect(performance.now() - at).toBeGreaterThanOrEqual(249);
  });

  it('an unknown handle behaves exactly like a member (existence never shows)', async () => {
    const h = 'nobody_' + randomBytes(4).toString('hex');
    for (let i = 0; i < 5; i++) expect((await auth.passphraseStep(h, 'x'.repeat(12), { sleep })).kind).toBe('bad');
    expect((await auth.passphraseStep(h, 'x'.repeat(12), { sleep })).kind).toBe('limited');
  });

  it('a handle that cannot exist fails at once: no limiter bucket, no hash', async () => {
    const rl = await import('../../src/lib/server/ratelimit');
    const before = rl._queriesIssued();
    for (const bad of ['İadmin', 'a b', 'ab', 'x'.repeat(25), 'ﬀoo', '']) expect((await auth.passphraseStep(bad, 'whatever whatever', { sleep })).kind).toBe('bad');
    expect(rl._queriesIssued()).toBe(before);
    expect(id.canonicalHandle('Thabo_1')).toBe('thabo_1');
    expect(id.canonicalHandle('İadmin')).toBeNull();
  });
});

describe.skipIf(!HAVE_DB)('the staff delay holds under a burst (L115, from the L112 security review)', () => {
  let auth: typeof import('../../src/lib/server/auth');
  let id: typeof import('../../src/lib/server/identity');
  let owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await owner.end(); };
  });
  it('20 wrong staff passphrases at once: the burst is delayed too (each attempt reserves its place first)', async () => {
    const handle = 'ssb_' + randomBytes(4).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'expert', acks: ALL, consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    await owner.query(`UPDATE operational.accounts SET expert_status = 'verified', mfa_totp_enc = '\\x00'::bytea WHERE lower(handle) = lower($1)`, [handle]);
    const slept: number[] = [];
    const out = await Promise.all(Array.from({ length: 20 }, () => auth.passphraseStep(handle, 'wrong wrong wrong', { sleep: async (ms) => { slept.push(ms); } })));
    expect(out.every((o) => o.kind === 'bad')).toBe(true); // never locked out
    expect(slept.length).toBeGreaterThanOrEqual(19); // all but the first waited
    expect(slept.filter((ms) => ms === auth.STAFF_DELAY_CAP_MS).length).toBeGreaterThanOrEqual(14);
    const ok = await auth.passphraseStep(handle, 'correct horse battery', { sleep: async () => {} });
    expect(ok.kind).toBe('ok');
  });
});
