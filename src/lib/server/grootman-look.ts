import { getPool } from './db';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { log } from './log';
import { lines, notify } from './notifications';
import { recordStaffRead } from './staff-read';

/**
 * F434 (GM-33, GM-44) — a second look at a grootman role that a person ended. OPERATIONAL store. He asks once for each time it was ended, in his
 * own words; an admin who did not end it answers, with a reason he reads. "Changes" gives the role back in the same step: he starts with nobody.
 * Who ended it, who answers and who reported him are never told to him.
 */
export const LOOK_MOST = 600;
export const REASON_MOST = 300;
export type Outcome = 'stays' | 'changes';
const words = (b: Buffer | null): string | null => { try { return b ? decryptField(b) : null; } catch { log.error('groot_look_unreadable', {}); return null; } };

export interface MyLook {
  /** his role is ended now: when, and what was written about it (null: it can't be read just now) */
  ended: { on: string; note: string | null } | null;
  /** the newest one he asked for: about the ending above, or, when his role is his again, the last one */
  look: { said: string | null; on: string; answer: { outcome: Outcome; reason: string | null; on: string } | null } | null;
}
export async function myLook(me: string): Promise<MyLook> {
  const op = getPool('operational');
  const e = (await op.query('SELECT ended_at, ended_note_enc FROM operational.grootman_step_backs WHERE grootman_id = $1 AND ended_at IS NOT NULL', [me])).rows[0];
  const l = (await op.query(
    `SELECT l.* FROM operational.grootman_looks l LEFT JOIN operational.grootman_step_backs s ON s.grootman_id = l.grootman_id AND s.ended_at IS NOT NULL
      WHERE l.grootman_id = $1 AND (s.ended_at = l.ended_at OR (s.ended_at IS NULL AND l.outcome IS NOT NULL)) ORDER BY l.asked_at DESC LIMIT 1`, [me])).rows[0];
  return {
    ended: e ? { on: e.ended_at.toISOString(), note: words(e.ended_note_enc) } : null,
    look: l ? { said: words(l.words_enc), on: l.asked_at.toISOString(), answer: l.outcome ? { outcome: l.outcome, reason: words(l.reason_enc), on: l.answered_at.toISOString() } : null } : null
  };
}

/** False: nothing of his was ended, or he asked already. The database holds "once", also for two taps at the same moment. */
export async function askLook(me: string, text: string): Promise<boolean> {
  const t = text.trim(); if (!t || t.length > LOOK_MOST) return false;
  const op = getPool('operational');
  const r = await op.query(
    `INSERT INTO operational.grootman_looks (grootman_id, ended_at, words_enc) SELECT s.grootman_id, s.ended_at, $2 FROM operational.grootman_step_backs s
      WHERE s.grootman_id = $1 AND s.ended_at IS NOT NULL ON CONFLICT (grootman_id, ended_at) DO NOTHING`, [me, encryptField(t)]);
  if (!r.rowCount) return false;
  await auditEvent(me, 'grootman.look_asked', {}); // never his words
  const others = (await op.query(`SELECT a.id FROM operational.accounts a WHERE a.role = 'admin' AND a.deletion_requested_at IS NULL AND a.id <> $1
    AND a.id IS DISTINCT FROM (SELECT ended_by FROM operational.grootman_step_backs WHERE grootman_id = $1)`, [me])).rows;
  for (const a of others) void notify(a.id, 'System', lines.grootLookAsked(), null, 'grootLookAsked').catch(() => {});
  return true;
}

export interface AskedLook { id: string; said: string | null; on: string; canAnswer: boolean; answer: { outcome: Outcome; reason: string | null } | null }
/** For the admins' list of ended roles, by handle. Each man whose words are read has that in his own log. */
export async function looksAsked(admin: { accountId: string; role: string }, handles: string[]): Promise<Record<string, AskedLook>> {
  const { rows } = await getPool('operational').query(
    `SELECT l.*, a.handle, (s.ended_by IS DISTINCT FROM $1 AND l.grootman_id <> $1) AS can FROM operational.grootman_looks l
       JOIN operational.grootman_step_backs s ON s.grootman_id = l.grootman_id AND s.ended_at = l.ended_at JOIN operational.accounts a ON a.id = l.grootman_id AND a.deletion_requested_at IS NULL
      WHERE a.handle = ANY($2)`, [admin.accountId, handles]);
  await recordStaffRead(admin, rows.map((r) => r.grootman_id), 'second_look');
  return Object.fromEntries(rows.map((r) => [r.handle, { id: r.id, said: words(r.words_enc), on: r.asked_at.toISOString(), canAnswer: r.can && !r.outcome, answer: r.outcome ? { outcome: r.outcome, reason: words(r.reason_enc) } : null }]));
}

/** An admin who did not end the role, and never the man himself. Of two answers at once only the first counts. */
export async function answerLook(admin: { accountId: string }, id: string, outcome: Outcome, reason: string): Promise<boolean> {
  const why = reason.trim(); if (!why || why.length > REASON_MOST) return false;
  const c = await getPool('operational').connect(); let g: string;
  try {
    await c.query('BEGIN');
    // the ending's own row first, the same one "give it back" takes away: whoever comes second finds nothing to do
    const s = (await c.query(
      `SELECT s.grootman_id FROM operational.grootman_step_backs s JOIN operational.grootman_looks l ON l.grootman_id = s.grootman_id AND l.ended_at = s.ended_at
        WHERE l.id = $1 AND l.outcome IS NULL AND s.ended_by IS DISTINCT FROM $2 AND s.grootman_id <> $2
          AND EXISTS (SELECT 1 FROM operational.accounts a WHERE a.id = $2 AND a.role = 'admin' AND a.deletion_requested_at IS NULL) FOR UPDATE OF s`, [id, admin.accountId])).rows[0];
    const r = s && await c.query(`UPDATE operational.grootman_looks SET outcome = $2, reason_enc = $3, answered_by = $4, answered_at = now() WHERE id = $1 AND outcome IS NULL`, [id, outcome, encryptField(why), admin.accountId]);
    if (!r?.rowCount) { await c.query('ROLLBACK'); return false; }
    g = s.grootman_id;
    if (outcome === 'changes') await c.query('DELETE FROM operational.grootman_step_backs WHERE grootman_id = $1', [g]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(admin.accountId, 'grootman.look_answered', { grootmanId: g, outcome }); // never the reason
  void notify(g, 'System', lines.grootLookAnswered(), null, 'grootLookAnswered').catch(() => {});
  return true;
}

/** only what still waits: a role given back needs no answer */
export const grootLooksWaiting = async (): Promise<number> => (await getPool('operational').query(
  'SELECT count(*)::int AS n FROM operational.grootman_looks l JOIN operational.grootman_step_backs s ON s.grootman_id = l.grootman_id AND s.ended_at = l.ended_at WHERE l.outcome IS NULL')).rows[0].n;

/** his own data copy */
export async function looksExport(me: string) {
  return (await getPool('operational').query('SELECT * FROM operational.grootman_looks WHERE grootman_id = $1 ORDER BY asked_at', [me])).rows
    .map((r) => ({ roleEndedOn: r.ended_at.toISOString(), askedOn: r.asked_at.toISOString(), youWrote: words(r.words_enc), outcome: r.outcome as Outcome | null, reason: words(r.reason_enc), answeredOn: r.answered_at?.toISOString() ?? null }));
}
