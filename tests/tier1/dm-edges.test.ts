import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import dmCfg from '../../config/dm.v0.json';

/**
 * L800: what planted bugs in dm.ts got past every other test. The five marks a man sees on his way to messages, who is
 * treated as staff, and what a broken address or an account that is gone answers. Real database, synthetic men.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 dm-edges SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('direct messages, the edges (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let dm: typeof import('../../src/lib/server/dm');
  let owner: pg.Pool;
  const days = dmCfg.unlock.minAccountDays;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    dm = await import('../../src/lib/server/dm');
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    return async () => { await owner.end(); };
  });
  afterEach(() => { dmCfg.unlock.minAccountDays = days; });

  const man = async (role = 'member', expertStatus = 'none') => {
    const handle = 'de_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('sign-up failed');
    if (role !== 'member' || expertStatus !== 'none') await owner.query(`UPDATE operational.accounts SET role = $2, expert_status = $3 WHERE id = $1`, [r.accountId, role, expertStatus]);
    return { handle, accountId: r.accountId };
  };
  const post = async (a: { accountId: string }) => expect(await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'a synthetic post' })).toMatchObject({ ok: true });
  const marks = async (a: { accountId: string }) => (await dm.unlockState(a.accountId)).marks;

  it('each of the five marks turns on for its own reason, and only all five open messages', async () => {
    const a = await man();
    await owner.query(`DELETE FROM operational.room_members WHERE account_id = $1`, [a.accountId]);
    expect(await marks(a)).toEqual([false, false, false, false, true]);
    await post(a);
    await owner.query(`DELETE FROM operational.room_members WHERE account_id = $1`, [a.accountId]);
    expect(await marks(a)).toEqual([true, false, true, false, true]);
    await post(a);
    await owner.query(`DELETE FROM operational.room_members WHERE account_id = $1`, [a.accountId]);
    expect(await dm.unlockState(a.accountId)).toEqual({ unlocked: false, marks: [true, true, true, false, true] });
    await owner.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ('father', $1)`, [a.accountId]);
    expect(await dm.unlockState(a.accountId)).toEqual({ unlocked: true, marks: [true, true, true, true, true] });
    dmCfg.unlock.minAccountDays = 1; // the operator may raise it: then a new account waits
    expect(await dm.unlockState(a.accountId)).toEqual({ unlocked: false, marks: [true, true, true, true, false] });
  });

  it('a moderator, an admin and a verified expert are not made to earn it; nobody else is let off', async () => {
    const state = async (role: string, st = 'none') => (await dm.unlockState((await man(role, st)).accountId)).unlocked;
    expect([await state('moderator'), await state('admin'), await state('expert', 'verified')]).toEqual([true, true, true]);
    expect([await state('member'), await state('expert', 'pending'), await state('expert', 'declined'), await state('member', 'verified')]).toEqual([false, false, false, false]);
  });

  it('an account that is not there has earned nothing', async () => {
    expect(await dm.unlockState(randomUUID())).toEqual({ unlocked: false, marks: [false, false, false, false, false] });
  });

  it('neither a moderator nor an admin starts a conversation; a man who once was an expert is one of the men', async () => {
    const m = await man();
    for (const role of ['moderator', 'admin']) expect(await dm.openThread((await man(role)).accountId, m.handle), role).toEqual({ ok: false, reason: 'staff_never_initiates' });
    await post(m); await post(m);
    expect(await dm.openThread(m.accountId, (await man('member', 'verified')).handle)).toEqual({ ok: false, reason: 'not_met' });
  });

  it('only a verified expert is shown as one, in his inbox and on the conversation; staff see that the man came to them', async () => {
    const m = await man(), started = async (o: { accountId: string }) => (await owner.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1) RETURNING id`, [m.accountId, o.accountId])).rows[0].id as string;
    for (const [role, checks, expert, staff] of [['expert', 'verified', true, true], ['expert', 'pending', false, false], ['member', 'verified', false, false], ['moderator', 'none', false, true]] as const) {
      const o = await man(role, checks), id = await started(o), who = `${role}, ${checks}`;
      expect((await dm.threads(m.accountId)).find((x) => x.id === id), who).toMatchObject({ handle: o.handle, expert });
      expect((await dm.threads(o.accountId))[0], who).toMatchObject({ handle: m.handle, expert: false });
      expect(await dm.threadInfo(m.accountId, id), who).toEqual({ handle: o.handle, met: expert ? 'expert' : null, blockedByMe: false });
      expect(await dm.threadInfo(o.accountId, id), who).toEqual({ handle: m.handle, met: staff ? 'reached_out' : null, blockedByMe: false });
    }
  });

  it('a broken conversation or message id is answered, never a fault: also a real id with something before or after it', async () => {
    const m = await man(), real = randomUUID();
    for (const bad of ['nonsense', 'x' + real, real + 'x']) {
      expect(await dm.messages(m.accountId, bad), bad).toBeNull();
      expect(await dm.send(m.accountId, bad, 'words'), bad).toEqual({ ok: false, reason: 'not_found' });
      expect(await dm.removeThread(m.accountId, bad), bad).toBe(false);
    }
  });

  const talk = async () => {
    const a = await man(), b = await man();
    const r = await owner.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1) RETURNING id`, [a.accountId, b.accountId]);
    return { a, b, id: r.rows[0].id as string };
  };
  const fill = (thread: string, sender: string, n: number, ago = '2 hours') => owner.query(
    `INSERT INTO operational.dm_messages (thread_id, sender_id, body, created_at) SELECT $1, $2, 'm' || n, now() - $4::interval + make_interval(secs => n) FROM generate_series(1, $3::int) n`, [thread, sender, n, ago]);

  it('"earlier messages" shows only when there are some: exactly one page has none, one more message has', async () => {
    const { a, b, id: t } = await talk();
    await fill(t, b.accountId, dmCfg.page);
    const one = await dm.messages(a.accountId, t);
    expect([one?.earlier, one?.messages.length, one?.messages[0].body]).toEqual([false, dmCfg.page, 'm1']);
    await owner.query(`INSERT INTO operational.dm_messages (thread_id, sender_id, body) VALUES ($1, $2, 'the newest')`, [t, b.accountId]);
    const two = await dm.messages(a.accountId, t);
    expect([two?.earlier, two?.messages.length, two?.messages[0].body, two?.messages.at(-1)?.body]).toEqual([true, dmCfg.page, 'm2', 'the newest']);
    const older = await dm.messages(a.accountId, t, two!.messages[0].id);
    expect([older?.earlier, older?.messages.map((m) => m.body)]).toEqual([false, ['m1']]);
    for (const bad of ['', 'nonsense', two!.messages[0].id + 'x']) expect(await dm.messages(a.accountId, t, bad), `"${bad}" as the place to read from`).toBeNull();
  });

  it('a message id that is broken, or another man\'s, changes and deletes nothing', async () => {
    const { a, b, id: t } = await talk();
    const his = await dm.send(b.accountId, t, 'his words');
    if (!his.ok) throw new Error(his.reason);
    for (const bad of ['nonsense', his.id + 'x', his.id, randomUUID()]) {
      expect(await dm.editMessage(a.accountId, t, bad, 'changed'), bad).toEqual({ ok: false, reason: 'not_found' });
      expect(await dm.deleteMessage(a.accountId, t, bad), bad).toEqual({ ok: false, reason: 'not_found' });
    }
    expect((await dm.messages(b.accountId, t))?.messages.map((m) => [m.body, m.edited, m.deleted])).toEqual([['his words', false, false]]);
  });

  it('the longest message goes, one letter more does not; spaces around it do not count, and nothing but spaces is nothing', async () => {
    const { a, id: t } = await talk(), full = 'a'.repeat(dmCfg.maxBody);
    const sent = await dm.send(a.accountId, t, ` \u0000${full} `);
    if (!sent.ok) throw new Error(sent.reason);
    expect((await dm.messages(a.accountId, t))?.messages[0].body).toBe(full);
    for (const write of [(w: string) => dm.send(a.accountId, t, w), (w: string) => dm.editMessage(a.accountId, t, sent.id, w)]) {
      expect(await write(full + 'a')).toEqual({ ok: false, reason: 'too_long' });
      expect(await write(' \u0000 ')).toEqual({ ok: false, reason: 'empty' });
    }
    expect(await dm.editMessage(a.accountId, t, sent.id, ` ${'b'.repeat(dmCfg.maxBody)}\u0000 `)).toEqual({ ok: true, changed: true });
  });

  it('the hourly cap: the last one allowed goes, the next waits, and messages over an hour old do not count', async () => {
    const { a, id: t } = await talk();
    await fill(t, a.accountId, 5, '3 hours');
    await fill(t, a.accountId, dmCfg.maxMessagesPerHour - 1, '50 minutes');
    const ref = randomUUID(), last = await dm.send(a.accountId, t, 'the last one', ref);
    expect(last.ok).toBe(true);
    expect(await dm.send(a.accountId, t, 'one too many')).toEqual({ ok: false, reason: 'rate_limited' });
    expect(await dm.send(a.accountId, t, 'the last one', ref), 'the same message again after a lost answer is still "sent"').toEqual(last);
  });

  it('he cannot block himself or a man who is not there', async () => {
    const a = await man();
    for (const h of [a.handle, a.handle.toUpperCase(), 'nobody_' + randomBytes(4).toString('hex')]) expect(await dm.setBlock(a.accountId, h, true), h).toEqual({ ok: false, reason: 'not_found' });
    expect(await dm.listBlocked(a.accountId)).toEqual([]);
  });
});
