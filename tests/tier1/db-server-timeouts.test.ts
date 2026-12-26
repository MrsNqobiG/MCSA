import { describe, it, expect } from 'vitest';

/**
 * Operator 17 Dec ("you recommend one"): every app connection carries a SERVER-side statement limit
 * (8 s, the client's own limit) and an idle-in-transaction limit (15 s), so no single request
 * can write minutes after the page that sent it gave up. Read from the database itself, not from our config.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL);
if (!HAVE_DB) console.error('TIER-1 db-server-timeouts SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the database ends a long statement itself (Tier 1)', () => {
  it.each(['operational', 'clinical'] as const)('%s: statement_timeout 8s, idle_in_transaction_session_timeout 15s', async (store) => {
    const { getPool } = await import('../../src/lib/server/db');
    const pool = getPool(store);
    expect((await pool.query('SHOW statement_timeout')).rows[0].statement_timeout).toBe('8s');
    expect((await pool.query('SHOW idle_in_transaction_session_timeout')).rows[0].idle_in_transaction_session_timeout).toBe('15s');
  });
  it('a statement longer than the limit is cancelled by the server, not merely abandoned by the client', async () => {
    const { getPool } = await import('../../src/lib/server/db');
    const c = await getPool('clinical').connect();
    try {
      await c.query(`SET statement_timeout = '200ms'`); // the same server mechanism, scaled down so the test is quick
      await expect(c.query('SELECT pg_sleep(2)')).rejects.toThrow(/statement timeout/);
    } finally {
      await c.query('RESET statement_timeout').catch(() => {});
      c.release();
    }
  });
});
