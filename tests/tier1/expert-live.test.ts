import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomUUID, randomBytes } from 'node:crypto';

/**
 * L313 — the expert's live banner, server half (operator 20 Nov: "Both": server push while /expert is open, plus one
 * re-check on return). Tier 1. The design after the 20 Nov review: no Postgres NOTIFY (database-wide; any store role
 * could LISTEN and learn when crisis tickets arrive). Each process reads the queue's MARK through the clinical
 * credential on one tick, only while a stream is open, and every stream compares it with its own. The tick is driven
 * directly here (watchTick), so nothing depends on timing. The contract:
 *  - a new ticket, a check-in's ticket and a ticket RETURNED after a lapsed claim each reach an open stream as 'ticket';
 *  - a claim alone (fewer waiting) sends no 'ticket'; a claim followed by an arrival before the next tick still does;
 *  - events carry nothing about the man: no id, source, tier or word;
 *  - before any 'ticket' event the session is re-checked; a revoked one ends the stream with no event;
 *  - with no stream open there is no timer and no query; a throwing stream never stops another;
 *  - the route refuses anyone but a verified, MFA-enrolled expert with a plain 403; isStillVerifiedExpert is that rule;
 *  - at MAX_STREAMS_PER_SESSION the session's OLDEST stream is ended, never the new one.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 expert-live SKIPPED: database not configured. Not closable on a skip.');

type Ev = { event: string; data: string };
/** Read SSE events from a stream into an array, in the background. */
function collect(stream: ReadableStream<Uint8Array>) {
  const events: Ev[] = [];
  let ended = false;
  const reader = stream.getReader();
  const dec = new TextDecoder();
  let buf = '';
  (async () => {
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const block = buf.slice(0, i); buf = buf.slice(i + 2);
          events.push({ event: /^event: (.*)$/m.exec(block)?.[1] ?? 'message', data: /^data: (.*)$/m.exec(block)?.[1] ?? '' });
        }
      }
    } catch { /* cancelled */ }
    ended = true;
  })();
  return { events, ended: () => ended, cancel: () => reader.cancel(), count: (e: string) => events.filter((x) => x.event === e).length };
}
const until = async (cond: () => boolean, ms = 4000) => {
  const end = Date.now() + ms;
  while (!cond() && Date.now() < end) await new Promise((r) => setTimeout(r, 20));
  return cond();
};

