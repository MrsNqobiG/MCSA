import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * #44 / A1-13 — the care thread (Tier 1, test-first). A thread opens only for HIS OWN consented "I'm not safe" (a
 * Tier-1 help ticket, hint not_safe, raised_by him); the LIVE claiming expert (claimed_by, lease reused) reads and
 * answers it. Staff never initiate (F-008). The server contract:
 *  - the man posts and reads his own thread; his message is stored sealed (ciphertext, no plaintext);
 *  - only the expert HOLDING the live claim may read or post; a lapsed claim is refused; a backup who claims may;
 *  - an expert's reply renews his lease (ST5 progress), so the man is not handed on mid-conversation;
 *  - a read needs a reason and writes exactly one audit event with the reason and ids, no message text; a post writes
 *    exactly one ids-only audit event; a refused read or post writes none;
 *  - no thread for an anonymous ticket, for "someone else is in danger", for a non-Tier-1 ticket, or a malformed id;
 *  - a body over the limit is refused, never cut; an empty one is refused; a repeated clientRef is one message;
 *  - no message body ever reaches the audit log or the ticket-event trail.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 care-thread SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('care thread — server contract (Tier 1)', () => {
  let care: typeof import('../../src/lib/server/care');
  let cl: pg.Pool, au: pg.Pool;

  const id = () => randomUUID();
  /** A ticket straight into the clinical store, with its 'created' event as triage writes it (source, tier, hint). */
  async function ticket(opts: { raisedBy: string | null; tier?: number | null; hint?: string; claimedBy?: string | null; leaseUntil?: Date | null }) {
    const t = id();
    const tier = opts.tier === undefined ? 1 : opts.tier;
    await cl.query(
      `INSERT INTO clinical.crisis_tickets (id, raised_by, source, severity_tier, status, claimed_by, claimed_at, lease_until)
       VALUES ($1, $2, 'help', $3, $4, $5, CASE WHEN $5::uuid IS NULL THEN NULL ELSE now() END, $6)`,
      [t, opts.raisedBy, tier, opts.claimedBy ? 'claimed' : 'broadcast', opts.claimedBy ?? null, opts.leaseUntil ?? null]);
    await cl.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'created', $2)`,
      [t, JSON.stringify({ source: 'help', tier, hint: opts.hint ?? 'not_safe' })]);
    return t;
  }
  const rowsOf = async (t: string) =>
    (await cl.query(`SELECT sender_role, body_enc FROM clinical.care_messages WHERE ticket_id = $1 ORDER BY created_at, id`, [t])).rows;
  const auditFor = async (actor: string) =>
    (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 ORDER BY id`, [actor])).rows;

  beforeAll(async () => {
    care = await import('../../src/lib/server/care');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await Promise.all([cl.end(), au.end()]); };
  });

  it('the man posts to his own thread; the body is stored sealed; one ids-only audit event', async () => {
    const he = id();
    const t = await ticket({ raisedBy: he });
    const r = await care.postCareMessage({ ticketId: t, senderId: he, text: 'I took the pills back out of the bin.' });
    expect(r.ok).toBe(true);
    const rows = await rowsOf(t);
    expect(rows).toHaveLength(1);
    expect(rows[0].sender_role).toBe('member');
    const raw = Buffer.from(rows[0].body_enc).toString('latin1');
    expect(raw).not.toContain('pills');
    expect(raw.startsWith('MCS2')).toBe(true);
    const ev = (await auditFor(he)).filter((e) => e.event_type === 'clinical.care_posted');
    expect(ev).toHaveLength(1);
    expect(ev[0].meta).toMatchObject({ ticketId: t, role: 'member' });
    expect(JSON.stringify(ev[0].meta)).not.toContain('pills');
  });

  it('the man reads his own thread: both sides, in order', async () => {
    const he = id(), ex = id();
    const t = await ticket({ raisedBy: he, claimedBy: ex });
    await care.postCareMessage({ ticketId: t, senderId: he, text: 'one' });
    await care.postCareMessage({ ticketId: t, senderId: ex, text: 'two' });
    const r = await care.readCareThread({ ticketId: t, readerId: he, reason: 'my own thread' });
    expect(r.ok && r.messages.map((m) => [m.role, m.text])).toEqual([['member', 'one'], ['expert', 'two']]);
  });

  it('the live claiming expert reads: his words, one audit event carrying the reason and ids, no text', async () => {
    const he = id(), ex = id();
    const t = await ticket({ raisedBy: he, claimedBy: ex });
    await care.postCareMessage({ ticketId: t, senderId: he, text: 'bad night, mfethu' });
    const r = await care.readCareThread({ ticketId: t, readerId: ex, reason: 'on-call, claimed this ticket' });
    expect(r.ok && r.messages.map((m) => m.text)).toEqual(['bad night, mfethu']);
    const reads = (await auditFor(ex)).filter((e) => e.event_type === 'clinical.care_read');
    expect(reads).toHaveLength(1);
    expect(reads[0].meta).toMatchObject({ ticketId: t, role: 'expert', count: 1, reason: 'on-call, claimed this ticket' });
    expect(JSON.stringify(reads[0].meta)).not.toContain('bad night');
  });

  it('a read with no reason is refused and writes no audit event', async () => {
    const he = id(), ex = id();
    const t = await ticket({ raisedBy: he, claimedBy: ex });
    for (const reason of ['', '   ']) expect(await care.readCareThread({ ticketId: t, readerId: ex, reason })).toEqual({ ok: false, reason: 'reason_required' });
    expect(await auditFor(ex)).toHaveLength(0);
  });

  it('the expert answers; his reply renews his lease (progress), so the man is not handed on mid-conversation', async () => {
    const he = id(), ex = id();
    const t = await ticket({ raisedBy: he, claimedBy: ex, leaseUntil: new Date(Date.now() + 60_000) });
    const before = (await cl.query(`SELECT lease_until FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0].lease_until;
    expect((await care.postCareMessage({ ticketId: t, senderId: ex, text: "I'm here. Are you safe right now?" })).ok).toBe(true);
    expect((await rowsOf(t))[0].sender_role).toBe('expert');
    const after = (await cl.query(`SELECT lease_until FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0].lease_until;
    expect(new Date(after).getTime()).toBeGreaterThan(new Date(before).getTime());
    const progress = (await cl.query(`SELECT meta FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'progress'`, [t])).rows;
    expect(progress.map((p) => p.meta.kind)).toEqual(['still_with_him']);
  });

  it('an expert who does not hold the claim is refused, with no content and no audit', async () => {
    const he = id(), ex = id(), other = id();
    const t = await ticket({ raisedBy: he, claimedBy: ex });
    await care.postCareMessage({ ticketId: t, senderId: he, text: 'secret words' });
    expect((await care.postCareMessage({ ticketId: t, senderId: other, text: 'butting in' })).ok).toBe(false);
    const read = await care.readCareThread({ ticketId: t, readerId: other, reason: 'curious' });
    expect(read.ok).toBe(false);
    expect(JSON.stringify(read)).not.toContain('secret words');
    expect(await auditFor(other)).toHaveLength(0);
  });

  it('a lapsed claim is refused; a backup who then claims may read (claimed_by is read live)', async () => {
    const he = id(), gone = id(), backup = id();
    const t = await ticket({ raisedBy: he, claimedBy: gone, leaseUntil: new Date(Date.now() - 60_000) });
    await care.postCareMessage({ ticketId: t, senderId: he, text: 'still here' });
    expect((await care.readCareThread({ ticketId: t, readerId: gone, reason: 'lapsed' })).ok).toBe(false);
    expect((await care.postCareMessage({ ticketId: t, senderId: gone, text: 'late' })).ok).toBe(false);
    await cl.query(`UPDATE clinical.crisis_tickets SET claimed_by = $2, lease_until = now() + interval '10 min' WHERE id = $1`, [t, backup]);
    const read = await care.readCareThread({ ticketId: t, readerId: backup, reason: 'backup picked it up' });
    expect(read.ok && read.messages.map((m) => m.text)).toEqual(['still here']);
  });

  it('no thread for an anonymous ticket, "someone else is in danger", a non-Tier-1 ticket, or a malformed id', async () => {
    const he = id();
    const anon = await ticket({ raisedBy: null });
    expect(await care.postCareMessage({ ticketId: anon, senderId: id(), text: 'hello?' })).toEqual({ ok: false, reason: 'no_thread' });
    const other = await ticket({ raisedBy: he, hint: 'other_danger' });
    expect(await care.postCareMessage({ ticketId: other, senderId: he, text: 'my brother' })).toEqual({ ok: false, reason: 'no_thread' });
    const tier2 = await ticket({ raisedBy: he, tier: 2 });
    expect(await care.postCareMessage({ ticketId: tier2, senderId: he, text: 'hi' })).toEqual({ ok: false, reason: 'no_thread' });
    expect(await care.postCareMessage({ ticketId: 'not-a-uuid', senderId: he, text: 'hi' })).toEqual({ ok: false, reason: 'no_thread' });
    expect(await care.readCareThread({ ticketId: 'not-a-uuid', readerId: he, reason: 'x' })).toEqual({ ok: false, reason: 'no_thread' });
    for (const t of [anon, other, tier2]) expect(await rowsOf(t)).toHaveLength(0);
  });

  it('an empty body is refused; a body over the limit is refused, never cut, and nothing is stored', async () => {
    const he = id();
    const t = await ticket({ raisedBy: he });
    expect(await care.postCareMessage({ ticketId: t, senderId: he, text: '   ' })).toEqual({ ok: false, reason: 'empty' });
    expect(await care.postCareMessage({ ticketId: t, senderId: he, text: 'x'.repeat(2001) })).toEqual({ ok: false, reason: 'too_long' });
    expect((await care.postCareMessage({ ticketId: t, senderId: he, text: 'y'.repeat(2000) })).ok).toBe(true);
    expect(await rowsOf(t)).toHaveLength(1);
  });

  it('the same clientRef twice is one message', async () => {
    const he = id();
    const t = await ticket({ raisedBy: he });
    const ref = id();
    const a = await care.postCareMessage({ ticketId: t, senderId: he, text: 'once', clientRef: ref });
    const b = await care.postCareMessage({ ticketId: t, senderId: he, text: 'once', clientRef: ref });
    expect(a.ok && b.ok && a.messageId === b.messageId).toBe(true);
    expect(await rowsOf(t)).toHaveLength(1);
  });

  it('no message body ever reaches the ticket-event trail', async () => {
    const he = id(), ex = id();
    const t = await ticket({ raisedBy: he, claimedBy: ex });
    await care.postCareMessage({ ticketId: t, senderId: he, text: 'uniquewordxyzzy' });
    await care.postCareMessage({ ticketId: t, senderId: ex, text: 'uniquewordplugh' });
    const ev = (await cl.query(`SELECT meta FROM clinical.ticket_events WHERE ticket_id = $1`, [t])).rows;
    expect(JSON.stringify(ev)).not.toMatch(/uniquewordxyzzy|uniquewordplugh/);
  });

  // M21 (operator, 19 Oct): the man's page and the expert's page use these.
  it('his own list: his "I\'m not safe" requests only, newest first; never another man\'s, never one with no thread', async () => {
    const he = id();
    const first = await ticket({ raisedBy: he });
    await cl.query(`UPDATE clinical.crisis_tickets SET created_at = now() - interval '1 day' WHERE id = $1`, [first]);
    const second = await ticket({ raisedBy: he });
    await ticket({ raisedBy: he, hint: 'other_danger' });
    await ticket({ raisedBy: he, tier: 2 });
    await ticket({ raisedBy: id() });
    expect((await care.ownThreads(he)).map((t) => t.id)).toEqual([second, first]);
    expect(await care.ownThreads('not-an-id')).toEqual([]);
  });

  it('he closes it: the expert can no longer write, his request still waits for the team; writing again opens it again', async () => {
    const he = id(), ex = id();
    const t = await ticket({ raisedBy: he, claimedBy: ex, leaseUntil: new Date(Date.now() + 600_000) });
    expect(await care.closeThread(t, id()), 'only he can close it').toBe(false);
    expect(await care.closeThread(t, ex), 'never the expert').toBe(false);
    expect(await care.closeThread(t, he)).toBe(true);
    expect((await care.ownThreads(he))[0].closed).toBe(true);
    expect(await care.postCareMessage({ ticketId: t, senderId: ex, text: 'hello?' })).toEqual({ ok: false, reason: 'closed' });
    expect((await cl.query(`SELECT status FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0].status, 'closing messages never closes the request').toBe('claimed');
    expect((await care.postCareMessage({ ticketId: t, senderId: he, text: 'I am back' })).ok).toBe(true);
    expect((await care.ownThreads(he))[0].closed).toBe(false);
    expect((await care.postCareMessage({ ticketId: t, senderId: ex, text: 'good to hear from you' })).ok).toBe(true);
  });

  it('his message tells the professional who holds the request, with a line that says nothing about him; nobody else', async () => {
    const he = id(), ex = id(), told: [string, string][] = [];
    const tell = async (who: string, line: string) => { told.push([who, line]); return true; };
    const t = await ticket({ raisedBy: he, claimedBy: ex, leaseUntil: new Date(Date.now() + 600_000) });
    await care.postCareMessage({ ticketId: t, senderId: he, text: 'are you there' }, tell);
    expect(told.map((x) => x[0])).toEqual([ex]);
    expect(told[0][1]).not.toMatch(/there|crisis|safe|help/i);
    await care.postCareMessage({ ticketId: t, senderId: ex, text: 'yes' }, tell);
    const waiting = await ticket({ raisedBy: he }); // nobody holds it: the alert ladder is already running for it
    await care.postCareMessage({ ticketId: waiting, senderId: he, text: 'anyone' }, tell);
    expect(told).toHaveLength(1);
    const broken = await care.postCareMessage({ ticketId: t, senderId: he, text: 'still here' }, async () => { throw new Error('push service down'); });
    expect(broken.ok, 'a failed alert never loses his message').toBe(true);
  });
});
