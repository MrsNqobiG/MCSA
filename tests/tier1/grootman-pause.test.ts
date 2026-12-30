import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F160, F162 (GM-33, GM-44, GM-45) — a report about a grootman pauses his whole role while it is open, and a person may end it. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-pause SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a report about a grootman', () => {
  let id: typeof import('../../src/lib/server/identity'), p: typeof import('../../src/lib/server/grootman-pause'), rep: typeof import('../../src/lib/server/reports'), t: typeof import('../../src/lib/server/grootman-task');
  let gm: typeof import('../../src/lib/server/grootman'), b: typeof import('../../src/lib/server/grootman-break'), v: typeof import('../../src/lib/server/grootman-man'), m: typeof import('../../src/lib/server/grootman-match');
  let ci: typeof import('../../src/lib/server/grootman-check-in'), n: typeof import('../../src/lib/server/notifications'), sb: typeof import('../../src/lib/server/grootman-step-back'), rights: typeof import('../../src/lib/server/rights'), log: typeof import('../../src/lib/server/access-log'), op: pg.Pool;
  type Man = { id: string; handle: string };
  const join = async (): Promise<Man> => {
    const handle = 'P_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pair = async () => {
    const [man, g] = [await join(), await join()];
    const pairId = (await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test') RETURNING id`, [man.id, g.id])).rows[0].id as string;
    await op.query('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1)', [man.id, g.id]);
    return { man, g, m: pairId };
  };
  const staff = async (role: 'moderator' | 'admin') => { const s = await join(); await op.query('UPDATE operational.accounts SET role = $2 WHERE id = $1', [s.id, role]); return { accountId: s.id, role }; };
  const reportOf = async (who: Man, about: Man) => (await op.query(`SELECT id FROM operational.reports WHERE reporter_account_id = $1 AND lower(target_ref) = lower($2)`, [who.id, about.handle])).rows[0].id as string;
  const heard = async (who: Man) => (await n.listNotifications(who.id)).map((x) => x.why).filter((w) => w === 'grootPaused' || w === 'grootOpenAgain').sort();
  const ASK = { rule: 'wrong_room', toHim: 'synthetic line to him', note: 'synthetic staff note' };
  const task = { kind: 'fix', line: 'Fix the gate', day: null };
  beforeAll(async () => {
    [id, p, rep, t, gm, b, v, m, ci, n, log, sb, rights] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/grootman-pause'), import('../../src/lib/server/reports'), import('../../src/lib/server/grootman-task'), import('../../src/lib/server/grootman'), import('../../src/lib/server/grootman-break'), import('../../src/lib/server/grootman-man'), import('../../src/lib/server/grootman-match'), import('../../src/lib/server/grootman-check-in'), import('../../src/lib/server/notifications'), import('../../src/lib/server/access-log'), import('../../src/lib/server/grootman-step-back'), import('../../src/lib/server/rights')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('while it is open he sees nothing of his men and can do nothing as a grootman; when it is decided it all opens again, and he is told both times', async () => {
    const { man, g, m: pr } = await pair(), mod = await staff('moderator');
    await t.setTask(g.id, pr, task); const [{ id: k }] = await t.myTasks(man.id); await t.answerTask(man.id, k, 'yes'); await t.answerTask(man.id, k, 'done', true);
    const s = await gm.shareGoal(man.id, { title: 'Walk', step: 'to the rank', daysShowedUp: 1, consented: true }); if (!s.ok) throw new Error('share');
    expect((await gm.menteeShares(g.id, pr))!.shares).toHaveLength(1);

    expect(await rep.fileReport(man.id, { kind: 'member', ref: g.handle, reason: 'synthetic' })).toMatchObject({ ok: true });
    expect(await p.pausedNow(g.id)).toBe(true); expect(await p.pausedNow(man.id)).toBe(false);
    expect([await gm.menteeShares(g.id, pr), await gm.sharedForGrootman(g.id), await v.manView(g.id, pr), await t.tasksFor(g.id, pr)]).toEqual([null, [], null, null]);
    expect(await gm.answerShare(g.id, s.shareId, { as: 'cosigned' })).toEqual({ ok: false, reason: 'not_found' });
    expect((await t.setTask(g.id, pr, task)).ok).toBe(false); expect((await t.confirmTask(g.id, pr, k)).ok).toBe(false); expect((await t.removeTask(g.id, pr, k)).ok).toBe(false);
    const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    expect(await ci.suggest(g.id, pr, day, '10:00', false)).toEqual({ ok: false, reason: 'closed' }); expect(await ci.suggest(man.id, pr, day, '10:00', false)).toEqual({ ok: false, reason: 'closed' });
    // his man is told no reason, and what is his stays his
    expect(await b.grootmanAway(man.id)).toEqual({ backOn: null, untold: true });
    expect((await gm.mySharedGoals(man.id))).toHaveLength(1); expect(await t.dropTask(man.id, k)).toEqual({ ok: true });
    await expect.poll(() => heard(g)).toEqual(['grootPaused']);

    expect(await rep.decideReport(mod, await reportOf(man, g), 'kept', 'synthetic note')).toEqual({ ok: true });
    expect(await p.pausedNow(g.id)).toBe(false); expect(await b.grootmanAway(man.id)).toBeNull();
    expect((await gm.answerShare(g.id, s.shareId, { as: 'cosigned' })).ok).toBe(true);
    await expect.poll(() => heard(g)).toEqual(['grootOpenAgain', 'grootPaused']);
  });

  it('two reports: he is told once, and it stays paused until both are decided', async () => {
    const { man, g } = await pair(), other = await join(), mod = await staff('moderator');
    await rep.fileReport(man.id, { kind: 'dm', ref: g.handle }); await expect.poll(() => heard(g)).toEqual(['grootPaused']);
    await rep.fileReport(other.id, { kind: 'member', ref: g.handle.toUpperCase() });
    await rep.decideReport(mod, await reportOf(man, g), 'kept', 'note'); await new Promise((r) => setTimeout(r, 200));
    expect(await p.pausedNow(g.id)).toBe(true); expect(await heard(g)).toEqual(['grootPaused']);
    await rep.decideReport(mod, await reportOf(other, g), 'kept', 'note');
    expect(await p.pausedNow(g.id)).toBe(false); await expect.poll(() => heard(g)).toEqual(['grootOpenAgain', 'grootPaused']);
  });

  it('F412: whatever comes at the same moment, he hears of each change once, and is never left paused without a word', async () => {
    const mod = await staff('moderator'), quiet = () => new Promise((r) => setTimeout(r, 400));
    for (let i = 0; i < 6; i++) {
      const { man, g } = await pair(), others = [await join(), await join()], all = [man, ...others];
      await Promise.all(all.map((w) => rep.fileReport(w.id, { kind: 'member', ref: g.handle }))); await quiet(); expect(await heard(g)).toEqual(['grootPaused']);
      const last = await join(), first = await reportOf(man, g); // one is decided as another comes in: still paused, nothing new to say
      await Promise.all([rep.decideReport(mod, first, 'kept', 'note'), rep.fileReport(last.id, { kind: 'member', ref: g.handle })]); await quiet(); expect(await heard(g)).toEqual(['grootPaused']);
      await Promise.all(await Promise.all([...others, last].map(async (w) => rep.decideReport(mod, await reportOf(w, g), 'kept', 'note')))); await quiet(); expect(await heard(g)).toEqual(['grootOpenAgain', 'grootPaused']);
      await op.query(`UPDATE operational.reports SET created_at = created_at - interval '2 days' WHERE lower(target_ref) = lower($1)`, [g.handle]); // a new one later is news again
      await rep.fileReport(man.id, { kind: 'member', ref: g.handle }); await quiet(); expect(await heard(g)).toEqual(['grootOpenAgain', 'grootPaused', 'grootPaused']);
      await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE grootman_id = $1`, [g.id]); // his men left meanwhile: he still hears that it is over
      const open = (await op.query(`SELECT id FROM operational.reports WHERE lower(target_ref) = lower($1) AND status = 'open'`, [g.handle])).rows[0].id as string;
      await rep.decideReport(mod, open, 'kept', 'note'); await quiet(); expect(await heard(g)).toEqual(['grootOpenAgain', 'grootOpenAgain', 'grootPaused', 'grootPaused']);
    }
  }, 60_000);

  it('F412: a ban keeps his role paused after the report is decided; when it is lifted, by an admin or on his second look, he hears it is open again', async () => {
    const bans = await import('../../src/lib/server/bans'), quiet = () => new Promise((r) => setTimeout(r, 300));
    for (const look of [false, true]) {
      const { man, g } = await pair(), mod = await staff('moderator'), [a1, a2] = [await staff('admin'), await staff('admin')];
      await rep.fileReport(man.id, { kind: 'member', ref: g.handle }); await expect.poll(() => heard(g)).toEqual(['grootPaused']);
      expect(await bans.askBan(mod, g.id, ASK)).toEqual({ ok: true }); const ban = (await op.query('SELECT id FROM operational.bans WHERE account_id = $1', [g.id])).rows[0].id as string;
      expect(await bans.decideBan(a1, ban, true, '')).toEqual({ ok: true }); await rep.decideReport(mod, await reportOf(man, g), 'kept', 'note'); await quiet();
      expect(await p.pausedNow(g.id)).toBe(true); expect(await heard(g)).toEqual(['grootPaused']);
      if (look) { expect(await bans.askBanLook(g.id, 'please look again')).toEqual({ ok: true }); expect(await bans.answerBanLook(a2, ban, 'lifted', 'looked again')).toEqual({ ok: true }); } else expect(await bans.liftBan(a1, ban)).toEqual({ ok: true });
      await expect.poll(() => heard(g)).toEqual(['grootOpenAgain', 'grootPaused']); expect(await p.pausedNow(g.id)).toBe(false);
    }
  });

  it('what does not pause him: a report he files himself, one about a post, and one about an earlier account with his name', async () => {
    const { man, g } = await pair();
    await rep.fileReport(g.id, { kind: 'member', ref: man.handle }); expect(await p.pausedNow(g.id)).toBe(false); // he reports his man
    await op.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref) VALUES ($1, 'member', $2)`, [g.id, g.handle]);
    await op.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref) VALUES ($1, 'post', $2)`, [man.id, g.handle]);
    await op.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, created_at) VALUES ($1, 'member', $2, now() - interval '1 year')`, [man.id, g.handle]);
    expect(await p.pausedNow(g.id)).toBe(false);
  });

  it('a pairing in the making stops: the offer closes to both sides and he is not suggested to anyone', async () => {
    const { g } = await pair(), man = await join(), admin = await staff('admin'), other = await join();
    await m.askForGrootman(man.id, null);
    const w = (await m.waitingMen(admin)).find((x) => x.handle === man.handle)!; expect(w.free.map((f) => f.handle)).toContain(g.handle);
    expect(await m.suggest(admin.accountId, w.askId, g.handle)).toBe(true); expect(await m.myOffers(g.id)).toHaveLength(1);
    await rep.fileReport(other.id, { kind: 'member', ref: g.handle });
    expect(await m.myOffers(g.id)).toEqual([]); expect(await m.answerMatch({ member: man.id }, true)).toBe('gone'); expect((await m.myAsk(man.id))!.offer).toBeNull();
    expect(await m.withdraw(admin.accountId, w.askId)).toBe(true);
    expect((await m.waitingMen(admin)).find((x) => x.handle === man.handle)!.free.map((f) => f.handle)).not.toContain(g.handle);
  });

  it('the admin sees who is paused and which men that leaves; the moderators see it first; and no log line says why', async () => {
    const { man, g } = await pair(), admin = await staff('admin'), someone = await join();
    await rep.fileReport(someone.id, { kind: 'member', ref: man.handle }); await rep.fileReport(someone.id, { kind: 'member', ref: g.handle });
    expect((await p.pausedGrootmen(admin)).find((x) => x.grootman === g.handle)).toMatchObject({ men: [man.handle] });
    for (const who of [man, g]) { const l = (await log.accessLogFor(who.id)).map((x) => x.purpose).join(' '); expect(l).toContain('is away for now'); expect(l).not.toMatch(/report|paused/); }
    const q = await rep.openReports(200), at = (h: string) => q.findIndex((x) => x.ref === h);
    expect(q[at(g.handle)].grootman).toBe(true); expect(q[at(man.handle)].grootman).toBe(false); expect(at(g.handle)).toBeLessThan(at(man.handle));
  });

  it('F162: an admin ends the role while a report is open: at once, with a note, and only an admin can give it back', async () => {
    const { man, g, m: pr } = await pair(), admin = await staff('admin'), mod = await staff('moderator'), note = 'synthetic note ' + randomBytes(4).toString('hex');
    expect(await sb.endRole(admin, g.handle, note)).toBe(false); // nobody reported him: this is no way to remove a man quietly
    await rep.fileReport(man.id, { kind: 'member', ref: g.handle });
    expect(await sb.endRole(admin, g.handle, '  ')).toBe(false); expect(await sb.endRole({ accountId: g.id }, g.handle, note)).toBe(false); // an admin who is the man it is about
    expect((await Promise.all([1, 2, 3].map(() => sb.endRole(admin, g.handle, note)))).sort()).toEqual([false, false, true]);
    expect(await gm.myMen(g.id)).toEqual([]); expect(await sb.steppingBack(g.id)).toMatchObject({ done: true, ended: true });
    const why = async (who: Man) => (await n.listNotifications(who.id)).map((x) => x.why);
    await expect.poll(() => why(g)).toEqual(expect.arrayContaining(['grootRoleEnded'])); await expect.poll(() => why(man)).toEqual(expect.arrayContaining(['grootOver']));
    // the report is decided afterwards: nothing opens again, and he can't bring it back himself
    await rep.decideReport(mod, await reportOf(man, g), 'kept', 'note'); await new Promise((r) => setTimeout(r, 200)); expect(await why(g)).not.toContain('grootOpenAgain');
    expect(await sb.stepIn(g.id)).toBe(false); expect(await sb.stepBack(g.id)).toBe(false);
    const other = await join(); await m.askForGrootman(other.id, null); const ask = (await m.waitingMen(admin)).find((x) => x.handle === other.handle)!;
    expect(ask.free.map((f) => f.handle)).not.toContain(g.handle); expect(await m.suggest(admin.accountId, ask.askId, g.handle)).toBe(false);
    // the note: encrypted, never in the audit log, in his own copy, read by admins only
    const raw = (await op.query('SELECT ended_note_enc FROM operational.grootman_step_backs WHERE grootman_id = $1', [g.id])).rows[0].ended_note_enc as Buffer; expect(raw.toString('latin1')).not.toContain(note);
    const chain = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT }); const l = (await chain.query(`SELECT meta::text AS meta FROM audit.log WHERE actor = $1 AND event_type = 'grootman.role_ended'`, [admin.accountId])).rows; await chain.end();
    expect(l).toHaveLength(1); expect(l[0].meta).not.toContain(note);
    expect(JSON.stringify(await rights.exportData(g.id))).toContain(note); expect(JSON.stringify(await rights.exportData(man.id))).not.toContain(note);
    expect((await sb.endedRoles(admin)).find((e) => e.grootman === g.handle)).toMatchObject({ note });
    expect(await sb.giveRoleBack({ accountId: g.id }, g.handle)).toBe(false); expect(await sb.giveRoleBack(admin, man.handle)).toBe(false);
    expect(await sb.giveRoleBack(admin, g.handle)).toBe(true); expect(await sb.steppingBack(g.id)).toBeNull(); expect(await gm.myMen(g.id)).toEqual([]);
  });

  it('F162: a man who had stepped back himself can have it ended too, and one who only stepped back is never listed', async () => {
    const { man, g } = await pair(), admin = await staff('admin'); await sb.stepBack(g.id);
    expect((await sb.endedRoles(admin)).map((e) => e.grootman)).not.toContain(g.handle); expect(await sb.giveRoleBack(admin, g.handle)).toBe(false);
    await rep.fileReport(man.id, { kind: 'member', ref: g.handle }); expect(await sb.endRole(admin, g.handle, 'synthetic')).toBe(true);
    expect(await sb.stepIn(g.id)).toBe(false); expect(await gm.myMen(g.id)).toEqual([]);
  });
});
