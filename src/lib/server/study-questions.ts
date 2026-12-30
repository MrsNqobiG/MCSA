import type pg from 'pg';
import { getPool } from './db';
import { auditEvent } from './audit';
import { leadsOut } from './experts';
import { isQuiet } from './my-reminders';
import { total } from './studies';

/**
 * F395 (ST-26) — the short research question. Operator: at most 3 a day, 7 days in a row, quiet hours, one tap to skip.
 *   - Only a man who joined that study is asked, from the day after his yes, and only questions he could read before it.
 *   - Fixed answers only. Nobody reads them as they come in, so there is no box a man could write trouble into.
 *   - His answer lies in the analytics store under his random number; the link to him lies in the operational one. No credential reads both.
 *   - Staff read totals only, once the study is closed: rounded to 5, never under 10.
 */
export const DAYS = 7, A_DAY = 3, MOST_QUESTIONS = 3, MOST_ASK = 140, MOST_CHOICE = 60, CHOICES = { min: 2, max: 6 };
/** from the end of the usual quiet hours to an hour before they start */
export const TIMES = Array.from({ length: 29 }, (_, i) => 420 + i * 30);
export interface Question { ask: string; choices: string[]; at: number }
export type NoQuestion = 'forbidden' | 'moved' | 'no_ask' | 'few_answers' | 'many_answers' | 'same_answer' | 'too_long' | 'leads_out' | 'bad_time';
type Me = { accountId: string; role: string };
const op = () => getPool('operational'), an = () => getPool('analytics'), UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isAdmin = async (me: Me) => me.role === 'admin' && !!(await op().query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [me.accountId])).rowCount;
const saNow = (now: Date) => { const l = new Date(now.getTime() + 2 * 3_600_000); return { day: l.toISOString().slice(0, 10), minute: l.getUTCHours() * 60 + l.getUTCMinutes() }; };

export function checkQuestions(typed: Question[]): { ok: true; q: Question[] } | { ok: false; reason: NoQuestion } {
  const no = (reason: NoQuestion) => ({ ok: false as const, reason }), line = (s: string) => s.replace(/\s+/g, ' ').trim();
  const q = typed.map((x) => ({ ask: line(x.ask), choices: x.choices.map(line).filter(Boolean), at: x.at })).filter((x) => x.ask || x.choices.length);
  for (const x of q) {
    if (!x.ask) return no('no_ask'); if (x.choices.length < CHOICES.min) return no('few_answers'); if (x.choices.length > CHOICES.max) return no('many_answers');
    if (new Set(x.choices.map((c) => c.toLowerCase())).size !== x.choices.length) return no('same_answer'); if (x.ask.length > MOST_ASK || x.choices.some((c) => c.length > MOST_CHOICE)) return no('too_long');
    if ([x.ask, ...x.choices].some(leadsOut)) return no('leads_out'); if (!TIMES.includes(x.at)) return no('bad_time');
  }
  return q.length > MOST_QUESTIONS ? no('many_answers') : { ok: true, q };
}
/** Draft only. Who changes a question changed the study: a different admin must open it. */
export async function saveQuestions(me: Me, study: string, version: number, typed: Question[]): Promise<{ ok: true } | { ok: false; reason: NoQuestion }> {
  if (!(await isAdmin(me))) return { ok: false, reason: 'forbidden' };
  const c = checkQuestions(typed); if (!c.ok) return c;
  const r = UUID.test(study) && (await op().query(`UPDATE operational.studies SET questions = $3, version = version + 1, made_by = $4 WHERE id = $1 AND version = $2 AND status = 'draft' AND tier = 'B'`, [study, version, JSON.stringify(c.q), me.accountId])).rowCount;
  if (!r) return { ok: false, reason: 'moved' };
  await auditEvent(me.accountId, 'study.questions_written', { study }); return { ok: true };
}

