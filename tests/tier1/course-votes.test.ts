// F55 (BM-27, BM-28): course awards. Real database.
import { describe, it, expect, afterAll, beforeEach } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

const HAVE_DB = Boolean(process.env.PG_URL_OWNER && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 course-votes SKIPPED: database not configured.');
describe.skipIf(!HAVE_DB)('F55: course awards', async () => {
  const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  if (HAVE_DB) await owner.connect();
  const wipe = () => owner.query('DELETE FROM operational.award_periods');
  beforeEach(wipe);
  afterAll(async () => { await wipe(); await owner.end(); });
  const { signUp } = await import('../../src/lib/server/identity');
  const v = await import('../../src/lib/server/course-votes');
  const man = async () => {
    const r = await signUp({ handle: 'cv_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error(r.reason);
    return r.accountId;
  };
  const [A, B] = v.COURSES.map((c) => c.id);
  const titleOf = (id: string) => v.COURSES.find((c) => c.id === id)!.title;
  const open = async (admin: string) => { expect(await v.openPeriod(admin, 7, [A, B])).toEqual({ ok: true }); const n = await v.awardsNow(admin); if (n.state !== 'open') throw new Error('not open'); return n.periodId; };
  const end = (id: string) => owner.query("UPDATE operational.award_periods SET opens_at = now() - interval '2 days', closes_at = now() - interval '1 minute' WHERE id = $1", [id]);

  it('nothing running until an admin opens it; one period at a time; only real courses, at least two', async () => {
    const admin = await man();
    expect(await v.awardsNow(admin)).toEqual({ state: 'none' });
    expect(await v.openPeriod(admin, 7, [A])).toEqual({ ok: false, reason: 'bad_courses' });
    expect(await v.openPeriod(admin, 7, [A, 'no-such-course'])).toEqual({ ok: false, reason: 'bad_courses' });
    expect(await v.openPeriod(admin, 7, [A, A])).toEqual({ ok: false, reason: 'bad_courses' });
    await open(admin);
    expect(await v.openPeriod(admin, 7, [A, B])).toEqual({ ok: false, reason: 'already_open' });
    const both = await Promise.all([wipe().then(() => v.openPeriod(admin, 7, [A, B])), v.openPeriod(admin, 7, [A, B])]);
    expect(both.filter((r) => r.ok).length, JSON.stringify(both)).toBeLessThanOrEqual(1);
    await wipe();
    const race = await Promise.all([1, 2, 3, 4].map(() => v.openPeriod(admin, 7, [A, B])));
    expect(race.filter((r) => r.ok).length).toBe(1);
    expect((await owner.query('SELECT 1 FROM operational.award_periods WHERE closes_at > now()')).rowCount).toBe(1);
  });

  it('one vote each, changed until the close; alphabetical; he sees his own pick and never a count', async () => {
    const admin = await man(), a = await man(), b = await man(), id = await open(admin);
    const seen = await v.awardsNow(a);
    expect(seen).toMatchObject({ state: 'open', mine: null });
    if (seen.state !== 'open') throw new Error();
    expect(seen.courses.map((c) => c.title)).toEqual([...seen.courses.map((c) => c.title)].sort((x, y) => x.localeCompare(y)));
    expect(await v.castVote(a, id, A)).toEqual({ ok: true });
    expect(await v.castVote(a, id, B)).toEqual({ ok: true }); // changed, not added
    expect(await v.castVote(b, id, A)).toEqual({ ok: true });
    expect((await owner.query('SELECT course_id FROM operational.course_votes WHERE account_id = $1', [a])).rows).toEqual([{ course_id: B }]);
    expect(await v.awardsNow(a)).toMatchObject({ state: 'open', mine: B });
    expect(await v.awardsNow(b)).toMatchObject({ state: 'open', mine: A });
    expect(JSON.stringify(await v.awardsNow(a))).not.toMatch(/"(n|count|votes|voted)":\s*\d/);
    expect(await v.castVote(a, id, 'no-such-course')).toEqual({ ok: false, reason: 'not_a_nominee' });
    expect(await v.castVote(a, randomUUID(), A)).toEqual({ ok: false, reason: 'closed' });
    expect((await v.awardsDesk())).toMatchObject({ state: 'open', voted: null, winners: [] }); // the desk: no number under the floor, never for what while open
    const after = await v.awardsNow(b);
    if (after.state === 'open') expect(after.courses.map((c) => c.id)).toEqual(seen.courses.map((c) => c.id)); // still A to Z with votes in
    expect(Object.keys(after).sort()).toEqual(['closesAt', 'courses', 'mine', 'periodId', 'state']);
  });

  it('F154: the audit log does not say that he voted, or that he took it back', async () => {
    const admin = await man(), a = await man(), id = await open(admin);
    await v.castVote(a, id, A); await v.castVote(a, id, B); await v.takeBackVote(a, id);
    const au = new pg.Client({ connectionString: process.env.PG_URL_AUDIT }); await au.connect();
    const { rows } = await au.query("SELECT event_type, meta::text AS d FROM audit.log WHERE (actor = $1 OR meta::text LIKE '%' || $1 || '%') AND event_type LIKE 'award.%'", [a]);
    await au.end();
    expect(rows).toEqual([]);
  });

  it('F154: he takes his vote back until the close: the row is gone, he can vote again; after the close it stays', async () => {
    const admin = await man(), a = await man(), b = await man(), id = await open(admin);
    await v.castVote(a, id, A); await v.castVote(b, id, B);
    expect(await v.takeBackVote(a, id)).toEqual({ ok: true });
    expect(await v.takeBackVote(a, id), 'a second press is the same answer').toEqual({ ok: true });
    expect((await owner.query('SELECT account_id FROM operational.course_votes WHERE period_id = $1', [id])).rows).toEqual([{ account_id: b }]);
    expect(await v.awardsNow(a)).toMatchObject({ state: 'open', mine: null });
    expect(await v.castVote(a, id, B)).toEqual({ ok: true });
    await end(id);
    expect(await v.takeBackVote(a, id)).toEqual({ ok: false, reason: 'closed' });
    expect((await owner.query('SELECT 1 FROM operational.course_votes WHERE period_id = $1', [id])).rowCount).toBe(2);
  });

  it('after the close: no more votes; the course with the most is named, both on a tie, none with no votes', async () => {
    const admin = await man(), a = await man(), b = await man(), c = await man();
    let id = await open(admin);
    await end(id);
    expect(await v.castVote(a, id, A)).toEqual({ ok: false, reason: 'closed' });
    expect(await v.awardsNow(a)).toMatchObject({ state: 'closed', winners: [], voted: false });
    expect(await v.awardsNow(a)).toMatchObject({ tooFew: false });
    const more = [await man(), await man(), await man()];
    // under the floor (4 voters): no course is named to anyone, and the desk gets no number
    await wipe(); id = await open(admin);
    for (const m of [a, b, c, more[0]]) await v.castVote(m, id, B);
    expect(await v.closePeriod(admin, id)).toBe(true);
    expect(await v.closePeriod(admin, id)).toBe(false);
    expect(await v.awardsNow(a)).toMatchObject({ state: 'closed', winners: [], tooFew: true, voted: true });
    expect(await v.awardsDesk()).toMatchObject({ state: 'closed', voted: null, winners: [] });
    // a tie at the floor (6 voters, 3 each): both are named
    await wipe(); id = await open(admin);
    for (const m of [a, b, c]) await v.castVote(m, id, A);
    for (const m of more) await v.castVote(m, id, B);
    await end(id);
    const tie = await v.awardsNow(admin);
    expect(tie).toMatchObject({ state: 'closed', voted: false, tooFew: false });
    if (tie.state === 'closed') expect(tie.winners.sort()).toEqual([titleOf(A), titleOf(B)].sort());
    // 4 to 2: one is named
    await wipe(); id = await open(admin);
    for (const m of [a, b, c, more[0]]) await v.castVote(m, id, B);
    for (const m of more.slice(1)) await v.castVote(m, id, A);
    await end(id);
    expect(await v.awardsNow(a)).toMatchObject({ state: 'closed', winners: [titleOf(B)], voted: true });
    expect(await v.awardsDesk()).toMatchObject({ voted: 6, winners: [titleOf(B)] });
  });

  it('his vote goes with his account', async () => {
    const admin = await man(), a = await man(), id = await open(admin);
    await v.castVote(a, id, A);
    const rights = await import('../../src/lib/server/rights');
    const mine = (await rights.exportData(a) as unknown as { courseVotes: { course: string; votedAt: string }[] }).courseVotes; // s23: it is in what he downloads
    expect(mine.map((x) => x.course)).toEqual([titleOf(A)]);
    expect((await rights.exportData(admin) as unknown as { courseVotes: unknown[] }).courseVotes).toEqual([]);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [a]);
    expect((await owner.query('SELECT 1 FROM operational.course_votes WHERE period_id = $1', [id])).rowCount).toBe(0);
  });
});
