import cfg from '../../../config/share-details.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';
import { fileReport } from './reports';

/**
 * F445 (ST-18) — a professional asks for a man's name and area.
 *  - Only on a confirmed booking, once for each booking, with one of the fixed reasons. Never the professional's own words.
 *  - He allows it (on the sharing page, with his own yes), allows less, says no, or says that something feels off.
 *  - Silence is a no: after `ask.days` it has run out. The professional sees the same line for a no, for silence and for "feels off",
 *    so nobody can hold an answer against him. What he said goes to a moderator only, as a report about that professional.
 *  - Nothing about his booking depends on it.
 */
export const ASK = cfg.ask;
type Why = keyof typeof cfg.ask.why;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** the booking stands, both accounts are there, and the professional is still one */
const STANDS = `JOIN operational.bookings b ON b.id = k.booking_id AND b.status = 'confirmed' JOIN operational.accounts a ON a.id = k.expert_account_id AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL`;
const INSIDE = `k.asked_at > now() - make_interval(days => ${Number(cfg.ask.days)})`;

// ---- the professional ----
export async function askDetails(pro: string, bookingId: string, why: string): Promise<{ ok: true } | { ok: false; reason: 'none' | 'why' | 'not_now' }> {
  if (!Object.hasOwn(cfg.ask.why, why)) return { ok: false, reason: 'why' };
  if (!UUID.test(bookingId)) return { ok: false, reason: 'none' };
  const op = getPool('operational'), c = await op.connect();
  let made: { id: string; man: string } | undefined, there = false;
  try {
    await c.query('BEGIN');
    // the booking is held, so a cancel at the same moment stops this
    const b = (await c.query(`SELECT b.member_account_id AS man FROM operational.bookings b JOIN operational.accounts a ON a.id = b.expert_account_id AND a.role = 'expert' AND a.expert_status = 'verified'
      JOIN operational.accounts m ON m.id = b.member_account_id AND m.deletion_requested_at IS NULL WHERE b.id = $1 AND b.expert_account_id = $2 AND b.status = 'confirmed' FOR UPDATE OF b`, [bookingId, pro])).rows[0];
    if (b) {
      there = true;
      await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`detail-ask:${b.man}:${pro}`]);
      made = (await c.query(`INSERT INTO operational.detail_asks (booking_id, member_account_id, expert_account_id, why) SELECT $1, $2, $3, $4
        WHERE NOT EXISTS (SELECT 1 FROM operational.shared_details WHERE member_account_id = $2 AND expert_account_id = $3)
          AND NOT EXISTS (SELECT 1 FROM operational.detail_asks k WHERE k.member_account_id = $2 AND k.expert_account_id = $3 AND k.answered_at IS NULL AND ${INSIDE})
        ON CONFLICT (booking_id) DO NOTHING RETURNING id, member_account_id AS man`, [bookingId, b.man, pro, why])).rows[0];
    }
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  if (!there) return { ok: false, reason: 'none' };
  if (!made) return { ok: false, reason: 'not_now' };
  await auditEvent(pro, 'details.asked', { askId: made.id });
  void notify(made.man, 'System', lines.detailsAsked(), null, 'detailsAsked').catch(() => {});
  return { ok: true };
}
/** For the desk: the bookings where an ask was made, and those men they can't ask now. Never how he answered. */
export async function askedOn(pro: string): Promise<{ asked: Map<string, Date>; open: Set<string> }> {
  const { rows } = await getPool('operational').query(`SELECT k.booking_id AS id, k.asked_at AS at, k.member_account_id AS man, (k.answered_at IS NULL AND ${INSIDE}) AS open FROM operational.detail_asks k WHERE k.expert_account_id = $1`, [pro]);
  return { asked: new Map(rows.map((r) => [r.id as string, r.at as Date])), open: new Set(rows.filter((r) => r.open).map((r) => r.man as string)) };
}

// ---- the man ----
export interface MyAsk { id: string; bookingId: string; by: string; why: string; at: string; ranOut: boolean }
/** What he has not answered, on a booking that stands. One that ran out is shown for as long again, so he knows that it counts as a no. */
export async function myDetailAsks(man: string): Promise<MyAsk[]> {
  const { rows } = await getPool('operational').query(`SELECT k.id, k.booking_id, a.handle, k.why, k.asked_at, NOT (${INSIDE}) AS out FROM operational.detail_asks k ${STANDS}
    WHERE k.member_account_id = $1 AND k.answered_at IS NULL AND k.asked_at > now() - make_interval(days => $2)
      AND NOT EXISTS (SELECT 1 FROM operational.shared_details d WHERE d.member_account_id = k.member_account_id AND d.expert_account_id = k.expert_account_id)
    ORDER BY k.asked_at, k.id`, [man, 2 * cfg.ask.days]);
  return rows.map((r) => ({ id: r.id, bookingId: r.booking_id, by: r.handle, why: cfg.ask.why[r.why as Why] ?? '', at: (r.asked_at as Date).toISOString(), ranOut: r.out }));
}
/** No, or "something feels off". The report is written first: if that fails, his ask stays open and he is told. The same answer again is the same answer. */
export async function answerAsk(man: string, id: string, say: 'no' | 'off', words = ''): Promise<{ ok: true } | { ok: false; reason: 'none' }> {
  if (!UUID.test(id)) return { ok: false, reason: 'none' };
  const op = getPool('operational'), k = (await op.query(`SELECT k.answer, k.why, a.handle FROM operational.detail_asks k JOIN operational.accounts a ON a.id = k.expert_account_id WHERE k.id = $1 AND k.member_account_id = $2`, [id, man])).rows[0];
  if (!k || (k.answer && k.answer !== say)) return { ok: false, reason: 'none' };
  if (k.answer) return { ok: true };
  if (say === 'off') {
    const own = words.replace(/\s+/g, ' ').trim(), r = await fileReport(man, { kind: 'member', ref: k.handle, reason: [...`Asked for his name and area ("${cfg.ask.why[k.why as Why] ?? ''}"). He says something feels off.${own ? ` ${own}` : ''}`].slice(0, 300).join('') });
    if (!r.ok) throw new Error('report');
  }
  if ((await op.query(`UPDATE operational.detail_asks SET answered_at = now(), answer = $3 WHERE id = $1 AND member_account_id = $2 AND answered_at IS NULL`, [id, man, say])).rowCount) await auditEvent(man, 'details.ask_answered', { askId: id }); // never which answer
  return { ok: true };
}
/** s23: who asked him, for what reason, and what he said */
export async function detailAsksExport(man: string): Promise<{ by: string; why: string; at: string; answer: string }[]> {
  const SAID = { shared: 'you shared', no: 'you said no', off: 'you said something feels off' } as const;
  return (await getPool('operational').query(`SELECT a.handle, k.why, k.asked_at, k.answer FROM operational.detail_asks k JOIN operational.accounts a ON a.id = k.expert_account_id WHERE k.member_account_id = $1 ORDER BY k.asked_at`, [man])).rows
    .map((r) => ({ by: r.handle, why: cfg.ask.why[r.why as Why] ?? r.why, at: r.asked_at.toISOString(), answer: r.answer ? SAID[r.answer as keyof typeof SAID] : 'no answer' }));
}
