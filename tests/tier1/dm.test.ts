import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * M5.4 (Tier 1) — DMs ship with the MDR's safety design or not at all. Real database. Proves every
 * rule (F17): a man and a pro write only around a confirmed session; an expert never initiates; a member reaches
 * another member only after the earned unlock, an exchange and his yes ("Can we talk?"); block stops both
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
  let talk: typeof import('../../src/lib/server/talk');
  let owner: pg.Client, au: pg.Pool;
  const handle = (p: string) => p + randomBytes(4).toString('hex');

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    posts = await import('../../src/lib/server/posts');
    dm = await import('../../src/lib/server/dm');
    talk = await import('../../src/lib/server/talk');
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

  /** b answers a's post: an exchange; then a asks and b says yes */
  const reply = async (a: { accountId: string }, b: { accountId: string }, roomId = 'father') => {
    const top = (await posts.createPost({ accountId: a.accountId, roomId, body: 'a post to answer' })) as { postId: string };
    expect(await posts.createPost({ accountId: b.accountId, roomId, body: 'an answer', parentId: top.postId })).toMatchObject({ ok: true });
    return top.postId;
  };
  const agree = async (a: { accountId: string }, b: { accountId: string; handle: string }, note = '') => {
    const r = await talk.ask(a.accountId, b.handle, note);
    expect(r, JSON.stringify(r)).toMatchObject({ ok: true, state: 'asked' });
    const yes = await talk.answer(b.accountId, (r as { requestId: string }).requestId, 'yes');
    return (yes as { threadId: string }).threadId;
  };
  /** a conversation with one more man */
  const agreeCrewless = async (a: { accountId: string }) => { const z = await account(); await reply(a, z); return agree(a, z); };
  const session = (m: { accountId: string }, ex: { accountId: string }, status = 'confirmed') => owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, status) VALUES ($1, $2, 'Text', 'Mon', '10:00', $3)`, [m.accountId, ex.accountId, status]);

  it('a man and a pro write only around a confirmed session; an expert never initiates; pending experts are not reachable', async () => {
    const m = await account();
    const ex = await account('expert', true);
    const pending = await account('expert', false);
    expect(await dm.openThread(ex.accountId, m.handle)).toEqual({ ok: false, reason: 'staff_never_initiates' });
    expect(await dm.openThread(m.accountId, pending.handle)).toEqual({ ok: false, reason: 'locked' }); // a pending expert is just a member he has not met (and he is locked)
    expect(await dm.openThread(m.accountId, ex.handle)).toEqual({ ok: false, reason: 'book_first' }); // operator, 19 Oct: no open DMs from men to pros
    await session(m, ex, 'requested');
    expect(await dm.openThread(m.accountId, ex.handle)).toEqual({ ok: false, reason: 'book_first' });
    expect(await talk.ask(m.accountId, ex.handle, '')).toEqual({ ok: false, reason: 'book_first' }); // nor through a request
    await session(m, ex);
    const t = await dm.openThread(m.accountId, ex.handle);
    expect(t.ok).toBe(true);
    const threadId = (t as { threadId: string }).threadId;
    // the expert may now answer the thread the member opened
    expect((await dm.openThread(ex.accountId, m.handle))).toMatchObject({ ok: true, threadId });
    expect(await dm.send(m.accountId, threadId, SECRET + ' hello')).toMatchObject({ ok: true });
    expect(await dm.send(ex.accountId, threadId, 'answer')).toMatchObject({ ok: true });
    const mine = (await dm.messages(m.accountId, threadId))!;
    expect(mine.messages.map((x) => x.mine)).toEqual([true, false]);
    expect(mine.met).toBe('expert');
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

  it('member ↔ member: locked until earned, then only after an exchange and his yes; block cuts both ways', async () => {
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
    expect(await dm.openThread(a.accountId, b.handle)).toEqual({ ok: false, reason: 'not_met' }); // the same Fireside is not an exchange
    await reply(a, b);
    expect(await dm.openThread(a.accountId, b.handle)).toEqual({ ok: false, reason: 'ask_first' });
    expect(await dm.threads(a.accountId)).toEqual([]); // nothing opened without his yes
    const threadId = await agree(a, b);
    expect(await dm.openThread(a.accountId, b.handle)).toEqual({ ok: true, threadId, handle: b.handle });
    expect(await dm.send(a.accountId, threadId, 'hi bra')).toMatchObject({ ok: true });
    expect((await dm.threads(b.accountId))[0]).toMatchObject({ id: threadId, handle: a.handle, unread: true, expert: false });
    // MS-05 (G34): conversation info names no room, marks nothing read, and is for the two men only
    expect(await dm.threadInfo(b.accountId, threadId)).toEqual({ handle: a.handle, met: 'fireside', blockedByMe: false });
    expect((await dm.threads(b.accountId))[0].unread).toBe(true);
    expect(await dm.threadInfo(c.accountId, threadId)).toBeNull();
    expect(await dm.threadInfo(b.accountId, 'not-an-id')).toBeNull();
    // block: nothing gets through either way, and the thread leaves both inboxes
    expect(await dm.setBlock(b.accountId, a.handle, true)).toEqual({ ok: true, blocked: true, crews: [] });
    expect((await dm.threadInfo(b.accountId, threadId))!.blockedByMe).toBe(true);
    expect((await dm.threadInfo(a.accountId, threadId))!.blockedByMe).toBe(false); // he is never told he was blocked
    // G35: a (blocked) is never told so: no 'blocked' flag, reason or changed header; b, who blocked, sees his own block
    expect(await dm.messages(a.accountId, threadId)).toMatchObject({ blocked: false, met: 'fireside' });
    expect(await dm.messages(b.accountId, threadId)).toMatchObject({ blocked: true });
    expect(await dm.send(a.accountId, threadId, 'still there?')).toEqual({ ok: false, reason: 'unavailable' });
    expect(await dm.send(b.accountId, threadId, 'no')).toEqual({ ok: false, reason: 'blocked' });
    expect(await dm.openThread(a.accountId, b.handle)).toEqual(await dm.openThread(a.accountId, 'nobody_here_zz')); // the same answer as no such man
    expect(await dm.openThread(b.accountId, a.handle)).toEqual({ ok: false, reason: 'blocked' });
    expect(await dm.threads(a.accountId)).toEqual([]);
    expect(await dm.setBlock(b.accountId, a.handle, false)).toEqual({ ok: true, blocked: false, crews: [] });
    // G33 (operator, 22 Dec 2026): after an unblock the old conversation comes back, for both men, with its messages
    for (const man of [a, b]) expect((await dm.threads(man.accountId)).map((t) => t.id)).toContain(threadId);
    expect((await dm.messages(a.accountId, threadId))!.blocked).toBe(false);
    expect((await dm.messages(a.accountId, threadId))!.messages.length).toBeGreaterThan(0);
    expect(await dm.send(a.accountId, threadId, 'back')).toMatchObject({ ok: true });
    // c posted in a different room only → not met
    await posts.createPost({ accountId: c.accountId, roomId: 'mind', body: 'c elsewhere' });
    expect(await dm.openThread(a.accountId, c.handle)).toEqual({ ok: false, reason: 'not_met' });
  });

  it('MS-01..MS-04: one waiting request per pair; closed never says why; the line becomes the first message only on a yes', async () => {
    const a = await account(), b = await account(), stranger = await account();
    await reply(a, b);
    expect(await talk.standing(b.accountId, a.handle)).toMatchObject({ state: 'no', reason: 'locked' }); // the unlock is each man's own
    await unlock(a); await unlock(b);
    expect(await talk.standing(a.accountId, b.handle)).toMatchObject({ state: 'may_ask', met: 'fireside' });
    // both at the same moment, twice each: one waiting request
    await Promise.all([talk.ask(a.accountId, b.handle, SECRET), talk.ask(b.accountId, a.handle, ''), talk.ask(a.accountId, b.handle, SECRET), talk.ask(b.accountId, a.handle, '')]);
    expect((await owner.query(`SELECT 1 FROM operational.talk_requests WHERE $1 IN (from_id, to_id)`, [a.accountId])).rowCount).toBe(1);
    await owner.query(`DELETE FROM operational.talk_requests WHERE $1 IN (from_id, to_id)`, [a.accountId]);
    const r = (await talk.ask(a.accountId, b.handle, `  ${SECRET}\n line `)) as { requestId: string };
    expect(await talk.request(b.accountId, r.requestId)).toMatchObject({ mine: false, state: 'waiting', note: `${SECRET} line`, met: 'fireside', handle: a.handle });
    expect(await talk.request(stranger.accountId, r.requestId)).toBeNull();
    expect(await talk.answer(stranger.accountId, r.requestId, 'yes')).toEqual({ ok: false, reason: 'not_found' });
    expect(await talk.answer(a.accountId, r.requestId, 'yes')).toEqual({ ok: false, reason: 'not_found' }); // he cannot say yes for the other man
    expect((await talk.requests(b.accountId)).map((x) => [x.handle, x.mine])).toEqual([[a.handle, false]]);
    expect(await talk.standing(b.accountId, a.handle)).toMatchObject({ state: 'asked_you', requestId: r.requestId });
    // not now: nothing opens; the man who asked still reads "waiting", and the man who said it may change his mind
    expect(await talk.answer(b.accountId, r.requestId, 'not_now')).toEqual({ ok: true });
    expect(await talk.request(b.accountId, r.requestId)).toMatchObject({ state: 'not_now' });
    expect(await talk.requests(b.accountId)).toEqual([]);
    expect(await talk.ask(b.accountId, a.handle, 'Coffee?')).toEqual({ ok: false, reason: 'asked_you' }); // he says yes to the one there is
    const yes = await talk.answer(b.accountId, r.requestId, 'yes');
    expect(yes).toMatchObject({ ok: true, threadId: expect.any(String) });
    expect(await talk.answer(b.accountId, r.requestId, 'yes')).toEqual(yes); // once, however often the yes is sent
    const threadId = (yes as { threadId: string }).threadId;
    expect((await dm.messages(b.accountId, threadId))!.messages.map((m) => [m.mine, m.body])).toEqual([[false, `${SECRET} line`]]);
    expect(await talk.standing(a.accountId, b.handle)).toMatchObject({ state: 'open', threadId });
    // a yes stays a yes, also after a block: his page, the ask page and his copy change in nothing
    const before = JSON.stringify([await talk.request(a.accountId, r.requestId), await talk.standing(a.accountId, b.handle), await talk.talkExport(a.accountId), await dm.threadInfo(a.accountId, threadId), await dm.messages(a.accountId, threadId)]);
    await dm.setBlock(b.accountId, a.handle, true);
    expect(JSON.stringify([await talk.request(a.accountId, r.requestId), await talk.standing(a.accountId, b.handle), await talk.talkExport(a.accountId), await dm.threadInfo(a.accountId, threadId), await dm.messages(a.accountId, threadId)])).toBe(before);
    const blockedSend = await dm.send(a.accountId, threadId, 'hi');
    await dm.setBlock(b.accountId, a.handle, false);
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [b.accountId]);
    expect(blockedSend).toEqual({ ok: false, reason: 'unavailable' }); // never that he was blocked
    expect(await dm.send(a.accountId, threadId, 'hi')).toMatchObject({ ok: true }); // L836: a man who is leaving can still be written to
    await owner.query(`DELETE FROM operational.dm_messages WHERE thread_id = $1 AND body = 'hi'`, [threadId]);
    expect(JSON.stringify([await dm.threadInfo(a.accountId, threadId), await dm.messages(a.accountId, threadId)])).toBe(JSON.stringify(JSON.parse(before).slice(3)));
    // the audit log: ids only
    const ev = (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = ANY($1) AND event_type LIKE 'talk.%'`, [[a.accountId, b.accountId]])).rows;
    expect(ev.length).toBeGreaterThan(0);
    expect(JSON.stringify(ev)).not.toMatch(new RegExp([a.handle, b.handle, SECRET, 'Coffee'].join('|')));
  });

  it('"Not now", a block, a block taken back and no answer at all are one and the same to the man who asked, in every answer he can get', async () => {
    const a = await account(), men = [await account(), await account(), await account(), await account(), await account()];
    await unlock(a);
    for (const m of men) await reply(a, m);
    const ids = [] as string[];
    for (const m of men) ids.push(((await talk.ask(a.accountId, m.handle, 'hey')) as { requestId: string }).requestId);
    const [silent, notNow, blocks, unblocks, leaves] = men;
    void silent;
    await talk.answer(notNow.accountId, ids[1], 'not_now');
    await dm.setBlock(blocks.accountId, a.handle, true);
    await dm.setBlock(unblocks.accountId, a.handle, true); await dm.setBlock(unblocks.accountId, a.handle, false);
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [leaves.accountId]);
    /** everything he can ask the server about each man, with the man's own name and ids taken out */
    const seen = async () => {
      const inbox = await talk.requests(a.accountId), copy = await talk.talkExport(a.accountId);
      return Promise.all(men.map(async (m, i) => JSON.stringify([
        await talk.request(a.accountId, ids[i]), await talk.standing(a.accountId, m.handle), await talk.ask(a.accountId, m.handle, 'again'),
        inbox.filter((x) => x.handle === m.handle), copy.filter((x) => x.otherMan === m.handle)
      ]).replaceAll(m.handle, 'HIM').replaceAll(ids[i], 'ID').replace(/"at":"[^"]+"/g, '"at":0')));
    };
    let s1 = await seen();
    expect(new Set(s1).size, s1.join('\n')).toBe(1);
    expect(s1[0]).toContain('"state":"waiting"');
    // the notice is gone for a man who answered or blocked; a late yes from a blocker opens nothing, and an unblock brings nothing back
    expect((await owner.query(`SELECT account_id FROM operational.notifications WHERE why = 'talk_ask' AND account_id = ANY($1)`, [[notNow.accountId, blocks.accountId, unblocks.accountId]])).rowCount).toBe(0);
    expect(await talk.answer(blocks.accountId, ids[2], 'yes')).toEqual({ ok: false, reason: 'closed' });
    expect(await talk.requests(unblocks.accountId)).toEqual([]);
    // the days run out: all "closed", and his line is gone from the database
    await owner.query(`UPDATE operational.talk_requests SET asked_at = asked_at - interval '15 days' WHERE from_id = $1`, [a.accountId]);
    s1 = await seen();
    expect(new Set(s1).size, s1.join('\n')).toBe(1);
    expect(s1[0]).toContain('"state":"closed"'); expect(s1[0]).toContain('"reason":"later"');
    await talk.sweepTalk();
    expect((await owner.query(`SELECT DISTINCT status, note FROM operational.talk_requests WHERE from_id = $1`, [a.accountId])).rows).toEqual([{ status: 'expired', note: null }]);
    expect((await owner.query(`SELECT 1 FROM operational.notifications WHERE why = 'talk_ask' AND ref = ANY($1)`, [ids])).rowCount).toBe(0);
  });

  it('Withdraw answers the same whatever the other man did, takes the line and the notice back, and does not reset the wait', async () => {
    const a = await account(), men = [await account(), await account(), await account()];
    await unlock(a);
    for (const m of men) await reply(a, m);
    const ids = [] as string[];
    for (const m of men) ids.push(((await talk.ask(a.accountId, m.handle, 'hey')) as { requestId: string }).requestId);
    expect(await talk.requests(men[0].accountId)).toHaveLength(1);
    await talk.answer(men[1].accountId, ids[1], 'not_now');
    await dm.setBlock(men[2].accountId, a.handle, true);
    for (const id of ids) expect(await talk.answer(a.accountId, id, 'withdrawn')).toEqual({ ok: true });
    expect(await talk.requests(men[0].accountId)).toEqual([]);
    expect(await talk.answer(men[1].accountId, ids[1], 'yes')).toEqual({ ok: false, reason: 'closed' });
    expect((await owner.query(`SELECT 1 FROM operational.notifications WHERE why = 'talk_ask' AND ref = ANY($1)`, [ids])).rowCount).toBe(0);
    for (const m of men) expect(await talk.ask(a.accountId, m.handle, '')).toEqual({ ok: false, reason: 'later' });
    expect(await talk.ask(a.accountId, men[0].handle, 'x'.repeat(141))).toEqual({ ok: false, reason: 'too_long' });
    // five a day, also when they are all sent at once
    const more = [await account(), await account(), await account(), await account()];
    for (const m of more) await reply(a, m);
    const got = await Promise.all(more.map((m) => talk.ask(a.accountId, m.handle, '\u0000')));
    expect(got.filter((x) => x.ok)).toHaveLength(2);
    expect(got.filter((x) => !x.ok).map((x) => (x as { reason: string }).reason)).toEqual(['rate_limited', 'rate_limited']);
  });

  it('a pro and a man stop writing when no session is confirmed; a man who became a pro after asking opens nothing; staff are never named', async () => {
    const m = await account(), ex = await account();
    await unlock(m);
    await reply(m, ex);
    const r = (await talk.ask(m.accountId, ex.handle, '')) as { requestId: string }; // a man like any other today
    await owner.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'pending' WHERE id = $1`, [ex.accountId]);
    expect(await talk.standing(m.accountId, ex.handle)).toMatchObject({ state: 'asked' }); // waiting for verification is nobody's business
    await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [ex.accountId]);
    expect(await talk.answer(ex.accountId, r.requestId, 'yes')).toEqual({ ok: false, reason: 'closed' });
    await session(m, ex);
    const { threadId } = (await dm.openThread(m.accountId, ex.handle)) as { threadId: string };
    expect(await dm.send(ex.accountId, threadId, 'see you Monday')).toMatchObject({ ok: true });
    await owner.query(`UPDATE operational.bookings SET status = 'cancelled' WHERE member_account_id = $1`, [m.accountId]);
    for (const who of [m, ex]) expect(await dm.send(who.accountId, threadId, 'still here?')).toEqual({ ok: false, reason: 'book_first' });
    expect((await dm.messages(m.accountId, threadId))).toMatchObject({ readOnly: true, messages: [{ body: 'see you Monday' }] });
    const mod = await account();
    await reply(m, mod);
    await owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [mod.accountId]);
    expect(await talk.standing(m.accountId, mod.handle)).toMatchObject({ state: 'no', reason: 'unavailable' });
  });

  it('a reaction is an exchange too; crew mates need no request; one message sent twice lands once; pages go back in order', async () => {
    const a = await account(), b = await account();
    await unlock(a);
    const top = (await posts.createPost({ accountId: b.accountId, roomId: 'father', body: 'react to me' })) as { postId: string };
    const { setReaction } = await import('../../src/lib/server/reactions');
    await setReaction(a.accountId, top.postId, 'respect', true);
    expect(await talk.standing(a.accountId, b.handle)).toMatchObject({ state: 'may_ask' });
    const threadId = await agree(a, b);
    const ref = '11111111-1111-4111-8111-' + randomBytes(6).toString('hex');
    const [x, y] = await Promise.all([dm.send(a.accountId, threadId, 'once', ref), dm.send(a.accountId, threadId, 'once', ref)]);
    expect(x).toMatchObject({ ok: true }); expect(y).toEqual(x);
    const other = await agreeCrewless(a);
    expect(await dm.send(a.accountId, other, 'once', ref)).toEqual({ ok: false, reason: 'bad_ref' }); // never "sent" for a message in another conversation
    await dm.setBlock(b.accountId, a.handle, true);
    expect(await dm.send(a.accountId, threadId, 'once', ref)).toEqual(x); // it did land: a later block does not make it "not sent"
    await dm.setBlock(b.accountId, a.handle, false);
    await expect.poll(async () => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND why = 'message'`, [b.accountId])).rows).toEqual([{ text: `${a.handle} sent you a message.` }]);
    await owner.query(`INSERT INTO operational.dm_messages (thread_id, sender_id, body, created_at) SELECT $1, $2, 'm' || g, now() - make_interval(mins => 200 - g) FROM generate_series(1, 60) g`, [threadId, b.accountId]);
    const p1 = (await dm.messages(a.accountId, threadId))!;
    expect([p1.messages.length, p1.earlier, p1.messages.at(-1)!.body]).toEqual([50, true, 'once']);
    const p2 = (await dm.messages(a.accountId, threadId, p1.messages[0].id))!;
    expect(p2.messages.map((m) => m.body)).toEqual(Array.from({ length: 11 }, (_, i) => 'm' + (i + 1)));
    expect(p2.earlier).toBe(false);
    const crew = 'k-' + randomBytes(5).toString('hex'), [c, d] = [await account(), await account()];
    await unlock(c);
    await owner.query(`INSERT INTO operational.rooms (id, name, description, sensitive, tier) VALUES ($1, 'Synthetic crew', 'x', true, 'crew')`, [crew]);
    await owner.query(`INSERT INTO operational.crews (id, code, name, theme, language, huddle_time, huddle_weekday, huddle_minute, status, charter_version) VALUES ($1, $2, 'Synthetic crew', 'fatherhood', 'English', 'evening', 1, 1080, 'open', 'v0')`, [crew, randomBytes(8).toString('hex').toUpperCase().replace(/[^A-Z2-9]/g, 'Z').slice(0, 8)]);
    for (const m of [c, d]) await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 'v0')`, [crew, m.accountId]);
    expect(await dm.openThread(c.accountId, d.handle)).toMatchObject({ ok: true, handle: d.handle });
  });

  it('MS-07, MS-08: he changes only his own message and only for a short time; deleting wipes the words and the old ones for both', async () => {
    const a = await account(), b = await account();
    await unlock(a); await reply(a, b);
    const threadId = await agree(a, b);
    const { id } = (await dm.send(a.accountId, threadId, SECRET)) as { id: string };
    expect(await dm.editMessage(b.accountId, threadId, id, 'not his')).toEqual({ ok: false, reason: 'not_found' });
    expect(await dm.deleteMessage(b.accountId, threadId, id)).toEqual({ ok: false, reason: 'not_found' });
    expect(await dm.editMessage(a.accountId, threadId, id, ` ${SECRET} `)).toEqual({ ok: true, changed: false });
    expect(await dm.editMessage(a.accountId, threadId, id, 'better words')).toEqual({ ok: true, changed: true });
    const seen = (await dm.messages(b.accountId, threadId))!;
    expect(seen.messages.at(-1)).toMatchObject({ body: 'better words', edited: true, mark: null, editFor: 0 });
    expect(JSON.stringify(seen)).not.toContain(SECRET); // the other man never gets the words before
    const { exportData } = await import('../../src/lib/server/rights');
    expect(JSON.stringify(await exportData(a.accountId))).toContain(SECRET); expect(JSON.stringify(await exportData(b.accountId))).not.toContain(SECRET);
    await owner.query(`UPDATE operational.dm_messages SET created_at = now() - interval '16 minutes' WHERE id = $1`, [id]);
    expect(await dm.editMessage(a.accountId, threadId, id, 'too late')).toEqual({ ok: false, reason: 'window_closed' });
    expect(await dm.editMessage(a.accountId, threadId, id, 'better words')).toEqual({ ok: true, changed: false }); // his change landed, its answer was lost: never "too late"
    // a block or a man who leaves stops an edit in the same words as a send; deleting his own words always works
    await dm.setBlock(b.accountId, a.handle, true);
    expect(await dm.editMessage(a.accountId, threadId, id, 'x')).toEqual(await dm.send(a.accountId, threadId, 'x'));
    expect(await dm.deleteMessage(a.accountId, threadId, id)).toEqual({ ok: true });
    expect(await dm.deleteMessage(a.accountId, threadId, id)).toEqual({ ok: true });
    await dm.setBlock(b.accountId, a.handle, false);
    expect((await owner.query(`SELECT body FROM operational.dm_messages WHERE id = $1`, [id])).rows).toEqual([{ body: '' }]);
    expect((await owner.query(`SELECT 1 FROM operational.dm_edits WHERE message_id = $1`, [id])).rowCount).toBe(0);
    expect((await dm.messages(b.accountId, threadId))!.messages.at(-1)).toMatchObject({ body: '', deleted: true, mark: null });
    expect((await dm.threads(b.accountId))[0]).toMatchObject({ last: 'Message deleted', unread: false });
    expect(await dm.editMessage(a.accountId, threadId, id, 'back again')).toEqual({ ok: false, reason: 'not_found' });
  });

  it('MS-09: Sent, Delivered, Read; receipts work both ways, and what he read while they were off stays private for good', async () => {
    const a = await account(), b = await account();
    await unlock(a); await reply(a, b);
    const threadId = await agree(a, b);
    const mark = async () => (await dm.messages(a.accountId, threadId))!.messages.at(-1)!.mark;
    await dm.send(a.accountId, threadId, 'one');
    expect(await mark()).toBe('sent');
    await dm.threads(b.accountId); // his phone fetched his inbox
    expect(await mark()).toBe('delivered');
    await dm.messages(b.accountId, threadId);
    expect(await mark()).toBe('read');
    await dm.setReceipts(b.accountId, false);
    expect(await mark()).toBe('delivered');
    await dm.send(a.accountId, threadId, 'two'); await dm.messages(b.accountId, threadId);
    await dm.setReceipts(b.accountId, true);
    expect(await mark()).toBe('delivered'); // read while they were off
    expect((await dm.messages(a.accountId, threadId))!.messages.map((m) => m.mark)).toEqual(expect.arrayContaining(['read']));
    await dm.setReceipts(a.accountId, false); // two-way: his own switch hides what he would see
    expect((await dm.messages(a.accountId, threadId))!.messages.map((m) => m.mark)).not.toContain('read');
    await dm.setReceipts(a.accountId, true);
    // the newest read one says Read and nothing above it does or says otherwise: no gap tells him one was read in private
    await dm.send(a.accountId, threadId, 'two and a half'); await dm.messages(b.accountId, threadId);
    expect((await dm.messages(a.accountId, threadId))!.messages.map((m) => m.mark)).toEqual([null, null, 'read']);
    // behind a block nothing moves, also when the man who blocked opens the conversation; and an unblock tells nothing later
    await dm.send(a.accountId, threadId, 'three');
    await dm.setBlock(b.accountId, a.handle, true); await dm.threads(b.accountId); await dm.messages(b.accountId, threadId);
    expect(await mark()).toBe('sent');
    await dm.setBlock(b.accountId, a.handle, false); await dm.messages(b.accountId, threadId);
    expect(await mark()).not.toBe('read');
  });

  it('MS-25: a conversation he removes leaves only his own inbox; a new message brings back only what is new', async () => {
    const a = await account(), b = await account(), c = await account();
    await unlock(a); await reply(a, b);
    const threadId = await agree(a, b);
    await dm.send(b.accountId, threadId, 'old one');
    expect(await dm.removeThread(c.accountId, threadId)).toBe(false);
    expect(await dm.removeThread(a.accountId, threadId)).toBe(true);
    expect(await dm.threads(a.accountId)).toEqual([]);
    expect((await dm.messages(a.accountId, threadId))!.messages).toEqual([]);
    expect((await owner.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = 'message'`, [a.accountId])).rowCount).toBe(0);
    const his = (await dm.messages(b.accountId, threadId))!;
    expect(his.messages.at(-1)).toMatchObject({ body: 'old one' }); expect(his.messages.at(-1)!.mark).not.toBe('read');
    await dm.send(b.accountId, threadId, 'new one');
    expect(await dm.threads(a.accountId)).toMatchObject([{ last: 'new one', unread: true }]);
    expect((await dm.messages(a.accountId, threadId))!.messages.map((m) => m.body)).toEqual(['new one']);
    // the one he removed unread never turns to Read, also once he has read what came after
    const marks = (await dm.messages(b.accountId, threadId))!.messages.map((m) => [m.body, m.mark]);
    expect(marks.at(-1)).toEqual(['new one', 'read']); expect(marks.at(-2)).toEqual(['old one', null]);
    expect((await owner.query(`SELECT read_shown FROM operational.dm_messages WHERE thread_id = $1 AND body = 'old one'`, [threadId])).rows).toEqual([{ read_shown: false }]);
    const { exportData } = await import('../../src/lib/server/rights');
    expect((await exportData(a.accountId)).conversationsRemoved).toMatchObject([{ with: b.handle }]);
  });

  it('F111: a notice that lands late, after he removed the conversation, read it, or the message was deleted, is not written', async () => {
    const { notifyMessage } = await import('../../src/lib/server/notifications');
    const a = await account(), b = await account();
    await unlock(a); await reply(a, b);
    const threadId = await agree(a, b);
    const notices = async () => (await owner.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = 'message'`, [a.accountId])).rowCount;
    let about = '';
    const late = () => notifyMessage(a.accountId, threadId, about, { id: b.accountId, handle: b.handle });
    about = ((await dm.send(b.accountId, threadId, 'one')) as { id: string }).id;
    await expect.poll(notices).toBe(1); // the ordinary case still tells him
    expect(await dm.removeThread(a.accountId, threadId)).toBe(true);
    await late(); expect(await notices()).toBe(0);
    const { id } = (await dm.send(b.accountId, threadId, 'two')) as { id: string };
    about = id; await expect.poll(notices).toBe(1);
    await dm.deleteMessage(b.accountId, threadId, id);
    await late(); expect(await notices()).toBe(0);
    about = ((await dm.send(b.accountId, threadId, 'three')) as { id: string }).id;
    await expect.poll(notices).toBe(1);
    await dm.messages(a.accountId, threadId); // he reads it
    await owner.query(`DELETE FROM operational.notifications WHERE account_id = $1 AND why = 'message'`, [a.accountId]);
    await late(); expect(await notices()).toBe(0);
  });

  it.each(['his phone fetches them', 'he opens the conversation', 'he removes the conversation'])('L766: several messages are always taken in the same order, so two acts at once never lock each other out: %s', async (what) => {
    const a = await account(), b = await account();
    await unlock(a); await reply(a, b);
    const threadId = await agree(a, b);
    // written so that the order they lie in is the opposite of the order of their ids
    const ids = Array.from({ length: 5 }, () => crypto.randomUUID()).sort().reverse();
    for (const id of ids) await owner.query(`INSERT INTO operational.dm_messages (id, thread_id, sender_id, body, delivered_at) VALUES ($1, $2, $3, 'x', $4)`, [id, threadId, b.accountId, what === 'his phone fetches them' ? null : new Date()]);
    const other = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await other.connect();
    await owner.query('BEGIN');
    await owner.query(`SELECT 1 FROM operational.dm_messages WHERE id = $1 FOR UPDATE`, [ids.at(-1)]); // the first one in that order is taken
    const act = what === 'his phone fetches them' ? dm.threads(a.accountId) : what === 'he opens the conversation' ? dm.messages(a.accountId, threadId) : dm.removeThread(a.accountId, threadId);
    await new Promise((r) => setTimeout(r, 400));
    const free = await other.query(`SELECT 1 FROM operational.dm_messages WHERE id = ANY($1) FOR UPDATE SKIP LOCKED`, [ids]);
    const waiting = (await other.query(`SELECT 1 FROM pg_locks WHERE NOT granted`)).rowCount;
    await owner.query('ROLLBACK'); await act; await other.end();
    expect(waiting, 'the act is waiting for the one that is taken').toBeGreaterThan(0);
    expect(free.rowCount, 'and holds none of the others meanwhile').toBe(4);
    const left = await owner.query(`SELECT 1 FROM operational.dm_messages WHERE id = ANY($1) AND ${what === 'his phone fetches them' ? 'delivered_at' : 'read_at'} IS NULL`, [ids]);
    expect(left.rowCount).toBe(0);
  });

  it.each(['removes the conversation', 'reads it', 'the message is deleted'])('a notice already being written while he or she acts leaves nothing behind: %s', async (what) => {
    const { notifyMessage } = await import('../../src/lib/server/notifications');
    const a = await account(), b = await account();
    await unlock(a); await reply(a, b);
    const threadId = await agree(a, b);
    const unread = async () => (await owner.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = 'message' AND read_at IS NULL`, [a.accountId])).rowCount;
    const { id } = (await dm.send(b.accountId, threadId, 'one')) as { id: string };
    await expect.poll(unread).toBe(1);
    await owner.query(`DELETE FROM operational.notifications WHERE account_id = $1 AND why = 'message'`, [a.accountId]);
    // the same line, held open and then dropped: the notice has looked at the message and waits here to be saved
    await owner.query('BEGIN');
    await owner.query(`INSERT INTO operational.notifications (account_id, kind, text, ref, why) VALUES ($1, 'Mentions', 'x', $2, 'message')`, [a.accountId, threadId]);
    const notice = notifyMessage(a.accountId, threadId, id, { id: b.accountId, handle: b.handle });
    await new Promise((r) => setTimeout(r, 300));
    const act = what === 'reads it' ? dm.messages(a.accountId, threadId) : what === 'the message is deleted' ? dm.deleteMessage(b.accountId, threadId, id) : dm.removeThread(a.accountId, threadId);
    await new Promise((r) => setTimeout(r, 300));
    await owner.query('ROLLBACK');
    await Promise.all([notice, act]);
    expect(await unread()).toBe(0);
  });

  it('a notice being saved and the removal of his whole account never lock each other out', async () => {
    const { notifyMessage } = await import('../../src/lib/server/notifications');
    const a = await account(), b = await account();
    await unlock(a); await reply(a, b);
    const threadId = await agree(a, b);
    const { id } = (await dm.send(b.accountId, threadId, 'one')) as { id: string };
    const lines = async () => (await owner.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1`, [a.accountId])).rowCount;
    await expect.poll(async () => (await owner.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = 'message'`, [a.accountId])).rowCount).toBe(1);
    await owner.query(`DELETE FROM operational.notifications WHERE account_id = $1`, [a.accountId]);
    await owner.query('BEGIN'); // as the deletion job does: his account first, then all that hangs from it
    await owner.query(`SELECT 1 FROM operational.accounts WHERE id = $1 FOR UPDATE`, [a.accountId]);
    const notice = notifyMessage(a.accountId, threadId, id, { id: b.accountId, handle: b.handle });
    await new Promise((r) => setTimeout(r, 300));
    // whoever waits longest is dropped by the database when two wait for each other; the deletion must never be able to be
    await owner.query(`SET LOCAL lock_timeout = '500ms'`);
    const gone = await owner.query(`DELETE FROM operational.accounts WHERE id = $1`, [a.accountId]).then(() => 'gone', (e) => e.code);
    await owner.query(gone === 'gone' ? 'COMMIT' : 'ROLLBACK');
    await notice;
    expect(gone).toBe('gone');
    expect(await lines()).toBe(0);
  });

  it('MS-08: an edit still landing when he deletes leaves no old words behind; a deleted message takes its notice with it', async () => {
    const a = await account(), b = await account();
    await unlock(a); await reply(a, b);
    const threadId = await agree(a, b);
    const { id } = (await dm.send(a.accountId, threadId, SECRET)) as { id: string };
    const notices = async () => (await owner.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = 'message'`, [b.accountId])).rowCount;
    await expect.poll(notices).toBe(1);
    await owner.query('BEGIN'); // the edit, held open just before it is saved
    await owner.query(`INSERT INTO operational.dm_edits (message_id, account_id, old_body) SELECT id, sender_id, body FROM operational.dm_messages WHERE id = $1`, [id]);
    await owner.query(`UPDATE operational.dm_messages SET body = 'changed', edited_at = now() WHERE id = $1`, [id]);
    const del = dm.deleteMessage(a.accountId, threadId, id);
    await new Promise((r) => setTimeout(r, 300));
    await owner.query('COMMIT');
    expect(await del).toEqual({ ok: true });
    expect((await owner.query(`SELECT 1 FROM operational.dm_edits WHERE message_id = $1`, [id])).rowCount).toBe(0);
    expect(await notices()).toBe(0);
  });

  it('L836: a conversation carries on both ways while either man\'s deletion is planned; nothing new opens; a block still ends it', async () => {
    const rights = await import('../../src/lib/server/rights');
    const a = await account(), b = await account(), fresh = await account();
    await unlock(a);
    await reply(a, b); await reply(a, fresh);
    const threadId = await agree(a, b);
    const inbox = async (m: { accountId: string }) => (await dm.threads(m.accountId)).filter((t) => t.id === threadId).map((t) => [t.last, t.unread]);
    for (const [leaver, other] of [[a, b], [b, a]]) {
      await rights.requestDeletion(leaver.accountId, randomBytes(8).toString('hex'));
      const first = await dm.send(leaver.accountId, threadId, 'from the man who is leaving');
      expect(first).toMatchObject({ ok: true });
      expect(await inbox(other)).toEqual([['from the man who is leaving', true]]);
      expect(await dm.openThread(other.accountId, leaver.handle)).toMatchObject({ ok: true, threadId });
      expect(await dm.openThread(leaver.accountId, other.handle)).toMatchObject({ ok: true, threadId });
      const back = await dm.send(other.accountId, threadId, 'the answer');
      expect(back).toMatchObject({ ok: true });
      expect(await dm.editMessage(other.accountId, threadId, (back as { id: string }).id, 'the answer, changed')).toEqual({ ok: true, changed: true });
      expect(await inbox(leaver)).toEqual([['the answer, changed', true]]);
      expect((await dm.messages(leaver.accountId, threadId))?.messages.at(-1)).toMatchObject({ body: 'the answer, changed', mine: false });
      await rights.cancelDeletion(leaver.accountId);
    }
    // what the other man is given is the same before, during and after a planned deletion, so nothing tells him; and a cancel changes nothing
    const his = async () => JSON.stringify([await dm.threads(a.accountId), await dm.messages(a.accountId, threadId), await dm.threadInfo(a.accountId, threadId), await talk.standing(a.accountId, b.handle)]);
    await his(); // the first look marks them read
    const before = await his();
    await rights.requestDeletion(b.accountId, randomBytes(8).toString('hex'));
    expect(await his()).toBe(before);
    const mutes = await import('../../src/lib/server/mutes');
    expect(await mutes.setMute(a.accountId, b.handle, true), 'a mute answers as it does for any man').toEqual({ ok: true, on: true });
    await dm.send(b.accountId, threadId, 'muted');
    await new Promise((ok) => setTimeout(ok, 300));
    expect((await owner.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = 'message' AND ref = $2 AND read_at IS NULL`, [a.accountId, threadId])).rowCount).toBe(0);
    await mutes.setMute(a.accountId, b.handle, false);
    await his(); const after = await his();
    await rights.cancelDeletion(b.accountId);
    expect(await his()).toBe(after);
    // nothing new: no first conversation with a man who is leaving, and none that he starts
    await rights.requestDeletion(fresh.accountId, randomBytes(8).toString('hex'));
    expect(await dm.openThread(a.accountId, fresh.handle)).toEqual({ ok: false, reason: 'not_found' });
    expect(await dm.openThread(fresh.accountId, a.handle)).toEqual({ ok: false, reason: 'not_found' });
    // a block by either man still ends it at once, and the man blocked is not told
    await rights.requestDeletion(b.accountId, randomBytes(8).toString('hex'));
    await dm.setBlock(b.accountId, a.handle, true);
    expect(await dm.send(a.accountId, threadId, 'x')).toEqual({ ok: false, reason: 'unavailable' });
    expect(await dm.send(b.accountId, threadId, 'x')).toEqual({ ok: false, reason: 'blocked' });
    expect([await inbox(a), await inbox(b)]).toEqual([[], []]);
  });

  it('the module never names the clinical store, and the age rule is checked', async () => {
    const fs = await import('node:fs');
    const src = (fs.readFileSync('src/lib/server/dm.ts', 'utf8') + fs.readFileSync('src/lib/server/talk.ts', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    expect(src).not.toMatch(/clinical|review_items|analytics/);
    expect(src).toContain("AGE_POLICY !== '18_PLUS'");
    expect(src).toContain("attest_18_plus");
  });
});
