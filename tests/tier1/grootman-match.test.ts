import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { startsWithAtMost as CEILING } from '../../config/grootman.v0.json';

/** F149 (A25, GM-10, GM-40 to GM-42) — asking for a grootman, a suggestion by a person, two yeses. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-match SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a man asks for a grootman', () => {
  let id: typeof import('../../src/lib/server/identity'), x: typeof import('../../src/lib/server/grootman-match'), n: typeof import('../../src/lib/server/notifications');
  let gm: typeof import('../../src/lib/server/grootman'), br: typeof import('../../src/lib/server/grootman-break'), rights: typeof import('../../src/lib/server/rights'), log: typeof import('../../src/lib/server/access-log'), pd: typeof import('../../src/lib/server/profile-details');
  let op: pg.Pool;
  type Man = { id: string; handle: string };
  const join = async (): Promise<Man> => {
    const handle = 'M_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pair = (m: Man, g: Man, status = 'active') => op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source, status) VALUES ($1, $2, 'test', $3)`, [m.id, g.id, status]);
  /** a man who has walked with someone before, with `men` walking with him now */
  const grootman = async (men = 0): Promise<Man> => { const g = await join(); await pair(await join(), g, 'ended'); for (let i = 0; i < men; i++) await pair(await join(), g); return g; };
  const heard = async (who: Man, why: string) => (await n.listNotifications(who.id)).filter((k) => k.why === why).length;
  let admin: Man;
  const seen = async (m: Man) => (await x.waitingMen({ accountId: admin.id, role: 'admin' })).find((w) => w.handle === m.handle);
  const offer = async (m: Man, g: Man) => x.suggest(admin.id, (await seen(m))!.askId, g.handle);
  const theirs = async (g: Man) => (await x.myOffers(g.id))[0]?.id;
  beforeAll(async () => {
    [id, x, n, gm, br, rights, log, pd] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/grootman-match'), import('../../src/lib/server/notifications'), import('../../src/lib/server/grootman'), import('../../src/lib/server/grootman-break'), import('../../src/lib/server/rights'), import('../../src/lib/server/access-log'), import('../../src/lib/server/profile-details')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    admin = await join();
    return async () => { await op.end(); };
  });

  it('he asks once however often he taps; both yeses make the pair, in either order, and one yes alone does not', async () => {
    const [m, g] = [await join(), await grootman()];
    await Promise.all([1, 2, 3].map(() => x.askForGrootman(m.id, 'isiZulu')));
    expect((await op.query('SELECT 1 FROM operational.grootman_asks WHERE member_id = $1', [m.id])).rowCount).toBe(1);
    expect(await x.myAsk(m.id)).toMatchObject({ language: 'isiZulu', offer: null });
    expect(await offer(m, g)).toBe(true);
    expect(await x.answerMatch({ grootman: g.id, matchId: (await theirs(g))! }, true)).toBe('waiting');
    expect(await gm.myGrootman(m.id)).toBeNull();
    expect(await x.answerMatch({ member: m.id }, true)).toBe('paired');
    expect((await gm.myGrootman(m.id))?.handle).toBe(g.handle);
    expect((await gm.myMen(g.id)).map((k) => k.handle)).toEqual([m.handle]);
    expect(await x.myAsk(m.id)).toBeNull();
    expect(await x.answerMatch({ member: m.id }, true)).toBe('gone');
    await expect.poll(async () => [await heard(m, 'grootOffer'), await heard(g, 'grootOfferHis'), await heard(m, 'grootPaired'), await heard(g, 'grootPairedHis')]).toEqual([1, 1, 1, 1]);
    // the other order
    const m2 = await join(); await x.askForGrootman(m2.id, null); await offer(m2, g);
    expect(await x.answerMatch({ member: m2.id }, true)).toBe('waiting');
    expect(await x.answerMatch({ grootman: g.id, matchId: (await theirs(g))! }, true)).toBe('paired');
  });

  it('only the two men asked can answer', async () => {
    const [m, g, other] = [await join(), await grootman(), await grootman()];
    await x.askForGrootman(m.id, null); await offer(m, g);
    const match = (await theirs(g))!;
    expect(await x.answerMatch({ grootman: other.id, matchId: match }, true)).toBe('gone');
    expect(await x.answerMatch({ grootman: m.id, matchId: match }, true)).toBe('gone'); // the man can't say yes for him
    expect(await x.answerMatch({ member: other.id }, true)).toBe('gone');
    expect(await x.myOffers(other.id)).toEqual([]);
    expect(await gm.myGrootman(m.id)).toBeNull();
  });

  it('a no, from either side: he goes on waiting, the other is told only that, and the same man is not suggested again', async () => {
    const [m, g, g2] = [await join(), await grootman(), await grootman()];
    await x.askForGrootman(m.id, null); await offer(m, g);
    const before = (await x.myAsk(m.id))!.at;
    expect(await x.answerMatch({ grootman: g.id, matchId: (await theirs(g))! }, false)).toBe('no');
    await expect.poll(() => heard(m, 'grootStillLooking')).toBe(1);
    expect(await x.myAsk(m.id)).toMatchObject({ at: before, offer: null }); // his place in the line is kept
    expect((await seen(m))!.free.map((f) => f.handle)).not.toContain(g.handle);
    expect(await offer(m, g)).toBe(false);
    expect(await offer(m, g2)).toBe(true);
    expect(await x.answerMatch({ grootman: g2.id, matchId: (await theirs(g2))! }, true)).toBe('waiting');
    expect(await x.answerMatch({ member: m.id }, false)).toBe('no');
    await expect.poll(() => heard(g2, 'grootNoMatch')).toBe(1);
    expect(JSON.stringify((await op.query('SELECT x.* FROM operational.grootman_matches x JOIN operational.grootman_asks k ON k.id = x.ask_id WHERE k.member_id = $1', [m.id])).rows)).not.toMatch(/reason|said_no/);
  });

  it('asking for another ends the pairing at once; the old grootman hears that it ended, and loses sight of what was shared', async () => {
    const [m, g] = [await join(), await grootman()];
    await pair(m, g);
    await gm.shareGoal(m.id, { title: 'Walk daily', step: 'before work', daysShowedUp: 1, consented: true });
    expect(await gm.sharedForGrootman(g.id)).toHaveLength(1);
    await x.askForGrootman(m.id, null);
    expect(await gm.myGrootman(m.id)).toBeNull();
    expect(await gm.sharedForGrootman(g.id)).toEqual([]);
    await expect.poll(() => heard(g, 'grootEnded')).toBe(1);
    expect((await seen(m))!.free.map((f) => f.handle)).not.toContain(g.handle); // never the man he just left
    // F365 (GM-32): the notice opens the page about that pairing; only the grootman it is about can read it, and no reason exists to show
    const { listNotifications } = await import('../../src/lib/server/notifications'), href = (await listNotifications(g.id)).find((n) => n.why === 'grootEnded')!.href!, pairId = href.split('/').pop()!, stranger = await grootman();
    expect(href).toBe(`/grootman/ended/${pairId}`); expect(await gm.endedPair(g.id, pairId)).toEqual({ handle: m.handle, again: false, men: 0 });
    for (const who of [m.id, stranger.id]) expect(await gm.endedPair(who, pairId)).toBeNull(); expect(await gm.endedPair(g.id, 'nonsense')).toBeNull();
  });

  it('three places: walking with, and asked about, both count; two admins at once cannot overfill him', async () => {
    const g = await grootman(CEILING - 1), men = [await join(), await join()];
    for (const m of men) await x.askForGrootman(m.id, null);
    const asks = await Promise.all(men.map(async (m) => (await seen(m))!.askId));
    const done = await Promise.all(asks.map((a) => x.suggest(admin.id, a, g.handle)));
    expect(done.filter(Boolean)).toHaveLength(1);
    const left = men[done.indexOf(false)];
    expect((await seen(left))!.free.map((f) => f.handle)).not.toContain(g.handle);
  });

  it('never suggested: a man on a break, a man he blocked or who blocked him, himself, one who never walked with anyone, one leaving', async () => {
    const m = await grootman(), [away, blocked, blocker, leaving, fine] = [await grootman(1), await grootman(), await grootman(), await grootman(), await grootman()], never = await join();
    await br.takeBreak(away.id, null);
    await op.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2), ($3, $1)', [m.id, blocked.id, blocker.id]);
    await op.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [leaving.id]);
    await x.askForGrootman(m.id, null);
    const names = (await seen(m))!.free.map((f) => f.handle);
    expect(names).toContain(fine.handle);
    for (const g of [away, blocked, blocker, m, never, leaving]) { expect(names, g.handle).not.toContain(g.handle); expect(await offer(m, g), g.handle).toBe(false); }
    // a block made while they decide hides it from both, and no yes can pair them
    await offer(m, fine); const match = (await theirs(fine))!;
    await op.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [fine.id, m.id]);
    expect((await x.myAsk(m.id))!.offer).toBeNull();
    expect(await x.myOffers(fine.id)).toEqual([]);
    expect(await x.answerMatch({ member: m.id }, true)).toBe('gone');
    expect(await x.answerMatch({ grootman: fine.id, matchId: match }, true)).toBe('gone');
  });

  it('the ones who speak his language come first, shown as a fact, not a score; an unanswered suggestion can be taken back', async () => {
    const [m, plain, speaks] = [await join(), await grootman(), await grootman(1)];
    await pd.saveDetails(speaks.id, { province: 'Gauteng', languages: ['isiZulu'] });
    await x.askForGrootman(m.id, 'isiZulu');
    const free = (await seen(m))!.free;
    expect(free.findIndex((f) => f.handle === speaks.handle)).toBeLessThan(free.findIndex((f) => f.handle === plain.handle));
    expect(free.find((f) => f.handle === speaks.handle)).toMatchObject({ speaksIt: true, province: 'Gauteng', places: `1 of ${CEILING}` });
    const askId = (await seen(m))!.askId;
    await x.suggest(admin.id, askId, plain.handle);
    expect((await seen(m))!.offer).toMatchObject({ handle: plain.handle });
    expect(await x.withdraw(admin.id, askId)).toBe(true);
    expect(await x.withdraw(admin.id, askId)).toBe(false);
    expect((await x.myAsk(m.id))!.offer).toBeNull();
  });

  it('he can take his ask back, and the open question goes with it', async () => {
    const [m, g] = [await join(), await grootman()];
    await x.askForGrootman(m.id, null); await offer(m, g);
    expect(await x.takeBackAsk(m.id)).toBe(true);
    expect(await x.takeBackAsk(m.id)).toBe(false);
    expect(await x.myOffers(g.id)).toEqual([]);
    expect(await seen(m)).toBeUndefined();
  });

  it('both men can see that an admin looked; the asks and answers are in each man\'s copy; all of it goes with his account', async () => {
    const [m, g] = [await join(), await grootman()];
    await x.askForGrootman(m.id, 'isiXhosa'); await offer(m, g);
    for (const who of [m, g]) expect((await log.accessLogFor(who.id)).map((k) => k.purpose)).toContain('saw that you asked for a grootman, or could be one, to match two men');
    type Copy = { grootman: { asks: { asks: { language: string }[]; offers: { with: string; what: string }[] } } };
    expect((await rights.exportData(m.id) as unknown as Copy).grootman.asks).toMatchObject({ asks: [{ language: 'isiXhosa' }], offers: [{ with: g.handle, what: 'he could walk with you' }] });
    expect((await rights.exportData(g.id) as unknown as Copy).grootman.asks).toMatchObject({ asks: [], offers: [{ with: m.handle, what: 'you could walk with him' }] });
    await op.query('DELETE FROM operational.accounts WHERE id = $1', [m.id]);
    expect((await op.query('SELECT 1 FROM operational.grootman_asks WHERE member_id = $1', [m.id])).rowCount).toBe(0);
    expect(await x.myOffers(g.id)).toEqual([]);
  });
});
