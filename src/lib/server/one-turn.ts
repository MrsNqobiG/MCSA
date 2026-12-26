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

/** L878 — counted and written in one turn per man, so many taps at once can't pass a limit. Use only `q` inside: a second
 *  connection from the pool, asked for while this one is held, can run the pool dry. */
export const oneTurn = <T>(what: string, accountId: string, job: (q: PoolClient) => Promise<T>): Promise<T> => inTx(async (q) => {
  await q.query(`SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))`, [what, accountId]);
  return job(q);
});
