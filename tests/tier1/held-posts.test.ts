import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * F196 (MD-04, MD-07, MJ-09): a room's fixed rule can make a post WAIT for a person, and nothing more. It is off until the room's
 * moderator turns it on; the man is told at once and still sees his words; the distress check runs all the same; a person lets it
 * through or removes it with a reason and a second look; nobody decides about himself.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 held posts SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('F196: posts a room rule holds (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), posts: typeof import('../../src/lib/server/posts'), feed: typeof import('../../src/lib/server/feed'), one: typeof import('../../src/lib/server/one-post');
  let holds: typeof import('../../src/lib/server/post-holds'), notices: typeof import('../../src/lib/server/notices'), reports: typeof import('../../src/lib/server/reports'), rights: typeof import('../../src/lib/server/rights');
  let owner: pg.Pool, holder: Mod, other: Mod;
  type Man = { accountId: string; handle: string };
  type Mod = Man & { role: 'moderator' };
  const room = 'c-held' + randomBytes(4).toString('hex'), calm = 'c-calm' + randomBytes(4).toString('hex');
  const join = async (crisis = false): Promise<Man> => {
    const handle = 'H_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, crisis, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { accountId: r.accountId, handle };
  };
  const mod = async (): Promise<Mod> => { const m = await join(); await owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [m.accountId]); return { ...m, role: 'moderator' }; };
  const say = async (a: Man, body: string, o: { roomId?: string; parentId?: string } = {}) => {
    const r = await posts.createPost({ accountId: a.accountId, roomId: room, body, ...o });
    if (!r.ok) throw new Error(r.reason);
    return r;
  };
  const sees = async (who: Man, p: string) => (await feed.feedFor(who.accountId, { limit: 200 })).some((x) => x.id === p);
  const waiting = async (m: Mod, p: string) => (await holds.heldPosts(m)).items.find((x) => x.postId === p);
  const told = async (a: Man, ref: string) => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND ref = $2`, [a.accountId, ref])).rows.map((r) => r.text as string);

  beforeAll(async () => {
    [id, posts, feed, one, holds, notices, reports, rights] = await Promise.all([
      import('../../src/lib/server/identity'), import('../../src/lib/server/posts'), import('../../src/lib/server/feed'), import('../../src/lib/server/one-post'),
      import('../../src/lib/server/post-holds'), import('../../src/lib/server/notices'), import('../../src/lib/server/reports'), import('../../src/lib/server/rights')]);
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 2 });
    await posts.ensureRooms();
    [holder, other] = [await mod(), await mod()];
    for (const r of [room, calm]) await owner.query(`INSERT INTO operational.rooms (id, name, description, tier, community, held_by) VALUES ($1, $1, 'synthetic', 'open', true, $2)`, [r, holder.accountId]);
    for (const r of [room, calm]) posts.rememberCommunityRoom({ id: r, name: r, desc: 'synthetic' });
    expect(await holds.setAutoRules(holder, room, { links: true, words: ['easy  Money', 'forex signals'] })).toEqual({ ok: true });
  });

  it('holds nothing until a moderator of that room turns a rule on; nobody else can', async () => {
    const a = await join(), p = await say(a, 'read www.example.com');
    expect((await say(a, 'read www.example.com', { roomId: calm })).held).toBeFalsy();
    expect(p.held).toBe('link');
    expect(await holds.setAutoRules(other, calm, { links: true, words: [] })).toEqual({ ok: false, reason: 'forbidden' });
    for (const words of [['x'], ['a'.repeat(61)], Array.from({ length: 51 }, (_, i) => `word ${i}`)]) expect(await holds.setAutoRules(holder, calm, { links: false, words })).toEqual({ ok: false, reason: 'bad_words' });
  });

  it('knows a link and a listed word, and leaves ordinary words alone', () => {
    const r = { links: true, words: ['easy money'] };
    for (const t of ['http://a.test/x', 'go to www.example.com now', 'mysite.co.za', 'chat wa.me/abc']) expect(holds.whyHeld(r, t), t).toBe('link');
    for (const t of ['EASY\nmoney!', 'easy   money today']) expect(holds.whyHeld(r, t), t).toBe('scam_word');
    for (const t of ['I went home.Then slept', 'uneasy moneybox', 'R2.50 a day', 'he said ok...now what', 'easy, money is tight']) expect(holds.whyHeld(r, t), t).toBe(null);
    expect(holds.whyHeld({ links: false, words: [] }, 'www.example.com easy money')).toBe(null);
    const t0 = Date.now(); holds.whyHeld(r, 'a-'.repeat(2500)); holds.whyHeld(r, 'a.'.repeat(2500)); expect(Date.now() - t0).toBeLessThan(200);
  });

  it('while it waits only he sees it; he is told; no reply notice goes out; let through, it is live and he hears that', async () => {
    const a = await join(), b = await join(), top = (await say(b, 'plain words')).postId;
    const { postId: p } = await say(a, 'forex signals here', { parentId: top });
    expect(await one.onePost(b.accountId, p)).toBe(null);
    expect((await holds.myHeld(a.accountId)).map((x) => [x.postId, x.kind, x.words])).toEqual([[p, 'scam_word', 'forex signals here']]);
    expect((await holds.myHeld(b.accountId))).toEqual([]);
    await new Promise((r) => setTimeout(r, 150));
    expect((await told(a, p))[0]).toMatch(/waiting for a person/);
    expect(await told(b, p)).toEqual([]);
    const w = (await waiting(other, p))!;
    expect(await holds.decideHeld(other, w.id, 'approved', w.seen)).toEqual({ ok: true });
    expect(await holds.decideHeld(other, w.id, 'approved', w.seen)).toEqual({ ok: false, reason: 'gone' });
    await new Promise((r) => setTimeout(r, 150));
    expect(await told(b, p)).toHaveLength(1); // now there is something to read
    expect((await told(a, p)).some((t) => /can see it now/.test(t))).toBe(true);
    expect(await holds.myHeld(a.accountId)).toEqual([]);
  });

  it('a removal needs a rule, tells him why, and a second look by somebody else can bring it back', async () => {
    const a = await join(), b = await join(), { postId: p } = await say(a, 'easy money for all'), w = (await waiting(holder, p))!;
    expect(await sees(b, p)).toBe(false);
    expect(await holds.decideHeld(holder, w.id, 'removed', w.seen, { rule: '' })).toEqual({ ok: false, reason: 'bad_request' });
    expect(await holds.decideHeld(holder, w.id, 'removed', w.seen, { rule: 'other', toHim: 'This is an advert.' })).toEqual({ ok: true });
    const [n] = await notices.myNotices(a.accountId);
    expect(n).toMatchObject({ kind: 'removal', words: 'easy money for all', note: 'This is an advert.' });
    expect((await notices.askSecondLook(a.accountId, n.id, { answers: [], note: 'please look' })).ok).toBe(true);
    const look = (await notices.openSecondLooks(other)).items.find((x) => x.id === n.id)!;
    expect(look).toBeTruthy();
    expect((await notices.decideSecondLook(holder, look.id, 'changed', 'fine', 0)).ok).toBe(false); // he made the call
    expect((await notices.decideSecondLook(other, look.id, 'changed', 'This was not an advert.', 0)).ok).toBe(true);
    expect((await owner.query(`SELECT hidden FROM operational.posts WHERE id = $1`, [p])).rows[0].hidden).toBe(false);
  });

  it('nobody lets his own post through, a man who is no moderator decides nothing, and words changed since are read again', async () => {
    const { postId: own } = await say(holder, 'www.example.com'), a = await join(), { postId: p } = await say(a, 'www.example.com one');
    const mine = (await waiting(other, own))!, w = (await waiting(other, p))!;
    expect(await waiting(holder, own)).toBeUndefined();
    expect(await holds.decideHeld(holder, mine.id, 'approved', mine.seen)).toEqual({ ok: false, reason: 'own' });
    expect(await holds.decideHeld({ ...a, role: 'member' }, w.id, 'approved', w.seen)).toEqual({ ok: false, reason: 'forbidden' });
    await expect(holds.heldPosts({ ...a, role: 'member' })).rejects.toThrow('forbidden');
    expect((await one.editPost(a.accountId, p, 'www.example.com two')).ok).toBe(true); // he may still mend it while it waits
    expect(await holds.decideHeld(other, w.id, 'approved', w.seen)).toEqual({ ok: false, reason: 'changed' });
    expect((await waiting(other, p))!.words).toBe('www.example.com two');
  });

  it('an edit cannot slip a link past the rule, and his delete takes it off the list', async () => {
    const a = await join(), b = await join(), { postId: p } = await say(a, 'plain words');
    expect(await sees(b, p)).toBe(true);
    expect(await one.editPost(a.accountId, p, 'now www.example.com')).toMatchObject({ ok: true, held: 'link' });
    expect(await sees(b, p)).toBe(false);
    expect((await waiting(other, p))!.words).toBe('now www.example.com');
    expect((await one.deletePost(a.accountId, p)).ok).toBe(true);
    expect(await waiting(other, p)).toBeUndefined();
    expect(await holds.myHeld(a.accountId)).toEqual([]);
  });

  it('never opens a post a moderator removed; taken down on a report while it waits, he is told why', async () => {
    const a = await join(), b = await join(), { postId: p } = await say(a, 'plain words two');
    await reports.fileReport(b.accountId, { kind: 'post', ref: p, reason: 'rude' });
    await one.editPost(a.accountId, p, 'www.example.com three');
    const w = (await waiting(other, p))!, rep = (await owner.query(`SELECT id FROM operational.reports WHERE target_ref = $1`, [p])).rows[0].id;
    expect((await reports.decideReport(holder, rep, 'removed', 'synthetic', { rule: 'shaming' })).ok).toBe(true);
    expect((await notices.myNotices(a.accountId)).map((n) => n.kind)).toEqual(['removal']); // taken down while it waited: he is still told why
    expect(await waiting(other, p)).toBeUndefined();
    expect(await holds.decideHeld(other, w.id, 'approved', w.seen)).toEqual({ ok: false, reason: 'gone' });
    expect(await sees(b, p)).toBe(false);
  });

  it('heavy words in a held post still reach the people who read them, and the same words sent again are held once', async () => {
    const a = await join(true), ref = crypto.randomUUID(), body = "www.example.com I'm just tired of everything, can't do this";
    const r = await posts.createPost({ accountId: a.accountId, roomId: room, body, clientRef: ref });
    expect(r).toMatchObject({ ok: true, held: 'link' });
    const pid = (r as { postId: string }).postId;
    expect((await owner.query(`SELECT count(*)::int n FROM clinical.review_items WHERE post_ref = $1 AND queue = 'distress'`, [pid])).rows[0].n).toBe(1);
    expect(await posts.createPost({ accountId: a.accountId, roomId: room, body, clientRef: ref })).toMatchObject({ ok: true, postId: pid, held: 'link' });
    expect((await owner.query(`SELECT count(*)::int n FROM operational.post_holds WHERE post_id = $1`, [pid])).rows[0].n).toBe(1);
  });

  it('his data copy says what was held; the log says who decided, never the words', async () => {
    const a = await join(), { postId: p } = await say(a, 'www.example.com secretword'), w = (await waiting(other, p))!;
    await holds.decideHeld(other, w.id, 'approved', w.seen);
    expect(JSON.stringify(await rights.exportData(a.accountId))).toContain('"heldPosts":[{');
    const log = (await owner.query(`SELECT event_type, meta::text FROM audit.log WHERE meta::text LIKE '%' || $1 || '%'`, [w.id])).rows;
    expect(log.map((l) => l.event_type)).toContain('held.decided');
    expect(JSON.stringify(log)).not.toContain('secretword');
  });
});
