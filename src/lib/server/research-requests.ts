import { createHmac, randomBytes } from 'node:crypto';
import { applyDisclosureRule, MAX_SHARE } from '$lib/research-workspace.js';
import { getPool } from './db';
import { env } from './env';
import { auditEvent } from './audit';
import { askSecond, tellFirst } from './releases';

/**
 * F271 (N76): a researcher sends code for one open study, through a link an admin gives him, and gets back only a checked table.
 * The app never runs his code: a person does, on made-up data. One admin puts the table through the checks, a different one releases it.
 * What goes in is checked at once and only the checked table is stored, so nobody can read a small number later, not even in the database.
 */
export const MOST = { team: 80, question: 400, code: 20_000, method: 400, note: 300, table: 8000, rows: 40, label: 80 }, LINK_DAYS = 30;
type Me = { accountId: string; role: string };
export type State = 'waiting' | 'submitted' | 'running' | 'checking' | 'released' | 'refused';
export interface Row { label: string; n: number | null }
export type No = 'forbidden' | 'gone' | 'moved' | 'not_ready' | 'too_long' | 'bad_table' | 'no_totals' | 'dominant' | 'overlaps' | 'yours' | 'no_reason';
type Said = { ok: true } | { ok: false; reason: No };
const no = (reason: No) => ({ ok: false as const, reason }), op = () => getPool('operational');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isAdmin = async (me: Me) => me.role === 'admin' && !!(await op().query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [me.accountId])).rowCount;
const hashOf = (code: string) => createHmac('sha256', env().SESSION_SECRET).update('mcsa-research-request:' + code).digest('hex');
const same = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * One line per group: "name, count". Under 10 is hidden (a zero too), the rest is rounded to 5. If only one group is hidden, the next smallest is
 * hidden with it, or the total from elsewhere would give it away. No totals and no percentages.
 * F449: refused when nearly all the men are in one group, because whoever knows that a man is in the table then knows his answer. One group alone is only a count.
 */
export function checkTable(text: string): { ok: true; rows: Row[] } | { ok: false; reason: No } {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean); if (!lines.length || lines.length > MOST.rows) return no('bad_table');
  const raw: { label: string; n: number }[] = [];
  for (const l of lines) { const m = /^(.+?)\s*,\s*(\d{1,7})$/.exec(l); if (!m || m[1].length > MOST.label || raw.some((r) => same(r.label) === same(m[1]))) return no('bad_table'); if (/\b(totals?|all|sum|everyone)\b/i.test(m[1])) return no('no_totals'); raw.push({ label: m[1], n: Number(m[2]) }); }
  if (raw.length > 1 && Math.max(...raw.map((r) => r.n)) > MAX_SHARE * raw.reduce((s, r) => s + r.n, 0)) return no('dominant');
  const rows = raw.map((r): Row => ({ label: r.label, n: applyDisclosureRule(r.n).rounded })), shown = raw.map((r, i) => ({ i, n: r.n })).filter((x) => rows[x.i].n !== null).sort((x, y) => x.n - y.n);
  if (rows.length - shown.length === 1 && shown.length) rows[shown[0].i].n = null;
  return { ok: true, rows };
}
/** the same group with another number, already out in this study */
const clash = (rows: Row[], out: Row[][]) => out.flat().some((o) => rows.some((r) => same(r.label) === same(o.label) && r.n !== o.n));

