import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import { startOf } from '../../src/lib/server/crew-linkups';

/**
 * F446 (N12, N89), Tier 1: men who have never met plan to meet. A person reads each link-up before the crew sees it, the heavy-words
 * check runs on it like on any message, who is coming is never shown to anybody, its words can't change after a person read them,
 * and however it ends, the men who said they were coming are told once.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 crew-linkups SKIPPED: database not configured.');
/** a South African wall-clock time so many hours from now, as his page sends it */
const inHours = (h: number) => new Date(Date.now() + (h + 2) * 3_600_000).toISOString().slice(0, 16);

describe('the day and time, without a database', () => {
  const now = new Date('2027-01-05T10:00:00+02:00');
  it('reads what he typed as South African time, at least a day and at most 60 days ahead', () => {
    expect(startOf('2027-01-06T10:00', now)).toEqual(new Date('2027-01-06T08:00:00Z'));
    expect(startOf('2027-01-06T09:59', now)).toBe('too_soon'); expect(startOf('2026-12-01T10:00', now)).toBe('too_soon');
    expect(startOf('2027-03-06T10:00', now)).toBeInstanceOf(Date); expect(startOf('2027-03-06T10:01', now)).toBe('too_far');
    for (const bad of ['', 'Saturday', '2027-02-30T10:00', '2027-01-07T25:00', '2027-01-07T10:00Z']) expect(startOf(bad, now), bad).toBe('bad_time');
  });
});

