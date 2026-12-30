import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** MD-10 (L1154): a warning leaves his words up, tells him the rule, can be undone, and is seen by the next moderator. Synthetic only. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 member-warning SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('a warning (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), posts: typeof import('../../src/lib/server/posts'), feed: typeof import('../../src/lib/server/feed');
  let reports: typeof import('../../src/lib/server/reports'), notices: typeof import('../../src/lib/server/notices'), owner: pg.Pool;
  type Man = { accountId: string; handle: string };
  const join = async (): Promise<Man> => {
    const handle = 'W_' + randomBytes(5).toString('hex'), r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { accountId: r.accountId, handle };
  };
  const mod = async () => { const m = await join(); await owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [m.accountId]); return { ...m, role: 'moderator' }; };
  const post = async (a: Man) => { const r = await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'words ' + randomBytes(4).toString('hex') }); if (!r.ok) throw new Error(r.reason); return r.postId; };
  const report = async (by: Man, ref: string, kind: 'post' | 'member' = 'post') => { await reports.fileReport(by.accountId, { kind, ref, reason: 'rude' }); return (await owner.query(`SELECT id FROM operational.reports WHERE target_ref = $1 AND status = 'open'`, [ref])).rows[0].id as string; };
  const warn = (m: Man & { role: string }, r: string, rule = 'shaming') => reports.decideReport(m, r, 'kept', 'private staff note', { rule, toHim: 'Leave his family out of it.' }, true);

  beforeAll(async () => {
    [id, posts, feed, reports, notices] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/posts'), import('../../src/lib/server/feed'), import('../../src/lib/server/reports'), import('../../src/lib/server/notices')]);
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 2 }); await posts.ensureRooms();
    return async () => { await owner.end(); };
  });

  it('his post stays up, he reads the rule and the line, he can still post, and the next moderator sees it', async () => {
    const a = await join(), b = await join(), m = await mod(), p = await post(a), r = await report(b, p);
    expect(await reports.aboutReport(r)).toMatchObject({ handle: a.handle, canWarn: true });
    expect(await notices.decidedBefore(a.accountId)).toEqual([]);
    expect(await warn(m, r)).toEqual({ ok: true });
    expect((await feed.feedFor(b.accountId, { limit: 200 })).some((x) => x.id === p)).toBe(true);
    const all = await notices.myNotices(a.accountId);
    expect(all).toHaveLength(1); expect(all[0]).toMatchObject({ kind: 'warning', reason: 'It insulted or shamed another man.', note: 'Leave his family out of it.', state: 'active', until: null });
    for (const secret of [m.accountId, m.handle, b.handle, 'private staff note']) expect(JSON.stringify(all)).not.toContain(secret);
    expect(await notices.pausedIn(a.accountId, 'father')).toBe(false);
    const before = await notices.decidedBefore(a.accountId); expect(before[0]).toMatchObject({ kind: 'warning', room: 'Fatherhood', state: 'active' });
    expect(JSON.stringify(before)).not.toContain('words '); // never what he wrote, never who decided
    expect(await reports.aboutReport(r)).toBeNull(); // closed with the report: no way to look him up after
    expect((await reports.decidedReports(m, { limit: 200 })).items.find((x) => x.id === r)).toMatchObject({ decision: 'kept', warned: true });
  });

  it('a second look by another moderator undoes it, and the post was never touched', async () => {
    const a = await join(), b = await join(), m = await mod(), n = await mod(), p = await post(a);
    await warn(m, await report(b, p));
    const [w] = await notices.myNotices(a.accountId); expect(await notices.askSecondLook(a.accountId, w.id, { answers: [] })).toEqual({ ok: true });
    expect((await notices.openSecondLooks(m)).items.some((x) => x.id === w.id)).toBe(false);
    const look = (await notices.openSecondLooks(n)).items.find((x) => x.id === w.id)!; expect(look).toMatchObject({ kind: 'warning', staffNotes: ['private staff note'] });
    expect(await notices.decideSecondLook(n, w.id, 'changed', 'It was a joke between friends', look.staffNotes.length)).toEqual({ ok: true });
    expect((await notices.decidedBefore(a.accountId))[0]).toMatchObject({ state: 'undone', secondLook: 'changed' });
    expect((await feed.feedFor(b.accountId, { limit: 200 })).some((x) => x.id === p)).toBe(true);
  });

  it('refused: no rule, a removal called a warning, words already gone, his own post, a member; the report stays open', async () => {
    const a = await join(), b = await join(), m = await mod(), p = await post(a), r = await report(b, p), own = await report(b, await post(m)), about = await report(b, a.handle, 'member');
    expect(await warn(m, r, 'nothing')).toMatchObject({ reason: 'bad_request' });
    expect(await reports.decideReport(m, r, 'removed', 'x', { rule: 'hate' }, true)).toMatchObject({ reason: 'bad_request' });
    expect(await warn({ ...b, role: 'member' }, r)).toMatchObject({ reason: 'forbidden' });
    expect(await warn(m, own)).toMatchObject({ reason: 'bad_request' });
    expect(await reports.aboutReport(about)).toMatchObject({ kind: 'member', canWarn: false }); expect(await warn(m, about)).toMatchObject({ reason: 'bad_request' });
    await owner.query('UPDATE operational.posts SET hidden = true WHERE id = $1', [p]); expect(await warn(m, r)).toMatchObject({ reason: 'bad_request' });
    expect(await notices.myNotices(a.accountId)).toEqual([]); expect(await reports.aboutReport(r)).toMatchObject({ canWarn: false });
    expect(await reports.aboutReport('not-an-id')).toBeNull();
  });
});
