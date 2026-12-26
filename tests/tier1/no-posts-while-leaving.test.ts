import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import { whyNot } from '../../src/lib/post-client';
import { crewWhyNot } from '../../src/lib/crews-client';

/**
 * L831 — operator, 16 Dec 2026, "Accept all ten", no. 5: "A post (any community write) while deletion is pending is refused,
 * with a line pointing to Privacy." Through the real routes, on the real database. Asking for help, his check-in, reading and
 * deleting his own words go on as before.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 no-posts-while-leaving SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('no community writing while his deletion is planned (L831)', () => {
  type Man = { accountId: string; handle: string; role: string };
  type Call = (e: never) => Response | Promise<Response>;
  let id: typeof import('../../src/lib/server/identity'), rights: typeof import('../../src/lib/server/rights'), crews: typeof import('../../src/lib/server/crews');
  let R: Record<'posts' | 'one' | 'wins' | 'ask' | 'crew' | 'shout' | 'ticket' | 'checkin' | 'feed', Record<string, Call>>;
  let op: pg.Pool, cl: pg.Pool;

  const join = async (): Promise<Man> => {
    const handle = 'NP_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, true, false] });
    if (!res.ok) throw new Error('signup failed');
    return { accountId: res.accountId, handle, role: 'member' };
  };
  const call = async (route: Record<string, Call>, method: string, who: Man, body?: unknown, params: Record<string, string> = {}) => {
    const url = new URL('https://x.test/api');
    const r = await route[method]({
      locals: { session: who }, params, url, getClientAddress: () => '10.0.0.9', setHeaders: () => {},
      request: new Request(url, { method, ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }) })
    } as never);
    return { status: r.status, body: await r.json() };
  };
  const count = async (sql: string, args: unknown[]) => Number((await op.query(sql, args)).rows[0].n);
  const postsOf = (m: Man) => count(`SELECT count(*) n FROM operational.posts WHERE account_id = $1`, [m.accountId]);

  beforeAll(async () => {
    [id, rights, crews] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/rights'), import('../../src/lib/server/crews')]);
    const [posts, one, wins, ask, crew, shout, ticket, checkin, feed] = await Promise.all([
      import('../../src/routes/api/posts/+server'), import('../../src/routes/api/posts/[id]/+server'), import('../../src/routes/api/wins/+server'), import('../../src/routes/api/pass-it-down/+server'),
      import('../../src/routes/api/crews/[id]/messages/+server'), import('../../src/routes/api/shoutouts/+server'), import('../../src/routes/api/crisis/tickets/+server'), import('../../src/routes/api/checkin/+server'), import('../../src/routes/api/feed/+server')]);
    R = { posts, one, wins, ask, crew, shout, ticket, checkin, feed } as never;
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    return async () => { await op.end(); await cl.end(); };
  });

  it('every way of writing to other men is refused with the reason, and nothing is stored', async () => {
    const man = await join(), other = await join(), groot = await join();
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man.accountId, groot.accountId]);
    const [mine, his] = [await call(R.posts, 'POST', man, { roomId: 'father', body: 'before' }), await call(R.posts, 'POST', other, { roomId: 'father', body: 'his post' })];
    expect([mine.status, his.status]).toEqual([200, 200]);
    const mod = await join();
    await op.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [mod.accountId]);
    const asked = await crews.requestCrew(man.accountId, { theme: 'fatherhood', language: 'Afrikaans', time: (await import('../../config/crews-community.v0.json')).crews.times[2], province: null, name: 'Crew ' + randomBytes(3).toString('hex') } as never) as { id: string };
    expect(await crews.decideCrew({ accountId: mod.accountId, role: 'moderator' }, asked.id, { yes: true, reason: '' })).toEqual({ ok: true });

    const writes = () => Promise.all([
      call(R.posts, 'POST', man, { roomId: 'father', body: 'a new post' }),
      call(R.posts, 'POST', man, { roomId: 'father', body: 'a reply', parentId: his.body.postId }),
      call(R.one, 'PATCH', man, { body: 'changed words' }, { id: mine.body.postId }),
      call(R.wins, 'POST', man, { body: 'a win of mine', theme: 'Fatherhood', othersCanTry: false }),
      call(R.ask, 'POST', man, { body: 'a question for you' }),
      call(R.crew, 'POST', man, { body: 'to my crew' }, { id: asked.id }),
      call(R.shout, 'POST', man, { to: groot.handle, line: 'thank you' })
    ]);
    await rights.requestDeletion(man.accountId);
    const before = await postsOf(man);
    for (const r of await writes()) {
      expect(r.status).toBeGreaterThanOrEqual(400);
      expect(r.body).toMatchObject({ ok: false, reason: 'leaving' });
    }
    expect(await postsOf(man)).toBe(before);
    expect((await op.query(`SELECT body, edited_at FROM operational.posts WHERE id = $1`, [mine.body.postId])).rows[0]).toEqual({ body: 'before', edited_at: null });
    expect(await count(`SELECT count(*) n FROM operational.shoutouts WHERE from_id = $1`, [man.accountId])).toBe(0);
    expect(await count(`SELECT count(*) n FROM operational.shoutout_sends WHERE from_id = $1`, [man.accountId]), 'a refused one does not use up his day').toBe(0);

    await rights.cancelDeletion(man.accountId); // he stays: all of it works again
    for (const r of await writes()) expect(r.body).toMatchObject({ ok: true });
  });

  it('the line points to Privacy, wherever he was writing', async () => {
    const man = await join();
    await rights.requestDeletion(man.accountId);
    const r = await call(R.posts, 'POST', man, { roomId: 'father', body: 'x' });
    expect(r.body.message).toMatch(/^Not posted.*delete your account.*words are still here.*Privacy/);
    expect(r.body.helpUrl).toBe('/help');
    for (const line of [whyNot('Not posted.', 'leaving'), crewWhyNot('Not sent.', 'leaving')]) expect(line).toMatch(/delete your account.*Privacy/);
  });

  it('a post that landed before he asked, sent again after a lost answer, is still "posted"', async () => {
    const man = await join(), post = { roomId: 'father', body: 'sent twice', clientRef: randomUUID() };
    const first = await call(R.posts, 'POST', man, post);
    await rights.requestDeletion(man.accountId);
    expect((await call(R.posts, 'POST', man, post)).body).toMatchObject({ ok: true, postId: first.body.postId });
  });

  it('help, his check-in, reading and deleting his own post go on', async () => {
    const man = await join();
    const mine = await call(R.posts, 'POST', man, { roomId: 'father', body: 'mine' });
    await rights.requestDeletion(man.accountId);
    const help = await call(R.ticket, 'POST', man, { source: 'help', hint: 'not_safe', consented: true, clientRef: randomUUID() });
    expect(help.body.ok).toBe(true);
    expect((await cl.query(`SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1`, [man.accountId])).rowCount).toBe(1);
    expect((await call(R.checkin, 'POST', man, { moodId: 'okay' })).body).toMatchObject({ ok: true });
    expect((await call(R.feed, 'GET', man)).body.ok).toBe(true);
    expect((await call(R.one, 'DELETE', man, undefined, { id: mine.body.postId })).body).toMatchObject({ ok: true });
  });
});
