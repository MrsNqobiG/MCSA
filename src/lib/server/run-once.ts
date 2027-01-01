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
  try {
    await client.query('BEGIN');
    const got = (await client.query(`SELECT pg_try_advisory_xact_lock(hashtext($1)) AS got`, ['mcsa.job.' + job])).rows[0]?.got === true;
    if (!got) { await client.query('ROLLBACK'); return { ran: false }; }
    const result = await body(client);
    await client.query('COMMIT');
    return { ran: true, result };
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

/**
 * F513: a job that goes down a list does each one, whatever happened to the ones before. Stopped at the first that fails, it would meet that same
 * one first every time, and nobody after it would ever get a turn. The first fault is thrown at the end, so whoever runs the job still says it failed.
 */
export async function eachInTurn<T>(list: readonly T[], one: (x: T) => Promise<unknown>): Promise<void> {
  const faults: unknown[] = [];
  for (const x of list) try { await one(x); } catch (e) { faults.push(e); }
  if (faults.length) throw faults[0];
}
