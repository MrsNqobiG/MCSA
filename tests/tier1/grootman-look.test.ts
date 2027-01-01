import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F434 (GM-33, GM-44) — one second look at a grootman role that a person ended, answered by somebody else. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-look SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a second look at a grootman role', () => {
  let id: typeof import('../../src/lib/server/identity'), L: typeof import('../../src/lib/server/grootman-look'), sb: typeof import('../../src/lib/server/grootman-step-back'), rep: typeof import('../../src/lib/server/reports');
  let n: typeof import('../../src/lib/server/notifications'), rights: typeof import('../../src/lib/server/rights'), log: typeof import('../../src/lib/server/access-log');
  let op: pg.Pool;
  type Man = { id: string; handle: string };
  const join = async (): Promise<Man> => {
    const handle = 'L_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const admin = async () => { const s = await join(); await op.query(`UPDATE operational.accounts SET role = 'admin' WHERE id = $1`, [s.id]); return { accountId: s.id, role: 'admin' }; };
  /** a man whose role `by` ended, after a report by one of his men */
  const ended = async (by: { accountId: string }, note = 'synthetic note') => {
    const [man, g] = [await join(), await join()];
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [man.id, g.id]);
    await rep.fileReport(man.id, { kind: 'member', ref: g.handle });
    expect(await sb.endRole(by, g.handle, note)).toBe(true);
    return { man, g };
  };
  const heard = async (who: string, why: string) => (await n.listNotifications(who)).filter((k) => k.why === why).length;
  beforeAll(async () => {
    [id, L, sb, rep, n, rights, log] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/grootman-look'), import('../../src/lib/server/grootman-step-back'), import('../../src/lib/server/reports'),
      import('../../src/lib/server/notifications'), import('../../src/lib/server/rights'), import('../../src/lib/server/access-log')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('he reads why and asks once, also when he taps three times at once; every other admin is told, the one who ended it is not', async () => {
    const [a, b] = [await admin(), await admin()], { g } = await ended(a);
    expect(await L.myLook(g.id)).toMatchObject({ ended: { note: 'synthetic note' }, look: null });
    expect(await L.askLook(g.id, '  ')).toBe(false); expect(await L.askLook(g.id, 'x'.repeat(L.LOOK_MOST + 1))).toBe(false);
    expect((await Promise.all([1, 2, 3].map(() => L.askLook(g.id, 'synthetic: it was not so')))).sort()).toEqual([false, false, true]);
    expect((await L.myLook(g.id)).look).toMatchObject({ said: 'synthetic: it was not so', answer: null });
    await expect.poll(() => heard(b.accountId, 'grootLookAsked')).toBe(1); expect(await heard(a.accountId, 'grootLookAsked')).toBe(0);
    expect((await n.listNotifications(b.accountId)).find((k) => k.why === 'grootLookAsked')).toMatchObject({ href: '/admin/grootmen' });
  });

  it('a man whose role nobody ended has nothing to ask: not one who never walked, and not one who stepped back himself', async () => {
    const [man, g] = [await join(), await join()];
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [man.id, g.id]);
    expect(await L.askLook(g.id, 'x')).toBe(false); await sb.stepBack(g.id); expect(await L.askLook(g.id, 'x')).toBe(false);
    expect(await L.myLook(g.id)).toEqual({ ended: null, look: null }); expect(await L.askLook(man.id, 'x')).toBe(false);
  });

  it('only an admin who did not end it can answer, only once, and "stays" leaves the role ended; he is told and reads the reason', async () => {
    const [a, b] = [await admin(), await admin()], { man, g } = await ended(a); await L.askLook(g.id, 'synthetic words');
    const mine = (await L.looksAsked(b, [g.handle]))[g.handle]; expect(mine).toMatchObject({ said: 'synthetic words', canAnswer: true, answer: null }); expect((await L.looksAsked(a, [g.handle]))[g.handle].canAnswer).toBe(false);
    expect((await log.accessLogFor(g.id)).map((k) => k.purpose).join(' ')).toContain('for your second look');
    const waits = await L.grootLooksWaiting(); expect(waits).toBeGreaterThan(0);
    expect(await L.answerLook(a, mine.id, 'changes', 'why')).toBe(false); expect(await L.answerLook({ accountId: man.id }, mine.id, 'changes', 'why')).toBe(false); expect(await L.answerLook({ accountId: g.id }, mine.id, 'changes', 'why')).toBe(false);
    expect(await L.answerLook(b, mine.id, 'stays', ' ')).toBe(false);
    // even an admin who is the man himself
    await op.query(`UPDATE operational.accounts SET role = 'admin' WHERE id = $1`, [g.id]); expect(await L.answerLook({ accountId: g.id }, mine.id, 'changes', 'why')).toBe(false); await op.query(`UPDATE operational.accounts SET role = 'member' WHERE id = $1`, [g.id]);
    const c = await admin();
    expect((await Promise.all([L.answerLook(b, mine.id, 'stays', 'synthetic reason'), L.answerLook(c, mine.id, 'stays', 'synthetic reason')])).sort()).toEqual([false, true]);
    expect(await L.grootLooksWaiting()).toBe(waits - 1);
    expect(await L.myLook(g.id)).toMatchObject({ ended: { note: 'synthetic note' }, look: { answer: { outcome: 'stays', reason: 'synthetic reason' } } });
    expect(await sb.steppingBack(g.id)).toMatchObject({ ended: true }); expect(await L.askLook(g.id, 'again')).toBe(false);
    await expect.poll(() => heard(g.id, 'grootLookAnswered')).toBe(1);
    expect((await n.listNotifications(g.id)).find((k) => k.why === 'grootLookAnswered')).toMatchObject({ href: '/grootman/second-look' });
  });

  it('"changes" gives the role back at once, with nobody, and he can still read the answer; ended again later, he may ask again', async () => {
    const [a, b] = [await admin(), await admin()], { man, g } = await ended(a); await L.askLook(g.id, 'first words');
    expect(await L.answerLook(b, (await L.looksAsked(b, [g.handle]))[g.handle].id, 'changes', 'synthetic: we were wrong')).toBe(true);
    expect(await sb.steppingBack(g.id)).toBeNull(); expect((await op.query(`SELECT 1 FROM operational.mentorship WHERE grootman_id = $1 AND status = 'active'`, [g.id])).rowCount).toBe(0);
    expect(await L.myLook(g.id)).toMatchObject({ ended: null, look: { answer: { outcome: 'changes', reason: 'synthetic: we were wrong' } } });
    expect(await sb.endRole(b, g.handle, 'a second time')).toBe(true); // the man's report is still open
    expect(await L.myLook(g.id)).toMatchObject({ ended: { note: 'a second time' }, look: null });
    expect(await L.askLook(g.id, 'second words')).toBe(true); expect((await L.looksAsked(a, [g.handle]))[g.handle]).toMatchObject({ said: 'second words', canAnswer: true });
    expect((await rights.exportData(g.id) as unknown as { grootman: { secondLooks: { youWrote: string }[] } }).grootman.secondLooks.map((x) => x.youWrote)).toEqual(['first words', 'second words']);
    expect(JSON.stringify(await rights.exportData(man.id))).not.toMatch(/first words|second words/);
  });

  it('given back without an answer, nothing waits any more; an answer and a "give it back" at the same moment do it once', async () => {
    const [a, b] = [await admin(), await admin()], one = (await ended(a)).g; await L.askLook(one.id, 'x'); const w = await L.grootLooksWaiting();
    expect(await sb.giveRoleBack(a, one.handle)).toBe(true); expect(await L.grootLooksWaiting()).toBe(w - 1); expect(await L.myLook(one.id)).toEqual({ ended: null, look: null });
    const two = (await ended(a)).g; await L.askLook(two.id, 'x'); const look = (await L.looksAsked(b, [two.handle]))[two.handle].id;
    expect((await Promise.all([L.answerLook(b, look, 'stays', 'why'), sb.giveRoleBack(a, two.handle)])).some(Boolean)).toBe(true);
    expect(await sb.steppingBack(two.id)).toBeNull();
  });

  it('F510: a man who waits for a second look is on the first page however many roles ended after his', async () => {
    const [a, b] = [await admin(), await admin()], { g } = await ended(a); await L.askLook(g.id, 'synthetic words');
    // long ago: every role that ended since is newer than his
    await op.query(`WITH s AS (UPDATE operational.grootman_step_backs SET ended_at = '2001-01-01' WHERE grootman_id = $1) UPDATE operational.grootman_looks SET ended_at = '2001-01-01' WHERE grootman_id = $1`, [g.id]);
    const later = (await ended(a)).g; // nobody asked about this one
    const all = (await sb.endedRoles(b, 10_000)).map((e) => e.grootman); expect(all.indexOf(g.handle)).toBeGreaterThan(-1); expect(all.indexOf(g.handle)).toBeLessThan(all.indexOf(later.handle));
    expect(await L.answerLook(b, (await L.looksAsked(b, [g.handle]))[g.handle].id, 'stays', 'why')).toBe(true);
    const after = (await sb.endedRoles(b, 10_000)).map((e) => e.grootman); expect(after.indexOf(g.handle)).toBeGreaterThan(after.indexOf(later.handle));
  });

  it('his words and the reason are encrypted and never in the audit log, and go with his account', async () => {
    const [a, b] = [await admin(), await admin()], { g } = await ended(a), [w, r] = [0, 1].map(() => 'synthetic ' + randomBytes(5).toString('hex'));
    await L.askLook(g.id, w); await L.answerLook(b, (await L.looksAsked(b, [g.handle]))[g.handle].id, 'stays', r);
    const row = (await op.query('SELECT * FROM operational.grootman_looks WHERE grootman_id = $1', [g.id])).rows[0]; expect(row.words_enc.toString('latin1') + row.reason_enc.toString('latin1')).not.toMatch(/synthetic/);
    const chain = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    const l = (await chain.query(`SELECT event_type, meta::text AS meta FROM audit.log WHERE actor = ANY($1) AND event_type LIKE 'grootman.look%'`, [[g.id, b.accountId]])).rows; await chain.end();
    expect(l.map((x) => x.event_type).sort()).toEqual(['grootman.look_answered', 'grootman.look_asked']); for (const x of l) { expect(x.meta).not.toContain(w); expect(x.meta).not.toContain(r); }
    await op.query('DELETE FROM operational.accounts WHERE id = $1', [g.id]); expect((await op.query('SELECT 1 FROM operational.grootman_looks WHERE grootman_id = $1', [g.id])).rowCount).toBe(0);
  });
});