type Row = { study_id: string; title: string; ethics_by: string; questions: Question[]; day: number; done: number[] };
/** the studies he is in whose 7 days are running today */
const running = async (accountId: string, today: string): Promise<Row[]> => (await op().query(
  `SELECT s.id AS study_id, s.title, s.ethics_by, s.questions, $2::date - (p.said_at AT TIME ZONE 'Africa/Johannesburg')::date AS day,
      ARRAY(SELECT a.question::int FROM operational.study_asks a WHERE a.study_id = s.id AND a.account_id = p.account_id AND a.on_day = $2::date) AS done
    FROM operational.study_people p JOIN operational.studies s ON s.id = p.study_id JOIN operational.accounts m ON m.id = p.account_id AND m.role = 'member' AND m.deletion_requested_at IS NULL
    WHERE p.account_id = $1 AND p.session_id IS NULL AND p.said = 'yes' AND s.status = 'open' AND s.questions <> '[]'::jsonb
      AND $2::date - (p.said_at AT TIME ZONE 'Africa/Johannesburg')::date BETWEEN 1 AND ${DAYS} ORDER BY p.said_at, s.id`, [accountId, today])).rows;

export interface Ask { study: string; title: string; by: string; q: number; day: string; ask: string; choices: string[] }
/** The one question to put to him now, or none. */
export async function askNow(accountId: string, now = new Date()): Promise<Ask | null> {
  const { day, minute } = saNow(now), s = await running(accountId, day); if (!s.length) return null;
  const his = (await op().query('SELECT quiet_from, quiet_to FROM operational.my_reminders WHERE account_id = $1', [accountId])).rows[0] ?? { quiet_from: 1320, quiet_to: 420 };
  if (isQuiet(minute, his.quiet_from, his.quiet_to) || (await askedToday(op(), accountId, day)) >= A_DAY) return null;
  const due = s.flatMap((r) => r.questions.map((x, q) => ({ r, x, q }))).filter(({ r, x, q }) => x.at <= minute && !r.done.includes(q)).sort((a, b) => a.x.at - b.x.at)[0];
  return due ? { study: due.r.study_id, title: due.r.title, by: due.r.ethics_by, q: due.q, day, ask: due.x.ask, choices: due.x.choices } : null;
}
const askedToday = async (c: pg.Pool | pg.PoolClient, accountId: string, day: string): Promise<number> => (await c.query('SELECT count(*)::int AS n FROM operational.study_asks WHERE account_id = $1 AND on_day = $2::date', [accountId, day])).rows[0].n;

