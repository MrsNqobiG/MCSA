import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * L369 (found by session C, 11 Nov; operator: "recommend and assume my agreement"). Two decision tables point at the
 * deciding staff account with ON DELETE SET NULL, but also REQUIRE that column:
 *  - operational.reports (0013): a CHECK wants decided_by once a report is decided;
 *  - operational.verification_decisions (0015): decided_by is NOT NULL.
 * So when a moderator who had decided a report or verified an expert asked to be deleted (POPIA s24), the deletion
 * sweep's DELETE of his account failed, and his identity link stayed. Migration 0039: the decision keeps WHAT and WHEN
 * and WHY; WHO is required when the decision is made (a trigger), and becomes empty when that person is deleted.
 * Written before the fix. Real database: the account is deleted by the real sweep, as the app's operational role.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 staff-deletion SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a staff account that made decisions can still be deleted (Tier 1, L369)', () => {
  let rights: typeof import('../../src/lib/server/rights');
  let op: pg.Pool, owner: pg.Pool;
  const made: string[] = [];
  const account = async (role: string) => {
    const id = randomUUID();
    made.push(id);
    await owner.query(`INSERT INTO operational.accounts (id, handle, pass_hash, role) VALUES ($1, $2, 'synthetic-not-a-hash', $3)`, [id, 'sd_' + id.slice(0, 8), role]);
    return id;
  };
  beforeAll(async () => {
    rights = await import('../../src/lib/server/rights');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  });
  afterAll(async () => {
    // the deleted moderator is already gone; every other account this file made is removed here (asserted, not hidden)
    const left = (await owner.query(`SELECT count(*)::int n FROM operational.accounts WHERE id = ANY($1::uuid[])`, [made])).rows[0].n as number;
    expect((await owner.query(`DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])`, [made])).rowCount).toBe(left);
    await Promise.all([op.end(), owner.end()]);
  });

  it('a moderator who decided a report and verified an expert is deleted by the sweep; the decisions stay, without his id', async () => {
    const mod = await account('moderator');
    const reporter = await account('member');
    const expert = await account('expert');
    const report = (await op.query(
      `INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref) VALUES ($1, 'post', 'synthetic-post') RETURNING id`, [reporter])).rows[0].id;
    await op.query(`UPDATE operational.reports SET status = 'kept', decided_by = $2, decided_at = now(), decision_note = 'synthetic' WHERE id = $1`, [report, mod]);
    await op.query(`INSERT INTO operational.verification_decisions (account_id, decided_by, decision, note) VALUES ($1, $2, 'declined', 'synthetic')`, [expert, mod]);
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days' WHERE id = $1`, [mod]);

    const res = await rights.purgeDueDeletions(); // the sweep runs over the whole test database; only this file's ids are asserted
    expect(res.purged).toContain(mod);
    expect((await owner.query(`SELECT 1 FROM operational.accounts WHERE id = $1`, [mod])).rowCount).toBe(0);
    const r = (await owner.query(`SELECT status, decided_by, decided_at, decision_note FROM operational.reports WHERE id = $1`, [report])).rows[0];
    expect(r).toMatchObject({ status: 'kept', decided_by: null, decision_note: 'synthetic' });
    expect(r.decided_at).toBeInstanceOf(Date);
    const v = (await owner.query(`SELECT decided_by, decision, note FROM operational.verification_decisions WHERE account_id = $1`, [expert])).rows[0];
    expect(v).toMatchObject({ decided_by: null, decision: 'declined', note: 'synthetic' });
  });

  it('a NEW decision still has to say who made it', async () => {
    const reporter = await account('member');
    const expert = await account('expert');
    const report = (await op.query(
      `INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref) VALUES ($1, 'post', 'synthetic-post-2') RETURNING id`, [reporter])).rows[0].id;
    await expect(op.query(`UPDATE operational.reports SET status = 'removed', decided_at = now(), decision_note = 'no one' WHERE id = $1`, [report])).rejects.toThrow(/who/);
    await expect(op.query(`INSERT INTO operational.verification_decisions (account_id, decision, note) VALUES ($1, 'verified', 'no one')`, [expert])).rejects.toThrow(/who/);
  });

  it('a report whose decider was deleted cannot be RE-decided without naming who; nor can a reopened one', async () => {
    const reporter = await account('member');
    const mod = await account('moderator');
    const report = (await op.query(
      `INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref) VALUES ($1, 'post', 'synthetic-post-3') RETURNING id`, [reporter])).rows[0].id;
    await op.query(`UPDATE operational.reports SET status = 'kept', decided_by = $2, decided_at = now(), decision_note = 'synthetic' WHERE id = $1`, [report, mod]);
    await owner.query(`UPDATE operational.reports SET decided_by = NULL WHERE id = $1`, [report]); // as the cascade leaves it
    await expect(op.query(`UPDATE operational.reports SET status = 'removed', decision_note = 'changed by no one' WHERE id = $1`, [report])).rejects.toThrow(/who/);
    await expect(op.query(`UPDATE operational.reports SET decided_at = now() WHERE id = $1`, [report])).rejects.toThrow(/who/);
    // the decision left as it was may stay without a name
    expect((await op.query(`UPDATE operational.reports SET reason = 'unchanged decision' WHERE id = $1`, [report])).rowCount).toBe(1);
  });

  it('the app cannot blank out who made a verification decision', async () => {
    const mod = await account('moderator');
    const expert = await account('expert');
    const id = (await op.query(`INSERT INTO operational.verification_decisions (account_id, decided_by, decision, note) VALUES ($1, $2, 'declined', 'synthetic') RETURNING id`, [expert, mod])).rows[0].id;
    await expect(op.query(`UPDATE operational.verification_decisions SET decided_by = NULL WHERE id = $1`, [id])).rejects.toThrow();
  });
});
