import { randomInt } from 'node:crypto';
import cfg from '../../../config/rights-requests.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';

/**
 * N65 (F239) — data requests that came in outside the app. Admins only. It keeps the record and the clock, and nothing else: no name, no
 * number, no link to an account, and no button that deletes or hands out data. Anybody can write a letter in another man's name, so the
 * man himself does it in the app, where signing in proves who he is (N35, N36, ST-23).
 */
export const WORDS = 600, DAYS = cfg.answerWithinDays, SOON = cfg.soonDays;
export const KINDS = ['copy', 'correct', 'delete', 'stop'] as const, WAYS = ['contact', 'email', 'letter', 'person'] as const, OUTCOMES = ['done', 'refused', 'not_proved', 'taken_back'] as const;
export type Kind = (typeof KINDS)[number]; export type Way = (typeof WAYS)[number]; export type Outcome = (typeof OUTCOMES)[number];
type Me = { accountId: string; role: string };
type StepKind = 'opened' | 'taken' | 'note' | 'closed' | 'reopened';
export type Out = 'ok' | 'gone' | 'bad_words' | 'same';
export interface Req { id: string; ref: string; kind: Kind; way: Way; came: string; due: string; left: number; taken: string | null; outcome: Outcome | null; closed: string | null }
export interface Step { id: string; at: string; by: string | null; kind: StepKind; words: string | null }
const DAY = 86_400_000, admin = (me: Me) => { if (me.role !== 'admin') throw new Error('forbidden'); };
const read = (b: Buffer | null): string | null => { if (!b) return null; try { return decryptField(b); } catch { return 'These words can not be read.'; } };
/** today in South Africa, YYYY-MM-DD */
export const today = (now = new Date()): string => new Date(now.getTime() + 2 * 3_600_000).toISOString().slice(0, 10);
/** the day it is due, and the days left: 0 is today, below 0 is late */
export function clock(came: string, day = today(), within = DAYS): { due: string; left: number } { const due = Date.parse(came) + within * DAY; return { due: new Date(due).toISOString().slice(0, 10), left: Math.round((due - Date.parse(day)) / DAY) }; }
// F480: while it is open, only somebody who is an admin now has it; a closed one keeps who did it
const COLS = `r.*, to_char(r.came_on, 'YYYY-MM-DD') AS came, t.handle AS taken FROM operational.rights_requests r LEFT JOIN operational.accounts t ON t.id = r.taken_by AND (r.closed_at IS NOT NULL OR (t.role = 'admin' AND t.deletion_requested_at IS NULL))`;
const row = (r: Record<string, any>): Req => ({ id: r.id, ref: r.ref, kind: r.kind, way: r.came_by, came: r.came, ...clock(r.came), taken: r.taken, outcome: r.outcome, closed: r.closed_at?.toISOString() ?? null });
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', newRef = () => Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join('');

