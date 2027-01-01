import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import dmCfg from '../../config/dm.v0.json';
import rallyCfg from '../../config/rally.v0.json';

/**
 * L814 / L878 (Tier 1): a limit holds when a man asks several times at the same moment, and what already landed is never
 * called refused. Real database, synthetic men.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 same-moment SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('limits hold when asked at the same moment (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let dm: typeof import('../../src/lib/server/dm');
  let rally: typeof import('../../src/lib/server/rally');
  let fc: typeof import('../../src/lib/server/fireside-community');
  let auth: typeof import('../../src/lib/server/auth');
  let triage: typeof import('../../src/lib/server/triage');
  let owner: pg.Pool;
  const was = { threads: dmCfg.maxNewThreadsPerDay, messages: dmCfg.maxMessagesPerHour, rallies: rallyCfg.maxRequestsPerDay };
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    dm = await import('../../src/lib/server/dm');
    rally = await import('../../src/lib/server/rally');
    fc = await import('../../src/lib/server/fireside-community');
    auth = await import('../../src/lib/server/auth');
    triage = await import('../../src/lib/server/triage');
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    await posts.ensureRooms();
    return async () => { await owner.end(); };
  });
  afterEach(() => { dmCfg.maxNewThreadsPerDay = was.threads; dmCfg.maxMessagesPerHour = was.messages; rallyCfg.maxRequestsPerDay = was.rallies; });

  const man = async (pro = false) => {
    const handle = 'sm_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('sign-up failed');
    if (pro) await owner.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [r.accountId]);
    return { handle, accountId: r.accountId };
  };
  /** men he may open a conversation with at once: pros he has a confirmed session with */
  const pros = async (m: { accountId: string }, n: number) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const ex = await man(true);
      await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, status) VALUES ($1, $2, 'Text', 'Mon', '10:00', 'confirmed')`, [m.accountId, ex.accountId]);
      out.push(ex);
    }
    return out;
  };
  const count = async (sql: string, v: unknown[]) => (await owner.query(`SELECT count(*)::int AS n FROM operational.${sql}`, v)).rows[0].n as number;
  const reasons = (rs: { ok: boolean; reason?: string }[]) => rs.filter((r) => !r.ok).map((r) => r.reason);

  it('new conversations: five at once with room for two opens two', async () => {
    const m = await man(), five = await pros(m, 5);
    dmCfg.maxNewThreadsPerDay = 2;
    const got = await Promise.all(five.map((p) => dm.openThread(m.accountId, p.handle)));
    expect(reasons(got)).toEqual(['rate_limited', 'rate_limited', 'rate_limited']);
    expect(await count('dm_threads WHERE opened_by = $1', [m.accountId])).toBe(2);
  });

  it('the same conversation opened twice at once, in the last place there is: both get it', async () => {
    const m = await man(), [p] = await pros(m, 1);
    dmCfg.maxNewThreadsPerDay = 1;
    const [x, y] = await Promise.all([dm.openThread(m.accountId, p.handle), dm.openThread(m.accountId, p.handle)]);
    expect(x).toMatchObject({ ok: true, handle: p.handle });
    expect(y).toEqual(x);
    expect(await count(`dm_threads WHERE opened_by = $1`, [m.accountId])).toBe(1);
  });

  it('messages: six at once with room for three sends three, across two conversations', async () => {
    const m = await man(), two = await pros(m, 2);
    const t: string[] = [];
    for (const p of two) t.push(((await dm.openThread(m.accountId, p.handle)) as { threadId: string }).threadId);
    dmCfg.maxMessagesPerHour = 3;
    const got = await Promise.all([0, 1, 2, 3, 4, 5].map((i) => dm.send(m.accountId, t[i % 2], 'word ' + i, randomUUID())));
    expect(reasons(got)).toEqual(['rate_limited', 'rate_limited', 'rate_limited']);
    expect(await count('dm_messages WHERE sender_id = $1', [m.accountId])).toBe(3);
  });

  it('the same message sent twice at once, in the last place there is: it landed, and both are told so', async () => {
    const m = await man(), [p, q] = await pros(m, 2);
    const t = ((await dm.openThread(m.accountId, p.handle)) as { threadId: string }).threadId;
    const other = ((await dm.openThread(m.accountId, q.handle)) as { threadId: string }).threadId;
    dmCfg.maxMessagesPerHour = 1;
    const ref = randomUUID();
    const [x, y] = await Promise.all([dm.send(m.accountId, t, 'once', ref), dm.send(m.accountId, t, 'once', ref)]);
    expect(x).toMatchObject({ ok: true });
    expect(y).toEqual(x);
    expect(await count('dm_messages WHERE sender_id = $1', [m.accountId])).toBe(1);
    // one reference used in two conversations at once: one of them has it, the other is told it is not his
    dmCfg.maxMessagesPerHour = 5;
    const ref2 = randomUUID();
    const both = await Promise.all([dm.send(m.accountId, t, 'here', ref2), dm.send(m.accountId, other, 'there', ref2)]);
    expect(reasons(both)).toEqual(['bad_ref']);
  });

  it('one man at his limit never holds up or uses up another man\'s', async () => {
    const a = await man(), b = await man(), [p] = await pros(a, 1), [q] = await pros(b, 1);
    const ta = ((await dm.openThread(a.accountId, p.handle)) as { threadId: string }).threadId, tb = ((await dm.openThread(b.accountId, q.handle)) as { threadId: string }).threadId;
    dmCfg.maxMessagesPerHour = 1;
    const got = await Promise.all([dm.send(a.accountId, ta, 'a1'), dm.send(b.accountId, tb, 'b1'), dm.send(a.accountId, ta, 'a2'), dm.send(b.accountId, tb, 'b2')]);
    expect(got.filter((r) => r.ok)).toHaveLength(2);
    for (const m of [a, b]) expect(await count('dm_messages WHERE sender_id = $1', [m.accountId])).toBe(1);
  });

  it('rally asks: five at once with room for two asks two; the same ask twice at once is one, and no refusal', async () => {
    const author = await man(), m = await man();
    const six = [];
    for (let i = 0; i < 6; i++) six.push(((await posts.createPost({ accountId: author.accountId, roomId: 'father', body: 'a post ' + i })) as { postId: string }).postId);
    rallyCfg.maxRequestsPerDay = 2;
    const got = await Promise.all(six.slice(0, 5).map((p) => rally.requestRally(m.accountId, p, true)));
    expect(reasons(got)).toEqual(['daily_cap', 'daily_cap', 'daily_cap']);
    expect(await count('rally_requests WHERE account_id = $1', [m.accountId])).toBe(2);
    rallyCfg.maxRequestsPerDay = 3;
    const twice = await Promise.all([rally.requestRally(m.accountId, six[5], true), rally.requestRally(m.accountId, six[5], true)]);
    expect(twice).toEqual([{ ok: true, asked: 1, mine: true }, { ok: true, asked: 1, mine: true }]);
    expect(await count('rally_requests WHERE account_id = $1', [m.accountId])).toBe(3);
  });

  it('Fireside asks: six at once leaves three open', async () => {
    const m = await man();
    const got = await Promise.all([0, 1, 2, 3, 4, 5].map((i) => fc.requestFireside(m.accountId, { name: 'Morning Runs ' + i, purpose: 'to run', language: 'English' })));
    expect(reasons(got)).toEqual(['too_many_open', 'too_many_open', 'too_many_open']);
    expect(await count(`fireside_requests WHERE account_id = $1 AND status = 'requested'`, [m.accountId])).toBe(3);
  });

  it('his 40 messages at once, stuck behind a slow turn, hold up nobody else: a session check and "I\'m not safe" are answered', async () => {
    const a = await man(), b = await man(), [p] = await pros(a, 1);
    const t = ((await dm.openThread(a.accountId, p.handle)) as { threadId: string }).threadId;
    const s = await auth.createSession(b.accountId);
    dmCfg.maxMessagesPerHour = 3;
    const slow = await owner.connect(); // another server is in the middle of his turn
    let sent: ReturnType<typeof dm.send>[] = [];
    try {
      await slow.query('BEGIN');
      await slow.query(`SELECT pg_advisory_xact_lock(hashtext('dm-send'), hashtext($1))`, [a.accountId]);
      sent = Array.from({ length: 40 }, (_, i) => dm.send(a.accountId, t, 'word ' + i, randomUUID()));
      await expect.poll(async () => (await owner.query(`SELECT count(*)::int AS n FROM pg_locks WHERE locktype = 'advisory' AND NOT granted`)).rows[0].n, { timeout: 5000 }).toBeGreaterThan(0);
      await new Promise((r) => setTimeout(r, 300)); // every one of his that can take a connection has it by now
      const from = performance.now();
      expect((await auth.getSession(s))?.accountId).toBe(b.accountId);
      expect(await triage.raiseTicket({ raisedBy: b.accountId, source: 'help', hint: 'not_safe', clientRef: randomUUID() })).toMatchObject({ tier: 1 });
      expect(performance.now() - from).toBeLessThan(1500); // they wait for nothing; with every connection taken it was 4 seconds and an error
    } finally { await slow.query('ROLLBACK'); slow.release(); }
    const got = await Promise.all(sent);
    expect(got.filter((r) => r.ok)).toHaveLength(3);
    expect(new Set(reasons(got))).toEqual(new Set(['rate_limited']));
  });

  it('one that fails in his line does not stop the next, and an empty line is forgotten', async () => {
    const { oneTurn, waitingLines } = await import('../../src/lib/server/one-turn');
    const order: number[] = [];
    const got = await Promise.allSettled([
      oneTurn('test', 'x', async () => { order.push(1); throw new Error('no'); }),
      oneTurn('test', 'x', async (q) => { order.push(2); return (await q.query('SELECT 2 AS n')).rows[0].n; }),
      oneTurn('test', 'x', async () => { order.push(3); return 3; })
    ]);
    expect(got.map((r) => (r.status === 'fulfilled' ? r.value : r.reason.message))).toEqual(['no', 2, 3]);
    expect(order).toEqual([1, 2, 3]);
    await new Promise((r) => setTimeout(r, 0));
    expect(waitingLines()).toBe(0);
  });
});
