import { getPool } from './db';
import { auditEvent } from './audit';
import { bannedNow } from './bans';
import { leadsOut } from './experts';
import { lines, notify } from './notifications';
import { letterOf } from './study-letter';
import { forgetAnswers, type Question } from './study-questions';

/**
 * F270 (RS-02, ST-10, ST-11, ST-12, ST-13): the study register and each man's own say.
 * One admin writes a study down; a different one opens it, after saying how he checked the ethics approval. Its words can't change after that.
 * A man is never picked: every open study stands on one page, and nothing is sent to him. His yes makes a random research ID that no page, file or
 * function here gives out. Leaving destroys it. Staff see how many joined, rounded to 5 and never under 10, and never who.
 * F400: it opens only for an admin who has opened the ethics letter that is there now (study-letter.ts).
 * F395: a study may carry short questions with fixed answers (study-questions.ts); leaving deletes his answers. There is no recording and no export of rows.
 */
export const FEWEST = 10, ROUND = 5; // decided: cells under 10 hidden, the rest rounded to 5
export const MOST = { title: 80, about: 1200, collects: 600, by: 120, ref: 80, how: 300, format: 120, recorded: 200 };
export const ASKS = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7'] as const;
type Me = { accountId: string; role: string };
export type Tier = 'B' | 'C';
export interface Words { title: string; about: string; collects: string; ethicsBy: string; ethicsRef: string; /** which of the research questions (R1 to R7) it answers */ answers?: string[] }
export type No = 'forbidden' | 'gone' | 'moved' | 'no_title' | 'too_long' | 'leads_out' | 'not_ready' | 'no_check' | 'no_letter' | 'not_read' | 'yours' | 'past' | 'banned' | 'staff';
type Said = { ok: true } | { ok: false; reason: No };
const no = (reason: No) => ({ ok: false as const, reason }), op = () => getPool('operational');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isAdmin = async (me: Me) => me.role === 'admin' && !!(await op().query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [me.accountId])).rowCount;
export const total = (n: number): number | null => (n < FEWEST ? null : Math.round(n / ROUND) * ROUND);

export interface Session { id: string; at: string; format: string; recorded: string }
export interface Study extends Words { questions: Question[]; id: string; tier: Tier; version: number; status: 'draft' | 'open' | 'closed'; checkedHow: string; mine: boolean; openedAt: string | null; joined: number | null; sessions: (Session & { joined: number | null; past: boolean })[] }
type Row = { questions: Question[]; id: string; tier: Tier; title: string; about: string; collects: string; ethics_by: string; ethics_ref: string; answers: string[]; checked_how: string; version: number; status: Study['status']; made_by: string | null; opened_at: Date | null };
const words = (r: Row): Words => ({ title: r.title, about: r.about, collects: r.collects, ethicsBy: r.ethics_by, ethicsRef: r.ethics_ref, answers: r.answers });

function check(w: Words): { ok: true; w: Words } | { ok: false; reason: No } {
  const line = (s: string) => s.replace(/\s+/g, ' ').trim(), text = (s: string) => s.replace(/\r\n/g, '\n').trim(), c = { title: line(w.title), about: text(w.about), collects: text(w.collects), ethicsBy: line(w.ethicsBy), ethicsRef: line(w.ethicsRef), answers: ASKS.filter((x) => w.answers?.includes(x)) };
  if (!c.title) return no('no_title'); if (c.title.length > MOST.title || c.about.length > MOST.about || c.collects.length > MOST.collects || c.ethicsBy.length > MOST.by || c.ethicsRef.length > MOST.ref) return no('too_long');
  return [c.title, c.about, c.collects, c.ethicsBy].some(leadsOut) ? no('leads_out') : { ok: true, w: c };
}

