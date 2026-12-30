import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/** F157 (GM-47, BM-31, BM-32) — a grootman sets one of his men a task. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-task SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('setting a man a task', () => {
  let id: typeof import('../../src/lib/server/identity'), t: typeof import('../../src/lib/server/grootman-task'), n: typeof import('../../src/lib/server/notifications');
  let brk: typeof import('../../src/lib/server/grootman-break'), dm: typeof import('../../src/lib/server/dm'), rights: typeof import('../../src/lib/server/rights'), op: pg.Pool, audit: pg.Pool;
  type Man = { id: string; handle: string };
  const join = async (): Promise<Man> => {
    const handle = 'T_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pair = async (talk = true) => {
    const [man, g] = [await join(), await join()];
    const m = (await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test') RETURNING id`, [man.id, g.id])).rows[0].id as string;
    if (talk) await op.query('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1)', [man.id, g.id]);
    return { man, g, m };
  };
  const task = { kind: 'reach_out', line: 'Phone your brother', day: null as string | null };
  const heard = async (who: Man, why: string) => (await n.listNotifications(who.id)).filter((k) => k.why === why).length;
  const stage = async (g: Man, m: string) => (await t.tasksFor(g.id, m))!.tasks.map((x) => x.stage);
  beforeAll(async () => {
    [id, t, n, brk, dm, rights] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/grootman-task'), import('../../src/lib/server/notifications'), import('../../src/lib/server/grootman-break'), import('../../src/lib/server/dm'), import('../../src/lib/server/rights')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL }); audit = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await op.end(); await audit.end(); };
  });

  it('set, yes, done with "let him know", confirmed: each step is told once, and the line is sealed in the database', async () => {
    const { man, g, m } = await pair();
    expect(await t.setTask(g.id, m, { ...task, line: '  Phone   your brother ', day: '2027-01-05' })).toEqual({ ok: true });
    const [mine] = await t.myTasks(man.id);
    expect(mine).toMatchObject({ kind: 'Reach out to someone', line: 'Phone your brother', day: '2027-01-05', by: g.handle, stage: 'offered' });
    const raw = (await op.query('SELECT line_enc FROM operational.grootman_tasks WHERE id = $1', [mine.id])).rows[0].line_enc as Buffer;
    expect(raw.toString('latin1')).not.toContain('brother');
    expect(await t.confirmTask(g.id, m, mine.id)).toEqual({ ok: false, reason: 'changed' }); // nothing to confirm yet
    expect(await t.answerTask(man.id, mine.id, 'done', true)).toEqual({ ok: false, reason: 'changed' }); // not before his yes
    expect((await Promise.all([1, 2, 3].map(() => t.answerTask(man.id, mine.id, 'yes'))))).toEqual([{ ok: true }, { ok: true }, { ok: true }]); await expect.poll(() => heard(g, 'taskAnswer')).toBe(1); await new Promise((d) => setTimeout(d, 200)); expect(await heard(g, 'taskAnswer')).toBe(1); // F500: a yes again is a yes, told once
    expect(await stage(g, m)).toEqual(['yes']);
    expect(await t.answerTask(man.id, mine.id, 'done', true)).toEqual({ ok: true });
    expect(await stage(g, m)).toEqual(['told']);
    expect(await t.confirmTask(g.id, m, mine.id)).toEqual({ ok: true });
    expect((await t.myTasks(man.id))[0].stage).toBe('confirmed');
    await expect.poll(async () => [await heard(man, 'taskSet'), await heard(g, 'taskAnswer'), await heard(man, 'taskConfirmed')]).toEqual([1, 2, 1]);
    expect((await n.listNotifications(g.id)).find((k) => k.why === 'taskAnswer')).toMatchObject({ href: `/grootman/task/${m}` });
  });

  it('F256: a confirmed task earns Man Power once a day, only if his is on; the grootman gets the same answer either way', async () => {
    const mp = await import('../../src/lib/server/man-power'), { man, g, m } = await pair(), off = await pair();
    await mp.setManPower(man.id, { on: true });
    const finish = async (p: typeof off, line: string) => { await t.setTask(p.g.id, p.m, { ...task, line }); const k = (await t.myTasks(p.man.id)).find((x) => x.line === line)!.id; await t.answerTask(p.man.id, k, 'yes'); await t.answerTask(p.man.id, k, 'done', true); return k; };
    const a = await finish({ man, g, m }, 'Fix the gate'), b = await finish({ man, g, m }, 'Cook on Sunday'), c = await finish(off, 'Fix the gate');
    expect((await t.toConfirm(g.id)).map((x) => [x.mentorshipId, x.handle, x.line])).toEqual([[m, man.handle, 'Fix the gate'], [m, man.handle, 'Cook on Sunday']]); expect(await t.toConfirm(man.id)).toEqual([]);
    const earned = async (w: Man) => (await op.query('SELECT kind, points FROM operational.man_power_earned WHERE account_id = $1', [w.id])).rows;
    expect(await earned(man)).toEqual([]); // saying it is done earns nothing: a person confirms it
    const said = [await t.confirmTask(g.id, m, a), await t.confirmTask(off.g.id, off.m, c)]; expect(said).toEqual([{ ok: true }, { ok: true }]);
    expect(await earned(man)).toEqual([{ kind: 'action', points: 10 }]); expect(await earned(off.man)).toEqual([]);
    expect(await t.confirmTask(g.id, m, b)).toEqual({ ok: true }); expect(await earned(man)).toHaveLength(1); expect(await earned(g)).toEqual([]); expect(await t.toConfirm(g.id)).toEqual([]);
    expect(JSON.stringify([await t.tasksFor(g.id, m), await t.tasksFor(off.g.id, off.m)])).not.toMatch(/points|earn|power/i);
  });

  it('done without "let him know": nothing the grootman can reach says so, his own copy of his data included', async () => {
    const { man, g, m } = await pair();
    await t.setTask(g.id, m, task);
    const { id: k } = (await t.myTasks(man.id))[0];
    await t.answerTask(man.id, k, 'yes'); await expect.poll(() => heard(g, 'taskAnswer')).toBe(1);
    expect(await t.answerTask(man.id, k, 'done', false)).toEqual({ ok: true });
    expect((await t.myTasks(man.id))[0].stage).toBe('done');
    expect(await stage(g, m)).toEqual(['yes']);
    expect(await t.confirmTask(g.id, m, k)).toEqual({ ok: false, reason: 'changed' });
    const copy = async (w: Man) => (await rights.exportData(w.id) as unknown as { grootman: { tasks: Record<string, unknown>[] } }).grootman.tasks[0];
    expect(await copy(g)).toMatchObject({ setBy: 'you', with: man.handle, line: task.line, accepted: true, done: false });
    expect(await copy(man)).toMatchObject({ setBy: g.handle, line: task.line, done: true, toldGrootman: false });
    await new Promise((r) => setTimeout(r, 200)); expect(await heard(g, 'taskAnswer')).toBe(1);
    expect(await t.answerTask(man.id, k, 'tell')).toEqual({ ok: true }); // he may still say so later
    expect(await stage(g, m)).toEqual(['told']);
  });

  it('he passes, or drops one he took: no reason, and a drop tells nobody', async () => {
    const { man, g, m } = await pair();
    await t.setTask(g.id, m, task); await t.setTask(g.id, m, { ...task, line: 'Fix the gate', kind: 'fix' });
    const [b, a] = await t.myTasks(man.id);
    expect(await t.dropTask(man.id, a.id)).toEqual({ ok: false, reason: 'changed' }); // he has not taken it: that is a pass
    expect(await t.answerTask(man.id, a.id, 'no')).toEqual({ ok: true });
    expect(await t.answerTask(man.id, a.id, 'yes')).toEqual({ ok: false, reason: 'changed' });
    await t.answerTask(man.id, b.id, 'yes');
    expect(await t.dropTask(man.id, b.id)).toEqual({ ok: true });
    expect(await t.myTasks(man.id)).toEqual([]);
    expect(await stage(g, m)).toEqual(['no']);
    await expect.poll(() => heard(g, 'taskAnswer')).toBe(2);
    const log = (await audit.query(`SELECT * FROM audit.audit_log ORDER BY 1 DESC LIMIT 40`).catch(() => ({ rows: [] as unknown[] }))).rows;
    expect(JSON.stringify(log)).not.toMatch(/Fix the gate|Phone your brother/);
  });

  it('F500: the same press twice, its first answer lost: one task, one yes, one done, one confirm, and each is told once', async () => {
    const { man, g, m } = await pair(), two = await pair(), ref = randomUUID();
    expect(await t.setTask(g.id, m, task, ref)).toEqual({ ok: true }); expect(await t.setTask(g.id, m, task, ref)).toEqual({ ok: true }); expect(await t.myTasks(man.id)).toHaveLength(1);
    expect(await t.setTask(g.id, m, { ...task, line: 'Something else' }, ref)).toEqual({ ok: false, reason: 'changed' }); expect(await t.setTask(two.g.id, two.m, task, ref)).toEqual({ ok: false, reason: 'changed' });
    expect(await t.answerTask(two.man.id, ref, 'yes')).toEqual({ ok: false, reason: 'changed' });
    for (const as of ['yes', 'done', 'tell'] as const) for (let i = 0; i < 2; i++) expect(await t.answerTask(man.id, ref, as), as).toEqual({ ok: true });
    for (let i = 0; i < 2; i++) expect(await t.confirmTask(g.id, m, ref)).toEqual({ ok: true });
    await new Promise((d) => setTimeout(d, 300)); expect([await heard(man, 'taskSet'), await heard(g, 'taskAnswer'), await heard(man, 'taskConfirmed')]).toEqual([1, 2, 1]);
  });

  it('only this pair: another man, another grootman or another pair\'s id can do nothing', async () => {
    const { man, g, m } = await pair(), two = await pair(), other = await join();
    await t.setTask(g.id, m, task);
    const { id: k } = (await t.myTasks(man.id))[0];
    for (const who of [other, man, two.g]) { expect(await t.tasksFor(who.id, m)).toBeNull(); expect(await t.setTask(who.id, m, task)).toEqual({ ok: false, reason: 'not_yours' }); }
    for (const r of [await t.answerTask(other.id, k, 'yes'), await t.answerTask(g.id, k, 'yes'), await t.answerTask(two.man.id, k, 'no'), await t.dropTask(two.man.id, k), await t.removeTask(two.g.id, two.m, k), await t.removeTask(g.id, two.m, k), await t.removeTask(man.id, m, k)]) expect(r).toEqual({ ok: false, reason: 'changed' });
    expect((await t.myTasks(man.id))[0].stage).toBe('offered');
    expect(await t.removeTask(g.id, m, k)).toEqual({ ok: true }); expect(await t.myTasks(man.id)).toEqual([]);
  });

  it('it opens nothing the messages keep shut: no inbox, no task; a block or a break stops it', async () => {
    const shut = await pair(false);
    expect(await t.tasksFor(shut.g.id, shut.m)).toMatchObject({ open: 'no_messages' });
    expect(await t.setTask(shut.g.id, shut.m, task)).toEqual({ ok: false, reason: 'closed' });
    const a = await pair(); await brk.takeBreak(a.g.id, null);
    expect(await t.tasksFor(a.g.id, a.m)).toMatchObject({ open: 'break' }); expect((await t.setTask(a.g.id, a.m, task)).ok).toBe(false);
    const b = await pair(); await dm.setBlock(b.man.id, b.g.handle, true);
    expect((await t.setTask(b.g.id, b.m, task)).ok).toBe(false);
  });

  it('never more than the limit, also with many taps at once; only the fixed list and a short line', async () => {
    const { g, m } = await pair();
    for (const bad of [{ ...task, kind: 'medication' }, { ...task, line: '   ' }, { ...task, line: 'x'.repeat(t.TASKS.mostLetters + 1) }]) expect(await t.setTask(g.id, m, bad)).toEqual({ ok: false, reason: 'bad' });
    const r = await Promise.all(Array.from({ length: t.TASKS.mostAtOnce + 3 }, () => t.setTask(g.id, m, task)));
    expect(r.filter((x) => x.ok)).toHaveLength(t.TASKS.mostAtOnce);
    expect(await t.tasksFor(g.id, m)).toMatchObject({ open: 'full' });
  });

  it('when the pair ends the tasks are gone from both pages at once, and from the database with the next sweep', async () => {
    const { man, g, m } = await pair();
    await t.setTask(g.id, m, task); const { id: k } = (await t.myTasks(man.id))[0];
    await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE id = $1`, [m]);
    expect(await t.myTasks(man.id)).toEqual([]); expect(await t.tasksFor(g.id, m)).toBeNull(); expect((await t.answerTask(man.id, k, 'yes')).ok).toBe(false);
    await t.sweepTasks();
    expect((await op.query('SELECT 1 FROM operational.grootman_tasks WHERE mentorship_id = $1', [m])).rowCount).toBe(0);
  });
});
