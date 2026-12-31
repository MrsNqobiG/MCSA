import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';

/** F247 (PR-44) — thanks and awards from the team to a professional, and his own numbers for him alone. Never shown to men, never set beside anybody else's, never made from a rating. */
type Me = { accountId: string; role: string };
export const MOST = { words: 500, award: 40 };
export interface Thanks { id: string; words: string; award: string | null; by: string | null; at: string }
export interface Months { now: number; most: number; when: string | null }
const op = () => getPool('operational'), must = (me: Me, role: string) => { if (me.role !== role) throw new Error('forbidden'); };
const GOOD = `role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL`;

export const THANKS_PAGE = 20;
export async function myThanks(me: Me, most = THANKS_PAGE): Promise<{ thanks: Thanks[]; months: Months }> {
  must(me, 'expert');
  const [t, m] = await Promise.all([
    op().query(`SELECT t.id, t.words, t.award, a.handle AS by, t.captured_at AS at FROM operational.staff_thanks t LEFT JOIN operational.accounts a ON a.id = t.from_id WHERE t.to_id = $1 ORDER BY t.captured_at DESC, t.id LIMIT $2`, [me.accountId, most]),
    // the same count as his goodbye page (whatIDid), by month in South African time; the newest of two equal months
    op().query(`SELECT to_char(starts_at AT TIME ZONE 'Africa/Johannesburg', 'YYYY-MM') AS month, count(*)::int AS n, to_char(now() AT TIME ZONE 'Africa/Johannesburg', 'YYYY-MM') AS this FROM operational.bookings WHERE expert_account_id = $1 AND status = 'confirmed' AND not_met_at IS NULL AND starts_at < now() GROUP BY 1 ORDER BY n DESC, 1 DESC`, [me.accountId])]);
  return { thanks: t.rows.map((r) => ({ ...r, at: r.at.toISOString() })), months: { now: m.rows.find((r) => r.month === r.this)?.n ?? 0, most: m.rows[0]?.n ?? 0, when: m.rows[0]?.month ?? null } };
}
export async function toThank(me: Me, most = THANKS_PAGE): Promise<{ who: string[]; sent: (Thanks & { to: string })[] }> {
  must(me, 'admin');
  const [w, s] = await Promise.all([
    op().query(`SELECT handle FROM operational.accounts WHERE ${GOOD} ORDER BY lower(handle) LIMIT 1000`),
    op().query(`SELECT t.id, t.words, t.award, f.handle AS by, a.handle AS to, t.captured_at AS at FROM operational.staff_thanks t JOIN operational.accounts a ON a.id = t.to_id LEFT JOIN operational.accounts f ON f.id = t.from_id ORDER BY t.captured_at DESC, t.id LIMIT $1`, [most])]);
  return { who: w.rows.map((r) => r.handle), sent: s.rows.map((r) => ({ ...r, at: r.at.toISOString() })) };
}
/** `key`: made when the form was opened, so a second press or a lost answer never thanks him twice */
export async function thank(me: Me, key: string, handle: string, words: string, award: string): Promise<{ ok: true } | { ok: false; reason: 'words' | 'award' | 'who' }> {
  must(me, 'admin'); const w = words.trim(), a = award.trim(); if (w.length < 3 || w.length > MOST.words) return { ok: false, reason: 'words' }; if (a && (a.length < 3 || a.length > MOST.award)) return { ok: false, reason: 'award' };
  const to = (await op().query(`SELECT id FROM operational.accounts WHERE lower(handle) = lower($1) AND ${GOOD}`, [handle])).rows[0]; if (!to) return { ok: false, reason: 'who' };
  const r = await op().query('INSERT INTO operational.staff_thanks (id, to_id, from_id, words, award) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING', [key, to.id, me.accountId, w, a || null]);
  if (r.rowCount) { await auditEvent(me.accountId, 'staff.thanked', { accountId: to.id }); void notify(to.id, 'System', lines.thanked(), null, 'thanked').catch(() => {}); } return { ok: true };
}
/** s23: what he was told, and what he told others */
export const thanksExport = async (id: string) => (await op().query(`SELECT words, award, captured_at AS at, from_id = $1 AS "youWroteIt" FROM operational.staff_thanks WHERE to_id = $1 OR from_id = $1 ORDER BY captured_at`, [id])).rows;
