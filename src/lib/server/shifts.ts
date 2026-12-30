import { getPool } from './db';
import { auditEvent } from './audit';
import { giveAllBack, holding } from './moderation-holds';
import { decryptField, encryptField } from './crypto';

/** F168 (MD-03, MD-18) — moderators' shifts. OPERATIONAL store. No score, no ranking, and nobody reads another's hours: only who is on now. */
/** Stand-in: a shift nobody ended counts as over after this long, so the page never shows a man on who went home */
export const LONGEST_HOURS = 12;
export const NOTE_MOST = 600;
/** `s`: a shift that is on now */
export const ON = `s.ended_at IS NULL AND s.started_at > now() - interval '${LONGEST_HOURS} hours'`;
/** close his forgotten one at its longest */
const tidy = (me: string) => getPool('operational').query(`UPDATE operational.staff_shifts s SET ended_at = s.started_at + interval '${LONGEST_HOURS} hours' WHERE s.account_id = $1 AND s.ended_at IS NULL AND NOT (${ON})`, [me]);

export async function startShift(me: string): Promise<void> {
  const op = getPool('operational'); await tidy(me);
  const r = await op.query('INSERT INTO operational.staff_shifts (account_id) VALUES ($1) ON CONFLICT (account_id) WHERE ended_at IS NULL DO NOTHING', [me]);
  if (r.rowCount) await auditEvent(me, 'shift.started', {});
}

/** A man's handle in the note, if one is there. A note is about the work, so no man is named in it */
async function namesAMan(note: string): Promise<string | null> {
  const words = [...new Set(note.toLowerCase().match(/[\p{L}\p{N}_.-]+/gu) ?? [])].flatMap((w) => [w, w.replace(/^[.-]+|[.-]+$/g, '')]);
  if (!words.length) return null;
  return (await getPool('operational').query(`SELECT handle FROM operational.accounts WHERE role = 'member' AND lower(handle) = ANY($1) LIMIT 1`, [words])).rows[0]?.handle ?? null;
}
export async function endShift(me: string, note: string): Promise<{ ok: true } | { ok: false; reason: 'too_long' | 'names_a_man' | 'not_on'; word?: string }> {
  const text = note.trim(), op = getPool('operational');
  if (text.length > NOTE_MOST) return { ok: false, reason: 'too_long' };
  const word = await namesAMan(text); if (word) return { ok: false, reason: 'names_a_man', word };
  const r = await op.query(`UPDATE operational.staff_shifts s SET ended_at = now(), note_enc = $2 WHERE s.account_id = $1 AND ${ON}`, [me, text ? encryptField(text) : null]);
  if (!r.rowCount) { await tidy(me); return { ok: false, reason: 'not_on' }; }
  await giveAllBack(me); // L839 (MD-18): nothing stays taken after a shift
  await auditEvent(me, 'shift.ended', { note: !!text }); // never the words
  return { ok: true };
}

export interface ShiftPage { since: string | null; others: string[]; proOnCall: boolean; holding: number; onAuthors: number; notes: { by: string; at: string; text: string }[] }
export async function shiftNow(me: string): Promise<ShiftPage> {
  const op = getPool('operational');
  const [mine, others, pro, notes, mineNow, authors] = await Promise.all([
    op.query(`SELECT s.started_at FROM operational.staff_shifts s WHERE s.account_id = $1 AND ${ON}`, [me]),
    op.query(`SELECT a.handle FROM operational.staff_shifts s JOIN operational.accounts a ON a.id = s.account_id WHERE s.account_id <> $1 AND a.role IN ('moderator', 'admin') AND a.deletion_requested_at IS NULL AND ${ON} ORDER BY a.handle LIMIT 50`, [me]),
    op.query(`SELECT 1 FROM operational.on_call o JOIN operational.accounts a ON a.id = o.account_id WHERE o.active AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL LIMIT 1`),
    op.query(`SELECT a.handle, s.ended_at, s.note_enc FROM operational.staff_shifts s JOIN operational.accounts a ON a.id = s.account_id WHERE s.note_enc IS NOT NULL ORDER BY s.ended_at DESC LIMIT 3`),
    holding(me),
    op.query(`SELECT count(*)::int AS n FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id WHERE p.rally_asked_at IS NOT NULL AND p.rally_answer IS NULL AND p.rally_opened_at IS NULL AND p.rally_declined_at IS NULL AND NOT p.hidden AND p.deleted_at IS NULL AND a.deletion_requested_at IS NULL`) // L971: how many, never whose
  ]);
  return { since: mine.rows[0]?.started_at.toISOString() ?? null, others: others.rows.map((r) => r.handle), proOnCall: !!pro.rowCount, holding: mineNow, onAuthors: authors.rows[0].n,
    notes: notes.rows.map((r) => ({ by: r.handle, at: r.ended_at.toISOString(), text: decryptField(r.note_enc) })) };
}
/** s23: his own shifts, with his own notes */
export async function shiftsExport(me: string): Promise<{ from: string; to: string | null; note: string | null; breakUntil: string | null; howYouWere: string | null; reasons: Record<string, string> }[]> {
  return (await getPool('operational').query('SELECT started_at, ended_at, note_enc, rest_until, after_enc, reasons_enc FROM operational.staff_shifts WHERE account_id = $1 ORDER BY started_at', [me])).rows
    .map((r) => ({ from: r.started_at.toISOString(), to: r.ended_at?.toISOString() ?? null, note: r.note_enc ? decryptField(r.note_enc) : null, breakUntil: r.rest_until?.toISOString() ?? null, howYouWere: r.after_enc ? decryptField(r.after_enc) : null, reasons: Object.fromEntries(Object.entries(r.reasons_enc as Record<string, string>).map(([q, x]) => [q, decryptField(Buffer.from(x, 'base64'))])) }));
}
