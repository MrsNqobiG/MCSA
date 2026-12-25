import cfg from '../../../config/staff-huddles.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { isStaff, needsMfaEnrolment } from './authz';
import { paused } from './grootman-pause';
import { notBlocked } from './post-access';

/**
 * F203 (GM-48, PR-53, X-42; Δ129, Δ154) — one huddle each for moderators, grootmen and professionals, and one for all three. OPERATIONAL store.
 * The server works out who may be there on every read and every write, from the session's role or from the men he walks with now.
 * An admin is in none of them: the operator named three groups, and a boss reading along would change what people say.
 */
export type HuddleName = keyof typeof cfg.names;
type Who = App.Locals['session'];
const GROOT = (id: string) => `(EXISTS (SELECT 1 FROM operational.mentorship g WHERE g.grootman_id = ${id} AND g.status = 'active') AND NOT ${paused(id)})`;
/** the group he serves in, or null. A break does not shut him out: the huddle may be what he needs. */
export async function servesAs(s: Who): Promise<Exclude<HuddleName, 'all'> | null> {
  if (!s || needsMfaEnrolment(s)) return null;
  const { role, accountId } = s; // read before the staff checks narrow it
  if (isStaff(s, ['moderator'])) return 'moderators';
  if (isStaff(s, ['expert'])) return 'pros';
  if (role !== 'member') return null;
  return (await getPool('operational').query(`SELECT ${GROOT('$1::uuid')} AS yes`, [accountId])).rows[0].yes ? 'grootmen' : null;
}
export const mayEnter = async (s: Who, h: HuddleName): Promise<boolean> => { const g = await servesAs(s); return g !== null && (h === 'all' || g === h); };

export const monthOf = (now: Date) => new Date(now.getTime() + 2 * 3_600_000).toISOString().slice(0, 7) + '-01'; // South African time
export const questionOf = (month: string) => cfg.roundQuestions[(Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1) % cfg.roundQuestions.length];

export interface Word { id: string; who: string; as: string; body: string | null; at: string; mine: boolean; round: string | null; down: 'self' | 'other' | null }
export interface HuddlePage { words: Word[]; older: string | null; round: { question: string; skipped: boolean; answered: boolean } | null }
const AS: Record<string, string> = { moderator: 'Moderator', expert: 'Professional', member: 'Grootman' };
const CURSOR = /^\d{4}-\d\d-\d\dT[\d:.]+Z_[0-9a-f-]{36}$/;

export async function readHuddle(s: Who, h: HuddleName, before: string | null = null, now = new Date()): Promise<HuddlePage | null> {
  if (!s || !(await mayEnter(s, h))) return null;
  const at = before && CURSOR.test(before) ? before.split('_') : [null, null], op = getPool('operational'), month = monthOf(now);
  const [words, mine] = await Promise.all([
    op.query(`SELECT w.id, a.handle, a.role, w.body, w.captured_at, (w.account_id = $1) AS mine, w.round_month::text AS round, w.taken_down,
                     to_char(w.captured_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') || '_' || w.id AS cursor
                FROM operational.staff_huddle_words w JOIN operational.accounts a ON a.id = w.account_id AND a.deletion_requested_at IS NULL
               WHERE w.huddle = $2 AND ${notBlocked('$1', 'w.account_id')} AND ($3::timestamptz IS NULL OR (w.captured_at, w.id) < ($3::timestamptz, $4::uuid))
               ORDER BY w.captured_at DESC, w.id DESC LIMIT ${cfg.page + 1}`, [s.accountId, h, at[0], at[1]]),
    h === 'all' ? null : op.query(`SELECT EXISTS (SELECT 1 FROM operational.staff_huddle_skips WHERE account_id = $1 AND huddle = $2 AND month = $3) AS skipped,
                                          EXISTS (SELECT 1 FROM operational.staff_huddle_words WHERE account_id = $1 AND huddle = $2 AND round_month = $3 AND body IS NOT NULL) AS answered`, [s.accountId, h, month])
  ]);
  const page = words.rows.slice(0, cfg.page);
  return {
    words: page.map((r) => ({ id: r.id, who: r.handle, as: AS[r.role] ?? 'Staff', body: r.body, at: r.captured_at.toISOString(), mine: r.mine, round: r.round ? questionOf(r.round) : null, down: r.taken_down })),
    older: words.rows.length > cfg.page ? page[page.length - 1].cursor : null,
    round: mine && { question: questionOf(month), skipped: mine.rows[0].skipped, answered: mine.rows[0].answered }
  };
}
type Said = { ok: true } | { ok: false; reason: 'forbidden' | 'bad_request' };
/** `ref` comes from his page: the same words sent twice are kept once. */
export async function sayInHuddle(s: Who, h: HuddleName, body: string, o: { round?: boolean; ref?: string } = {}, now = new Date()): Promise<Said> {
  if (!s || !(await mayEnter(s, h))) return { ok: false, reason: 'forbidden' };
  const words = body.trim();
  if (!words || [...words].length > cfg.longest || (o.round && h === 'all')) return { ok: false, reason: 'bad_request' };
  await getPool('operational').query(`INSERT INTO operational.staff_huddle_words (huddle, account_id, body, round_month, client_ref) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (account_id, client_ref) DO NOTHING`,
    [h, s.accountId, words, o.round ? monthOf(now) : null, o.ref ?? null]);
  return { ok: true };
}
/** Anyone in the huddle may take words down when they point to a man. The words are erased; the log keeps only that it was done. */
export async function takeDown(s: Who, h: HuddleName, id: string): Promise<'ok' | 'forbidden' | 'gone'> {
  if (!s || !(await mayEnter(s, h))) return 'forbidden';
  const r = await getPool('operational').query(`UPDATE operational.staff_huddle_words w SET body = NULL, taken_down = CASE WHEN w.account_id = $1 THEN 'self' ELSE 'other' END
     WHERE w.id = $2 AND w.huddle = $3 AND w.body IS NOT NULL AND ${notBlocked('$1', 'w.account_id')} RETURNING taken_down`, [s.accountId, id, h]);
  if (!r.rowCount) return 'gone';
  await auditEvent(s.accountId, r.rows[0].taken_down === 'self' ? 'huddle.own_taken_down' : 'huddle.taken_down', { word: id });
  return 'ok';
}
/** His own choice, kept so the card stays away this month. Written to no log and shown to nobody else. */
export async function skipRound(s: Who, h: HuddleName, on: boolean, now = new Date()): Promise<boolean> {
  if (!s || h === 'all' || !(await mayEnter(s, h))) return false;
  await getPool('operational').query(on ? `INSERT INTO operational.staff_huddle_skips (account_id, huddle, month) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING` : `DELETE FROM operational.staff_huddle_skips WHERE account_id = $1 AND huddle = $2 AND month = $3`, [s.accountId, h, monthOf(now)]);
  return true;
}
export async function myHuddleWords(accountId: string) {
  const op = getPool('operational');
  const [w, k] = await Promise.all([
    op.query(`SELECT huddle, body, round_month::text AS "roundMonth", captured_at AS "at", taken_down AS "takenDownBy" FROM operational.staff_huddle_words WHERE account_id = $1 ORDER BY captured_at`, [accountId]),
    op.query(`SELECT huddle, month::text FROM operational.staff_huddle_skips WHERE account_id = $1 ORDER BY month`, [accountId])]);
  return { words: w.rows, monthsSkipped: k.rows };
}