/* ---- the register (RS-02) ---- */
export async function startStudy(me: Me, tier: Tier, title: string): Promise<{ ok: true; id: string } | { ok: false; reason: No }> {
  if (!(await isAdmin(me))) return no('forbidden'); const c = check({ title, about: '', collects: '', ethicsBy: '', ethicsRef: '' }); if (!c.ok) return c;
  const { id } = (await op().query('INSERT INTO operational.studies (tier, title, made_by) VALUES ($1, $2, $3) RETURNING id', [tier, c.w.title, me.accountId])).rows[0]; await auditEvent(me.accountId, 'study.written', { study: id }); return { ok: true, id };
}
/** who last changed the words is who wrote it down: a different admin must open it */
export async function saveStudy(me: Me, id: string, version: number, w: Words): Promise<Said> {
  if (!(await isAdmin(me))) return no('forbidden'); const c = check(w); if (!c.ok) return c; if (!UUID.test(id)) return no('gone'); const x = c.w;
  return (await op().query(`UPDATE operational.studies SET title = $3, about = $4, collects = $5, ethics_by = $6, ethics_ref = $7, version = version + 1, made_by = $8, answers = $9 WHERE id = $1 AND version = $2 AND status = 'draft'`, [id, version, x.title, x.about, x.collects, x.ethicsBy, x.ethicsRef, me.accountId, x.answers])).rowCount ? { ok: true } : no('moved');
}
/** F482: drafts that have everything, the letter too, and wait for a second admin */
export const studiesReady = async (): Promise<number> => (await op().query(`SELECT count(*)::int AS n FROM operational.studies s WHERE s.status = 'draft' AND s.about <> '' AND s.collects <> '' AND s.ethics_by <> '' AND s.ethics_ref <> '' AND EXISTS (SELECT 1 FROM operational.study_letters l WHERE l.study_id = s.id)`)).rows[0].n;
export async function openStudy(me: Me, id: string, version: number, how: string): Promise<Said> {
  const h = how.trim(); if (!(await isAdmin(me))) return no('forbidden'); if (!h) return no('no_check'); if (h.length > MOST.how) return no('too_long'); if (!UUID.test(id)) return no('gone');
  const s = (await op().query('SELECT * FROM operational.studies WHERE id = $1', [id])).rows[0] as Row | undefined; if (!s) return no('gone'); if (s.status !== 'draft' || s.version !== version) return no('moved'); if (s.made_by === me.accountId) return no('yours');
  if (!(s.about && s.collects && s.ethics_by && s.ethics_ref)) return no('not_ready');
  const l = await letterOf(me, id); if (!l) return no('no_letter'); if (!l.read) return no('not_read');
  if (!(await op().query(`UPDATE operational.studies SET status = 'open', checked_how = $3, opened_by = $4, opened_at = now() WHERE id = $1 AND version = $2 AND status = 'draft' AND made_by IS DISTINCT FROM $4`, [id, version, h, me.accountId])).rowCount) return no('moved');
  await auditEvent(me.accountId, 'study.opened', { study: id }); if (s.made_by) void notify(s.made_by, 'System', lines.studyOpened(), id, 'studyOpened').catch(() => {}); return { ok: true }; // F482
}
/** one admin is enough to stop a study: nobody can join any more */
export async function closeStudy(me: Me, id: string): Promise<boolean> {
  if (!(await isAdmin(me)) || !UUID.test(id)) return false; const ok = !!(await op().query(`UPDATE operational.studies SET status = 'closed', closed_at = now() WHERE id = $1 AND status = 'open'`, [id])).rowCount; if (ok) await auditEvent(me.accountId, 'study.closed', { study: id }); return ok;
}
export async function dropStudy(me: Me, id: string): Promise<boolean> {
  if (!(await isAdmin(me)) || !UUID.test(id)) return false; const ok = !!(await op().query(`DELETE FROM operational.studies WHERE id = $1 AND status = 'draft'`, [id])).rowCount; if (ok) await auditEvent(me.accountId, 'study.dropped', { study: id }); return ok;
}
export async function addSession(me: Me, id: string, at: Date, format: string, recorded: string): Promise<Said> {
  const f = format.trim(), r = recorded.trim(); if (!(await isAdmin(me))) return no('forbidden'); if (!f || !r) return no('not_ready'); if (f.length > MOST.format || r.length > MOST.recorded) return no('too_long'); if (leadsOut(f) || leadsOut(r)) return no('leads_out'); if (!(at.getTime() > Date.now())) return no('past'); if (!UUID.test(id)) return no('gone');
  if (!(await op().query(`INSERT INTO operational.study_sessions (study_id, starts_at, format, recorded) SELECT id, $2, $3, $4 FROM operational.studies WHERE id = $1 AND tier = 'C' AND status = 'open'`, [id, at, f, r])).rowCount) return no('moved');
  await auditEvent(me.accountId, 'study.session_added', { study: id }); return { ok: true };
}
/** what an admin reads: the words and rounded totals, never who */
export const STUDIES_PAGE = 50;
export async function register(me: Me, id?: string, most = STUDIES_PAGE): Promise<Study[]> {
  if (!(await isAdmin(me))) throw new Error('forbidden'); if (id !== undefined && !UUID.test(id)) return [];
  const s = (await op().query(`SELECT * FROM operational.studies WHERE $1::uuid IS NULL OR id = $1 ORDER BY (status = 'draft') DESC, captured_at DESC, id LIMIT $2`, [id ?? null, most])).rows as Row[], ids = s.map((r) => r.id);
  const [t, n] = await Promise.all([op().query('SELECT * FROM operational.study_sessions WHERE study_id = ANY($1) ORDER BY starts_at', [ids]), op().query(`SELECT study_id, session_id, count(*)::int AS n FROM operational.study_people WHERE study_id = ANY($1) AND said = 'yes' GROUP BY 1, 2`, [ids])]);
  const by = new Map(n.rows.map((r) => [`${r.study_id}|${r.session_id ?? ''}`, r.n as number]));
  return s.map((r) => ({ id: r.id, tier: r.tier, questions: r.questions, ...words(r), version: r.version, status: r.status, checkedHow: r.checked_how, mine: r.made_by === me.accountId, openedAt: r.opened_at?.toISOString() ?? null, joined: total(by.get(`${r.id}|`) ?? 0),
    sessions: t.rows.filter((x) => x.study_id === r.id).map((x) => ({ id: x.id, at: x.starts_at.toISOString(), format: x.format, recorded: x.recorded, joined: total(by.get(`${r.id}|${x.id}`) ?? 0), past: x.starts_at.getTime() <= Date.now() })) }));
}

