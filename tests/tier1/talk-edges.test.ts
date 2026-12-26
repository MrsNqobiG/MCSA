import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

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

  it('once it is over it reads as over, without the line: taken back, too old, or the man who asked is blocked', async () => {
    const [a, b] = await met(), [c, d] = await met(), [e, f] = await met();
    const back = await asks(a, b, 'Coffee?'), old = await asks(c, d, 'Coffee?'), blocked = await asks(e, f, 'Coffee?');
    await talk.answer(a.accountId, back, 'withdrawn');
    await older(old, 15);
    await owner.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [f.accountId, e.accountId]);
    const over = { note: null, met: null, threadId: null };
    expect(await talk.request(a.accountId, back)).toMatchObject({ mine: true, state: 'withdrawn', ...over });
    expect(await talk.request(b.accountId, back)).toMatchObject({ mine: false, state: 'closed', ...over });
    for (const m of [c, d]) expect(await talk.request(m.accountId, old)).toMatchObject({ state: 'closed', ...over });
    expect(await talk.request(f.accountId, blocked)).toMatchObject({ mine: false, state: 'closed', ...over });
    expect(await talk.request(e.accountId, blocked)).toMatchObject({ mine: true, state: 'waiting', note: 'Coffee?' }); // he is never told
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
});
