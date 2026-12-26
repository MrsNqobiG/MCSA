import type { PoolClient } from 'pg';
import { getPool } from './db';

/** One job in one transaction on the OPERATIONAL store: all of it is kept, or none. */
export async function inTx<T>(job: (q: PoolClient) => Promise<T>): Promise<T> {
  const q = await getPool('operational').connect();
  try {
    await q.query('BEGIN');
    const out = await job(q);
    await q.query('COMMIT');
    return out;
  } catch (e) {
    await q.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { q.release(); }
}

/** One line per man and thing, in this server's memory: only the first in it asks for a database connection. */
const inLine = new Map<string, Promise<void>>();
export const waitingLines = (): number => inLine.size;

/** L878 — counted and written in one turn per man, so many taps at once can't pass a limit. The lock in the database is for
 *  when there is more than one server. The line in front of it is for everybody else: a request that waits for the lock holds
 *  one of the few connections, so one man sending many at once could take them all, and sign-in and help would wait for him.
 *  Use only `q` inside: a second connection, asked for while this one is held, can run the pool dry. */
export function oneTurn<T>(what: string, accountId: string, job: (q: PoolClient) => Promise<T>): Promise<T> {
  const key = `${what}:${accountId}`;
  const mine = (inLine.get(key) ?? Promise.resolve()).then(() => inTx(async (q) => {
    await q.query(`SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))`, [what, accountId]);
    return job(q);
  }));
  const over = mine.then(() => {}, () => {}); // one that fails does not stop the next
  inLine.set(key, over);
  void over.then(() => { if (inLine.get(key) === over) inLine.delete(key); });
  return mine;
}
