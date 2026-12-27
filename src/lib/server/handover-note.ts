import { createHash, randomUUID } from 'node:crypto';
import cfg from '../../../config/handover-note.v0.json';
import { auditEvent } from './audit';
import { open, seal } from './crypto';
import { getPool } from './db';
import { beforeDecrypt } from './decrypt-guard';
import { bookable } from './expert-pause';
import { lines, notify } from './notifications';
import { agreed } from './session-notes';

/**
 * F357 (PR-46) — the handover note. A professional who called a session off and named a colleague writes one note for that colleague.
 *  - It needs the man's yes to notes ('session_notes'), like any note about him, and closes with it.
 *  - The man reads it first. Until he passes it on, the colleague is told nothing: not that a note exists, not who the man is.
 *  - He can pass it on only once he has a booking with that colleague himself, and the colleague can open it only while there is one.
 *  - Every opening goes through the decryption guard, which logs it first; the man sees it in his access log. He can stop it at any time.
 *  - What he read is what is passed on: the database never lets it change (0175). No word of it reaches a log or a notice.
 */
const BODY = 'handover.note', UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const CONSENT = cfg.consent, HINT = cfg.hint, MOST = cfg.maxLetters;
export const WORDING = createHash('sha256').update(JSON.stringify(cfg.consent)).digest('hex');
const cl = () => getPool('clinical'), op = () => getPool('operational');
interface Row { id: string; man_ref: string; from_ref: string; to_ref: string; booking_ref: string; body_enc: Buffer; written_at: Date; passed_at: Date | null; stopped_at: Date | null }
const names = async (ids: string[]) => new Map((await op().query(`SELECT id::text, handle FROM operational.accounts WHERE id = ANY($1::uuid[]) AND deletion_requested_at IS NULL`, [ids])).rows.map((r) => [r.id as string, r.handle as string]));
const verified = async (id: string) => Boolean((await op().query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL`, [id])).rowCount);
/** which of these pairs have a booking between them that stands */
const together = async (rows: Row[]): Promise<Set<string>> => new Set((await op().query(
  `SELECT DISTINCT member_account_id::text || expert_account_id::text AS pair FROM operational.bookings WHERE status IN ('requested', 'confirmed') AND member_account_id = ANY($1::uuid[]) AND expert_account_id = ANY($2::uuid[])`,
  [rows.map((r) => r.man_ref), rows.map((r) => r.to_ref)])).rows.map((r) => r.pair as string));
const pair = (r: Row) => r.man_ref + r.to_ref;

// ---- the one who writes it ----
export interface ToWrite { booking: string; man: string; manId: string; colleague: string; state: 'none' | 'no_yes' | 'written' | 'passed' }
/** His sessions of the last 30 days that he called off with a colleague named. No word of a note. */
export async function toWrite(pro: string): Promise<ToWrite[]> {
  if (!(await verified(pro))) return [];
  const s = (await op().query(
    `SELECT b.id::text, b.member_account_id::text AS man, m.handle, a.handle AS mate FROM operational.bookings b JOIN operational.accounts m ON m.id = b.member_account_id AND m.deletion_requested_at IS NULL JOIN operational.accounts a ON a.id = b.suggests_id
      WHERE b.expert_account_id = $1 AND b.status = 'declined' AND b.decided_at > now() - interval '30 days' AND ${bookable('a.id')} ORDER BY b.decided_at DESC, b.id LIMIT 200`, [pro])).rows;
  const [may, notes] = await Promise.all([agreed([...new Set(s.map((x) => x.man as string))]), cl().query(`SELECT booking_ref::text AS b, passed_at FROM clinical.handover_notes WHERE from_ref = $1`, [pro])]);
  const had = new Map(notes.rows.map((r) => [r.b as string, r.passed_at as Date | null]));
  return s.map((x) => ({ booking: x.id, man: x.handle, manId: x.man, colleague: x.mate, state: had.has(x.id) ? (had.get(x.id) ? 'passed' : 'written') : may(x.man, null) ? 'none' : 'no_yes' }));
}
export type WriteResult = { ok: true } | { ok: false; reason: 'none' | 'no_yes' | 'empty' | 'too_long' | 'written' };
export async function writeHandover(pro: string, booking: string, text: string): Promise<WriteResult> {
  const t = text.trim(); if (!t) return { ok: false, reason: 'empty' }; if (t.length > MOST) return { ok: false, reason: 'too_long' };
  const s = (await toWrite(pro)).find((x) => x.booking === booking); if (!s) return { ok: false, reason: 'none' }; if (s.state === 'no_yes') return { ok: false, reason: 'no_yes' };
  const b = (await op().query(`SELECT member_account_id AS man, suggests_id AS mate FROM operational.bookings WHERE id = $1 AND expert_account_id = $2`, [booking, pro])).rows[0], id = randomUUID();
  if (!(await cl().query(`INSERT INTO clinical.handover_notes (id, man_ref, from_ref, to_ref, booking_ref, body_enc) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`, [id, b.man, pro, b.mate, booking, seal(BODY, id, t)])).rowCount) {
    const old = (await cl().query(`SELECT * FROM clinical.handover_notes WHERE booking_ref = $1 AND from_ref = $2`, [booking, pro])).rows[0] as Row | undefined;
    return old && open(BODY, old.id, old.body_enc) === t ? { ok: true } : { ok: false, reason: 'written' }; // the same words again after a lost answer: the same yes
  }
  await auditEvent(pro, 'handover_note.written', { noteId: id }); void notify(b.man, 'System', lines.handoverNote(), null, 'handover_note'); return { ok: true };
}

// ---- the man ----
export interface MyHandover { id: string; from: string | null; to: string | null; at: Date; text: string; state: 'new' | 'passed' | 'stopped'; booked: boolean; mayPass: boolean }
export async function myHandovers(man: string): Promise<MyHandover[]> {
  const rows = (await cl().query(`SELECT * FROM clinical.handover_notes WHERE man_ref = $1 ORDER BY written_at DESC, id`, [man])).rows as Row[]; if (!rows.length) return [];
  const [who, booked, may] = await Promise.all([names(rows.flatMap((r) => [r.from_ref, r.to_ref])), together(rows), agreed([man])]);
  return rows.map((r) => ({ id: r.id, from: who.get(r.from_ref) ?? null, to: who.get(r.to_ref) ?? null, at: r.written_at, text: open(BODY, r.id, r.body_enc), state: r.stopped_at ? 'stopped' : r.passed_at ? 'passed' : 'new', booked: booked.has(pair(r)), mayPass: may(man, r.written_at) }));
}
export async function passOn(man: string, id: string, wording: string): Promise<{ ok: true } | { ok: false; reason: 'none' | 'book_first' | 'words_changed' }> {
  if (wording !== WORDING) return { ok: false, reason: 'words_changed' };
  const r = UUID.test(id) ? ((await cl().query(`SELECT * FROM clinical.handover_notes WHERE id = $1 AND man_ref = $2 AND stopped_at IS NULL`, [id, man])).rows[0] as Row | undefined) : undefined;
  if (!r || !(await agreed([man]))(man, r.written_at) || !(await verified(r.to_ref))) return { ok: false, reason: 'none' };
  if (!(await together([r])).has(pair(r))) return { ok: false, reason: 'book_first' };
  if ((await cl().query(`UPDATE clinical.handover_notes SET passed_at = now(), passed_wording = $2 WHERE id = $1 AND passed_at IS NULL`, [id, WORDING])).rowCount) {
    await auditEvent(man, 'handover_note.passed', { noteId: id, wording: WORDING }); void notify(r.to_ref, 'System', lines.handoverPassed(), null, 'handover_passed'); }
  return { ok: true };
}
export async function stopPassing(man: string, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const done = (await cl().query(`UPDATE clinical.handover_notes SET stopped_at = now() WHERE id = $1 AND man_ref = $2 AND passed_at IS NOT NULL AND stopped_at IS NULL`, [id, man])).rowCount; if (done) await auditEvent(man, 'handover_note.stopped', { noteId: id });
  return Boolean(done);
}

// ---- the colleague ----
/** Notes that stand open to him now: the man passed it on, has not stopped it, still says yes to notes, and has a booking with him. */
async function openTo(pro: string): Promise<Row[]> {
  if (!(await verified(pro))) return [];
  const rows = (await cl().query(`SELECT * FROM clinical.handover_notes WHERE to_ref = $1 AND passed_at IS NOT NULL AND stopped_at IS NULL ORDER BY passed_at DESC, id`, [pro])).rows as Row[]; if (!rows.length) return [];
  const [booked, may] = await Promise.all([together(rows), agreed(rows.map((r) => r.man_ref))]); return rows.filter((r) => booked.has(pair(r)) && may(r.man_ref, r.written_at));
}
export async function passedToMe(pro: string): Promise<{ id: string; man: string; from: string; at: Date; ref: string }[]> {
  const rows = await openTo(pro), who = await names(rows.flatMap((r) => [r.man_ref, r.from_ref]));
  return rows.map((r) => ({ id: r.id, man: who.get(r.man_ref) ?? '', from: who.get(r.from_ref) ?? 'A professional who has left', at: r.passed_at!, ref: r.man_ref }));
}
export async function openHandover(pro: string, id: string): Promise<{ ok: true; text: string; man: string; from: string } | { ok: false; reason: 'none' | 'held' | 'lockdown' | 'paused' | 'try_later' }> {
  const mine = async () => (await openTo(pro)).find((r) => r.id === id), first = await mine(); if (!first) return { ok: false, reason: 'none' };
  const d = await beforeDecrypt({ accountId: pro, role: 'expert' }, { kind: 'note', subject: first.man_ref });
  if (!d.ok) return { ok: false, reason: d.held ? 'held' : d.lockdown ? 'lockdown' : d.paused ? 'paused' : 'try_later' };
  const r = await mine(); if (!r) return { ok: false, reason: 'none' }; // he may have stopped it while it was being logged
  const who = await names([r.man_ref, r.from_ref]); return { ok: true, text: open(BODY, r.id, r.body_enc), man: who.get(r.man_ref) ?? '', from: who.get(r.from_ref) ?? 'A professional who has left' };
}

/** s23 */
export const handoversExport = async (man: string) => (await myHandovers(man)).map(({ from, to, at, text, state }) => ({ writtenBy: from, meantFor: to, at, text, passedOn: state }));
/** s24: his go with his account. A professional who leaves takes nothing along: what he wrote belongs to the man, and one meant for him can't be opened by anyone else. */
export const forgetHandovers = async (id: string): Promise<void> => { await cl().query(`DELETE FROM clinical.handover_notes WHERE man_ref = $1`, [id]); };
