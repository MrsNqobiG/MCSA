import { getPool } from './db';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { leadsOut } from './experts';
import { lines, notify } from './notifications';
import { MODERATORS } from './reports';
import type { Held } from '$lib/question-says';

/**
 * F387 (BM-16, MD-28): a question ahead of a live talk. The professional said yes to questions when he offered the talk (PR-39).
 * A moderator reads each one first and never sees who asked; the professional sees only the ones let through, without a name. A person decides
 * that a question is distress, no machine does: the man is offered help, and nobody else sees it. It does NOT reach the distress queue: /review
 * takes posts only (docs/plan/needs-crisis.md). OPERATIONAL store, migration 0207.
 */
export const MOST = 3, LETTERS = 300, PAGE = 20; // MOST a man a talk: a stand-in
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const op = () => getPool('operational');
type Staff = { accountId: string; role: string };
const TALK = 'operational.events e JOIN operational.pro_talks t ON t.id = e.talk_id AND t.questions';
const OPEN = 'e.off_at IS NULL AND e.starts_at > now()';

export type State = 'waiting' | 'through' | 'held' | 'help' | 'unread';
export interface MyQuestion { id: string; words: string; at: string; state: State; why: Held | null }
/** What he sees: the talk, if it takes questions, and his own. `open` is false once it starts or is called off. */
export async function askPage(me: string, event: string): Promise<{ title: string; open: boolean; own: boolean; mine: MyQuestion[] } | null> {
  if (!UUID.test(event)) return null;
  const e = (await op().query(`SELECT e.title, ${OPEN} AS open, t.author_id = $2 AS own, e.ends_at <= now() OR e.off_at IS NOT NULL AS over FROM ${TALK} WHERE e.id = $1`, [event, me])).rows[0];
  if (!e) return null;
  const { rows } = await op().query(`SELECT id, words_enc, asked_at, outcome, why FROM operational.talk_questions WHERE event_id = $1 AND account_id = $2 ORDER BY asked_at, id`, [event, me]);
  return { title: e.title, open: e.open, own: e.own, mine: rows.map((q) => ({ id: q.id, words: decryptField(q.words_enc), at: q.asked_at.toISOString(), state: q.outcome ?? (e.over ? 'unread' : 'waiting'), why: q.why })) };
}
export async function ask(me: string, event: string, text: string, ref: string): Promise<{ ok: true } | { ok: false; reason: 'empty' | 'long' | 'leads_out' | 'closed' | 'most' | 'own' }> {
  const w = text.replace(/\u0000/g, '').trim();
  if (!w) return { ok: false, reason: 'empty' };
  if (w.length > LETTERS) return { ok: false, reason: 'long' };
  if (!UUID.test(event) || !UUID.test(ref)) return { ok: false, reason: 'closed' };
  if ((await op().query('SELECT 1 FROM operational.talk_questions WHERE account_id = $1 AND client_ref = $2', [me, ref])).rowCount) return { ok: true }; // it landed the first time
  if (leadsOut(w)) return { ok: false, reason: 'leads_out' };
  const c = await op().connect();
  try {
    await c.query('BEGIN');
    // the talk is held still, so it can't be called off half way; his own row, so two presses at once can't pass the limit
    const e = (await c.query(`SELECT t.author_id FROM ${TALK} WHERE e.id = $1 AND ${OPEN} FOR SHARE OF e`, [event])).rows[0];
    if (!e) { await c.query('ROLLBACK'); return { ok: false, reason: 'closed' }; }
    if (e.author_id === me) { await c.query('ROLLBACK'); return { ok: false, reason: 'own' }; }
    await c.query('SELECT 1 FROM operational.accounts WHERE id = $1 FOR UPDATE', [me]);
    const r = await c.query(`INSERT INTO operational.talk_questions (event_id, account_id, words_enc, client_ref) SELECT $1, $2, $3, $4 WHERE (SELECT count(*) FROM operational.talk_questions WHERE event_id = $1 AND account_id = $2 AND client_ref <> $4) < ${MOST} ON CONFLICT (account_id, client_ref) DO UPDATE SET client_ref = EXCLUDED.client_ref RETURNING id`, [event, me, encryptField(w), ref]);
    await c.query('COMMIT');
    return r.rowCount ? { ok: true } : { ok: false, reason: 'most' };
  } catch (err) { await c.query('ROLLBACK').catch(() => {}); throw err; } finally { c.release(); }
}
/** Any time: it is gone for everybody, also when the professional could see it already. */
export const takeBack = async (me: string, event: string, id: string): Promise<boolean> => UUID.test(event) && UUID.test(id) && (await op().query('DELETE FROM operational.talk_questions WHERE id = $1 AND event_id = $2 AND account_id = $3', [id, event, me])).rowCount === 1;

