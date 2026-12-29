import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import mp from '../../config/man-power.v0.json';
import dmCfg from '../../config/dm.v0.json';
import rallyCfg from '../../config/rally.v0.json';

/** F455 — two tabs at the same moment: a limit that is looked up first and written after must still hold. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 sent-at-once SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('sent at the same moment (Tier 1)', () => {
  let G: typeof import('../../src/lib/server/grootman-support'), C: typeof import('../../src/lib/server/contact'), ch: typeof import('../../src/lib/server/challenges'), db: pg.Client;
  beforeAll(async () => {
    [G, C, ch] = await Promise.all([import('../../src/lib/server/grootman-support'), import('../../src/lib/server/contact'), import('../../src/lib/server/challenges')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
    return async () => { await db.query(`DELETE FROM operational.rooms WHERE id LIKE 't-so%'`); await db.end(); };
  });
  const person = async () => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, ['so_' + randomBytes(4).toString('hex')])).rows[0].id as string;
  const room = async () => { const r = 't-so' + randomBytes(5).toString('hex'); await db.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive, wall) VALUES ($1, $2, 'x', 'open', false, false)`, [r, 'Room ' + r]); return r; };

  it('a grootman who asks to talk from two tabs asks once; his other notes to the team still go', async () => {
    const groot = await person(), man = await person();
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [man, groot]);
    expect(await Promise.all(Array.from({ length: 4 }, () => G.askTalk(groot, randomUUID())))).toEqual(['ok', 'ok', 'ok', 'ok']);
    expect(await C.myNotes(groot)).toHaveLength(1);
    expect(await C.sendNote(groot, { ref: randomUUID(), topic: 'grootman', words: 'synthetic: something else' })).toEqual({ ok: true });
    expect(await C.sendNote(groot, { ref: randomUUID(), topic: 'grootman', words: 'synthetic: something else' })).toEqual({ ok: true }); // his own words are never taken for a double
    expect(await C.myNotes(groot)).toHaveLength(3);
  });

  it('challenges from many Firesides at once: never more than the day\'s limit', async () => {
    const man = await person(), now = new Date(), many = mp.challenge.sentPerDay + 3;
    const pairs = await Promise.all(Array.from({ length: many }, async () => { const from = await room(), to = await room(); await db.query('INSERT INTO operational.room_members (room_id, account_id) VALUES ($1, $2)', [from, man]); return { from, to }; }));
    const r = await Promise.all(pairs.map((p) => ch.sendChallenge(man, { ...p, theme: 'braai' }, now)));
    expect(r.filter((x) => x.ok)).toHaveLength(mp.challenge.sentPerDay);
    expect(r.filter((x) => !x.ok)).toEqual(Array(3).fill({ ok: false, reason: 'sent_enough' }));
  });

  /** a man who signed up himself, with posts enough for private messages */
  const member = async (posts = 0) => {
    const [id, P] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/posts')]), handle = 'so_' + randomBytes(4).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    const ids: string[] = [];
    for (let i = 0; i < posts; i++) { const p = await P.createPost({ accountId: r.accountId, roomId: 'father', body: 'synthetic post ' + i }); if (p.ok) ids.push(p.postId); }
    return { handle, accountId: r.accountId, posts: ids };
  };

  it('F456: private messages sent all at once: never more new conversations a day, or messages an hour, than the limits', async () => {
    const dm = await import('../../src/lib/server/dm'), me = await member(2), men = await Promise.all(Array.from({ length: dmCfg.maxNewThreadsPerDay + 3 }, () => member()));
    for (const m of men) await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [m.accountId, me.accountId]);
    const open = await Promise.all(men.map((m) => dm.openThread(me.accountId, m.handle)));
    const on = open.flatMap((x) => (x.ok ? [x.threadId] : []));
    expect(open.filter((x) => !x.ok)).toEqual(Array(3).fill({ ok: false, reason: 'rate_limited' }));
    expect(on).toHaveLength(dmCfg.maxNewThreadsPerDay);
    const first = open.findIndex((x) => x.ok);
    expect(await Promise.all([dm.openThread(me.accountId, men[first].handle), dm.openThread(men[first].accountId, me.handle)])).toEqual([0, 1].map((i) => ({ ok: true, threadId: (open[first] as { threadId: string }).threadId, handle: i ? me.handle : men[first].handle }))); // one he has is always his
    await db.query(`INSERT INTO operational.dm_messages (thread_id, sender_id, body) SELECT $1, $2, 'synthetic' FROM generate_series(1, $3::int)`, [on[0], me.accountId, dmCfg.maxMessagesPerHour - 1]);
    const ref = randomUUID(), sent = await Promise.all([on[0], on[1], on[2], on[0]].map((t) => dm.send(me.accountId, t, 'synthetic hello')));
    expect(sent.filter((x) => x.ok)).toHaveLength(1); // across conversations too
    expect(sent.filter((x) => !x.ok)).toEqual(Array(3).fill({ ok: false, reason: 'rate_limited' }));
    // the same message twice at once, with one place left: one message, and neither press is told it was refused
    await db.query(`DELETE FROM operational.dm_messages WHERE id = (SELECT id FROM operational.dm_messages WHERE sender_id = $1 AND body = 'synthetic' LIMIT 1)`, [me.accountId]);
    const twice = await Promise.all([dm.send(me.accountId, on[1], 'synthetic once', ref), dm.send(me.accountId, on[1], 'synthetic once', ref)]);
    expect(twice[0]).toMatchObject({ ok: true }); expect(twice[1]).toEqual(twice[0]);
  });

  it('F456: rallies asked for on many posts at once: never more than the day\'s limit, and one asked for already is not refused', async () => {
    const rally = await import('../../src/lib/server/rally'), him = await member(rallyCfg.maxRequestsPerDay + 3), me = await person();
    const r = await Promise.all(him.posts.map((p) => rally.requestRally(me, p, true)));
    expect(r.filter((x) => x.ok)).toHaveLength(rallyCfg.maxRequestsPerDay);
    expect(r.filter((x) => !x.ok)).toEqual(Array(3).fill({ ok: false, reason: 'daily_cap' }));
    expect(await rally.requestRally(me, him.posts[r.findIndex((x) => x.ok)], true)).toEqual({ ok: true, asked: 1, mine: true });
  });
});
