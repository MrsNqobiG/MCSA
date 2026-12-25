import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import lexicon from '../../config/lexicon.v2.json';

/** F164: every new term, in a real post, reaches the human queue with its version, and the post is up. Real database, synthetic words. */
const HAVE = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_OPERATIONAL);
if (!HAVE) console.error('TIER-1 SKIPPED: database not configured');
describe.skipIf(!HAVE)('direct wording reaches a person (F164)', () => {
  let posts: typeof import('../../src/lib/server/posts'), id: typeof import('../../src/lib/server/identity');
  let cl: pg.Pool, op: pg.Pool;
  const man = async (crisis: boolean) => { const r = await id.signUp({ handle: 'LX_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, crisis, false, false] }); if (!r.ok) throw new Error('sign-up failed'); return r.accountId; };
  beforeAll(async () => {
    posts = await import('../../src/lib/server/posts'); id = await import('../../src/lib/server/identity');
    await posts.ensureRooms();
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL }); op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
  });
  afterAll(async () => { await cl?.end(); await op?.end(); });
  const items = async (post: string) => (await cl.query('SELECT queue, status, categories, lexicon_version FROM clinical.review_items WHERE post_ref = $1', [post])).rows;

  it('each new term: the post is up, one item waits for a person, and no request with a tier is made', async () => {
    const who = await man(true), added = lexicon.categories.distress.en.slice(9);
    expect(added.length).toBeGreaterThan(20);
    for (const term of added) {
      const r = await posts.createPost({ accountId: who, roomId: 'father', body: `Synthetic. ${term.toUpperCase()}.` });
      if (!r.ok) throw new Error(`${term}: ${r.reason}`);
      expect(r.offeredHelp, term).toBe(true);
      expect(await items(r.postId), term).toEqual([{ queue: 'distress', status: 'open', categories: ['distress'], lexicon_version: 'v2' }]);
      expect((await op.query('SELECT deleted_at FROM operational.posts WHERE id = $1', [r.postId])).rows).toEqual([{ deleted_at: null }]);
    }
    expect((await cl.query('SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1', [who])).rowCount, 'the list decides no tier').toBe(0);
  });
  it('without his crisis-features consent the post is up and nothing is queued, as before', async () => {
    const r = await posts.createPost({ accountId: await man(false), roomId: 'father', body: 'Synthetic. I want to kill myself.' });
    if (!r.ok) throw new Error(r.reason);
    expect(await items(r.postId)).toEqual([]);
  });
});
