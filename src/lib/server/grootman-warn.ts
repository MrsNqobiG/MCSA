import { getPool } from './db';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { log } from './log';
import { LOOK_MOST, REASON_MOST, type Outcome } from './grootman-look';
import { PAUSED_SINCE, paused } from './grootman-pause';
import { lines, notify } from './notifications';
import { recordStaffRead } from './staff-read';

/**
 * F438 (GM-44 "decision (clear / warn / end role) with a required note"; GM-33 "a different reviewer") — a warning to a grootman after a report.
 * OPERATIONAL store. Only while a report about him is open, once for each time he is paused, and never by the man himself. It changes nothing about
 * his role or his men, and they are not told. He reads the note, and asks once for a second look; an admin who did not warn him answers.
 * Who warned him, who answers and who reported him are never told to him.
 */
const words = (b: Buffer | null): string | null => { try { return b ? decryptField(b) : null; } catch { log.error('groot_warning_unreadable', {}); return null; } };

export async function warnGrootman(admin: { accountId: string }, handle: string, note: string): Promise<boolean> {
  const why = note.trim(); if (!why || why.length > REASON_MOST) return false;
  const c = await getPool('operational').connect(); let g: string;
  try {
    await c.query('BEGIN');
    await c.query(`SELECT pg_advisory_xact_lock(hashtextextended('grootman-warn:' || lower($1), 0))`, [handle]); // two taps, or two admins at once: one warning
    const r = await c.query(
      `INSERT INTO operational.grootman_warnings (grootman_id, note_enc, warned_by, warned_at)
       SELECT a.id, $3, $2, clock_timestamp() FROM operational.accounts a
        WHERE lower(a.handle) = lower($1) AND a.id <> $2 AND a.deletion_requested_at IS NULL AND ${paused('a.id')}
          AND EXISTS (SELECT 1 FROM operational.mentorship m WHERE m.grootman_id = a.id AND m.status = 'active')
          AND NOT EXISTS (SELECT 1 FROM operational.grootman_warnings w WHERE w.grootman_id = a.id AND w.warned_at >= ${PAUSED_SINCE('a.id')})
       RETURNING grootman_id`, [handle, admin.accountId, encryptField(why)]);
    if (!r.rowCount) { await c.query('ROLLBACK'); return false; }
    g = r.rows[0].grootman_id; await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(admin.accountId, 'grootman.warned', { grootmanId: g }); // never the note
  void notify(g, 'System', lines.grootWarned(), null, 'grootWarned').catch(() => {});
  return true;
}

export interface Warning { id: string; on: string; note: string | null; look: { said: string | null; on: string } | null; answer: { outcome: Outcome; reason: string | null; on: string } | null }
type Row = { id: string; warned_at: Date; note_enc: Buffer; words_enc: Buffer | null; asked_at: Date | null; outcome: Outcome | null; reason_enc: Buffer | null; answered_at: Date | null };
const read = (r: Row): Warning => ({
  id: r.id, on: r.warned_at.toISOString(), note: words(r.note_enc), look: r.asked_at ? { said: words(r.words_enc), on: r.asked_at.toISOString() } : null,
  answer: r.outcome ? { outcome: r.outcome, reason: words(r.reason_enc), on: r.answered_at!.toISOString() } : null
});

/** his own, newest first */
export const myWarnings = async (me: string): Promise<Warning[]> =>
  (await getPool('operational').query('SELECT * FROM operational.grootman_warnings WHERE grootman_id = $1 ORDER BY warned_at DESC, id', [me])).rows.map(read);
export const warnedOnce = async (me: string): Promise<boolean> => !!(await getPool('operational').query('SELECT 1 FROM operational.grootman_warnings WHERE grootman_id = $1 LIMIT 1', [me])).rowCount;

/** Once for each warning; the database holds it, also for two taps at the same moment. */
export async function askAboutWarning(me: string, id: string, text: string): Promise<boolean> {
  const t = text.trim(); if (!t || t.length > LOOK_MOST) return false;
  const op = getPool('operational');
  const r = await op.query('UPDATE operational.grootman_warnings SET words_enc = $3, asked_at = now() WHERE id = $1 AND grootman_id = $2 AND asked_at IS NULL RETURNING warned_by', [id, me, encryptField(t)]);
  if (!r.rowCount) return false;
  await auditEvent(me, 'grootman.warning_look_asked', {}); // never his words
  const others = (await op.query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND deletion_requested_at IS NULL AND id <> $1 AND id IS DISTINCT FROM $2::uuid`, [me, r.rows[0].warned_by])).rows;
  for (const a of others) void notify(a.id, 'System', lines.grootWarnLookAsked(), null, 'grootWarnLookAsked').catch(() => {});
  return true;
}

/** An admin who did not warn him, and never the man himself. Of two answers at once only the first counts. */
export async function answerWarning(admin: { accountId: string }, id: string, outcome: Outcome, reason: string): Promise<boolean> {
  const why = reason.trim(); if (!why || why.length > REASON_MOST) return false;
  const r = await getPool('operational').query(
    `UPDATE operational.grootman_warnings w SET outcome = $3, reason_enc = $4, answered_by = $2, answered_at = now()
      WHERE w.id = $1 AND w.asked_at IS NOT NULL AND w.outcome IS NULL AND w.warned_by IS DISTINCT FROM $2 AND w.grootman_id <> $2
        AND EXISTS (SELECT 1 FROM operational.accounts a WHERE a.id = $2 AND a.role = 'admin' AND a.deletion_requested_at IS NULL) RETURNING w.grootman_id`, [id, admin.accountId, outcome, encryptField(why)]);
  if (!r.rowCount) return false;
  await auditEvent(admin.accountId, 'grootman.warning_look_answered', { grootmanId: r.rows[0].grootman_id, outcome }); // never the reason
  void notify(r.rows[0].grootman_id, 'System', lines.grootWarnLookAnswered(), null, 'grootWarnLookAnswered').catch(() => {});
  return true;
}

export interface GivenWarning extends Warning { grootman: string; by: string | null; canAnswer: boolean }
/** For the admins: those that wait for an answer first, then the newest. Each man named has the read in his own log. */
export async function warningsGiven(admin: { accountId: string; role: string }): Promise<{ list: GivenWarning[]; more: number }> {
  const { rows } = await getPool('operational').query(
    `SELECT w.*, a.handle, b.handle AS by, (w.warned_by IS DISTINCT FROM $1 AND w.grootman_id <> $1) AS can, count(*) OVER ()::int AS n FROM operational.grootman_warnings w
       JOIN operational.accounts a ON a.id = w.grootman_id AND a.deletion_requested_at IS NULL LEFT JOIN operational.accounts b ON b.id = w.warned_by
      ORDER BY (w.asked_at IS NOT NULL AND w.outcome IS NULL) DESC, w.warned_at DESC, w.id LIMIT 50`, [admin.accountId]);
  await recordStaffRead(admin, rows.map((r) => r.grootman_id), 'grootman_warning');
  return { list: rows.map((r) => ({ ...read(r), grootman: r.handle, by: r.by, canAnswer: r.can && !!r.asked_at && !r.outcome })), more: rows.length ? rows[0].n - rows.length : 0 };
}
export const warningLooksWaiting = async (): Promise<number> => (await getPool('operational').query(
  'SELECT count(*)::int AS n FROM operational.grootman_warnings w JOIN operational.accounts a ON a.id = w.grootman_id AND a.deletion_requested_at IS NULL WHERE w.asked_at IS NOT NULL AND w.outcome IS NULL')).rows[0].n;

/** his own data copy */
export const warningsExport = async (me: string) => (await myWarnings(me)).map((w) => ({ warnedOn: w.on, note: w.note, youWrote: w.look?.said ?? null, askedOn: w.look?.on ?? null, outcome: w.answer?.outcome ?? null, reason: w.answer?.reason ?? null, answeredOn: w.answer?.on ?? null }));
