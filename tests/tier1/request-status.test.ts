import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * F82 (operator, 25 Dec, "Yes, build pieces 1 and 2"): N20 "I'm not <handle>" and N21 the real state of his request.
 * Real database, real routes. The state never claims more than the server knows: "alerted" only when a real alert to a
 * professional was accepted by the push service, "taken" only while a professional's claim is live.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 request-status SKIPPED: database not configured. Not closable on a skip.');

type Session = { handle: string; accountId: string } | null;
describe.skipIf(!HAVE_DB)('N20 and N21: whose request, and where it is (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let care: typeof import('../../src/lib/server/care');
  let POST: (e: never) => Promise<Response>, STATUS: (e: never) => Promise<Response>;
  let cl: pg.Pool, op: pg.Pool, owner: pg.Pool;
  const sender = process.env.ALERT_SENDER;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    care = await import('../../src/lib/server/care');
    POST = (await import('../../src/routes/api/crisis/tickets/+server')).POST as never;
    STATUS = (await import('../../src/routes/api/crisis/tickets/status/+server')).POST as never;
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    return async () => { await cl.end(); await op.end(); await owner.end(); };
  });
  afterEach(() => { if (sender === undefined) delete process.env.ALERT_SENDER; else process.env.ALERT_SENDER = sender; });

  const man = async (crisis = true) => {
    const handle = 'rs_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, crisis, false, false] });
    if (!r.ok) throw new Error('sign-up failed');
    return { handle, accountId: r.accountId };
  };
  const press = async (session: Session, extra: Record<string, unknown> = {}) => {
    const clientRef = (extra.clientRef as string) ?? randomUUID();
    const res = await POST({
      request: new Request('http://x/api/crisis/tickets', { method: 'POST', body: JSON.stringify({ source: 'help', hint: 'not_safe', consented: true, ...extra, clientRef }) }),
      locals: { session }, getClientAddress: () => '127.0.0.1'
    } as never);
    const rows = (await cl.query(`SELECT id, raised_by, status FROM clinical.crisis_tickets WHERE client_ref = $1`, [clientRef])).rows;
    return { status: res.status, body: await res.json(), rows, ref: clientRef };
  };
  const ask = async (session: Session, ref: unknown) => {
    const res = await STATUS({ request: new Request('http://x/s', { method: 'POST', body: JSON.stringify({ ref }) }), locals: { session } } as never);
    return { status: res.status, body: await res.json() };
  };
  const state = async (s: Session, ref: string) => (await ask(s, ref)).body.state;
  const alert = (ticketId: string, step: string, status = 'sent') => cl.query(
    `INSERT INTO clinical.alert_outbox (ticket_id, round, recipient, step, slot, status) VALUES ($1, 0, $2, $3, 0, $4)`, [ticketId, randomUUID(), step, status]);

  // ---- N20 ----
  it('switch off, "send it, but I\'m not him": one top-tier request with no name, and no consent recorded as his', async () => {
    const a = await man(false);
    const r = await press(a, { notHim: true });
    expect(r.status).toBe(200);
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]).toMatchObject({ raised_by: null, status: 'broadcast' });
    expect(r.body).toMatchObject({ ok: true, named: false, line: 'sentNoReply' });
    expect(r.body).not.toHaveProperty('ticketId');
    expect((await op.query(`SELECT count(*)::int n FROM operational.consent_records WHERE account_id = $1 AND purpose = 'crisis_request_once'`, [a.accountId])).rows[0].n).toBe(0);
    expect((await owner.query(`SELECT count(*)::int n FROM audit.log WHERE actor = $1 AND meta->>'ticketId' = $2`, [a.accountId, r.rows[0].id])).rows[0].n).toBe(0);
  });

  it('switch on: it went at once as his; "that\'s not me" takes the name off the same request, once and for all', async () => {
    const a = await man(true);
    const first = await press(a);
    expect(first.rows[0].raised_by).toBe(a.accountId);
    expect(await care.ownThreads(a.accountId)).toHaveLength(1);
    const r = await press(a, { clientRef: first.ref, notHim: true });
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]).toMatchObject({ id: first.rows[0].id, raised_by: null, status: 'broadcast' }); // still waiting for a person, still top
    expect(r.body).toMatchObject({ named: false, line: 'sentNoReply' });
    expect(await care.ownThreads(a.accountId)).toEqual([]);
    // a late copy of the first press never puts the name back
    const late = await press(a, { clientRef: first.ref });
    expect(late.rows[0].raised_by).toBeNull();
    expect(late.body).not.toHaveProperty('ticketId');
  });

  it('taking the name off answers whether it came off, and the log says that it did, once, without a name', async () => {
    const { takeNameOff } = await import('../../src/lib/server/triage'), a = await man(true), first = await press(a), ticketId = first.rows[0].id as string, said = async () => (await owner.query(`SELECT actor, meta FROM audit.log WHERE event_type = 'ticket.name_removed' AND meta->>'ticketId' = $1`, [ticketId])).rows;
    expect([await takeNameOff(first.ref, randomUUID()), (await said()).length]).toEqual([false, 0]); expect(await takeNameOff(first.ref, a.accountId)).toBe(true); expect(await said()).toEqual([{ actor: 'anonymous', meta: { ticketId } }]); expect([await takeNameOff(first.ref, a.accountId), (await said()).length], 'nothing left to take off').toEqual([false, 1]);
  });
  it('another man cannot take the name off his request', async () => {
    const a = await man(true), b = await man(true);
    const first = await press(a);
    await press(b, { clientRef: first.ref, notHim: true });
    await press(null, { clientRef: first.ref, notHim: true });
    expect((await press(a, { clientRef: first.ref })).rows[0].raised_by).toBe(a.accountId);
  });

  it('once messages are in the thread the name stays, and the answer says so', async () => {
    const a = await man(true);
    const first = await press(a);
    expect((await care.postCareMessage({ ticketId: first.rows[0].id, senderId: a.accountId, text: 'synthetic words' })).ok).toBe(true);
    const r = await press(a, { clientRef: first.ref, notHim: true });
    expect(r.rows[0].raised_by).toBe(a.accountId);
    expect(r.body).toMatchObject({ named: true, line: 'sentOnly' });
  });

  // ---- N21 ----
  it('waiting: sent and no more, also when the alert is still pending, went only to an admin, or was a pretend one', async () => {
    const a = await man(true);
    const r = await press(a), t = r.rows[0].id;
    process.env.ALERT_SENDER = 'push';
    expect(await state(a, r.ref)).toBe('waiting');
    await alert(t, 'push', 'pending');
    await alert(t, 'escalate');
    expect(await state(a, r.ref)).toBe('waiting');
    await alert(t, 'backup');
    for (const pretend of ['fake', 'none']) { process.env.ALERT_SENDER = pretend; expect(await state(a, r.ref)).toBe('waiting'); }
    process.env.ALERT_SENDER = 'push';
    expect(await state(a, r.ref)).toBe('alerted');
  });

  it('taken only while a claim is live; back in the queue, nobody has it; closed says closed', async () => {
    const a = await man(true);
    const r = await press(a), t = r.rows[0].id;
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'claimed', claimed_by = $2, claimed_at = now(), lease_until = now() + interval '5 minutes' WHERE id = $1`, [t, randomUUID()]);
    expect(await state(a, r.ref)).toBe('taken');
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t]);
    expect(await state(a, r.ref)).toBe('nobody_yet');
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'fallback', claimed_by = NULL WHERE id = $1`, [t]);
    expect(await state(a, r.ref)).toBe('nobody_yet');
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [t]);
    expect(await state(a, r.ref)).toBe('closed');
  });

  it('only his own request: another man, nobody signed in, an unknown or bad reference learn nothing', async () => {
    const a = await man(true), b = await man(true);
    const r = await press(a);
    expect(await ask(b, r.ref)).toEqual(await ask(b, randomUUID()));
    expect((await ask(b, r.ref)).status).toBe(404);
    expect((await ask(null, r.ref)).status).toBe(401);
    expect((await ask(a, 'not-a-uuid')).status).toBe(400);
    expect(Object.keys((await ask(a, r.ref)).body).sort()).toEqual(['helpUrl', 'ok', 'state']); // no id, no name, no time
  });
});
