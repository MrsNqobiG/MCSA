import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F260 (X-11): the same thing changed on two of his phones. What does not clash is kept from both; what does is his choice, and nothing is written over in silence. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 two-phones SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('edited on two phones (X-11)', () => {
  let id: typeof import('../../src/lib/server/identity'), posts: typeof import('../../src/lib/server/posts'), one: typeof import('../../src/lib/server/one-post');
  let dm: typeof import('../../src/lib/server/dm'), details: typeof import('../../src/lib/server/profile-details'), owner: pg.Pool;
  beforeAll(async () => {
    [id, posts, one, dm, details] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/posts'), import('../../src/lib/server/one-post'), import('../../src/lib/server/dm'), import('../../src/lib/server/profile-details')]);
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  });
  const join = async () => {
    const r = await id.signUp({ handle: 'TP_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed'); return r.accountId;
  };

  it('a post: the second phone is told and shown the words that stand; its own go only when he says so', async () => {
    const me = await join(), p = await posts.createPost({ accountId: me, roomId: 'father', body: 'first words' }); if (!p.ok) throw new Error('post failed');
    const now = async () => (await owner.query('SELECT body FROM operational.posts WHERE id = $1', [p.postId])).rows[0].body;
    expect(await one.editPost(me, p.postId, 'from phone A', 'first words')).toEqual({ ok: true, changed: true });
    expect(await one.editPost(me, p.postId, 'from phone B', 'first words')).toEqual({ ok: false, reason: 'changed_elsewhere', now: 'from phone A' });
    expect(await now()).toBe('from phone A');
    expect((await owner.query('SELECT 1 FROM operational.post_edits WHERE post_id = $1', [p.postId])).rowCount).toBe(1);
    expect(await one.editPost(me, p.postId, 'from phone A', 'first words')).toEqual({ ok: true, changed: false }); // a lost answer sent again is not a clash
    expect(await one.editPost(me, p.postId, 'from phone B', 'from phone A')).toEqual({ ok: true, changed: true }); expect(await now()).toBe('from phone B');
    expect(await one.editPost(me, p.postId, 'an older page')).toEqual({ ok: true, changed: true }); // a page from before this still saves
    expect(await one.editPost(await join(), p.postId, 'x', 'y')).toEqual({ ok: false, reason: 'not_found' }); // never another man's words
  });

  it('two phones saving a post at the same moment: one goes in, the other is told', async () => {
    const me = await join(), p = await posts.createPost({ accountId: me, roomId: 'father', body: 'start' }); if (!p.ok) throw new Error('post failed');
    const r = await Promise.all(['A words', 'B words'].map((w) => one.editPost(me, p.postId, w, 'start')));
    expect(r.filter((x) => x.ok)).toHaveLength(1); expect(r.find((x) => !x.ok)).toMatchObject({ reason: 'changed_elsewhere' });
  });

  it('a private message: the same, and the other man sees only what stands', async () => {
    const [me, him] = [await join(), await join()];
    const [a, b] = [me, him].sort(), t = (await owner.query('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES ($1, $2, $1) RETURNING id', [a, b])).rows[0].id;
    const m = (await owner.query(`INSERT INTO operational.dm_messages (thread_id, sender_id, body) VALUES ($1, $2, 'first') RETURNING id`, [t, me])).rows[0].id;
    const now = async () => (await owner.query('SELECT body FROM operational.dm_messages WHERE id = $1', [m])).rows[0].body;
    expect(await dm.editMessage(me, t, m, 'phone A', 'first')).toEqual({ ok: true, changed: true });
    expect(await dm.editMessage(me, t, m, 'phone B', 'first')).toEqual({ ok: false, reason: 'changed_elsewhere', now: 'phone A' }); expect(await now()).toBe('phone A');
    expect(await dm.editMessage(me, t, m, 'phone A', 'first')).toEqual({ ok: true, changed: false });
    expect(await dm.editMessage(me, t, m, 'phone B', 'phone A')).toEqual({ ok: true, changed: true }); expect(await now()).toBe('phone B');
  });

  it('his picks: both phones\' changes are kept; two different provinces are his to choose', async () => {
    const me = await join(), none = { province: null, languages: [] as string[] };
    const shown = async () => { const { province, languages } = await details.detailsOf(me); return { province, languages }; };
    expect(await details.saveDetails(me, { province: null, languages: ['English'] }, none)).toEqual({ ok: true, now: { province: null, languages: ['English'] } });
    // the other phone was opened before that: it adds isiZulu and a province
    expect(await details.saveDetails(me, { province: 'Gauteng', languages: ['isiZulu'] }, none)).toEqual({ ok: true, now: { province: 'Gauteng', languages: ['English', 'isiZulu'] } });
    // what he took off on one phone never comes back from the other
    const seen = await shown(); await details.saveDetails(me, { province: null, languages: ['isiZulu'] }, seen);
    expect(await details.saveDetails(me, { province: 'Gauteng', languages: ['English', 'isiZulu', 'Afrikaans'] }, seen)).toEqual({ ok: true, now: { province: null, languages: ['isiZulu', 'Afrikaans'] } });
    const before = await shown(); await details.saveDetails(me, { ...before, province: 'Limpopo' }, before);
    expect(await details.saveDetails(me, { ...before, province: 'Gauteng' }, before)).toEqual({ ok: false, now: { ...before, province: 'Limpopo' } });
    expect((await shown()).province).toBe('Limpopo');
  });
});