describe.skipIf(!HAVE_DB)('crew link-ups (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), crews: typeof import('../../src/lib/server/crews'), L: typeof import('../../src/lib/server/crew-linkups');
  let holds: typeof import('../../src/lib/server/post-holds'), one: typeof import('../../src/lib/server/one-post'), rights: typeof import('../../src/lib/server/rights');
  let owner: pg.Client, mod: { accountId: string; role: string };
  type Man = { handle: string; accountId: string };
  beforeAll(async () => {
    [id, crews, L, holds, one, rights] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/crews'), import('../../src/lib/server/crew-linkups'),
      import('../../src/lib/server/post-holds'), import('../../src/lib/server/one-post'), import('../../src/lib/server/rights')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    mod = { accountId: (await owner.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0].id, role: 'moderator' };
    return async () => { await owner.end(); };
  });
  const man = async (crisis = false): Promise<Man> => {
    const handle = 'lu_' + randomBytes(4).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, crisis, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { handle, accountId: r.accountId };
  };
  const crewOf = async (men: Man[]) => {
    const r = await crews.requestCrew(men[0].accountId, { theme: 'fatherhood', language: 'Afrikaans', time: 'Sunday afternoons (16:00)', province: null, name: 'Lu ' + randomBytes(3).toString('hex') });
    if (!r.ok) throw new Error(r.reason);
    await crews.decideCrew(mod, r.id, { yes: true, reason: '' });
    for (const m of men.slice(1)) expect(await crews.joinCrew(m.accountId, r.id)).toEqual({ ok: true });
    return r.id;
  };
  const suggest = (m: Man, crew: string, over: Partial<{ at: string; where: string; note: string; clientRef: string }> = {}) => L.suggestLinkUp(m.accountId, crew, { at: inHours(48), where: 'The library steps, Mthatha', note: '', clientRef: randomUUID(), ...over });
  const ok = async (m: Man, crew: string, over = {}) => { const r = await suggest(m, crew, over); if (!r.ok) throw new Error(r.reason); return r.id; };
  const decide = async (post: string, yes = true) => {
    const h = (await holds.heldPosts(mod)).items.find((x) => x.postId === post)!;
    expect(h.kind).toBe('linkup');
    expect(await holds.decideHeld(mod, h.id, yes ? 'approved' : 'removed', h.seen, { rule: 'other', toHim: 'Not a public place.' })).toEqual({ ok: true });
  };
  const sees = async (m: Man, post: string) => (await L.linkUps(m.accountId)).find((x) => x.id === post);
  const offLines = async (m: Man) => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND why = 'linkup_off'`, [m.accountId])).rows.map((r) => r.text as string);

  it('nobody in the crew sees it, on the board or in the chat, until a moderator let it through', async () => {
    const [a, b, out] = [await man(), await man(), await man()], crew = await crewOf([a, b]), p = await ok(a, crew, { note: 'Bring a ball.' });
    expect(await sees(a, p)).toMatchObject({ mine: true, waiting: true, where: 'The library steps, Mthatha', note: 'Bring a ball.', total: 0 });
    expect(await sees(b, p)).toBeUndefined(); expect(await one.onePost(b.accountId, p)).toBeNull();
    expect((await crews.crewPage(b.accountId, crew))!.messages).toEqual([]);
    expect(await L.setComingTo(b.accountId, p, true)).toBe(false);
    await decide(p);
    expect(await sees(b, p)).toMatchObject({ mine: false, waiting: false, handle: a.handle, total: null, coming: false });
    expect((await crews.crewPage(b.accountId, crew))!.messages[0].body).toContain('Where: The library steps');
    expect(await sees(out, p)).toBeUndefined(); expect(await L.setComingTo(out.accountId, p, true)).toBe(false); // not in the crew
    expect(await suggest(out, crew)).toEqual({ ok: false, reason: 'not_found' });
  });

  it('"I\'m coming" is his own mark: the man who suggested it gets a number, everybody else nothing, and he can take it back', async () => {
    const [a, b, c] = [await man(), await man(), await man()], crew = await crewOf([a, b, c]), p = await ok(a, crew);
    await decide(p);
    expect(await L.setComingTo(b.accountId, p, true)).toBe(true); expect(await L.setComingTo(b.accountId, p, true)).toBe(true);
    expect(await L.setComingTo(a.accountId, p, true)).toBe(false); // his own
    expect(await sees(b, p)).toMatchObject({ coming: true, total: null }); expect(await sees(c, p)).toMatchObject({ coming: false, total: null });
    const his = (await sees(a, p))!; expect(his.total).toBe(1); expect(JSON.stringify(his)).not.toContain(b.handle);
    expect((await rights.exportData(b.accountId) as { crews: { linkUpsComing: unknown[] } }).crews.linkUpsComing).toMatchObject([{ crewId: crew }]);
    expect((await rights.exportData(a.accountId) as { crews: { linkUpsSuggested: unknown[] } }).crews.linkUpsSuggested).toMatchObject([{ postId: p }]);
    expect(await L.setComingTo(b.accountId, p, false)).toBe(true); expect((await sees(a, p))!.total).toBe(0);
  });

  it('its words can\'t change after a person read them, while it waits or later', async () => {
    const [a, b] = [await man(), await man()], crew = await crewOf([a, b]), p = await ok(a, crew);
    expect((await holds.myHeld(a.accountId))[0]).toMatchObject({ postId: p, kind: 'linkup', canEdit: false });
    expect(await one.editPost(a.accountId, p, 'Come to my house')).toEqual({ ok: false, reason: 'window_closed' });
    await decide(p);
    expect((await one.onePost(a.accountId, p))!.own!.canEdit).toBe(false);
    expect(await one.editPost(a.accountId, p, 'Come to my house')).toEqual({ ok: false, reason: 'window_closed' });
  });

  it('the heavy-words check runs on it as on any message, and it waits for a person either way', async () => {
    const { default: lex } = await import('../../config/lexicon.v2.json'); const { presort } = await import('../../src/lib/server/posts');
    const words = JSON.stringify(lex).match(/"([a-z][a-z' ]{8,60})"/g)!.map((w) => w.slice(1, -1)).find((w) => presort(w).categories.length > 0)!;
    const [a, b] = [await man(true), await man()], crew = await crewOf([a, b]), p = await ok(a, crew, { note: words });
    const clinical = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL }); await clinical.connect();
    try { expect((await clinical.query(`SELECT queue FROM clinical.review_items WHERE post_ref = $1`, [p])).rows).toEqual([{ queue: 'distress' }]); } finally { await clinical.end(); }
    expect(await sees(b, p)).toBeUndefined();
  });

  it('at most two to come for one man in one crew; the same one sent twice is one; one a moderator refused makes room', async () => {
    const [a, b] = [await man(), await man()], crew = await crewOf([a, b]), clientRef = randomUUID(), p = await ok(a, crew, { clientRef });
    const q = await ok(a, crew, { at: inHours(72) });
    expect(await suggest(a, crew, { clientRef })).toEqual({ ok: true, id: p });
    expect(await suggest(a, crew)).toEqual({ ok: false, reason: 'too_many_linkups' });
    expect(await suggest(b, crew)).toMatchObject({ ok: true });
    await decide(q, false); expect(await sees(a, q)).toBeUndefined();
    expect(await suggest(a, crew)).toMatchObject({ ok: true });
    expect(await suggest(a, crew, { at: inHours(2) })).toEqual({ ok: false, reason: 'too_soon' });
  });

  it('taken off, the men who were coming are told at once and once; his words are gone; nobody else can take it off', async () => {
    const [a, b, c] = [await man(), await man(), await man()], crew = await crewOf([a, b, c]), p = await ok(a, crew);
    await decide(p); await L.setComingTo(b.accountId, p, true);
    expect(await L.takeOff(b.accountId, p)).toBe(false); expect(await L.takeOff(a.accountId, p)).toBe(true);
    expect(await offLines(b)).toEqual([expect.stringMatching(/^The link-up on \w+,? \d+ \w+.* is off\.$/)]); expect(await offLines(c)).toEqual([]);
    expect(await L.tellOff(p)).toBe(0); expect(await offLines(b)).toHaveLength(1); expect(await L.takeOff(a.accountId, p)).toBe(false);
    expect((await owner.query(`SELECT body FROM operational.posts WHERE id = $1`, [p])).rows[0].body).not.toContain('library');
  });

  it('he deletes the message, leaves the crew, is leaving MCSA, or a moderator removes it: the sweep tells the men; one that only waits is left alone', async () => {
    const end: Record<string, (a: Man, crew: string, p: string) => Promise<unknown>> = {
      deleted: (a, _c, p) => one.deletePost(a.accountId, p),
      left: (a, crew) => crews.leaveCrew(a.accountId, crew),
      leaving: (a) => owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [a.accountId]),
      removed: (_a, _c, p) => owner.query(`UPDATE operational.posts SET hidden = true WHERE id = $1`, [p])
    };
    for (const [how, act] of Object.entries(end)) {
      const [a, b, c] = [await man(), await man(), await man()], crew = await crewOf([a, b, c]), p = await ok(a, crew);
      await decide(p); await L.setComingTo(b.accountId, p, true);
      expect(await L.tellOff(p), how).toBe(0); // still on
      await act(a, crew, p);
      expect(await sees(b, p), how).toBeUndefined();
      await L.tellOff(); expect(await offLines(b), how).toHaveLength(1);
    }
    const a = await man(), b = await man(), crew = await crewOf([a, b]), p = await ok(a, crew);
    await L.tellOff(); expect(await sees(a, p)).toMatchObject({ waiting: true });
  });

  it('F497: he asks to delete, then keeps his account: he is told how many went off, never one he took down himself or left behind, and none comes back by itself', async () => {
    const [a, b] = [await man(), await man()], crew = await crewOf([a, b]), other = await crewOf([await man(), a]), [p, own] = [await ok(a, crew), await ok(a, crew, { at: inHours(72) })], left = await ok(a, other);
    for (const x of [p, own, left]) await decide(x); await L.setComingTo(b.accountId, p, true);
    await L.takeOff(a.accountId, own); await crews.leaveCrew(a.accountId, other); await L.tellOff(); expect(await L.linkupsOff(a.accountId)).toBe(0);
    await rights.requestDeletion(a.accountId); await L.tellOff(); expect(await offLines(b)).toHaveLength(1);
    expect(await rights.cancelDeletion(a.accountId)).toBe(true); expect(await L.linkupsOff(a.accountId)).toBe(1); expect(await L.linkupsOff(b.accountId)).toBe(0); expect(await sees(b, p)).toBeUndefined();
  });

  it('a man he blocked neither sees it nor counts it; the day after, who was coming is forgotten', async () => {
    const [a, b, c] = [await man(), await man(), await man()], crew = await crewOf([a, b, c]), p = await ok(a, crew);
    await decide(p); await L.setComingTo(c.accountId, p, true);
    await owner.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [b.accountId, a.accountId]);
    expect(await sees(b, p)).toBeUndefined(); expect(await sees(c, p)).toBeTruthy();
    const left = async () => (await owner.query(`SELECT count(*)::int AS n FROM operational.crew_linkup_coming WHERE post_id = $1`, [p])).rows[0].n;
    await owner.query(`UPDATE operational.crew_linkups SET starts_at = now() - interval '23 hours' WHERE post_id = $1`, [p]); await L.forgetComing(); expect(await left()).toBe(1);
    expect(await sees(c, p)).toBeUndefined();
    await owner.query(`UPDATE operational.crew_linkups SET starts_at = now() - interval '25 hours' WHERE post_id = $1`, [p]); await L.forgetComing(); expect(await left()).toBe(0);
  });

  it('F457: one a moderator removed and a second look put back is on the crew\'s board again, unless its day is over or the man left', async () => {
    const reports = await import('../../src/lib/server/reports'), { getPool } = await import('../../src/lib/server/db');
    const back = async (p: string) => { const c = await getPool('operational').connect(); try { await reports.restoreAfterSecondLook(c, 'post', p); } finally { c.release(); } };
    const gone = async (p: string) => { await owner.query(`UPDATE operational.posts SET hidden = true WHERE id = $1`, [p]); expect(await L.tellOff(p)).toBe(1); };
    const [a, b] = [await man(), await man()], crew = await crewOf([a, b]), p = await ok(a, crew), q = await ok(a, crew, { at: inHours(72) });
    await decide(p); await decide(q); await L.setComingTo(b.accountId, p, true);
    await gone(p); expect(await sees(b, p)).toBeUndefined();
    await back(p); expect(await sees(b, p)).toMatchObject({ coming: false, waiting: false }); // he was told it is off, so he says again whether he comes
    expect(await L.setComingTo(b.accountId, p, true)).toBe(true); expect(await L.tellOff(p)).toBe(0);
    await gone(p); expect(await offLines(b)).toHaveLength(2); // off again is news again
    await owner.query(`UPDATE operational.crew_linkups SET starts_at = now() - interval '1 hour' WHERE post_id = $1`, [p]); await back(p); expect(await sees(b, p)).toBeUndefined();
    await gone(q); await crews.leaveCrew(a.accountId, crew); await back(q); expect(await sees(b, q)).toBeUndefined();
  });

  it('F463: the men who were told it is off hear once that it is on again; not one who left the crew, and not one who said again that he comes', async () => {
    const reports = await import('../../src/lib/server/reports'), { getPool } = await import('../../src/lib/server/db');
    const onLines = async (m: Man) => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND why = 'linkup_on'`, [m.accountId])).rows.map((r) => r.text as string);
    const [a, b, c, d, e] = [await man(), await man(), await man(), await man(), await man()], crew = await crewOf([a, b, c, d, e]), p = await ok(a, crew); await decide(p);
    for (const m of [b, c, d]) expect(await L.setComingTo(m.accountId, p, true)).toBe(true);
    await owner.query(`UPDATE operational.posts SET hidden = true WHERE id = $1`, [p]); expect(await L.tellOff(p)).toBe(1); await L.tellOn(); expect(await onLines(b)).toEqual([]);
    const pg_ = await getPool('operational').connect(); try { await reports.restoreAfterSecondLook(pg_, 'post', p); } finally { pg_.release(); }
    expect(await sees(a, p)).toMatchObject({ total: 0 }); // nobody is counted until he says it again
    await crews.leaveCrew(c.accountId, crew); expect(await L.setComingTo(d.accountId, p, true)).toBe(true); expect(await sees(a, p)).toMatchObject({ total: 1 });
    await Promise.all([L.tellOn(), L.tellOn()]); await L.tellOn();
    expect((await onLines(b)).map((t) => /^The link-up on .+ is on after all\. Say again if you are coming\.$/.test(t))).toEqual([true]);
    for (const m of [a, c, d, e]) expect(await onLines(m)).toEqual([]);
  });
});
