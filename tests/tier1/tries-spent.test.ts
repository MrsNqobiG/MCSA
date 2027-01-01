import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/** F903: he presses "I'm not safe" again after every try went unanswered. The phone sends the first reference and a second one: while the team still has the first
 *  it is that request; closed, it is a new one with a new alert. Real database, the real route. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 tries-spent SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a new press after the tries ran out (F903, Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), POST: (e: never) => Promise<Response>, cl: pg.Pool, owner: pg.Pool;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity'); POST = (await import('../../src/routes/api/crisis/tickets/+server')).POST as never;
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL }); owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    return async () => { await cl.end(); await owner.end(); };
  });
  const man = async () => {
    const handle = 'ts_' + randomBytes(5).toString('hex'), r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!r.ok) throw new Error('sign-up failed'); return { handle, accountId: r.accountId };
  };
  const send = async (session: { handle: string; accountId: string } | null, body: object) => {
    const res = await POST({ request: new Request('http://x/api/crisis/tickets', { method: 'POST', body: JSON.stringify({ source: 'help', hint: 'not_safe', consented: true, ...body }) }), locals: { session }, getClientAddress: () => '127.0.0.1' } as never);
    return { status: res.status, body: await res.json() };
  };
  const rows = async (...refs: string[]) => (await cl.query(`SELECT id, client_ref, raised_by, severity_tier, status, (SELECT count(*)::int FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'broadcast') alerts FROM clinical.crisis_tickets t WHERE client_ref = ANY($1::uuid[]) ORDER BY created_at`, [refs])).rows;

  it.each([true, false])('the team still has it, or never got it: one request (signed in: %s)', async (inside) => {
    const a = inside ? await man() : null;
    for (const arrived of [true, false]) {
      const clientRef = randomUUID(), nextRef = randomUUID(); if (arrived) await send(a, { clientRef });
      const r = await send(a, { clientRef, nextRef }); expect(r.status).toBe(200); expect(r.body.ref).toBeUndefined();
      expect((await rows(clientRef, nextRef)).map((x) => [x.client_ref, x.severity_tier, x.alerts])).toEqual([[clientRef, 1, 1]]);
    }
  });
  it.each([true, false])('the team has closed it: a new request, top tier, with its own alert, once however often it is sent (signed in: %s)', async (inside) => {
    const a = inside ? await man() : null, clientRef = randomUUID(), nextRef = randomUUID(); await send(a, { clientRef });
    await owner.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE client_ref = $1`, [clientRef]);
    const answers = await Promise.all([send(a, { clientRef, nextRef }), send(a, { clientRef, nextRef, ...(a ? { queuedBy: a.handle } : {}) })]); answers.push(await send(a, { clientRef, nextRef }));
    for (const r of answers) expect([r.status, r.body.ok, r.body.ref]).toEqual([200, true, nextRef]);
    expect((await rows(clientRef, nextRef)).map((x) => [x.client_ref, x.raised_by, x.severity_tier, x.status, x.alerts])).toEqual([[clientRef, a?.accountId ?? null, 1, 'closed', 1], [nextRef, a?.accountId ?? null, 1, 'broadcast', 1]]);
  });
  it('only sent once more, without a new press: closed stays closed, nothing new', async () => {
    const a = await man(), clientRef = randomUUID(); await send(a, { clientRef }); await owner.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE client_ref = $1`, [clientRef]);
    const again = await send(a, { clientRef }); expect([again.status, again.body.closed], 'and his phone is told that it is closed, so a newer press of his is never called sent').toEqual([200, true]); expect(await rows(clientRef)).toHaveLength(1);
    const open = randomUUID(); await send(a, { clientRef: open }); expect((await send(a, { clientRef: open })).body).not.toHaveProperty('closed');
  });
  it('a second reference that is none is never a refusal', async () => { const clientRef = randomUUID(); expect((await send(null, { clientRef, nextRef: 'nonsense' })).status).toBe(200); expect(await rows(clientRef)).toHaveLength(1); });
});
