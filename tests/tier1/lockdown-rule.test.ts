import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import monitorCfg from '../../config/monitor.v0.json';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { onlyOnTestDb } from '../helpers/test-db';

/**
 * L368 (security review F2, 11 Nov; operator: "recommend and assume my agreement"). The automatic lockdown counted every
 * help-request READ across all staff, and a lockdown ends only when two different admins agree. So:
 *  - an expert re-reading his own claimed ticket pushed everyone toward a lockdown, though no new data left;
 *  - with fewer than two admins, an automatic lockdown could never end, and every expert would be cut off for good.
 * Now the rule counts DISTINCT help requests read, and it does not start a lockdown it could never end: with fewer than
 * two admins it logs `lockdown.not_started` (and an error log line for a person) instead. The ceiling itself stays the
 * auditor's (OPEN). Written before the fix. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
onlyOnTestDb(HAVE_DB, 'lockdown-rule'); // it locks the whole database
if (!HAVE_DB) console.error('TIER-1 lockdown-rule SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the automatic lockdown rule (Tier 1, L368)', () => {
  let lock: typeof import('../../src/lib/server/security/lockdown');
  let guard: typeof import('../../src/lib/server/decrypt-guard');
  let owner: pg.Pool, au: pg.Pool;
  const endAll = () => owner.query(`INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL; UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`);
  const distinctNow = async () => (await owner.query(`SELECT count(DISTINCT coalesce(meta->>'ticketId', id::text))::int n FROM audit.log WHERE event_type = 'clinical.decrypt' AND at > greatest(now() - make_interval(secs => ${(monitorCfg as any).detectors.decrypt_volume.windowSeconds}), coalesce((SELECT max(ended_at) FROM operational.lockdowns), '-infinity'::timestamptz))`)).rows[0].n as number;
  const read = (actor: string, ticket: string) => owner.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, 'clinical.decrypt', $2)`, [actor, JSON.stringify({ ticketId: ticket, reason: 'synthetic' })]);

  beforeAll(async () => {
    lock = await import('../../src/lib/server/security/lockdown');
    guard = await import('../../src/lib/server/decrypt-guard');
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
  });
  afterAll(async () => {
    lock._setAdminCountForTests(null);
    guard._setOverallCeilingForTests(null);
    await endAll();
    await Promise.all([owner.end(), au.end()]);
  });
  beforeEach(async () => { await endAll(); guard._resetForTests(); lock._setAdminCountForTests(2); });

  it('with fewer than two admins the rule starts no lockdown; it logs that it did not, once, for a person to act on', async () => {
    lock._setAdminCountForTests(1);
    const start = (await au.query(`SELECT now() AS t`)).rows[0].t as Date;
    const notStarted = async () => (await au.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = 'lockdown.not_started' AND at >= $1`, [start])).rows[0].n as number;
    expect(await lock.lockdownByRule(1000, 30)).toBe(false);
    expect(await lock.lockdownByRule(1001, 30)).toBe(false);
    expect(await lock.activeLockdown()).toBeNull();
    const after = (await au.query(`SELECT meta FROM audit.log WHERE event_type = 'lockdown.not_started' ORDER BY chain_seq DESC NULLS LAST LIMIT 5`)).rows;
    expect(after.length).toBeGreaterThan(0);
    expect(await notStarted()).toBe(1); // not once per read
    expect(after[0].meta).toMatchObject({ why: 'fewer_than_two_admins', admins: 1 });
    // ten minutes later it is said again, so a person who missed it is told again
    const real = Date.now();
    const spy = vi.spyOn(Date, 'now').mockReturnValue(real + 600_001);
    try { expect(await lock.lockdownByRule(1002, 30)).toBe(false); } finally { spy.mockRestore(); }
    expect(await notStarted()).toBe(2);
  });

  it('with two admins the same count starts a lockdown', async () => {
    expect(await lock.lockdownByRule(1000, 30)).toBe(true);
    expect(await lock.activeLockdown()).toMatchObject({ trigger: 'decrypt_volume' });
  });

  it('re-reading the same help request does not count again toward the overall ceiling', async () => {
    const base = await distinctNow();
    guard._setOverallCeilingForTests(base + 5);
    try {
      const ticket = randomUUID();
      for (let i = 0; i < 20; i++) await read(randomUUID(), ticket); // twenty reads, one help request
      expect(await guard.beforeDecrypt({ accountId: randomUUID(), role: 'expert' }, { ticketId: randomUUID(), reason: 'synthetic', claimed: true })).toEqual({ ok: true });
      expect(await lock.activeLockdown()).toBeNull();
      for (let i = 0; i < 5; i++) await read(randomUUID(), randomUUID()); // five more DIFFERENT help requests: past the ceiling
      expect(await guard.beforeDecrypt({ accountId: randomUUID(), role: 'expert' }, { ticketId: randomUUID(), reason: 'synthetic', claimed: false })).toMatchObject({ ok: false, lockdown: true });
    } finally {
      guard._setOverallCeilingForTests(null);
    }
  });

  it('a read with no ticket counts on its own (none folded together)', async () => {
    const base = await distinctNow();
    guard._setOverallCeilingForTests(base + 5);
    try {
      for (let i = 0; i < 6; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, 'clinical.decrypt', '{}')`, [randomUUID()]);
      expect(await guard.beforeDecrypt({ accountId: randomUUID(), role: 'expert' }, { ticketId: randomUUID(), reason: 'synthetic', claimed: false })).toMatchObject({ ok: false, lockdown: true });
    } finally {
      guard._setOverallCeilingForTests(null);
    }
  });

  it('the real count of admins able to vote: an enrolled admin counts; one without two-factor, one asking to be deleted, a moderator do not', async () => {
    const base = await lock.adminsAbleToVote();
    const a = randomUUID(), m = randomUUID();
    try {
      await owner.query(`INSERT INTO operational.accounts (id, handle, pass_hash, role) VALUES ($1, $2, 'synthetic-not-a-hash', 'admin'), ($3, $4, 'synthetic-not-a-hash', 'moderator')`, [a, 'lr_' + a.slice(0, 8), m, 'lr_' + m.slice(0, 8)]);
      expect(await lock.adminsAbleToVote()).toBe(base); // no two-factor yet: cannot open the admin pages to vote
      await owner.query(`UPDATE operational.accounts SET mfa_enrolled_at = now() WHERE id = ANY($1::uuid[])`, [[a, m]]);
      expect(await lock.adminsAbleToVote()).toBe(base + 1);
      await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [a]);
      expect(await lock.adminsAbleToVote()).toBe(base);
    } finally {
      expect((await owner.query(`DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])`, [[a, m]])).rowCount).toBe(2);
    }
  });

  it('the console readiness: how many admins could vote, and when the rule last declined to start a lockdown (L370)', async () => {
    lock._setAdminCountForTests(1);
    await lock.lockdownByRule(5000, 30); // declined: fewer than two admins
    const r = await lock.lockdownReadiness();
    expect(r.admins).toBe(1);
    expect(r.notStartedAt).not.toBeNull();
    expect(Date.now() - Date.parse(r.notStartedAt!)).toBeLessThan(5 * 60_000);
    lock._setAdminCountForTests(3);
    expect((await lock.lockdownReadiness()).admins).toBe(3);
  });
});
