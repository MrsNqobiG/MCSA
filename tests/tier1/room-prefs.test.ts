import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L607 (W6, A18 Room settings): his switches per room are saved and DO what they say. "Notify me" gates that room's
 * notifications (reactions on his posts, replies to them); "Show this room on my profile" governs what other men see;
 * "Show my check-in colour here" is saved OFF by default (operator 10 Nov: "Hidden by default"). A private Fireside or the
 * sensitive room is never shown on a profile, whatever the switch says. Real database; written first.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 room-prefs SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('room settings (A18)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let prefs: typeof import('../../src/lib/server/room-prefs');
  let reactions: typeof import('../../src/lib/server/reactions');
  let rights: typeof import('../../src/lib/server/rights');
  let op: pg.Pool;

  const join = async () => {
    const handle = 'RP_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { ...res, handle };
  };
  const roomsNotified = async (accountId: string) =>
    (await op.query(`SELECT ref FROM operational.notifications WHERE account_id = $1`, [accountId])).rows.map((r) => r.ref as string);
  const settle = () => new Promise((r) => setTimeout(r, 150)); // notify() is fire-and-forget

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    prefs = await import('../../src/lib/server/room-prefs');
    reactions = await import('../../src/lib/server/reactions');
    rights = await import('../../src/lib/server/rights');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    await posts.ensureRooms();
    return async () => { await op.end(); };
  });

  it('defaults: notify on, colour OFF (hidden by default), on my profile', async () => {
    const a = await join();
    expect(await prefs.getPrefs(a.accountId, 'father')).toEqual({ notify: true, moodRing: false, showOnProfile: true });
  });

  it('a switch is saved and read back; an unknown room or switch is refused', async () => {
    const a = await join();
    expect(await prefs.setPref(a.accountId, 'father', 'notify', false)).toEqual({ ok: true, prefs: { notify: false, moodRing: false, showOnProfile: true } });
    expect(await prefs.setPref(a.accountId, 'father', 'moodRing', true)).toMatchObject({ ok: true, prefs: { moodRing: true } });
    expect(await prefs.getPrefs(a.accountId, 'father')).toEqual({ notify: false, moodRing: true, showOnProfile: true });
    expect(await prefs.getPrefs(a.accountId, 'money')).toEqual({ notify: true, moodRing: false, showOnProfile: true }); // per room
    expect(await prefs.setPref(a.accountId, 'nope', 'notify', false)).toEqual({ ok: false, reason: 'bad_room' });
    expect(await prefs.setPref(a.accountId, 'father', 'dmOpen' as never, false)).toEqual({ ok: false, reason: 'bad_switch' });
  });

  it('"Notify me" off: a reaction on his post in THAT room tells him nothing; in another room it still does', async () => {
    const a = await join(), b = await join();
    const quiet = await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'quiet room post' });
    const loud = await posts.createPost({ accountId: a.accountId, roomId: 'money', body: 'loud room post' });
    if (!quiet.ok || !loud.ok) throw new Error('post failed');
    await prefs.setPref(a.accountId, 'father', 'notify', false);
    await reactions.setReaction(b.accountId, quiet.postId, 'respect', true);
    await reactions.setReaction(b.accountId, loud.postId, 'respect', true);
    await settle();
    const refs = await roomsNotified(a.accountId);
    expect(refs).toContain(loud.postId);
    expect(refs).not.toContain(quiet.postId);
  });

  it('"Notify me" off: a reply to his post in that room tells him nothing', async () => {
    const a = await join(), b = await join();
    const p = await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'a post' });
    if (!p.ok) throw new Error('post failed');
    await prefs.setPref(a.accountId, 'father', 'notify', false);
    const r = await posts.createPost({ accountId: b.accountId, roomId: 'father', body: 'a reply', parentId: p.postId });
    if (!r.ok) throw new Error('reply failed');
    await settle();
    expect(await roomsNotified(a.accountId)).not.toContain(r.postId);
  });

  it('his profile for other men: rooms he is in and shows; a hidden one, the sensitive room and a Fireside never', async () => {
    const a = await join(), viewer = await join();
    for (const r of ['father', 'money', 'bmj']) await posts.joinRoom(a.accountId, r);
    await prefs.setPref(a.accountId, 'money', 'showOnProfile', false);
    await prefs.setPref(a.accountId, 'bmj', 'showOnProfile', true); // the switch cannot put it on a profile
    expect(await prefs.profileRooms(viewer.accountId, a.handle)).toEqual({ ok: true, rooms: ['father'] });
    expect(await prefs.profileRooms(viewer.accountId, 'no_such_' + randomBytes(3).toString('hex'))).toEqual({ ok: false, reason: 'not_found' });
  });

  it('a man who blocked the viewer: his profile is not found (search and profiles never show him)', async () => {
    const a = await join(), viewer = await join();
    await posts.joinRoom(a.accountId, 'father');
    await op.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [a.accountId, viewer.accountId]);
    expect(await prefs.profileRooms(viewer.accountId, a.handle)).toEqual({ ok: false, reason: 'not_found' });
  });

  it('his data export carries his room settings (s23); deleting the account removes them (FK cascade)', async () => {
    const a = await join();
    await prefs.setPref(a.accountId, 'father', 'notify', false);
    const out = await rights.exportData(a.accountId);
    expect((out as unknown as { roomSettings: unknown[] }).roomSettings).toEqual([expect.objectContaining({ roomId: 'father', notify: false, moodRing: false, showOnProfile: true })]);
    const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try {
      await owner.query(`DELETE FROM operational.accounts WHERE id = $1`, [a.accountId]);
      expect((await owner.query(`SELECT 1 FROM operational.room_prefs WHERE account_id = $1`, [a.accountId])).rowCount).toBe(0);
    } finally { await owner.end(); }
  });
});
