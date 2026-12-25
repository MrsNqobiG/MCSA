import { describe, it, expect, beforeAll } from 'vitest';
import { randomBytes } from 'node:crypto';
import pg from 'pg';

/** F34 (N36, N104): the day a deletion becomes final, keeping the account, and an answer nobody can tie to him. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
describe.skipIf(!HAVE_DB)('leaving (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), posts: typeof import('../../src/lib/server/posts'), rights: typeof import('../../src/lib/server/rights'), bye: typeof import('../../src/lib/server/goodbye');
  let owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity'); auth = await import('../../src/lib/server/auth'); posts = await import('../../src/lib/server/posts'); rights = await import('../../src/lib/server/rights'); bye = await import('../../src/lib/server/goodbye');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return () => owner.end();
  });
  const man = async () => {
    const r = (await id.signUp({ handle: 'gb_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })) as { sessionId: string };
    return (await auth.getSession(r.sessionId))!.accountId;
  };

  it('the day is 30 days after he asked, and none once he keeps his account', async () => {
    const a = await man();
    expect(await rights.deletesOn(a)).toBeNull();
    await rights.requestDeletion(a);
    const at = (await rights.deletesOn(a))!;
    expect((await owner.query(`SELECT $2::timestamptz - deletion_requested_at = make_interval(days => $3) AS ok FROM operational.accounts WHERE id = $1`, [a, at, rights.deletionGraceDays()])).rows[0].ok).toBe(true);
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '3 days' WHERE id = $1`, [a]);
    const first = await rights.deletesOn(a);
    await rights.requestDeletion(a); // asking again keeps the first date
    expect(await rights.deletesOn(a)).toBe(first);
    expect(await rights.cancelDeletion(a)).toBe(true);
    expect(await rights.deletesOn(a)).toBeNull();
  });

  it('a man who keeps his account while the purge runs is kept whole, or told it is too late: never "kept" and then gone', async () => {
    const a = await man();
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '60 days' WHERE id = $1`, [a]);
    const [kept] = await Promise.all([rights.cancelDeletion(a), rights.purgeDueDeletions()]);
    expect((await owner.query('SELECT count(*)::int AS n FROM operational.accounts WHERE id = $1', [a])).rows[0].n).toBe(kept ? 1 : 0);
    const b = await man();
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '60 days' WHERE id = $1`, [b]);
    // the purge holds his row: keeping waits for it, then finds he has gone
    await owner.query('BEGIN');
    await owner.query('SELECT id FROM operational.accounts WHERE id = $1 FOR UPDATE', [b]);
    let done = false;
    const wait = rights.cancelDeletion(b).then((r) => { done = true; return r; });
    await new Promise((r) => setTimeout(r, 200));
    expect(done).toBe(false);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [b]);
    await owner.query('COMMIT');
    expect(await wait).toBe(false);
  });

  it('the purge waits for a man who is keeping his account, and leaves all of his alone', async () => {
    const a = await man();
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '60 days' WHERE id = $1`, [a]);
    await owner.query('BEGIN');
    await owner.query('UPDATE operational.accounts SET deletion_requested_at = NULL WHERE id = $1', [a]);
    const run = rights.purgeDueDeletions();
    await new Promise((r) => setTimeout(r, 200));
    await owner.query('COMMIT');
    expect((await run).purged).not.toContain(a);
    expect((await owner.query('SELECT count(*)::int AS n FROM operational.accounts WHERE id = $1', [a])).rows[0].n).toBe(1);
  });

  it('what he gave counts his own days, posts and answers to others; not a deleted one, not an answer to himself', async () => {
    const a = await man(), b = await man();
    const say = async (who: string, body: string, parentId?: string) => ((await posts.createPost({ accountId: who, roomId: 'father', body, parentId })) as { postId: string }).postId;
    expect(await bye.whatHeGave(b)).toEqual([0, 0, 0, 0, 0]);
    const his = await say(a, 'one'), other = await say(b, 'two'), gone = await say(b, 'three');
    await say(b, 'to him', his); await say(b, 'to myself', other);
    await owner.query('UPDATE operational.posts SET deleted_at = now() WHERE id = $1', [gone]);
    await owner.query(`INSERT INTO operational.reactions (post_id, account_id, kind) VALUES ($1, $2, 'respect')`, [his, b]);
    expect(await bye.whatHeGave(b)).toEqual([1, 1, 1, 1, 0]);
  });

  it('one ticket gives one answer; the row holds the month, no ticket and nothing about him; a made-up ticket gives none', async () => {
    const t = await bye.goodbyeTicket(), words = 'More rooms ' + randomBytes(4).toString('hex');
    expect(await bye.answerGoodbye('x'.repeat(32), words)).toBe(false);
    expect(await bye.answerGoodbye(t, words)).toBe(true);
    expect(await bye.answerGoodbye(t, 'again')).toBe(false);
    const row = (await owner.query(`SELECT *, captured_at = date_trunc('month', captured_at) AS month_only FROM operational.goodbye_answers WHERE body = $1`, [words])).rows[0];
    expect(row).toMatchObject({ ticket_hash: null, month_only: true });
    expect(Object.keys(row).sort()).toEqual(['body', 'captured_at', 'derived_from', 'id', 'month_only', 'pipeline_version', 'source', 'ticket_hash']);
    const admin = await man();
    expect((await bye.goodbyes()).map((g) => g.words)).toContain(words);
    expect(await bye.removeGoodbye(admin, row.id)).toBe(true);
    expect(await bye.removeGoodbye(admin, row.id)).toBe(false);
  });

  it('the phone\'s code says a deletion is planned: not before, not once he keeps his account, not for a made-up code', async () => {
    const a = await man(), ref = randomBytes(24).toString('base64url');
    expect(await rights.deletionPlanned(ref)).toBe(false);
    await rights.requestDeletion(a, ref);
    expect(await rights.deletionPlanned(ref)).toBe(true);
    await rights.requestDeletion(a); // asked again without one: the first still stands
    expect(await rights.deletionPlanned(ref)).toBe(true);
    expect((await owner.query('SELECT deletion_ref_hash FROM operational.accounts WHERE id = $1', [a])).rows[0].deletion_ref_hash).not.toContain(ref);
    expect(JSON.stringify(await rights.exportData(a))).not.toMatch(/ref_hash/);
    await rights.cancelDeletion(a);
    expect(await rights.deletionPlanned(ref)).toBe(false);
  });

  it('a ticket nobody used goes after a month; an answer does not', async () => {
    const old = (await owner.query(`INSERT INTO operational.goodbye_answers (ticket_hash, captured_at) VALUES ($1, date_trunc('month', now()) - interval '2 months') RETURNING id`, [randomBytes(8).toString('hex')])).rows[0].id;
    const said = (await owner.query(`INSERT INTO operational.goodbye_answers (body, captured_at) VALUES ('kept', date_trunc('month', now()) - interval '2 months') RETURNING id`)).rows[0].id;
    await bye.sweepGoodbyes();
    expect((await owner.query('SELECT id FROM operational.goodbye_answers WHERE id = ANY($1::uuid[])', [[old, said]])).rows.map((r) => r.id)).toEqual([said]);
    await owner.query('DELETE FROM operational.goodbye_answers WHERE id = $1', [said]);
  });
});
