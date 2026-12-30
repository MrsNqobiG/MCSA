import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { onlyOnTestDb } from '../helpers/test-db';

/**
 * L365 (security review F7, 11 Nov): the app's role could INSERT a lockdown that had already ended, or a hold that was
 * already released, skipping the two-admin trigger and the release columns' rules altogether. The database now refuses
 * both. Whether a vote's admin_id is a real admin stays the app's check (lockdown.ts, decrypt-guard.ts), as recorded in
 * the ledger: the trigger cannot tell an admin from a made-up id without coupling to the accounts table.
 * Written before migration 0037. Real database, as the app's operational role.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
onlyOnTestDb(HAVE_DB, 'lockdown-rows'); // it locks the whole database
if (!HAVE_DB) console.error('TIER-1 lockdown-rows SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('lockdown and hold rows cannot be forged as already over (Tier 1, L365)', () => {
  let op: pg.Pool, owner: pg.Pool;
  const endAll = () => owner.query(`INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL; UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`);
  beforeAll(async () => {
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    await endAll();
  });
  afterAll(async () => { await endAll(); await Promise.all([op.end(), owner.end()]); });

  it('the app cannot insert a lockdown that has already ended', async () => {
    await expect(op.query(`INSERT INTO operational.lockdowns (trigger, started_by, reason, ended_at) VALUES ('admin', $1, 'forged (synthetic)', now())`, [randomUUID()])).rejects.toThrow(/starts open/);
  });

  it('the app cannot insert a hold that is already released', async () => {
    await expect(op.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window, released_at, released_by, release_note) VALUES ($1, 'decrypt_rate', 1, now(), $2, 'forged')`, [randomUUID(), randomUUID()])).rejects.toThrow(/starts open/);
    // each release column on its own (every branch of the trigger's test)
    await expect(op.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window, released_by) VALUES ($1, 'decrypt_rate', 1, $2)`, [randomUUID(), randomUUID()])).rejects.toThrow(/starts open/);
    await expect(op.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window, release_note) VALUES ($1, 'decrypt_rate', 1, 'forged')`, [randomUUID()])).rejects.toThrow(/starts open/);
    await expect(op.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window, released_at) VALUES ($1, 'decrypt_rate', 1, now())`, [randomUUID()])).rejects.toThrow(/starts open/);
  });

  it('an ordinary open lockdown and an open hold are still accepted', async () => {
    const l = await op.query(`INSERT INTO operational.lockdowns (trigger, started_by, reason) VALUES ('admin', $1, 'synthetic drill (L365)') RETURNING id`, [randomUUID()]);
    expect(l.rowCount).toBe(1);
    const a = randomUUID();
    try {
      const h = await op.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES ($1, 'decrypt_rate', 1) RETURNING id`, [a]);
      expect(h.rowCount).toBe(1);
    } finally {
      await owner.query(`UPDATE operational.staff_holds SET released_at = now(), released_by = gen_random_uuid(), release_note = 'test cleanup' WHERE account_id = $1 AND released_at IS NULL`, [a]);
    }
  });
});