/* ---- the researcher's side: the link is all he has ---- */
export interface Seen { state: State | 'over'; study: string; ethicsRef: string; team: string; question: string; method: string | null; rows: Row[] | null; note: string | null }
export async function readRequest(code: string): Promise<Seen | null> {
  const r = (await op().query('SELECT r.*, r.runs_out_at <= now() AS late, s.title, s.ethics_ref, s.status FROM operational.research_requests r JOIN operational.studies s ON s.id = r.study_id WHERE r.code_hash = $1', [hashOf(code)])).rows[0]; if (!r) return null; const out = r.state === 'released';
  return { state: r.state === 'waiting' && (r.late || r.status !== 'open') ? 'over' : r.state, study: r.title, ethicsRef: r.ethics_ref, team: r.team, question: r.question, method: out ? r.method : null, rows: out ? r.rows : null, note: r.state === 'refused' ? r.note : null };
}
export async function sendCode(link: string, question: string, code: string): Promise<Said> {
  const q = question.trim(), c = code.replace(/\r\n/g, '\n').trim(); if (!q || !c) return no('not_ready'); if (q.length > MOST.question || c.length > MOST.code) return no('too_long');
  const r = (await op().query(`UPDATE operational.research_requests r SET state = 'submitted', question = $2, code = $3, sent_at = now() FROM operational.studies s WHERE r.code_hash = $1 AND r.state = 'waiting' AND r.runs_out_at > now() AND s.id = r.study_id AND s.status = 'open' RETURNING r.id`, [hashOf(link), q, c])).rows[0];
  if (!r) return no('moved'); await auditEvent('system', 'research.code_sent', { request: r.id }); return { ok: true };
}

