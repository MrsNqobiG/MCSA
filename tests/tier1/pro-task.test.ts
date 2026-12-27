import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F360 (PR-50) — a professional sets a man in his care a task: only in his care, the man decides, and it is told only if he tells. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 pro-task SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('a task from a professional (Tier 1)', () => {
  let t: typeof import('../../src/lib/server/pro-task'), n: typeof import('../../src/lib/server/notifications'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Client; const ids: string[] = [];
  const one = async (role: string, status = 'none') => { const handle = 'pt_' + randomBytes(5).toString('hex'), id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string; ids.push(id); return { id, handle }; };
  const book = async (man: string, pro: string, days: number, status = 'confirmed') => (await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Thu 18', '10:00', now() + make_interval(days => $3), $4) RETURNING id`, [man, pro, days, status])).rows[0].id as string;
  const care = async (days = -1) => { const [man, pro] = [await one('member'), await one('expert', 'verified')]; return { man, pro, booking: await book(man.id, pro.id, days) }; };
  const T = (line = 'phone your brother') => ({ kind: 'reach_out', line, day: null });
  const why = async (id: string) => (await n.listNotifications(id)).map((x) => x.why);
  beforeAll(async () => { owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); [t, n, rights] = await Promise.all([import('../../src/lib/server/pro-task'), import('../../src/lib/server/notifications'), import('../../src/lib/server/rights')]); });
  afterAll(async () => { await owner.query('DELETE FROM clinical.pro_tasks WHERE man_ref = ANY($1::uuid[]) OR pro_ref = ANY($1::uuid[])', [ids]); await owner.query('DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])', [ids]); await owner.end(); });

  it('only for a man in his care: never a request, an old session, one that did not happen, a blocked man, or an unchecked professional', async () => {
    const { man, pro, booking } = await care(), other = await one('expert', 'verified'), [old, asked, unmet, soon] = [await one('member'), await one('member'), await one('member'), await one('member')];
    await book(old.id, pro.id, -t.PRO_TASKS.careDays - 1); await book(asked.id, pro.id, 2, 'requested'); await owner.query('UPDATE operational.bookings SET not_met_at = now() WHERE id = $1', [await book(unmet.id, pro.id, -1)]); await book(soon.id, pro.id, 3);
    expect((await t.taskDesk(pro.id)).map((m) => m.man).sort()).toEqual([man.id, soon.id].sort()); expect(await t.taskDesk(other.id)).toEqual([]);
    for (const [p, m] of [[pro, old], [pro, asked], [pro, unmet], [other, man]] as const) { expect(await t.setProTask(p.id, m.id, T())).toEqual({ ok: false, reason: 'none' }); expect(await t.tasksOf(p.id, m.id)).toBeNull(); }
    expect(await t.setProTask(pro.id, man.id, T())).toEqual({ ok: true }); expect(await t.myProTasks(man.id)).toHaveLength(1);
    await owner.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [man.id, pro.id]); expect(await t.setProTask(pro.id, man.id, T('two'))).toEqual({ ok: false, reason: 'none' }); expect(await t.myProTasks(man.id)).toEqual([]);
    await owner.query('DELETE FROM operational.dm_blocks WHERE blocker_id = $1', [man.id]); await owner.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [pro.id]); expect(await t.setProTask(pro.id, man.id, T('two'))).toEqual({ ok: false, reason: 'none' });
    expect((await owner.query('SELECT status FROM operational.bookings WHERE id = $1', [booking])).rows[0].status).toBe('confirmed');
  });

  it('sealed, no word of it in the log or a notice; three at once at most, also at the same moment; the same words twice are one', async () => {
    const { man, pro } = await care(), line = 'walk with the red dog ' + randomBytes(3).toString('hex');
    expect(await t.setProTask(pro.id, man.id, T(line))).toEqual({ ok: true }); expect(await t.setProTask(pro.id, man.id, T(`  ${line} `))).toEqual({ ok: true }); expect((await t.tasksOf(pro.id, man.id))?.tasks).toHaveLength(1);
    const raw = (await owner.query('SELECT id, line_enc FROM clinical.pro_tasks WHERE man_ref = $1', [man.id])).rows[0]; expect(raw.line_enc.toString('latin1')).not.toContain('red dog');
    await expect.poll(() => why(man.id)).toContain('proTaskSet'); expect(JSON.stringify(await n.listNotifications(man.id))).not.toContain('red dog'); expect(JSON.stringify((await owner.query('SELECT meta FROM audit.log WHERE actor = $1', [pro.id])).rows)).not.toContain('red dog');
    const all = await Promise.all(['a', 'b', 'c', 'd'].map((x) => t.setProTask(pro.id, man.id, T('task ' + x)))); expect(all.filter((r) => r.ok)).toHaveLength(2); expect((await t.tasksOf(pro.id, man.id))).toMatchObject({ full: true });
    for (const bad of [{ kind: 'medicine', line: 'x', day: null }, { kind: 'learn', line: '  ', day: null }, { kind: 'learn', line: 'x'.repeat(161), day: null }]) expect(await t.setProTask(pro.id, man.id, bad)).toEqual({ ok: false, reason: 'bad' });
  });

  it('he says yes, does it, and the professional learns that only when he tells him; then it can be confirmed once', async () => {
    const { man, pro } = await care(), stranger = await one('member'); await t.setProTask(pro.id, man.id, T()); const id = (await t.myProTasks(man.id))[0].id, seen = async () => (await t.tasksOf(pro.id, man.id))!.tasks[0].stage;
    expect(await t.answerProTask(stranger.id, id, 'yes')).toEqual({ ok: false, reason: 'changed' }); expect(await t.answerProTask(man.id, id, 'done')).toEqual({ ok: false, reason: 'changed' });
    expect(await t.answerProTask(man.id, id, 'yes')).toEqual({ ok: true }); expect(await seen()).toBe('yes'); await expect.poll(() => why(pro.id)).toEqual(['proTaskAnswer']);
    expect(await t.answerProTask(man.id, id, 'done', false)).toEqual({ ok: true }); expect(await seen()).toBe('yes'); expect(await t.confirmProTask(pro.id, man.id, id)).toEqual({ ok: false, reason: 'changed' });
    expect(JSON.stringify((await rights.exportData(pro.id)).tasksFromProfessionals)).toContain('"done":false'); expect(JSON.stringify((await rights.exportData(pro.id)).tasksFromProfessionals)).not.toContain(man.handle);
    expect(JSON.stringify((await rights.exportData(man.id)).tasksFromProfessionals)).toContain('"done":true');
    expect(await t.answerProTask(man.id, id, 'tell')).toEqual({ ok: true }); expect(await seen()).toBe('told'); expect((await t.taskDesk(pro.id))[0]).toMatchObject({ tasks: 1, waits: 1 });
    expect(await t.confirmProTask(pro.id, man.id, id)).toEqual({ ok: true }); expect(await t.confirmProTask(pro.id, man.id, id)).toEqual({ ok: false, reason: 'changed' }); expect((await t.myProTasks(man.id))[0].stage).toBe('confirmed');
  });

  it('when the care ends: an offer is gone, what he took stays his, and the professional sees and hears nothing more', async () => {
    const { man, pro, booking } = await care(); await t.setProTask(pro.id, man.id, T('one')); await t.setProTask(pro.id, man.id, T('two')); const taken = (await t.myProTasks(man.id)).find((x) => x.line === 'one')!.id, offer = (await t.myProTasks(man.id)).find((x) => x.line === 'two')!.id;
    await t.answerProTask(man.id, taken, 'yes'); await expect.poll(() => why(pro.id)).toHaveLength(1); await owner.query(`UPDATE operational.bookings SET status = 'cancelled' WHERE id = $1`, [booking]);
    expect((await t.myProTasks(man.id)).map((x) => x.id)).toEqual([taken]); expect(await t.tasksOf(pro.id, man.id)).toBeNull(); expect(await t.answerProTask(man.id, offer, 'yes')).toEqual({ ok: false, reason: 'changed' });
    for (const f of [t.removeProTask, t.confirmProTask]) expect(await f(pro.id, man.id, taken)).toEqual({ ok: false, reason: 'changed' });
    expect(await t.answerProTask(man.id, taken, 'done', true)).toEqual({ ok: true }); await new Promise((r) => setTimeout(r, 300)); expect(await why(pro.id)).toHaveLength(1);
    expect(await t.dropProTask(man.id, taken)).toEqual({ ok: true }); expect(await t.myProTasks(man.id)).toEqual([]);
  });

  it('it goes with either account', async () => {
    const [a, b] = [await care(), await care()]; for (const x of [a, b]) await t.setProTask(x.pro.id, x.man.id, T()); await t.forgetProTasks(a.man.id); await t.forgetProTasks(b.pro.id);
    expect((await owner.query('SELECT 1 FROM clinical.pro_tasks WHERE man_ref = ANY($1::uuid[])', [[a.man.id, b.man.id]])).rowCount).toBe(0);
  });
});
