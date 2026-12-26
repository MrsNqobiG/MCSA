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
});
