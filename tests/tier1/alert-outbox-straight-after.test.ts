import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/alerting.v0.json';

/**
 * L848: a request that needs a person now is alerted in the round that is running or straight after it, never left for the
 * next 10-second timer. NO timer runs in this file, so an alert that only the timer would send never comes here.
 * A real database. The push service is stood in for. "Two servers" are two copies of the module in one process, each with
 * its own memory and its own database connections, meeting only at the database, as two servers do.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 alert-outbox-straight-after SKIPPED: database not configured. Not closable on a skip.');

const push = vi.hoisted(() => vi.fn<(to: string, text: string) => Promise<boolean>>());
vi.mock('../../src/lib/server/staff-push', async (real) => ({ ...(await real<object>()), pushTo: push }));
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe.skipIf(!HAVE_DB)('a Tier-1 alert goes out in this round or straight after it (L848)', () => {
  type Server = { triage: typeof import('../../src/lib/server/triage'); outbox: typeof import('../../src/lib/server/alert-outbox'); shutdown: typeof import('../../src/lib/server/shutdown'); db: typeof import('../../src/lib/server/db') };
  let A: Server, B: Server;
  let owner: pg.Client, cl: pg.Pool;
  let first = '', second = '';
  const load = async (): Promise<Server> => {
    vi.resetModules();
    return { triage: await import('../../src/lib/server/triage'), outbox: await import('../../src/lib/server/alert-outbox'), shutdown: await import('../../src/lib/server/shutdown'), db: await import('../../src/lib/server/db') };
  };

  beforeAll(async () => {
    A = await load(); B = await load();
    expect(A.outbox, 'two servers, not one twice').not.toBe(B.outbox);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    // requests and rosters from other files are set aside, and put back afterwards
    const waiting = (await cl.query(`WITH w AS (SELECT id, status FROM clinical.crisis_tickets WHERE severity_tier = 1 AND status IN ('broadcast', 'fallback') FOR UPDATE)
      UPDATE clinical.crisis_tickets t SET status = 'closed' FROM w WHERE t.id = w.id RETURNING t.id, w.status AS was`)).rows as { id: string; was: string }[];
    const seeded = (await owner.query(`UPDATE operational.on_call SET active = false WHERE active RETURNING account_id`)).rows.map((r) => r.account_id as string);
    const make = async () => {
      const id = (await owner.query(`INSERT INTO operational.accounts (handle, role, expert_status, pass_hash) VALUES ($1, 'expert', 'verified', 'x') RETURNING id`, ['sa_' + randomBytes(5).toString('hex')])).rows[0].id as string;
      await owner.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, true)`, [id]);
      return id;
    };
    first = await make(); second = await make();
    return async () => {
      await owner.query(`DELETE FROM operational.on_call WHERE account_id = ANY($1::uuid[])`, [[first, second]]);
      await owner.query(`DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])`, [[first, second]]);
      await owner.query(`UPDATE operational.on_call SET active = true WHERE account_id = ANY($1::uuid[])`, [seeded]);
      for (const w of waiting) await cl.query(`UPDATE clinical.crisis_tickets SET status = $2 WHERE id = $1`, [w.id, w.was]);
      await owner.end(); await cl.end(); await A.db.closePools(); await B.db.closePools();
    };
  });
  beforeEach(async () => {
    process.env.ALERT_SENDER = 'push'; push.mockReset().mockResolvedValue(true);
    await wait(2100); // every test starts with no round asked for in the last two seconds
  });
  afterEach(async () => {
    await A.shutdown.workDone(); await B.shutdown.workDone();
    delete process.env.ALERT_SENDER;
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE severity_tier = 1 AND status IN ('broadcast', 'fallback')`);
  });

  /** What the endpoint does: the request is kept first, then a round is asked for. */
  const asks = async (s: Server) => { const { ticketId } = await s.triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' }); s.outbox.requestTick(); return ticketId; };
  const rows = async (ids: string[]) => (await cl.query(`SELECT ticket_id, recipient, status, attempts FROM clinical.alert_outbox WHERE ticket_id = ANY($1::uuid[]) AND step = 'push'`, [ids])).rows as { ticket_id: string; recipient: string; status: string; attempts: number }[];
  const told = async (id: string, who = [first, second]) => (await rows([id])).filter((r) => r.status === 'sent' && who.includes(r.recipient)).length;
  /** how long, in ms, until everyone in `who` was told about it; Infinity after 8 s, which is before a 10 s timer would come */
  const until = async (id: string, who = [first, second]) => {
    const t0 = performance.now();
    while (performance.now() - t0 < 8000) { if ((await told(id, who)) === who.length) return performance.now() - t0; await wait(25); }
    return Infinity;
  };
  const waitingIn = (text: string) => (text === cfg.alertText ? 1 : Number(/\d+/.exec(text)![0]));

  it('it arrives while the round before it is still sending: it goes straight after, once to each', async () => {
    push.mockImplementation(async () => { await wait(700); return true; });
    const one = await asks(A);
    await expect.poll(() => push.mock.calls.length).toBe(2); // that round has read who waits and is sending
    const two = await asks(A);
    expect(await until(two)).toBeLessThan(4000);
    expect(await told(one)).toBe(2);
    expect((await rows([one, two])).map((r) => r.attempts)).toEqual([1, 1, 1, 1]);
    expect(push).toHaveBeenCalledTimes(4);
  });

  it('it arrives just after a round has ended: it goes within two seconds or so', async () => {
    await until(await asks(A));
    await A.shutdown.workDone();
    expect(await until(await asks(A))).toBeLessThan(3000);
  });

  it('another server is sending: this server\'s request goes straight after that one', async () => {
    push.mockImplementation(async () => { await wait(1200); return true; });
    const one = await asks(A);
    await expect.poll(() => push.mock.calls.length).toBe(2);
    const two = await asks(B);
    expect(await until(two)).toBeLessThan(4000);
    expect((await rows([one, two])).map((r) => r.attempts)).toEqual([1, 1, 1, 1]);
  });

  it('sixty requests in a burst on two servers: nobody is told twice, no two rounds at once, and few messages', async () => {
    const busy = new Map<string, number>(); let most = 0;
    push.mockImplementation(async (to) => {
      busy.set(to, (busy.get(to) ?? 0) + 1); most = Math.max(most, busy.get(to)!);
      await wait(250); busy.set(to, busy.get(to)! - 1); return true;
    });
    const ids: string[] = [];
    for (let i = 0; i < 20; i++) { ids.push(...await Promise.all([asks(A), asks(B), asks(i % 2 ? A : B)])); await wait(150); }
    const last = await until(ids.at(-1)!);
    expect(last).toBeLessThan(4000);
    await expect.poll(async () => (await rows(ids)).filter((r) => r.status === 'sent').length, { timeout: 6000 }).toBe(ids.length * 2);
    expect((await rows(ids)).every((r) => r.attempts === 1), 'each alert went in one round only').toBe(true);
    expect(most, 'two rounds at once would push to the same person twice at once').toBe(1);
    for (const who of [first, second]) {
      const his = push.mock.calls.filter(([to]) => to === who);
      expect(his.reduce((n, [, text]) => n + waitingIn(text), 0), 'the numbers he was told add up to the requests: none missed, none twice').toBe(ids.length);
      expect(his.length, 'a burst is a few messages, not sixty').toBeLessThanOrEqual(8);
    }
  });

  it.each([['says no', async () => false], ['breaks', async () => { throw new Error('push service gone'); }]])('one person\'s push %s: the other is told at once, both times, and never twice', async (_what, fail) => {
    push.mockImplementation((to) => (to === first ? fail() : Promise.resolve(true)));
    const one = await asks(A);
    expect(await until(one, [second])).toBeLessThan(1500);
    const two = await asks(A);
    expect(await until(two, [second])).toBeLessThan(3000);
    await A.shutdown.workDone();
    expect(push.mock.calls.filter(([to]) => to === second)).toHaveLength(2);
    push.mockResolvedValue(true); // his phone works again: the next round tells him about both, once
    await A.outbox.outboxTick();
    expect(push.mock.calls.filter(([to]) => to === first).at(-1)![1]).toBe(cfg.alertTextMany.replace('{n}', '2'));
    expect(await told(one)).toBe(2); expect(await told(two)).toBe(2);
  });

  it('a phone that never answers holds the next round up for the send limit at most, not for the timer', { timeout: 30_000 }, async () => {
    push.mockImplementation(async (to) => { if (to !== first) return true; await wait(cfg.sendTimeoutMs); return false; }); // what staff-push.ts does: it gives up at the limit
    await asks(A);
    await expect.poll(() => push.mock.calls.length).toBe(2);
    const t0 = performance.now();
    await asks(A);
    // when his push goes out, not when the round is written down: that waits for the silent phone again
    await expect.poll(() => push.mock.calls.filter(([to]) => to === second).length, { timeout: 9000, interval: 25 }).toBe(2);
    expect(performance.now() - t0).toBeLessThan(cfg.sendTimeoutMs + 1500);
    await A.shutdown.workDone();
    expect(push.mock.calls.filter(([to]) => to === second), 'and never a third time').toHaveLength(2);
  });

  it('a person takes it before its round: nobody is alerted about it any more', async () => {
    push.mockImplementation(async () => { await wait(500); return true; });
    await asks(A);
    await expect.poll(() => push.mock.calls.length).toBe(2);
    const two = await asks(A);
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'claimed' WHERE id = $1`, [two]);
    await wait(3500);
    expect(await told(two)).toBe(0);
    expect(push).toHaveBeenCalledTimes(2);
  });

  it('the server\'s clock is set back a minute: a new request still goes within two seconds or so', async () => {
    await until(await asks(A)); await A.shutdown.workDone();
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() - 60_000 });
    try { expect(await until(await asks(A))).toBeLessThan(3000); } finally { vi.useRealTimers(); }
  });

  it('the two seconds count from when a round began, not from when it was asked for: after a wait, the next is not at its heels', async () => {
    const at: number[] = [];
    push.mockImplementation(async () => { at.push(performance.now()); if (at.length <= 2) await wait(1800); return true; });
    await asks(B); await expect.poll(() => at.length).toBe(2); // the other server is sending
    await asks(A); await expect.poll(() => at.length, { timeout: 5000 }).toBe(4); // this one's round had to wait for it
    const t0 = performance.now(), last = await asks(A);
    expect(await until(last)).toBeLessThan(3000);
    expect(at[4] - at[2], 'between the two rounds of this server').toBeGreaterThan(1900);
    expect(at[4] - t0, 'and the new request waits no more than those two seconds').toBeLessThan(2300);
  });

  it('a server that is stopping gives up its turn at once; the request stays, and another server sends it', async () => {
    const signals: Record<string, () => void> = {}, exit = vi.fn(), on = process.on.bind(process) as (s: string, f: () => void) => NodeJS.Process;
    vi.stubEnv('DEV', false); const C = await load();
    vi.spyOn(process, 'exit').mockImplementation(exit as never);
    vi.spyOn(process, 'on').mockImplementation(((s: string, f: () => void) => { if (!s.startsWith('SIG')) return on(s, f); signals[s] = f; return process; }) as never);
    const busy = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL }); await busy.connect();
    try {
      await busy.query(`SELECT pg_advisory_lock(hashtext('mcsa.job.alert-outbox'))`); // another server's round, a long one
      C.shutdown.stopCleanly();
      const id = await asks(C); await wait(500);
      signals.SIGTERM(); (process.emit as (e: string) => boolean)('sveltekit:shutdown');
      await expect.poll(() => exit.mock.calls, { timeout: 1500, interval: 25 }).toEqual([[0]]);
      const tried = C.outbox._ticksStarted(); await wait(500); expect(C.outbox._ticksStarted(), 'and it does not go on asking').toBe(tried);
      expect(push).not.toHaveBeenCalled();
      await busy.query(`SELECT pg_advisory_unlock_all()`);
      await A.outbox.outboxTick(); expect(await told(id)).toBe(2);
    } finally { await C.shutdown.workDone(); await busy.end(); process.removeAllListeners('sveltekit:shutdown' as never); vi.restoreAllMocks(); vi.unstubAllEnvs(); }
  });

  it('while the database refuses, asking for a round never breaks the request itself', async () => {
    const url = process.env.PG_URL_CLINICAL;
    vi.resetModules(); process.env.PG_URL_CLINICAL = url!.replace(/@[^/]+/, '@127.0.0.1:1');
    try {
      const { requestTick } = await import('../../src/lib/server/alert-outbox'), { workDone } = await import('../../src/lib/server/shutdown');
      expect(() => requestTick()).not.toThrow();
      await workDone();
    } finally { process.env.PG_URL_CLINICAL = url; }
  });
});
