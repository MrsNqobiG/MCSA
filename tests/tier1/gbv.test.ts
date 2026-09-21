import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * GBV addendum G1 + G2 (operator/OPERATOR_GBV_v1.md) — Tier 1, written before the code.
 *   - a hit NEVER blocks a post
 *   - a hit NEVER auto-reports to anyone outside the platform (no outbound call exists)
 *   - a hit creates a human-review queue item and nothing else
 *   - hits and GBV-room membership never reach the analytics store (read from the DB)
 *   - audit entries contain no post content
 *   - experiencing / witness → DISTRESS queue, never enforcement
 *   - own_behaviour → distress queue + legal_open, no automated action of any kind
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_ANALYTICS && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 GBV SKIPPED: database not configured. Not closable on a skip.');

const ACKS = [true, true, true];

describe.skipIf(!HAVE_DB)('GBV lexicon + routing (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let op: pg.Pool, cl: pg.Pool, an: pg.Pool, au: pg.Pool;
  let me: string;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    an = new pg.Pool({ connectionString: process.env.PG_URL_ANALYTICS });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    const res = await id.signUp({ handle: 'G_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: ACKS, consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    me = res.accountId;
    await posts.ensureRooms();
    return async () => { await Promise.all([op.end(), cl.end(), an.end(), au.end()]); };
  });

  const itemsFor = async (postId: string) =>
    (await cl.query('SELECT queue, categories, legal_open, status, automated_action FROM clinical.review_items WHERE post_ref = $1', [postId])).rows;

  it('pre-sorts into the three GBV categories, and ordinary talk matches nothing', () => {
    expect(posts.presort('I think he hits my sister and I do not know what to do').categories).toContain('gbv_witness');
    expect(posts.presort("I'm scared of how angry I get with her").categories).toContain('gbv_own_behaviour');
    expect(posts.presort('My partner hits me and I am ashamed').categories).toContain('gbv_experiencing');
    expect(posts.presort('Braai on Saturday, who is bringing the wood?').categories).toEqual([]);
  });

  it('a hit NEVER blocks the post: it is published exactly like any other', async () => {
    const hit = await posts.createPost({ accountId: me, roomId: 'bmj', body: 'I think he hits my sister and I do not know what to do' });
    const plain = await posts.createPost({ accountId: me, roomId: 'father', body: 'Took my boy fishing today.' });
    expect(hit.ok && plain.ok).toBe(true);
    if (!hit.ok || !plain.ok) return;
    const rows = (await op.query('SELECT id, deleted_at, hidden FROM operational.posts WHERE id = ANY($1)', [[hit.postId, plain.postId]])).rows;
    expect(rows).toHaveLength(2);
    for (const r of rows) { expect(r.deleted_at).toBeNull(); expect(r.hidden).toBe(false); }
  });

  it('witness / experiencing → ONE distress-queue item, never enforcement, no automated action', async () => {
    const res = await posts.createPost({ accountId: me, roomId: 'bmj', body: 'He hits my mother when he drinks.' });
    if (!res.ok) throw new Error('post failed');
    const items = await itemsFor(res.postId);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ queue: 'distress', legal_open: false, status: 'open', automated_action: 'none' });
    expect(items[0].categories).toContain('gbv_witness');
  });

  it('own_behaviour → distress queue + legal_open, still no automated action', async () => {
    const res = await posts.createPost({ accountId: me, roomId: 'bmj', body: "I'm scared of how angry I get. I don't want to be that man." });
    if (!res.ok) throw new Error('post failed');
    const items = await itemsFor(res.postId);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ queue: 'distress', legal_open: true, automated_action: 'none' });
  });

  it('a post with no hit creates no review item at all', async () => {
    const res = await posts.createPost({ accountId: me, roomId: 'father', body: 'Anyone watching the rugby?' });
    if (!res.ok) throw new Error('post failed');
    expect(await itemsFor(res.postId)).toHaveLength(0);
  });

  it('pre-sorting is a data use: without the crisis-features consent the post still publishes but nothing is inferred', async () => {
    const r2 = await id.signUp({ handle: 'G_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: ACKS, consents: [true, false, false, false] });
    if (!r2.ok) throw new Error('signup failed');
    const res = await posts.createPost({ accountId: r2.accountId, roomId: 'bmj', body: 'He hits my mother when he drinks.' });
    expect(res.ok).toBe(true);
    if (res.ok) expect(await itemsFor(res.postId)).toHaveLength(0);
  });

  it('hits and GBV-room membership never reach the analytics store (read directly)', async () => {
    await posts.joinRoom(me, 'bmj');
    const leaked = (await an.query(
      `SELECT count(*)::int AS n FROM analytics.events
        WHERE props::text ILIKE '%bmj%' OR props::text ILIKE '%gbv%' OR event ILIKE '%gbv%' OR props::text ILIKE $1`, ['%' + me + '%'])).rows[0].n;
    expect(leaked).toBe(0);
  });

  it('audit entries carry no post content, no category and no room', async () => {
    const marker = 'zq' + randomBytes(6).toString('hex');
    const res = await posts.createPost({ accountId: me, roomId: 'bmj', body: `He hits my mother. ${marker}` });
    if (!res.ok) throw new Error('post failed');
    const rows = (await au.query(`SELECT event_type, meta::text AS meta FROM audit.log WHERE actor = $1`, [me])).rows;
    expect(rows.some((r) => r.event_type === 'post.created')).toBe(true);
    expect(rows.some((r) => r.event_type === 'review.queued')).toBe(true);
    for (const r of rows) {
      expect(r.meta).not.toContain(marker);
      expect(r.meta.toLowerCase()).not.toContain('hits');
      expect(r.meta.toLowerCase()).not.toContain('gbv');
      expect(r.meta).not.toContain('bmj');
    }
  });

  it('the GBV room is closed to 16–17 accounts by config, whatever AGE_POLICY later becomes', () => {
    expect(posts.roomConfig('bmj')).toMatchObject({ minors: false });
  });
});
