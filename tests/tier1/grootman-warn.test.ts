import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F438 (GM-44, GM-33) — a warning to a grootman after a report, and one second look answered by somebody else. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-warn SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a warning to a grootman', () => {
  let id: typeof import('../../src/lib/server/identity'), W: typeof import('../../src/lib/server/grootman-warn'), rep: typeof import('../../src/lib/server/reports'), gp: typeof import('../../src/lib/server/grootman-pause');
  let n: typeof import('../../src/lib/server/notifications'), rights: typeof import('../../src/lib/server/rights'), log: typeof import('../../src/lib/server/access-log');
  let op: pg.Pool;
  type Man = { id: string; handle: string };
  const join = async (): Promise<Man> => {
    const handle = 'N_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const staff = async (role = 'admin') => { const s = await join(); await op.query('UPDATE operational.accounts SET role = $2 WHERE id = $1', [s.id, role]); return { accountId: s.id, role }; };
  const reported = async () => {
    const [man, g] = [await join(), await join()];
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [man.id, g.id]);
    await rep.fileReport(man.id, { kind: 'member', ref: g.handle });
    return { man, g };
  };
  const decide = async (g: Man) => { const m = await staff('moderator'); await op.query(`UPDATE operational.reports SET status = 'kept', decided_by = $2, decided_at = now(), decision_note = 'synthetic' WHERE lower(target_ref) = lower($1) AND status = 'open'`, [g.handle, m.accountId]); };
  const heard = async (who: string, why: string) => (await n.listNotifications(who)).filter((k) => k.why === why).length;
  const given = async (a: { accountId: string; role: string }, g: Man) => (await W.warningsGiven(a)).list.find((w) => w.grootman === g.handle)!;
  beforeAll(async () => {
    [id, W, rep, gp, n, rights, log] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/grootman-warn'), import('../../src/lib/server/reports'), import('../../src/lib/server/grootman-pause'),
      import('../../src/lib/server/notifications'), import('../../src/lib/server/rights'), import('../../src/lib/server/access-log')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('only while a report about him is open, with a note, once however often or by however many it is pressed; his role and his men stay, and his men hear nothing', async () => {
    const [a, b] = [await staff(), await staff()], { man, g } = await reported();
    expect(await W.warnGrootman(a, g.handle, '  ')).toBe(false); expect(await W.warnGrootman(a, g.handle, 'x'.repeat(301))).toBe(false); expect(await W.warnGrootman(a, man.handle, 'x')).toBe(false); // nobody reported the man
    expect((await Promise.all([a, a, b].map((w) => W.warnGrootman(w, g.handle, 'synthetic note')))).filter(Boolean)).toHaveLength(1);
    expect(await W.myWarnings(g.id)).toMatchObject([{ note: 'synthetic note', look: null, answer: null }]); expect(await W.warnedOnce(g.id)).toBe(true); expect(await W.warnedOnce(man.id)).toBe(false);
    await expect.poll(() => heard(g.id, 'grootWarned')).toBe(1); expect((await n.listNotifications(g.id)).find((k) => k.why === 'grootWarned')).toMatchObject({ href: '/grootman/warning' });
    expect((await n.listNotifications(man.id)).filter((k) => /groot/.test(k.why ?? ''))).toEqual([]);
    expect(await gp.pausedNow(g.id)).toBe(true); await decide(g); expect(await gp.pausedNow(g.id)).toBe(false);
    expect((await op.query(`SELECT status FROM operational.mentorship WHERE grootman_id = $1`, [g.id])).rows).toEqual([{ status: 'active' }]);
    expect(await W.warnGrootman(a, g.handle, 'later')).toBe(false); // nothing is open any more
    await rep.fileReport(man.id, { kind: 'member', ref: g.handle }); expect(await W.warnGrootman(a, g.handle, 'a second report')).toBe(true); expect(await W.myWarnings(g.id)).toHaveLength(2);
  });

  it('never by the man himself, and he can only ask about his own', async () => {
    const { man, g } = await reported(), a = await staff(); await op.query(`UPDATE operational.accounts SET role = 'admin' WHERE id = $1`, [g.id]);
    expect(await W.warnGrootman({ accountId: g.id }, g.handle, 'x')).toBe(false); expect(await W.warnGrootman(a, g.handle, 'synthetic')).toBe(true);
    const w = (await W.myWarnings(g.id))[0].id; expect(await W.askAboutWarning(man.id, w, 'x')).toBe(false); expect(await W.askAboutWarning(g.id, w, ' ')).toBe(false); expect(await W.askAboutWarning(g.id, w, 'synthetic words')).toBe(true);
    expect((await given({ accountId: g.id, role: 'admin' }, g)).canAnswer).toBe(false); expect(await W.answerWarning({ accountId: g.id }, w, 'changes', 'x')).toBe(false);
  });

  it('he asks once; only an admin who did not warn him answers, once; he is told and reads the reason', async () => {
    const [a, b, c] = [await staff(), await staff(), await staff()], { man, g } = await reported(); await W.warnGrootman(a, g.handle, 'synthetic note'); const w = (await W.myWarnings(g.id))[0].id;
    expect(await W.answerWarning(b, w, 'stays', 'x')).toBe(false); // he has not asked
    const waits = await W.warningLooksWaiting();
    expect((await Promise.all([1, 2, 3].map(() => W.askAboutWarning(g.id, w, 'synthetic: it was not so')))).filter(Boolean)).toHaveLength(1); expect(await W.warningLooksWaiting()).toBe(waits + 1);
    await expect.poll(() => heard(b.accountId, 'grootWarnLookAsked')).toBe(1); expect(await heard(a.accountId, 'grootWarnLookAsked')).toBe(0);
    expect(await given(a, g)).toMatchObject({ canAnswer: false }); expect(await given(b, g)).toMatchObject({ canAnswer: true, look: { said: 'synthetic: it was not so' } });
    expect((await log.accessLogFor(g.id)).map((k) => k.purpose).join(' ')).toContain('a warning about your work as a grootman');
    expect(await W.answerWarning(a, w, 'changes', 'x')).toBe(false); expect(await W.answerWarning({ accountId: man.id }, w, 'changes', 'x')).toBe(false); expect(await W.answerWarning(b, w, 'changes', ' ')).toBe(false);
    expect((await Promise.all([b, c].map((x) => W.answerWarning(x, w, 'changes', 'synthetic: we were wrong')))).filter(Boolean)).toHaveLength(1); expect(await W.warningLooksWaiting()).toBe(waits);
    expect(await W.myWarnings(g.id)).toMatchObject([{ answer: { outcome: 'changes', reason: 'synthetic: we were wrong' } }]); expect(await W.askAboutWarning(g.id, w, 'again')).toBe(false);
    await expect.poll(() => heard(g.id, 'grootWarnLookAnswered')).toBe(1);
  });

  it('his words, the note and the reason are encrypted, never in the audit log, in his own copy only, and go with his account', async () => {
    const [a, b] = [await staff(), await staff()], { man, g } = await reported(), [note, said, why] = [0, 1, 2].map(() => 'synthetic ' + randomBytes(5).toString('hex'));
    await W.warnGrootman(a, g.handle, note); const w = (await W.myWarnings(g.id))[0].id; await W.askAboutWarning(g.id, w, said); await W.answerWarning(b, w, 'stays', why);
    const row = (await op.query('SELECT * FROM operational.grootman_warnings WHERE id = $1', [w])).rows[0]; expect([row.note_enc, row.words_enc, row.reason_enc].map((x: Buffer) => x.toString('latin1')).join('')).not.toMatch(/synthetic/);
    const chain = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    const l = (await chain.query(`SELECT event_type, meta::text AS meta FROM audit.log WHERE actor = ANY($1) AND event_type LIKE 'grootman.warn%'`, [[g.id, a.accountId, b.accountId]])).rows; await chain.end();
    expect(l.map((x) => x.event_type).sort()).toEqual(['grootman.warned', 'grootman.warning_look_answered', 'grootman.warning_look_asked']); for (const x of l) for (const s of [note, said, why]) expect(x.meta).not.toContain(s);
    const copy = JSON.stringify(await rights.exportData(g.id)); for (const s of [note, said, why]) expect(copy).toContain(s);
    const his = JSON.stringify(await rights.exportData(man.id)); for (const s of [note, said, why]) expect(his).not.toContain(s);
    await op.query('DELETE FROM operational.accounts WHERE id = $1', [b.accountId]); expect(await W.myWarnings(g.id)).toMatchObject([{ answer: { outcome: 'stays', reason: why } }]); // the admin's account may go first
    await op.query('DELETE FROM operational.accounts WHERE id = $1', [g.id]); expect((await op.query('SELECT 1 FROM operational.grootman_warnings WHERE id = $1', [w])).rowCount).toBe(0);
  });
});
