import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import lexicon from '../../config/lexicon.v2.json';
import gbv from '../../config/gbv.v0.json';

/**
 * L143 — WP-6 (S-103), Tier 1, real database: after a man raises a ticket by every route, files a distress item and
 * records a heavy check-in, no notification row of his says so. A reply or a reaction on a post in a sensitive room, or
 * a room whose name states special personal information, tells the author without naming the room.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 notification-privacy SKIPPED: database not configured. Not closable on a skip.');
const BANNED = /\b(crisis|ticket|tickets|help|flag|flagged|flags|distress|review|reviewed|safe|unsafe|suicide|suicidal)\b/i;
const phrases = Object.values(lexicon.categories).flatMap((c) => c.en as string[]).map((p) => p.toLowerCase());
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe.skipIf(!HAVE_DB)('no notification reveals a pending crisis or a sensitive room (WP-6, Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let posts: typeof import('../../src/lib/server/posts');
  let reactions: typeof import('../../src/lib/server/reactions');
  let n: typeof import('../../src/lib/server/notifications');
  let triage: typeof import('../../src/lib/server/triage');
  let checkin: typeof import('../../src/lib/server/checkin');

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    posts = await import('../../src/lib/server/posts');
    reactions = await import('../../src/lib/server/reactions');
    n = await import('../../src/lib/server/notifications');
    triage = await import('../../src/lib/server/triage');
    checkin = await import('../../src/lib/server/checkin');
  });

  async function member() {
    const handle = 'np_' + randomBytes(4).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, true, true] });
    const s = (await auth.getSession((res as { sessionId: string }).sessionId))!;
    return { handle, accountId: s.accountId };
  }
  const expectClean = async (accountId: string) => {
    const list = await n.listNotifications(accountId);
    for (const row of list) {
      expect(row.text).not.toMatch(BANNED);
      for (const p of phrases) expect(row.text.toLowerCase()).not.toContain(p);
    }
    return list;
  };

  it('a ticket by every route, a distress item and a heavy check-in leave him no notification at all', async () => {
    const m = await member();
    await triage.raiseTicket({ raisedBy: m.accountId, source: 'help', hint: 'not_safe' });
    for (const source of ['composer', 'checkin', 'dm', 'manual'] as const) await triage.raiseTicket({ raisedBy: m.accountId, source });
    const post = await posts.createPost({ accountId: m.accountId, roomId: 'father', body: lexicon.categories.distress.en[0] as string });
    expect(post.ok).toBe(true);
    expect((post as { offeredHelp: boolean }).offeredHelp).toBe(true); // the lexicon really hit: a distress item exists
    expect(await checkin.storeCheckin(m.accountId, 'heavy')).toEqual({ ok: true });
    await wait(300);
    expect(await expectClean(m.accountId)).toEqual([]);
  });

  for (const [roomId, roomName] of [[gbv.room.id, gbv.room.name], ['mind', 'Mental Health'], ['faith', 'Faith']]) {
    it(`a reaction and a reply on a post in ${roomName} tell the author without naming the room`, async () => {
      const author = await member();
      const other = await member();
      expect(await posts.joinRoom(other.accountId, roomId)).toBe(true);
      const post = await posts.createPost({ accountId: author.accountId, roomId, body: 'an ordinary synthetic post' });
      const postId = (post as { postId: string }).postId;
      expect(await reactions.setReaction(other.accountId, postId, 'respect', true)).toEqual({ ok: true });
      await wait(300);
      const answer = () => posts.createPost({ accountId: other.accountId, roomId, body: 'a synthetic reply', parentId: postId });
      if (roomId === gbv.room.id) {
        // F1: the operator's rule, "replies open except in the sensitive room"; only a rally a moderator opened takes words
        // there, and the line about those words must still not name the room
        expect(await answer()).toEqual({ ok: false, reason: 'replies_closed' });
        const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
        await owner.connect();
        await owner.query('UPDATE operational.posts SET rally_opened_at = now() WHERE id = $1', [postId]);
        await owner.end();
      }
      expect((await answer()).ok).toBe(true);
      await wait(300);
      const list = await expectClean(author.accountId);
      const texts = list.map((x) => x.text).sort();
      expect(texts).toEqual([`${other.handle} answered your post.`, '1 majita have your back on your post.'].sort());
      for (const t of texts) expect(t.toLowerCase()).not.toContain(roomName.toLowerCase());
    });
  }
});
