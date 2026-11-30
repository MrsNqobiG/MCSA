import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs';

/**
 * L399 (operator 30 Nov via the supervisor: "do both"). When the SIGN-IN LOOKUP ITSELF fails (a database hiccup in the
 * hook, not "signed out"), a consented help request is raised ANONYMOUSLY AT ONCE, so help is never blocked; the lookup
 * is retried in the background, and if it recovers and his Crisis-features consent stands, the ticket is LINKED to him.
 * Never linked without that consent; a man who really is signed out stays anonymous; a request with no lookup fault is
 * answered exactly as before (401 signed_out). Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 ticket-lookup-glitch SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a sign-in lookup fault never blocks a help request (L399, Tier 1)', () => {
  let tickets: typeof import('../../src/routes/api/crisis/tickets/+server');
  let link: typeof import('../../src/lib/server/ticket-link');
  let id: typeof import('../../src/lib/server/identity');
  let cl: pg.Pool, au: pg.Pool;
  beforeAll(async () => {
    tickets = await import('../../src/routes/api/crisis/tickets/+server');
    link = await import('../../src/lib/server/ticket-link');
    id = await import('../../src/lib/server/identity');
    link._setLinkSchedule([0, 0.2, 0.4]);
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await cl.end(); await au.end(); };
  });
  const member = async (crisis: boolean) => {
    const r = await id.signUp({ handle: 'LG_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, crisis, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return r as { accountId: string; sessionId: string };
  };
  const post = (body: Record<string, unknown>, cookie: string | undefined, lookupFailed: boolean) => (tickets.POST as unknown as (e: unknown) => Promise<Response>)({
    request: new Request('https://localhost/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    locals: { session: null, ...(lookupFailed ? { sessionLookupFailed: true } : {}) },
    cookies: { get: (n: string) => (n === 'mcsa_session' ? cookie : undefined) },
    getClientAddress: () => '127.0.0.1'
  });
  const raisedBy = async (ticketId: string) => (await cl.query(`SELECT raised_by FROM clinical.crisis_tickets WHERE id = $1`, [ticketId])).rows[0]?.raised_by ?? null;
  const events = async (ticketId: string) => (await au.query(`SELECT event_type, meta FROM audit.log WHERE meta->>'ticketId' = $1 ORDER BY id`, [ticketId])).rows;

  it('a consented request during a lookup fault: raised at once, anonymous; linked to him once the lookup recovers', async () => {
    const me = await member(true);
    const r = await post({ source: 'help', hint: 'not_safe', clientRef: randomUUID(), consented: true }, me.sessionId, true);
    expect(r.status, 'help goes through at once').toBe(200);
    const body = await r.json();
    expect(body).toMatchObject({ ok: true, identity: 'pending', helpUrl: '/help' });
    await expect.poll(() => raisedBy(body.ticketId), { timeout: 5000 }).toBe(me.accountId);
    expect((await events(body.ticketId)).map((e) => e.event_type)).toContain('ticket.linked_late');
  });

  it('never linked without his Crisis-features consent: it stays anonymous, and the audit says why', async () => {
    const me = await member(false);
    const r = await post({ source: 'help', hint: 'not_safe', clientRef: randomUUID(), consented: true }, me.sessionId, true);
    expect(r.status).toBe(200);
    const { ticketId } = await r.json();
    await expect.poll(async () => (await events(ticketId)).find((e) => e.event_type === 'ticket.link_abandoned')?.meta.reason, { timeout: 5000 }).toBe('consent_required');
    expect(await raisedBy(ticketId)).toBeNull();
  });

  it('a session that really has ended: anonymous, abandoned as signed_out', async () => {
    const r = await post({ source: 'help', hint: 'not_safe', clientRef: randomUUID(), consented: true }, 'no-such-session-' + randomUUID(), true);
    expect(r.status).toBe(200);
    const { ticketId } = await r.json();
    await expect.poll(async () => (await events(ticketId)).find((e) => e.event_type === 'ticket.link_abandoned')?.meta.reason, { timeout: 5000 }).toBe('signed_out');
    expect(await raisedBy(ticketId)).toBeNull();
  });

  it('with NO lookup fault, a consented request with no session is answered as before (401 signed_out: the phone keeps it)', async () => {
    const r = await post({ source: 'help', hint: 'not_safe', clientRef: randomUUID(), consented: true }, undefined, false);
    expect(r.status).toBe(401);
    expect(await r.json()).toMatchObject({ reason: 'signed_out' });
  });

  it('the hook marks a lookup FAULT (only when a session cookie was sent), never a plain signed-out request', () => {
    const src = fs.readFileSync('src/hooks.server.ts', 'utf8');
    expect(src).toMatch(/catch \{\s*event\.locals\.session = null;[^}]*event\.locals\.sessionLookupFailed = Boolean\(event\.cookies\.get\('mcsa_session'\)\);/);
  });
});
