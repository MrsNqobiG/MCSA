import { getPool } from './db';
import { auditEvent } from './audit';
import { callOff, insertEvent } from './events';
import { leadsOut } from './experts';
import { lines, notify } from './notifications';

/**
 * F246 (PR-39) — a professional proposes a live talk. An admin gives it a time and the page where men join, and it becomes an event (N12).
 * The app does not carry the talk itself: hosting calls is a decision of its own. No man is named or counted here.
 */
type Me = { accountId: string; role: string };
export const KINDS = { audio: 'Voice only', video: 'Video' } as const;
export interface TalkIn { title: string; about: string; from: Date; minutes: number; kind: keyof typeof KINDS; wordsPlan: string; questions: boolean; mayRecord: boolean }
export type State = 'proposed' | 'returned' | 'scheduled' | 'live' | 'over' | 'off';
export interface Talk { id: string; title: string; about: string; from: string; minutes: number; kind: string; wordsPlan: string; questions: boolean; mayRecord: boolean; by: string; state: State; note: string | null; event: string | null }
export type No = 'leads_out' | 'too_many' | 'past' | 'gone' | 'no_note';
export const MOST_WAITING = 5;
const op = () => getPool('operational'), must = (me: Me, role: string) => { if (me.role !== role) throw new Error('forbidden'); };
const GOOD = `a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL`;
const COLS = `t.id, t.title, t.about, t.minutes, t.kind, t.words_plan AS "wordsPlan", t.questions, t.may_record AS "mayRecord", a.handle AS by, e.id AS event, coalesce(e.starts_at, t.starts_at) AS from,
  coalesce(e.off_reason, CASE WHEN t.status = 'returned' THEN t.note END) AS note,
  CASE WHEN e.off_at IS NOT NULL THEN 'off' WHEN e.ends_at <= now() THEN 'over' WHEN e.starts_at <= now() THEN 'live' ELSE t.status END AS state`;
const FROM = 'operational.pro_talks t JOIN operational.accounts a ON a.id = t.author_id LEFT JOIN operational.events e ON e.talk_id = t.id';
type Row = Omit<Talk, 'from' | 'kind'> & { from: Date; kind: keyof typeof KINDS };
const shape = (r: Row): Talk => ({ ...r, from: r.from.toISOString(), kind: KINDS[r.kind] });