describe.skipIf(!HAVE_DB)('expert live banner — server (Tier 1)', () => {
  let watch: typeof import('../../src/lib/server/queue-watch');
  let live: typeof import('../../src/lib/server/expert-stream');
  let triage: typeof import('../../src/lib/server/triage');
  let checkin: typeof import('../../src/lib/server/checkin');
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let cl: pg.Pool, owner: pg.Client;
  const ok = async () => true;

  /** Open a stream and wait for its hello (its own mark is then set and it is watching). */
  async function stream(stillExpert: (s: string) => Promise<boolean> = ok, sessionId = randomUUID()) {
    const c = collect(await live.openExpertStream({ sessionId, stillExpert }));
    expect(await until(() => c.count('hello') === 1)).toBe(true);
    return c;
  }
  /** One tick, then let the per-stream session checks settle. */
  const tick = async () => { await watch.watchTick(); await new Promise((r) => setTimeout(r, 80)); };

  beforeAll(async () => {
    watch = await import('../../src/lib/server/queue-watch');
    live = await import('../../src/lib/server/expert-stream');
    triage = await import('../../src/lib/server/triage');
    checkin = await import('../../src/lib/server/checkin');
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await cl.end(); await owner.end(); };
  });

  it('hello carries the queue mark, the same definition the /expert load uses', async () => {
    const c = await stream();
    try {
      const hello = JSON.parse(c.events.find((e) => e.event === 'hello')!.data);
      expect(hello).toEqual(await watch.queueMark());
      expect(Object.keys(hello).sort()).toEqual(['entered', 'latest', 'open']); // three short values: no list of who waits, no id
    } finally { await c.cancel(); }
  });

  it('a new help request reaches an open stream as an empty "ticket" event', async () => {
    const c = await stream();
    try {
      await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', text: 'words that must never travel' });
      await tick();
      expect(c.count('ticket')).toBe(1);
      const after = c.events.slice(1);
      expect(JSON.stringify(after)).not.toMatch(/words that must never travel|not_safe|"help"|tier|[0-9a-f]{8}-[0-9a-f]{4}-/);
      expect(after.every((e) => e.data === '{}')).toBe(true);
    } finally { await c.cancel(); }
  });

  it('a check-in\'s ticket reaches it too', async () => {
    const c = await stream();
    try {
      const res = await id.signUp({ handle: 'el_' + randomBytes(4).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
      const s = (await auth.getSession((res as { sessionId: string }).sessionId))!;
      await checkin.storeCheckin(s.accountId, 'heavy');
      await tick();
      expect(c.count('ticket')).toBe(1);
    } finally { await c.cancel(); }
  });

  it('a ticket returned after a lapsed claim counts as waiting again', async () => {
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'claimed', claimed_by = $2, claimed_at = now(), lease_until = now() - interval '1 minute' WHERE id = $1`, [t.ticketId, randomUUID()]);
    const c = await stream();
    try {
      await triage.sweepTimeouts(); // the lapsed lease returns it to the queue with a new round
      await tick();
      expect(c.count('ticket')).toBe(1);
    } finally { await c.cancel(); }
  });

  it('a claim alone sends no "ticket"; a claim followed by an arrival before the next tick still does', async () => {
    const a = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    const c = await stream();
    try {
      await triage.claimTicket(a.ticketId, randomUUID());
      await tick();
      expect(c.count('ticket')).toBe(0);
      expect(c.count('ping')).toBeGreaterThanOrEqual(1); // the queue was checked
      const b = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
      await tick(); // b is now part of the stream's mark
      expect(c.count('ticket')).toBe(1);
      const before = await watch.queueMark();
      await triage.claimTicket(b.ticketId, randomUUID()); // one leaves the queue...
      await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' }); // ...and one arrives, before the tick
      expect((await watch.queueMark()).open).toBe(before.open); // the count alone cannot see it: only 'latest' moves
      await tick();
      expect(c.count('ticket')).toBe(2);
    } finally { await c.cancel(); }
  });

  // L970: the banner compared how many wait and how new the newest is. A request that didn't look newer, with another claimed between
  // the same two checks, was missed until the page was loaded again. What counts is which requests wait.
  const ASK = { raisedBy: null, source: 'help', hint: 'not_safe' } as const;
  /** The real insert, in a transaction that began before others were saved and is saved after them. */
  async function savedLate() {
    const c = await cl.connect();
    await c.query('BEGIN');
    const t = await triage.insertTicket(c, ASK);
    return { id: t.ticketId, save: async () => { await c.query('COMMIT'); c.release(); } };
  }
  it('L970: saved late, and one claimed between the same two checks: it speaks, once', async () => {
    const a = await savedLate(), b = await triage.raiseTicket(ASK), c = await stream();
    try {
      await a.save();
      await triage.claimTicket(b.ticketId, randomUUID());
      for (let i = 0; i < 3; i++) await tick();
      expect(c.count('ticket')).toBe(1);
    } finally { await c.cancel(); }
  });
  it('L970: in the same millisecond as the newest, and one claimed between the same two checks: it speaks, once', async () => {
    const old = await triage.raiseTicket(ASK), b = await triage.raiseTicket(ASK);
    const at = (id: string, us: number) => cl.query(`UPDATE clinical.crisis_tickets SET created_at = date_trunc('milliseconds', (SELECT created_at FROM clinical.crisis_tickets WHERE id = $2)) + make_interval(secs => $3::float8 / 1000000) WHERE id = $1`, [id, b.ticketId, us]);
    await at(b.ticketId, 100);
    const c = await stream();
    try {
      await at((await triage.raiseTicket(ASK)).ticketId, 300);
      await triage.claimTicket(old.ticketId, randomUUID());
      for (let i = 0; i < 3; i++) await tick();
      expect(c.count('ticket')).toBe(1);
    } finally { await c.cancel(); }
  });
  it('L970: one that comes back while another is claimed speaks, though it was there before; a timeout round on one still waiting does not', async () => {
    const a = await triage.raiseTicket(ASK), b = await triage.raiseTicket(ASK), who = randomUUID();
    const c = await stream();
    try {
      await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = $1`, [b.ticketId]);
      await triage.sweepTimeouts(); // still waiting, now on the backup list
      await triage.claimTicket(a.ticketId, who);
      await tick();
      expect(c.count('ticket')).toBe(0);
      expect(await triage.handBackHeld(a.ticketId, who)).toBe(true);
      await triage.claimTicket(b.ticketId, randomUUID());
      await tick(); await tick();
      expect(c.count('ticket')).toBe(1);
    } finally { await c.cancel(); }
  });
  it('L970: between the page\'s list and "hello": late, same millisecond or back again all count; a claim alone does not', async () => {
    const hello = async () => { const c = await stream(); await c.cancel(); return JSON.parse(c.events.find((e) => e.event === 'hello')!.data); };
    const a = await savedLate(), b = await triage.raiseTicket(ASK);
    let page = await watch.queueMark();
    await a.save();
    await triage.claimTicket(b.ticketId, randomUUID());
    expect(watch.arrived(page, await hello()), 'saved late').toBe(true);
    page = await watch.queueMark();
    expect(watch.arrived(page, await hello()), 'nothing happened').toBe(false);
    await triage.claimTicket(a.id, randomUUID());
    expect(watch.arrived(page, await hello()), 'only a claim').toBe(false);
    const d = await triage.raiseTicket(ASK), who = randomUUID();
    await triage.claimTicket(d.ticketId, who);
    const e = await triage.raiseTicket(ASK);
    page = await watch.queueMark();
    await triage.handBackHeld(d.ticketId, who);
    await cl.query(`UPDATE clinical.crisis_tickets SET round_started_at = (SELECT created_at FROM clinical.crisis_tickets WHERE id = $2) WHERE id = $1`, [d.ticketId, e.ticketId]);
    await triage.claimTicket(e.ticketId, randomUUID());
    expect(watch.arrived(page, await hello()), 'back again, no newer than the newest').toBe(true);
  });
  it('L970: one query for a check, however many streams are open', async () => {
    const cs = [await stream(), await stream(), await stream()];
    try {
      const before = watch._watchQueries();
      await tick();
      expect(watch._watchQueries()).toBe(before + 1);
      for (const c of cs) expect(c.count('ping')).toBe(1);
    } finally { for (const c of cs) await c.cancel(); }
  });

  it('before a "ticket" event the session is re-checked: a revoked one ends the stream with no event', async () => {
    let still = true;
    const c = await stream(async () => still);
    still = false;
    await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    await tick();
    expect(await until(() => c.ended())).toBe(true);
    expect(c.count('ticket')).toBe(0);
  });

  it('with no ticket, the session is still re-checked every few ticks: a revoked one stops getting pings', async () => {
    let still = true;
    const c = await stream(async () => still);
    still = false;
    for (let i = 0; i < live.SESSION_CHECK_EVERY; i++) await tick();
    expect(await until(() => c.ended())).toBe(true);
    expect(c.count('ticket')).toBe(0);
  });

  it('a stream that throws never stops another, and with no stream open there is no timer and no query', async () => {
    const good = await stream();
    const bad = await stream(async () => { throw new Error('boom'); });
    try {
      await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
      await tick();
      expect(good.count('ticket')).toBe(1);
      expect(await until(() => bad.ended())).toBe(true); // a failed check ends that stream only
    } finally { await good.cancel(); }
    expect(await until(() => watch.watcherCount() === 0)).toBe(true);
    expect(watch._timerRunning()).toBe(false);
    const before = watch._watchQueries();
    await watch.watchTick();
    expect(watch._watchQueries()).toBe(before);
  });

  it('isStillVerifiedExpert is the route\'s rule: a verified, enrolled expert\'s live session, and not after sign-out', async () => {
    const res = await id.signUp({ handle: 'elx_' + randomBytes(4).toString('hex'), passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, true, false, false] });
    const sid = (res as { sessionId: string }).sessionId;
    const acct = (await auth.getSession(sid))!.accountId;
    expect(await live.isStillVerifiedExpert(sid)).toBe(false); // pending
    await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [acct]);
    expect(await live.isStillVerifiedExpert(sid)).toBe(false); // no second factor
    await owner.query(`UPDATE operational.accounts SET mfa_totp_enc = $2 WHERE id = $1`, [acct, randomBytes(40)]);
    expect(await live.isStillVerifiedExpert(sid)).toBe(true);
    await auth.signOut(sid);
    expect(await live.isStillVerifiedExpert(sid)).toBe(false);
  });

  it('the route refuses with a plain 403 (never a redirect) anyone but a verified, MFA-enrolled expert', async () => {
    const { GET } = await import('../../src/routes/expert/stream/+server');
    const base = { id: randomUUID(), accountId: randomUUID(), handle: 'x', mfaEnrolled: true };
    const cases: [string, App.Locals['session']][] = [
      ['signed out', null],
      ['a member', { ...base, role: 'member', expertStatus: 'none' }],
      ['a pending expert', { ...base, role: 'expert', expertStatus: 'pending' }],
      ['a moderator', { ...base, role: 'moderator', expertStatus: 'none' }],
      ['an admin', { ...base, role: 'admin', expertStatus: 'none' }],
      ['a verified expert with no second factor', { ...base, role: 'expert', expertStatus: 'verified', mfaEnrolled: false }]
    ];
    for (const [who, session] of cases) {
      const res = await GET({ locals: { session } } as never);
      expect(res.status, who).toBe(403);
      expect(res.headers.get('content-type'), who).not.toContain('event-stream');
    }
    const okRes = await GET({ locals: { session: { ...base, role: 'expert', expertStatus: 'verified' } } } as never);
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('content-type')).toContain('text/event-stream');
    expect(okRes.headers.get('cache-control')).toContain('no-store');
    await okRes.body?.cancel();
  });

  it('at the cap the session\'s OLDEST stream ends, never the new one; other sessions are untouched', async () => {
    const sid = randomUUID();
    const open: ReturnType<typeof collect>[] = [];
    for (let i = 0; i < live.MAX_STREAMS_PER_SESSION; i++) open.push(await stream(ok, sid));
    const other = await stream(ok, randomUUID());
    const extra = await stream(ok, sid);
    try {
      expect(await until(() => open[0].ended())).toBe(true);
      expect(open.slice(1).every((c) => !c.ended())).toBe(true);
      expect(extra.ended()).toBe(false);
      expect(other.ended()).toBe(false);
    } finally { for (const c of [...open, other, extra]) await c.cancel(); }
  });
});
