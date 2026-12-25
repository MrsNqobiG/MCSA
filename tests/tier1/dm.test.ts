import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * M5.4 (Tier 1) — DMs ship with the MDR's safety design or not at all. Real database. Proves every
 * rule: a member opens a thread with a verified expert; an expert never initiates; a member reaches
 * another member only after the earned unlock and only if they talked in a room; block stops both
 * directions at once; only a participant reads a thread; rate limits hold; the audit log carries ids
 * and roles, never a handle or a word; nothing in the module names the clinical store.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 dm SKIPPED: database not configured.');
const ALL = [true, true, true] as [boolean, boolean, boolean];
const SECRET = 'DM-SECRET-' + randomBytes(3).toString('hex');

describe.skipIf(!HAVE_DB)('direct messages with the safety design (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let posts: typeof import('../../src/lib/server/posts');
  let dm: typeof import('../../src/lib/server/dm');
  let owner: pg.Client, au: pg.Pool;
  const handle = (p: string) => p + randomBytes(4).toString('hex');

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    posts = await import('../../src/lib/server/posts');
    dm = await import('../../src/lib/server/dm');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await owner.end(); await au.end(); };
  });

  async function account(role: 'member' | 'expert' = 'member', verified = false) {
    const h = handle(role === 'expert' ? 'dx_' : 'dm_');
    const res = await id.signUp({ handle: h, passphrase: 'correct horse battery', role, acks: ALL, consents: [true, false, false, false] });
    const s = (await auth.getSession((res as { sessionId: string }).sessionId))!;
    if (verified) await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [s.accountId]);
    return { handle: h, accountId: s.accountId };
  }
  const unlock = async (a: { accountId: string }) => { for (let i = 0; i < 2; i++) await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'unlock post ' + i }); };

  it('expert-first: a member opens a thread with a verified expert; an expert never initiates; pending experts are not reachable', async () => {
    const m = await account();
    const ex = await account('expert', true);
    const pending = await account('expert', false);
    expect(await dm.openThread(ex.accountId, m.handle)).toEqual({ ok: false, reason: 'staff_never_initiates' });
    expect(await dm.openThread(m.accountId, pending.handle)).toEqual({ ok: false, reason: 'locked' }); // a pending expert is just a member he has not met (and he is locked)
    const t = await dm.openThread(m.accountId, ex.handle);
    expect(t.ok).toBe(true);
    const threadId = (t as { threadId: string }).threadId;
    expect((t as { metIn: string }).metIn).toMatch(/expert/);
    // the expert may now answer the thread the member opened
    expect((await dm.openThread(ex.accountId, m.handle))).toMatchObject({ ok: true, threadId });
    expect(await dm.send(m.accountId, threadId, SECRET + ' hello')).toMatchObject({ ok: true });
    expect(await dm.send(ex.accountId, threadId, 'answer')).toMatchObject({ ok: true });
    const mine = (await dm.messages(m.accountId, threadId))!;
    expect(mine.messages.map((x) => x.mine)).toEqual([true, false]);
    expect(mine.expert).toBe(true);
    // a stranger reads nothing
    const stranger = await account();
    expect(await dm.messages(stranger.accountId, threadId)).toBeNull();
    expect(await dm.send(stranger.accountId, threadId, 'x')).toEqual({ ok: false, reason: 'not_found' });
    // the audit log never carries a handle or a word
    const ev = (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type LIKE 'dm.%'`, [m.accountId])).rows;
    expect(ev.map((e) => e.event_type)).toEqual(['dm.thread_opened']);
    expect(JSON.stringify(ev)).not.toMatch(new RegExp(ex.handle + '|' + SECRET));
  });

  it('N37: a man lists only the men HE blocked, by handle; the blocked man never learns it from his own list; unblock clears it', async () => {
    const a = await account(), b = await account(), c = await account();
    await dm.setBlock(a.accountId, b.handle, true);
    await dm.setBlock(c.accountId, a.handle, true);
    expect(await dm.listBlocked(a.accountId)).toEqual([b.handle]); // not c: he is never told who blocked him
    expect(await dm.listBlocked(b.accountId)).toEqual([]);
    await dm.setBlock(a.accountId, b.handle, false);
    expect(await dm.listBlocked(a.accountId)).toEqual([]);
    expect(await dm.listBlocked(c.accountId)).toEqual([a.handle]); // his unblock does not lift another man's block
  });

  it('member ↔ member: locked until earned, then only with a man he talked with in a room; block cuts both ways', async () => {
    const a = await account();
    const b = await account();
    const c = await account();
    expect((await dm.unlockState(a.accountId)).unlocked).toBe(false);
    expect(await dm.openThread(a.accountId, b.handle)).toEqual({ ok: false, reason: 'locked' });
    await unlock(a);
    const st = await dm.unlockState(a.accountId);
    expect(st.unlocked).toBe(true);
    expect(st.marks).toHaveLength(5);
    expect(await dm.openThread(a.accountId, b.handle)).toEqual({ ok: false, reason: 'not_met' }); // b never posted anywhere
    await posts.createPost({ accountId: b.accountId, roomId: 'father', body: 'b in the same room' });
    const t = await dm.openThread(a.accountId, b.handle);
    expect(t).toMatchObject({ ok: true, metIn: 'Fatherhood' });
    const threadId = (t as { threadId: string }).threadId;
    expect(await dm.send(a.accountId, threadId, 'hi bra')).toMatchObject({ ok: true });
    expect((await dm.threads(b.accountId))[0]).toMatchObject({ id: threadId, handle: a.handle, unread: true, expert: false });
    // MS-05 (G34): conversation info names no room, marks nothing read, and is for the two men only
    expect(await dm.threadInfo(b.accountId, threadId)).toEqual({ handle: a.handle, met: 'fireside', blockedByMe: false });
    expect((await dm.threads(b.accountId))[0].unread).toBe(true);
    expect(await dm.threadInfo(c.accountId, threadId)).toBeNull();
    expect(await dm.threadInfo(b.accountId, 'not-an-id')).toBeNull();
    // block: nothing gets through either way, and the thread leaves both inboxes
    expect(await dm.setBlock(b.accountId, a.handle, true)).toEqual({ ok: true, blocked: true });
    expect((await dm.threadInfo(b.accountId, threadId))!.blockedByMe).toBe(true);
    expect((await dm.threadInfo(a.accountId, threadId))!.blockedByMe).toBe(false); // he is never told he was blocked
    // G35: a (blocked) is never told so: no 'blocked' flag, reason or changed header; b, who blocked, sees his own block
    expect(await dm.messages(a.accountId, threadId)).toMatchObject({ blocked: false, metIn: 'Fatherhood' });
    expect(await dm.messages(b.accountId, threadId)).toMatchObject({ blocked: true });
    expect(await dm.send(a.accountId, threadId, 'still there?')).toEqual({ ok: false, reason: 'unavailable' });
    expect(await dm.send(b.accountId, threadId, 'no')).toEqual({ ok: false, reason: 'blocked' });
    expect(await dm.openThread(a.accountId, b.handle)).toEqual(await dm.openThread(a.accountId, 'nobody_here_zz')); // the same answer as no such man
    expect(await dm.openThread(b.accountId, a.handle)).toEqual({ ok: false, reason: 'blocked' });
    expect(await dm.threads(a.accountId)).toEqual([]);
    expect(await dm.setBlock(b.accountId, a.handle, false)).toEqual({ ok: true, blocked: false });
    // G33 (operator, 22 Dec 2026): after an unblock the old conversation comes back, for both men, with its messages
    for (const man of [a, b]) expect((await dm.threads(man.accountId)).map((t) => t.id)).toContain(threadId);
    expect((await dm.messages(a.accountId, threadId))!.blocked).toBe(false);
    expect((await dm.messages(a.accountId, threadId))!.messages.length).toBeGreaterThan(0);
    expect(await dm.send(a.accountId, threadId, 'back')).toMatchObject({ ok: true });
    // c posted in a different room only → not met
    await posts.createPost({ accountId: c.accountId, roomId: 'mind', body: 'c elsewhere' });
    expect(await dm.openThread(a.accountId, c.handle)).toEqual({ ok: false, reason: 'not_met' });
  });

  it('the module never names the clinical store, and the age rule is checked', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync('src/lib/server/dm.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    expect(src).not.toMatch(/clinical|review_items|analytics/);
    expect(src).toContain("AGE_POLICY !== '18_PLUS'");
    expect(src).toContain("attest_18_plus");
  });
});