/** His answer, or his skip (null). The same press twice counts once; the first one stands. */
export async function answerQuestion(accountId: string, a: { study: string; q: number; day: string; choice: number | null }, now = new Date()): Promise<'ok' | 'over'> {
  const { day } = saNow(now); if (a.day !== day) return 'over';
  const c = await op().connect();
  try {
    await c.query('BEGIN');
    // his own row is held until the answer is in: a leaving at the same moment waits, and then deletes this answer too
    const p = (await c.query(`SELECT p.research_id, s.questions, $3::date - (p.said_at AT TIME ZONE 'Africa/Johannesburg')::date AS day FROM operational.study_people p JOIN operational.studies s ON s.id = p.study_id
      WHERE p.study_id = $1 AND p.account_id = $2 AND p.session_id IS NULL AND p.said = 'yes' AND s.status = 'open' FOR UPDATE OF p`, [a.study, accountId, day])).rows[0];
    const q = p?.questions[a.q] as Question | undefined;
    if (!p || !q || p.day < 1 || p.day > DAYS || (a.choice !== null && !q.choices[a.choice])) { await c.query('ROLLBACK'); return 'over'; }
    const had = (await c.query('SELECT 1 FROM operational.study_asks WHERE study_id = $1 AND account_id = $2 AND question = $3 AND on_day = $4::date', [a.study, accountId, a.q, day])).rowCount;
    if (!had) {
      if ((await askedToday(c, accountId, day)) >= A_DAY) { await c.query('ROLLBACK'); return 'over'; }
      await c.query('INSERT INTO operational.study_asks (study_id, account_id, question, on_day) VALUES ($1, $2, $3, $4)', [a.study, accountId, a.q, day]);
      if (a.choice !== null) await an().query('INSERT INTO analytics.study_answers (research_id, study_id, question, day, choice) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING', [p.research_id, a.study, a.q, p.day, a.choice]);
    }
    await c.query('COMMIT'); return 'ok';
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}

export interface MyAnswer { day: number; ask: string; answer: string }
/** his own answers, for him alone: on the study's page and in his data file */
export async function myAnswers(accountId: string, study?: string): Promise<(MyAnswer & { study: string })[]> {
  const p = (await op().query(`SELECT p.research_id, s.title, s.questions FROM operational.study_people p JOIN operational.studies s ON s.id = p.study_id WHERE p.account_id = $1 AND p.research_id IS NOT NULL AND ($2::uuid IS NULL OR s.id = $2)`, [accountId, study ?? null])).rows;
  if (!p.length) return [];
  const by = new Map(p.map((r) => [r.research_id, r])), a = (await an().query('SELECT research_id, question, day, choice FROM analytics.study_answers WHERE research_id = ANY($1) ORDER BY day, question', [p.map((r) => r.research_id)])).rows;
  return a.map((x) => { const s = by.get(x.research_id), q = s.questions[x.question] as Question; return { study: s.title, day: x.day, ask: q.ask, answer: q.choices[x.choice] }; });
}
/** s23: which question was put to him on which day; not whether he answered */
export const putToHimExport = async (accountId: string) => (await op().query(`SELECT s.title AS study, s.questions->a.question::int->>'ask' AS question, a.on_day::text AS day FROM operational.study_asks a JOIN operational.studies s ON s.id = a.study_id WHERE a.account_id = $1 ORDER BY a.on_day, a.question`, [accountId])).rows;
/** He leaves, or his account goes: what he answered goes first, while the number that finds it still exists. If this fails, the link stays and it can be tried again. */
export async function forgetAnswers(c: pg.PoolClient, accountId: string, study?: string, session: string | null = null): Promise<void> {
  const ids = (await c.query(`SELECT research_id FROM operational.study_people WHERE account_id = $1 AND research_id IS NOT NULL AND ($2::uuid IS NULL OR (study_id = $2 AND session_id IS NOT DISTINCT FROM $3::uuid)) FOR UPDATE`, [accountId, study ?? null, session])).rows.map((r) => r.research_id);
  if (ids.length) await an().query('DELETE FROM analytics.study_answers WHERE research_id = ANY($1)', [ids]);
}

export interface Total { ask: string; men: number | null; choices: { choice: string; men: number | null }[] }
/** How many different men gave each answer at least once. Only when the study is closed: watching a number grow could give one man away. */
export async function totalsOf(me: Me, study: string): Promise<Total[]> {
  if (!(await isAdmin(me))) throw new Error('forbidden'); if (!UUID.test(study)) return [];
  const s = (await op().query(`SELECT questions FROM operational.studies WHERE id = $1 AND status = 'closed'`, [study])).rows[0] as { questions: Question[] } | undefined; if (!s?.questions.length) return [];
  const n = (await an().query('SELECT question, choice, count(DISTINCT research_id)::int AS men FROM analytics.study_answers WHERE study_id = $1 GROUP BY GROUPING SETS ((question), (question, choice))', [study])).rows;
  const men = (q: number, c: number | null) => total(n.find((r) => r.question === q && r.choice === c)?.men ?? 0);
  return s.questions.map((x, q) => ({ ask: x.ask, men: men(q, null), choices: x.choices.map((choice, c) => ({ choice, men: men(q, c) })) }));
}
