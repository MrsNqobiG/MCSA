import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomUUID as id } from 'node:crypto';
import alerting from '../../config/alerting.v0.json';

/**
 * L778 — Care messages, the gaps mutation testing found (Tier 1, real database): who has a thread and who may write at the
 * edges, one tap is one message even when two arrive together, and what is said when a claim ends mid-reply.
 * Only two things are stood in for: the phone alert, and a hook that runs just before the claim is renewed.
 */
const h = vi.hoisted(() => ({ push: vi.fn(async (..._a: unknown[]): Promise<unknown> => undefined), before: null as null | (() => Promise<unknown>) }));
vi.mock('../../src/lib/server/staff-push', async (o) => ({ ...(await o<object>()), pushTo: h.push }));
vi.mock('../../src/lib/server/triage', async (o) => {
  const real = await o<typeof import('../../src/lib/server/triage')>();
  return { ...real, recordProgress: async (...a: Parameters<typeof real.recordProgress>) => { const b = h.before; h.before = null; await b?.(); return real.recordProgress(...a); } };
});
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 care-edges SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('care messages at the edges (Tier 1)', () => {
  let care: typeof import('../../src/lib/server/care'), log: typeof import('../../src/lib/server/log').log, cl: pg.Pool, au: pg.Pool;
  beforeAll(async () => {
    care = await import('../../src/lib/server/care'); ({ log } = await import('../../src/lib/server/log'));
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL }); au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await Promise.all([cl.end(), au.end()]); };
  });
  afterEach(() => { h.before = null; h.push.mockReset(); h.push.mockResolvedValue(undefined); vi.useRealTimers(); vi.restoreAllMocks(); });

  type Opts = { he?: string | null; ex?: string | null; status?: string; lease?: Date | null; meta?: object | null };
  async function ticket({ he = id(), ex = null, status = ex ? 'claimed' : 'broadcast', lease = null, meta = { source: 'help', tier: 1, hint: 'not_safe' } }: Opts = {}) {
    const t = id();
    await cl.query(`INSERT INTO clinical.crisis_tickets (id, raised_by, source, severity_tier, status, claimed_by, claimed_at, lease_until)
      VALUES ($1, $2, 'help', 1, $3, $4, CASE WHEN $4::uuid IS NULL THEN NULL ELSE now() END, $5)`, [t, he, status, ex, lease]);
    if (meta) await cl.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'created', $2)`, [t, JSON.stringify(meta)]);
    return t;
  }
  const events = async (t: string, kind: string) => (await cl.query('SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = $2', [t, kind])).rows.length;
  const count = async (t: string) => (await cl.query('SELECT 1 FROM clinical.care_messages WHERE ticket_id = $1', [t])).rows.length;
  const audit = async (who: string, type: string) => (await au.query('SELECT meta FROM audit.log WHERE actor = $1 AND event_type = $2', [who, type])).rows.map((r) => r.meta);
  const post = (ticketId: string, senderId: string, text: unknown, clientRef?: string) => care.postCareMessage({ ticketId, senderId, text: text as string, clientRef });

  it('an id with something before or after it is no request at all, and never a fault', async () => {
    const he = id(), t = await ticket({ he });
    for (const bad of [`x${t}`, `${t}x`]) {
      expect(await post(bad, he, 'synthetic')).toEqual({ ok: false, reason: 'no_thread' });
      expect(await care.ownThreads(bad)).toEqual([]);
    }
  });

  it('a request that did not come from Help, or has no record of how it began, has no messages', async () => {
    for (const meta of [{ source: 'post', tier: 1, hint: 'not_safe' }, { tier: 1 }, null]) {
      const he = id(), t = await ticket({ he, meta });
      expect(await post(t, he, 'synthetic')).toEqual({ ok: false, reason: 'no_thread' });
    }
  });

  it('nothing written, or no reason given: refused by name', async () => {
    const he = id(), t = await ticket({ he });
    for (const none of [undefined, null]) {
      expect(await post(t, he, none)).toEqual({ ok: false, reason: 'empty' });
      expect(await care.readCareThread({ ticketId: t, readerId: he, reason: none as unknown as string })).toEqual({ ok: false, reason: 'reason_required' });
    }
    expect(await count(t)).toBe(0);
  });

  it('a claim is live only while the request is claimed and the time has not run out', async () => {
    const ex = id(), done = await ticket({ ex, status: 'closed' });
    expect(await post(done, ex, 'synthetic')).toEqual({ ok: false, reason: 'not_participant' });
    expect(await care.readCareThread({ ticketId: done, readerId: ex, reason: 'synthetic' })).toEqual({ ok: false, reason: 'not_participant' });
    const lease = new Date(Date.now() + 60_000), t = await ticket({ ex, lease });
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(lease.getTime() - 1); expect(await care.careHeldBy(t, ex)).not.toBeNull();
    vi.setSystemTime(lease); expect(await care.careHeldBy(t, ex), 'the very moment it ends').toBeNull();
  });

  it('only the man\'s own request with messages, and only its live holder, counts as held', async () => {
    const he = id(), ex = id(), t = await ticket({ he, ex });
    expect((await care.careHeldBy(t, ex))?.since).toBeInstanceOf(Date);
    for (const who of [he, id()]) expect(await care.careHeldBy(t, who)).toBeNull();
    expect(await care.careHeldBy(await ticket({ he: null, ex }), ex), 'a request without a name').toBeNull();
    expect(await care.careHeldBy(id(), ex), 'no such request').toBeNull();
  });

  it('closing twice is one closing, and it is in the audit log once with the request it belongs to', async () => {
    const he = id(), t = await ticket({ he });
    for (let i = 0; i < 2; i++) expect(await care.closeThread(t, he)).toBe(true);
    expect(await events(t, 'thread_closed')).toBe(1);
    expect(await audit(he, 'clinical.care_closed')).toEqual([{ ticketId: t }]);
  });

  it('a message on open messages opens nothing again; a ref that is not one never makes two messages one', async () => {
    const he = id(), t = await ticket({ he });
    for (let i = 0; i < 2; i++) expect((await post(t, he, 'the same words', 'not-a-ref')).ok).toBe(true);
    expect(await count(t)).toBe(2);
    expect(await events(t, 'thread_reopened')).toBe(0);
  });

  it('a reply sent again is the first one: his claim is not renewed again, and it is still "sent" after the man closed', async () => {
    const he = id(), ex = id(), t = await ticket({ he, ex }), ref = id();
    const first = await post(t, ex, 'synthetic reply', ref);
    expect(first).toMatchObject({ ok: true });
    expect(await post(t, ex, 'synthetic reply', ref)).toEqual(first);
    expect(await events(t, 'progress')).toBe(1);
    await care.closeThread(t, he);
    expect(await post(t, ex, 'synthetic reply', ref)).toEqual(first);
    expect(await post(t, ex, 'something new', id())).toEqual({ ok: false, reason: 'closed' });
    expect(await count(t)).toBe(1);
  });

  it('two of the same reply arrive together: one message, and both are told it was sent', async () => {
    const ex = id(), t = await ticket({ ex }), ref = id();
    let first: unknown;
    h.before = async () => { first = await post(t, ex, 'synthetic reply', ref); }; // the other one lands after this one looked
    const second = await post(t, ex, 'synthetic reply', ref);
    expect(first).toMatchObject({ ok: true, messageId: expect.any(String) });
    expect(second).toEqual(first);
    expect(await count(t)).toBe(1);
    expect(await audit(ex, 'clinical.care_posted')).toHaveLength(1);
  });

  it('the claim goes to someone else while he writes: nothing is saved, and he is told it is not his', async () => {
    const ex = id(), t = await ticket({ ex });
    h.before = () => cl.query('UPDATE clinical.crisis_tickets SET claimed_by = $2 WHERE id = $1', [t, id()]);
    expect(await post(t, ex, 'synthetic')).toEqual({ ok: false, reason: 'not_participant' });
    expect(await count(t)).toBe(0);
  });

  it('the man writes: the live holder\'s phone is told, with the fixed line only; a holder whose time ran out is not', async () => {
    const he = id(), ex = id(), t = await ticket({ he, ex });
    await post(t, he, 'synthetic words');
    expect(h.push.mock.calls).toEqual([[ex, alerting.replyText, 'reply']]);
    h.push.mockClear();
    await post(await ticket({ he, ex, lease: new Date(Date.now() - 1000) }), he, 'synthetic');
    expect(h.push).not.toHaveBeenCalled();
  });

  it('the alert fails: his message is still sent, and the failure is logged by name only', async () => {
    const he = id(), t = await ticket({ he, ex: id() }), warn = vi.spyOn(log, 'warn').mockImplementation(() => {});
    h.push.mockRejectedValue(new Error('push down'));
    expect((await post(t, he, 'synthetic words')).ok).toBe(true);
    expect(warn.mock.calls).toEqual([['care_reply_alert_failed']]);
  });

  it('a very long reason is kept to 200 characters in the audit log', async () => {
    const he = id(), t = await ticket({ he });
    expect((await care.readCareThread({ ticketId: t, readerId: he, reason: 'r'.repeat(500) })).ok).toBe(true);
    expect((await audit(he, 'clinical.care_read'))[0].reason).toBe('r'.repeat(200));
  });
});
