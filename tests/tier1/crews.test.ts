import { describe, it, expect, beforeAll } from 'vitest';
import { workDone } from '../../src/lib/server/shutdown';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/crews-community.v0.json';

/**
 * F7 (Tier 1) — crews (N86-N89, MJ-18, MJ-19, MJ-21, MJ-33). Real database. A crew opens only when a moderator agrees to
 * hold it; matching is his picks alone; eight men at most, even all at once; two men who blocked each other are never put
 * together and never told why; only men in it can read or write; leaving is silent; the goal shows only who is done.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 crews SKIPPED: database not configured.');
const ALL = [true, true, true] as [boolean, boolean, boolean];
const T = cfg.crews;

describe.skipIf(!HAVE_DB)('crews (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), crews: typeof import('../../src/lib/server/crews');
  let posts: typeof import('../../src/lib/server/posts'), feed: typeof import('../../src/lib/server/feed'), one: typeof import('../../src/lib/server/one-post'), rally: typeof import('../../src/lib/server/rally');
  let notifs: typeof import('../../src/lib/server/notifications'), prefs: typeof import('../../src/lib/server/room-prefs'), rights: typeof import('../../src/lib/server/rights'), shout: typeof import('../../src/lib/server/shoutouts');
  let owner: pg.Client;
  let mod: { accountId: string; role: string };

  beforeAll(async () => {
    [id, auth, crews, posts, feed, one, rally, notifs, prefs, rights, shout] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/auth'), import('../../src/lib/server/crews'),
      import('../../src/lib/server/posts'), import('../../src/lib/server/feed'), import('../../src/lib/server/one-post'), import('../../src/lib/server/rally'), import('../../src/lib/server/notifications'),
      import('../../src/lib/server/room-prefs'), import('../../src/lib/server/rights'), import('../../src/lib/server/shoutouts')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    mod = { accountId: (await owner.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0].id, role: 'moderator' };
    await owner.query(`UPDATE operational.crews SET status = 'closed' WHERE status = 'open'`); // crews from an earlier run would match too
    return async () => { await owner.end(); };
  });
  async function man(crisis = false) {
    const handle = 'cw_' + randomBytes(4).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: ALL, consents: [true, crisis, false, false] });
    return { handle, accountId: (await auth.getSession((res as { sessionId: string }).sessionId))!.accountId };
  }
  const picks = (over: Partial<import('../../src/lib/server/crews').Picks> = {}) => ({ theme: 'fatherhood', language: 'Afrikaans', time: T.times[2], province: null, ...over });
  async function open(by: { accountId: string }, over = {}, extraLine?: string) {
    const r = await crews.requestCrew(by.accountId, { ...picks(over), name: 'Crew ' + randomBytes(3).toString('hex'), extraLine });
    const crewId = (r as { id: string }).id;
    expect(await crews.decideCrew(mod, crewId, { yes: true, reason: '' })).toEqual({ ok: true });
    return crewId;
  }
  const block = (a: { accountId: string }, b: { accountId: string }) => owner.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [a.accountId, b.accountId]);
  const seen = async (m: { accountId: string }) => (await crews.openCrews(m.accountId)).map((c) => c.id);

  it('a new crew waits for a moderator: nobody can find or join it, and a no carries a reason only he sees', async () => {
    const a = await man(), b = await man();
    expect(await crews.requestCrew(a.accountId, { ...picks(), name: '<b>x</b>' })).toEqual({ ok: false, reason: 'bad_name' });
    expect(await crews.requestCrew(a.accountId, { ...picks({ theme: 'nope' }), name: 'Fine name' })).toEqual({ ok: false, reason: 'bad_request' });
    const asked = await crews.requestCrew(a.accountId, { ...picks(), name: 'Sunday men' });
    const crewId = (asked as { id: string }).id;
    expect(await crews.requestCrew(a.accountId, { ...picks(), name: 'Second one' })).toEqual({ ok: false, reason: 'too_many_open' });
    expect(await seen(b)).not.toContain(crewId);
    expect(await crews.joinCrew(b.accountId, crewId)).toEqual({ ok: false, reason: 'not_open' });
    expect(await crews.crewPage(a.accountId, crewId)).toBeNull();
    expect((await crews.crewRequests(mod)).find((q) => q.id === crewId)).toMatchObject({ handle: a.handle, name: 'Sunday men' });
    expect(await crews.crewRequests({ accountId: b.accountId, role: 'member' })).toEqual([]);
    expect(await crews.decideCrew({ accountId: b.accountId, role: 'member' }, crewId, { yes: true, reason: '' })).toEqual({ ok: false, reason: 'forbidden' });
    expect(await crews.decideCrew(mod, crewId, { yes: false, reason: ' ' })).toEqual({ ok: false, reason: 'reason_required' });
    expect(await crews.decideCrew(mod, crewId, { yes: false, reason: 'We have one like it.' })).toEqual({ ok: true });
    expect(await crews.decideCrew(mod, crewId, { yes: true, reason: '' })).toEqual({ ok: false, reason: 'not_found' });
    expect((await crews.myCrews(a.accountId)).requests[0]).toEqual({ name: 'Sunday men', status: 'declined', reason: 'We have one like it.' });
    await workDone();
    expect((await notifs.listNotifications(a.accountId))[0]).toMatchObject({ why: 'crew_asked', href: '/crews' });
  });

  it('matches on his picks alone; no fit puts him on the wait list, and he is told when one opens', async () => {
    const a = await man(), b = await man(), c = await man();
    const p = picks({ theme: 'skills', language: 'isiXhosa' });
    expect(await crews.matchCrew(b.accountId, p)).toEqual({ ok: true, crew: null });
    expect((await crews.myCrews(b.accountId)).waiting).toEqual({ theme: 'Skills & purpose', language: 'isiXhosa', time: T.times[2] });
    const far = await open(a, { theme: 'skills', language: 'isiXhosa', province: 'Limpopo' });
    await workDone();
    const told = (await notifs.listNotifications(b.accountId)).filter((n) => n.why === 'crew_wait');
    expect(told).toHaveLength(1);
    expect(told[0].href).toBe('/crews/charter?crew=' + far);
    const near = await open(c, { theme: 'skills', language: 'isiXhosa', province: 'Gauteng' });
    await workDone();
    expect((await notifs.listNotifications(b.accountId)).filter((n) => n.why === 'crew_wait')).toHaveLength(2); // still waiting: the first may have filled up
    expect((await crews.matchCrew(b.accountId, { ...p, province: 'Gauteng' }) as { crew: { id: string } }).crew.id).toBe(near);
    expect(await crews.matchCrew(b.accountId, { ...p, time: T.times[0] })).toEqual({ ok: true, crew: null }); // a different time is not a match
    // the card says nothing about how many are in it or who
    expect(JSON.stringify(await crews.openCrews(b.accountId))).not.toMatch(/member|count|handle|code/i);
    expect(await crews.joinCrew(b.accountId, near)).toEqual({ ok: true });
    expect((await crews.myCrews(b.accountId)).waiting).toBeNull();
  });

  it('eight men at most, even when ten join at the same moment', async () => {
    const a = await man(), men = await Promise.all(Array.from({ length: 10 }, () => man()));
    const crewId = await open(a);
    const got = await Promise.all(men.map((m) => crews.joinCrew(m.accountId, crewId)));
    expect(got.filter((r) => r.ok)).toHaveLength(7);
    expect(got.filter((r) => !r.ok).every((r) => (r as { reason: string }).reason === 'not_open')).toBe(true);
    const code = (await crews.crewPage(a.accountId, crewId))!.code;
    const out = men[got.findIndex((r) => !r.ok)];
    expect(await crews.crewByCode(out.accountId, code)).toBeNull(); // a full crew answers like a wrong code
  });

  it('a man in two crews at most, and one he asked for counts', async () => {
    const two = await open(await man()), three = await open(await man());
    const busy = await man();
    const both = await Promise.all([crews.joinCrew(busy.accountId, two), crews.joinCrew(busy.accountId, three), open(await man()).then((x) => crews.joinCrew(busy.accountId, x))]);
    expect(both.filter((r) => r.ok)).toHaveLength(2);
    expect(both.find((r) => !r.ok)).toEqual({ ok: false, reason: 'too_many' });
    // a crew he asked for counts too: a late yes can never make it three
    expect(await crews.requestCrew(busy.accountId, { ...picks(), name: 'One more' })).toEqual({ ok: false, reason: 'too_many' });
    const asker = await man();
    await crews.requestCrew(asker.accountId, { ...picks(), name: 'Waiting on it' });
    expect(await crews.joinCrew(asker.accountId, three)).toEqual({ ok: true });
    expect(await crews.joinCrew(asker.accountId, two)).toEqual({ ok: false, reason: 'too_many' });
  });

  it('two men who blocked each other are never put together, and the answer is the same as for a full crew', async () => {
    const a = await man(), b = await man();
    const crewId = await open(a, { theme: 'body', language: 'Setswana' });
    const code = (await crews.crewPage(a.accountId, crewId))!.code;
    expect((await crews.crewByCode(b.accountId, code.toLowerCase()))!.id).toBe(crewId);
    await block(a, b);
    // nor is a waiting man told of a crew he would not be let into
    await crews.matchCrew(b.accountId, picks({ theme: 'body', language: 'English' }));
    await open(a, { theme: 'body', language: 'English' });
    await workDone();
    expect((await notifs.listNotifications(b.accountId)).filter((n) => n.why === 'crew_wait')).toEqual([]);
    expect(await seen(b)).not.toContain(crewId);
    // the man who made the block is shown nothing new: hiding the crew would tell him which one the other man is in
    const nosy = await man();
    const list = await seen(nosy);
    await block(nosy, a);
    expect(await seen(nosy)).toEqual(list);
    expect((await crews.crewByCode(nosy.accountId, code))!.id).toBe(crewId);
    expect(await crews.joinCrew(nosy.accountId, crewId)).toEqual({ ok: false, reason: 'not_open' });
    expect(await crews.crewByCode(b.accountId, code)).toBeNull();
    expect(await crews.crewForJoining(b.accountId, crewId)).toBeNull();
    expect(await crews.matchCrew(b.accountId, picks({ theme: 'body', language: 'Setswana' }))).toEqual({ ok: true, crew: null });
    expect(await crews.joinCrew(b.accountId, crewId)).toEqual({ ok: false, reason: 'not_open' });
  });

  it('the chat is for the men in it, and nowhere else: not a feed, a room list, a rally or a profile', async () => {
    const a = await man(true), b = await man(), x = await man();
    const crewId = await open(a, { theme: 'money' }, 'We start on time.');
    expect((await crews.crewForJoining(b.accountId, crewId))!.extraLine).toBe('We start on time.');
    expect(await crews.sayInCrew(x.accountId, crewId, 'let me in')).toEqual({ ok: false, reason: 'bad_room' });
    expect((await owner.query('SELECT 1 FROM operational.room_members WHERE room_id = $1 AND account_id = $2', [crewId, x.accountId])).rowCount).toBe(0);
    expect(await posts.joinRoom(x.accountId, crewId)).toBe(false); // never past the charter
    expect(await posts.leaveRoom(a.accountId, crewId)).toBe(false);
    await crews.joinCrew(b.accountId, crewId);
    const said = await crews.sayInCrew(a.accountId, crewId, 'hello brothers');
    const postId = (said as { postId: string }).postId;
    expect((await crews.crewPage(b.accountId, crewId))!.messages.map((m) => m.body)).toEqual(['hello brothers']);
    expect(await crews.crewPage(x.accountId, crewId)).toBeNull();
    expect(await one.onePost(x.accountId, postId)).toBeNull();
    expect(await feed.roomPosts(x.accountId, crewId)).toEqual([]);
    for (const m of [a, b, x]) expect((await feed.feedFor(m.accountId, { limit: 200 })).some((p) => p.id === postId)).toBe(false);
    expect(await posts.myRooms(b.accountId)).not.toContain(crewId);
    expect(prefs.neverOnProfile(crewId)).toBe(true);
    expect((await one.onePost(b.accountId, postId))!.rallyAsk).toBe('closed');
    expect(await rally.requestRally(b.accountId, postId, true)).toEqual({ ok: false, reason: 'not_found' });
    const sly = await posts.createPost({ accountId: a.accountId, roomId: crewId, body: 'rally me', rally: true });
    expect((await rally.openRallyRequests()).some((q) => q.id === (sly as { postId: string }).postId)).toBe(false);
    // a reply is a message here too, and goes when the one it answers goes; "trusted only" stays with trusted men
    const top = (await crews.sayInCrew(a.accountId, crewId, 'top') as { postId: string }).postId;
    await posts.createPost({ accountId: b.accountId, roomId: crewId, body: 'my reply', parentId: top });
    const bodies = async (m: { accountId: string }) => (await crews.crewPage(m.accountId, crewId))!.messages.filter((q) => ['top', 'my reply'].includes(q.body)).map((q) => [q.body, q.reply]);
    expect(await bodies(a)).toEqual([['top', false], ['my reply', true]]);
    await owner.query('UPDATE operational.posts SET deleted_at = now() WHERE id = $1', [top]);
    expect(await bodies(a)).toEqual([]);
    const shy = await crews.sayInCrew(a.accountId, crewId, 'trusted only');
    await owner.query(`UPDATE operational.posts SET visibility = 'trusted' WHERE id = $1`, [(shy as { postId: string }).postId]);
    expect((await crews.crewPage(b.accountId, crewId))!.messages.some((q) => q.body === 'trusted only')).toBe(false);
    // the crew never shows in the audit trail beside a member's name
    expect((await owner.query(`SELECT 1 FROM audit.log WHERE meta::text LIKE $1 AND actor = $2`, ['%' + crewId + '%', a.accountId])).rowCount).toBe(0);
    // heavy words: the message goes through, and a person gets it, like any other post
    const phrase = (Object.values((await import('../../config/lexicon.v2.json')).default.categories)[0] as { en: string[] }).en[0];
    const heavy = await crews.sayInCrew(a.accountId, crewId, phrase);
    expect(heavy).toMatchObject({ ok: true, offeredHelp: true });
    // once they block each other, neither sees the other's messages or row
    await block(b, a);
    expect((await crews.crewPage(b.accountId, crewId))!.messages).toEqual([]);
    expect((await crews.crewPage(a.accountId, crewId))!.members.map((m) => m.handle)).toEqual([a.handle]);
  });

  it('older messages come a page at a time, none twice and none missed', async () => {
    const a = await man(), crewId = await open(a);
    await owner.query(`INSERT INTO operational.posts (account_id, room_id, body, created_at) SELECT $1, $2, 'm' || g, now() - interval '1 hour' + (g / 2) * interval '1 second' FROM generate_series(1, 65) g`, [a.accountId, crewId]);
    const all: string[] = [];
    let before: string | null = null;
    for (let i = 0; i < 5; i++) {
      const p: NonNullable<Awaited<ReturnType<typeof crews.crewPage>>> = (await crews.crewPage(a.accountId, crewId, before))!;
      all.unshift(...p.messages.map((m) => m.body));
      if (!(before = p.older)) break;
    }
    expect(all).toHaveLength(65);
    expect(new Set(all).size).toBe(65);
    expect(all.slice(-2).sort()).toEqual(['m64', 'm65']);
  });

  it('the goal is one a week from the list; only "done" is ever told; a hidden man is not named', async () => {
    const a = await man(), b = await man(), x = await man(), crewId = await open(a);
    await crews.joinCrew(b.accountId, crewId);
    expect(await crews.tickGoal(a.accountId, crewId, true)).toEqual({ ok: false, reason: 'not_found' }); // no goal yet
    expect(await crews.setGoal(a.accountId, crewId, 'my own words')).toEqual({ ok: false, reason: 'bad_request' });
    expect(await crews.setGoal(x.accountId, crewId, T.goals[0])).toEqual({ ok: false, reason: 'not_found' });
    expect(await crews.setGoal(a.accountId, crewId, T.goals[0])).toEqual({ ok: true });
    expect(await crews.setGoal(b.accountId, crewId, T.goals[1])).toEqual({ ok: false, reason: 'already_set' });
    expect(await crews.tickGoal(x.accountId, crewId, true)).toEqual({ ok: false, reason: 'not_found' });
    for (let i = 0; i < 2; i++) expect(await crews.tickGoal(b.accountId, crewId, true)).toEqual({ ok: true });
    expect((await crews.crewPage(a.accountId, crewId))!.goal).toEqual({ text: T.goals[0], done: [b.handle], mine: false });
    await crews.setMine(b.accountId, crewId, { hideRow: true });
    const page = (await crews.crewPage(a.accountId, crewId))!;
    expect(page.goal!.done).toEqual([]);
    expect(page.members.map((m) => m.handle)).toEqual([a.handle]);
    expect((await crews.crewPage(b.accountId, crewId))!).toMatchObject({ goal: { mine: true }, me: { hideRow: true } });
    await crews.tickGoal(b.accountId, crewId, false);
    expect((await crews.crewPage(b.accountId, crewId))!.goal!.mine).toBe(false);
  });

  it('"Missed you": once a week, never named, and muting it is told to nobody', async () => {
    const a = await man(), b = await man(), x = await man(), crewId = await open(a);
    await crews.joinCrew(b.accountId, crewId);
    const got = async () => { await workDone(); return (await notifs.listNotifications(b.accountId)).filter((n) => n.why === 'crew_nudge'); };
    expect(await crews.missedYou(x.accountId, crewId, b.handle)).toEqual({ ok: false, reason: 'not_found' });
    expect(await crews.missedYou(a.accountId, crewId, x.handle)).toEqual({ ok: false, reason: 'not_found' });
    expect(await crews.missedYou(a.accountId, crewId, b.handle)).toEqual({ ok: true });
    expect(await crews.missedYou(a.accountId, crewId, b.handle)).toEqual({ ok: false, reason: 'already_sent' });
    expect(await got()).toHaveLength(1);
    expect(JSON.stringify(await got())).not.toContain(a.handle);
    await owner.query('DELETE FROM operational.crew_nudges WHERE crew_id = $1', [crewId]);
    await crews.setMine(b.accountId, crewId, { muteNudges: true });
    expect(await crews.missedYou(a.accountId, crewId, b.handle)).toEqual({ ok: true });
    expect(await got()).toHaveLength(1);
  });

  it('leaving is silent and complete; asking to move is seen only by the moderator who holds the crew', async () => {
    const a = await man(), b = await man(), crewId = await open(a);
    await crews.joinCrew(b.accountId, crewId);
    await crews.sayInCrew(b.accountId, crewId, 'bye');
    await crews.setGoal(a.accountId, crewId, T.goals[0]);
    await crews.tickGoal(b.accountId, crewId, true);
    expect(await crews.askToMove(b.accountId, crewId, true)).toBe(true);
    expect((await crews.moveRequests(mod)).some((m) => m.handle === b.handle)).toBe(true);
    expect((await crews.moveRequests({ accountId: a.accountId, role: 'moderator' })).some((m) => m.handle === b.handle)).toBe(false);
    expect(JSON.stringify(await crews.crewPage(a.accountId, crewId))).not.toMatch(/"wantsMove":true/);
    await workDone(); // his own "your crew is open" has landed (L788)
    const before = (await notifs.listNotifications(a.accountId)).length;
    expect(await crews.leaveCrew(b.accountId, crewId)).toBe(true);
    expect(await crews.leaveCrew(b.accountId, crewId)).toBe(false);
    await workDone();
    expect((await notifs.listNotifications(a.accountId)).length).toBe(before);
    expect(await crews.crewPage(b.accountId, crewId)).toBeNull();
    expect(await crews.sayInCrew(b.accountId, crewId, 'still here?')).toEqual({ ok: false, reason: 'bad_room' });
    const page = (await crews.crewPage(a.accountId, crewId))!;
    expect(page.members).toHaveLength(1);
    expect(page.goal!.done).toEqual([]);
  });

  it('a crew mate can be thanked, a stranger cannot; his export holds his crews and no other man; deletion takes them', async () => {
    const a = await man(), b = await man(), x = await man(), crewId = await open(a);
    await crews.joinCrew(b.accountId, crewId);
    expect((await shout.whoCanIThank(a.accountId)).people).toEqual([b.handle]);
    expect(await shout.sendShoutout({ accountId: a.accountId, role: 'member' }, { to: b.handle, line: 'Sharp for Sunday' })).toEqual({ ok: true });
    expect(await shout.sendShoutout({ accountId: a.accountId, role: 'member' }, { to: x.handle, line: 'Hi' })).toEqual({ ok: false, reason: 'not_allowed' });
    const mine = (await rights.exportData(a.accountId)).crews;
    expect(mine.joined[0]).toMatchObject({ crewId, charterVersion: T.charterVersion });
    expect(mine.asked).toHaveLength(1);
    expect(JSON.stringify(mine)).not.toContain(b.handle);
    await crews.leaveCrew(x.accountId, crewId);
    await crews.matchCrew(a.accountId, picks({ theme: 'skills', language: 'Setswana' }));
    await crews.setGoal(a.accountId, crewId, T.goals[0]); await crews.tickGoal(a.accountId, crewId, true);
    const pending = (await crews.requestCrew(a.accountId, { ...picks(), name: 'Never opened', extraLine: 'my own words' }) as { id: string }).id;
    await owner.query(`UPDATE operational.crews SET extra_line = 'his line' WHERE id = $1`, [crewId]);
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days' WHERE id = $1`, [a.accountId]);
    expect((await crews.crewRequests(mod)).some((q) => q.id === pending)).toBe(false);
    expect((await rights.purgeDueDeletions()).purged).toContain(a.accountId);
    expect((await owner.query('SELECT 1 FROM operational.crews WHERE id = $1', [pending])).rowCount).toBe(0);
    expect((await owner.query('SELECT extra_line, requested_by FROM operational.crews WHERE id = $1', [crewId])).rows[0]).toEqual({ extra_line: null, requested_by: null });
    for (const t of ['crew_members', 'crew_waits', 'crew_goal_ticks']) expect((await owner.query(`SELECT 1 FROM operational.${t} WHERE account_id = $1`, [a.accountId])).rowCount, t).toBe(0);
    expect((await crews.crewPage(b.accountId, crewId))!.members.map((m) => m.handle)).toEqual([b.handle]); // the crew carries on
  });

  it('a crew on a private theme takes only the gentle stickers, any other crew takes all', async () => {
    const stickers = await import('../../src/lib/server/stickers');
    const a = await man(), b = await man(), x = await man();
    for (const [theme, want] of [['habits', { ok: false, reason: 'not_allowed_here' }], ['money', { ok: true }]] as const) {
      const crewId = await open(a, { theme: 'money' });
      await crews.joinCrew(b.accountId, crewId);
      await owner.query(`UPDATE operational.crews SET theme = $2 WHERE id = $1`, [crewId, theme]); // F131: a crew from before the private theme was switched off
      const id = (await crews.sayInCrew(a.accountId, crewId, 'hi') as { postId: string }).postId;
      expect(await stickers.sendSticker({ accountId: b.accountId, role: 'member' }, id, 'Light', 1), theme).toEqual(want);
      expect(await stickers.sendSticker({ accountId: b.accountId, role: 'member' }, id, 'Respect', 1), theme).toEqual({ ok: true });
      expect(await stickers.sendSticker({ accountId: x.accountId, role: 'member' }, id, 'Respect', 1), theme).toEqual({ ok: false, reason: 'not_found' });
    }
  });

  it('a crew whose moderator has gone takes nobody in and says so, until another one takes it over', async () => {
    const a = await man(), b = await man(), crewId = await open(a), staff = await man();
    await owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [staff.accountId]);
    const other = { accountId: staff.accountId, role: 'moderator' };
    expect(await crews.takeOver(other, crewId)).toBe(false); // held by a moderator still here
    await owner.query('UPDATE operational.crews SET held_by = NULL WHERE id = $1', [crewId]);
    expect(await crews.joinCrew(b.accountId, crewId)).toEqual({ ok: false, reason: 'not_open' });
    expect((await crews.crewPage(a.accountId, crewId))!.guide).toBe(T.noGuideLine);
    expect((await crews.crewsWithoutHolder(other)).some((w) => w.id === crewId)).toBe(true);
    expect(await crews.takeOver({ accountId: b.accountId, role: 'member' }, crewId)).toBe(false);
    expect(await crews.takeOver(other, crewId)).toBe(true);
    expect((await crews.crewPage(a.accountId, crewId))!.guide).toBe(T.guideLine);
    // he can offer a man who asked another crew; the man reads its charter and decides
    const to = await open(await man());
    expect(await crews.offerMove(other, crewId, a.handle, to)).toBe(false); // he did not ask
    await crews.askToMove(a.accountId, crewId, true);
    expect(await crews.offerMove(mod, crewId, a.handle, to)).toBe(false); // not his crew any more
    expect(await crews.offerMove(other, crewId, a.handle, to)).toBe(true);
    await workDone();
    expect((await notifs.listNotifications(a.accountId)).find((n) => n.why === 'crew_move')).toMatchObject({ href: '/crews/charter?crew=' + to });
    expect((await crews.myCrews(a.accountId)).crews.map((w) => w.id)).toEqual([crewId]);
    await owner.query(`UPDATE operational.accounts SET role = 'member' WHERE id = $1`, [staff.accountId]);
    expect((await crews.crewPage(a.accountId, crewId))!.guide).toBe(T.noGuideLine); // no longer a moderator, no longer holding
  });

  // F131 (the supervisor's review of PR 5): a crew on the private theme says something about a man's health or conduct, and there is
  // no specific, withdrawable consent for that yet (consent is the Crisis builder's: docs/plan/needs-crisis.md). Until there is,
  // the theme is off on the server: nothing is written for it by any of the three ways in.
  it('the private theme is switched off: no match or wait, no join and no request is written for it', async () => {
    expect(T.themes.filter((t) => t.sensitive).every((t) => (t as { open?: boolean }).open === false)).toBe(true);
    const a = await man(), b = await man();
    expect(await crews.matchCrew(a.accountId, picks({ theme: 'habits' }))).toEqual({ ok: false, reason: 'bad_request' });
    expect((await owner.query(`SELECT 1 FROM operational.crew_waits WHERE account_id = $1`, [a.accountId])).rowCount).toBe(0);
    expect(await crews.requestCrew(a.accountId, { ...picks({ theme: 'habits' }), name: 'Crew ' + randomBytes(3).toString('hex') })).toEqual({ ok: false, reason: 'bad_request' });
    expect((await owner.query(`SELECT 1 FROM operational.crews WHERE requested_by = $1`, [a.accountId])).rowCount).toBe(0);
    // a crew from before: it carries on for the men in it, and takes nobody new, by its list, its code or its id
    const crewId = await open(b);
    await owner.query(`UPDATE operational.crews SET theme = 'habits' WHERE id = $1`, [crewId]);
    const code = (await owner.query(`SELECT code FROM operational.crews WHERE id = $1`, [crewId])).rows[0].code;
    expect((await crews.openCrews(a.accountId)).map((w) => w.id)).not.toContain(crewId);
    expect(await crews.crewByCode(a.accountId, code)).toBeNull();
    expect(await crews.crewForJoining(a.accountId, crewId)).toBeNull();
    expect(await crews.joinCrew(a.accountId, crewId)).toEqual({ ok: false, reason: 'not_open' });
    expect((await owner.query(`SELECT 1 FROM operational.crew_members WHERE account_id = $1`, [a.accountId])).rowCount).toBe(0);
    expect((await owner.query(`SELECT 1 FROM operational.room_members WHERE account_id = $1 AND room_id = $2`, [a.accountId, crewId])).rowCount).toBe(0);
    expect((await crews.crewPage(b.accountId, crewId))!.members.map((m) => m.handle)).toEqual([b.handle]);
    // a request made before the switch cannot be approved into it
    const asked = (await crews.requestCrew(a.accountId, { ...picks(), name: 'Crew ' + randomBytes(3).toString('hex') }) as { id: string }).id;
    await owner.query(`UPDATE operational.crews SET theme = 'habits' WHERE id = $1`, [asked]);
    expect(await crews.decideCrew(mod, asked, { yes: true, reason: '' })).toEqual({ ok: false, reason: 'not_found' });
    expect((await owner.query(`SELECT status FROM operational.crews WHERE id = $1`, [asked])).rows[0].status).toBe('requested');
    expect((await owner.query(`SELECT 1 FROM operational.crew_members WHERE account_id = $1`, [a.accountId])).rowCount).toBe(0);
  });

  it('staff see what men wait for, never who; members see nothing of it', async () => {
    const a = await man();
    await crews.matchCrew(a.accountId, picks({ theme: 'skills', language: 'isiZulu' }));
    const w = await crews.waitingFor(mod);
    expect(w.find((x) => x.language === 'isiZulu')!.n).toBeGreaterThan(0);
    expect(JSON.stringify(w)).not.toContain(a.handle);
    expect(await crews.waitingFor({ accountId: a.accountId, role: 'member' })).toEqual([]);
  });
});
