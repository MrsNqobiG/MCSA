import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * L402 pre-gate (mutation testing on rights.ts): what the main suites did not pin down. A failed sweep step is audited
 * under ITS name (hold check, mark, sessions), so the log says how far it got; a failure inside the held transaction
 * lets go of the account row's lock (rolled back, never left idle holding it); the s23 export's own audit entry carries
 * its counts only. Failures are real (owner triggers, test database only) except the hold check's read, which is refused
 * in-process. Synthetic accounts only.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 purge-steps SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the deletion sweep names the step that failed, and lets go of what it held (Tier 1, L402)', () => {
  let rights: typeof import('../../src/lib/server/rights');
  let owner: pg.Pool, au: pg.Pool;
  const made: string[] = [];
  const due = async () => {
    const id = randomUUID();
    made.push(id);
    await owner.query(`INSERT INTO operational.accounts (id, handle, pass_hash, deletion_requested_at) VALUES ($1, $2, 'synthetic-not-a-hash', now() - interval '400 days')`, [id, 'l402s_' + id.slice(0, 8)]);
    return id;
  };
  const failedStep = async (id: string) => (await au.query(`SELECT meta FROM audit.log WHERE event_type = 'subject.deletion_failed' AND meta->>'accountRef' = $1`, [id])).rows.map((r) => r.meta.step);
  const dropTriggers = () => owner.query(`DROP TRIGGER IF EXISTS zz_l402_mark ON operational.accounts; DROP TRIGGER IF EXISTS zz_l402_sess ON operational.sessions;
    DROP FUNCTION IF EXISTS operational.zz_l402_refuse()`);
  /** a trigger that refuses any write touching this one account (accounts.id or sessions.account_id) */
  const refuse = async (id: string, trigger: 'zz_l402_mark' | 'zz_l402_sess') => {
    await owner.query(`CREATE OR REPLACE FUNCTION operational.zz_l402_refuse() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN IF (TG_TABLE_NAME = 'accounts' AND OLD.id = '${id}'::uuid) OR (TG_TABLE_NAME = 'sessions' AND OLD.account_id = '${id}'::uuid)
        THEN RAISE EXCEPTION 'synthetic refusal (L402 test)'; END IF; RETURN COALESCE(NEW, OLD); END $$`);
    await owner.query(trigger === 'zz_l402_mark'
      ? `CREATE TRIGGER zz_l402_mark BEFORE UPDATE ON operational.accounts FOR EACH ROW EXECUTE FUNCTION operational.zz_l402_refuse()`
      : `CREATE TRIGGER zz_l402_sess BEFORE DELETE ON operational.sessions FOR EACH ROW EXECUTE FUNCTION operational.zz_l402_refuse()`);
  };

  beforeAll(async () => {
    rights = await import('../../src/lib/server/rights');
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    rights._retentionSettings().holds.openCrisisTicket = false;
    await dropTriggers();
  });
  afterAll(async () => {
    await owner.query(`DELETE FROM clinical.crisis_tickets WHERE raised_by = ANY($1::uuid[])`, [made]);
    await owner.query(`DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])`, [made]);
    await Promise.all([owner.end(), au.end()]);
  });

  it('the hold check failing: audited as hold_check, and the account row is let go at once (rolled back, not left locked)', async () => {
    const id = await due();
    rights._retentionSettings().holds.openCrisisTicket = true;
    const real = pg.Pool.prototype.query;
    vi.spyOn(pg.Pool.prototype, 'query').mockImplementation(function (this: pg.Pool, ...a: unknown[]) {
      if (typeof a[0] === 'string' && a[0].includes('FROM clinical.crisis_tickets WHERE raised_by = $1 AND status')) return Promise.reject(new Error('synthetic read failure'));
      return (real as (...x: unknown[]) => unknown).apply(this, a);
    } as typeof pg.Pool.prototype.query);
    const res = await rights.purgeDueDeletions();
    vi.restoreAllMocks();
    expect(res.failed).toContain(id);
    expect(await failedStep(id)).toEqual(['hold_check']);
    const c = await owner.connect();
    try {
      await c.query(`SET lock_timeout = '1500ms'`);
      await expect(c.query(`UPDATE operational.accounts SET handle = handle WHERE id = $1`, [id]), 'no released connection still holds his row').resolves.toBeTruthy();
    } finally { c.release(); }
    expect((await owner.query(`SELECT purge_started_at FROM operational.accounts WHERE id = $1`, [id])).rows[0].purge_started_at, 'not marked').toBeNull();
  });

  it('the mark refused: audited as mark; the account stays, unmarked', async () => {
    const id = await due();
    await refuse(id, 'zz_l402_mark');
    const res = await rights.purgeDueDeletions();
    expect(res.failed).toContain(id);
    expect(await failedStep(id)).toEqual(['mark']);
    expect((await owner.query(`SELECT purge_started_at FROM operational.accounts WHERE id = $1`, [id])).rows[0].purge_started_at).toBeNull();
  });

  it('ending his sessions refused: audited as sessions; marked, so the next sweep finishes him', async () => {
    const id = await due();
    await owner.query(`INSERT INTO operational.sessions (id, account_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')`, ['l402s-' + randomUUID(), id]);
    await refuse(id, 'zz_l402_sess');
    const res = await rights.purgeDueDeletions();
    expect(res.failed).toContain(id);
    expect(await failedStep(id)).toEqual(['sessions']);
    expect((await owner.query(`SELECT purge_started_at FROM operational.accounts WHERE id = $1`, [id])).rows[0].purge_started_at).not.toBeNull();
    await dropTriggers();
    expect((await rights.purgeDueDeletions()).purged).toContain(id);
  });

  it('the s23 export audits its counts, and only its counts', async () => {
    const id = await due();
    await owner.query(`INSERT INTO clinical.crisis_tickets (raised_by, source, status) VALUES ($1, 'help', 'closed')`, [id]);
    await rights.exportData(id);
    const meta = (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'subject.access_export'`, [id])).rows.map((r) => r.meta);
    expect(meta).toEqual([{ checkIns: 0, helpRequests: 1, careMessages: 0 }]);
  });
});
