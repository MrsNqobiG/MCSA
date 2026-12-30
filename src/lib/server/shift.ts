import { getPool } from './db';
import { auditEvent } from './audit';

/**
 * MD-18 (L1151): what one moderator leaves for the next. OPERATIONAL store, nothing clinical (two queues). Reports are not taken by a
 * person here, so nothing is stuck with someone who left; the one thing they can still hold is a weekly Fireside they opened.
 */
type Staff = { accountId: string; role: string };
export type Note = { id: string; body: string; at: Date; mine: boolean };
export type NoteWhy = 'empty' | 'long' | 'contact' | 'name' | 'too_many';
const CONTACT = /(?:\d[ ().-]?){7,}|\S@\S|https?:|www\./i, MOST = 20;

export async function shiftNotes(staff: Staff): Promise<Note[]> {
  return (await getPool('operational').query(
    `SELECT id, body, created_at AS at, written_by IS NOT DISTINCT FROM $1 AS mine FROM operational.shift_notes ORDER BY created_at LIMIT ${MOST}`, [staff.accountId])).rows;
}
/** For the reports page: how many notes this moderator has not seen to. */
export async function notesToRead(staff: Staff): Promise<number> {
  return (await getPool('operational').query(`SELECT count(*)::int AS n FROM operational.shift_notes WHERE written_by IS DISTINCT FROM $1`, [staff.accountId])).rows[0].n;
}

/** Counts only: no man's words are read for this page. */
export async function stillWaiting(staff: Staff): Promise<{ reports: number; rallies: number; requests: number; open: string[] }> {
  const op = getPool('operational');
  const r = (await op.query(
    `SELECT (SELECT count(*)::int FROM operational.reports WHERE status = 'open') AS reports,
            (SELECT count(DISTINCT p.id)::int FROM operational.posts p JOIN operational.rally_requests q ON q.post_id = p.id JOIN operational.accounts a ON a.id = p.account_id
              WHERE p.rally_answer IS NULL AND p.rally_opened_at IS NULL AND p.rally_declined_at IS NULL AND NOT p.hidden AND p.deleted_at IS NULL AND a.deletion_requested_at IS NULL) AS rallies,
            (SELECT count(*)::int FROM operational.fireside_requests WHERE status = 'requested') AS requests`)).rows[0];
  const open = (await op.query(
    `SELECT r.name FROM operational.fireside_ritual_opens o JOIN operational.rooms r ON r.id = o.room_id WHERE o.opened_by = $1 AND o.closed_at IS NULL AND o.opened_at > now() - interval '1 hour' ORDER BY r.name`, [staff.accountId])).rows;
  return { ...r, open: open.map((x) => x.name as string) };
}

export async function leaveNote(staff: Staff, text: string): Promise<{ ok: true } | { ok: false; reason: NoteWhy; word?: string }> {
  const body = text.replace(/\r\n/g, '\n').trim();
  if (!body) return { ok: false, reason: 'empty' };
  if (body.length > 500) return { ok: false, reason: 'long' };
  if (CONTACT.test(body)) return { ok: false, reason: 'contact' };
  const op = getPool('operational'), words = body.match(/@?[A-Za-z0-9_]{3,24}/g) ?? [];
  // a handle written as he writes it, or in any letters after an @
  const his = (await op.query(`SELECT handle FROM operational.accounts WHERE handle = ANY($1) OR lower(handle) = ANY($2) LIMIT 1`,
    [words.filter((w) => !w.startsWith('@')), words.filter((w) => w.startsWith('@')).map((w) => w.slice(1).toLowerCase())])).rows[0];
  if (his) return { ok: false, reason: 'name', word: his.handle };
  const r = await op.query(`INSERT INTO operational.shift_notes (written_by, body) SELECT $1, $2 WHERE (SELECT count(*) FROM operational.shift_notes) < ${MOST} RETURNING id`, [staff.accountId, body]);
  if (!r.rowCount) return { ok: false, reason: 'too_many' };
  await auditEvent(staff.accountId, 'shift.note_left', { noteId: r.rows[0].id }); // never the words
  return { ok: true };
}

/** Read by another moderator, or taken back by the writer: either way it is deleted. */
export async function clearNote(staff: Staff, id: string): Promise<'read' | 'taken_back' | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await getPool('operational').query(`DELETE FROM operational.shift_notes WHERE id = $1 RETURNING written_by`, [id]);
  if (!r.rowCount) return null;
  const how = r.rows[0].written_by === staff.accountId ? 'taken_back' : 'read';
  await auditEvent(staff.accountId, how === 'read' ? 'shift.note_read' : 'shift.note_taken_back', { noteId: id });
  return how;
}
