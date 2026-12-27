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

  it('N32 (G34): his rooms with their switches; never a room he is not in, never a private Fireside', async () => {
    const a = await join();
    await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'in the room' });
    await op.query(`INSERT INTO operational.room_members (account_id, room_id) VALUES ($1, 'father') ON CONFLICT DO NOTHING`, [a.accountId]);
    const fs = await import('../../src/lib/server/firesides');
    const priv = fs.FIRESIDES.find((f) => !f.adultsOnly) ?? fs.FIRESIDES[0];
    expect(await fs.joinFireside(a.accountId, priv.id, { consented: true, adult: true })).toEqual({ ok: true });
    expect(await prefs.myRoomSwitches(a.accountId)).toEqual([{ id: 'father', name: 'Fatherhood', notify: true, showOnProfile: true, neverOnProfile: false }]);
    await prefs.setPref(a.accountId, 'father', 'notify', false);
    expect((await prefs.myRoomSwitches(a.accountId))[0]).toMatchObject({ notify: false, showOnProfile: true });
    // N14 (G36): a room whose name says something about him is reported as never shown, whatever its switch says
    await posts.joinRoom(a.accountId, 'faith');
    await prefs.setPref(a.accountId, 'faith', 'showOnProfile', true);
    expect((await prefs.myRoomSwitches(a.accountId)).find((r) => r.id === 'faith')).toMatchObject({ showOnProfile: false, neverOnProfile: true });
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
    // control (tests review): a reply in a room where "Notify me" is on DOES arrive, so the silence above is real
    const q = await posts.createPost({ accountId: a.accountId, roomId: 'money', body: 'another post' });
    if (!q.ok) throw new Error('post failed');
    const r2 = await posts.createPost({ accountId: b.accountId, roomId: 'money', body: 'a reply', parentId: q.postId });
    if (!r2.ok) throw new Error('reply failed');
    await expect.poll(async () => roomsNotified(a.accountId), { timeout: 5000 }).toContain(r2.postId);
    expect(await roomsNotified(a.accountId)).not.toContain(r.postId);
  });

  it('never on a profile, whatever the switch: a private Fireside, the sensitive room, and the rooms whose names say health or faith', async () => {
    for (const id of ['fs-lgbtq', 'bmj', 'mind', 'faith']) expect(prefs.neverOnProfile(id)).toBe(true);
    expect(prefs.neverOnProfile('father')).toBe(false);
    const a = await join(), viewer = await join();
    for (const r of ['father', 'mind', 'faith']) await posts.joinRoom(a.accountId, r);
    expect(await prefs.profileRooms(viewer.accountId, a.handle)).toEqual({ ok: true, rooms: ['father'], blockedByMe: false, province: null, languages: [], scene: null, towards: '' });
  });

  it('settings for a sensitive room or a Fireside only for a member; leaving a room removes its settings', async () => {
    const a = await join();
    expect(await prefs.setPref(a.accountId, 'bmj', 'notify', false)).toEqual({ ok: false, reason: 'bad_room' });
    expect(await prefs.setPref(a.accountId, 'fs-lgbtq', 'notify', false)).toEqual({ ok: false, reason: 'bad_room' });
    await posts.joinRoom(a.accountId, 'bmj');
    expect((await prefs.setPref(a.accountId, 'bmj', 'notify', false)).ok).toBe(true);
    await posts.leaveRoom(a.accountId, 'bmj');
    expect((await op.query('SELECT 1 FROM operational.room_prefs WHERE account_id = $1', [a.accountId])).rowCount).toBe(0);
  });

  it('his profile for other men: rooms he is in and shows; a hidden one, the sensitive room and a Fireside never', async () => {
    const a = await join(), viewer = await join();
    for (const r of ['father', 'money', 'bmj']) await posts.joinRoom(a.accountId, r);
    await prefs.setPref(a.accountId, 'money', 'showOnProfile', false);
    await prefs.setPref(a.accountId, 'bmj', 'showOnProfile', true); // the switch cannot put it on a profile
    expect(await prefs.profileRooms(viewer.accountId, a.handle)).toEqual({ ok: true, rooms: ['father'], blockedByMe: false, province: null, languages: [], scene: null, towards: '' });
    expect(await prefs.profileRooms(viewer.accountId, 'no_such_' + randomBytes(3).toString('hex'))).toEqual({ ok: false, reason: 'not_found' });
  });

  it('a man who blocked the viewer: his profile is not found (search and profiles never show him)', async () => {
    const a = await join(), viewer = await join();
    await posts.joinRoom(a.accountId, 'father');
    await op.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [a.accountId, viewer.accountId]);
    expect(await prefs.profileRooms(viewer.accountId, a.handle)).toEqual({ ok: false, reason: 'not_found' });
  });

  it('U11 A15: his own block of a man shows on that man\'s profile (blockedByMe); the profile itself still shows', async () => {
    const a = await join(), viewer = await join();
    await posts.joinRoom(a.accountId, 'father');
    await op.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [viewer.accountId, a.accountId]);
    expect(await prefs.profileRooms(viewer.accountId, a.handle)).toEqual({ ok: true, rooms: ['father'], blockedByMe: true, province: null, languages: [], scene: null, towards: '' });
    // the blocked man never learns it from this answer: for him the blocker is simply not found
    expect(await prefs.profileRooms(a.accountId, viewer.handle)).toEqual({ ok: false, reason: 'not_found' });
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

  it('L629 (belt-and-braces): profileRooms lists only open-tier rooms, never a private or sensitive tier whatever a flag says', async () => {
    const a = await join(), viewer = await join();
    await posts.joinRoom(a.accountId, 'father');
    // force the pathological case the reviewer raised: a sensitive room wrongly marked show_on_profile and not sensitive-by-flag
    const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try {
      await owner.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ('bmj', $1) ON CONFLICT DO NOTHING`, [a.accountId]);
      await owner.query(`INSERT INTO operational.room_prefs (account_id, room_id, notify, mood_ring, show_on_profile) VALUES ($1, 'bmj', true, false, true) ON CONFLICT (account_id, room_id) DO UPDATE SET show_on_profile = true`, [a.accountId]);
      const r = await prefs.profileRooms(viewer.accountId, a.handle);
      expect(r.ok && r.rooms).toEqual(['father']); // bmj (sensitive/private tier) never appears
    } finally { await owner.end(); }
  });

});
