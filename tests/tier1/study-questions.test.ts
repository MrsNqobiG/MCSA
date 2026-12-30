import { letterRead } from '../helpers/made-up-letter';
import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F395 (ST-26): the short research question. Real database, both stores with their own credentials. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_ANALYTICS && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 study-questions SKIPPED: databases not configured. Not closable on a skip.');
const at = (day: number, hm: string) => new Date(Date.parse(`2027-05-01T${hm}:00+02:00`) + day * 86_400_000); // he joins on day 0
const Q = [{ ask: 'How did you sleep?', choices: ['Badly', 'So so', 'Well'], at: 480 }, { ask: 'Did you eat today?', choices: ['Yes', 'No'], at: 780 }, { ask: 'Did you talk to somebody today?', choices: ['Yes', 'No'], at: 1140 }];

describe.skipIf(!HAVE_DB)('short research questions (Tier 1)', () => {
  let T: typeof import('../../src/lib/server/studies'), X: typeof import('../../src/lib/server/study-questions'), db: pg.Client; type Me = { accountId: string; role: string }; let a: Me, b: Me;
  const one = async (role = 'member'): Promise<Me> => ({ role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, ['sq_' + randomBytes(5).toString('hex'), role])).rows[0].id });
  const draft = async (q = Q) => { const r = await T.startStudy(a, 'B', 'Made-up question study'); if (!r.ok) throw new Error(r.reason); await T.saveStudy(a, r.id, 1, { title: 'Made-up question study', about: 'x', collects: 'x', ethicsBy: 'Made-up ethics committee', ethicsRef: 'MADE-UP-2' }); expect(await X.saveQuestions(a, r.id, 2, q)).toEqual({ ok: true }); return r.id; };
  const open = async (q = Q) => { const id = await draft(q); await letterRead(a, b, id); expect(await T.openStudy(b, id, 3, 'I read the letter.')).toEqual({ ok: true }); return id; };
  const join = async (id: string, m?: Me) => { m ??= await one(); expect(await T.answerStudy(m, id, null, true, 3)).toEqual({ ok: true }); await db.query('UPDATE operational.study_people SET said_at = $3 WHERE study_id = $1 AND account_id = $2', [id, m.accountId, at(0, '12:00')]); return m; };
  const say = (m: Me, study: string, q: number, day: number, choice: number | null, hm = '20:00') => X.answerQuestion(m.accountId, { study, q, day: at(day, hm).toISOString().slice(0, 10), choice }, at(day, hm));
  const kept = async (study: string) => (await db.query('SELECT question, day, choice FROM analytics.study_answers WHERE study_id = $1 ORDER BY day, question', [study])).rows;
  beforeAll(async () => {
    T = await import('../../src/lib/server/studies'); X = await import('../../src/lib/server/study-questions'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [a, b] = [await one('admin'), await one('admin')];
    return async () => { await db.query(`DELETE FROM analytics.study_answers WHERE study_id IN (SELECT id FROM operational.studies WHERE title = 'Made-up question study')`); await db.query(`DELETE FROM operational.studies WHERE title = 'Made-up question study'`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'sq\\_%'`); await db.end(); };
  });

  it('only fixed answers, only in a draft, only by an admin; who writes a question can\'t open the study', async () => {
    const bad = (x: object) => X.checkQuestions([{ ...Q[0], ...x }]); expect(bad({ choices: ['Yes'] })).toEqual({ ok: false, reason: 'few_answers' }); expect(bad({ choices: ['Yes', 'yes'] })).toEqual({ ok: false, reason: 'same_answer' }); expect(bad({ choices: 'abcdefg'.split('') })).toEqual({ ok: false, reason: 'many_answers' });
    expect(bad({ ask: '' })).toEqual({ ok: false, reason: 'no_ask' }); expect(bad({ ask: 'Find us on WhatsApp' })).toEqual({ ok: false, reason: 'leads_out' }); expect(bad({ at: 1320 })).toEqual({ ok: false, reason: 'bad_time' }); expect(bad({ at: 481 })).toEqual({ ok: false, reason: 'bad_time' }); expect(bad({ ask: 'x'.repeat(141) })).toEqual({ ok: false, reason: 'too_long' });
    const id = await draft(); for (const who of [await one(), await one('expert'), await one('moderator'), { accountId: (await one()).accountId, role: 'admin' }]) { expect(await X.saveQuestions(who, id, 3, [])).toEqual({ ok: false, reason: 'forbidden' }); await expect(X.totalsOf(who, id)).rejects.toThrow('forbidden'); }
    expect(await T.openStudy(a, id, 3, 'x')).toEqual({ ok: false, reason: 'yours' }); expect(await X.saveQuestions(b, id, 2, [])).toEqual({ ok: false, reason: 'moved' }); await letterRead(a, b, id); expect(await T.openStudy(b, id, 3, 'x')).toEqual({ ok: true }); expect(await X.saveQuestions(a, id, 3, [])).toEqual({ ok: false, reason: 'moved' });
    const c = await T.startStudy(a, 'C', 'Made-up question study'); if (c.ok) expect(await X.saveQuestions(a, c.id, 1, Q)).toEqual({ ok: false, reason: 'moved' }); await expect(db.query(`UPDATE operational.studies SET questions = '[1,2,3,4]' WHERE id = $1`, [id])).rejects.toThrow('check constraint');
  });

  it('asks from the day after his yes, for 7 days, each question once a day from its time; a man who did not join is never asked', async () => {
    const id = await open(), m = await join(id), q = async (d: number, hm: string) => (await X.askNow(m.accountId, at(d, hm)))?.q ?? null;
    expect(await X.askNow((await one()).accountId, at(1, '20:00'))).toBeNull(); expect([await q(0, '20:00'), await q(1, '07:30'), await q(1, '08:00'), await q(7, '20:00'), await q(8, '08:00')]).toEqual([null, null, 0, 0, null]);
    expect(await say(m, id, 0, 1, 2, '08:05')).toBe('ok'); expect([await q(1, '12:59'), await q(1, '13:00')]).toEqual([null, 1]); expect(await say(m, id, 1, 1, null, '13:05')).toBe('ok'); expect([await q(1, '13:06'), await q(1, '19:00'), await q(2, '08:00')]).toEqual([null, 2, 0]);
    expect(await kept(id)).toEqual([{ question: 0, day: 1, choice: 2 }]); // a skip leaves no answer
    await T.closeStudy(a, id); expect(await q(2, '20:00')).toBeNull(); expect(await say(m, id, 0, 2, 1)).toBe('over');
  });

  it('never in his quiet hours, his own if he set them; never more than 3 a day across all his studies', async () => {
    const id = await open([{ ...Q[0], at: 420 }, Q[1], Q[2]]), m = await join(id), other = await open(); await join(other, m);
    expect(await X.askNow(m.accountId, at(1, '22:00'))).toBeNull(); expect(await X.askNow(m.accountId, at(1, '21:59'))).not.toBeNull();
    await db.query(`INSERT INTO operational.my_reminders (account_id, at_minute, quiet_from, quiet_to) VALUES ($1, 1080, 1200, 600)`, [m.accountId]); expect(await X.askNow(m.accountId, at(1, '09:59'))).toBeNull(); expect(await X.askNow(m.accountId, at(1, '20:00'))).toBeNull(); expect(await X.askNow(m.accountId, at(1, '10:00'))).toMatchObject({ study: id, q: 0 });
    for (const q of [0, 1, 2]) expect(await say(m, id, q, 1, 0, '19:30')).toBe('ok'); expect(await X.askNow(m.accountId, at(1, '19:30'))).toBeNull(); expect(await say(m, other, 0, 1, 0, '19:30')).toBe('over'); expect(await kept(other)).toEqual([]);
  });

  it('the same press twice counts once and the first stands; an answer that is not on the list, or for another day, is refused', async () => {
    const id = await open(), m = await join(id); expect((await Promise.all([say(m, id, 0, 1, 1), say(m, id, 0, 1, 1), say(m, id, 0, 1, 1)])).every((x) => x === 'ok')).toBe(true); await say(m, id, 0, 1, 2); expect(await kept(id)).toEqual([{ question: 0, day: 1, choice: 1 }]);
    expect(await say(m, id, 1, 1, 2)).toBe('over'); expect(await say(await one(), id, 0, 1, 0)).toBe('over'); expect(await X.answerQuestion(m.accountId, { study: id, q: 1, day: '2027-05-01', choice: 0 }, at(1, '20:00'))).toBe('over'); expect(await kept(id)).toHaveLength(1);
  });

  it('no credential reads both his answer and whose it is, and the row holds no name and no time', async () => {
    const id = await open(), m = await join(id); await say(m, id, 0, 1, 1); const row = (await db.query('SELECT * FROM analytics.study_answers WHERE study_id = $1', [id])).rows[0]; expect(JSON.stringify(row)).not.toContain(m.accountId); expect(Object.values(row).some((v) => v instanceof Date)).toBe(false);
    for (const [url, sql] of [[process.env.PG_URL_OPERATIONAL, 'SELECT 1 FROM analytics.study_answers'], [process.env.PG_URL_ANALYTICS, 'SELECT 1 FROM operational.study_people'], [process.env.PG_URL_ANALYTICS, 'UPDATE analytics.study_answers SET choice = 0']]) { const c = new pg.Client({ connectionString: url }); await c.connect(); try { await expect(c.query(sql as string)).rejects.toThrow('permission denied'); } finally { await c.end(); } }
    const log = JSON.stringify((await db.query('SELECT event_type, meta FROM audit.log WHERE actor = $1', [m.accountId])).rows); expect(log).not.toContain('sleep'); expect(log).not.toContain(id);
  });

  it('he sees his own answers, on the page and in his data file; leaving deletes them, also while he is answering', async () => {
    const id = await open(), m = await join(id), n = await join(id); await say(m, id, 0, 1, 2); await say(n, id, 0, 1, 0); expect(await X.myAnswers(m.accountId, id)).toEqual([{ study: 'Made-up question study', day: 1, ask: 'How did you sleep?', answer: 'Well' }]);
    const file = JSON.stringify((await (await import('../../src/lib/server/rights')).exportData(m.accountId)).studyAnswers); expect(file).toContain('How did you sleep?'); expect(file).not.toContain('Badly');
    await Promise.all([say(m, id, 1, 1, 0), T.leaveStudy(m, id, null), say(m, id, 2, 1, 0)]); expect(await kept(id)).toEqual([{ question: 0, day: 1, choice: 0 }]); expect(await X.myAnswers(m.accountId)).toEqual([]);
    expect((await db.query('SELECT 1 FROM operational.study_asks WHERE account_id = $1', [m.accountId])).rowCount).toBe(0); expect(await X.askNow(m.accountId, at(1, '20:00'))).toBeNull();
  });

  it('deleting his account deletes his answers', async () => {
    const id = await open(), m = await join(id); await say(m, id, 0, 1, 1); await db.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days' WHERE id = $1`, [m.accountId]); expect((await (await import('../../src/lib/server/rights')).purgeDueDeletions()).purged).toContain(m.accountId); expect(await kept(id)).toEqual([]);
  });

  it('staff read totals only once the study is closed, rounded to 5, and nothing under 10', async () => {
    const id = await open(), men = await Promise.all(Array.from({ length: 13 }, () => join(id))); for (const [i, m] of men.entries()) { await say(m, id, 0, 1, i < 12 ? 2 : 0); await say(m, id, 0, 2, 2); }
    expect(await X.totalsOf(a, id)).toEqual([]); await T.closeStudy(a, id); const t = await X.totalsOf(a, id); expect(t[0]).toEqual({ ask: 'How did you sleep?', men: 15, choices: [{ choice: 'Badly', men: null }, { choice: 'So so', men: null }, { choice: 'Well', men: 15 }] }); expect(t[1].men).toBeNull();
  });
});
