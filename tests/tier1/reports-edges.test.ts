import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomUUID as id } from 'node:crypto';
import rules from '../../config/moderation.v0.json';

/** L778, L797, L798 — Reports, the gaps mutation testing found (Tier 1, real database). */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 reports-edges SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('reports at the edges (Tier 1)', () => {
  let reports: typeof import('../../src/lib/server/reports'), op: pg.Pool, au: pg.Pool, owner: pg.Client, by: string, friend: string;
  const shouts: string[] = [];
  const gone: string[] = []; // his posts, taken away at the end
  const mine: string[] = []; // taken away again: the moderators' list shows the 50 oldest, and other tests look for theirs in it
  beforeAll(async () => {
    reports = await import('../../src/lib/server/reports');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    await (await import('../../src/lib/server/posts')).ensureRooms();
    const { signUp } = await import('../../src/lib/server/identity');
    const join = async () => { // his own men, so no other test can take one away
      const res = await signUp({ handle: `E_${id().slice(0, 8)}`, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
      if (!res.ok) throw new Error('signup failed');
      return res.accountId;
    };
    by = await join(); friend = await join();
    // Q42: reports about grootmen come first in the list. The ones other test files left open would stand before his; files run one after another
    await owner.query(`DELETE FROM operational.reports r WHERE r.status = 'open' AND r.target_kind IN ('member', 'dm') AND EXISTS (SELECT 1 FROM operational.accounts g JOIN operational.mentorship n ON n.grootman_id = g.id WHERE lower(g.handle) = lower(r.target_ref))`);
    return async () => {
      await owner.query('DELETE FROM operational.posts WHERE id = ANY($1)', [gone]);
      await owner.query('DELETE FROM operational.shoutouts WHERE id = ANY($1)', [shouts]);
      await owner.query('DELETE FROM operational.staff_notices WHERE account_id = $1', [friend]);
      await owner.query('DELETE FROM operational.reports WHERE target_ref = ANY($1)', [mine]);
      await Promise.all([op.end(), au.end(), owner.end()]);
    };
  });

  it('a post address that is not one is "not found", never a fault', async () => {
    for (const ref of [`${id()}x`, `x${id()}`, 'x', '']) expect(await reports.fileReport(id(), { kind: 'post', ref })).toEqual({ ok: false, reason: 'not_found' });
  });

  it('the open list gives as many as asked for, oldest first', async () => {
    for (let i = 0; i < 2; i++) { mine.push(`nobody_${id().slice(0, 8)}`); expect((await reports.fileReport(by, { kind: 'member', ref: mine[i] })).ok).toBe(true); }
    const two = await reports.openReports(2);
    expect(two).toHaveLength(2);
    expect(two[0].createdAt <= two[1].createdAt).toBe(true);
    expect((await reports.openReports(1)).map((r) => r.id)).toEqual([two[0].id]);
  });

  it('says how many are open in all, however many the list shows, and the staff summary counts every one (L791)', async () => {
    const he = (await op.query('SELECT id FROM operational.accounts LIMIT 1')).rows[0].id;
    const many = Array.from({ length: 205 }, () => `nobody_${id().slice(0, 13)}`);
    mine.push(...many);
    await op.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref) SELECT $1, 'member', x FROM unnest($2::text[]) x`, [he, many]);
    const open = (await op.query(`SELECT count(*)::int AS n FROM operational.reports WHERE status = 'open'`)).rows[0].n;
    const page = await reports.openReportsWithSubjects();
    expect(page.items).toHaveLength(50);
    expect([page.total, await reports.openReportCount()]).toEqual([open, open]);
    const { staffSummary } = await import('../../src/lib/server/staff-summary');
    const s = await staffSummary({ accountId: he, role: 'moderator', mfaEnrolled: true } as never);
    expect(s?.moderate?.reports).toBe(open);
  });

  it('the decision log refuses a page address with something before or after it', async () => {
    const mod = { accountId: id(), role: 'moderator' }, good = `d1767225600000000.${id()}`;
    expect((await reports.decidedReports(mod, { before: good })).items).toBeInstanceOf(Array);
    for (const before of [`x${good}`, `${good}x`]) await expect(reports.decidedReports(mod, { before })).rejects.toThrow('bad cursor');
  });

  // L797
  const nobody = () => { const ref = `Nobody_${id().slice(0, 8)}`; mine.push(ref); return ref; };
  const saved = async (ref: string) => (await op.query('SELECT room_id, reason, is_demo_target FROM operational.reports WHERE target_ref = $1 ORDER BY created_at', [ref])).rows;

  it('a name of 64 characters is taken; an empty or longer one is a bad request', async () => {
    const longest = id().padEnd(64, 'x');
    mine.push(longest);
    expect(await reports.fileReport(by, { kind: 'member', ref: longest })).toEqual({ ok: true });
    for (const ref of ['', `${longest}x`]) expect(await reports.fileReport(by, { kind: 'member', ref })).toEqual({ ok: false, reason: 'bad_request' });
    expect(await saved(`${longest}x`)).toEqual([]);
  });

  it('a shoutout nobody has is "not found"', async () => {
    expect(await reports.fileReport(by, { kind: 'shoutout', ref: id() })).toEqual({ ok: false, reason: 'not_found' });
  });

  it('the moderators are told a sample post is a sample, and never that a real shoutout is', async () => {
    const post = (await op.query(`INSERT INTO operational.posts (account_id, room_id, body, is_demo, hidden) VALUES ($1, 'father', 'a synthetic sample post', true, true) RETURNING id`, [by])).rows[0].id;
    const shout = (await op.query(`INSERT INTO operational.shoutouts (from_id, to_id, line) VALUES ($1, $2, 'a synthetic shoutout') RETURNING id`, [friend, by])).rows[0].id;
    mine.push(post, shout);
    try {
      expect(await reports.fileReport(by, { kind: 'post', ref: post })).toEqual({ ok: true });
      expect(await reports.fileReport(by, { kind: 'shoutout', ref: shout })).toEqual({ ok: true });
      expect((await saved(post))[0].is_demo_target).toBe(true);
      expect((await saved(shout))[0].is_demo_target).toBe(false);
    } finally {
      await owner.query('DELETE FROM operational.posts WHERE id = $1', [post]);
      await owner.query('DELETE FROM operational.shoutouts WHERE id = $1', [shout]);
    }
  });

  it('his words are kept without the spaces round them, with the room; words added to a report that had none stand alone', async () => {
    const ref = nobody();
    expect(await reports.fileReport(by, { kind: 'member', ref, roomId: 'father', reason: '   ' })).toEqual({ ok: true });
    expect(await saved(ref)).toEqual([{ room_id: 'father', reason: null, is_demo_target: true }]);
    expect(await reports.fileReport(by, { kind: 'member', ref, reason: '  what he did ' })).toEqual({ ok: true, already: true });
    expect((await saved(ref)).map((r) => r.reason)).toEqual(['what he did']);
  });

  it('added words that make exactly 300 characters still go on the same report', async () => {
    const ref = nobody(), a = 'a'.repeat(100), b = 'b'.repeat(197); // and ' / ' between them
    await reports.fileReport(by, { kind: 'member', ref, reason: a });
    expect(await reports.fileReport(by, { kind: 'member', ref, reason: b })).toEqual({ ok: true, already: true });
    expect((await saved(ref)).map((r) => r.reason)).toEqual([`${a} / ${b}`]);
  });

  it('the same report sent four times at once is one report, however he wrote the name', async () => {
    for (let round = 0; round < 5; round++) {
      const ref = nobody(), names = [ref, ref.toLowerCase(), ref.toUpperCase(), ref];
      mine.push(...names);
      const said = await Promise.all(names.map((name) => reports.fileReport(by, { kind: 'member', ref: name, reason: 'the same words' })));
      expect(said.filter((r) => r.ok && !r.already)).toHaveLength(1);
      expect((await op.query('SELECT 1 FROM operational.reports WHERE lower(target_ref) = lower($1)', [ref])).rowCount).toBe(1);
    }
  });

  it('a report that cannot be saved is never answered as sent, and the next one still goes through', async () => {
    const ref = nobody();
    await expect(reports.fileReport(by, { kind: 'member', ref, reason: 'x'.repeat(301) })).rejects.toThrow('reports_reason_check');
    expect(await saved(ref)).toEqual([]);
    expect(await reports.fileReport(by, { kind: 'member', ref, reason: 'short enough' })).toEqual({ ok: true });
  });

  it('a report about a man shows no post, and a name nobody has is no man in the access log', async () => {
    const ref = nobody();
    await reports.fileReport(by, { kind: 'member', ref });
    // the list shows the oldest first: this one is made the oldest
    await op.query(`UPDATE operational.reports SET created_at = '2000-01-01' WHERE target_ref = $1`, [ref]);
    const { items, subjects, reporters } = await reports.openReportsWithSubjects(1);
    expect(items).toMatchObject([{ kind: 'member', ref, target: null }]);
    expect(subjects).toEqual([]);
    expect(reporters).toEqual([by]);
  });

  it('a decision needs a note of 1 to 300 characters', async () => {
    const ref = nobody(), mod = { accountId: by, role: 'moderator' };
    await reports.fileReport(by, { kind: 'member', ref });
    const report = (await op.query('SELECT id FROM operational.reports WHERE target_ref = $1', [ref])).rows[0].id;
    for (const note of ['', '   ', 'x'.repeat(301)]) expect(await reports.decideReport(mod, report, 'kept', note)).toEqual({ ok: false, reason: 'bad_request' });
    expect(await reports.decideReport(mod, report, 'kept', 'x'.repeat(300))).toEqual({ ok: true });
  });

  // L798: what a decision does, and the decision log
  const RULING = { rule: rules.rules[0].id };
  const post = async (author: string, demo = false) => {
    const ref = (await op.query(`INSERT INTO operational.posts (account_id, room_id, body, is_demo) VALUES ($1, 'father', 'a synthetic post for a decision', $2) RETURNING id`, [author, demo])).rows[0].id as string;
    mine.push(ref); gone.push(ref);
    return ref;
  };
  const reported = async (kind: 'post' | 'member', ref: string) => {
    expect(await reports.fileReport(by, { kind, ref })).toEqual({ ok: true });
    return (await op.query('SELECT id FROM operational.reports WHERE target_ref = $1', [ref])).rows[0].id as string;
  };
  const hidden = async (ref: string) => (await op.query('SELECT hidden FROM operational.posts WHERE id = $1', [ref])).rows[0].hidden;
  const notices = async (ref: string) => (await op.query('SELECT account_id FROM operational.staff_notices WHERE target_ref = $1', [ref])).rows.map((r) => r.account_id);

  it('a post that is kept stays up and its author is told nothing, even when a rule was picked first; the decision is in the audit log', async () => {
    const ref = await post(friend), report = await reported('post', ref), mod = { accountId: by, role: 'moderator' };
    expect(await reports.decideReport(mod, report, 'kept', 'a synthetic private note', RULING)).toEqual({ ok: true });
    expect(await hidden(ref)).toBe(false);
    expect(await notices(ref)).toEqual([]);
    const log = (await au.query(`SELECT event_type, meta FROM audit.log WHERE meta->>'reportId' = $1 AND event_type <> 'report.filed'`, [report])).rows;
    expect(log).toEqual([{ event_type: 'report.decided', meta: { reportId: report, decision: 'kept' } }]); // never the note
    expect(await reports.decideReport(mod, report, 'kept', 'a second time')).toEqual({ ok: false, reason: 'not_found' });
  });

  it('a removal tells the man whose post it was; nobody is told about a sample post, or one that is already gone', async () => {
    const mod = { accountId: by, role: 'moderator' }, real = await post(friend), sample = await post(friend, true), lost = await post(friend);
    const [a, b, c] = [await reported('post', real), await reported('post', sample), await reported('post', lost)];
    await owner.query('DELETE FROM operational.posts WHERE id = $1', [lost]);
    for (const report of [a, b, c]) expect(await reports.decideReport(mod, report, 'removed', 'a synthetic note', RULING)).toEqual({ ok: true });
    expect([await hidden(real), await hidden(sample)]).toEqual([true, true]);
    expect([await notices(real), await notices(sample), await notices(lost)]).toEqual([[friend], [], []]);
  });

  it('a decision that cannot be saved is never answered as made, and the next one still goes through', async () => {
    const report = await reported('member', nobody());
    await expect(reports.decideReport({ accountId: id(), role: 'moderator' }, report, 'kept', 'by nobody')).rejects.toThrow();
    expect(await reports.decideReport({ accountId: by, role: 'moderator' }, report, 'kept', 'by a moderator')).toEqual({ ok: true });
  });

  it('the decision log: who decided, whose page it was about, and a next page only when there is one', async () => {
    const mod = { accountId: by, role: 'moderator' }, name = async (who: string) => (await op.query('SELECT handle FROM operational.accounts WHERE id = $1', [who])).rows[0].handle as string;
    const aMan = await name(friend), no1 = nobody();
    mine.push(aMan);
    for (const ref of [aMan, no1]) await reports.decideReport(mod, await reported('member', ref), 'kept', 'a synthetic note');
    // the log gives the newest first: these two are made the oldest, and the page is asked for from just above them
    await op.query(`UPDATE operational.reports SET decided_at = '2000-01-01T00:00:00Z' WHERE target_ref = ANY($1)`, [[aMan, no1]]);
    const before = `d${Date.parse('2000-01-01T00:00:01Z')}000.${id()}`;
    const both = await reports.decidedReports(mod, { before, limit: 2 });
    expect(both.items.map((r) => r.ref).sort()).toEqual([aMan, no1].sort());
    expect(both.items.map((r) => r.decidedBy)).toEqual([await name(by), await name(by)]);
    expect(both.subjects).toEqual([friend]); // a name nobody has is no man
    expect(both.next).toBe(null);
    const first = await reports.decidedReports(mod, { before, limit: 1 });
    expect((await reports.decidedReports(mod, { before: first.next!, limit: 1 })).items).toEqual([both.items[1]]);
  });

  // L874: the rules in the database questions themselves, each shown by the row beside it that must be left alone
  const MOD = () => ({ accountId: by, role: 'moderator' }), NOT_FOUND = { ok: false, reason: 'not_found' };
  const shout = async (shown: 'private' | 'profile' | 'wall' = 'wall') => {
    const ref = (await op.query(`INSERT INTO operational.shoutouts (from_id, to_id, line, shown_on) VALUES ($1, $2, 'a synthetic shoutout', $3) RETURNING id`, [friend, by, shown])).rows[0].id as string;
    mine.push(ref); shouts.push(ref);
    return ref;
  };
  const down = async (ref: string) => (await op.query('SELECT removed FROM operational.shoutouts WHERE id = $1', [ref])).rows[0].removed;
  const rowOf = async (ref: string) => (await op.query('SELECT id FROM operational.reports WHERE target_ref = $1 ORDER BY created_at', [ref])).rows.map((r) => r.id as string);
  const file = (who: string, kind: 'post' | 'shoutout' | 'member' | 'dm', ref: string, reason?: string) => reports.fileReport(who, { kind, ref, reason });

  it('what is already gone cannot be reported: a deleted post, a deleted shoutout, one a moderator took down', async () => {
    const gonePost = await post(friend), goneShout = await shout(), taken = await shout();
    await op.query('UPDATE operational.posts SET deleted_at = now() WHERE id = $1', [gonePost]);
    await op.query('UPDATE operational.shoutouts SET deleted_at = now() WHERE id = $1', [goneShout]);
    await op.query('UPDATE operational.shoutouts SET removed = true WHERE id = $1', [taken]);
    expect(await file(by, 'post', gonePost)).toEqual(NOT_FOUND);
    for (const ref of [goneShout, taken]) expect(await file(by, 'shoutout', ref)).toEqual(NOT_FOUND);
  });

  it('a private shoutout: only the man who got it can report it, and nobody else learns it is there; one that is shown, anyone', async () => {
    const quiet = await shout('private'), open = await shout('wall');
    expect(await file(friend, 'shoutout', quiet)).toEqual(NOT_FOUND);
    expect(await file(by, 'shoutout', quiet)).toEqual({ ok: true });
    expect(await file(friend, 'shoutout', open)).toEqual({ ok: true });
  });

  it('a second report joins the first only when it is the same man, the same thing, and still open', async () => {
    const ref = nobody();
    expect(await file(by, 'member', ref)).toEqual({ ok: true });
    expect(await file(friend, 'member', ref)).toEqual({ ok: true }); // another man
    expect(await file(by, 'dm', ref)).toEqual({ ok: true }); // another kind of thing with the same name
    expect(await file(by, 'member', ref.toUpperCase())).toEqual({ ok: true, already: true }); // however he wrote it
    const other = nobody(); await reports.decideReport(MOD(), await reported('member', other), 'kept', 'a synthetic note');
    expect(await file(by, 'member', other)).toEqual({ ok: true }); // the first is decided: this is news
    expect(await rowOf(other)).toHaveLength(2);
  });

  it("the moderators' list: open ones only, the oldest first, what the post said before in the order he changed it, and no later man who took the name", async () => {
    const ref = await post(friend), late = `Late_${id().slice(0, 8)}`; mine.push(late);
    const [edited, named, decided] = [await reported('post', ref), await reported('member', late), await reported('member', nobody())];
    await reports.decideReport(MOD(), decided, 'kept', 'a synthetic note');
    for (const [body, at] of [['second', '2001-01-02'], ['first', '2001-01-01']]) await owner.query('INSERT INTO operational.post_edits (post_id, account_id, old_body, edited_at) VALUES ($1, $2, $3, $4)', [ref, friend, body, at]);
    const { signUp } = await import('../../src/lib/server/identity');
    expect(await signUp({ handle: late, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toMatchObject({ ok: true });
    for (const [report, at] of [[decided, '1999-01-01'], [edited, '1999-01-02'], [named, '1999-01-03']]) await op.query('UPDATE operational.reports SET created_at = $2 WHERE id = $1', [report, at]);
    const { items, subjects } = await reports.openReportsWithSubjects(2);
    expect(items.map((r) => r.id)).toEqual([edited, named]);
    expect(items[0].target?.before).toEqual(['first', 'second']);
    expect(subjects).toEqual([friend]); // the post's author, and nobody for the name
  });

  it('a removal, and putting it back after a second look, touch that one post or shoutout and no other; a decision stands once', async () => {
    const [p1, p2, s1, s2] = [await post(friend), await post(friend), await shout(), await shout()];
    const rp = await reported('post', p1); await file(by, 'shoutout', s1); const [rs] = await rowOf(s1);
    for (const report of [rp, rs]) expect(await reports.decideReport(MOD(), report, 'removed', 'a synthetic note', RULING)).toEqual({ ok: true });
    expect([await hidden(p1), await hidden(p2), await down(s1), await down(s2)]).toEqual([true, false, true, false]);
    expect(await reports.decideReport(MOD(), rp, 'kept', 'a second decision')).toEqual(NOT_FOUND);
    await op.query('UPDATE operational.posts SET hidden = true WHERE id = $1', [p2]); await op.query('UPDATE operational.shoutouts SET removed = true WHERE id = $1', [s2]);
    const db = await op.connect();
    try { await reports.restoreAfterSecondLook(db, 'post', p1); await reports.restoreAfterSecondLook(db, 'shoutout', s1); } finally { db.release(); }
    expect([await hidden(p1), await hidden(p2), await down(s1), await down(s2)]).toEqual([false, true, false, true]);
  });

  it('the decision log: no open report, no later man who took the name, and page after page each decision once, also when two fell in one moment', async () => {
    const late = `Late_${id().slice(0, 8)}`; mine.push(late); const refs = [late, nobody(), nobody()];
    for (const ref of refs) await reports.decideReport(MOD(), await reported('member', ref), 'kept', 'a synthetic note');
    const open = nobody(); await reported('member', open);
    const { signUp } = await import('../../src/lib/server/identity');
    expect(await signUp({ handle: late, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toMatchObject({ ok: true });
    await op.query(`UPDATE operational.reports SET decided_at = '1998-01-01T00:00:00Z' WHERE target_ref = ANY($1)`, [[...refs, open]]);
    let before: string | undefined = `d${Date.parse('1998-01-01T00:00:01Z')}000.${id()}`; const seen: string[] = [], ids: string[] = [], who: string[] = [];
    for (let i = 0; before && i < 5; i++) { const page = await reports.decidedReports(MOD(), { before, limit: 1 }); seen.push(...page.items.map((r) => r.ref)); ids.push(...page.items.map((r) => r.id)); who.push(...page.subjects); before = page.next ?? undefined; }
    expect([...seen].sort()).toEqual([...refs].sort());
    expect(ids).toEqual([...ids].sort().reverse());
    expect(who).toEqual([]);
  });
});
