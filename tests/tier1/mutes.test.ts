import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * F19 (Tier 1) — MS-12 mute, MS-13 the crew he shares with a man he blocks, ST-06 the counts switch. Real database. Proves: no
 * notice a muted man causes reaches him; his posts and replies are out of the lists and still open by their own page; the muted
 * man's view changes in nothing; a man who blocked him answers like a name nobody has; the switch holds for new posts only.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 mutes SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('mute, and the counts switch (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), posts: typeof import('../../src/lib/server/posts');
  let dm: typeof import('../../src/lib/server/dm'), m: typeof import('../../src/lib/server/mutes'), feed: typeof import('../../src/lib/server/feed');
  let walls: typeof import('../../src/lib/server/walls'), one: typeof import('../../src/lib/server/one-post'), rally: typeof import('../../src/lib/server/rally');
  let note: typeof import('../../src/lib/server/notifications'), react: typeof import('../../src/lib/server/reactions');
  let owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity'); auth = await import('../../src/lib/server/auth'); posts = await import('../../src/lib/server/posts');
    dm = await import('../../src/lib/server/dm'); m = await import('../../src/lib/server/mutes'); feed = await import('../../src/lib/server/feed');
    walls = await import('../../src/lib/server/walls'); one = await import('../../src/lib/server/one-post'); rally = await import('../../src/lib/server/rally');
    note = await import('../../src/lib/server/notifications'); react = await import('../../src/lib/server/reactions');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return () => owner.end();
  });
  async function man() {
    const handle = 'mu_' + randomBytes(4).toString('hex');
    const r = (await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })) as { sessionId: string };
    return { handle, id: (await auth.getSession(r.sessionId))!.accountId };
  }
  const post = async (who: { id: string }, body: string, parentId: string | null = null, roomId = 'father') =>
    ((await posts.createPost({ accountId: who.id, roomId, body, parentId: parentId ?? undefined })) as { postId: string }).postId;
  const notices = async (who: { id: string }) => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 ORDER BY created_at`, [who.id])).rows.map((r) => r.text as string);

  it('MS-12: no notice he causes; the same acts from another man still arrive; unmute brings them back', async () => {
    const me = await man(), quiet = await man(), other = await man();
    const top = await post(me, 'my post');
    expect(await m.setMute(me.id, quiet.handle.toUpperCase(), true)).toEqual({ ok: true, on: true });
    expect(await m.setMute(me.id, quiet.handle, true)).toEqual({ ok: true, on: true }); // twice is once
    expect(await m.mutedMen(me.id)).toEqual([quiet.handle]);
    await owner.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1)`, [me.id, quiet.id]);
    const thread = (await owner.query(`SELECT id FROM operational.dm_threads WHERE opened_by = $1`, [me.id])).rows[0].id as string;
    await post(quiet, 'his answer', top); await react.setReaction(quiet.id, top, 'respect', true);
    expect(await dm.send(quiet.id, thread, 'still there?')).toMatchObject({ ok: true });
    await note.notify(me.id, 'Mentions', note.lines.shoutout(quiet.handle), null, 'shoutout', quiet.id);
    // the same from a man who is not muted: when his have arrived, so would the others
    await post(other, 'an answer', top);
    await note.notify(me.id, 'Mentions', note.lines.shoutout(other.handle), null, 'shoutout', other.id);
    await expect.poll(async () => (await notices(me)).length).toBe(2);
    await new Promise((r) => setTimeout(r, 300));
    const got = await notices(me);
    expect(got).toHaveLength(2); expect(got.join(' ')).not.toContain(quiet.handle);
    expect((await dm.threads(me.id))[0]).toMatchObject({ last: 'still there?', unread: true }); // his words still come; only the notice does not
    expect(await m.setMute(me.id, quiet.handle, false)).toEqual({ ok: true, on: false });
    await dm.send(quiet.id, thread, 'and now?');
    await expect.poll(async () => (await notices(me)).join(' ')).toContain(note.lines.message(quiet.handle));
  });

  it("MS-12: his posts and replies are out of the feed, the Firesides, the walls and rallies; a post he opens still opens; the muted man's view is unchanged", async () => {
    const me = await man(), quiet = await man();
    const his = await post(quiet, `from the quiet man ${quiet.handle}`), mine = await post(me, 'mine'), reply = await post(quiet, `his reply ${quiet.handle}`, mine);
    expect(await walls.postWin(quiet.id, { body: `his win ${quiet.handle}`, theme: (await import('../../config/walls.v0.json')).default.wins.themes[0], othersCanTry: false })).toMatchObject({ ok: true });
    await posts.createPost({ accountId: me.id, roomId: 'father', body: 'rally me', rally: true });
    const rallyPost = (await owner.query(`SELECT id FROM operational.posts WHERE account_id = $1 AND body = 'rally me'`, [me.id])).rows[0].id as string;
    await owner.query(`UPDATE operational.posts SET rally_opened_at = now() WHERE id = $1`, [rallyPost]);
    await owner.query(`UPDATE operational.posts SET reviewed_at = now() WHERE id = $1`, [await post(quiet, `his rally word ${quiet.handle}`, rallyPost)]);
    const ids = async (who: { id: string }) => JSON.stringify([await feed.feedFor(who.id, { limit: 200 }), await feed.roomPosts(who.id, 'father'), await walls.winsWall(who.id), await one.onePost(who.id, mine), await rally.rallyView(who.id, rallyPost)]);
    const before = await ids(me), hisView = await ids(quiet);
    for (const words of [`from the quiet man ${quiet.handle}`, `his win ${quiet.handle}`, `his reply ${quiet.handle}`, `his rally word ${quiet.handle}`]) expect(before).toContain(words);
    await m.setMute(me.id, quiet.handle, true);
    const after = await ids(me);
    for (const words of [`from the quiet man ${quiet.handle}`, `his win ${quiet.handle}`, `his reply ${quiet.handle}`, `his rally word ${quiet.handle}`]) expect(after).not.toContain(words);
    expect(JSON.stringify(await one.onePost(me.id, his))).toContain(`from the quiet man ${quiet.handle}`); // a link he taps still opens
    expect(await ids(quiet)).toBe(hisView); // never told, by anything he can load
    expect(reply).toBeTruthy();
    const { exportData } = await import('../../src/lib/server/rights');
    expect(await exportData(me.id)).toMatchObject({ menYouMuted: [quiet.handle] });
    expect(JSON.stringify(await exportData(quiet.id))).not.toContain(me.handle); // his copy does not say who muted him
  });

  it('MS-12, by every road a notice can take: the same act by a muted and by another man; exactly the other one is told of', async () => {
    const { sendShoutout, showShoutout, wallShoutouts, profileShoutouts } = await import('../../src/lib/server/shoutouts');
    const { shareCard, sayWelcome, newMajita } = await import('../../src/lib/server/welcome');
    const { askBrother } = await import('../../src/lib/server/plan-backers');
    const talk = await import('../../src/lib/server/talk'), crews = await import('../../src/lib/server/crews');
    const me = await man(), quiet = await man(), other = await man(), men = [quiet, other];
    const texts = async (why: string) => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND why = $2`, [me.id, why])).rows.map((r) => r.text as string);
    /** the unmuted man's line arrives; a moment later the muted man's is still not there */
    const only = async (why: string, want: string[]) => { await expect.poll(() => texts(why)).toEqual(want); await new Promise((r) => setTimeout(r, 250)); expect(await texts(why)).toEqual(want); };
    const top = await post(me, 'an open door');
    for (const x of men) await post(x, 'an answer first', top);
    for (const x of [me, ...men]) for (const n of [1, 2]) await post(x, 'own post ' + n); // opens his inbox
    const early = (await talk.ask(quiet.id, me.handle, 'before the mute')) as { requestId: string };
    expect(early.requestId).toBeTruthy(); expect(await texts('talk_ask')).toHaveLength(1);
    await m.setMute(me.id, quiet.handle, true);
    expect(await texts('talk_ask')).toEqual([]); // the one still waiting in his list goes with the mute
    await talk.ask(other.id, me.handle, ''); await only('talk_ask', [note.lines.talkAsked(other.handle)]);

    const crew = 'k-' + randomBytes(5).toString('hex');
    await owner.query(`INSERT INTO operational.rooms (id, name, description, sensitive, tier) VALUES ($1, 'Synthetic crew', 'x', true, 'crew')`, [crew]);
    await owner.query(`INSERT INTO operational.crews (id, code, name, theme, language, huddle_time, huddle_weekday, huddle_minute, status, charter_version) VALUES ($1, $2, 'Synthetic crew', 'fatherhood', 'English', 'evening', 1, 1080, 'open', 'v0')`, [crew, randomBytes(8).toString('hex').toUpperCase().replace(/[^A-Z2-9]/g, 'Z').slice(0, 8)]);
    for (const x of [me, ...men]) await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 'v0')`, [crew, x.id]);
    for (const x of men) expect(await sendShoutout({ accountId: x.id, role: 'member' }, { to: me.handle, line: 'thanks from ' + x.handle, clientRef: crypto.randomUUID() }), 'shoutout').toMatchObject({ ok: true });
    await only('shoutout', [note.lines.shoutout(other.handle)]);
    // shown by a third man: out of the wall and his profile for the muter, not for others; one shown by himself stays, to take down
    const third = await man();
    const thanks = async (to: { id: string }, line: string, on: 'wall' | 'profile') => { const { rows } = await owner.query(`INSERT INTO operational.shoutouts (from_id, to_id, line) VALUES ($1, $2, $3) RETURNING id`, [quiet.id, to.id, line]); expect(await showShoutout(to.id, rows[0].id, on)).toMatchObject({ ok: true }); };
    await thanks(third, `wall to third ${me.handle}`, 'wall'); await thanks(third, `profile of third ${me.handle}`, 'profile'); await thanks(me, `wall to me ${me.handle}`, 'wall');
    const wall = async (who: { id: string }) => (await wallShoutouts(who.id, 200)).map((x) => x.line);
    expect(await wall(other)).toEqual(expect.arrayContaining([`wall to third ${me.handle}`, `wall to me ${me.handle}`]));
    expect(await wall(me)).toContain(`wall to me ${me.handle}`); expect(await wall(me)).not.toContain(`wall to third ${me.handle}`);
    expect(await profileShoutouts(other.id, third.handle)).toHaveLength(1); expect(await profileShoutouts(me.id, third.handle)).toEqual([]);

    await shareCard(me.id, false);
    for (const x of men) expect(await sayWelcome(x.id, me.handle)).toEqual({ ok: true });
    await only('welcome', [note.lines.welcome(other.handle)]);
    await shareCard(quiet.id, false);
    const strip = async (who: { id: string }) => { const all: string[] = []; let after: string | null = null; for (let i = 0; i < 40; i++) { const p = await newMajita(who.id, after); all.push(...p.men.map((x) => x.handle)); if (!p.more) break; after = p.men.at(-1)!.handle; } return all; };
    expect(await strip(other)).toContain(quiet.handle); expect(await strip(me)).not.toContain(quiet.handle);

    for (const x of men) expect(await crews.missedYou(x.id, crew, me.handle)).toEqual({ ok: true });
    await only('crew_nudge', [note.lines.missedYou()]);
    for (const x of men) expect(await askBrother(x.id, { ref: crypto.randomUUID(), to: me.handle, title: 'Walk', step: 'One walk', days: 7 }), 'co-sign').toMatchObject({ ok: true });
    await only('backAsked', [note.lines.backAsked(other.handle)]);

    // Pass it down: his question and his answer are out of the muter's list, the other man's stay
    const q = async (who: { id: string }, body: string, parentId: string | null = null) => ((await posts.createPost({ accountId: who.id, roomId: (await import('../../config/walls.v0.json')).default.passdown.id, body, parentId: parentId ?? undefined, wall: parentId ? undefined : ({ theme: null, othersCanTry: false } as never) })) as { postId: string }).postId;
    const mine = await q(me, 'my question'); const ans = [] as string[];
    for (const x of men) ans.push(await q(x, 'answer by ' + x.handle, mine));
    const list = JSON.stringify(await walls.passItDown(me.id));
    expect(list).toContain('answer by ' + other.handle); expect(list).not.toContain('answer by ' + quiet.handle);
    const theirs = await q(other, 'other asks'); await post(me, 'x'); const mineAns = await q(me, 'my answer', theirs);
    const his = await q(quiet, 'quiet asks'), mineToHim = await q(me, 'my answer to him', his);
    expect(await walls.markHelpful(quiet.id, mineToHim, true)).toMatchObject({ ok: true }); expect(await walls.markHelpful(other.id, mineAns, true)).toMatchObject({ ok: true });
    await expect.poll(async () => (await owner.query(`SELECT ref FROM operational.notifications WHERE account_id = $1 AND text = $2`, [me.id, note.lines.helpful()])).rows).toEqual([{ ref: mineAns }]);

    // a muted man's ask for a rally does not use up the one time he is asked: the next brother's does it
    const { requestRally } = await import('../../src/lib/server/rally');
    const door = await post(me, 'rally this?');
    await requestRally(quiet.id, door, true); await new Promise((r) => setTimeout(r, 250)); expect(await texts('rally_ask')).toEqual([]);
    await requestRally(other.id, door, true); await expect.poll(() => texts('rally_ask')).toHaveLength(1);

    // a line to the whole Fireside that he caused (a challenge sent or taken up)
    await owner.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ('father', $1), ('father', $2) ON CONFLICT DO NOTHING`, [me.id, third.id]);
    for (const x of men) await note.notifyRoom(['father'], 'a challenge by ' + x.handle, 'synthetic', 'challenge', x.id);
    expect(await texts('challenge')).toEqual(['a challenge by ' + other.handle]);
    expect((await owner.query(`SELECT count(*)::int AS n FROM operational.notifications WHERE account_id = $1 AND why = 'challenge'`, [third.id])).rows[0].n).toBe(2);

    // his face is off the posts the muter reads; what others see is the same
    await owner.query(`UPDATE operational.posts SET show_counts = true WHERE id = $1`, [door]);
    for (const x of men) await react.setReaction(x.id, door, 'solidarity', true);
    const faces = async (who: { id: string }) => (await feed.roomPosts(who.id, 'father', 200)).find((p) => p.id === door)!;
    expect(await faces(me)).toMatchObject({ solidarityBy: [other.handle], solidarityN: 2 });
    expect((await faces(third)).solidarityBy.sort()).toEqual([quiet.handle, other.handle].sort());
    // he asked the muted man something: the answer still reaches him
    await post(third, 'an answer too', top); await m.setMute(me.id, third.handle, true);
    const asked = (await talk.ask(me.id, third.handle, '')) as { requestId: string };
    expect(await talk.answer(third.id, asked.requestId, 'yes')).toMatchObject({ ok: true });
    await expect.poll(() => texts('talk_yes')).toHaveLength(1);
  });

  it('a man who blocked him answers like a name nobody has; himself too', async () => {
    const me = await man(), blocker = await man();
    await dm.setBlock(blocker.id, me.handle, true);
    const none = await m.setMute(me.id, 'nobody_zz_' + randomBytes(3).toString('hex'), true);
    expect(none).toEqual({ ok: false, reason: 'not_found' });
    expect(await m.setMute(me.id, blocker.handle, true)).toEqual(none);
    expect(await m.setMute(me.id, me.handle, true)).toEqual(none);
  });

  it('MS-13: a block names the crew they share, never one where he hid his row, and nothing on an unblock', async () => {
    const me = await man(), mate = await man(), hidden = await man();
    const crew = 'k-' + randomBytes(5).toString('hex');
    await owner.query(`INSERT INTO operational.rooms (id, name, description, sensitive, tier) VALUES ($1, 'Synthetic crew', 'x', true, 'crew')`, [crew]);
    await owner.query(`INSERT INTO operational.crews (id, code, name, theme, language, huddle_time, huddle_weekday, huddle_minute, status, charter_version) VALUES ($1, $2, 'Synthetic crew', 'fatherhood', 'English', 'evening', 1, 1080, 'open', 'v0')`, [crew, randomBytes(8).toString('hex').toUpperCase().replace(/[^A-Z2-9]/g, 'Z').slice(0, 8)]);
    for (const [who, hide] of [[me, false], [mate, false], [hidden, true]] as const) await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version, hide_row) VALUES ($1, $2, 'v0', $3)`, [crew, who.id, hide]);
    expect(await dm.setBlock(me.id, mate.handle, true)).toEqual({ ok: true, blocked: true, crews: [{ id: crew, name: 'Synthetic crew' }] });
    expect(await dm.setBlock(me.id, mate.handle, false)).toEqual({ ok: true, blocked: false, crews: [] });
    expect(await dm.setBlock(me.id, hidden.handle, true)).toEqual({ ok: true, blocked: true, crews: [] });
    expect(await dm.setBlock(me.id, (await man()).handle, true)).toMatchObject({ crews: [] });
    // the mate had blocked him first: his crew page already leaves the mate out, so the answer names no crew
    await dm.setBlock(mate.id, me.handle, true);
    expect(await dm.setBlock(me.id, mate.handle, true)).toEqual({ ok: true, blocked: true, crews: [] });
  });

  it('ST-06: counts start hidden; the switch holds for posts he makes after it, not for the ones before; read receipts stay as they were', async () => {
    const me = await man();
    const shown = async (p: string) => (await owner.query(`SELECT show_counts FROM operational.posts WHERE id = $1`, [p])).rows[0].show_counts;
    const first = await post(me, 'one');
    expect(await m.countsDefault(me.id)).toBe(false);
    await dm.setReceipts(me.id, false);
    await m.setCountsDefault(me.id, true);
    expect([await shown(first), await shown(await post(me, 'two')), await m.countsDefault(me.id), await dm.receiptsOn(me.id)]).toEqual([false, true, true, false]);
    await m.setCountsDefault(me.id, false);
    expect(await shown(await post(me, 'three'))).toBe(false);
    await m.setCountsDefault(me.id, true);
    expect(await shown(await post(me, 'a reply', first))).toBe(false); // a reply never starts out shown
  });
});