/* ---- his own say (ST-10 to ST-13) ---- */
export interface Mine extends Words { questions: Question[]; id: string; tier: Tier; version: number; closed: boolean; said: 'yes' | 'no' | null; at: string | null; sessions: (Session & { said: 'yes' | 'no' | null; past: boolean })[] }
/** every open study, and the ones he is in. One he said no to is not shown again, except when he opens it himself by its address. */
export async function studiesFor(accountId: string, id?: string): Promise<Mine[]> {
  if (id !== undefined && !UUID.test(id)) return [];
  const [s, p] = await Promise.all([op().query(`SELECT * FROM operational.studies s WHERE ($2::uuid IS NULL OR s.id = $2) AND (s.status = 'open' OR (s.status = 'closed' AND EXISTS (SELECT 1 FROM operational.study_people p WHERE p.study_id = s.id AND p.account_id = $1 AND p.said = 'yes'))) ORDER BY s.opened_at DESC LIMIT 100`, [accountId, id ?? null]), op().query('SELECT study_id, session_id, said, said_at FROM operational.study_people WHERE account_id = $1', [accountId])]);
  const t = (await op().query('SELECT * FROM operational.study_sessions WHERE study_id = ANY($1) ORDER BY starts_at', [s.rows.map((r) => r.id)])).rows, his = (st: string, se: string | null) => p.rows.find((x) => x.study_id === st && x.session_id === se);
  const all = (s.rows as Row[]).map((r): Mine => ({ id: r.id, tier: r.tier, questions: r.questions, ...words(r), version: r.version, closed: r.status === 'closed', said: his(r.id, null)?.said ?? null, at: his(r.id, null)?.said_at.toISOString() ?? null,
    sessions: t.filter((x) => x.study_id === r.id).map((x) => ({ id: x.id, at: x.starts_at.toISOString(), format: x.format, recorded: x.recorded, said: his(r.id, x.id)?.said ?? null, past: x.starts_at.getTime() <= Date.now() })).filter((x) => !x.past || x.said === 'yes') }));
  return id ? all : all.filter((x) => x.said !== 'no' && (x.tier === 'B' || x.sessions.some((y) => y.said !== 'no')));
}
/** his yes or no: to the study (B), or to one session of it (C), under the words he read. The same answer twice is one answer. */
export async function answerStudy(me: Me, id: string, sessionId: string | null, yes: boolean, version: number): Promise<Said> {
  if (me.role !== 'member') return no('staff'); if (!UUID.test(id) || (sessionId !== null && !UUID.test(sessionId))) return no('gone'); if (yes && (await bannedNow(me.accountId))) return no('banned');
  const r = await op().query(`INSERT INTO operational.study_people AS p (study_id, session_id, account_id, said, research_id, version)
      SELECT s.id, $2::uuid, a.id, CASE WHEN $4 THEN 'yes' ELSE 'no' END, CASE WHEN $4 THEN gen_random_uuid() END, s.version FROM operational.studies s JOIN operational.accounts a ON a.id = $3 AND a.role = 'member' AND a.deletion_requested_at IS NULL
      WHERE s.id = $1 AND s.status = 'open' AND s.version = $5 AND (s.tier = 'B') = ($2::uuid IS NULL) AND ($2::uuid IS NULL OR EXISTS (SELECT 1 FROM operational.study_sessions t WHERE t.id = $2 AND t.study_id = s.id AND t.starts_at > now()))
      ON CONFLICT (study_id, session_id, account_id) DO UPDATE SET said = EXCLUDED.said, research_id = CASE WHEN p.said = EXCLUDED.said THEN p.research_id ELSE EXCLUDED.research_id END, version = EXCLUDED.version, said_at = CASE WHEN p.said = EXCLUDED.said THEN p.said_at ELSE now() END
      RETURNING said_at = now() AS fresh`, [id, sessionId, me.accountId, yes, version]);
  if (!r.rowCount) return no('moved'); if (r.rows[0].fresh) await auditEvent(me.accountId, yes ? 'study.joined' : 'study.said_no', {}); return { ok: true }; // never which one
}
/** ST-13: his answers are deleted and the link is destroyed, and he is not asked again. It works for a closed study too, and while he is banned. */
export async function leaveStudy(me: Me, id: string, sessionId: string | null): Promise<boolean> {
  if (!UUID.test(id) || (sessionId !== null && !UUID.test(sessionId))) return false;
  const c = await op().connect(); let ok = false;
  try {
    await c.query('BEGIN'); await forgetAnswers(c, me.accountId, id, sessionId); // F395: first, while the number that finds them still exists
    ok = !!(await c.query(`UPDATE operational.study_people SET said = 'no', research_id = NULL, said_at = now() WHERE study_id = $1 AND session_id IS NOT DISTINCT FROM $2::uuid AND account_id = $3 AND said = 'yes'`, [id, sessionId, me.accountId])).rowCount;
    if (sessionId === null) await c.query('DELETE FROM operational.study_asks WHERE study_id = $1 AND account_id = $2', [id, me.accountId]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  if (ok) await auditEvent(me.accountId, 'study.left', {}); return ok;
}
/** s23: what he said to which study, and his own answers. The research ID is left out: with it, his file could tie him to a study's rows. */
export const studiesExport = async (accountId: string) => (await op().query('SELECT s.title, s.ethics_ref AS "ethicsReference", t.starts_at AS "session", p.said, p.said_at AS at, p.version AS "wordsVersion" FROM operational.study_people p JOIN operational.studies s ON s.id = p.study_id LEFT JOIN operational.study_sessions t ON t.id = p.session_id WHERE p.account_id = $1 ORDER BY p.said_at', [accountId])).rows;
