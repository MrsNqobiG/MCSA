import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';

/**
 * L113 — DEFECT found by L112's burst test: concurrent audit writes made an intact hash chain look TAMPERED.
 * Written BEFORE the fix. The chain trigger serialises inserts with an advisory lock, but each row's id (an identity
 * column) is assigned BEFORE the trigger runs. Two concurrent inserts can take ids 24 and 25 and then take the lock in
 * the other order: 25 links to 23, 24 links to 25. The chain is intact, but verify_chain() walked rows in id order and
 * reported row 24 as broken — a false tamper alarm (the monitor's audit_chain_broken detector pages and opens an
 * evidence pack). Under real load, bursts of sign-ins or tickets would do this.
 * Real database (the audit store's own role, as the app uses it).
 */
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 audit-chain-concurrency SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the audit chain under concurrent writes (Tier 1)', () => {
  let au: pg.Pool;
  beforeAll(async () => {
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT, max: 20 });
    return async () => { await au.end(); };
  });
  const broken = async () => (await au.query('SELECT audit.verify_chain() AS b')).rows[0].b as string | null;

  it('five rounds of 50 audit events written at once, on 20 connections: the chain verifies after every round', async () => {
    expect(await broken()).toBeNull(); // intact before (a broken chain here would be another test's leftover)
    for (let round = 0; round < 5; round++) {
      await Promise.all(Array.from({ length: 50 }, (_, i) =>
        au.query('INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)', ['system', 'test.concurrent', JSON.stringify({ round, i })])));
      expect(await broken(), `after round ${round + 1}`).toBeNull();
    }
  });

  it('a real tamper is still detected after concurrent writes (the fix must not blind the check)', async () => {
    const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    try {
      await Promise.all(Array.from({ length: 10 }, (_, i) => au.query('INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)', ['system', 'test.concurrent2', JSON.stringify({ i })])));
      const row = (await owner.query(`SELECT id, meta FROM audit.log WHERE event_type = 'test.concurrent2' ORDER BY id LIMIT 1 OFFSET 4`)).rows[0];
      await owner.query('ALTER TABLE audit.log DISABLE TRIGGER audit_no_update');
      await owner.query(`UPDATE audit.log SET meta = '{"i":"tampered"}' WHERE id = $1`, [row.id]);
      expect(String(await broken())).toBe(String(row.id));
      await owner.query(`UPDATE audit.log SET meta = $2 WHERE id = $1`, [row.id, row.meta]); // put it back
      expect(await broken()).toBeNull();
    } finally {
      await owner.query('ALTER TABLE audit.log ENABLE TRIGGER audit_no_update').catch(() => {});
      await owner.end();
    }
  });
});
