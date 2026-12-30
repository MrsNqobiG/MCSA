import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/** L948: that a request waited on his phone is written only in its first record. A ticket stored without one was answered "already here" at the next
 *  try, so the professional read nothing about the wait. The two are now one statement: both, or neither. */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 ticket-whole SKIPPED: database not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('a request for a person and its first record', () => {
  let owner: pg.Client, triage: typeof import('../../src/lib/server/triage');
  const ids: string[] = [], refs = [randomUUID(), randomUUID(), randomUUID()];
  beforeAll(async () => { owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); triage = await import('../../src/lib/server/triage'); });
  afterAll(async () => { await owner.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [ids]); await owner.end(); });
  const raise = async (clientRef: string, o: object = {}) => { const r = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef, ...o }); ids.push(r.ticketId); return r; };
  const records = async (id: string) => (await owner.query(`SELECT kind, meta FROM clinical.ticket_events WHERE ticket_id = $1 ORDER BY id`, [id])).rows;

  it('the record cannot be written: no ticket either, and the next try makes both, with the wait', async () => {
    await owner.query(`ALTER TABLE clinical.ticket_events ADD CONSTRAINT planted CHECK (meta->>'attemptedSeconds' IS DISTINCT FROM '7201') NOT VALID`);
    try { await expect(raise(refs[0], { meta: { attemptedSeconds: 7201 } })).rejects.toThrow(/planted/); } finally { await owner.query('ALTER TABLE clinical.ticket_events DROP CONSTRAINT planted'); }
    expect((await owner.query('SELECT 1 FROM clinical.crisis_tickets WHERE client_ref = $1', [refs[0]])).rowCount).toBe(0);
    const first = await raise(refs[0], { meta: { attemptedSeconds: 7201 } }), again = await raise(refs[0], { meta: { attemptedSeconds: 9000 } });
    expect([again.ticketId === first.ticketId, again.tier, again.broadcast]).toEqual([true, 1, true]);
    expect(await records(first.ticketId)).toEqual([{ kind: 'created', meta: { source: 'help', tier: 1, hint: 'not_safe', attemptedSeconds: 7201 } }, { kind: 'broadcast', meta: {} }]);
  });
  it('one that is not Tier 1 has its first record only, and no alert', async () => {
    const r = await raise(refs[1], { source: 'checkin', hint: 'heavy' }); expect(r.broadcast).toBe(false);
    expect((await records(r.ticketId)).map((e) => e.kind)).toEqual(['created']);
  });
  it('two copies at the same moment: one ticket, one trail', async () => {
    const both = await Promise.all([raise(refs[2]), raise(refs[2])]);
    expect((await records(both[0].ticketId)).map((e) => e.kind)).toEqual(['created', 'broadcast']); expect(both[0].ticketId).toBe(both[1].ticketId);
  });
});
