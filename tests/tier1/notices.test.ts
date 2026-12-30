import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * F5 (MS-18, MS-19, MS-20, MS-21, MJ-06, N56): what a moderator's decision means for the man it is about. He is told the reason, a
 * pause holds in one room only, and a second look is answered by somebody else, with a reason, and really changes it.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 notices SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('F5: staff notices, one-room pause, second look (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), posts: typeof import('../../src/lib/server/posts'), feed: typeof import('../../src/lib/server/feed');
  let reports: typeof import('../../src/lib/server/reports'), notices: typeof import('../../src/lib/server/notices'), rights: typeof import('../../src/lib/server/rights');
  let notifs: typeof import('../../src/lib/server/notifications'), shout: typeof import('../../src/lib/server/shoutouts'), look: typeof import('../../src/routes/moderate/+page.server');
  let owner: pg.Pool;
  type Man = { accountId: string; handle: string };
  type Mod = Man & { role: 'moderator' };
  const join = async (): Promise<Man> => {
    const handle = 'N_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { accountId: r.accountId, handle };
  };
  const mod = async (): Promise<Mod> => { const m = await join(); await owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [m.accountId]); return { ...m, role: 'moderator' }; };
  const post = async (a: Man, roomId = 'father', body = 'words ' + randomBytes(4).toString('hex')) => {
    const r = await posts.createPost({ accountId: a.accountId, roomId, body });
    if (!r.ok) throw new Error(r.reason);
    return r.postId;
  };
  const report = async (by: Man, ref: string, kind: 'post' | 'shoutout' = 'post') => {
    await reports.fileReport(by.accountId, { kind, ref, reason: 'rude' });
    return (await owner.query(`SELECT id FROM operational.reports WHERE target_ref = $1 AND status = 'open' ORDER BY created_at DESC LIMIT 1`, [ref])).rows[0].id as string;
  };
  const remove = async (m: Mod, by: Man, ref: string, o: { timeoutHours?: number; toHim?: string } = {}) => reports.decideReport(m, await report(by, ref), 'removed', 'private staff note', { rule: 'shaming', ...o });
  const mine = (a: Man) => notices.myNotices(a.accountId);
  const visible = async (viewer: Man, p: string) => (await feed.feedFor(viewer.accountId, { limit: 200 })).some((x) => x.id === p);
  const settled = () => new Promise((r) => setTimeout(r, 150)); // notify() is fire-and-forget

  beforeAll(async () => {
    [id, posts, feed, reports, notices, rights, notifs, shout, look] = await Promise.all([
      import('../../src/lib/server/identity'), import('../../src/lib/server/posts'), import('../../src/lib/server/feed'), import('../../src/lib/server/reports'), import('../../src/lib/server/notices'),
      import('../../src/lib/server/rights'), import('../../src/lib/server/notifications'), import('../../src/lib/server/shoutouts'), import('../../src/routes/moderate/+page.server')]);
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 2 });
    await posts.ensureRooms();
    return async () => { await owner.end(); };
  });

  it('a removal tells him what, why and the line written to him; never who, never the staff note, and nobody else can read it', async () => {
    const a = await join(), b = await join(), m = await mod();
    const p = await post(a, 'father', 'my own words');
    expect(await remove(m, b, p, { toHim: 'You can write it again without the name.' })).toEqual({ ok: true });
    const [n] = await mine(a);
    expect(n).toMatchObject({ kind: 'removal', what: 'post', room: 'Fatherhood', words: 'my own words', reason: 'It insulted or shamed another man.', note: 'You can write it again without the name.', state: 'active', unread: true, until: null, secondLook: null });
    const all = JSON.stringify(await mine(a)) + JSON.stringify((await rights.exportData(a.accountId)).staffNotices);
    for (const secret of [m.accountId, m.handle, b.handle, b.accountId, 'private staff note']) expect(all).not.toContain(secret);
    expect(await notices.openNotice(b.accountId, n.id)).toBeNull();
    expect((await notices.openNotice(a.accountId, n.id))?.id).toBe(n.id);
    expect((await mine(a))[0].unread).toBe(false);
    await settled();
    expect((await notifs.listNotifications(a.accountId))[0]).toMatchObject({ kind: 'System', why: 'staff_notice', text: notifs.lines.staffNotice() });
  });

  it('F194 (MD-10, MD-11): warned or paused while it stays up; the second look reads the note; what he was told before is there for the next one', async () => {
    const a = await join(), b = await join(), m = await mod(), other = await mod(), { reportDetail } = await import('../../src/lib/server/report-detail'), p = await post(a, 'father', 'stays up'), r = await report(b, p);
    expect((await reportDetail(m, r))?.report).toMatchObject({ canWarn: { what: 'post', room: 'Fatherhood' }, told: [], mine: false });
    expect(await reports.decideReport(m, r, 'kept', 'n', { rule: '', warn: true })).toEqual({ ok: false, reason: 'bad_request' }); expect(await mine(a)).toEqual([]); // no rule: nothing at all happened
    expect(await reports.decideReport(m, r, 'kept', 'first time, a word is enough', { rule: 'shaming', toHim: 'Say it kinder.', warn: true })).toEqual({ ok: true });
    const [w] = await mine(a); expect(w).toMatchObject({ kind: 'warning', what: 'post', room: 'Fatherhood', until: null, note: 'Say it kinder.', state: 'active' }); expect(await visible(b, p)).toBe(true); expect(await notices.pausedIn(a.accountId, 'father')).toBe(false);
    expect((await reports.decidedReports(m, { limit: 200 })).items.find((d) => d.id === r)).toMatchObject({ decision: 'kept', warned: true, pausedUntil: null });

    // paused, and the post is still up; only this room
    const p2 = await post(a), r2 = await report(b, p2); expect((await reportDetail(m, r2))?.report.told).toEqual([{ kind: 'warning', room: 'Fatherhood', at: expect.any(String), reason: 'It insulted or shamed another man.', undone: false }]);
    expect(await reports.decideReport(m, r2, 'kept', 'again', { rule: 'shaming', timeoutHours: 24 })).toEqual({ ok: true }); expect(await notices.pausedIn(a.accountId, 'father')).toBe(true); expect(await visible(b, p2)).toBe(true); expect((await mine(a)).map((n) => n.kind)).toEqual(['timeout', 'warning']);

    // the warning is taken back by somebody else, who read the first moderator's note
    expect(await notices.askSecondLook(a.accountId, w.id, { answers: [] })).toEqual({ ok: true }); expect((await notices.openSecondLooks(m)).items.map((l) => l.id)).not.toContain(w.id);
    const l = (await notices.openSecondLooks(other)).items.find((x) => x.id === w.id)!; expect(l).toMatchObject({ kind: 'warning', staffNotes: ['first time, a word is enough'] });
    expect(await notices.decideSecondLook(other, w.id, 'changed', 'It was a joke between friends.', 1)).toEqual({ ok: true }); expect((await mine(a)).find((n) => n.id === w.id)?.state).toBe('undone'); expect(await visible(b, p)).toBe(true);
  });

  it('F194: nobody decides a report about himself; what is already down can not be "kept up"; a shoutout has no room to be paused in', async () => {
    const m = await mod(), n = await mod(), b = await join(), own = await post(m as Man), r = await report(b, own);
    for (const d of ['kept', 'removed'] as const) expect(await reports.decideReport(m, r, d, 'fine', { rule: 'shaming' })).toEqual({ ok: false, reason: 'own' });
    expect((await reports.openReportsWithSubjects(200, m.accountId)).items.find((x) => x.id === r)?.mine).toBe(true); expect((await reports.openReportsWithSubjects(200, n.accountId)).items.find((x) => x.id === r)?.mine).toBe(false);
    await reports.fileReport(b.accountId, { kind: 'member', ref: m.handle.toUpperCase(), reason: 'x' }); const about = (await owner.query(`SELECT id FROM operational.reports WHERE lower(target_ref) = lower($1)`, [m.handle])).rows[0].id;
    expect(await reports.decideReport(m, about, 'kept', 'fine')).toEqual({ ok: false, reason: 'own' }); expect(await reports.decideReport(n, about, 'kept', 'warn', { rule: 'hate', warn: true })).toEqual({ ok: false, reason: 'bad_request' });
    const c = await join(), r2 = await report(c, own); expect(await reports.decideReport(n, r, 'removed', 'n', { rule: 'hate' })).toEqual({ ok: true }); expect(await reports.decideReport(n, r2, 'kept', 'n', { rule: 'hate', warn: true })).toEqual({ ok: false, reason: 'bad_request' }); expect(await reports.decideReport(n, r2, 'kept', 'seen')).toEqual({ ok: true });
  });

  it('a removal needs a real rule, and "another rule" needs words he can read; keeping a post tells him nothing', async () => {
    const a = await join(), b = await join(), m = await mod();
    const p = await post(a), r = await report(b, p);
    for (const ruling of [undefined, { rule: 'made_up' }, { rule: 'other' }, { rule: 'shaming', toHim: 'x'.repeat(301) }, { rule: 'shaming', timeoutHours: 5 }]) {
      expect(await reports.decideReport(m, r, 'removed', 'n', ruling)).toEqual({ ok: false, reason: 'bad_request' });
    }
    expect(await visible(b, p)).toBe(true);
    expect(await reports.decideReport(m, r, 'kept', 'n')).toEqual({ ok: true });
    expect(await mine(a)).toEqual([]);
  });

  it('F179: the decision log says the room, the pause and what the second look said; never the words he sent with it', async () => {
    const a = await join(), b = await join(), one = await mod(), two = await mod(), p = await post(a, 'father'), secret = 'synthetic plea ' + randomBytes(3).toString('hex');
    expect(await remove(one, b, p, { timeoutHours: 24 })).toEqual({ ok: true });
    const n = (await mine(a)).find((x) => x.kind === 'timeout')!; expect(await notices.askSecondLook(a.accountId, n.id, { answers: [], note: secret })).toEqual({ ok: true });
    const log = async (room?: string) => (await reports.decidedReports(two, { limit: 200, room })).items.filter((i) => i.ref === p);
    expect((await log())[0]).toMatchObject({ room: 'Fatherhood', pausedUntil: n.until, secondLooks: [] });
    expect(await notices.decideSecondLook(two, n.id, 'changed', 'It was a joke between them.', 1)).toEqual({ ok: true });
    const [after] = await log('father'); expect(after.secondLooks).toEqual([{ about: 'timeout', outcome: 'changed', at: expect.any(String), by: two.handle, reason: 'It was a joke between them.' }]);
    expect(await log('money')).toEqual([]); expect((await reports.decidedRooms(two)).map((r) => r.id)).toContain('father'); expect(JSON.stringify(await reports.decidedReports(two, { limit: 200 }))).not.toContain(secret);
    await expect(reports.decidedRooms({ role: 'member' })).rejects.toThrow('forbidden');
  });

  it('the same post removed on two reports is one notice', async () => {
    const a = await join(), b = await join(), c = await join(), m = await mod();
    const p = await post(a), r1 = await report(b, p), r2 = await report(c, p);
    for (const r of [r1, r2]) await reports.decideReport(m, r, 'removed', 'n', { rule: 'hate' });
    expect((await mine(a)).map((n) => n.kind)).toEqual(['removal']);
  });

  it('two moderators removed one post: neither can answer, the third sees both notes, and a removal he has not read stops his answer', async () => {
    const a = await join(), b = await join(), c = await join(), d = await join(), one = await mod(), two = await mod(), three = await mod(), four = await mod();
    const p = await post(a), r1 = await report(b, p), r2 = await report(c, p);
    await reports.decideReport(one, r1, 'removed', 'note one', { rule: 'hate' });
    await reports.decideReport(two, r2, 'removed', 'note two', { rule: 'hate' });
    const [n] = await mine(a);
    await notices.askSecondLook(a.accountId, n.id, { answers: [] });
    for (const m of [one, two]) {
      expect((await notices.openSecondLooks(m)).items.some((x) => x.id === n.id)).toBe(false);
      expect(await notices.decideSecondLook(m, n.id, 'changed', 'mine', 2)).toEqual({ ok: false, reason: 'own_decision' });
    }
    expect((await notices.openSecondLooks(three)).items.find((x) => x.id === n.id)?.staffNotes).toEqual(['note one', 'note two']);
    await reports.decideReport(four, await report(d, p), 'removed', 'note four', { rule: 'hate' });
    expect(await notices.decideSecondLook(three, n.id, 'changed', 'fine', 2)).toEqual({ ok: false, reason: 'new_ruling' });
    expect(await visible(b, p)).toBe(false);
    expect(await notices.decideSecondLook(three, n.id, 'changed', 'fine', 3)).toEqual({ ok: true });
    expect(await visible(b, p)).toBe(true);
  });

  it('the list he gets never carries the report id', async () => {
    const a = await join(), b = await join(), m = await mod();
    const p = await post(a), r = await report(b, p);
    await reports.decideReport(m, r, 'removed', 'n', { rule: 'hate' });
    await settled();
    const list = await notifs.listNotifications(a.accountId);
    expect(list[0]).toMatchObject({ why: 'staff_notice', href: '/messages/notices' });
    expect(JSON.stringify(list)).not.toContain(r);
  });

  it('a pause stops posts and replies in that one room only, until it ends', async () => {
    const a = await join(), b = await join(), m = await mod();
    const theirs = await post(b);
    await remove(m, b, await post(a), { timeoutHours: 24 });
    const [t] = (await mine(a)).filter((n) => n.kind === 'timeout');
    expect(t).toMatchObject({ roomId: 'father', state: 'active' });
    expect(Math.round((Date.parse(t.until!) - Date.now()) / 3_600_000)).toBe(24);
    for (const parentId of [undefined, theirs]) expect(await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'x', parentId })).toEqual({ ok: false, reason: 'paused' });
    await post(a, 'growth');
    await post(b); // nobody else is paused
    await owner.query(`UPDATE operational.staff_notices SET until_at = now() - interval '1 minute' WHERE id = $1`, [t.id]);
    await post(a);
    expect((await mine(a)).find((n) => n.id === t.id)?.state).toBe('ended');
    expect(await notices.askSecondLook(a.accountId, t.id, { answers: [] })).toEqual({ ok: false, reason: 'over' });
  });

  it('the moderator who decided never gets the second look, nor answers it; another one does, and he is told the reason', async () => {
    const a = await join(), b = await join(), first = await mod(), second = await mod();
    const p = await post(a);
    await remove(first, b, p);
    const [n] = await mine(a);
    expect(await notices.askSecondLook(b.accountId, n.id, { answers: [] })).toEqual({ ok: false, reason: 'not_found' });
    expect(await notices.askSecondLook(a.accountId, n.id, { answers: ['my own made-up answer'] })).toEqual({ ok: false, reason: 'bad_request' });
    expect(await notices.askSecondLook(a.accountId, n.id, { answers: ['My words were misunderstood'], note: ' it was a joke ' })).toEqual({ ok: true });
    expect(await notices.askSecondLook(a.accountId, n.id, { answers: [] })).toEqual({ ok: false, reason: 'already_asked' });
    const his = await notices.openSecondLooks(first), other = await notices.openSecondLooks(second);
    expect(his.items.some((x) => x.id === n.id)).toBe(false);
    expect(his.waitingForAnother).toBeGreaterThan(0);
    expect(other.items.find((x) => x.id === n.id)).toMatchObject({ handle: a.handle, staffNotes: ['private staff note'], answers: ['My words were misunderstood'], hisNote: 'it was a joke' });
    expect(await notices.openSecondLooks({ accountId: b.accountId, role: 'member' })).toEqual({ items: [], waitingForAnother: 0 });
    expect(await notices.decideSecondLook(first, n.id, 'kept', 'I was right', 1)).toEqual({ ok: false, reason: 'own_decision' });
    expect(await notices.decideSecondLook({ accountId: b.accountId, role: 'member' }, n.id, 'changed', 'x', 1)).toEqual({ ok: false, reason: 'forbidden' });
    expect(await notices.decideSecondLook(second, n.id, 'changed', ' ', 1)).toEqual({ ok: false, reason: 'bad_request' });
    expect(await visible(b, p)).toBe(false);
    expect(await notices.decideSecondLook(second, n.id, 'changed', 'It was a joke between friends.', 1)).toEqual({ ok: true });
    expect(await notices.decideSecondLook(second, n.id, 'kept', 'again', 1)).toEqual({ ok: false, reason: 'not_found' });
    expect(await visible(b, p)).toBe(true);
    expect((await mine(a))[0]).toMatchObject({ state: 'undone', unread: true, secondLook: { state: 'changed', reason: 'It was a joke between friends.' } });
    await settled();
    expect((await notifs.listNotifications(a.accountId))[0]).toMatchObject({ why: 'second_look' });
    const log = (await owner.query(`SELECT event_type, meta FROM audit.log WHERE meta->>'noticeId' = $1 ORDER BY at`, [n.id]).catch(async () => owner.query(`SELECT event_type, meta FROM audit.log WHERE meta->>'noticeId' = $1`, [n.id]))).rows;
    expect(log.map((e) => e.event_type).sort()).toEqual(['second_look.asked', 'second_look.decided']);
    expect(JSON.stringify(log)).not.toMatch(/joke/);
  });

  it('a moderator never answers about himself, even when another one decided', async () => {
    const b = await join(), first = await mod(), himself = await mod();
    await remove(first, b, await post(himself));
    const [n] = await mine(himself);
    await notices.askSecondLook(himself.accountId, n.id, { answers: [] });
    expect((await notices.openSecondLooks(himself)).items.some((x) => x.id === n.id)).toBe(false);
    expect(await notices.decideSecondLook(himself, n.id, 'changed', 'mine', 1)).toEqual({ ok: false, reason: 'own_decision' });
  });

  it('a kept decision leaves the post down; a changed pause lets him post again', async () => {
    const a = await join(), b = await join(), first = await mod(), second = await mod();
    const p = await post(a);
    await remove(first, b, p, { timeoutHours: 72 });
    const ns = await mine(a), removal = ns.find((n) => n.kind === 'removal')!, pause = ns.find((n) => n.kind === 'timeout')!;
    for (const n of [removal, pause]) await notices.askSecondLook(a.accountId, n.id, { answers: [] });
    await notices.decideSecondLook(second, removal.id, 'kept', 'The rule fits.', 1);
    expect(await visible(b, p)).toBe(false);
    await expect(post(a)).rejects.toThrow('paused');
    await notices.decideSecondLook(second, pause.id, 'changed', 'Too long for this.', 1);
    await post(a);
    expect(await visible(b, p)).toBe(false);
  });

  it('a removed shoutout works the same way, and comes back when changed', async () => {
    const g = await join(), m = await join(), first = await mod(), second = await mod();
    await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [m.accountId, g.accountId]);
    await shout.sendShoutout({ ...g, role: 'member' }, { to: m.handle, line: 'big man' });
    const [s] = await shout.myShoutouts(m.accountId);
    await reports.decideReport(first, await report(m, s.id, 'shoutout'), 'removed', 'n', { rule: 'shaming', timeoutHours: 24 });
    const got = await mine(g);
    expect(got).toHaveLength(1); // a shoutout has no room, so nothing can be paused
    expect(got[0]).toMatchObject({ what: 'shoutout', room: null, words: 'big man' });
    expect(await shout.myShoutouts(m.accountId)).toEqual([]);
    await notices.askSecondLook(g.accountId, got[0].id, { answers: [] });
    await notices.decideSecondLook(second, got[0].id, 'changed', 'It is praise.', 1);
    expect(await shout.myShoutouts(m.accountId)).toHaveLength(1);
  });

  it('the staff page: no account ids reach it, and reading it is on his "who has seen my record"', async () => {
    const a = await join(), b = await join(), first = await mod(), second = await mod();
    await remove(first, b, await post(a));
    const [n] = await mine(a);
    await notices.askSecondLook(a.accountId, n.id, { answers: [] });
    const data = await (look.load as unknown as (e: unknown) => Promise<{ looks: { items: { id: string }[] } }>)({ locals: { session: { accountId: second.accountId, role: 'moderator', handle: second.handle, mfaEnrolled: true, needsMfa: false } }, url: new URL('http://x/moderate?why=test') });
    expect(data.looks.items.map((x) => x.id)).toContain(n.id);
    expect(JSON.stringify(data.looks)).not.toContain(a.accountId);
    expect((await owner.query(`SELECT 1 FROM audit.log WHERE event_type = 'record.read' AND actor = $1 AND meta->>'what' = 'second_look' AND meta->'subjects' ? $2`, [second.accountId, a.accountId])).rowCount).toBeGreaterThan(0);
  });

  it('it all goes with his account; a deleted moderator leaves the decision standing', async () => {
    const a = await join(), b = await join(), first = await mod();
    await remove(first, b, await post(a));
    const [n] = await mine(a);
    await notices.askSecondLook(a.accountId, n.id, { answers: [] });
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [first.accountId]);
    expect(await mine(a)).toHaveLength(1);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [a.accountId]);
    expect((await owner.query(`SELECT (SELECT count(*)::int FROM operational.staff_notices WHERE id = $1) + (SELECT count(*)::int FROM operational.second_looks WHERE notice_id = $1) AS n`, [n.id])).rows[0].n).toBe(0);
  });
});
