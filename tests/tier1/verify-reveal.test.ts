import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import { randomBytes, randomUUID } from 'node:crypto';
import monitorCfg from '../../config/monitor.v0.json';
import { onlyOnTestDb } from '../helpers/test-db';

/**
 * L362 (WS6 open item: "the verify queue's registration decrypts are not guarded"): opening the verification queue
 * decrypted EVERY waiting expert's registration number at once, outside the decryption guard. AD-18: "One field at a
 * time is care. Many at once is something else. Bulk decryption is never silent." Now the queue decrypts nothing; the
 * verifier reveals one expert's number at a time, and each reveal goes through the same guard as a help-request read:
 * logged with the queue's reason, counted in the same per-account rate (a hold stops it), refused during a lockdown
 * (no break-glass: this is not the care path), shown on the decryption monitor, and listed in the expert's own
 * "Who has seen my record". Written before the implementation. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
onlyOnTestDb(HAVE_DB, 'verify-reveal'); // it locks the whole database
if (!HAVE_DB) console.error('TIER-1 verify-reveal SKIPPED: database not configured. Not closable on a skip.');

const LIMIT = (monitorCfg as any).detectors.decrypt_volume.hardCeilingPerActor as number;
const ALL = [true, true, true] as [boolean, boolean, boolean];
const REG = 'HPCSA PS 1234567 SYNTHETIC';
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);

describe.skipIf(!HAVE_DB)('verify queue: one registration number at a time, through the guard (Tier 1)', () => {
  let ex: typeof import('../../src/lib/server/experts');
  let id: typeof import('../../src/lib/server/identity');
  let guard: typeof import('../../src/lib/server/decrypt-guard');
  let lock: typeof import('../../src/lib/server/security/lockdown');
  let access: typeof import('../../src/lib/server/access-log');
  let au: pg.Pool, owner: pg.Pool;
  const mod = () => ({ accountId: randomUUID(), role: 'moderator' });
  const endLockdowns = () => owner.query(`INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL; UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`);

  async function pendingExpert() {
    const res = await id.signUp({ handle: 'rv_' + randomBytes(4).toString('hex'), passphrase: 'correct horse battery', role: 'expert', acks: ALL, consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    await ex.saveProfile(res.accountId, { profession: 'Psychologist', years: '3–5', registration: REG, languages: ['English'] });
    for (const k of ex.CREDENTIAL_KINDS) await ex.addCredential(res.accountId, k, `${k}.png`, PNG);
    expect(await ex.submitForReview(res.accountId)).toEqual({ ok: true });
    return res.accountId as string;
  }

  beforeAll(async () => {
    ex = await import('../../src/lib/server/experts');
    id = await import('../../src/lib/server/identity');
    guard = await import('../../src/lib/server/decrypt-guard');
    lock = await import('../../src/lib/server/security/lockdown');
    access = await import('../../src/lib/server/access-log');
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER); // the overall lockdown rule is S5's test, not this one
    await endLockdowns();
  });
  afterAll(async () => { await endLockdowns(); guard._setOverallCeilingForTests(null); await Promise.all([au.end(), owner.end()]); });
  beforeEach(() => guard._resetForTests());

  it('the queue decrypts nothing: no registration number is in the list, only whether one was given', async () => {
    const e = await pendingExpert();
    const item = (await ex.pendingExperts()).find((p) => p.accountId === e)!;
    expect(item).toBeTruthy();
    expect(JSON.stringify(item)).not.toContain('1234567');
    expect(item).toMatchObject({ hasRegistration: true });
    expect('registration' in item).toBe(false);
  });

  it('a verifier reveals one number, with the queue reason; the read is logged before the answer and the expert sees it', async () => {
    const e = await pendingExpert();
    const m = mod();
    expect(await ex.revealRegistration(m, e, 'checking the council register (synthetic)')).toEqual({ ok: true, registration: REG });
    const logged = (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'registration.decrypt'`, [m.accountId])).rows;
    expect(logged).toHaveLength(1);
    expect(logged[0].meta).toMatchObject({ accountId: e, reason: 'checking the council register (synthetic)' });
    const line = (await access.accessLogFor(e)).find((l) => l.what === 'expert_registration');
    expect(line?.purpose).toBe('read your registration number, to verify you');
    expect(JSON.stringify(await access.accessLogFor(e))).not.toContain(m.accountId);
  });

  it('L942: a number that can\'t be opened: he is told, nothing is counted or shown as a read, and it is on record', async () => {
    const e = await pendingExpert(), m = mod();
    await owner.query(`UPDATE operational.expert_profiles SET registration_number_enc = $2 WHERE account_id = $1`, [e, randomBytes(60)]);
    expect(await ex.revealRegistration(m, e, 'checking (synthetic)'.padEnd(300, '.'))).toEqual({ ok: false, reason: 'unreadable' });
    expect((await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1`, [m.accountId])).rows).toEqual([{ event_type: 'registration.not_opened', meta: { accountId: e, reason: 'checking (synthetic)'.padEnd(200, '.'), role: m.role } }]);
    expect((await access.accessLogFor(e)).filter((l) => l.what === 'expert_registration')).toEqual([]);
    const { actions } = await import('../../src/routes/verify/+page.server'), body = new FormData(); body.set('accountId', e); body.set('why', 'x');
    const r = await (actions.reveal as unknown as (x: unknown) => Promise<{ status: number; data: { message: string } }>)({ request: new Request('http://x/verify', { method: 'POST', body }), locals: { session: { id: 's', ...m, handle: 'm', expertStatus: null, mfaEnrolled: true } } });
    expect([r.status, r.data.message]).toEqual([503, expect.stringContaining('This number cannot be opened')]);
  });

  it('L942: nobody is verified on a number nobody can check; a "no" stays open, and a good number still passes', async () => {
    const e = await pendingExpert(), good = await pendingExpert(), m = { ...mod(), accountId: await pendingExpert() }; // the decision names a real account
    const now = async (id: string) => [(await owner.query(`SELECT expert_status FROM operational.accounts WHERE id = $1`, [id])).rows[0].expert_status, (await owner.query(`SELECT decision FROM operational.verification_decisions WHERE account_id = $1`, [id])).rows.map((r) => r.decision)];
    const [was] = await now(e);
    await owner.query(`UPDATE operational.expert_profiles SET registration_number_enc = $2 WHERE account_id = $1`, [e, randomBytes(60)]);
    expect(await ex.decideVerification(m, e, 'verified', 'synthetic')).toEqual({ ok: false, reason: 'unreadable' });
    expect(await now(e), 'nothing kept').toEqual([was, []]);
    expect((await ex.decideVerification(m, e, 'declined', 'synthetic')).ok).toBe(true);
    expect(await now(e)).toEqual(['declined', ['declined']]);
    expect((await ex.decideVerification(m, good, 'verified', 'synthetic')).ok).toBe(true);
    expect(await now(good)).toEqual(['verified', ['verified']]);
  });

  it('only verification staff, only an expert waiting for review, and never without a reason', async () => {
    const e = await pendingExpert();
    expect(await ex.revealRegistration({ accountId: randomUUID(), role: 'member' }, e, 'x')).toEqual({ ok: false, reason: 'forbidden' });
    expect(await ex.revealRegistration({ accountId: randomUUID(), role: 'expert' }, e, 'x')).toEqual({ ok: false, reason: 'forbidden' });
    expect(await ex.revealRegistration(mod(), e, '  ')).toEqual({ ok: false, reason: 'reason_required' });
    expect(await ex.revealRegistration(mod(), randomUUID(), 'x')).toEqual({ ok: false, reason: 'not_found' });
    for (const id of ['not-a-uuid', `${e}x`, `x${e}`]) expect(await ex.revealRegistration(mod(), id, 'x')).toEqual({ ok: false, reason: 'not_found' });
  });

  it('reveals count in the same per-account rate as help-request reads: past it the verifier is held', async () => {
    const e = await pendingExpert();
    const m = mod();
    for (let i = 0; i < LIMIT - 1; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, 'clinical.decrypt', '{}')`, [m.accountId]);
    expect((await ex.revealRegistration(m, e, 'one (synthetic)')).ok).toBe(true);
    guard._resetForTests();
    expect(await ex.revealRegistration(m, e, 'one too many (synthetic)')).toEqual({ ok: false, reason: 'held' });
    expect((await owner.query(`SELECT count(*)::int n FROM operational.staff_holds WHERE account_id = $1 AND released_at IS NULL`, [m.accountId])).rows[0].n).toBe(1);
  });

  it('during a lockdown no number is revealed; break-glass is never offered to a registration read, even one claiming to be care', async () => {
    const e = await pendingExpert();
    const a = { accountId: randomUUID(), role: 'admin' };
    await lock.startLockdown(a, 'synthetic drill');
    try {
      expect(await ex.revealRegistration(mod(), e, 'during lockdown (synthetic)')).toEqual({ ok: false, reason: 'lockdown' });
      // the kind check itself: a registration read dressed as a claimed ticket is still refused
      expect(await guard.beforeDecrypt(mod(), { kind: 'registration', subject: e, reason: 'x', claimed: true, ticketId: randomUUID() })).toEqual({ ok: false, held: false, lockdown: true });
    } finally {
      await endLockdowns();
    }
  });

  it('registration reads never count toward the overall lockdown rule (a verifier must not lock experts out of crisis reads)', async () => {
    const e = await pendingExpert();
    const now = (await owner.query(`SELECT count(DISTINCT coalesce(meta->>'ticketId', id::text))::int n FROM audit.log WHERE event_type = 'clinical.decrypt' AND at > greatest(now() - interval '1 hour', coalesce((SELECT max(ended_at) FROM operational.lockdowns), '-infinity'::timestamptz))`)).rows[0].n as number;
    guard._setOverallCeilingForTests(now + 3);
    lock._setAdminCountForTests(2); // L368: so the rule COULD lock down; it must not, for registration reads
    try {
      for (let i = 0; i < 10; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, 'registration.decrypt', '{}')`, [randomUUID()]);
      expect((await ex.revealRegistration(mod(), e, 'after many registration reads (synthetic)')).ok).toBe(true);
      expect(await lock.activeLockdown()).toBeNull();
    } finally {
      guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
      lock._setAdminCountForTests(null);
      await endLockdowns();
    }
  });

  it('a verified expert is no longer in review: no reveal; a declined one, resubmitted, still can be', async () => {
    const e = await pendingExpert();
    const decider = (await owner.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0];
    expect(await ex.decideVerification({ accountId: decider.id, role: 'moderator' }, e, 'verified', 'synthetic')).toEqual({ ok: true });
    expect(await ex.revealRegistration(mod(), e, 'after verification (synthetic)')).toEqual({ ok: false, reason: 'not_found' });
  });

  it('two reveals are two logged reads', async () => {
    const e = await pendingExpert();
    const m = mod();
    await ex.revealRegistration(m, e, 'one (synthetic)');
    await ex.revealRegistration(m, e, 'two (synthetic)');
    expect((await au.query(`SELECT count(*)::int n FROM audit.log WHERE actor = $1 AND event_type = 'registration.decrypt'`, [m.accountId])).rows[0].n).toBe(2);
  });

  it('the decryption monitor counts reveals as field reads, by staff reference only', async () => {
    const e = await pendingExpert();
    // the monitor lists the 200 busiest references today; in a shared test database a one-read account can fall off it,
    // so this account is made one of the busiest (earlier reads written straight to the log), then the read under test is added
    const m = mod();
    // the busy part is help-request reads, so the count also shows the two kinds are summed as field reads.
    // L372: clock-independent. The reveal comes FIRST (a fresh account, so the rate is empty); the 60 help-request reads
    // are then written at the same instant the reveal was logged, and the monitor is asked about that instant's day. No
    // hold, no "minutes ago", no midnight in between (the old version failed between 00:00 and 01:01 SAST).
    expect((await ex.revealRegistration(m, e, 'monitor check (synthetic)')).ok).toBe(true);
    const at = (await owner.query(`SELECT at FROM audit.log WHERE actor = $1 AND event_type = 'registration.decrypt' ORDER BY chain_seq DESC NULLS LAST LIMIT 1`, [m.accountId])).rows[0].at as Date;
    for (let i = 0; i < 60; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'clinical.decrypt', '{}', $2)`, [m.accountId, at]);
    const row = (await guard.decryptMonitor({ at })).today.find((r) => r.staffRef === guard.staffRef(m.accountId));
    expect(row, 'registration reads count on the monitor as field reads').toMatchObject({ reads: 61, state: 'logged' });
  });

  it('the verify page shows no number from the list, only a button that reveals one (source check)', () => {
    const page = fs.readFileSync('src/routes/verify/+page.svelte', 'utf8');
    expect(page).not.toMatch(/item\.registration\b/);
    expect(page).toMatch(/\?\/reveal&why=/); // posts back to the same queue, reason kept
  });
});
