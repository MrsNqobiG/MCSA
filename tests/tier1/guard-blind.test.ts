import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import monitorCfg from '../../config/monitor.v0.json';
import { onlyOnTestDb } from '../helpers/test-db';

/**
 * L365 (security review F1, 11 Nov): when the AUDIT store cannot be read, the decryption guard used to skip every
 * check and say yes, even to an account the operational store knew was held, and even to a second break-glass read
 * during a lockdown. Now:
 *  - the hold and the lockdown are read from the operational store FIRST, and a known hold refuses whatever the audit store does;
 *  - a registration number (not the care path) is refused while the guard is blind;
 *  - a help request's words still go ahead when blind (care for a man waiting, CLAUDE.md §2), counted as a fail-open,
 *    but this process's own count still holds the account past the rate, and break-glass stays once per ticket.
 * Written before the fix. Real database; the audit store's failure is simulated by the guard's test switch.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
onlyOnTestDb(HAVE_DB, 'guard-blind'); // it locks the whole database
if (!HAVE_DB) console.error('TIER-1 guard-blind SKIPPED: database not configured. Not closable on a skip.');
const LIMIT = (monitorCfg as any).detectors.decrypt_volume.hardCeilingPerActor as number;

describe.skipIf(!HAVE_DB)('decryption guard with the audit store down (Tier 1, L365)', () => {
  let guard: typeof import('../../src/lib/server/decrypt-guard');
  let lock: typeof import('../../src/lib/server/security/lockdown');
  let metrics: typeof import('../../src/lib/server/metrics');
  let op: pg.Pool, owner: pg.Pool;
  const made: string[] = [];
  const staff = (role = 'expert') => { const s = { accountId: randomUUID(), role }; made.push(s.accountId); return s; };
  const endAll = () => owner.query(`INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL; UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`);
  const hold = (a: string) => op.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES ($1, 'decrypt_rate', 99)`, [a]);

  beforeAll(async () => {
    guard = await import('../../src/lib/server/decrypt-guard');
    lock = await import('../../src/lib/server/security/lockdown');
    metrics = await import('../../src/lib/server/metrics');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
  });
  afterAll(async () => {
    guard._blindAuditForTests(false);
    guard._blindOperationalForTests(false);
    await endAll();
    await owner.query(`UPDATE operational.staff_holds SET released_at = now(), released_by = gen_random_uuid(), release_note = 'test cleanup' WHERE released_at IS NULL AND account_id = ANY($1::uuid[])`, [made]);
    guard._setOverallCeilingForTests(null);
    await Promise.all([op.end(), owner.end()]);
  });
  beforeEach(async () => { guard._blindAuditForTests(false); guard._blindOperationalForTests(false); guard._resetForTests(); await endAll(); metrics.snapshotAndReset(); });

  it('a held account stays refused when the audit store is down: help request and registration alike', async () => {
    const mod = staff('moderator');
    await hold(mod.accountId);
    guard._blindAuditForTests(true);
    expect(await guard.beforeDecrypt(mod, { kind: 'registration', subject: randomUUID(), reason: 'synthetic' })).toEqual({ ok: false, held: true });
    expect(await guard.beforeDecrypt(mod, { ticketId: randomUUID(), reason: 'synthetic', claimed: true })).toEqual({ ok: false, held: true });
  });

  it('a registration number is refused while the guard is blind (not the care path), and the blindness is counted', async () => {
    guard._blindAuditForTests(true);
    expect(await guard.beforeDecrypt(staff('moderator'), { kind: 'registration', subject: randomUUID(), reason: 'synthetic' })).toEqual({ ok: false, held: false, lockdown: false, unavailable: true });
    expect((metrics.snapshotAndReset() as any).failOpen?.decrypt_guard_unavailable ?? 0).toBe(1);
  });

  it("a help request's words still go ahead when blind (care), counted as a fail-open", async () => {
    guard._blindAuditForTests(true);
    expect(await guard.beforeDecrypt(staff(), { ticketId: randomUUID(), reason: 'synthetic', claimed: true })).toEqual({ ok: true });
    expect((metrics.snapshotAndReset() as any).failOpen.decrypt_guard_unavailable).toBe(1);
  });

  it("blind, this process's own count still holds an account past the rate", async () => {
    const ex = staff();
    guard._blindAuditForTests(true);
    for (let i = 0; i < LIMIT; i++) expect(await guard.beforeDecrypt(ex, { ticketId: randomUUID(), reason: 'synthetic', claimed: true })).toEqual({ ok: true });
    expect(await guard.beforeDecrypt(ex, { ticketId: randomUUID(), reason: 'synthetic', claimed: true })).toEqual({ ok: false, held: true });
    expect((await op.query(`SELECT count(*)::int n FROM operational.staff_holds WHERE account_id = $1 AND released_at IS NULL`, [ex.accountId])).rows[0].n).toBe(1);
  });

  it('during a lockdown with the audit store down, break-glass is still once per claimed ticket', async () => {
    await lock.startLockdown({ accountId: randomUUID(), role: 'admin' }, 'synthetic drill (L365)');
    const ex = staff();
    const ticket = randomUUID();
    guard._blindAuditForTests(true);
    expect(await guard.beforeDecrypt(ex, { ticketId: ticket, reason: 'synthetic', claimed: true })).toEqual({ ok: true, breakGlass: true });
    expect(await guard.beforeDecrypt(ex, { ticketId: ticket, reason: 'synthetic', claimed: true })).toMatchObject({ ok: false, lockdown: true });
    expect(await guard.beforeDecrypt(ex, { ticketId: randomUUID(), reason: 'synthetic', claimed: false })).toMatchObject({ ok: false, lockdown: true });
  });

  it('with the audit store back, a break-glass read made while it was down is not granted again', async () => {
    await lock.startLockdown({ accountId: randomUUID(), role: 'admin' }, 'synthetic drill (L365)');
    const ex = staff();
    const ticket = randomUUID();
    guard._blindAuditForTests(true);
    expect(await guard.beforeDecrypt(ex, { ticketId: ticket, reason: 'synthetic', claimed: true })).toMatchObject({ ok: true, breakGlass: true });
    guard._blindAuditForTests(false);
    guard._resetForTests(); // as a restart would: the refusal must come from the break-glass entry logged while blind
    expect(await guard.beforeDecrypt(ex, { ticketId: ticket, reason: 'synthetic', claimed: true })).toMatchObject({ ok: false, lockdown: true });
  });

  it('during a lockdown with the audit store down, a registration number is refused as a lockdown', async () => {
    await lock.startLockdown({ accountId: randomUUID(), role: 'admin' }, 'synthetic drill (L365)');
    guard._blindAuditForTests(true);
    expect(await guard.beforeDecrypt(staff('moderator'), { kind: 'registration', subject: randomUUID(), reason: 'synthetic' })).toEqual({ ok: false, held: false, lockdown: true });
  });

  it('break-glass is once per ticket PER LOCKDOWN: a new lockdown allows the same claimed ticket once more', async () => {
    const ex = staff();
    const ticket = randomUUID();
    await lock.startLockdown({ accountId: randomUUID(), role: 'admin' }, 'synthetic drill A (L365)');
    expect(await guard.beforeDecrypt(ex, { ticketId: ticket, reason: 'synthetic', claimed: true })).toEqual({ ok: true, breakGlass: true });
    await endAll();
    await lock.startLockdown({ accountId: randomUUID(), role: 'admin' }, 'synthetic drill B (L365)');
    expect(await guard.beforeDecrypt(ex, { ticketId: ticket, reason: 'synthetic', claimed: true })).toEqual({ ok: true, breakGlass: true });
  });

  it('with the OPERATIONAL store down: a registration number waits; help requests go ahead but stop at the rate', async () => {
    const ex = staff();
    guard._blindOperationalForTests(true);
    expect(await guard.beforeDecrypt(staff('moderator'), { kind: 'registration', subject: randomUUID(), reason: 'synthetic' })).toEqual({ ok: false, held: false, lockdown: false, unavailable: true });
    for (let i = 0; i < LIMIT; i++) expect(await guard.beforeDecrypt(ex, { ticketId: randomUUID(), reason: 'synthetic', claimed: true })).toEqual({ ok: true });
    expect(await guard.beforeDecrypt(ex, { ticketId: randomUUID(), reason: 'synthetic', claimed: true })).toEqual({ ok: false, held: true });
  });

  it('a hold this process has seen is still honoured when the operational store then goes down', async () => {
    const ex = staff();
    await hold(ex.accountId);
    expect(await guard.beforeDecrypt(ex, { ticketId: randomUUID(), reason: 'synthetic', claimed: true })).toEqual({ ok: false, held: true });
    guard._blindOperationalForTests(true);
    expect(await guard.beforeDecrypt(ex, { ticketId: randomUUID(), reason: 'synthetic', claimed: true })).toEqual({ ok: false, held: true });
  });

  it("with the audit store down, the all-staff rule still starts a lockdown from this process's own count", async () => {
    guard._setOverallCeilingForTests(3);
    lock._setAdminCountForTests(2); // L368: the rule starts a lockdown only with two admins able to end it
    try {
      const a = staff(), b = staff();
      guard._blindAuditForTests(true);
      for (let i = 0; i < 2; i++) expect(await guard.beforeDecrypt(a, { ticketId: randomUUID(), reason: 'synthetic', claimed: true })).toEqual({ ok: true });
      expect(await guard.beforeDecrypt(b, { ticketId: randomUUID(), reason: 'synthetic', claimed: true })).toEqual({ ok: true });
      // the fourth read crosses the ceiling: a lockdown starts; his claimed ticket is read once as break-glass
      expect(await guard.beforeDecrypt(b, { ticketId: randomUUID(), reason: 'synthetic', claimed: true })).toEqual({ ok: true, breakGlass: true });
      expect(await lock.activeLockdown()).toMatchObject({ trigger: 'decrypt_volume' });
      expect(await guard.beforeDecrypt(a, { ticketId: randomUUID(), reason: 'synthetic', claimed: false })).toMatchObject({ ok: false, lockdown: true });
    } finally {
      guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
      lock._setAdminCountForTests(null);
    }
  });

  it('blind, the all-staff rule counts DISTINCT help requests too: many reads of one ticket start no lockdown', async () => {
    guard._setOverallCeilingForTests(3);
    lock._setAdminCountForTests(2);
    try {
      guard._blindAuditForTests(true);
      const ticket = randomUUID();
      for (let i = 0; i < 6; i++) expect(await guard.beforeDecrypt(staff(), { ticketId: ticket, reason: 'synthetic', claimed: true })).toEqual({ ok: true });
      expect(await lock.activeLockdown()).toBeNull();
    } finally {
      guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
      lock._setAdminCountForTests(null);
    }
  });

  it('every audit read the guard DECIDES on goes through the test switch (source check)', () => {
    const src = fs.readFileSync('src/lib/server/decrypt-guard.ts', 'utf8');
    const direct = [...src.matchAll(/getPool\('audit'\)/g)].map((m) => src.slice(0, m.index).split('\n').length);
    // one inside auditDb() itself, one in decryptMonitor() (the admin screen's counts, not a decision)
    expect(direct).toHaveLength(2);
    expect(src.slice(src.indexOf('function auditDb()'), src.indexOf('function auditDb()') + 200)).toContain("getPool('audit')");
    // the whole decryptMonitor body, not a fixed window (L372 made its query longer)
    const mon = src.indexOf('export async function decryptMonitor');
    expect(src.slice(mon, src.indexOf('\n}\n', mon))).toContain("getPool('audit')");
  });
});
