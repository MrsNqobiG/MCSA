import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * L376 (supervisor review finding, 26 Nov; POPIA s24 deletion): purgeDueDeletions ran every account's clinical DELETEs
 * on the clinical pool (each commits at once), but the operational account DELETEs inside ONE run-once transaction, and
 * wrote the audit entries only after that transaction committed. One error part-way rolled back EVERY account delete in
 * the batch: their clinical data gone, their identity still there, and no subject.deleted entry for any of them.
 * Now each account is purged on its own: its clinical rows, then its account row (committed alone), then its own audit
 * entry. A failure on one account is recorded (subject.deletion_failed, ids only), leaves that account due, and does not
 * touch the others; the next sweep finishes it (the clinical deletes are idempotent). Written before the fix.
 * The failure is real, not mocked: a temporary trigger (owner, test database only) refuses to delete account B.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 purge-atomic SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the deletion sweep never leaves an account half-deleted and unaudited (Tier 1, L376)', () => {
  let rights: typeof import('../../src/lib/server/rights');
  let owner: pg.Pool, au: pg.Pool;
  const A = randomUUID(), B = randomUUID();
  const exists = async (id: string) => ((await owner.query(`SELECT 1 FROM operational.accounts WHERE id = $1`, [id])).rowCount ?? 0) > 0;
  const tickets = async (id: string) => (await owner.query(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE raised_by = $1`, [id])).rows[0].n as number;
  const audits = async (id: string, type: string) => (await au.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = $2 AND meta->>'accountRef' = $1`, [id, type])).rows[0].n as number;
  const dropTrigger = () => owner.query(`DROP TRIGGER IF EXISTS zz_l376_refuse ON operational.accounts; DROP FUNCTION IF EXISTS operational.zz_l376_refuse()`);

  beforeAll(async () => {
    rights = await import('../../src/lib/server/rights');
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    for (const id of [A, B]) {
      await owner.query(`INSERT INTO operational.accounts (id, handle, pass_hash, deletion_requested_at) VALUES ($1, $2, 'synthetic-not-a-hash', now() - interval '400 days')`, [id, 'l376_' + id.slice(0, 8)]);
      await owner.query(`INSERT INTO clinical.crisis_tickets (raised_by, source, status) VALUES ($1, 'help', 'closed')`, [id]);
    }
    await owner.query(`CREATE FUNCTION operational.zz_l376_refuse() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN IF OLD.id = '${B}'::uuid THEN RAISE EXCEPTION 'synthetic failure deleting account B (L376 test)'; END IF; RETURN OLD; END $$;
      CREATE TRIGGER zz_l376_refuse BEFORE DELETE ON operational.accounts FOR EACH ROW EXECUTE FUNCTION operational.zz_l376_refuse()`);
  });
  afterAll(async () => {
    await dropTrigger();
    await owner.query(`DELETE FROM clinical.crisis_tickets WHERE raised_by = ANY($1::uuid[])`, [[A, B]]);
    await owner.query(`DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])`, [[A, B]]);
    await Promise.all([owner.end(), au.end()]);
  });

  it('one account failing does not undo another: A is fully deleted and audited; B is left due and its failure is audited', async () => {
    const res = await rights.purgeDueDeletions();
    // A: gone everywhere, and the audit says so
    expect(await exists(A), 'A\'s identity is deleted').toBe(false);
    expect(await tickets(A), 'A\'s clinical rows are deleted').toBe(0);
    expect(await audits(A, 'subject.deleted'), 'A\'s deletion is audited').toBe(1);
    expect(res.purged).toContain(A);
    // B: its identity stays (the delete failed), it is still due, and the failure is on the record with ids only
    expect(await exists(B), 'B\'s identity is still there').toBe(true);
    expect(await audits(B, 'subject.deletion_failed'), 'B\'s failure is audited').toBe(1);
    expect(await audits(B, 'subject.deleted')).toBe(0);
    expect(res.failed).toContain(B);
    const meta = (await au.query(`SELECT meta FROM audit.log WHERE event_type = 'subject.deletion_failed' AND meta->>'accountRef' = $1`, [B])).rows[0].meta;
    expect(Object.keys(meta).sort(), 'ids and the step only, no error text or content').toEqual(['accountRef', 'step']);
  });

  it('the next sweep finishes B: identity and clinical rows gone, deletion audited once', async () => {
    await dropTrigger();
    const res = await rights.purgeDueDeletions();
    expect(res.purged).toContain(B);
    expect(await exists(B)).toBe(false);
    expect(await tickets(B)).toBe(0);
    expect(await audits(B, 'subject.deleted')).toBe(1);
    expect(await audits(A, 'subject.deleted'), 'A is not deleted or audited twice').toBe(1);
  });
});
