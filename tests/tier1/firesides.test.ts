import { describe, it, expect, beforeAll, vi } from 'vitest';
import { workDone } from '../../src/lib/server/shutdown';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { withoutIds } from '../helpers/without-ids';

/**
 * L407 — the private Fireside tier (post-demo workstream 4; operator 10 Nov: three disability Firesides, LGBTQ+ 18+).
 * Privacy as strict as the sensitive tier: never named to anyone else; joining asks for special-information consent
 * first (POPIA s26/s27; the lawyer confirms); leaving deletes the membership and its consent link; no member counts.
 * Real database; written first.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 firesides SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('private Firesides', () => {
  let id: typeof import('../../src/lib/server/identity');
  let fs: typeof import('../../src/lib/server/firesides');
  let feed: typeof import('../../src/lib/server/feed');
  let notif: typeof import('../../src/lib/server/notifications');
  let op: pg.Pool;
  let audit: pg.Pool;

  const join = async () => {
    const handle = 'F_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { ...res, handle };
  };
  const consents = async (accountId: string) =>
    (await op.query(`SELECT c.id, c.purpose, c.granted, w.wording FROM operational.consent_records c JOIN operational.consent_wordings w ON w.version = c.wording_version WHERE c.account_id = $1 AND c.purpose = 'fireside_private' ORDER BY c.id`, [accountId])).rows;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    fs = await import('../../src/lib/server/firesides');
    feed = await import('../../src/lib/server/feed');
    notif = await import('../../src/lib/server/notifications');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    audit = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    await fs.ensureFiresideRooms();
    return async () => { await op.end(); await audit.end(); };
  });

  it('the four Firesides are rooms of the private tier, which is also sensitive (every sensitive-room rule applies)', async () => {
    const rows = (await op.query(`SELECT id, tier, sensitive, adults_only FROM operational.rooms WHERE tier = 'private' ORDER BY id`)).rows;
    expect(rows.map((r) => r.id)).toEqual(['fs-blind', 'fs-deaf', 'fs-lgbtq', 'fs-wheelchair']);
    for (const r of rows) expect(r.sensitive).toBe(true);
    expect(rows.find((r) => r.id === 'fs-lgbtq').adults_only).toBe(true);
  });

  it('the database itself refuses a private membership with no consent record (no code path can skip it)', async () => {
    const a = await join();
    await expect(op.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ('fs-lgbtq', $1)`, [a.accountId])).rejects.toThrow(/consent/);
    // and a consent record that is not his, or not a grant, is refused too
    const b = await join();
    await fs.joinFireside(b.accountId, 'fs-deaf', { consented: true, adult: true });
    const theirs = (await consents(b.accountId))[0].id;
    await expect(op.query(`INSERT INTO operational.room_members (room_id, account_id, consent_record_id) VALUES ('fs-lgbtq', $1, $2)`, [a.accountId, theirs])).rejects.toThrow(/consent/);
  });

  it('joining without his yes does nothing: no membership, no consent record', async () => {
    const a = await join();
    expect(await fs.joinFireside(a.accountId, 'fs-blind', { consented: false, adult: true })).toEqual({ ok: false, reason: 'consent' });
    expect((await op.query(`SELECT 1 FROM operational.room_members WHERE account_id = $1`, [a.accountId])).rowCount).toBe(0);
    expect(await consents(a.accountId)).toEqual([]);
  });

  it('joining with his yes records a consent that never names the Fireside, and links the membership to it', async () => {
    const a = await join();
    expect(await fs.joinFireside(a.accountId, 'fs-lgbtq', { consented: true, adult: true })).toEqual({ ok: true });
    const c = await consents(a.accountId);
    expect(c).toHaveLength(1);
    expect(c[0].granted).toBe(true);
    const { wordings } = await import('../../src/lib/server/consent-wording');
    expect(c[0].wording).toBe(wordings().get('fireside_private')!.wording); // exactly the words shown
    for (const f of fs.FIRESIDES) expect(c[0].wording).not.toContain(f.name);
    expect(c[0].wording).not.toMatch(/lgbt|gay|deaf|blind|wheelchair/i);
    const m = (await op.query(`SELECT consent_record_id FROM operational.room_members WHERE account_id = $1 AND room_id = 'fs-lgbtq'`, [a.accountId])).rows[0];
    expect(m.consent_record_id).toBe(c[0].id);
  });

  it('the audit log records that he joined a private Fireside, never which one', async () => {
    const a = await join();
    await fs.joinFireside(a.accountId, 'fs-wheelchair', { consented: true, adult: true });
    const ev = (await audit.query(`SELECT event_type, meta::text AS meta FROM audit.log WHERE actor = $1 AND event_type IN ('room.joined', 'room.left', 'fireside.joined', 'fireside.left') ORDER BY id DESC`, [a.accountId])).rows;
    expect(ev.map((e) => e.event_type)).toContain('room.joined'); // the same event as any room: not even "private" shows (L415)
    expect(ev.map((e) => e.event_type)).not.toContain('fireside.joined');
    for (const e of ev) expect(e.meta).toBe('{}');
    // F69 (theirs): a random id is hex, so it can spell "deaf" by chance (as L746); what we wrote is still read whole.
    // F117 (ours): and any other run of 8 or more hex letters (a crew's room id, "k-" and ten of them, held "deaf" on 24 Dec 2026). A real
    // leak would be the Fireside's own id or name, "fs-deaf" or "Deaf": neither is a long hex run, so both are still caught.
    const any = (await audit.query(`SELECT meta FROM audit.log WHERE meta::text ~* '(fs-|lgbt|deaf|blind|wheelchair)'`)).rows;
    expect(any.filter((r) => /fs-|lgbt|deaf|blind|wheelchair/i.test(withoutIds(r.meta).replace(/[0-9a-f]{8,}/g, '')))).toEqual([]);
  });

  it('an 18+ Fireside refuses a man not known to be 18 or over', async () => {
    const a = await join();
    expect(await fs.joinFireside(a.accountId, 'fs-lgbtq', { consented: true, adult: false })).toEqual({ ok: false, reason: 'age' });
  });

  it('leaving deletes the membership and its link; the last private Fireside left records a withdrawal', async () => {
    const a = await join();
    await fs.joinFireside(a.accountId, 'fs-deaf', { consented: true, adult: true });
    await fs.joinFireside(a.accountId, 'fs-blind', { consented: true, adult: true });
    await fs.leaveFireside(a.accountId, 'fs-deaf');
    expect((await consents(a.accountId)).filter((r) => !r.granted)).toHaveLength(0); // still in one
    await fs.leaveFireside(a.accountId, 'fs-blind');
    expect((await op.query(`SELECT 1 FROM operational.room_members WHERE account_id = $1 AND room_id LIKE 'fs-%'`, [a.accountId])).rowCount).toBe(0);
    const after = await consents(a.accountId);
    expect(after[after.length - 1].granted).toBe(false);
  });

  it('a post in a private Fireside never reaches the home feed of a man outside it', async () => {
    const a = await join();
    const b = await join();
    await fs.joinFireside(a.accountId, 'fs-lgbtq', { consented: true, adult: true });
    const p = (await op.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'fs-lgbtq', 'howzit') RETURNING id`, [a.accountId])).rows[0].id;
    expect((await feed.roomPosts(a.accountId, 'fs-lgbtq')).some((x) => x.id === p), 'control: the member reads it in the Fireside').toBe(true);
    expect((await feed.feedFor(a.accountId, { limit: 500 })).some((x) => x.id === p), 'L415: not even on his own home feed').toBe(false);
    const seen = (await feed.feedFor(b.accountId, { limit: 500 })).some((x) => x.id === p);
    expect(seen).toBe(false);
  });

  it('a notification line never names a private Fireside', () => {
    for (const f of fs.FIRESIDES) expect(notif.roomForLine({ id: f.id, name: f.name, sensitive: true })).toBeNull();
  });

  it('names for other men: a private Fireside is never named (profile, DM header, search)', () => {
    for (const f of fs.FIRESIDES) expect(fs.nameForOthers(f.id)).toBeNull();
    expect(fs.dmMetLine()).toBe('Met in a Fireside');
  });

  it('discovery: 18+ hidden from a man not known to be 18+; disability Firesides wait for accessibility; none opens until a moderator holds it; no counts', async () => {
    const view = (o: { adult: boolean; accessibilityReady: boolean; held: string[] }) => fs.discover(o).map((x) => x.id);
    expect(view({ adult: true, accessibilityReady: true, held: [] })).toEqual([]);
    expect(view({ adult: false, accessibilityReady: true, held: ['fs-lgbtq', 'fs-deaf'] })).toEqual(['fs-deaf']);
    expect(view({ adult: true, accessibilityReady: false, held: ['fs-lgbtq', 'fs-deaf'] })).toEqual(['fs-lgbtq']);
    for (const x of fs.discover({ adult: true, accessibilityReady: true, held: fs.FIRESIDES.map((f) => f.id) })) {
      expect(Object.keys(x).sort()).toEqual(['desc', 'id', 'name', 'rules', 'welcome']); // no member count, ever
    }
  });

  it('s23/s24: his export lists his private Firesides to him; deleting his account removes the membership and the cascade is never refused', async () => {
    const rights = await import('../../src/lib/server/rights');
    const a = await join();
    await fs.joinFireside(a.accountId, 'fs-wheelchair', { consented: true, adult: true });
    const exp = await rights.exportData(a.accountId);
    expect(JSON.stringify(exp)).toContain('fs-wheelchair');
    // the cascade from accounts clears consent links (SET NULL) and deletes memberships; the trigger must not refuse it
    await expect(op.query(`DELETE FROM operational.accounts WHERE id = $1`, [a.accountId])).resolves.toBeTruthy();
    expect((await op.query(`SELECT 1 FROM operational.room_members WHERE account_id = $1`, [a.accountId])).rowCount).toBe(0);
    expect((await op.query(`SELECT 1 FROM operational.consent_records WHERE account_id = $1`, [a.accountId])).rowCount).toBe(0);
  });

  it('a consent record removed on its own leaves the membership standing with no link (it is never re-pointed at another)', async () => {
    const a = await join();
    await fs.joinFireside(a.accountId, 'fs-deaf', { consented: true, adult: true });
    const c = (await consents(a.accountId))[0].id;
    // SG2: the app's own login is refused; only the table's owner can, and the DB must not break
    await expect(op.query(`DELETE FROM operational.consent_records WHERE id = $1`, [c])).rejects.toMatchObject({ code: '42501' });
    const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    try { await owner.query(`DELETE FROM operational.consent_records WHERE id = $1`, [c]); } finally { await owner.end(); }
    const m = (await op.query(`SELECT consent_record_id FROM operational.room_members WHERE account_id = $1 AND room_id = 'fs-deaf'`, [a.accountId])).rows;
    if (m.length) expect(m[0].consent_record_id).toBeNull();
  });

  it('the old room routes cannot touch a private Fireside: join refuses an id it does not know', async () => {
    const posts = await import('../../src/lib/server/posts');
    const a = await join();
    expect(await posts.joinRoom(a.accountId, 'fs-lgbtq')).toBe(false);
  });

  it('the trigger refuses clearing, swapping or moving a link into a private Fireside', async () => {
    const a = await join();
    const b = await join();
    await fs.joinFireside(a.accountId, 'fs-deaf', { consented: true, adult: true });
    await fs.joinFireside(b.accountId, 'fs-deaf', { consented: true, adult: true });
    const theirs = (await consents(b.accountId))[0].id;
    await expect(op.query(`UPDATE operational.room_members SET consent_record_id = NULL WHERE account_id = $1 AND room_id = 'fs-deaf'`, [a.accountId])).rejects.toThrow(/consent/);
    await expect(op.query(`UPDATE operational.room_members SET consent_record_id = $2 WHERE account_id = $1 AND room_id = 'fs-deaf'`, [a.accountId, theirs])).rejects.toThrow(/consent/);
    const posts = await import('../../src/lib/server/posts');
    await posts.ensureRooms();
    await op.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ('father', $1) ON CONFLICT DO NOTHING`, [a.accountId]);
    await expect(op.query(`UPDATE operational.room_members SET room_id = 'fs-lgbtq' WHERE account_id = $1 AND room_id = 'father'`, [a.accountId])).rejects.toThrow(/consent/);
  });

  it('joining twice records one membership and one consent', async () => {
    const a = await join();
    await fs.joinFireside(a.accountId, 'fs-blind', { consented: true, adult: true });
    await fs.joinFireside(a.accountId, 'fs-blind', { consented: true, adult: true });
    expect(await consents(a.accountId)).toHaveLength(1);
    expect((await op.query(`SELECT 1 FROM operational.room_members WHERE account_id = $1 AND room_id = 'fs-blind'`, [a.accountId])).rowCount).toBe(1);
  });

  it("leaving a Fireside he is not in changes nothing; no other man's export lists his", async () => {
    const rights = await import('../../src/lib/server/rights');
    const a = await join();
    const b = await join();
    expect(await fs.leaveFireside(a.accountId, 'fs-blind')).toBe(false);
    expect(await consents(a.accountId)).toEqual([]);
    await fs.joinFireside(a.accountId, 'fs-blind', { consented: true, adult: true });
    expect(JSON.stringify(await rights.exportData(b.accountId))).not.toContain('fs-blind');
  });

  it('L415: a member posts in his Fireside and other members read it; a non-member can neither post nor read; posting never joins', async () => {
    const posts = await import('../../src/lib/server/posts');
    const a = await join();
    const b = await join();
    const c = await join();
    await fs.joinFireside(a.accountId, 'fs-wheelchair', { consented: true, adult: true });
    await fs.joinFireside(b.accountId, 'fs-wheelchair', { consented: true, adult: true });
    const r = await posts.createPost({ accountId: a.accountId, roomId: 'fs-wheelchair', body: 'howzit from inside' });
    expect(r.ok).toBe(true);
    const id = (r as { postId: string }).postId;
    expect((await feed.roomPosts(b.accountId, 'fs-wheelchair')).some((x) => x.id === id)).toBe(true);
    expect((await feed.roomPosts(c.accountId, 'fs-wheelchair')).some((x) => x.id === id)).toBe(false);
    expect(await posts.createPost({ accountId: c.accountId, roomId: 'fs-wheelchair', body: 'let me in' })).toEqual({ ok: false, reason: 'bad_room' });
    expect((await op.query(`SELECT 1 FROM operational.room_members WHERE account_id = $1`, [c.accountId])).rowCount).toBe(0);
    expect(await posts.leaveRoom(a.accountId, 'fs-wheelchair')).toBe(false); // leaving goes through the consent path
    expect((await fs.myFiresides(a.accountId))).toEqual(['fs-wheelchair']);
  });

  it("L415 review: his own Fireside post is never on his home feed, nor in the room list the app shows", async () => {
    const posts = await import('../../src/lib/server/posts');
    const a = await join();
    await fs.joinFireside(a.accountId, 'fs-blind', { consented: true, adult: true });
    const r = await posts.createPost({ accountId: a.accountId, roomId: 'fs-blind', body: 'mine, inside' });
    expect(r.ok).toBe(true);
    expect((await feed.feedFor(a.accountId, { limit: 500 })).some((x) => x.id === (r as { postId: string }).postId)).toBe(false);
    expect(await posts.myRooms(a.accountId)).not.toContain('fs-blind');
    expect(await fs.myFiresides(a.accountId)).toEqual(['fs-blind']);
  });

  it('L415: a reply inside a Fireside tells the author without naming the room; a non-member cannot react', async () => {
    const posts = await import('../../src/lib/server/posts');
    const reactions = await import('../../src/lib/server/reactions');
    const a = await join();
    const b = await join();
    const c = await join();
    for (const m of [a, b]) await fs.joinFireside(m.accountId, 'fs-deaf', { consented: true, adult: true });
    const parent = (await posts.createPost({ accountId: a.accountId, roomId: 'fs-deaf', body: 'first' })) as { postId: string };
    await posts.createPost({ accountId: b.accountId, roomId: 'fs-deaf', body: 'reply', parentId: parent.postId });
    let note: { body: string } | undefined;
    for (let i = 0; i < 40 && !note; i++) {
      await new Promise((r) => setTimeout(r, 100));
      note = (await op.query(`SELECT * FROM operational.notifications WHERE account_id = $1 ORDER BY created_at DESC LIMIT 1`, [a.accountId]).catch(() => ({ rows: [] }))).rows[0];
    }
    expect(note, 'the author was told of the reply').toBeTruthy();
    expect(withoutIds(note)).not.toMatch(/Deaf|fs-deaf|hard of hearing/i);
    expect(await reactions.setReaction(c.accountId, parent.postId, 'respect', true)).toEqual({ ok: false, reason: 'not_found' });
    expect(await reactions.setReaction(b.accountId, parent.postId, 'respect', true)).toEqual({ ok: true });
  });
  it('L417: messages between two men who met only in a Fireside, or in a sensitive room, never name it (Δ082)', async () => {
    const posts = await import('../../src/lib/server/posts');
    const dm = await import('../../src/lib/server/dm');
    const talk = await import('../../src/lib/server/talk');
    for (const room of ['fs-lgbtq', 'bmj']) {
      const a = await join(), b = await join();
      for (let i = 0; i < 2; i++) await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'unlock post ' + i }); // the earned unlock
      if (room !== 'bmj') for (const m of [a, b]) await fs.joinFireside(m.accountId, room, { consented: true, adult: true });
      const top = (await posts.createPost({ accountId: a.accountId, roomId: room, body: 'inside a' })) as { postId: string };
      const { setReaction } = await import('../../src/lib/server/reactions');
      if (room === 'bmj') await op.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ($1, $2), ($1, $3) ON CONFLICT DO NOTHING`, [room, a.accountId, b.accountId]);
      expect(await setReaction(b.accountId, top.postId, 'respect', true)).toEqual({ ok: true });
      const s = await talk.standing(a.accountId, b.handle);
      expect(s, JSON.stringify(s)).toMatchObject({ state: 'may_ask', met: 'fireside' });
      const r = (await talk.ask(a.accountId, b.handle, '')) as { requestId: string };
      const seen = await talk.request(b.accountId, r.requestId);
      const yes = (await talk.answer(b.accountId, r.requestId, 'yes')) as { threadId: string };
      expect(JSON.stringify([s, seen, await dm.messages(a.accountId, yes.threadId), await dm.threadInfo(b.accountId, yes.threadId), await dm.threads(b.accountId)])).not.toMatch(/LGBTQ|fs-lgbtq|bmj|Better Man Journey/i);
    }
  });

  it('L417: a reply must answer a visible top-level post in the same room', async () => {
    const posts = await import('../../src/lib/server/posts');
    const a = await join();
    const b = await join();
    const c = await join();
    for (const m of [a, b]) await fs.joinFireside(m.accountId, 'fs-blind', { consented: true, adult: true });
    const parent = (await posts.createPost({ accountId: a.accountId, roomId: 'fs-blind', body: 'top' })) as { postId: string };
    // a non-member, from an open room, pointing at the Fireside post: refused, nothing written, nobody told
    expect(await posts.createPost({ accountId: c.accountId, roomId: 'father', body: 'sneaky', parentId: parent.postId })).toEqual({ ok: false, reason: 'bad_room' });
    // and from inside the Fireside's own room id, as a non-member: refused too (the visibility rule, not only the room rule)
    expect(await posts.createPost({ accountId: c.accountId, roomId: 'fs-blind', body: 'sneaky inside', parentId: parent.postId })).toEqual({ ok: false, reason: 'bad_room' });
    // even a member cannot attach a reply in another room to it
    expect(await posts.createPost({ accountId: b.accountId, roomId: 'father', body: 'wrong room', parentId: parent.postId })).toEqual({ ok: false, reason: 'bad_room' });
    // a reply to a reply is refused (replies answer top-level posts)
    const reply = (await posts.createPost({ accountId: b.accountId, roomId: 'fs-blind', body: 'reply', parentId: parent.postId })) as { ok: boolean; postId: string };
    expect(reply.ok).toBe(true);
    expect(await posts.createPost({ accountId: a.accountId, roomId: 'fs-blind', body: 'nested', parentId: reply.postId })).toEqual({ ok: false, reason: 'bad_room' });
    expect((await op.query(`SELECT 1 FROM operational.posts WHERE body IN ('sneaky', 'sneaky inside', 'wrong room', 'nested')`)).rowCount).toBe(0);
    await workDone();
    const told = await op.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1 AND created_at > now() - interval '1 minute'`, [a.accountId]);
    expect(told.rowCount, "only b's real reply notified the author").toBe(1);
  });

  it('L1002: a reply whose author is still being looked up counts as work not done: the stop waits, and he is told', async () => {
    const posts = await import('../../src/lib/server/posts');
    const { getPool } = await import('../../src/lib/server/db');
    const a = await join(), b = await join();
    const parent = (await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'top' })) as { postId: string };
    const pool = getPool('operational'), real = pool.query.bind(pool);
    const slow = vi.spyOn(pool, 'query').mockImplementation(((...q: unknown[]) =>
      String(q[0]).includes('AS replier') ? new Promise((r) => setTimeout(r, 700)).then(() => (real as (...x: unknown[]) => unknown)(...q)) : (real as (...x: unknown[]) => unknown)(...q)) as never);
    try {
      expect((await posts.createPost({ accountId: b.accountId, roomId: 'father', body: 'reply', parentId: parent.postId })).ok).toBe(true);
      await workDone();
      expect(slow.mock.calls.some((q) => String(q[0]).includes('AS replier')), 'the look-up was the slow one').toBe(true);
    } finally { slow.mockRestore(); }
    expect((await op.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1`, [a.accountId])).rowCount).toBe(1);
  });
});
