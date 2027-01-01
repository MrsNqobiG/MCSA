import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import triage from '../../config/triage.v0.json';
import { getPool } from '../../src/lib/server/db';
import { signUp } from '../../src/lib/server/identity';
import { storeCheckin } from '../../src/lib/server/checkin';
import { raiseTicket } from '../../src/lib/server/triage';
import { runOnce } from '../../src/lib/server/run-once';

/**
 * L942 (sixteenth review): a table that somebody else holds makes a statement run out of time on this side (8 seconds), while it
 * still waits in the database. The man must get his "try again" then, not after a ROLLBACK that waits as long again; and that
 * connection must never carry somebody else's request.
 */
const HAVE = Boolean(process.env.PG_URL_OWNER && process.env.PG_URL_CLINICAL && process.env.PG_URL_OPERATIONAL);
if (!HAVE) console.error('TIER-1 store-stalls SKIPPED: database not configured.');
describe.skipIf(!HAVE)('a crisis table that nobody can write to for a while', () => {
  let owner: pg.Client, me = '';
  beforeAll(async () => {
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    const made = await signUp({ handle: 'st_' + randomUUID().slice(0, 8), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }); if (!made.ok) throw new Error('no man'); me = made.accountId;
  });
  afterAll(async () => { await owner.end(); });
  it('"I\'m not safe", a heavy check-in, a job and any other transaction all answer within ten seconds; then every connection works, and nothing was half stored', async () => {
    const refs = [randomUUID(), randomUUID()], clinical = getPool('clinical');
    await owner.query('BEGIN'); await owner.query('LOCK TABLE clinical.ticket_events IN ACCESS EXCLUSIVE MODE');
    const write = `INSERT INTO clinical.ticket_events (ticket_id, event) SELECT id, 'synthetic' FROM clinical.crisis_tickets LIMIT 0`;
    // the way some thirty other places do it: ROLLBACK, then the connection given back without a word about the fault
    const plain = async () => { const c = await clinical.connect(); try { await c.query('BEGIN'); await c.query(write); } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); } };
    const t0 = Date.now(), ends = await Promise.all([
      () => raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef: refs[0] }),
      () => storeCheckin(me, (triage.checkinEscalates as string[])[0], undefined, refs[1]),
      () => runOnce('clinical', 'synthetic-stall', (q) => q.query(write)), plain
    ].map((go) => go().then(() => 'stored', (e: Error) => e.message).then((how) => [how, Date.now() - t0] as const)));
    for (const [how, ms] of ends) { expect(how).toBe('Query read timeout'); expect(ms).toBeLessThan(10_000); }
    await owner.query('ROLLBACK');
    // all five places in the pool are free, and what is written over each of them stays
    const marks = await Promise.all(Array.from({ length: 5 }, async () => raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef: randomUUID() })));
    expect((await owner.query('SELECT count(*)::int AS n FROM clinical.crisis_tickets WHERE id = ANY($1)', [marks.map((m) => m.ticketId)])).rows[0].n).toBe(5);
    expect((await owner.query('SELECT count(*)::int AS n FROM clinical.crisis_tickets WHERE client_ref = ANY($1)', [refs])).rows[0].n).toBe(0);
    const user = new URL(process.env.PG_URL_CLINICAL!).username; await expect.poll(async () => (await owner.query(`SELECT count(*)::int AS n FROM pg_stat_activity WHERE usename = $1 AND datname = current_database() AND state LIKE 'idle in transaction%'`, [user])).rows[0].n).toBe(0);
  }, 30_000);
  it('only silence closes a connection: after an ordinary refusal by the database it goes on, and there is one pool for each store', async () => {
    const pool = getPool('clinical'); expect(getPool('clinical')).toBe(pool); const c = await pool.connect();
    try { const pid = async () => (await c.query('SELECT pg_backend_pid() AS n')).rows[0].n, was = await pid(); await c.query('BEGIN'); await expect(c.query('SELECT synthetic_nothing')).rejects.toThrow(/does not exist/); await c.query('ROLLBACK'); expect(await pid()).toBe(was); } finally { c.release(); }
  });
});
