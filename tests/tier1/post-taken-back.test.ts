import { describe, it, expect, beforeAll } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

/** F32 (A5): a post he took back is gone, whichever reaches the server first; a repeat is answered as posted, also after a pause. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
describe.skipIf(!HAVE_DB)('a post taken back (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), posts: typeof import('../../src/lib/server/posts'), one: typeof import('../../src/lib/server/one-post');
  let owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity'); auth = await import('../../src/lib/server/auth'); posts = await import('../../src/lib/server/posts'); one = await import('../../src/lib/server/one-post');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return () => owner.end();
  });
  const man = async () => {
    const r = (await id.signUp({ handle: 'tb_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })) as { sessionId: string };
    return (await auth.getSession(r.sessionId))!.accountId;
  };
  const all = async (who: string) => (await owner.query('SELECT id, body, deleted_at IS NOT NULL AS gone FROM operational.posts WHERE account_id = $1', [who])).rows;

  it('landed first: it is deleted and its words are wiped; asking twice is no fault; another man cannot', async () => {
    const a = await man(), b = await man(), ref = randomUUID();
    await posts.createPost({ accountId: a, roomId: 'father', body: 'take me down', clientRef: ref });
    await one.deletePostByRef(b, ref, 'father');
    expect(await all(a)).toMatchObject([{ body: 'take me down', gone: false }]);
    await one.deletePostByRef(a, ref, 'father'); await one.deletePostByRef(a, ref, 'father');
    expect((await all(a)).map((r) => r.gone)).toEqual([true]);
  });

  it('the take-back overtakes the post: the late copy never appears', async () => {
    const a = await man(), ref = randomUUID();
    await one.deletePostByRef(a, ref, 'father');
    await posts.createPost({ accountId: a, roomId: 'father', body: 'too late', clientRef: ref });
    expect(await all(a)).toMatchObject([{ body: '[deleted]', gone: true }]);
  });

  it('it landed, he was paused, and his phone asks again: posted, the same one', async () => {
    const a = await man(), ref = randomUUID();
    const first = await posts.createPost({ accountId: a, roomId: 'father', body: 'before the pause', clientRef: ref });
    await owner.query(`INSERT INTO operational.staff_notices (account_id, kind, target_kind, target_ref, room_id, reason, until_at) VALUES ($1, 'timeout', 'post', $2, 'father', 'synthetic', now() + interval '1 day')`, [a, randomUUID()]);
    expect(await posts.createPost({ accountId: a, roomId: 'father', body: 'new', clientRef: randomUUID() })).toMatchObject({ ok: false, reason: 'paused' });
    expect(await posts.createPost({ accountId: a, roomId: 'father', body: 'before the pause', clientRef: ref })).toMatchObject({ ok: true, postId: (first as { postId: string }).postId });
  });
});
