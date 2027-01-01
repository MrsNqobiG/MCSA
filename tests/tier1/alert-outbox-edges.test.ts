import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L875 — the on-call alerts when something goes wrong: one person's push fails, an alert is still waiting when the request
 * is claimed, a reminder falls due before the first alert ever got out. Real database; the push and SMS services are
 * stand-ins. The ladder itself (who, when, how often) is alert-outbox.test.ts.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 alert-outbox-edges SKIPPED: database not configured. Not closable on a skip.');

type Sent = { to: string; text: string };
const push = vi.hoisted(() => vi.fn<(to: string, text: string) => Promise<boolean>>());
const sms = vi.hoisted(() => vi.fn<(to: string, text: string) => Promise<boolean>>());
vi.mock('../../src/lib/server/staff-push', async (real) => ({ ...(await real<object>()), pushTo: push }));
vi.mock('../../src/lib/server/staff-sms', async (real) => ({ ...(await real<object>()), smsTo: sms }));

describe.skipIf(!HAVE_DB)('on-call alerts when something goes wrong (Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let outbox: typeof import('../../src/lib/server/alert-outbox');
  let owner: pg.Client, cl: pg.Pool;
  let first: string, second: string, backup: string, lead: string, leaving: string;
  const every = () => outbox.alertTimings().remindEverySeconds;
  const later = (s: number) => new Date(Date.now() + s * 1000);

  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    outbox = await import('../../src/lib/server/alert-outbox');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    // requests and rosters from other files are set aside, and put back afterwards
    const waiting = (await cl.query(`WITH w AS (SELECT id, status FROM clinical.crisis_tickets WHERE severity_tier = 1 AND status IN ('broadcast', 'fallback') FOR UPDATE)
      UPDATE clinical.crisis_tickets t SET status = 'closed' FROM w WHERE t.id = w.id RETURNING t.id, w.status AS was`)).rows as { id: string; was: string }[];
    const seeded = (await owner.query(`UPDATE operational.on_call SET active = false WHERE active RETURNING account_id`)).rows.map((r) => r.account_id as string);
    const made: string[] = [];
    const make = async (role: string, status: string, isBackup: boolean | null, deleting = false) => {
      const id = (await owner.query(`INSERT INTO operational.accounts (handle, role, expert_status, pass_hash, deletion_requested_at) VALUES ($1, $2, $3, 'x', $4) RETURNING id`,
        ['oe_' + randomBytes(5).toString('hex'), role, status, deleting ? new Date() : null])).rows[0].id as string;
      made.push(id);
      if (isBackup !== null) await owner.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, $2, true)`, [id, isBackup]);
      return id;
    };
    first = await make('expert', 'verified', false); second = await make('expert', 'verified', false); backup = await make('expert', 'verified', true);
    lead = await make(outbox.escalationRole(), 'none', null); leaving = await make(outbox.escalationRole(), 'none', null, true);
    return async () => {
      await owner.query(`DELETE FROM operational.on_call WHERE account_id = ANY($1::uuid[])`, [made]);
      await owner.query(`DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])`, [made]);
      await owner.query(`UPDATE operational.on_call SET active = true WHERE account_id = ANY($1::uuid[])`, [seeded]);
      for (const w of waiting) await cl.query(`UPDATE clinical.crisis_tickets SET status = $2 WHERE id = $1`, [w.id, w.was]);
      await owner.end(); await cl.end();
    };
  });
  beforeEach(() => { process.env.ALERT_SENDER = 'push'; push.mockReset().mockResolvedValue(true); sms.mockReset().mockResolvedValue(true); });
  afterEach(async () => {
    delete process.env.ALERT_SENDER;
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE severity_tier = 1 AND status IN ('broadcast', 'fallback')`);
  });

  const raise = async () => (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
  // the request's own immediate tick may still be running; ours would then be skipped, so ask until ours ran
  const settle = () => expect.poll(async () => (await cl.query(`SELECT pg_try_advisory_xact_lock(hashtext('mcsa.job.alert-outbox')) AS free`)).rows[0].free, { timeout: 15_000 }).toBe(true);
  const tick = async (at = new Date()) => { await settle(); return outbox.outboxTick(at); };
  const rows = async (id: string) => (await cl.query(`SELECT recipient, step, status, attempts, sent_at, created_at FROM clinical.alert_outbox WHERE ticket_id = $1 ORDER BY id`, [id])).rows as { recipient: string; step: string; status: string; attempts: number; sent_at: Date | null; created_at: Date }[];
  const toldOn = (f: typeof push): Sent[] => f.mock.calls.map(([to, text]) => ({ to, text }));
  const nobody = async (id: string) => { push.mockResolvedValue(false); sms.mockResolvedValue(false); await tick(); return id; };

  it.each([['says no', () => Promise.resolve(false)], ['breaks', () => Promise.reject(new Error('push service gone'))]])('one person\'s push %s: the others are told, his stays waiting and is tried again', async (_what, fail) => {
    push.mockImplementation((to) => (to === first ? fail() : Promise.resolve(true)));
    const id = await raise(); await tick();
    const of = async (who: string) => (await rows(id)).find((r) => r.recipient === who && r.step === 'push')!;
    expect(await of(second)).toMatchObject({ status: 'sent', sent_at: expect.any(Date) });
    const his = await of(first);
    expect(his).toMatchObject({ status: 'pending', sent_at: null });
    expect(his.attempts).toBeGreaterThanOrEqual(1);
    push.mockReset().mockResolvedValue(true);
    expect(await tick()).toEqual({ planned: 0, cancelled: 0, sent: 1 });
    expect(toldOn(push).map((s) => s.to)).toEqual([first]); // and nobody hears it twice
    expect(await of(first)).toMatchObject({ status: 'sent', attempts: his.attempts + 1 });
  });

  it('claimed while alerts were still waiting to go out: they are cancelled and never sent', async () => {
    const id = await nobody(await raise());
    expect((await rows(id)).map((r) => r.status)).toEqual(['pending', 'pending']);
    expect(await triage.claimTicket(id, first)).toBe(true);
    push.mockReset().mockResolvedValue(true);
    expect(await tick()).toEqual({ planned: 0, cancelled: 2, sent: 0 });
    expect((await rows(id)).map((r) => r.status)).toEqual(['cancelled', 'cancelled']);
    expect(push).not.toHaveBeenCalled();
  });

  it('claimed at the very moment the alerts go out: they are not written down as sent for a request that no longer waits', async () => {
    const id = await raise(); await nobody(id);
    push.mockReset().mockImplementation(async () => { await owner.query(`UPDATE clinical.crisis_tickets SET status = 'claimed' WHERE id = $1`, [id]); return true; });
    expect((await tick()).sent).toBe(0);
    expect((await rows(id)).every((r) => r.status === 'pending')).toBe(true);
    push.mockReset();
    expect((await tick()).cancelled).toBe(2);
  });

  it('a failing push does not hold back the SMS to the same person, nor the other way round', async () => {
    const id = await raise(); await tick();
    push.mockReset().mockResolvedValue(false); sms.mockReset().mockResolvedValue(true);
    await tick(later(every() + 1)); // SMS, escalation and a reminder are all due
    const by = async (step: string) => (await rows(id)).filter((r) => r.step === step);
    expect((await by('sms')).map((r) => r.status)).toEqual(['sent', 'sent']);
    expect((await by('remind')).every((r) => r.status === 'pending')).toBe(true);
    expect(new Set(toldOn(sms).map((s) => s.to))).toEqual(new Set([first, second]));
    expect(toldOn(sms)).toHaveLength(2);
    const other = await raise();
    push.mockReset().mockResolvedValue(true); sms.mockReset().mockResolvedValue(false);
    await tick(later(outbox.alertTimings().smsAfterSeconds + 5));
    const its = (await rows(other)).filter((r) => r.recipient === first);
    expect(Object.fromEntries(its.map((r) => [r.step, r.status]))).toEqual({ push: 'sent', sms: 'pending' });
  });

  it('an SMS that got through does not tick off the push that did not; a round where nothing got out says so', async () => {
    const id = await raise(); await settle();
    push.mockResolvedValue(false); sms.mockResolvedValue(false);
    expect((await tick()).sent).toBe(0);
    sms.mockResolvedValue(true);
    expect((await tick(later(outbox.alertTimings().smsAfterSeconds + 5))).sent).toBe(2);
    const his = (await rows(id)).filter((r) => r.recipient === first);
    expect(Object.fromEntries(his.map((r) => [r.step, r.status]))).toEqual({ push: 'pending', sms: 'sent' });
  });

  it('a reminder that never got out keeps its first time, so the watch on stuck alerts still sees how long it has waited', async () => {
    const id = await raise(); await tick();
    push.mockResolvedValue(false);
    await tick(later(every() + 1));
    await cl.query(`UPDATE clinical.alert_outbox SET created_at = now() - interval '9 minutes' WHERE ticket_id = $1 AND step = 'remind'`, [id]);
    const before = (await rows(id)).filter((r) => r.step === 'remind').map((r) => r.created_at.getTime());
    await tick(later(2 * every() + 1));
    expect((await rows(id)).filter((r) => r.step === 'remind').map((r) => r.created_at.getTime())).toEqual(before);
    push.mockResolvedValue(true);
    await tick(later(2 * every() + 1)); // now it goes out; the next one starts its own time
    await tick(later(3 * every() + 1));
    for (const t of (await rows(id)).filter((r) => r.step === 'remind').map((r) => r.created_at.getTime())) expect(Date.now() - t).toBeLessThan(60_000);
  });

  it('the backup is not told, first time or again, until the request has fallen back; someone leaving is never told', async () => {
    const id = await raise(); await tick();
    await tick(later(3 * every()));
    const told = () => new Set(toldOn(push).map((s) => s.to));
    for (const who of [first, second, lead]) expect(told().has(who)).toBe(true);
    expect(told().has(backup)).toBe(false);
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'fallback' WHERE id = $1`, [id]);
    await tick(later(4 * every()));
    expect(told().has(backup)).toBe(true);
    expect(told().has(leaving)).toBe(false);
  });

  it('one waiting is said plainly; two are said as two, once to each person', async () => {
    const cfg = (await import('../../config/alerting.v0.json')).default;
    await raise(); await tick();
    expect(new Set(toldOn(push).map((s) => s.text))).toEqual(new Set([cfg.alertText]));
    await nobody(await raise()); await raise();
    push.mockReset().mockResolvedValue(true);
    await tick();
    expect(toldOn(push).filter((s) => s.to === first)).toEqual([{ to: first, text: cfg.alertTextMany.replace('{n}', '2') }]);
  });

  it('a new request starts a round at once; another two seconds later starts the next', async () => {
    const now = performance.now() + 60_000;
    const clock = vi.spyOn(performance, 'now').mockReturnValue(now);
    try {
      const n = outbox._ticksStarted();
      outbox.requestTick(); outbox.requestTick();
      expect(outbox._ticksStarted()).toBe(n + 1);
      await (await import('../../src/lib/server/shutdown')).workDone(); // L848: until the first round has read who waits, it covers these too
      clock.mockReturnValue(now + 1999); outbox.requestTick();
      expect(outbox._ticksStarted()).toBe(n + 1);
      clock.mockReturnValue(now + 2000); outbox.requestTick();
      expect(outbox._ticksStarted()).toBe(n + 2);
    } finally { clock.mockRestore(); }
    await settle();
  });
});
