import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F403 (N52, C33): what a pair puts on his Today card. Real database. Gone once dealt with, never while he rests or is paused, and it names nobody. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 today-grootman SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('a pair on the Today card (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), t: typeof import('../../src/lib/server/today'), c: typeof import('../../src/lib/server/grootman-check-in'), k: typeof import('../../src/lib/server/grootman-task');
  let brk: typeof import('../../src/lib/server/grootman-break'), mute: typeof import('../../src/lib/server/mutes'), db: pg.Client;
  type Man = { id: string; handle: string };
  beforeAll(async () => {
    [id, t, c, k, brk, mute] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/today'), import('../../src/lib/server/grootman-check-in'), import('../../src/lib/server/grootman-task'), import('../../src/lib/server/grootman-break'), import('../../src/lib/server/mutes')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
    return () => db.end();
  });
  const join = async (): Promise<Man> => { const handle = 'tg_' + randomBytes(5).toString('hex'), r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }); if (!r.ok) throw new Error('signup failed'); return { id: r.accountId, handle }; };
  const walk = async (g: Man) => { const man = await join(), m = (await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test') RETURNING id`, [man.id, g.id])).rows[0].id as string; await db.query('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1)', [man.id, g.id]); return { man, m }; };
  const seen = async (who: Man) => (await t.today(who.id, 'member')).filter((i) => i.kind !== 'card');
  const day = (d: number) => new Date(Date.now() + 2 * 3_600_000 + d * 86_400_000).toISOString().slice(0, 10);
  const done = async (g: Man, man: Man, m: string) => { expect(await k.setTask(g.id, m, { kind: k.TASKS.kinds[0].id, line: 'private words', day: null })).toEqual({ ok: true }); const x = (await k.myTasks(man.id))[0].id; await k.answerTask(man.id, x, 'yes'); await k.answerTask(man.id, x, 'done', true); return x; };

  it('a time suggested asks the other man only; agreed and near, both see it; far off or over, neither does', async () => {
    const g = await join(), { man, m } = await walk(g), href = `/grootman/check-in/${m}`;
    expect(await c.suggest(man.id, m, day(5), '18:30', false)).toEqual({ ok: true });
    expect(await seen(man)).toEqual([]); expect(await seen(g)).toEqual([{ kind: 'talk', text: 'A time to talk was suggested to you. Say yes, or pick another', at: null, href }]);
    await c.sayYes(g.id, m, (await c.checkInView(g.id, m))!.plan!.id, false); expect([await seen(g), await seen(man)]).toEqual([[], []]); // five days off
    await db.query(`UPDATE operational.grootman_check_ins SET starts_at = now() + interval '30 hours' WHERE mentorship_id = $1`, [m]);
    for (const who of [g, man]) expect(await seen(who)).toEqual([{ kind: 'session', text: 'Your time to talk', at: expect.any(String), href }]);
    await db.query(`UPDATE operational.grootman_check_ins SET starts_at = now() - interval '1 minute' WHERE mentorship_id = $1`, [m]); expect([await seen(g), await seen(man)]).toEqual([[], []]);
  });

  it('a task a man did, until it is confirmed; a step he co-signed shares the line, so the card never holds the same page twice', async () => {
    const g = await join(), a = await walk(g), b = await walk(g), first = await done(g, a.man, a.m), line = async () => (await seen(g)).map((i) => i.text);
    expect(await seen(g)).toEqual([{ kind: 'cosign', text: 'One of your men did a task. Can you confirm?', at: null, href: '/better-man/tasks/confirm' }]); expect(await seen(a.man)).toEqual([]);
    await done(g, b.man, b.m); expect(await line()).toEqual(['Your men did 2 tasks. Can you confirm?']);
    await db.query(`UPDATE operational.grootman_tasks SET told_at = NULL WHERE mentorship_id = $1`, [b.m]);
    const back = await import('../../src/lib/server/plan-backers'), crew = 'k-' + randomBytes(5).toString('hex');
    await db.query(`INSERT INTO operational.rooms (id, name, description, sensitive, tier) VALUES ($1, 'Synthetic crew', 'x', true, 'crew')`, [crew]);
    await db.query(`INSERT INTO operational.crews (id, code, name, theme, language, huddle_time, huddle_weekday, huddle_minute, status, charter_version) VALUES ($1, $2, 'Synthetic crew', 'fatherhood', 'English', 'evening', $3, 1140, 'open', 'v0')`, [crew, randomBytes(8).toString('hex').toUpperCase().replace(/[^A-Z2-9]/g, 'Z').slice(0, 8), (new Date().getUTCDay() + 4) % 7]); // a huddle days off
    for (const x of [g, b.man]) await db.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 'v0')`, [crew, x.id]);
    const ref = (await import('node:crypto')).randomUUID(); expect((await back.askBrother(b.man.id, { ref, to: g.handle, title: 'private words', step: 'When x, I will y.', days: 2 })).ok).toBe(true);
    await db.query(`UPDATE operational.plan_backers SET answer = 'cosigned', answered_at = now(), done_told_at = now() WHERE owner_id = $1`, [b.man.id]);
    const all = await seen(g); expect(all.map((i) => i.text)).toContain('2 things your brothers did wait for you to confirm'); expect(new Set(all.map((i) => i.kind + i.href)).size).toBe(all.length); expect(JSON.stringify(all)).not.toMatch(/private words|tg_/);
    await k.confirmTask(g.id, a.m, first); expect(await line()).toContain('A brother did the step you co-signed. Can you confirm?');
  });

  it('a man who asked for a grootman, until he answers; and nothing at all on a break, while paused, or from a man he muted', async () => {
    const g = await join(), a = await walk(g), other = await join(), ask = (await db.query('INSERT INTO operational.grootman_asks (member_id) VALUES ($1) RETURNING id', [other.id])).rows[0].id;
    await db.query('INSERT INTO operational.grootman_matches (ask_id, grootman_id) VALUES ($1, $2)', [ask, g.id]); await done(g, a.man, a.m); await c.suggest(a.man.id, a.m, day(1), '18:30', false);
    const kinds = async () => (await seen(g)).map((i) => i.href).sort(), all = ['/better-man/tasks/confirm', `/grootman/check-in/${a.m}`, '/grootman/match']; expect(await kinds()).toEqual(all); expect(JSON.stringify(await seen(g))).not.toMatch(/tg_/);
    await mute.setMute(g.id, a.man.handle, true); expect(await kinds()).toEqual(['/grootman/match']); await mute.setMute(g.id, a.man.handle, false);
    expect((await brk.takeBreak(g.id, null)).ok).toBe(true); expect(await kinds()).toEqual([]); await brk.comeBack(g.id); expect(await kinds()).toEqual(['/better-man/tasks/confirm', '/grootman/match']); // F153: a break calls his talks off
    await c.suggest(a.man.id, a.m, day(1), '18:30', false); expect(await kinds()).toEqual(all);
    const report = (await db.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref) VALUES ($1, 'member', $2) RETURNING id`, [a.man.id, g.handle])).rows[0].id; expect(await kinds()).toEqual([]);
    await db.query('DELETE FROM operational.reports WHERE id = $1', [report]); expect(await kinds()).toEqual(all);
  });
});
