import type pg from 'pg';
import { getPool } from './db';

/**
 * L96 — Step-up item 5, run-once background jobs (operator 29 Oct; Master Plan §2.2 #5; pre-mortem A13). Every server
 * process runs the same housekeeping on a timer, and a slow sweep can overlap its own next tick. Each job therefore
 * runs inside ONE transaction that first takes pg_try_advisory_xact_lock on the job's name:
 *   - the lock is held by that transaction's own connection and released at COMMIT/ROLLBACK — never a session-level
 *     lock through a pooled connection (which would outlive the job on a reused connection);
 *   - a second copy does not wait: it skips (ran: false) and the next tick tries again;
 *   - the job body gets that same connection; work on ANOTHER store runs on its own pool while the lock is held here
 *     (the s24 purge spans two stores, so its lock lives on the operational transaction).
 * The help path never takes any of these locks.
 */
export async function runOnce<T>(store: Parameters<typeof getPool>[0], job: string, body: (q: pg.PoolClient) => Promise<T>): Promise<{ ran: true; result: T } | { ran: false }> {
  const client = await getPool(store).connect();
  let broken: Error | undefined;
  try {
    await client.query('BEGIN');
    const got = (await client.query(`SELECT pg_try_advisory_xact_lock(hashtext($1)) AS got`, ['mcsa.job.' + job])).rows[0]?.got === true;
    if (!got) { await client.query('ROLLBACK'); return { ran: false }; }
    const result = await body(client);
    await client.query('COMMIT');
    return { ran: true, result };
  } catch (e) {
    broken = e as Error; // closed, never used again: a statement that ran out of time may still be running on it, and with it the lock would stay
    throw e;
  } finally {
    client.release(broken);
  }
}
