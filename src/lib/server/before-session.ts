import { createHash } from 'node:crypto';
import cfg from '../../../config/before-session.v0.json';
import { auditEvent } from './audit';
import { getPool } from './db';

/**
 * F363 — PR-25 before the session. The professional ticks every line, then the session is started and that is written down once.
 *  - His own confirmed session, from an hour before it until 12 hours after ⟦CLINICIAN-UNSIGNED⟧. The server checks the lines, not only the page.
 *  - The lines for a first session differ from a later one: "first" is that he never started one with this man before.
 *  - Kept: which lines, which words, when. Never who the man is, where he is, or what they agreed. The man has it in his download.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const BEFORE = cfg;
export const LINES_READ = createHash('sha256').update(JSON.stringify(cfg.lines)).digest('hex').slice(0, 16);
export const linesFor = (first: boolean) => cfg.lines.filter((l) => l.when === 'always' || l.when === (first ? 'first' : 'later'));
const op = () => getPool('operational'), cl = () => getPool('clinical');
export interface Now { id: string; man: string; handle: string; at: Date; mode: string; startedAt: Date | null }
const OPEN = `SELECT b.id::text, b.member_account_id::text AS man, a.handle, b.starts_at AS at, b.mode FROM operational.bookings b
   JOIN operational.accounts a ON a.id = b.member_account_id AND a.deletion_requested_at IS NULL
   JOIN operational.accounts e ON e.id = b.expert_account_id AND e.role = 'expert' AND e.expert_status = 'verified' AND e.deletion_requested_at IS NULL
  WHERE b.expert_account_id = $1 AND b.status = 'confirmed' AND b.not_met_at IS NULL
    AND now() BETWEEN b.starts_at - make_interval(mins => $2) AND b.starts_at + make_interval(hours => $3)`;
const started = async (ids: string[]) => new Map((await cl().query('SELECT booking_ref::text AS id, started_at FROM clinical.session_starts WHERE booking_ref = ANY($1::uuid[])', [ids])).rows.map((r) => [r.id as string, r.started_at as Date]));

/** The sessions he can start now, or has started. */
export async function sessionsNow(pro: string): Promise<Now[]> {
  const rows = (await op().query(`${OPEN} ORDER BY b.starts_at, b.id`, [pro, cfg.openMinutesBefore, cfg.closeHoursAfter])).rows as Omit<Now, 'startedAt'>[]; if (!rows.length) return [];
  const s = await started(rows.map((r) => r.id)); return rows.map((r) => ({ ...r, startedAt: s.get(r.id) ?? null }));
}
export async function beforeSession(pro: string, booking: string): Promise<(Now & { first: boolean }) | null> {
  const b = UUID.test(booking) ? (await sessionsNow(pro)).find((n) => n.id === booking.toLowerCase()) : undefined; if (!b) return null;
  return { ...b, first: !(await cl().query('SELECT 1 FROM clinical.session_starts WHERE pro_ref = $1 AND man_ref = $2 AND booking_ref <> $3 LIMIT 1', [pro, b.man, b.id])).rowCount };
}
export async function startSession(pro: string, booking: string, ticked: string[], wording: string): Promise<{ ok: true } | { ok: false; reason: 'none' | 'moved' | 'missing' }> {
  const b = await beforeSession(pro, booking); if (!b) return { ok: false, reason: 'none' }; if (b.startedAt) return { ok: true };
  if (wording !== LINES_READ) return { ok: false, reason: 'moved' };
  const need = linesFor(b.first).map((l) => l.id); if (need.some((id) => !ticked.includes(id))) return { ok: false, reason: 'missing' };
  const r = await cl().query('INSERT INTO clinical.session_starts (booking_ref, man_ref, pro_ref, first_time, ticked, wording) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING', [b.id, b.man, pro, b.first, need, wording]);
  if (r.rowCount) await auditEvent(pro, 'session.started', { bookingId: b.id }); return { ok: true };
}
/** s23: what the professional ticked before each session with him, in the words of now */
export async function startsExport(man: string) {
  const text = new Map(cfg.lines.map((l) => [l.id, l.text]));
  return (await cl().query('SELECT started_at, ticked FROM clinical.session_starts WHERE man_ref = $1 ORDER BY started_at', [man])).rows.map((r) => ({ startedAt: r.started_at as Date, theProfessionalTicked: (r.ticked as string[]).map((t) => text.get(t) ?? t) }));
}
/** s24: with either account */
export const forgetStarts = async (id: string): Promise<void> => { await cl().query('DELETE FROM clinical.session_starts WHERE $1::uuid IN (man_ref, pro_ref)', [id]); };