/* ---- the moderator (MD-28) ---- */
const WAITING = `FROM operational.talk_questions q JOIN operational.events e ON e.id = q.event_id AND e.off_at IS NULL AND e.ends_at > now() JOIN operational.accounts a ON a.id = q.account_id AND a.deletion_requested_at IS NULL WHERE q.outcome IS NULL`;
export const questionsWaiting = async (): Promise<number> => (await op().query(`SELECT count(*)::int AS n ${WAITING}`)).rows[0].n;
/** The soonest talk first. `authors` is for the men's own access log and never reaches the page. His own question is left out: another moderator reads it. */
export async function toRead(me: Staff): Promise<{ authors: string[]; items: { id: string; talk: string; from: string; words: string }[]; more: number; own: number }> {
  if (!MODERATORS.has(me.role)) throw new Error('forbidden');
  const { rows } = await op().query(`SELECT q.id, q.account_id, q.words_enc, e.title, e.starts_at, count(*) OVER ()::int AS n ${WAITING} AND q.account_id <> $1 ORDER BY e.starts_at, q.asked_at, q.id LIMIT ${PAGE}`, [me.accountId]);
  const own = (await op().query(`SELECT count(*)::int AS n ${WAITING} AND q.account_id = $1`, [me.accountId])).rows[0].n;
  return { authors: rows.map((r) => r.account_id), items: rows.map((r) => ({ id: r.id, talk: r.title, from: r.starts_at.toISOString(), words: decryptField(r.words_enc) })), more: (rows[0]?.n ?? 0) - rows.length, own };
}
export type Outcome = 'through' | 'help' | { held: Held };
export async function decide(me: Staff, id: string, what: Outcome): Promise<'ok' | 'forbidden' | 'gone'> {
  if (!MODERATORS.has(me.role)) return 'forbidden';
  if (!UUID.test(id)) return 'gone';
  const outcome = typeof what === 'string' ? what : 'held';
  const r = (await op().query(`UPDATE operational.talk_questions t SET outcome = $2, why = $3, decided_by = $4, decided_at = now() WHERE t.id = (SELECT q.id ${WAITING} AND q.id = $1 AND q.account_id <> $4 FOR UPDATE OF q) RETURNING t.account_id, t.event_id`, [id, outcome, typeof what === 'string' ? null : what.held, me.accountId])).rows[0];
  if (!r) return 'gone';
  await auditEvent(me.accountId, 'talk.question_decided', { questionId: id }); // never which way: the log must not say whose question was heavy
  void notify(r.account_id, 'System', lines.questionRead(), r.event_id, 'talk_question').catch(() => {}); // the same line for every answer: a lock screen tells nothing
  return 'ok';
}

/* ---- the professional ---- */
/** Only his own talk, only what was let through. No name, no time and no mark that ties two questions to one man. */
export async function forSpeaker(me: Staff, event: string): Promise<{ title: string; from: string; words: string[]; waiting: number } | null> {
  if (me.role !== 'expert') throw new Error('forbidden');
  if (!UUID.test(event)) return null;
  const e = (await op().query(`SELECT e.title, e.starts_at FROM ${TALK} WHERE e.id = $1 AND t.author_id = $2 AND e.off_at IS NULL`, [event, me.accountId])).rows[0];
  if (!e) return null;
  const { rows } = await op().query(`SELECT q.words_enc, q.outcome FROM operational.talk_questions q JOIN operational.accounts a ON a.id = q.account_id AND a.deletion_requested_at IS NULL WHERE q.event_id = $1 AND (q.outcome = 'through' OR q.outcome IS NULL) ORDER BY q.decided_at, q.id`, [event]);
  return { title: e.title, from: e.starts_at.toISOString(), words: rows.filter((q) => q.outcome).map((q) => decryptField(q.words_enc)), waiting: rows.filter((q) => !q.outcome).length };
}

/** A week after the talk, or after it was called off, the words go. The same stand-in as who came (events.ts). */
export const forgetQuestions = async (): Promise<number> => (await op().query(`DELETE FROM operational.talk_questions q USING operational.events e WHERE e.id = q.event_id AND least(e.ends_at, coalesce(e.off_at, e.ends_at)) < now() - interval '7 days'`)).rowCount ?? 0;
/** s23 */
export async function questionsExport(me: string) {
  return (await op().query('SELECT e.title, q.words_enc, q.asked_at, q.outcome, q.why FROM operational.talk_questions q JOIN operational.events e ON e.id = q.event_id WHERE q.account_id = $1 ORDER BY q.asked_at', [me])).rows.map((q) => ({ talk: q.title, question: decryptField(q.words_enc), at: q.asked_at.toISOString(), answer: q.outcome, why: q.why }));
}
