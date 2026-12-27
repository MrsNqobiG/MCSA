import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * One tap, saved whole or not at all (found by the helper session, L847): when a step of it fails he is told so, and his second press does
 * everything. The database itself refuses the step here, for one request only, so the test does not depend on how the code asks.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 half-saved SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('one tap, saved whole or not at all', () => {
  let owner: pg.Client, care: typeof import('../../src/lib/server/care'), triage: typeof import('../../src/lib/server/triage');
  const count = async (sql: string, v: unknown[]) => (await owner.query(sql, v)).rowCount;
  const kinds = async (t: string) => (await owner.query('SELECT kind FROM clinical.ticket_events WHERE ticket_id = $1 ORDER BY at, id', [t])).rows.map((r) => r.kind as string);
  /** while `run` runs, the database refuses this event on this request */
  async function refusing<T>(kind: string, ticket: string, run: () => Promise<T>): Promise<T | 'error'> {
    const n = 't_' + randomUUID().replaceAll('-', '');
    await owner.query(`CREATE FUNCTION clinical.${n}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'refused by the test'; END $$`);
    await owner.query(`CREATE TRIGGER ${n} BEFORE INSERT ON clinical.ticket_events FOR EACH ROW WHEN (NEW.kind = '${kind}' AND NEW.ticket_id = '${ticket}') EXECUTE FUNCTION clinical.${n}()`);
    try { return await run().catch(() => 'error' as const); } finally { await owner.query(`DROP TRIGGER ${n} ON clinical.ticket_events; DROP FUNCTION clinical.${n}()`); }
  }
  /** a conversation he has ended, held by `pro` */
  async function ended(status: 'claimed' | 'closed' = 'claimed') {
    const he = randomUUID(), pro = randomUUID(), t = randomUUID(), ref = randomUUID(), told: string[] = [];
    await owner.query(`INSERT INTO clinical.crisis_tickets (id, raised_by, source, severity_tier, status, claimed_by, claimed_at, lease_until) VALUES ($1, $2, 'help', 1, 'claimed', $3, now(), now() + interval '1 hour')`, [t, he, pro]);
    await owner.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'created', '{"source":"help","tier":1,"hint":"not_safe"}')`, [t]);
    expect(await care.closeThread(t, he)).toBe(true);
    if (status === 'closed') await owner.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [t]);
    const say = (text = 'Are you there?', r = ref) => care.postCareMessage({ ticketId: t, senderId: he, text, clientRef: r }, async (who) => told.push(who));
    return { he, pro, t, told, say, messages: () => count('SELECT 1 FROM clinical.care_messages WHERE ticket_id = $1', [t]) };
  }

  beforeAll(async () => {
    [care, triage] = [await import('../../src/lib/server/care'), await import('../../src/lib/server/triage')];
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.end(); };
  });

  it('his message in a conversation he had ended: the reopening fails, so nothing is kept, and his second press does all of it', async () => {
    const c = await ended();
    expect(await refusing('thread_reopened', c.t, () => c.say())).toBe('error');
    expect.soft(await c.messages(), 'he is told it did not go, and it did not').toBe(0); expect(c.told).toEqual([]);
    expect(await c.say()).toMatchObject({ ok: true });
    expect.soft(c.told, 'the professional is told').toEqual([c.pro]); expect.soft((await care.ownThreads(c.he))[0].closed).toBe(false); expect(await c.messages()).toBe(1);
  });

  it('his message on a request the team had closed: the reopening fails, and his second press opens it and alerts the team', async () => {
    const c = await ended('closed');
    expect(await refusing('reopened', c.t, () => c.say())).toBe('error'); expect.soft(await c.messages()).toBe(0);
    expect(await c.say()).toMatchObject({ ok: true });
    expect.soft((await owner.query('SELECT status, alert_round FROM clinical.crisis_tickets WHERE id = $1', [c.t])).rows[0]).toEqual({ status: 'broadcast', alert_round: 1 });
    expect.soft(await kinds(c.t)).toEqual(expect.arrayContaining(['reopened', 'broadcast', 'thread_reopened'])); expect(await c.messages()).toBe(1);
  });

  it('the check: two presses at once are one message, one reopening, one word to the professional', async () => {
    const c = await ended(), got = await Promise.all([c.say(), c.say()]);
    expect(got.every((g) => g.ok)).toBe(true); expect(new Set(got.map((g) => (g as { messageId: string }).messageId)).size).toBe(1);
    expect(await c.messages()).toBe(1); expect(c.told).toEqual([c.pro]); expect((await kinds(c.t)).filter((k) => k === 'thread_reopened')).toHaveLength(1);
  });

  it('the check: he ends it while his message waits for its turn: the message comes last, so the conversation is open', async () => {
    const c = await ended(), hold = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await hold.connect();
    try {
      await hold.query('BEGIN'); await hold.query('SELECT 1 FROM clinical.crisis_tickets WHERE id = $1 FOR UPDATE', [c.t]);
      const going = c.say(); await new Promise((ok) => setTimeout(ok, 300));
      await hold.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, at) VALUES ($1, 'thread_closed', clock_timestamp())`, [c.t]); await hold.query('COMMIT');
      expect(await going).toMatchObject({ ok: true });
    } finally { await hold.end(); }
    expect((await care.ownThreads(c.he))[0].closed).toBe(false);
    expect(await count(`SELECT 1 FROM clinical.care_messages m WHERE m.ticket_id = $1 AND m.created_at >= (SELECT max(at) FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'thread_closed')`, [c.t]), 'newer than the ending').toBe(1);
  });

  it('his message waits behind the team closing his request: the log says closed, then opened again', async () => {
    const c = await ended(), hold = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await hold.connect();
    try {
      await hold.query('BEGIN'); await hold.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [c.t]);
      const going = c.say(); await new Promise((ok) => setTimeout(ok, 300));
      await hold.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, at) VALUES ($1, 'closed', clock_timestamp())`, [c.t]); await hold.query('COMMIT');
      expect(await going).toMatchObject({ ok: true });
    } finally { await hold.end(); }
    expect((await kinds(c.t)).slice(-4)).toEqual(['closed', 'reopened', 'broadcast', 'thread_reopened']);
  });

  it('a claim whose line in the log can not be written is no claim: the request is still free, and the second press takes it', async () => {
    const pro = randomUUID(), { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    expect(await refusing('claimed', ticketId, () => triage.claimResult(ticketId, pro))).toBe('error');
    expect.soft((await owner.query('SELECT status, claimed_by FROM clinical.crisis_tickets WHERE id = $1', [ticketId])).rows[0]).toEqual({ status: 'broadcast', claimed_by: null });
    expect(await triage.claimResult(ticketId, pro)).toBe('won'); expect(await triage.claimResult(ticketId, pro)).toBe('yours');
    expect((await owner.query(`SELECT meta FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'claimed'`, [ticketId])).rows).toEqual([{ meta: { expertId: pro } }]);
    expect(await count(`SELECT 1 FROM audit.log WHERE event_type = 'ticket.claimed' AND meta->>'ticketId' = $1`, [ticketId])).toBe(1);
  });

  it('the check: two professionals at once: one claim, one line in the log, naming the one who has it', async () => {
    const [a, b] = [randomUUID(), randomUUID()], { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    const got = await Promise.all([triage.claimResult(ticketId, a), triage.claimResult(ticketId, b)]); expect([...got].sort()).toEqual(['taken', 'won']);
    expect((await owner.query(`SELECT meta FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'claimed'`, [ticketId])).rows).toEqual([{ meta: { expertId: got[0] === 'won' ? a : b } }]);
  });
});