export const TALKS_PAGE = 20;
export async function myTalks(me: Me, most = TALKS_PAGE): Promise<Talk[]> { must(me, 'expert'); return (await op().query(`SELECT ${COLS} FROM ${FROM} WHERE t.author_id = $1 ORDER BY t.captured_at DESC, t.id LIMIT $2`, [me.accountId, most])).rows.map(shape); }
export async function propose(me: Me, t: TalkIn): Promise<{ ok: true } | { ok: false; reason: No }> {
  must(me, 'expert'); if ([t.title, t.about, t.wordsPlan].some(leadsOut)) return { ok: false, reason: 'leads_out' }; if (t.from.getTime() <= Date.now()) return { ok: false, reason: 'past' };
  const r = (await op().query(`INSERT INTO operational.pro_talks (author_id, title, about, starts_at, minutes, kind, words_plan, questions, may_record) SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9 WHERE (SELECT count(*) FROM operational.pro_talks WHERE author_id = $1 AND status = 'proposed') < ${MOST_WAITING} RETURNING id`,
    [me.accountId, t.title, t.about, t.from, t.minutes, t.kind, t.wordsPlan, t.questions, t.mayRecord])).rows[0];
  if (!r) return { ok: false, reason: 'too_many' }; await auditEvent(me.accountId, 'talk.proposed', { talk: r.id }); return { ok: true };
}
/** Before a time is set he takes it back and it is gone; after, he calls it off and the men who said they were coming are told why. */
export async function withdraw(me: Me, id: string, why: string): Promise<{ ok: true; off: boolean } | { ok: false; reason: No }> {
  must(me, 'expert'); if ((await op().query(`DELETE FROM operational.pro_talks WHERE id = $1 AND author_id = $2 AND status <> 'scheduled'`, [id, me.accountId])).rowCount) { await auditEvent(me.accountId, 'talk.withdrawn', { talk: id }); return { ok: true, off: false }; }
  const w = why.trim(); if (w.length < 3 || w.length > 200) return { ok: false, reason: 'no_note' }; if (leadsOut(w)) return { ok: false, reason: 'leads_out' }; // men read it
  const done = await callOff(w, 'e.talk_id = $2 AND EXISTS (SELECT 1 FROM operational.pro_talks t WHERE t.id = e.talk_id AND t.author_id = $3)', [id, me.accountId]); if (!done.length) return { ok: false, reason: 'gone' };
  await auditEvent(me.accountId, 'talk.called_off', { talk: id }); return { ok: true, off: true };
}
export async function talksToPlan(me: Me, most = TALKS_PAGE): Promise<Talk[]> { must(me, 'admin'); return (await op().query(`SELECT ${COLS} FROM ${FROM} WHERE t.status = 'proposed' AND ${GOOD} ORDER BY t.updated_at, t.id LIMIT $1`, [most])).rows.map(shape); }
export const talksWaiting = async (): Promise<number> => (await op().query(`SELECT count(*)::int AS n FROM ${FROM} WHERE t.status = 'proposed' AND ${GOOD}`)).rows[0].n;
/** The talk becomes an event, once: two admins at the same moment make one. */
export async function schedule(me: Me, id: string, from: Date, join: string): Promise<{ ok: true; event: string } | { ok: false; reason: No }> {
  must(me, 'admin'); if (from.getTime() <= Date.now()) return { ok: false, reason: 'past' }; const c = await op().connect(); let event = '', author = '';
  try {
    await c.query('BEGIN'); const t = (await c.query(`UPDATE operational.pro_talks t SET status = 'scheduled', note = NULL, updated_at = now() FROM operational.accounts a WHERE t.id = $1 AND a.id = t.author_id AND t.status = 'proposed' AND ${GOOD} RETURNING t.title, t.about, t.minutes, t.author_id, a.handle`, [id])).rows[0];
    if (!t) { await c.query('ROLLBACK'); return { ok: false, reason: 'gone' }; } author = t.author_id;
    event = await insertEvent(c, me.accountId, { kind: 'talk', title: t.title, about: t.about, host: t.handle, province: null, place: null, tickets: join, from, to: new Date(from.getTime() + t.minutes * 60_000) }, id); await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(me.accountId, 'talk.scheduled', { talk: id }); void notify(author, 'System', lines.talkPlanned(), null, 'talk').catch(() => {}); return { ok: true, event };
}
export async function sendBack(me: Me, id: string, note: string): Promise<{ ok: true } | { ok: false; reason: No }> {
  must(me, 'admin'); const n = note.trim(); if (!n || n.length > 1000) return { ok: false, reason: 'no_note' };
  const r = (await op().query(`UPDATE operational.pro_talks SET status = 'returned', note = $2, updated_at = now() WHERE id = $1 AND status = 'proposed' RETURNING author_id`, [id, n])).rows[0]; if (!r) return { ok: false, reason: 'gone' };
  await auditEvent(me.accountId, 'talk.sent_back', { talk: id }); void notify(r.author_id, 'System', lines.talkReturned(), null, 'talk').catch(() => {}); return { ok: true };
}
/** Housekeeping: a talk by somebody who is no longer a checked professional, or who asked to be deleted, is called off and the men are told. */
export const callOffLostTalks = async (): Promise<number> => (await callOff('The professional can’t hold this talk any more.', `e.talk_id IN (SELECT t.id FROM operational.pro_talks t JOIN operational.accounts a ON a.id = t.author_id WHERE NOT (${GOOD}))`, [])).length;
/** s23 */
export const talksExport = async (accountId: string) => (await op().query(`SELECT title, about, starts_at AS "startsAt", minutes, kind, words_plan AS "wordsPlan", questions, may_record AS "mayRecord", status, note, captured_at AS at FROM operational.pro_talks WHERE author_id = $1 ORDER BY captured_at`, [accountId])).rows;