const count = async (late: boolean): Promise<number> => (await getPool('operational').query(`SELECT count(*)::int AS n FROM operational.rights_requests WHERE closed_at IS NULL AND ($1::date IS NULL OR came_on < $1::date)`, [late ? new Date(Date.parse(today()) - DAYS * DAY).toISOString().slice(0, 10) : null])).rows[0].n;
export const rightsOpen = () => count(false), rightsLate = () => count(true);
export const CLOSED_PAGE = 50;
/** every open one, the one that is due first on top; then the closed ones, last closed first */
export async function requests(me: Me, closed = CLOSED_PAGE): Promise<Req[]> { admin(me); return (await getPool('operational').query(`(SELECT ${COLS} WHERE r.closed_at IS NULL ORDER BY r.came_on, r.opened_at) UNION ALL (SELECT ${COLS} WHERE r.closed_at IS NOT NULL ORDER BY r.closed_at DESC, r.id LIMIT $1)`, [closed])).rows.map(row); }
export async function request(me: Me, id: string): Promise<{ it: Req; steps: Step[] } | null> {
  admin(me); const op = getPool('operational'), r = (await op.query(`SELECT ${COLS} WHERE r.id = $1`, [id])).rows[0]; if (!r) return null;
  const s = (await op.query('SELECT s.id, s.at, s.kind, s.words_enc, a.handle AS by FROM operational.rights_steps s LEFT JOIN operational.accounts a ON a.id = s.by_id WHERE s.request_id = $1 ORDER BY s.id', [id])).rows;
  return { it: row(r), steps: s.map((x) => ({ id: x.id, at: x.at.toISOString(), by: x.by, kind: x.kind, words: read(x.words_enc) })) };
}
/** how many came in each year, and how they ended: the counts for the yearly report */
export async function yearly(me: Me): Promise<{ year: string; came: number; done: number; refused: number; other: number; open: number }[]> {
  admin(me); return (await getPool('operational').query(`SELECT to_char(came_on, 'YYYY') AS year, count(*)::int AS came, (count(*) FILTER (WHERE outcome = 'done'))::int AS done, (count(*) FILTER (WHERE outcome = 'refused'))::int AS refused, (count(*) FILTER (WHERE outcome IN ('not_proved', 'taken_back')))::int AS other, (count(*) FILTER (WHERE outcome IS NULL))::int AS open FROM operational.rights_requests GROUP BY 1 ORDER BY 1 DESC LIMIT 10`)).rows;
}
/** `came`: the day it reached us, which is when the clock starts, not the day it is typed in here */
export async function openRequest(me: Me, kind: Kind, way: Way, came: string): Promise<{ ok: true; id: string; ref: string } | { ok: false }> {
  admin(me); const t = Date.parse(came), day = today(); if (!/^\d{4}-\d\d-\d\d$/.test(came) || Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== came || came > day || t < Date.parse(day) - 366 * DAY) return { ok: false };
  for (let i = 0; ; i++) {
    const ref = newRef(), r = (await getPool('operational').query(`WITH r AS (INSERT INTO operational.rights_requests (ref, kind, came_by, came_on, opened_by) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (ref) DO NOTHING RETURNING id), s AS (INSERT INTO operational.rights_steps (request_id, by_id, kind) SELECT id, $5, 'opened' FROM r) SELECT id FROM r`, [ref, kind, way, came, me.accountId])).rows[0];
    if (r) { await auditEvent(me.accountId, 'rights_request.opened', { request: r.id, kind }); return { ok: true, id: r.id, ref }; }
    if (i > 4) throw new Error('no free reference');
  }
}
async function change(me: Me, id: string, kind: StepKind, words: string | null, outcome?: Outcome): Promise<Out> {
  admin(me); const t = words?.replace(/\r\n/g, '\n').trim() || null; if ((kind !== 'taken' && !t) || (t && t.length > WORDS)) return 'bad_words';
  const c = await getPool('operational').connect();
  try {
    await c.query('BEGIN');
    const r = (await c.query(`SELECT taken_by FROM operational.rights_requests WHERE id = $1 AND closed_at IS ${kind === 'reopened' ? 'NOT NULL' : 'NULL'} FOR UPDATE`, [id])).rows[0];
    const no: Out | null = !r ? 'gone' : kind === 'taken' && r.taken_by === me.accountId ? 'same' : null; if (no) { await c.query('ROLLBACK'); return no; }
    if (kind === 'taken') await c.query('UPDATE operational.rights_requests SET taken_by = $2 WHERE id = $1', [id, me.accountId]);
    if (kind === 'closed') await c.query('UPDATE operational.rights_requests SET outcome = $2, closed_at = now() WHERE id = $1', [id, outcome]);
    if (kind === 'reopened') await c.query('UPDATE operational.rights_requests SET outcome = NULL, closed_at = NULL WHERE id = $1', [id]);
    await c.query('INSERT INTO operational.rights_steps (request_id, by_id, kind, words_enc) VALUES ($1, $2, $3, $4)', [id, me.accountId, kind, t ? encryptField(t) : null]); await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(me.accountId, kind === 'closed' ? 'rights_request.closed' : 'rights_request.step', { request: id, kind, ...(outcome ? { outcome } : {}) }); return 'ok'; // never the words
}
export const takeRequest = (me: Me, id: string): Promise<Out> => change(me, id, 'taken', null);
export const noteRequest = (me: Me, id: string, words: string): Promise<Out> => change(me, id, 'note', words);
export const closeRequest = (me: Me, id: string, outcome: Outcome, words: string): Promise<Out> => change(me, id, 'closed', words, outcome);
export const reopenRequest = (me: Me, id: string, why: string): Promise<Out> => change(me, id, 'reopened', why);
/** a staff member's data copy: the steps he wrote */
export const rightsStepsExport = async (me: string) => (await getPool('operational').query('SELECT at, kind, words_enc FROM operational.rights_steps WHERE by_id = $1 ORDER BY id', [me])).rows.map((r) => ({ at: r.at, kind: r.kind, words: read(r.words_enc) }));
