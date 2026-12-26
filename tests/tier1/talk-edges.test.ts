import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/dm.v0.json';

/**
 * L796 (Tier 1) — "Can we talk?" (F17), the exact answers. dm.test.ts proves the rules; planted bugs showed what it left
 * open: the words and ids of an answer, who marks a notice read, what the audit log keeps, and what is left when the
 * store fails half-way. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 talk-edges SKIPPED: database not configured.');
type Man = { accountId: string; handle: string };
const NOBODY = '00000000-0000-4000-8000-000000000000';

describe.skipIf(!HAVE_DB)('"Can we talk?", the exact answers (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let posts: typeof import('../../src/lib/server/posts');
  let dm: typeof import('../../src/lib/server/dm');
  let talk: typeof import('../../src/lib/server/talk');
  let owner: pg.Client, au: pg.Pool;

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

  async function man(): Promise<Man> {
    const handle = 'tk_' + randomBytes(4).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    return { handle, accountId: (await auth.getSession((res as { sessionId: string }).sessionId))!.accountId };
  }
  const post = async (a: Man, body: string, parentId?: string, roomId = 'father') => ((await posts.createPost({ accountId: a.accountId, roomId, body, parentId })) as { postId: string }).postId;
  /** two men who have met in a Fireside, both past the unlock */
  async function met(): Promise<[Man, Man]> {
    const a = await man(), b = await man();
    for (const m of [a, b]) for (const n of [1, 2]) await post(m, 'unlock ' + n);
    await post(b, 'an answer', await post(a, 'a post to answer'));
    return [a, b];
  }
  const asks = async (a: Man, b: Man, note = '') => ((await talk.ask(a.accountId, b.handle, note)) as { requestId: string }).requestId;
  /** a conversation between the two that no request opened */
  const threadBetween = async (a: Man, b: Man) => (await owner.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1) RETURNING id`, [a.accountId, b.accountId])).rows[0].id as string;
  const older = (requestId: string, days: number) => owner.query(`UPDATE operational.talk_requests SET asked_at = now() - make_interval(days => $2) WHERE id = $1`, [requestId, days]);
  const notices = async (m: Man, why: string) => (await owner.query(`SELECT text, ref, read_at IS NOT NULL AS read FROM operational.notifications WHERE account_id = $1 AND why = $2 ORDER BY created_at`, [m.accountId, why])).rows;
  const audited = async (m: Man, type: string) => (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = $2`, [m.accountId, type])).rows.map((r) => r.meta);

  /** Holds the man's "one turn at a time" lock, so his ask stops just before it is counted and written; then lets it go. */
  async function heldAsk(a: Man, b: Man, meanwhile: () => Promise<unknown>) {
    await owner.query(`SELECT pg_advisory_lock(hashtext('talk'), hashtext($1))`, [a.accountId]);
    try {
      const asking = talk.ask(a.accountId, b.handle, '');
      await expect.poll(async () => (await owner.query(`SELECT count(*)::int AS n FROM pg_locks WHERE locktype = 'advisory' AND NOT granted AND database = (SELECT oid FROM pg_database WHERE datname = current_database()) AND objid::bigint = (hashtext($1)::bigint & 4294967295)`, [a.accountId])).rows[0].n, { timeout: 10_000 }).toBe(1);
      await meanwhile();
      await owner.query(`SELECT pg_advisory_unlock(hashtext('talk'), hashtext($1))`, [a.accountId]);
      return await asking;
    } finally { await owner.query('SELECT pg_advisory_unlock_all()'); }
  }

  it('a man who was blocked, and a man who asks for a name nobody has, get the very same answer; his own block he is told of', async () => {
    const [a, b] = await met();
    await dm.setBlock(b.accountId, a.handle, true);
    const nobody = { state: 'no', reason: 'not_found' };
    expect(await talk.standing(a.accountId, 'nobody_by_this_name')).toEqual(nobody);
    expect(await talk.standing(a.accountId, b.handle)).toEqual(nobody);
    expect(await talk.ask(a.accountId, 'nobody_by_this_name', '')).toEqual({ ok: false, reason: 'not_found' });
    expect(await talk.ask(a.accountId, b.handle, '')).toEqual({ ok: false, reason: 'not_found' });
    expect(await talk.standing(b.accountId, a.handle)).toEqual({ state: 'no', reason: 'blocked', handle: a.handle });    const [c, d] = await met(); // also when he had asked that man before he blocked him
    await asks(c, d);
    await dm.setBlock(c.accountId, d.handle, true);
    expect(await talk.standing(c.accountId, d.handle)).toEqual({ state: 'no', reason: 'blocked', handle: d.handle });
  });

  it('where he stands is said in full: may ask, asked, asked you, not yet, and crew mates who need no request', async () => {
    const [a, b] = await met(), stranger = await man(), mate = await man();
    expect(await talk.standing(a.accountId, b.handle.toUpperCase())).toEqual({ state: 'may_ask', met: 'fireside', handle: b.handle });
    expect(await talk.standing(a.accountId, stranger.handle)).toEqual({ state: 'no', reason: 'not_met', handle: stranger.handle });
    const requestId = await asks(a, b);
    expect(await talk.standing(a.accountId, b.handle)).toEqual({ state: 'asked', requestId, handle: b.handle });
    expect(await talk.standing(b.accountId, a.handle)).toEqual({ state: 'asked_you', requestId, handle: a.handle });
    expect(await talk.ask(a.accountId, b.handle, 'again')).toEqual({ ok: true, state: 'asked', requestId }); // the one he sent, not a second
    const crew = 'k-' + randomBytes(5).toString('hex');
    await owner.query(`INSERT INTO operational.rooms (id, name, description, sensitive, tier) VALUES ($1, 'Synthetic crew', 'x', true, 'crew')`, [crew]);
    await owner.query(`INSERT INTO operational.crews (id, code, name, theme, language, huddle_time, huddle_weekday, huddle_minute, status, charter_version) VALUES ($1, $2, 'Synthetic crew', 'fatherhood', 'English', 'evening', 1, 1080, 'open', 'v0')`, [crew, randomBytes(8).toString('hex').toUpperCase().replace(/[^A-Z2-9]/g, 'Z').slice(0, 8)]);
    for (const m of [a, mate]) await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 'v0')`, [crew, m.accountId]);
    expect(await talk.standing(a.accountId, mate.handle)).toEqual({ state: 'open', threadId: null, handle: mate.handle });
    expect(await talk.ask(a.accountId, mate.handle, '')).toEqual({ ok: false, reason: 'no_request_needed' });
    const threadId = await threadBetween(a, mate);
    expect(await talk.ask(a.accountId, mate.handle, '')).toEqual({ ok: true, state: 'open', threadId });
  });

  it('men who met only on a wall are told so, not that they shared a Fireside', async () => {
    const [a] = await met(), b = await man(), wall = 'w-' + randomBytes(5).toString('hex');
    await owner.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive, wall) VALUES ($1, 'Synthetic wall', 'x', 'open', false, true)`, [wall]);
    const top = (await owner.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, $2, 'on the wall') RETURNING id`, [b.accountId, wall])).rows[0].id;
    await owner.query(`INSERT INTO operational.posts (account_id, room_id, body, parent_id) VALUES ($1, $2, 'an answer', $3)`, [a.accountId, wall, top]);
    expect(await talk.standing(a.accountId, b.handle)).toEqual({ state: 'may_ask', met: 'wall', handle: b.handle });
    expect(await talk.request(b.accountId, await asks(a, b))).toMatchObject({ met: 'wall' });
  });

  it('a line of exactly the longest length is taken; the other man is told who asked, and the audit log keeps the id and never the line', async () => {
    const [a, b] = await met(), line = 'x'.repeat(140);
    const requestId = await asks(a, b, line);
    expect(await talk.request(b.accountId, requestId)).toEqual({ id: requestId, handle: a.handle, mine: false, state: 'waiting', note: line, at: expect.any(Date), met: 'fireside', threadId: null });
    expect(await notices(b, 'talk_ask')).toMatchObject([{ text: `${a.handle} asked if you can talk.`, ref: requestId }]);
    expect(await audited(a, 'talk.asked')).toEqual([{ requestId }]);
  });

  it('only the man who was asked marks the notice read, and only that one', async () => {
    const [a, b] = await met(), c = await man();
    for (const n of [1, 2]) await post(c, 'unlock ' + n);
    await post(b, 'an answer', await post(c, 'another post'));
    const first = await asks(a, b);
    await asks(c, b);
    expect(await talk.request(a.accountId, first)).toMatchObject({ mine: true, state: 'waiting', met: null });
    expect((await notices(b, 'talk_ask')).map((n) => n.read)).toEqual([false, false]);
    await talk.request(b.accountId, first);
    expect((await notices(b, 'talk_ask')).map((n) => n.read)).toEqual([true, false]);
  });

  it('an address that only holds an id inside it is nobody\'s request, and never reaches the store', async () => {
    const [a, b] = await met(), requestId = await asks(a, b);
    for (const bad of ['', 'x', 'x' + requestId, requestId + 'x', requestId + "'"]) {
      expect(await talk.request(b.accountId, bad), bad).toBeNull();
      expect(await talk.answer(b.accountId, bad, 'yes'), bad).toEqual({ ok: false, reason: 'not_found' });
    }
    expect(await talk.request(b.accountId, NOBODY)).toBeNull();
    expect(await talk.request(b.accountId, requestId.toUpperCase())).toMatchObject({ id: requestId });
  });

  it('a yes: both see it as a yes, he is told once, and it is in the audit log once', async () => {
    const [a, b] = await met(), requestId = await asks(a, b, 'Coffee?');
    const yes = (await talk.answer(b.accountId, requestId, 'yes')) as { ok: true; threadId: string };
    expect(yes).toEqual({ ok: true, threadId: expect.any(String) });
    expect(await talk.answer(b.accountId, requestId, 'yes')).toEqual(yes);
    for (const [m, other, mine] of [[a, b, true], [b, a, false]] as const) expect(await talk.request(m.accountId, requestId)).toEqual({ id: requestId, handle: other.handle, mine, state: 'yes', note: null, at: expect.any(Date), met: null, threadId: yes.threadId });
    expect(await audited(b, 'dm.thread_opened')).toEqual([{ threadId: yes.threadId, requestId }]);
    await expect.poll(() => notices(a, 'talk_yes')).toEqual([{ text: `${b.handle} said yes. Your conversation is open.`, ref: yes.threadId, read: false }]);
  });

  it('"Not now" tells nobody anything, also when it is sent twice and the two already have a conversation', async () => {
    const [a, b] = await met(), requestId = await asks(a, b, 'Coffee?');
    expect(await talk.answer(b.accountId, requestId, 'not_now')).toEqual({ ok: true });
    expect(await talk.request(b.accountId, requestId)).toMatchObject({ state: 'not_now', note: 'Coffee?', met: 'fireside' }); // he may still say yes, so he still sees what was asked
    const threadId = await threadBetween(a, b);
    expect(await talk.answer(b.accountId, requestId, 'not_now')).toEqual({ ok: true }); // no conversation in the answer
    expect(await talk.request(b.accountId, requestId)).toMatchObject({ state: 'open', threadId, note: null });
    expect(await audited(b, 'dm.thread_opened')).toEqual([]);
    expect(await notices(a, 'talk_yes')).toEqual([]);
  });

  it('once it is over it reads as over, without the line: taken back, too old, or one of the two has a block the ask got past', async () => {
    const [a, b] = await met(), [c, d] = await met(), [e, f] = await met(), [g, h] = await met();
    const back = await asks(a, b, 'Coffee?'), old = await asks(c, d, 'Coffee?'), blocked = await asks(e, f, 'Coffee?'), hisOwn = await asks(g, h, 'Coffee?');
    await talk.answer(a.accountId, back, 'withdrawn');
    await older(old, 15);
    await owner.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2), ($3, $4)`, [f.accountId, e.accountId, g.accountId, h.accountId]); // not setBlock, which ends the ask too
    const over = { note: null, met: null, threadId: null };
    expect(await talk.request(a.accountId, back)).toMatchObject({ mine: true, state: 'withdrawn', ...over });
    expect(await talk.request(b.accountId, back)).toMatchObject({ mine: false, state: 'closed', ...over });
    for (const m of [c, d]) expect(await talk.request(m.accountId, old)).toMatchObject({ state: 'closed', ...over });
    expect(await talk.request(f.accountId, blocked)).toMatchObject({ mine: false, state: 'closed', ...over });
    expect(await talk.request(h.accountId, hisOwn)).toMatchObject({ mine: false, state: 'closed', ...over });
    expect(await talk.request(e.accountId, blocked)).toMatchObject({ mine: true, state: 'waiting', note: 'Coffee?' }); // he is never told
  });

  it('his copy (s23) never tells the man who asked that the other said "Not now"', async () => {
    const [a, b] = await met(), id = await asks(a, b, 'Coffee?');
    expect(await talk.answer(b.accountId, id, 'not_now')).toMatchObject({ ok: true });
    expect(await talk.talkExport(a.accountId)).toEqual([expect.objectContaining({ direction: 'you asked', otherMan: b.handle, status: 'waiting', note: 'Coffee?' })]);
  });

  it('his copy (s23) has every request he is in, in the words of the page', async () => {
    const [a, b] = await met(), [c] = await met();
    await post(c, 'an answer', await post(a, 'one more post'));
    const sent = await asks(a, b, 'Coffee?');
    await asks(c, a, 'Boxing?');
    const at = expect.any(Date), copy = () => talk.talkExport(a.accountId);
    expect(await copy()).toEqual([
      { direction: 'you asked', otherMan: b.handle, status: 'waiting', note: 'Coffee?', at },
      { direction: 'asked you', otherMan: c.handle, status: 'waiting', note: 'Boxing?', at }]);
    await talk.answer(a.accountId, sent, 'withdrawn');
    await talk.answer(a.accountId, (await talk.requests(a.accountId))[0].id, 'not_now');
    expect((await copy()).map((r) => [r.status, r.note])).toEqual([['withdrawn', null], ['you said not now', null]]);
    expect(await talk.talkExport(NOBODY)).toEqual([]);
  });

  it('two men who ask each other at the same moment leave one request, and the later one is told who asked first', async () => {
    const [a, b] = await met();
    const got = await heldAsk(a, b, async () => { expect(await talk.ask(b.accountId, a.handle, '')).toMatchObject({ ok: true }); });
    expect(got).toEqual({ ok: false, reason: 'asked_you' });
    expect((await owner.query(`SELECT 1 FROM operational.talk_requests WHERE $1 IN (from_id, to_id)`, [a.accountId])).rowCount).toBe(1);
  });

  it('a request that is in the way but has run out, seen in the same moment, is a plain no', async () => {
    const [a, b] = await met();
    const got = await heldAsk(a, b, async () => older(await asks(b, a), 15));
    expect(got).toEqual({ ok: false, reason: 'closed' });
  });

  it('a yes the store fails half-way leaves the request waiting; the failure is told, and the next man\'s work is not touched', async () => {
    const [a, b] = await met(), [c, d] = await met(), requestId = await asks(a, b, 'Coffee?'), fn = 'operational.talk_edges_' + randomBytes(4).toString('hex');
    await owner.query(`CREATE FUNCTION ${fn}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.opened_by = '${a.accountId}' THEN RAISE EXCEPTION 'synthetic store failure'; END IF; RETURN NEW; END $$`);
    try {
      await owner.query(`CREATE TRIGGER talk_edges BEFORE INSERT ON operational.dm_threads FOR EACH ROW EXECUTE FUNCTION ${fn}()`);
      await expect(talk.answer(b.accountId, requestId, 'yes')).rejects.toThrow('synthetic store failure');
      expect(await talk.request(b.accountId, requestId)).toMatchObject({ state: 'waiting', note: 'Coffee?' });
      expect(await notices(b, 'talk_ask')).toHaveLength(1);
      expect(await audited(b, 'dm.thread_opened')).toEqual([]);
      expect(await talk.answer(d.accountId, await asks(c, d), 'yes')).toMatchObject({ ok: true });
    } finally { await owner.query(`DROP FUNCTION ${fn}() CASCADE`); }
    expect(await talk.answer(b.accountId, requestId, 'yes')).toMatchObject({ ok: true });
  });

  // L873: planted bugs in the database rules themselves. What the two can do once one of them can't be reached
  const reach: [string, (a: Man, b: Man) => Promise<unknown>][] = [
    ['the man who asked has blocked him since', (a, b) => dm.setBlock(a.accountId, b.handle, true)],
    ['he blocked the man who asked', (a, b) => dm.setBlock(b.accountId, a.handle, true)],
    ['the man who asked is leaving', (a) => owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [a.accountId])],
    ['the man who asked became staff', (a) => owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [a.accountId])],
    ['the man who asked became a professional', (a) => owner.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [a.accountId])]
  ];
  it.each(reach)('%s: his yes opens nothing, and the request is on none of his lists, nor its line in his copy', async (why, then) => {
    const [a, b] = await met(), requestId = await asks(a, b, 'a line to him');
    await then(a, b);
    expect((await talk.requests(b.accountId)).map((r) => r.id)).not.toContain(requestId);
    expect(await talk.request(b.accountId, requestId)).toMatchObject({ state: 'closed', note: null });
    expect(await talk.standing(b.accountId, a.handle)).not.toMatchObject({ state: 'asked_you' });
    const [kept] = await talk.talkExport(b.accountId); // his own block is written down as his "Not now"
    expect(kept).toMatchObject({ direction: 'asked you', status: why.startsWith('he blocked') ? 'you said not now' : 'closed', note: null });
    expect(await talk.answer(b.accountId, requestId, 'yes')).toEqual({ ok: false, reason: 'closed' });
    expect((await owner.query(`SELECT count(*)::int AS n FROM operational.dm_threads WHERE $1 IN (a_id, b_id)`, [b.accountId])).rows[0].n).toBe(0);
  });

  it('a man who has only applied to be a professional can still be answered', async () => {
    const [a, b] = await met(), requestId = await asks(a, b);
    await owner.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'pending' WHERE id = $1`, [a.accountId]);
    expect((await talk.requests(b.accountId)).map((r) => r.id)).toEqual([requestId]);
    expect(await talk.request(b.accountId, requestId)).toMatchObject({ state: 'waiting' });
  });

  it('a man who looks ends only his own old requests; other men\'s wait for the hourly sweep', async () => {
    const [a, b] = await met(), [c, d] = await met();
    const his = await asks(a, b), theirs = await asks(c, d);
    for (const r of [his, theirs]) await older(r, 60);
    await talk.requests(a.accountId);
    const status = async (r: string) => (await owner.query(`SELECT status FROM operational.talk_requests WHERE id = $1`, [r])).rows[0].status;
    expect([await status(his), await status(theirs)]).toEqual(['expired', 'waiting']);
    await talk.sweepTalk();
    expect(await status(theirs)).toBe('expired');
  });

  it('a request that ran out takes its own notice with it, not the notice of another one still waiting', async () => {
    const [a, b] = await met(), c = await man();
    for (const n of [1, 2]) await post(c, 'unlock ' + n);
    await post(b, 'an answer', await post(c, 'another post'));
    const old = await asks(a, b), fresh = await asks(c, b);
    await older(old, 60); await talk.sweepTalk();
    expect((await notices(b, 'talk_ask')).map((n) => n.ref)).toEqual([fresh]);
  });

  it('he may ask the same man again once the days are past, and not a day before', async () => {
    const [a, b] = await met(), requestId = await asks(a, b), again = cfg.ask.againAfterDays;
    await talk.answer(a.accountId, requestId, 'withdrawn');
    await older(requestId, again - 1);
    expect(await talk.standing(a.accountId, b.handle)).toMatchObject({ state: 'no', reason: 'later' });
    await older(requestId, again + 1);
    expect(await talk.standing(a.accountId, b.handle)).toMatchObject({ state: 'may_ask' });
  });

  it('a man who is not in it reads nothing of it, answers nothing and withdraws nothing', async () => {
    const [a, b] = await met(), third = await man(), requestId = await asks(a, b, 'only for him');
    expect(await talk.request(third.accountId, requestId)).toBeNull();
    for (const say of ['yes', 'not_now', 'withdrawn'] as const) expect(await talk.answer(third.accountId, requestId, say)).toEqual({ ok: false, reason: 'not_found' });
    expect(await talk.answer(a.accountId, requestId, 'yes')).toEqual({ ok: false, reason: 'not_found' }); // nor does he say yes to himself
    expect(await talk.talkExport(third.accountId)).toEqual([]);
  });

  it('his list: asked of him before his own, each newest first, and none that already has a conversation', async () => {
    const [me, one] = await met(), two = await man(), three = await man(), four = await man();
    for (const m of [two, three, four]) { for (const n of [1, 2]) await post(m, 'unlock ' + n); await post(me, 'an answer', await post(m, 'a post')); await post(m, 'an answer', await post(me, 'mine')); }
    const mineOld = await asks(me, one), mineNew = await asks(me, two), hisOld = await asks(three, me), hisNew = await asks(four, me);
    await older(mineOld, 2); await older(hisOld, 2);
    expect((await talk.requests(me.accountId)).map((r) => r.id)).toEqual([hisNew, hisOld, mineNew, mineOld]);
    await threadBetween(me, four);
    expect((await talk.requests(me.accountId)).map((r) => r.id)).toEqual([hisOld, mineNew, mineOld]);
  });

  it('his line, once it opens a conversation: the day he wrote it, and "read" shown only if both men let that show', async () => {
    for (const [off, shown] of [[null, true], ['from', false], ['to', false]] as const) {
      const [a, b] = await met(), requestId = await asks(a, b, 'my line'); await older(requestId, 2);
      const who = off === 'from' ? a : b;
      if (off) await owner.query(`INSERT INTO operational.message_settings (account_id, read_receipts) VALUES ($1, false) ON CONFLICT (account_id) DO UPDATE SET read_receipts = false`, [who.accountId]);
      const yes = await talk.answer(b.accountId, requestId, 'yes');
      const m = (await owner.query(`SELECT body, sender_id, read_shown, created_at < now() - interval '1 day' AS then FROM operational.dm_messages WHERE thread_id = $1`, [(yes as { threadId: string }).threadId])).rows;
      expect(m, String(off)).toEqual([{ body: 'my line', sender_id: a.accountId, read_shown: shown, then: true }]);
    }
  });

  it('his line is kept while a "Not now" can still become a yes, and gone when the man who asked takes it back', async () => {
    const [a, b] = await met(), requestId = await asks(a, b, 'my line');
    const note = async () => (await owner.query(`SELECT note FROM operational.talk_requests WHERE id = $1`, [requestId])).rows[0].note;
    await talk.answer(b.accountId, requestId, 'not_now'); expect(await note()).toBe('my line');
    await talk.answer(a.accountId, requestId, 'withdrawn'); expect(await note()).toBeNull();
  });

  it('the daily number is his own, and only today\'s', async () => {
    const [a, b] = await met(), [c, d] = await met();
    for (let i = 0; i < cfg.ask.perDay; i++) await owner.query(`INSERT INTO operational.talk_requests (from_id, to_id, status, asked_at, ended_at) VALUES ($1, $2, 'withdrawn', now() - make_interval(hours => $3), now())`, [a.accountId, (await man()).accountId, i ? 1 : 25]);
    expect(await talk.ask(a.accountId, b.handle, '')).toMatchObject({ ok: true }); // yesterday's does not count
    expect(await talk.ask(c.accountId, d.handle, '')).toMatchObject({ ok: true }); // nor do another man's
    const e = await man(); for (const n of [1, 2]) await post(e, 'unlock ' + n);
    await post(a, 'an answer', await post(e, 'a post'));
    expect(await talk.ask(a.accountId, e.handle, '')).toEqual({ ok: false, reason: 'rate_limited' });
  });
});
