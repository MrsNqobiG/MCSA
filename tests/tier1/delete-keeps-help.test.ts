import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * Deleting an account while a help request is open (operator, 29 Nov to 8 Dec and 26 Dec): the account goes on its day; his OWN help
 * request, and his yes to a check-in, stay with the team without his name. Everything else of his goes. Real database, synthetic words.
 */
const HAVE_DB = ['OPERATIONAL', 'CLINICAL', 'AUDIT'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 delete-keeps-help SKIPPED: database not configured. Not closable on a skip.');
const DAY = 86_400_000;

describe.skipIf(!HAVE_DB)('deleting an account with a help request open', () => {
  let id: typeof import('../../src/lib/server/identity'), triage: typeof import('../../src/lib/server/triage'), care: typeof import('../../src/lib/server/care');
  let rights: typeof import('../../src/lib/server/rights'), guard: typeof import('../../src/lib/server/decrypt-guard'), desk: typeof import('../../src/lib/server/desk');
  let page: any;
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool;
  const him = async () => {
    const r = await id.signUp({ handle: 'K_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return r.accountId;
  };
  const purge = async (a: string) => {
    await rights.requestDeletion(a);
    return rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY));
  };
  const row = async (t: string) => (await cl.query(`SELECT * FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0];
  const notSafe = async (a: string) => (await triage.raiseTicket({ raisedBy: a, source: 'help', hint: 'not_safe' })).ticketId;
  /** his own request, held by a professional, with a line from each */
  const talking = async () => {
    const a = await him(), p = await him(), t = await notSafe(a);
    expect(await triage.claimTicket(t, p)).toBe(true);
    expect((await care.postCareMessage({ ticketId: t, senderId: a, text: 'synthetic: his line' })).ok).toBe(true);
    expect((await care.postCareMessage({ ticketId: t, senderId: p, text: 'synthetic: our line' })).ok).toBe(true);
    return { a, p, t };
  };
  /** every column of every clinical table, looked at for his id */
  const left = async (a: string) => {
    const tables = (await cl.query(`SELECT table_name AS t FROM information_schema.tables WHERE table_schema = 'clinical' AND table_type = 'BASE TABLE'`)).rows.map((r) => r.t as string);
    const found: string[] = [];
    for (const t of tables) if ((await cl.query(`SELECT 1 FROM clinical."${t}" x WHERE to_jsonb(x)::text LIKE '%' || $1 || '%' LIMIT 1`, [a])).rowCount) found.push(t);
    return found;
  };
  const act = async (name: string, p: string, t: string, form: Record<string, string> = {}) => {
    const body = new FormData();
    for (const [k, v] of Object.entries({ why: 'synthetic reason', text: 'synthetic', ref: randomUUID(), ...form })) body.set(k, v);
    const r = await page.actions[name]({ locals: { session: { accountId: p, role: 'expert', expertStatus: 'verified', mfaEnrolled: true } }, params: { id: t }, request: new Request('http://x', { method: 'POST', body }) });
    return r.data ?? r;
  };

  beforeAll(async () => {
    [id, triage, care, rights, guard, desk, page] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/triage'), import('../../src/lib/server/care'), import('../../src/lib/server/rights'),
      import('../../src/lib/server/decrypt-guard'), import('../../src/lib/server/desk'), import('../../src/routes/expert/care/[id]/+page.server')]);
    [op, cl, au] = ['OPERATIONAL', 'CLINICAL', 'AUDIT'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
  });
  beforeEach(() => guard._resetForTests());
  afterAll(async () => { guard?._setOverallCeilingForTests(null); await Promise.all([op, cl, au].map((p) => p?.end())); });

  it('his account goes on its day, and his open request stays where it was in the queue, without his name', async () => {
    const a = await him(), t = await notSafe(a), was = await row(t);
    expect((await purge(a)).purged).toContain(a);
    expect((await op.query(`SELECT 1 FROM operational.accounts WHERE id = $1`, [a])).rowCount).toBe(0);
    expect(await row(t)).toEqual({ ...was, raised_by: null, owner_gone_at: expect.any(Date) });
    expect(await left(a)).toEqual([]);
  });

  it('a request without a severity that he raised himself stays too; a yes to a check-in stays', async () => {
    const a = await him(), t = (await triage.raiseTicket({ raisedBy: a, source: 'manual' })).ticketId;
    const yes = (await triage.raiseTicket({ raisedBy: a, source: 'manual', hint: 'check_in_yes' })).ticketId;
    await cl.query(`UPDATE clinical.crisis_tickets SET derived_from = $2 WHERE id = $1`, [yes, triage.CHECK_IN]);
    await purge(a);
    expect((await row(t)).raised_by).toBeNull();
    expect((await row(yes)).raised_by).toBeNull();
  });

  it('what he did not raise himself goes with him, and so does a request that was closed', async () => {
    const a = await him(), auto = [];
    for (const source of ['checkin', 'composer', 'dm'] as const) auto.push((await triage.raiseTicket({ raisedBy: a, source })).ticketId);
    const shut = await notSafe(a);
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [shut]);
    await purge(a);
    for (const t of [...auto, shut]) expect(await row(t)).toBeUndefined();
    expect(await left(a)).toEqual([]);
  });

  it('the lines in a kept request stay, with a blank mark where his id was; ours keep the professional', async () => {
    const { a, p, t } = await talking();
    await purge(a);
    const m = (await cl.query(`SELECT sender_role, sender_ref FROM clinical.care_messages WHERE ticket_id = $1 ORDER BY created_at, id`, [t])).rows;
    expect(m).toEqual([{ sender_role: 'member', sender_ref: rights.NIL_REF }, { sender_role: 'expert', sender_ref: p }]);
    expect(await left(a)).toEqual([]);
  });

  it('a request closed while the purge runs is judged as it is then: gone with him, never half kept', async () => {
    const { a, t } = await talking(), c = await cl.connect();
    await c.query('BEGIN');
    await c.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [t]);
    const run = purge(a);
    await new Promise((r) => setTimeout(r, 400));
    await c.query('COMMIT'); c.release();
    expect((await run).purged).toContain(a);
    expect(await row(t)).toBeUndefined();
    expect(await left(a)).toEqual([]);
  });

  it('the professional who holds it can read it with a reason, logged as today, and nobody can write in it', async () => {
    const { a, p, t } = await talking();
    await purge(a);
    const d = await page.load({ locals: { session: { accountId: p, role: 'expert', expertStatus: 'verified', mfaEnrolled: true } }, params: { id: t } });
    expect(d).toMatchObject({ deleted: true, quiet: null, suggest: null });
    expect((await act('read', p, t, { why: '' })).messages).toBeUndefined();
    const seen = await act('read', p, t);
    expect(seen.messages.map((m: { role: string; text: string }) => [m.role, m.text])).toEqual([['member', 'synthetic: his line'], ['expert', 'synthetic: our line']]);
    expect(seen.handle).toBeUndefined();
    const logged = (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type IN ('clinical.decrypt', 'clinical.care_read') AND meta->>'ticketId' = $2`, [p, t])).rows;
    expect(logged.map((r) => r.event_type).sort()).toEqual(['clinical.care_read', 'clinical.decrypt']);
    expect(logged.every((r) => r.meta.reason === 'synthetic reason')).toBe(true);

    expect((await act('reply', p, t)).message).toContain('He deleted his account');
    expect((await act('gentle', p, t)).message).toContain('He deleted his account');
    for (const senderId of [p, a, rights.NIL_REF]) expect((await care.postCareMessage({ ticketId: t, senderId, text: 'synthetic' })).ok).toBe(false);
    expect((await cl.query(`SELECT count(*)::int n FROM clinical.care_messages WHERE ticket_id = $1`, [t])).rows[0].n).toBe(2);
    expect((await desk.deskTicket(t, p))?.route).toBe('deleted');
  });

  it('nobody else can read it: not another professional, not one whose claim ran out, not the blank mark', async () => {
    const { a, p, t } = await talking(), other = await him();
    await purge(a);
    const read = (readerId: string) => care.readCareThread({ ticketId: t, readerId, reason: 'synthetic' });
    for (const who of [other, a, rights.NIL_REF]) expect((await read(who)).ok).toBe(false);
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t]);
    expect((await read(p)).ok).toBe(false);
  });

  describe('its alerts (supervisor, 26 Dec: alerts nobody can act on teach people to ignore the real ones)', () => {
    let outbox: typeof import('../../src/lib/server/alert-outbox'), onCall: typeof import('../../src/lib/server/on-call');
    const was = process.env.ALERT_SENDER;
    beforeAll(async () => { process.env.ALERT_SENDER = 'fake'; [outbox, onCall] = await Promise.all([import('../../src/lib/server/alert-outbox'), import('../../src/lib/server/on-call')]); });
    afterAll(() => { if (was === undefined) delete process.env.ALERT_SENDER; else process.env.ALERT_SENDER = was; });
    const pro = async (backup = false) => {
      const p = await him();
      await op.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [p]);
      await op.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, $2, true)`, [p, backup]);
      return p;
    };
    const off = (...ids: string[]) => op.query(`UPDATE operational.on_call SET active = false WHERE account_id = ANY($1::uuid[])`, [ids]);
    const later = (s: number) => new Date(Date.now() + s * 1000);
    const sent = async (t: string, who: string) => (await cl.query(`SELECT step, round FROM clinical.alert_outbox WHERE ticket_id = $1 AND recipient = $2 AND status = 'sent' ORDER BY id`, [t, who])).rows.map((r) => r.step as string);
    const told = (t: string) => outbox._fakeSent().filter((d) => d.ticketIds.includes(t)).length;

    it('an urgent one gets its alert and the backup alert once, and is never reminded of again; one that still has a man is', async () => {
      const p = await pro(), b = await pro(true), a = await him(), t = await notSafe(a), other = await notSafe(await him());
      await purge(a);
      await outbox.outboxTick();
      expect(await sent(t, p)).toEqual(['push']); expect(await sent(t, b)).toEqual([]);
      await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = ANY($1::uuid[])`, [[t, other]]);
      await triage.sweepTimeouts();
      await outbox.outboxTick();
      expect(await sent(t, b), 'the backup hears of it once').toEqual(['backup']);
      await outbox.outboxTick(later(130)); // the last step of its round
      const n = told(t), m = told(other);
      for (const s of [700, 1400, 90_000]) await outbox.outboxTick(later(s));
      expect(told(t), 'nobody is reminded').toBe(n);
      expect(told(other), 'the check: a man who can be reached is not forgotten').toBeGreaterThan(m);
      expect((await row(t)).status, 'it still waits on the list').toBe('fallback');
      await off(p, b);
    });

    it('a claim on it that runs out, or is given back, starts no new round', async () => {
      const p = await pro(), b = await pro(true), { a, p: holder, t } = await talking();
      await purge(a);
      await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t]);
      await triage.sweepTimeouts(); await outbox.outboxTick(); await outbox.outboxTick(later(130));
      expect((await row(t)).status).toBe('fallback');
      const n = told(t), round = (await row(t)).alert_round;
      for (let i = 0; i < 2; i++) {
        expect(await triage.claimTicket(t, holder)).toBe(true);
        if (i) expect(await triage.handBack(t, holder, 'gave_back')).not.toBeNull();
        else { await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t]); await triage.sweepTimeouts(); }
        await outbox.outboxTick(later(200 + i * 800));
      }
      expect(told(t)).toBe(n); expect((await row(t)).alert_round).toBe(round);
      await off(p, b);
    });

    it('a reminder that was waiting to go when his name came off never goes', async () => {
      const p = await pro(), a = await him(), t = await notSafe(a);
      await outbox.outboxTick();
      await cl.query(`INSERT INTO clinical.alert_outbox (ticket_id, round, recipient, step, slot, status) VALUES ($1, 0, $2, 'remind', 1, 'pending')`, [t, p]);
      await purge(a);
      const n = told(t); await outbox.outboxTick();
      expect(told(t)).toBe(n);
      await off(p);
    });

    it('a kept yes to a check-in stops repeating, and a claim on it that runs out tells nobody', async () => {
      const p = await pro(), a = await him(), t = (await triage.raiseTicket({ raisedBy: a, source: 'manual', hint: 'check_in_yes' })).ticketId;
      await cl.query(`UPDATE clinical.crisis_tickets SET derived_from = $2, phones_again_at = now() WHERE id = $1`, [t, triage.CHECK_IN]);
      await purge(a);
      expect((await row(t)).phones_again_at).toBeNull();
      const tries: string[] = [];
      await onCall.tellOfRequests([t], async (who) => { tries.push(who); });
      expect(tries).toEqual([]);
      await off(p);
    });

    it('the list says he deleted his account, and the admin page counts it', async () => {
      const count = async () => ((await (await import('../../src/routes/admin/+page.server')).load({ locals: { session: { accountId: randomUUID(), role: 'admin', expertStatus: 'none', mfaEnrolled: true } }, setHeaders: () => {} } as never)) as { keptOpen: number }).keptOpen;
      const before = await count(), a = await him(), t = await notSafe(a), shut = await notSafe(a);
      await purge(a);
      expect(await count()).toBe(before + 2);
      await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [shut]);
      expect(await count()).toBe(before + 1);
      const p = await him(), q = (await import('../../src/routes/expert/+page.server')).load;
      const found: { id: string; gone: boolean }[] = [];
      for (let page = 1, pages = 1; page <= pages; page++) {
        const d = (await q({ locals: { session: { accountId: p, role: 'expert', expertStatus: 'verified', mfaEnrolled: true } }, url: new URL(`http://x/expert?page=${page}`), setHeaders: () => {} } as never)) as any;
        pages = d.queue.pages; found.push(...d.tickets);
      }
      expect(found.find((x) => x.id === t)).toMatchObject({ gone: true });
    });
  });

  it('a request that never had a name has no messages page', async () => {
    const p = await him(), t = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    expect(await triage.claimTicket(t, p)).toBe(true);
    expect(await care.careHeldBy(t, p)).toBeNull();
    expect((await desk.deskTicket(t, p))?.route).toBe('no_name');
  });
});
