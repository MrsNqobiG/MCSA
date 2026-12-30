import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * L91 — DG1, Step-up item 1 (operator 29 Oct; Amendment 02 Phase 1 item 3; Master Plan §2.2 #1; emergency target
 * EMT-T6 "0 duplicate crisis tickets"). Written BEFORE the fix. A flaky line makes the phone send the same check-in
 * or ticket twice (a lost reply, a retry, two tabs): the server must keep exactly one, and a retry after a failure
 * part-way must never lose the escalation (plan guardrail G2: the check-in and its ticket are one transaction).
 * Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 DG1 SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('DG1: duplicate-proof check-ins and tickets (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let checkin: typeof import('../../src/lib/server/checkin');
  let triage: typeof import('../../src/lib/server/triage');
  let cl: pg.Pool, au: pg.Pool, owner: pg.Client;

  const join = async () => {
    const res = await id.signUp({ handle: 'D_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return res.accountId;
  };
  const count = async (sql: string, args: unknown[]) => (await cl.query(sql, args)).rows[0].n as number;
  const auditCount = async (kind: string, ticketId: string) =>
    (await au.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = $1 AND meta->>'ticketId' = $2`, [kind, ticketId])).rows[0].n as number;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    checkin = await import('../../src/lib/server/checkin');
    triage = await import('../../src/lib/server/triage');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await Promise.all([cl.end(), au.end(), owner.end()]); };
  });

  it('the same check-in sent twice is kept once, and its ticket is raised once', async () => {
    const me = await join();
    const ref = randomUUID();
    expect((await checkin.storeCheckin(me, 'heavy', undefined, ref)).ok).toBe(true);
    expect((await checkin.storeCheckin(me, 'heavy', undefined, ref)).ok).toBe(true); // the retry is answered ok
    expect(await count(`SELECT count(*)::int n FROM clinical.checkins WHERE account_ref = $1`, [me])).toBe(1);
    expect(await count(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE raised_by = $1`, [me])).toBe(1);
  });

  it('a check-in and the ticket it raises are each audited once, a repeat adds nothing, and the mood is never written', async () => {
    const trail = async (who: string) => (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type IN ('checkin.recorded', 'ticket.created') ORDER BY id`, [who])).rows;
    const heavy = await join(), calm = await join();
    const ref = randomUUID();
    for (let i = 0; i < 2; i++) expect((await checkin.storeCheckin(heavy, 'heavy', undefined, ref)).ok).toBe(true);
    const ticket = (await cl.query(`SELECT id FROM clinical.crisis_tickets WHERE raised_by = $1`, [heavy])).rows[0].id;
    expect(await trail(heavy)).toEqual([{ event_type: 'checkin.recorded', meta: {} }, { event_type: 'ticket.created', meta: { ticketId: ticket } }]);
    expect((await checkin.storeCheckin(calm, 'okay')).ok).toBe(true);
    expect(await trail(calm)).toEqual([{ event_type: 'checkin.recorded', meta: {} }]);
  });

  it('two copies racing (two tabs) still give one check-in and one ticket', async () => {
    const me = await join();
    const ref = randomUUID();
    const rs = await Promise.all([checkin.storeCheckin(me, 'heavy', undefined, ref), checkin.storeCheckin(me, 'heavy', undefined, ref)]);
    expect(rs.every((r) => r.ok)).toBe(true);
    expect(await count(`SELECT count(*)::int n FROM clinical.checkins WHERE account_ref = $1`, [me])).toBe(1);
    expect(await count(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE raised_by = $1`, [me])).toBe(1);
  });

  it('a failure between the check-in and its ticket loses nothing: the retry raises the ticket exactly once', async () => {
    const me = await join();
    const ref = randomUUID();
    // fault injection in the database itself: the ticket insert fails ONCE, after the check-in insert ran
    // a sequence, because nextval() survives the rollback (a flag UPDATE inside the failing transaction would not)
    await owner.query(`DROP SEQUENCE IF EXISTS clinical.dg1_fault; CREATE SEQUENCE clinical.dg1_fault; GRANT USAGE ON SEQUENCE clinical.dg1_fault TO mcsa_cl_role`);
    await owner.query(`CREATE OR REPLACE FUNCTION clinical.dg1_fail_once() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN IF nextval('clinical.dg1_fault') = 1 THEN RAISE EXCEPTION 'dg1 injected fault'; END IF; RETURN NEW; END $$`);
    await owner.query(`CREATE TRIGGER dg1_fail_once BEFORE INSERT ON clinical.crisis_tickets FOR EACH ROW EXECUTE FUNCTION clinical.dg1_fail_once()`);
    try {
      await expect(checkin.storeCheckin(me, 'heavy', undefined, ref)).rejects.toThrow();
      // the failed attempt left NOTHING behind — not a check-in without its escalation
      expect(await count(`SELECT count(*)::int n FROM clinical.checkins WHERE account_ref = $1`, [me])).toBe(0);
      // the phone retries with the same ref: both rows now, once each
      expect((await checkin.storeCheckin(me, 'heavy', undefined, ref)).ok).toBe(true);
    } finally {
      await owner.query(`DROP TRIGGER IF EXISTS dg1_fail_once ON clinical.crisis_tickets; DROP FUNCTION IF EXISTS clinical.dg1_fail_once(); DROP SEQUENCE IF EXISTS clinical.dg1_fault`);
    }
    expect(await count(`SELECT count(*)::int n FROM clinical.checkins WHERE account_ref = $1`, [me])).toBe(1);
    expect(await count(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE raised_by = $1`, [me])).toBe(1);
  });

  it('a ticket sent twice with the same ref is one ticket: one broadcast, one audit entry, the same id back', async () => {
    const ref = randomUUID();
    const a = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef: ref });
    const b = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef: ref });
    expect(b.ticketId).toBe(a.ticketId); expect([a.tier, a.broadcast, b.tier, b.broadcast], 'the alert is looked at again now').toEqual([1, true, 1, true]);
    const heavy = { raisedBy: null, source: 'checkin' as const, hint: 'heavy' as const, clientRef: randomUUID() }, one = await triage.raiseTicket(heavy), two = await triage.raiseTicket(heavy);
    expect([one.tier, one.broadcast, two.ticketId === one.ticketId, two.broadcast], 'one that rings nobody').toEqual([2, false, true, false]);
    expect(await count(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE client_ref = $1`, [ref])).toBe(1);
    expect(await count(`SELECT count(*)::int n FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'broadcast'`, [a.ticketId])).toBe(a.broadcast ? 1 : 0);
    expect(await auditCount('ticket.created', a.ticketId)).toBe(1);
  });

  it('racing ticket copies give one ticket', async () => {
    const ref = randomUUID();
    const rs = await Promise.all([1, 2, 3].map(() => triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef: ref })));
    expect(new Set(rs.map((r) => r.ticketId)).size).toBe(1);
    expect(await count(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE client_ref = $1`, [ref])).toBe(1);
  });

  it('without a ref (an older phone) every request still raises its own ticket — dedupe never drops a request', async () => {
    const a = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    const b = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    expect(a.ticketId).not.toBe(b.ticketId);
  });
});