/* ---- the admins' side ---- */
export async function makeRequest(me: Me, studyId: string, team: string): Promise<{ ok: true; id: string; code: string } | { ok: false; reason: No }> {
  const t = team.replace(/\s+/g, ' ').trim(); if (!(await isAdmin(me))) return no('forbidden'); if (!t) return no('not_ready'); if (t.length > MOST.team) return no('too_long'); if (!UUID.test(studyId)) return no('gone'); const code = randomBytes(24).toString('base64url');
  const r = (await op().query(`INSERT INTO operational.research_requests (study_id, code_hash, team, made_by, runs_out_at) SELECT id, $2, $3, $4, now() + make_interval(days => $5) FROM operational.studies WHERE id = $1 AND status = 'open' RETURNING id`, [studyId, hashOf(code), t, me.accountId, LINK_DAYS])).rows[0];
  if (!r) return no('moved'); await auditEvent(me.accountId, 'research.link_made', { request: r.id }); return { ok: true, id: r.id, code }; // never the link
}
export interface Request { id: string; studyId: string; study: string; team: string; state: State; late: boolean; question: string; code: string; method: string; rows: Row[] | null; note: string; mine: boolean }
const shape = (me: Me) => (r: Record<string, never>): Request => ({ id: r.id, studyId: r.study_id, study: r.title, team: r.team, state: r.state, late: r.late, question: r.question, code: r.code, method: r.method, rows: r.rows, note: r.note, mine: r.checked_by === me.accountId });
const READ = 'SELECT r.*, r.runs_out_at <= now() AS late, s.title FROM operational.research_requests r JOIN operational.studies s ON s.id = r.study_id WHERE';
export async function requestsOf(me: Me, studyId: string): Promise<Request[]> { if (!(await isAdmin(me))) throw new Error('forbidden'); return UUID.test(studyId) ? (await op().query(`${READ} r.study_id = $1 ORDER BY r.captured_at DESC LIMIT 200`, [studyId])).rows.map(shape(me)) : []; }
/** F376 (RS-01): every question that was asked of the numbers, of every study: the ones that wait for a person here first, then the newest. The code and the table are on the request's own page. */
export interface Asked { id: string; study: string; team: string; question: string; state: State; late: boolean; at: string }
export const LOG_PAGE = 20;
export async function requestLog(me: Me, page = 1): Promise<{ list: Asked[]; total: number; open: number }> {
  if (!(await isAdmin(me))) throw new Error('forbidden');
  const [r, n] = await Promise.all([op().query(`${READ} true ORDER BY (r.state IN ('submitted', 'running', 'checking')) DESC, r.captured_at DESC, r.id LIMIT ${LOG_PAGE} OFFSET $1`, [(page - 1) * LOG_PAGE]), op().query(`SELECT count(*)::int AS n, count(*) FILTER (WHERE state IN ('submitted', 'running', 'checking'))::int AS open FROM operational.research_requests`)]);
  return { list: r.rows.map((x) => ({ id: x.id, study: x.title, team: x.team, question: x.question, state: x.state, late: x.late, at: x.captured_at.toISOString() })), total: n.rows[0].n, open: n.rows[0].open };
}
export async function requestFor(me: Me, id: string): Promise<Request | null> { if (!(await isAdmin(me))) throw new Error('forbidden'); return UUID.test(id) ? ((await op().query(`${READ} r.id = $1`, [id])).rows.map(shape(me))[0] ?? null) : null; }
/** a person runs it, on made-up data, outside the app */
export async function startRun(me: Me, id: string): Promise<boolean> {
  if (!(await isAdmin(me)) || !UUID.test(id)) return false; const ok = !!(await op().query(`UPDATE operational.research_requests SET state = 'running' WHERE id = $1 AND state = 'submitted'`, [id])).rowCount; if (ok) await auditEvent(me.accountId, 'research.run_started', { request: id }); return ok;
}
const released = async (q: { query: (s: string, v: unknown[]) => Promise<{ rows: { rows: Row[] }[] }> }, id: string) => (await q.query(`SELECT o.rows FROM operational.research_requests o JOIN operational.research_requests r ON r.study_id = o.study_id WHERE r.id = $1 AND o.id <> $1 AND o.state = 'released'`, [id])).rows.map((x) => x.rows);
export async function setResult(me: Me, id: string, method: string, table: string): Promise<Said> {
  const m = method.trim(); if (!(await isAdmin(me))) return no('forbidden'); if (!m) return no('not_ready'); if (m.length > MOST.method || table.length > MOST.table) return no('too_long'); if (!UUID.test(id)) return no('gone'); const t = checkTable(table); if (!t.ok) return t; if (clash(t.rows, await released(op(), id))) return no('overlaps');
  if (!(await op().query(`UPDATE operational.research_requests SET state = 'checking', method = $2, rows = $3, checked_by = $4 WHERE id = $1 AND state = 'running'`, [id, m, JSON.stringify(t.rows), me.accountId])).rowCount) return no('moved');
  await auditEvent(me.accountId, 'research.checked', { request: id }); await askSecond(me.accountId); return { ok: true };
}
/** the second admin. Releases of one study go one at a time, so two that waited together can't both slip past the overlap check. */
export async function release(me: Me, id: string): Promise<Said> {
  let first: string | null = null; if (!(await isAdmin(me))) return no('forbidden'); if (!UUID.test(id)) return no('gone'); const c = await op().connect(), out = async (r: Said) => { await c.query('ROLLBACK'); return r; };
  try {
    await c.query('BEGIN'); await c.query('SELECT 1 FROM operational.studies WHERE id = (SELECT study_id FROM operational.research_requests WHERE id = $1) FOR UPDATE', [id]);
    const r = (await c.query('SELECT state, checked_by, rows FROM operational.research_requests WHERE id = $1 FOR UPDATE', [id])).rows[0]; if (!r) return await out(no('gone')); if (r.state !== 'checking') return await out(no('moved')); if (r.checked_by === me.accountId) return await out(no('yours')); if (clash(r.rows, await released(c, id))) return await out(no('overlaps'));
    await c.query(`UPDATE operational.research_requests SET state = 'released', released_by = $2, released_at = now() WHERE id = $1`, [id, me.accountId]); await c.query('COMMIT'); first = r.checked_by;
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(me.accountId, 'research.released', { request: id }); tellFirst(first, me.accountId); return { ok: true };
}
export async function refuse(me: Me, id: string, note: string): Promise<Said> {
  const n = note.trim(); if (!(await isAdmin(me))) return no('forbidden'); if (!n) return no('no_reason'); if (n.length > MOST.note) return no('too_long'); if (!UUID.test(id)) return no('gone');
  const r = (await op().query(`UPDATE operational.research_requests SET state = 'refused', note = $2, rows = NULL, method = '' WHERE id = $1 AND state IN ('submitted', 'running', 'checking') RETURNING checked_by`, [id, n])).rows[0]; if (!r) return no('moved'); await auditEvent(me.accountId, 'research.refused', { request: id }); tellFirst(r.checked_by, me.accountId); return { ok: true };
}
